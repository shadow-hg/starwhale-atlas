import * as T from 'three'
import { Pen, generator, noise, pi, tau, vec, Y } from '../space/geometry'
import { painted } from '../space/light'
import type { View } from './view'

const ivory = '#ffebbb',
  brass = '#ec982d',
  ink = '#223560',
  teal = '#47e6ff'

function moon(q: Pen) {
  const rnd = generator(552)
  q.draw(new T.SphereGeometry(1, 36, 24), '#e4cbac', 0, 0, 0, 0.83, 0.83, 0.83)
  const used: T.Vector3[] = []
  for (let i = 0; i < 60; i++) {
    const n = vec(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1).normalize()
    if (used.some((v) => v.distanceTo(n) < 0.44)) continue
    used.push(n)
    const pad = q.local(
      new T.Matrix4().makeRotationFromQuaternion(
        new T.Quaternion().setFromUnitVectors(Y, n),
      ),
    )
    const r = 0.037 + rnd() ** 1.2 * 0.163
    pad.oval('#a08e8d', 0, 0.813, 0, r, 0.022, r)
    pad
      .at(0, 0.825 - r * r * 0.48, 0)
      .rot(pi / 2)
      .hoop('#e1cbac', 0, 0, 0, r, r * 0.132)
  }
}
function wings(q: Pen, w: number) {
  for (const side of [-1, 1]) {
    q.rod(brass, [0, 0, 0], [side * 0.74, 0, 0], 0.042)
    q.box(ivory, side * 0.827, 0, 0, 0.787, w, 0.048)
    q.box(ink, side * 0.827, 0, 0.027, 0.745, w - 0.04, 0.042)
    for (let i = 0; i < 4; i++)
      for (const d of [-1, 1])
        q.box(
          i % 2 ? '#4253bc' : '#3067ae',
          side * (0.55 + i * 0.184),
          d * w * 0.228,
          0.055,
          0.154,
          w * 0.386,
          0.015,
          0.28,
        )
  }
}
function telescope(q: Pen) {
  wings(q.at(-0.06, -0.17, 0).rot(0.31, 0, pi * 0.5), 0.48)
  const barrel = q.rot(0, -0.48)
  barrel.rod(ink, [-0.94, 0, 0], [1.03, 0, 0], 0.29, 0.354, 20)
  barrel.rod(ivory, [-0.26, 0, 0], [0.82, 0, 0], 0.434, 0.39, 24)
  barrel.rod(brass, [-0.69, 0, 0], [-0.26, 0, 0], 0.357, 0.43, 16)
  for (const x of [-0.93, -0.27, 0.52, 0.97])
    barrel.rod(brass, [x, 0, 0], [x + 0.086, 0, 0], 0.43, 0.43, 20)
  barrel.oval(ink, 1.06, 0, 0, 0.024, 0.37, 0.37)
  barrel.oval('#248ac4', 1.11, 0, 0, 0.079, 0.25, 0.25, 1.8)
  barrel.oval('#c0fbff', 1.17, 0.088, 0.009, 0.035, 0.062, 0.057, 3)
}
function dish(q: Pen) {
  q.rod(ink, [0, 0, 0], [0, 0.305, 0], 0.091)
  q.rod(ivory, [0, 0.257, 0], [0, 0.559, 0], 0.12, 0.49, 24)
  q.rod(brass, [0, 0.559, 0], [0, 0.602, 0], 0.48, 0.48, 24)
  q.rod(ink, [0, 0.6, 0], [0, 0.611, 0], 0.402, 0.41, 24)
  q.rod(ivory, [0, 0.6, 0], [0, 0.921, 0], 0.03)
  q.oval(teal, 0, 0.919, 0, 0.085, 0.085, 0.085, 2.4)
}
function comm(q: Pen) {
  wings(q.rot(-0.29), 0.6)
  q.box(brass, 0, 0, 0, 0.57, 0.57, 0.55, 0, true)
  q.box(ivory, 0, 0, 0.25, 0.48, 0.43, 0.12, 0, true)
  q.oval(teal, 0, 0, 0.34, 0.071, 0.071, 0.071, 3.4)
  dish(q.at(0, 0.16, 0).rot(0.55, 0.17, -0.29).scale(0.87))
  q.rod(ivory, [0, -0.25, 0], [0, -0.59, 0], 0.087, 0.15)
}
function post(q: Pen) {
  q.oval('#dc3c39', 0, -0.06, 0, 0.84, 0.336, 0.397)
  q.oval(teal, 0.285, 0.11, 0, 0.386, 0.283, 0.286, 0.49)
  q.box(ivory, -0.083, 0.11, 0.337, 1.033, 0.657, 0.132, 0, true)
  for (const d of [-1, 1]) {
    q.rod(
      '#bd3246',
      [-0.083, 0, 0.416],
      [d * 0.481 - 0.083, 0.401, 0.416],
      0.039,
    )
    const wing = q.at(-0.626, 0, d * 0.24).rot(d * 0.73)
    for (let i = 0; i < 3; i++)
      wing.oval(
        ivory,
        -0.055 * i,
        0.16 * i,
        d * (0.351 + 0.082 * i),
        0.14,
        0.137,
        0.542,
      )
  }
  q.oval('#dc3c39', -0.083, 0, 0.423, 0.095, 0.095, 0.04)
  q.rod(brass, [-0.58, 0, 0], [-0.97, 0, 0], 0.151, 0.22)
  q.oval(teal, -1, 0, 0, 0.146, 0.137, 0.137, 3)
}
function probe(q: Pen) {
  const hull = q.rot(0.15, 0, -0.45)
  hull.drum(brass, 0, 0, 0, 0.421, 0.438, 0.59, 8)
  hull.drum(ink, 0, -0.18, 0, 0.446, 0.453, 0.125, 8)
  dish(hull.at(0, 0.21, 0).rot(0.68, 0, 0.43).scale(1.31))
  for (const d of [-1, 1]) {
    hull.rod(ivory, [0, 0.14, 0], [d * 1.027, -0.525, 0], 0.044)
    hull.rod(ink, [d * 0.89, -0.41, 0], [d * 1.14, -0.61, 0], 0.119)
    hull.oval('#ffaf59', d * 1.15, -0.63, 0, 0.091, 0.091, 0.091, 1.88)
  }
  hull.rod(ivory, [0, -0.24, 0], [0, -1.01, 0], 0.071, 0.015)
  hull.oval(teal, 0, -1.054, 0, 0.065, 0.065, 0.065, 3)
}

