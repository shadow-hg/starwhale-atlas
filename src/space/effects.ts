import * as T from 'three'
import { type Globe } from './atlas'
import { env } from './climate'
import { time, grain } from './light'
import { type Pen, vec, generator, smooth, tau } from './geometry'

const additive = {
  transparent: true,
  blending: T.AdditiveBlending,
  depthWrite: false,
}
let falloff: T.CanvasTexture
// Only light sources carry halos. A depth-tested sprite avoids a full-screen bloom pass.
export function glow(
  parent: T.Object3D,
  p: T.Vector3,
  ink: string,
  size: number,
  power = 0.56,
) {
  if (!falloff) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 128
    const c = canvas.getContext('2d')!,
      gradient = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    for (const [k, a] of [
      [0, 1],
      [0.09, 0.82],
      [0.25, 0.38],
      [0.47, 0.15],
      [0.72, 0.046],
      [1, 0],
    ])
      gradient.addColorStop(k, 'rgba(255,255,255,' + a + ')')
    c.fillStyle = gradient
    c.fillRect(0, 0, 128, 128)
    falloff = new T.CanvasTexture(canvas)
  }
  const o = new T.Sprite(
    new T.SpriteMaterial({
      ...additive,
      map: falloff,
      color: ink,
      opacity: power,
    }),
  )
  o.position.copy(p)
  o.scale.setScalar(size)
  o.renderOrder = 2
  parent.add(o)
  return o
}

export function place(root: T.Object3D, p: Pen) {
  const g = new T.Group()
  g.applyMatrix4(p.frame)
  root.add(g)
  return g
}
export function cone(
  root: T.Object3D,
  tint: string,
  radius: number,
  length: number,
) {
  const g = new T.CylinderGeometry(radius, 0.007, length, 28, 1, true)
  g.translate(0, length / 2, 0)
  g.rotateX(Math.PI / 2)
  const m = new T.Mesh(
    g,
    new T.ShaderMaterial({
      ...additive,
      side: T.DoubleSide,
      forceSinglePass: true,
      uniforms: { ink: { value: new T.Color(tint) }, power: { value: 0.22 } },
      vertexShader: `varying vec2 st;varying float sideFade;
      void main(){st=uv;
        vec4 p=modelViewMatrix*vec4(position,1.);
        sideFade=abs(dot(normalize(normalMatrix*normal),normalize(-p.xyz)));
        gl_Position=projectionMatrix*p;
      }`,
      fragmentShader: `varying vec2 st;varying float sideFade;uniform vec3 ink;uniform float power;
  void main(){gl_FragColor=vec4(ink,power*smoothstep(.04,.69,sideFade)*pow(1.-st.y,1.8)*(.69+.31*cos(st.x*6.283)));}`,
    }),
  )
  m.renderOrder = 2
  root.add(m)
  return m
}

export function ribbon(
  w: Globe,
  kind: 'polar' | 'rainbow' | 'fog',
  at: T.Vector3,
  width: number,
  height: number,
) {
  const geo = new T.PlaneGeometry(width, height, 64, 10)
  const o = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      ...additive,
      side: T.DoubleSide,
      forceSinglePass: true,
      defines: { MODE: kind === 'polar' ? 1 : kind === 'rainbow' ? 2 : 3 },
      uniforms: { time, field: grain, power: { value: 0 } },
      vertexShader: `varying vec2 q; uniform float time;
  void main(){
   q=uv;vec3 p=position;
   #if MODE==1
   p.y+=.086*sin(uv.x*7.+time*.54)+.064*sin(uv.x*12.-time*.31);
   p.z+=.27*sin(uv.x*6.);
   #elif MODE==2
   p.y+=.73*sqrt(max(0.,1.-pow(abs(uv.x*2.-1.),2.)))-.43;
   #else
   p.y+=.079*sin(uv.x*4.+time*.55);
   #endif
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }`,
      fragmentShader: `varying vec2 q;uniform sampler2D field;uniform float time,power;
  void main(){
   float edge=pow(max(0.,sin(q.x*3.14159)),.65);
   float u=texture2D(field,vec2(q.x*.26+time*.018,q.y*.031)).r;
   #if MODE==1
    float ray=texture2D(field,vec2(q.x*3.+.024*sin(q.y*4.+time*.2)-time*.023,u*.2)).g;
    vec3 c=mix(vec3(.15,1.,.74),vec3(.48,.31,1.),smoothstep(.21,.88,q.y));
    float a=smoothstep(.0,.14,q.y)*pow(1.-q.y,1.4)*(.33+ray*.6+.8*u);
   #elif MODE==2
    vec3 c=.51+.46*cos(6.28*(q.y*.74+vec3(.1,.49,.81)));
    float a=sin(q.y*3.14159);
   #else
    vec3 c=vec3(.53,.69,1.);
    float a=sin(q.y*3.14159)*u;
   #endif
   gl_FragColor=vec4(c,edge*power*a);
  }`,
    }),
  )
  o.position.copy(at)
  o.renderOrder = 2
  o.name = kind
  const weather = kind !== 'fog'
  const space = weather ? w.sky : w.root
  space.add(o)
  o.frustumCulled = false
  w.anim.push((t) => {
    const a = w.activity
    if (weather) {
      o.position.x = at.x + 0.045 * Math.sin(t * 0.12)
      o.position.y = at.y + 0.025 * Math.sin(t * 0.24)
    }
    const rain = 1 - smooth(7, 16, t - a.trigger)
    const opacity =
      kind === 'polar'
        ? (0.44 + 0.28 * env.night.value + 0.24 * a.interest) *
          (0.34 + 0.66 * Math.max(a.interest, 0.5 + 0.5 * Math.cos(t * 0.092)))
        : kind === 'rainbow'
          ? 0.47 * Math.max(rain, smooth(0.46, 0.94, Math.sin(t * 0.1)))
          : w.id === 0
            ? 0.05 + 0.36 * env.dawn.value + 0.2 * env.shower.value
            : 0.23 + 0.15 * env.dawn.value
    const strength = opacity * (env.compact.value ? 0.82 : 1)
    o.visible = strength > 0.004
    o.material.uniforms.power.value = strength
  })
  return o
}

