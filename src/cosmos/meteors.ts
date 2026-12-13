import * as T from 'three'
import { env } from '../space/climate'
import { clamp, smooth, tau, vec } from '../space/geometry'
import type { Sparks } from './sparks'
import type { View } from './view'

type Kind = 'silver' | 'aurora' | 'comet'
const range = (lo: number, hi: number) => lo + Math.random() * (hi - lo)
const interval = {
  silver: [5, 12],
  aurora: [20, 40],
  comet: [120, 240],
  shower: [300, 600],
} as const
const preview = {
  silver: [3, 5],
  aurora: [8, 14],
  comet: [29, 36],
  shower: [31, 37],
} as const

// Local X points towards the head. A narrow ion trail and a spreading dust
// fan have different color, curvature and falloff, but share a single quad.
const fs = `
  varying vec2 vUv;
  uniform float kind,fade,clock,span;
  void main(){
    vec2 p=vec2((vUv.x-.86)*span,vUv.y-.5);
    float tail=clamp(-p.x/(span*.86),0.,1.);
    float comet=step(1.5,kind);
    float color=step(.5,kind);
    float r=length(p);
    float y=p.y-.24*comet*tail*tail;
    float w=.016+color*.003+comet*.001;
    float core=exp(-abs(p.y)/(w*(1.-tail*.64)));
    float dust=exp(-abs(y)/(.033+tail*(.075+.216*comet)));
    float fan=exp(-abs(y-.12*tail)/(.034+.185*tail));
    fan*=.76+.23*sin(46.*y+tail*3.-clock*.79);
    float filament=exp(-abs(y+tail*(.093+.017*sin(clock*1.7+tail*8.)))*60.);
    float trail=(core*(1.41-comet*.63)+.84*dust*color+filament*comet*.41+fan*comet*.78)
             *pow(1.-tail,1.12)*(1.-smoothstep(-.01,.018,p.x));
    vec3 base=mix(vec3(.65,.78,1.),mix(vec3(.24,.9,1.),vec3(.64,.23,.98),smoothstep(.02,.72,tail)),color);
    vec3 rgb=trail*mix(base,vec3(1.),core*.58*(1.-tail))+vec3(.16,.054,.27)*fan*comet*(1.-tail)*step(p.x,0.)+
        base*(.79*exp(-r*10.)+.23*exp(-r*5.))+
        vec3(1.,.96,.84)*(1.6*exp(-r*r*520.)+.67*exp(-abs(p.x*p.y)*800.-r*10.));
    gl_FragColor=vec4(rgb,fade*(1.-smoothstep(.3,.5,abs(p.y)))*smoothstep(0.,.062,vUv.x));
  }`

