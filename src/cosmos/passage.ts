import * as T from 'three'
import { generator, vec, smooth, tau } from '../space/geometry'
import { time } from '../space/light'
import type { View } from './view'
import { shipModel } from './traveler'

// Two broken orbits and a live transfer arc, batched into one particle field.
export function passages(scene: T.Scene, view: View, planets: T.Group[]) {
  const random = generator(90334),
    n = 2800
  const coords = new T.BufferAttribute(new Float32Array((n + 150) * 3), 3)
  const geo = new T.BufferGeometry()
  const seeds = new T.Float32BufferAttribute(
    Array.from({ length: n + 150 }, (_, i) => [
      random(),
      random(),
      i < n ? i % 2 : 2,
    ]).flat(),
    3,
  )
  geo.setAttribute('position', coords)
  geo.setAttribute('seed', seeds)
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: {
      time,
      dpr: { value: 1 },
      power: { value: 0 },
      phase: { value: 0 },
    },
    vertexShader: `attribute vec3 seed;uniform float time,dpr,power,phase;varying float a;
    void main(){
      float arc=step(1.5,seed.z);
      float f=seed.z>1.5?position.z:seed.x;
      float u=sin(f*27.+seed.z+.13*time)*.5+.5;
      float beam=pow(.5+.5*cos(6.283*(seed.x-time*.023-seed.z*.38)),63.);
      float passage=exp(-max(0.,phase-seed.x)*12.)*step(seed.x,phase);
      a=mix((.023+.42*u*u)*(.2+.79*seed.y)+beam*.78,(.27+.86*passage)*power,arc);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      gl_PointSize=dpr*mix(.78+1.54*pow(seed.y,4.)+1.48*beam,1.25+passage*4.5,arc);
    }`,
    fragmentShader: `varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,.73,.38,a*(1.-smoothstep(.04,.5,d)));}`,
  })
  const lane = new T.Points(geo, material)
  lane.name = 'stardust-route'
  lane.renderOrder = -3
  lane.frustumCulled = false
  scene.add(lane)
  const point = vec(),
    start = vec(),
    end = vec()
  let lastWidth = -1,
    previous = -1,
    dest = -1,
    launched = -12,
    focus = 0
  const { ship, plume } = shipModel()
  ship.name = 'flyby'
  scene.add(ship)
  const foreground = drift(scene, view)
  return () => {
    const { t, pan, half, selected, hovered, compact, dpr } = view
    if (lastWidth !== half.x) {
      lastWidth = half.x
      const rng = generator(7337)
      for (let i = 0; i < n; i++) {
        const a = seeds.getX(i) * tau,
          far = i % 2
        const theta = half.x < 2.91 ? 0 : far ? 0.128 : -0.145
        const spread = 0.012 + 0.047 * rng() ** 4
        const x =
          half.x * (far ? 1.22 : 0.87) * Math.cos(a) + (rng() - 0.5) * spread
        const y = (far ? 1.962 : 1.524) * Math.sin(a) + (rng() - 0.5) * spread
        coords.setXYZ(
          i,
          x * Math.cos(theta) - y * Math.sin(theta),
          0.25 + x * Math.sin(theta) + y * Math.cos(theta),
          -3.46 + 0.042 * Math.cos(a),
        )
      }
      coords.needsUpdate = true
    }
    if (previous !== selected) {
      if (previous >= 0) {
        start.copy(planets[previous].position)
        end.copy(planets[selected].position)
        launched = t
      }
      previous = selected
    }
    if (hovered >= 0 && selected !== hovered) {
      dest = hovered
      start.copy(planets[selected].position)
      end.copy(planets[dest].position)
    }
    const target =
      hovered >= 0 && hovered !== selected
        ? 1
        : 1 - smooth(0.12, 1.03, t - launched)
    focus += (target - focus) * (view.reduce ? 1 : 1 - Math.exp(-8 * view.dt))
    const live = focus > 0.006
    lane.position.set(0.22 * pan.x, 0.22 * pan.y, 0)
    if (live) {
      for (let i = n; i < n + 150; i++) {
        const u = seeds.getX(i),
          s = Math.sin(u * Math.PI)
        point.lerpVectors(start, end, u)
        coords.setXYZ(
          i,
          point.x,
          point.y + s * 0.52 + 0.02 * (seeds.getY(i) - 0.5),
          point.z - 0.13 * s,
        )
      }
      coords.needsUpdate = true
    }
    geo.setDrawRange(0, live ? n + 150 : compact ? 1200 : n)
    material.uniforms.power.value = focus
    material.uniforms.phase.value =
      (t - launched < 1 ? t - launched : t * 0.62) % 1
    material.uniforms.dpr.value = dpr
    const u = (t % (view.demo ? 24 : 74)) / (view.demo ? 24 : 74)
    ship.visible = !view.reduce && u > 0.52 && u < 0.592
    if (ship.visible) {
      const v = (u - 0.52) / 0.072
      ship.position.set(
        (v - 0.5) * half.x * 1.95,
        -1.24 + 0.62 * v + 0.13 * Math.sin(v * Math.PI),
        11 + 2.4 * Math.sin(Math.PI * v),
      )
      ship.scale.setScalar(0.079 + 0.086 * Math.sin(Math.PI * v))
      ship.rotation.set(
        0.19,
        0.25 * Math.cos(v * Math.PI),
        0.17 + 0.14 * Math.cos(Math.PI * v),
      )
      plume.material.uniforms.burn.value = 0.94
    }
    foreground()
  }
}
function drift(scene: T.Scene, view: View) {
  const rng = generator(5317),
    n = 34
  const geo = new T.BufferGeometry()
  geo.setAttribute(
    'position',
    new T.Float32BufferAttribute(Array.from({ length: n * 3 }, rng), 3),
  )
  const m = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      time,
      halfSize: { value: view.half },
      pan: { value: view.pan },
      dpr: { value: 1 },
    },
    vertexShader: `
   uniform vec2 halfSize,pan; uniform float time,dpr;varying float a,rock;
   void main(){
     float s=position.z;
     rock=step(.89,s);
     float u=fract(position.y+.013*time+.008*time*s);
     vec2 p=vec2(sign(position.x-.5)*(.9+.26*sin(s*89.+time*.14)),u*2.4-1.2);
     vec3 q=vec3(p*halfSize*.7-pan*1.54,12.+3.*position.z);
     gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);
     gl_PointSize=dpr*(10.+32.*s+38.*rock);
     a=(.035+.09*s)*smoothstep(.01,.23,u)*(1.-smoothstep(.77,.99,u));
   }`,
    fragmentShader: `
     varying float a,rock;
     void main(){
       vec2 p=gl_PointCoord-.5;
       float d=length(p)+rock*.044*sin(6.*atan(p.y,p.x));
       vec3 ink=mix(vec3(.76,.85,1.),vec3(.04,.031,.089)+vec3(.34,.23,.18)*smoothstep(-.3,.3,-p.y-p.x),rock);
       gl_FragColor=vec4(ink,a*(1.-smoothstep(.05,.46,d))*(1.+2.5*rock));
     }`,
  })
  const dust = new T.Points(geo, m)
  dust.frustumCulled = false
  dust.renderOrder = 8
  scene.add(dust)
  return () => {
    geo.setDrawRange(0, view.compact ? 11 : n)
    m.uniforms.dpr.value = view.dpr
  }
}