function belt(scene: T.Scene, view: View, ai: T.Group) {
  const rand = generator(601)
  const geo = new T.IcosahedronGeometry(1, 3)
  const a = geo.attributes.position,
    colors = [],
    p = vec()
  for (let i = 0; i < a.count; i++) {
    p.fromBufferAttribute(a, i)
    const crag = noise(p.x * 1.88, p.y * 1.88, p.z * 1.88)
    const grit = noise(p.x * 7, p.y * 7, p.z * 7)
    p.multiplyScalar(1 + 0.26 * crag + 0.082 * grit)
    a.setXYZ(i, p.x, p.y, p.z)
    const dye = 0.71 + 0.35 * crag + 0.22 * grit
    colors.push(dye, dye * 0.93, dye * 1.04)
  }
  geo.computeVertexNormals()
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setAttribute('fx', new T.BufferAttribute(new Float32Array(a.count), 1))
  const seeds = Array.from({ length: 42 }, (_, i) => ({
    local: i % 3 !== 0,
    angle: rand() * tau,
    size: 0.011 + rand() ** 2 * 0.047,
    lean: rand() - 0.5,
    spin: rand() - 0.5,
    ratio: 0.64 + 0.83 * rand(),
    hue: ['#68749a', '#ae918a', '#807b98', '#4b577e'][i % 4],
  }))
  const rocks = new T.InstancedMesh(geo, painted, seeds.length)
  seeds.forEach((s, i) => rocks.setColorAt(i, new T.Color(s.hue)))
  rocks.frustumCulled = false
  rocks.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(rocks)
  const pivot = new T.Object3D()
  return () => {
    const { compact, t, half } = view
    rocks.count = compact ? 18 : seeds.length
    const theta = half.x < 3 ? 0 : -0.145
    for (let i = 0; i < rocks.count; i++) {
      const { local, angle, size, lean, spin, ratio } = seeds[i]
      const alpha = angle + t * (local ? 0.039 : 0.009) * (1 + 0.31 * lean)
      const x = Math.cos(alpha),
        z = Math.sin(alpha)
      let scale = size
      if (local) {
        const r = ai.scale.x * (1.86 + 0.45 * lean)
        pivot.position
          .set(x * r, (x * 0.247 - z * 0.274 + spin * 0.22) * r, z * r)
          .add(ai.position)
        scale *= ai.visible ? Math.min(1.37, ai.scale.x * 1.73) : 0
      } else {
        const dx = x * half.x * 0.87,
          dy = z * 1.524
        pivot.position.set(
          dx * Math.cos(theta) - dy * Math.sin(theta),
          0.25 + dx * Math.sin(theta) + dy * Math.cos(theta),
          -3.46 + z * 0.41,
        )
        pivot.position.x += lean * 0.21 + view.pan.x * 0.22
        pivot.position.y += spin * 0.21 + view.pan.y * 0.22
        scale *= compact ? 0.46 : 0.68
      }
      pivot.rotation.set(
        angle + spin * t * 0.46,
        lean * t * 0.53,
        angle + t * 0.043,
      )
      pivot.scale.set(scale * ratio, scale * 0.81, scale)
      pivot.updateMatrix()
      rocks.setMatrixAt(i, pivot.matrix)
    }
    rocks.instanceMatrix.needsUpdate = true
  }
}