export function fireflies(w: Globe) {
  const rnd = generator(257)
  const geom = new T.BufferGeometry(),
    pts = []
  for (let j = 0; j < 95; j++) {
    const x = rnd() * 1.62 - 0.82,
      z = 0.28 + rnd() * 0.8
    pts.push(
      ...w
        .plot(x, z, 0.047 + rnd() * 0.22)
        .point()
        .toArray(),
    )
  }
  geom.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
  const swarm = new T.Points(
    geom,
    new T.ShaderMaterial({
      ...additive,
      uniforms: { time, night: env.night, call: { value: 0 } },
      vertexShader: `uniform float time,night,call;varying float v;
   void main(){
    float i=float(gl_VertexID);
    vec3 p=position+.054*vec3(cos(time*.81+i),sin(i+time*1.2),sin(i*8.+time*.65));
    p.y+=call*(.16+.14*cos(i));
    v=(.7*night+.83*call)*pow(.5+.5*cos(i*7.+time*2.36),2.);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    gl_PointSize=max(1.,length(modelViewMatrix[0].xyz)*(3.+v*7.)*3.*projectionMatrix[1][1]/gl_Position.w);
   }`,
      fragmentShader: `varying float v;void main(){
    vec2 p=gl_PointCoord-.5;float r=dot(p,p);
    gl_FragColor=vec4(1.,.84,.25,v*(exp(-r*19.)*.5+exp(-r*112.)));
  }`,
    }),
  )
  swarm.renderOrder = 2
  w.root.add(swarm)
  w.anim.push((t) => {
    swarm.material.uniforms.call.value =
      1 - smooth(0.4, 2.6, t - w.activity.hello)
    swarm.visible = env.night.value + swarm.material.uniforms.call.value > 0.01
    geom.setDrawRange(0, w.activity.active ? 95 : 20)
  })
}

export function lighthouseBeam(w: Globe, base: Pen) {
  const mount = place(w.root, base.at(0, 1.03, 0))
  const aim = new T.Group()
  mount.add(aim)
  const shaft = cone(aim, '#ffce76', 0.94, 5.4)
  const spot = glow(mount, vec(), '#ffb54d', 1.64)
  w.anim.push((t) => {
    aim.rotation.set(0.43, t * 0.72, 0, 'YXZ')
    const power = 0.13 + 0.29 * env.night.value + 0.1 * Math.sin(t * 0.72) ** 6
    shaft.material.uniforms.power.value = power * (env.compact.value ? 0.63 : 1)
    spot.material.opacity = (power + 0.37) * (env.compact.value ? 0.74 : 1)
    aim.getWorldPosition(env.beacon.value)
    aim.getWorldDirection(env.beam.value)
  })
}

// Ripples and foam follow the actual hull, including its changes of course.
export function wake(w: Globe, hull: T.Group, size: number) {
  const geom = new T.PlaneGeometry(2, 1.35, 18, 8)
  const mesh = new T.Mesh(
    geom,
    new T.ShaderMaterial({
      ...additive,
      side: T.DoubleSide,
      forceSinglePass: true,
      uniforms: { time },
      vertexShader: `varying vec2 q;void main(){q=uv;vec3 p=position;

   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader: `varying vec2 q;uniform float time;
   void main(){
    float x=1.-q.x;
    float y=abs(q.y-.5);
    float d=y-.075-x*.35+.018*cos(43.*x+4.*time);
    float a=exp(-abs(d)*(42.-22.*x))*(1.-x)*smoothstep(.0,.14,x);
    float b=exp(-abs(d+.068)*59.)*sin(23.*x+3.*time);
    gl_FragColor=vec4(.66,1.,1.,max(0.,a+.18*b*(1.-x)));
   }`,
    }),
  )
  mesh.frustumCulled = false
  mesh.renderOrder = 1
  // Trail the actual path in the planet frame. Previous ripples stay on
  // the surface while the hull changes tack and rolls independently.
  w.root.add(mesh)
  const axis = vec(),
    radial = vec(),
    point = vec(),
    forward = vec()
  const pivot = hull.parent!
  pivot.updateMatrix()
  const coords = geom.attributes.position
  const crossSection = geom.attributes.uv
  w.anim.push((t) => {
    if (!w.activity.active) {
      mesh.visible = false
      return
    }
    mesh.visible = true
    for (let i = 0; i < 19; i++) {
      const age = 1 - i / 18
      const phase = 0.175 * (t - 6.3 * age) + size * 4
      radial
        .set(0.61 * Math.sin(phase), 0, 0.19 * Math.cos(phase))
        .applyMatrix4(pivot.matrix)
        .normalize()
      forward
        .set(0.61 * Math.cos(phase), 0, -0.19 * Math.sin(phase))
        .transformDirection(pivot.matrix)
      axis.crossVectors(radial, forward).normalize()
      for (let j = 0; j < 9; j++) {
        const idx = j * 19 + i
        point
          .copy(radial)
          .addScaledVector(
            axis,
            (crossSection.getY(idx) - 0.5) * size * (0.71 + 0.44 * age),
          )
          .setLength(1.0047)
        coords.setXYZ(idx, point.x, point.y, point.z)
      }
    }
    coords.needsUpdate = true
  })
}
