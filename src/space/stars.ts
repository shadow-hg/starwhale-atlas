import * as T from 'three'
import { generator, smooth } from './geometry'
import { env } from '../space/climate'
import { time } from './light'
import { layoutScale, type View } from '../cosmos/view'

// Each quad has an individual depth, luminosity and radius in CSS pixels.
// The displaced center is shared with hit testing for the brighter fixed stars.
export function stars(scene: T.Scene, view: View, planets: T.Group[]) {
  const rng = generator(643)
  const anchors = [
    [-0.368, 0.782, 11],
    [-0.858, 0.134, 10],
    [0.338, -0.542, 9],
    [0.826, 0.628, 12],
    [-0.448, -0.712, 8],
    [0.711, -0.175, 8],
    [-0.071, 0.895, 8],
    [0.92, -0.315, 9],
    [-0.427, 0.075, 9],
  ]
  // Overscan the star field so pulling the camera back reveals more stars.
  const bright = Array.from({ length: 490 }, (_, i) => {
    const [x, y, r] = anchors[i] ?? [
      (rng() * 2 - 1) * 1.3,
      (rng() * 2 - 1) * 1.3,
      1.8 + 7 * rng() ** 4,
    ]
    return { x, y, r, seed: rng() }
  })
  const uniforms = {
    uTime: time,
    cetacean: env.whaleLight,
    ship: env.ship,
    jet: env.jet,
    beacon: env.beacon,
    beam: env.beam,
    veil: { value: Array.from({ length: 5 }, () => new T.Vector3()) },
    eye: { value: 48 },
    halfSize: { value: view.half },
    pan: { value: view.pan },
    mouse: { value: view.cursor },
    pull: { value: 0 },
    pixel: { value: 1 },
    warp: { value: 0 },
    direction: { value: view.direction },
  }
  function layer(mode: number, n: number, z: number) {
    const g = new T.InstancedBufferGeometry(),
      quad = new T.PlaneGeometry(2, 2)
    g.setIndex(quad.getIndex())
    g.setAttribute('position', quad.attributes.position)
    const spots = []
    for (let i = 0; i < n; i++) {
      if (mode === 1) {
        const { x, y, r, seed } = bright[i]
        spots.push(x, y, r, seed)
      } else {
        const x = rng() * 2 - 1
        // A mottled population traces the distant plane of the Milky Way.
        const y =
          mode === 0 && i % 4 === 0
            ? 0.61 * x +
              0.11 -
              0.24 * Math.sin((x + 1) * 2.9) +
              0.36 * (rng() + rng() - 1)
            : rng() * 2 - 1
        spots.push(
          x * (mode === 0 ? 1.25 : 1.6),
          y * (mode === 0 ? 1.25 : 1.6),
          mode === 0 ? 0.49 + rng() ** 5 * 1.25 : 1.5 + rng() ** 3 * 5.4,
          rng(),
        )
      }
    }
    g.setAttribute(
      'spot',
      new T.InstancedBufferAttribute(new Float32Array(spots), 4),
    )
    const lens = { value: 1 }
    const m = new T.ShaderMaterial({
      defines: { LAYER: mode },
      uniforms: { ...uniforms, lens },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
        uniform float uTime,pixel,pull,warp,lens,eye;
        uniform vec4 cetacean,ship,jet;
        uniform vec3 beacon,beam,veil[5];
        uniform vec2 pan,halfSize,mouse,direction;
        attribute vec4 spot;
        varying vec2 q;
        varying vec4 tint;
        void main(){
          float s=spot.w;
          vec2 p=spot.xy*halfSize*lens;
          float flick=.5+.5*sin(s*300.+uTime*(.54+s*1.6));
          float r=spot.z;
          vec3 ink=mix(vec3(.55,.8,1.),vec3(1.,.804,.45),smoothstep(.56,.68,s));
          float alpha=1.;
          float stretch=0.;
          #if LAYER==0
            p-=pan*(.087+.09*s);
            alpha=(.3+s*.59)*(.77+.23*flick);
            stretch=warp*(1.+6.*s)*smoothstep(.48,.94,s);
            alpha*=1.-.53*warp;
          #elif LAYER==1
            p-=pan*(.24+s*.34);
            r*=.78+.34*flick;
            alpha=.34+.65*flick;
            stretch=warp*(4.+16.*s);
          #else
            p-=pan*(1.8+2.8*s);
            r*=sqrt(lens);
            p+=vec2(cos(s*113.+uTime*.19),sin(s*37.+uTime*.13))*.127;
            vec2 delta=mouse-p;
            float force=exp(-dot(delta,delta)*3.7)*pull;
            p+=force*(delta*.4+vec2(-delta.y,delta.x)*.26);
            float edge=smoothstep(.22,.76,abs(spot.x));
            p+=warp*(direction*.19+spot.xy*(.18+.26*s));
            alpha=(.11+.36*edge)*(.55+.45*flick)+force*.46+warp*edge*.41;
            r+=force*2.8;
            stretch=warp*edge*(11.+37.*s);
          #endif
          vec2 deltaWhale=p-(cetacean.xy-pan)*48./max(.1,eye-cetacean.z);
          #if LAYER==2
           float swirl=cetacean.w*exp(-dot(deltaWhale,deltaWhale)*.87);
           p+=vec2(-deltaWhale.y,deltaWhale.x)*swirl*.26;
           vec2 nearJet=p-(jet.xy-pan)*48./(eye-jet.z);
           float kick=jet.w*exp(-dot(nearJet,nearJet)*6.);
           p+=nearJet*kick*.78;
           alpha+=kick*.42;
           vec2 rel=p-(beacon.xy-pan)*48./(eye-beacon.z);
           float a=dot(rel,beam.xy)/max(.01,length(beam.xy));
           float beamGlow=smoothstep(.0,.13,a)*exp(-a*a*1.04-42.*abs(dot(rel,rel)-a*a));
           alpha+=beamGlow*.47;
           ink=mix(ink,vec3(1.,.76,.36),beamGlow);
          #else
           vec2 shipDelta=p-(ship.xy-pan)*48./(eye-ship.z);
           float hull=ship.w*48./(eye-ship.z);
           alpha*=smoothstep(hull*.4,hull*1.75+.001,length(shipDelta));
           #if LAYER==1
            for(int i=0;i<5;i++)alpha*=smoothstep(veil[i].z*.86,veil[i].z*1.15+.001,distance(veil[i].xy,p));
           #endif
           deltaWhale.x*=.34;
           alpha*=1.-.85*cetacean.w*exp(-dot(deltaWhale,deltaWhale)*8.);
          #endif
          vec2 axis=normalize(direction+spot.xy*.28);
          vec2 deltaXY=axis*(r+stretch)*position.x+vec2(-axis.y,axis.x)*position.y*r;
          vec2 offset=deltaXY;
          q=vec2(position.x,position.y);
          if(stretch<.01)q=offset/r;
          tint=vec4(ink,alpha);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(0.,0.,0.,1.);
          gl_Position.xy=(p+offset*pixel)*gl_Position.w/halfSize;
        }`,
      fragmentShader: `
        varying vec4 tint; varying vec2 q;
        void main(){
          vec2 v=abs(q);
          float r=length(v);
          #if LAYER==0
            float a=1.-smoothstep(.05,1.,r);
          #elif LAYER==1
            float a=exp(-r*r*13.)*.45+exp(-r*r*62.)+.9*exp(-v.x*v.y*95.-r*2.8);
          #else
            float a=exp(-r*r*5.)*.66+exp(-r*r*39.);
          #endif
          gl_FragColor=vec4(tint.rgb,tint.a*a);
        }`,
    })
    const mesh = new T.Mesh(g, m)
    mesh.frustumCulled = false
    mesh.renderOrder = [-16, -12, 7][mode]
    mesh.position.z = z
    scene.add(mesh)
    return {
      lens,
      update(count: number) {
        lens.value = layoutScale(z) / view.unitsAt(z)
        g.instanceCount = count
      },
    }
  }
  const far = layer(0, 13000, -49),
    mid = layer(1, bright.length, -30),
    close = layer(2, 360, 9)
  const path = new T.BufferGeometry()
  const pos = new T.BufferAttribute(new Float32Array(8 * 3), 3)
  path.setAttribute('position', pos)
  const line = new T.Line(
    path,
    new T.LineBasicMaterial({
      color: 0xffe1a0,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  line.name = 'constellation'
  const nodes = new T.Points(
    path,
    new T.ShaderMaterial({
      uniforms: { a: { value: 1 }, dpr: { value: 1 } },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `uniform float dpr;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=22.*dpr;}`,
      fragmentShader: `uniform float a;void main(){vec2 q=abs(gl_PointCoord*2.-1.);float r=length(q);gl_FragColor=vec4(1.,.8,.43,a*(exp(-q.x*q.y*75.-r*2.)+exp(-r*r*8.)));}`,
    }),
  )
  for (const m of [line, nodes]) {
    m.frustumCulled = false
    m.renderOrder = -10
    scene.add(m)
  }
  type Star = (typeof bright)[number]
  function spot(s: Star, out = new T.Vector2()) {
    return out
      .set(s.x * view.half.x, s.y * 3)
      .multiplyScalar(mid.lens.value)
      .addScaledVector(view.pan, -(0.24 + 0.34 * s.seed))
  }
  const probe = new T.Vector2()
  let chain: Star[] = [],
    started = -20
  const visible = () => (view.compact ? 221 : bright.length)
  function nearest(p: T.Vector2) {
    if (view.warp > 0.12 || view.reduce) return
    let best = Infinity,
      match: Star | undefined
    for (let i = 0; i < visible(); i++) {
      const s = bright[i],
        d = spot(s, probe).distanceToSquared(p)
      if (
        d < best &&
        d < ((view.compact ? 19 : 11) + s.r) ** 2 * view.px ** 2
      ) {
        best = d
        match = s
      }
    }
    return match
  }
  function connect(star: Star) {
    chain = [star]
    const head = spot(star)
    const pool = bright
      .slice(0, visible())
      .filter(
        (s) =>
          s !== star &&
          spot(s).distanceTo(head) < Math.min(1.62, view.half.x * 0.83),
      )
    while (chain.length < 8 && pool.length) {
      const pos = spot(chain[chain.length - 1])
      const cost = (s: Star) =>
        Math.abs(spot(s).distanceTo(pos) - 0.31) +
        spot(s).distanceTo(head) * 0.2
      pool.sort((a, b) => cost(a) - cost(b))
      chain.push(pool.shift()!)
    }
    started = view.t
  }
  function tick() {
    const { px, warp, pull, compact, pan, dpr, t } = view
    uniforms.veil.value.forEach((v, i) => {
      const world = planets[(i + view.selected) % planets.length]
      const ratio = view.unitsAt(world.position.z)
      v.set(
        (world.position.x - view.pan.x) / ratio,
        (world.position.y - view.pan.y) / ratio,
        world.visible ? world.scale.x / ratio : 0,
      )
    })
    uniforms.eye.value = view.camera.position.z
    uniforms.pixel.value = px
    uniforms.warp.value = warp
    uniforms.pull.value = pull
    far.update(
      Math.min(
        compact ? 2400 : 13000,
        Math.floor((innerWidth * innerHeight) / 165),
      ),
    )
    close.update(compact ? 120 : 360)
    mid.update(visible())
    const age = t - started
    line.visible = nodes.visible = age < 5 && chain.length > 1
    if (!line.visible) return
    const n = Math.min(chain.length - 1, age * 6)
    const units = view.unitsAt(-29.95)
    let last = spot(chain[0])
    for (let i = 0; i < chain.length; i++) {
      const p = spot(chain[i])
      const at = last.clone().lerp(p, smooth(i - 1, i, n))
      pos.setXYZ(i, at.x * units + pan.x, at.y * units + pan.y, -29.95)
      last = p
    }
    pos.needsUpdate = true
    path.setDrawRange(0, Math.min(chain.length, Math.ceil(n) + 1))
    const a = 1 - smooth(2.75, 5, age)
    line.material.opacity = a * 0.67
    nodes.material.uniforms.a.value = a
    nodes.material.uniforms.dpr.value = dpr
  }
  return { nearest, connect, tick }
}