export function companions(scene: T.Scene, view: View, planets: T.Group[]) {
  const models = [moon, telescope, comm, post, probe].map((build, i) => {
    const q = new Pen()
    build(q)
    const mesh = new T.Mesh(q.batch.geo(), painted)
    scene.add(mesh)
    return {
      mesh,
      parent: planets[i],
      phase: [2.79, 2.72, 0.52, -0.18, -0.29][i],
      rate: [0.099, 0.169, 0.142, 0.221, 0.136][i],
    }
  })
  const rocks = belt(scene, view, planets[2])
  return () => {
    const { t } = view
    models.forEach(({ mesh, parent, phase, rate }, i) => {
      mesh.visible = parent.visible
      if (!mesh.visible) return
      const a = phase + t * rate + 0.35 * (parent.userData.interest || 0)
      const r = parent.scale.x
      const x = Math.cos(a),
        z = Math.sin(a)
      const radius = i === 2 ? 1.94 : 1.63
      const span = Math.min(radius, Math.max(1.36, (view.half.x * 0.82) / r))
      mesh.position
        .set(
          x * span,
          0.067 - 0.67 * z + (0.23 - 0.09 * (i % 2)) * x,
          z * radius,
        )
        .multiplyScalar(r)
        .add(parent.position)
      mesh.scale.setScalar(
        Math.min(0.202, r * 0.114 + Math.min(r * 0.081, 0.033)),
      )
      mesh.rotation.set(
        0.11 * Math.sin(t * 0.74) + 0.42 * (parent.userData.interest || 0),
        i === 0 ? t * 0.164 : 0.37 * Math.sin(a),
        i === 0 ? 0.3 * a : 0.32 * Math.sin(a + 1.4) + 0.24,
      )
      if (i === 3) mesh.rotation.y += Math.PI * (0.5 + 0.5 * Math.tanh(5 * z))
    })
    rocks()
  }
}