export function meteors(scene: T.Scene, view: View, near: Sparks, far: Sparks) {
  const quad = new T.PlaneGeometry(1, 1)
  const slots = Array.from({ length: 12 }, () => {
    const mat = new T.ShaderMaterial({
      uniforms: {
        kind: { value: 0 },
        fade: { value: 0 },
        clock: { value: 0 },
        span: { value: 1 },
      },
      blending: T.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      vertexShader: `varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: fs,
    })
    const mesh = new T.Mesh(quad, mat)
    mesh.visible = false
    scene.add(mesh)
    return {
      mesh,
      from: vec(),
      to: vec(),
      head: vec(),
      direction: vec(),
      start: -100,
      duration: 1,
      length: 1,
      thickness: 1,
      accum: 0,
    }
  })
  const due = view.demo
    ? { silver: 2.75, aurora: 5.15, comet: 1.24, shower: 12 }
    : {
        silver: range(5, 8),
        aurora: range(20, 33),
        comet: range(120, 240),
        shower: range(300, 600),
      }
  const events = Object.keys(due) as (keyof typeof due)[]
  let rain = 0,
    drop = 0,
    slope = 0,
    side = 1,
    serial = 0
  function launch(kind: Kind, shower = false) {
    const slot = slots.find((s) => !s.mesh.visible)
    if (!slot) return
    const { half, demo } = view
    const comet = kind === 'comet',
      tinted = kind !== 'silver'
    const front = shower
      ? rain % 4 === 1
      : kind === 'aurora'
        ? demo || Math.random() < 0.73
        : comet
          ? !demo && Math.random() < 0.36
          : serial % 3 === 0
    const dir = shower ? side : comet || serial % 4 !== 3 ? -1 : 1
    const scale = Math.min(1.25, Math.max(0.58, half.x * 0.22))
    let x = shower ? range(-0.24, 1.18) : range(0.15, 1.14)
    let y = shower ? range(0.68, 1.16) : range(0.15, 1.08)
    let travel = shower ? range(2.7, 5.5) : range(2.6, 4.75)
    let angle = shower ? slope + range(-0.036, 0.036) : range(0.22, 0.62)
    if (comet) {
      x = 1.19
      y = demo ? 0.823 : range(0.5, 0.89)
      travel = (half.x * 2.58) / scale
      angle = 1.12 / (travel * scale)
    } else if (!shower && front) {
      // A close pass in front of the lit hemisphere.
      x = range(0.46, 0.89)
      y = serial === 0 ? 0.66 : range(0.07, 0.83)
      travel = (half.x * (x + 0.85)) / scale
      angle = range(1.58, 2.78) / (travel * scale)
    } else if (!shower && serial % 3 === 1 && kind === 'silver') {
      // Begin behind the central world, then emerge into open sky.
      x = 0.04
      y = 0.12
      travel = (half.x * 1.01) / scale
      angle = 0.26
    }
    if (demo && kind === 'aurora' && !shower) {
      x = 0.89
      y = 0.48
      travel = (half.x * 1.74) / scale
      angle = 2.17 / (travel * scale)
    }
    const z = front ? range(5.4, 7.9) : range(-17, -7)
    // Frame each flight at launch, then leave its trail in world space.
    const units = view.unitsAt(z)
    slot.from.set(-dir * x * half.x * units, y * 3 * units, z)
    slot.to
      .copy(slot.from)
      .add(
        vec(
          dir * travel * scale * units,
          -travel * scale * angle * units,
          front ? 1.25 : -3,
        ),
      )
    slot.direction.subVectors(slot.to, slot.from)
    slot.direction.divideScalar(Math.hypot(slot.direction.x, slot.direction.y))
    slot.mesh.name = kind
    slot.mesh.rotation.z = Math.atan2(slot.direction.y, slot.direction.x)
    slot.mesh.renderOrder = front ? 5 : -5
    slot.duration = comet
      ? demo
        ? 12.4
        : 16.4
      : demo && tinted && !shower
        ? 2.45
        : range(0.8, 1.32) * (tinted ? 1.55 : 1) * (front ? 0.85 : 1)
    slot.length =
      (comet ? 3.33 : tinted ? 1.73 : 1.14) * scale * (front ? 1.21 : 1)
    slot.thickness =
      (comet ? 0.906 : tinted ? 0.344 : 0.213) * (front ? 1.22 : 1)
    slot.mesh.material.uniforms.kind.value = comet ? 2 : tinted ? 1 : 0
    slot.start = view.t
    slot.accum = 0
    slot.mesh.visible = true
    if (!shower && kind === 'silver') serial++
  }
  function tick() {
    if (view.reduce) return
    for (const kind of events) {
      if (view.t < due[kind]) continue
      if (kind === 'shower') {
        rain = view.compact ? 8 : 17
        side = Math.random() < 0.75 ? -1 : 1
        slope = range(0.4, 0.7)
        drop = view.t
      } else launch(kind)
      const [a, b] = (view.demo ? preview : interval)[kind]
      due[kind] = view.t + range(a, b)
    }
    if (rain && view.t >= drop) {
      launch(rain % 5 ? 'silver' : 'aurora', true)
      rain--
      drop = view.t + range(0.12, 0.45)
    }
    env.flash.value.w = 0
    for (const s of slots) {
      const { mesh, head, direction: d } = s
      if (!mesh.visible) continue
      const age = (view.t - s.start) / s.duration
      if (age >= 1) {
        mesh.visible = false
        continue
      }
      const front = s.from.z > 0
      const u = mesh.material.uniforms
      const kind = u.kind.value
      const fade = smooth(0, 0.096, age) * (1 - smooth(0.73, 1, age))
      head.lerpVectors(s.from, s.to, age)
      head.x += view.pan.x * (front ? -0.6 : 0.43)
      head.y += view.pan.y * (front ? -0.6 : 0.43)
      const len = s.length * (0.44 + 0.56 * smooth(0, 0.19, age))
      const w = Math.max(
        s.thickness * (view.compact ? 0.77 : 1),
        view.px * (kind ? 32 : 22),
      )
      mesh.scale.set(len, w, 1)
      mesh.position.copy(head).addScaledVector(d, -0.36 * len)
      mesh.position.z = head.z
      u.fade.value = fade * (front ? 0.91 : 0.82)
      u.clock.value = view.t
      const energy = fade * (kind === 2 ? 0.91 : kind === 1 ? 0.77 : 0.48)
      if (energy > env.flash.value.w)
        env.flash.value.set(head.x, head.y, 0, energy)
      u.span.value = len / w
      s.accum +=
        view.dt *
        fade *
        (kind === 2 ? 94 : kind ? 49 : 14) *
        (view.compact ? 0.44 : 1)
      while (s.accum >= 1) {
        s.accum--
        const l = Math.random() ** 2 * len * 0.59,
          spread = (kind === 2 ? 0.176 : kind ? 0.104 : 0.043) * range(-1, 1)
        ;(front ? near : far).emit(
          head.x - d.x * l,
          head.y - d.y * l,
          head.z,
          -d.x * 0.074,
          spread,
          -0.024,
          range(0.26, kind === 2 ? 1.5 : 0.82),
          range(1.7, kind ? 6.9 : 4.5),
          kind ? 0.55 : 0.93,
          range(0.57, 0.92),
          1,
        )
      }
    }
  }

  function hit(p: T.Vector2, blocked: boolean) {
    for (const s of slots) {
      if (
        !s.mesh.visible ||
        s.mesh.material.uniforms.fade.value < 0.1 ||
        (blocked && s.head.z < 0)
      )
        continue
      const units = view.unitsAt(s.head.z)
      const x = p.x * units + view.pan.x - s.head.x,
        y = p.y * units + view.pan.y - s.head.y
      const tail = s.mesh.scale.x * 0.72
      const l = clamp(-(x * s.direction.x + y * s.direction.y) / tail) * tail
      const d = Math.hypot(x + l * s.direction.x, y + l * s.direction.y)
      if (
        d <
        Math.max(
          (view.compact ? 21 : 14) * view.px * units,
          s.thickness * 0.134,
        )
      )
        return vec(
          s.head.x - l * s.direction.x,
          s.head.y - l * s.direction.y,
          s.head.z,
        )
    }
  }
  function burst(p: T.Vector3) {
    const n = view.compact ? 18 : 38
    for (let i = 0; i < n; i++) {
      const a = (tau * i) / n,
        r = range(0.23, 0.79)
      ;(p.z > 0 ? near : far).emit(
        p.x,
        p.y,
        p.z,
        Math.cos(a) * r,
        Math.sin(a) * r,
        range(-0.41, 0.41),
        range(0.48, 1.12),
        i === 0 ? 28 : range(4.2, 11),
        i % 3 ? 0.55 : 1,
        0.83,
        i % 3 ? 1 : 0.47,
      )
    }
  }
  return { tick, hit, burst }
}
