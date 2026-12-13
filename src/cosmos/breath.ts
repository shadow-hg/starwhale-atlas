import * as T from 'three'
import { generator, tau, smooth, vec } from '../space/geometry'
import type { View } from './view'

// Particles travel from the blowhole to a constellation in the same scene.
export function breath(scene: T.Scene, view: View) {
  const rnd = generator(109)
  const total = 224
  const seeds = Array.from({ length: total }, () => [
    rnd(),
    rnd(),
    rnd(),
    rnd(),
  ])
  const pos = new T.BufferAttribute(new Float32Array(total * 3), 3)
  const radii = new T.Float32BufferAttribute(
    seeds.map(([s]) => 1.8 + 7 * s ** 4),
    1,
  )
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', pos)
  geo.setAttribute('r', radii)
  const ink = new T.ShaderMaterial({
    blending: T.AdditiveBlending,
    depthWrite: false,
    transparent: true,
    uniforms: { opacity: { value: 0 }, density: { value: 1 } },
    vertexShader: `attribute float r;uniform float density;void main(){
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   gl_PointSize=r*density;
  }`,
    fragmentShader: `uniform float opacity;void main(){
   vec2 d=abs(gl_PointCoord*2.-1.);
   float r=length(d);
   gl_FragColor=vec4(.61,.94,1.,opacity*(.8*exp(-d.x*d.y*79.-r*3.)+exp(-r*r*6.)));
  }`,
  })
  const stars = new T.Points(geo, ink)
  stars.name = 'whale-breath'
  const trace = new T.BufferGeometry()
  const lines = new T.LineSegments(
    trace,
    new T.LineBasicMaterial({
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      color: 0xffdda0,
    }),
  )
  for (const o of [stars, lines]) {
    o.frustumCulled = false
    o.renderOrder = 6
    scene.add(o)
  }
  const source = vec(),
    at = vec(),
    target = vec()
  const spots = [
    [-0.74, 0.13],
    [-0.45, 0.27],
    [-0.26, 0.05],
    [0, 0.18],
    [0.27, 0.12],
    [0.46, 0.35],
    [0.63, 0.18],
    [0.56, -0.07],
    [0.29, -0.15],
    [0, 0.18],
  ]
  const path = new T.BufferAttribute(
    new Float32Array((spots.length - 1) * 6),
    3,
  )
  trace.setAttribute('position', path)
  let last = -200,
    sign = false
  return (group: T.Group) => {
    const age = view.t - view.breath
    stars.visible = age < 5.4 && !view.reduce
    lines.visible = stars.visible && !sign
    if (!stars.visible) return
    if (last !== view.breath) {
      last = view.breath
      sign = view.gestures % 7 === 1
      group.localToWorld(source.set(0.56, 0.315, 0))
      // A manually summoned breath stays framed even during a close pass.
      source.z = Math.min(source.z, view.camera.position.z - 3.2)
      const units = view.unitsAt(source.z)
      const x = view.half.x * units * 0.54
      source.x = T.MathUtils.clamp(source.x, -x * 1.68, x * 1.68)
      source.y = T.MathUtils.clamp(source.y, -2.1 * units, 1.68 * units)
      at.set(
        T.MathUtils.clamp(source.x, -x, x),
        source.z < 0
          ? 1.97 * units
          : Math.min(source.y + 1.08 * units, 1.92 * units),
        source.z + 0.12,
      )
      lines.visible = !sign
    }
    const count = view.compact ? 128 : total
    const scale = Math.min(view.half.x * 0.48, 1) * view.unitsAt(at.z)
    const disperse = smooth(3.33, 5.45, age)
    for (let i = 0; i < count; i++) {
      const [a, b, c, d] = seeds[i]
      const k = smooth(0.26 * b, 1.13 + a * 0.84, age),
        angle = a * tau
      if (sign) {
        if (c < 0.55)
          target.set(0.416 * Math.cos(angle), 0.416 * Math.sin(angle), 0)
        else if (c > 0.935) target.set(0.413 + (a - 0.5) * 0.27, 0.413, 0)
        else
          target.set(
            0.65 * Math.cos(angle),
            0.131 * Math.sin(angle),
            0.05 * Math.sin(angle),
          )
        if (c <= 0.935) target.applyAxisAngle(axis, 0.51)
        else if (b > 0.5) target.set(0.413, 0.413 + (a - 0.5) * 0.34, 0)
      } else {
        const m = i % (spots.length - 1),
          l = i < spots.length - 1 ? 0 : a
        target.set(
          spots[m][0] * (1 - l) + spots[m + 1][0] * l,
          spots[m][1] * (1 - l) + spots[m + 1][1] * l,
          0,
        )
        target.y += i < spots.length ? 0 : (b - 0.5) * 0.088
      }
      target
        .multiplyScalar(scale)
        .add(at)
        .lerp(source, 1 - k)
      target.x +=
        scale *
        (0.71 * Math.sin(age * 1.8 + c * tau) * k * (1 - k) +
          disperse * (a - 0.5) * 2.35)
      target.y += scale * (2.15 * d * k * (1 - k) + disperse * (0.24 + b))
      target.z += 0.77 * (b - 0.5) * k * (1 - k)
      pos.setXYZ(i, target.x, target.y, target.z)
    }
    if (!sign) {
      for (let i = 0; i < spots.length - 1; i++) {
        path.copyAt(i * 2, pos, i)
        path.copyAt(i * 2 + 1, pos, i + 1 === spots.length - 1 ? 3 : i + 1)
      }
      path.needsUpdate = true
      lines.material.opacity =
        0.66 * smooth(1.13, 2, age) * (1 - smooth(3, 3.87, age))
    }
    geo.setDrawRange(0, count)
    pos.needsUpdate = true
    ink.uniforms.opacity.value = smooth(0, 0.42, age) * (1 - disperse)
    ink.uniforms.density.value = view.dpr
  }
}
const axis = vec(0, 0, 1)
