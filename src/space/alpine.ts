import { objective } from './glass'
import { printOn } from './print'
import * as T from 'three'
import { Finish, Pen, pi, tau, noise, blend, vec } from './geometry'
import { Globe } from './atlas'
import { tree, landscape } from './nature'
import { ribbon, glow } from './effects'
import { house, pane } from './village'

const cherry = '#c73136',
  timber = '#642c2f',
  ivory = '#fff6de',
  brass = '#f8b753',
  steel = '#1a2c52'
// Fractured ice faces; snow settles on wide shoulders and the upper ridges.
function peak(p: Pen, seed: number) {
  const g = new T.ConeGeometry(1, 1, 72, 48, true),
    v = g.attributes.position
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i),
      y = v.getY(i) + 0.5,
      z = v.getZ(i),
      a = Math.atan2(z, x)
    const flute =
      Math.sin(a * 5.0 + seed + y) +
      0.52 * Math.cos(a * 11 - y * 2) +
      0.23 * Math.cos(a * 23 + seed)
    const r =
      1 +
      0.195 * flute +
      0.144 * noise(x * 5, y * 2 + seed, z * 5) +
      0.074 * noise(x * 11, y * 6, z * 11)
    v.setXYZ(i, x * r + 0.16 * y, y - 0.21, z * r + 0.04 * y)
  }
  g.computeVertexNormals()
  const b = p.batch,
    start = b.positions.length / 3,
    m = new T.Matrix3().getNormalMatrix(p.frame)
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i),
      y = v.getY(i),
      z = v.getZ(i)
    const n = vec().fromBufferAttribute(g.attributes.normal, i)
    const frost = y + 0.113 * noise(x * 3, y * 2 + seed, z * 3) + 0.16 * n.y
    const c = blend(
      '#384977',
      '#9baed4',
      0.4 + 0.38 * n.y + 0.19 * Math.sin(y * 66 + x * 31),
    )
    c.lerp(new T.Color('#efffff'), T.MathUtils.smoothstep(frost, 0.399, 0.47))
    b.vertex(p.point(x, y, z), n.applyNormalMatrix(m), c, 1, 0, Finish.Ice)
  }
  const first = b.indices.length
  for (const i of g.index!.array) b.indices.push(start + i)
  b.distant?.record(g, 1, start, first, b.indices)
}
function studio(w: Globe, p: Pen) {
  p.drum(timber, 0, 0.08, 0, 0.464, 0.531, 0.808, 16)
  p.drum(ivory, 0, 0.336, 0, 0.477, 0.477, 0.312, 16)
  p.drum(steel, 0, 0.466, 0, 0.576, 0.58, 0.093, 32)
  p.drum(brass, 0, 0.535, 0, 0.578, 0.56, 0.03, 32)
  for (let j = 0; j < 16; j++) {
    const q = p.rot(0, (tau * j) / 16)
    pane(q, 0, 0.276, 0.48, 0.59, false)
    q.box(steel, 0, 0.61, 0.55, 0.014, 0.165, 0.014)
  }
  p.at(0, 0.682, 0)
    .rot(pi / 2)
    .hoop(steel, 0, 0, 0, 0.553, 0.015)
  p.lathe('#397d9e', [
    [0.474, 0.553],
    [0.48, 0.671],
    [0.46, 0.88],
    [0.386, 1.021],
    [0.255, 1.109],
    [0.14, 1.151],
    [0, 1.16],
  ])
  for (let i = 0; i < 12; i++) {
    const q = p.rot(0, (i * pi) / 6)
    q.rod(brass, [0, 0.732, 0.472], [0, 1.025, 0.385], 0.009)
    q.rod(brass, [0, 1.025, 0.385], [0, 1.161, 0.097], 0.009)
  }
  const mount = p.at(0, 0.924, 0.35).rot(-0.176)
  const easel = p.at(-0.17, 0.246, 0.522).rot(-0.11)
  easel.box(brass, 0, 0, 0, 0.521, 0.32, 0.044)
  easel.box(steel, 0, 0, 0.026, 0.496, 0.295, 0.016)
  printOn(w, easel.at(0, 0, 0.039), 0.468, 0.268)
  const camera = w.motion(
    mount,
    (lens) => {
      lens = lens.surface(Finish.Glass)
      lens.box(steel, 0, 0, 0, 0.654, 0.536, 0.462, 0, true)
      for (let i = 0; i < 8; i++)
        lens
          .rot(pi / 2)
          .drum(
            [steel, brass, '#234568', steel][i % 4],
            0,
            i * 0.071,
            0,
            0.293 + i * 0.008,
            0.276 + i * 0.008,
            0.078,
            48,
          )
      lens.rot(pi / 2).drum('#101339', 0, 0.557, 0, 0.351, 0.35, 0.033, 48)
      lens.hoop(brass, 0, 0, 0.581, 0.321, 0.014)
      for (let i = 0; i < 3; i++)
        lens.hoop('#4d91b8', 0, 0, 0.586, 0.26 - i * 0.031, 0.006, 0.33)
      lens.oval('#2c3f89', 0, 0, 0.586, 0.176, 0.176, 0.042, 4.28)
      lens.oval('#091753', 0, 0, 0.605, 0.131, 0.131, 0.033)
      lens.oval('#88faff', -0.08, 0.079, 0.639, 0.048, 0.048, 0.014, 0.84)
      lens.oval('#fff8cc', -0.037, 0.13, 0.634, 0.022, 0.022, 0.011, 0.73)
    },
    (g, t) => {
      const a = w.activity.interest
      g.rotation.y = Math.sin(t * 0.27) * 0.17 * (1 - a) - a * 0.51
      g.rotation.x = 0.19 * a
    },
  )
  const flare = glow(camera, vec(0, 0, 0.691), '#b0eaff', 2.6)
  const iris = new T.Mesh(
    new T.RingGeometry(0.11, 0.215, 12),
    new T.MeshBasicMaterial({ color: '#172141', side: T.DoubleSide }),
  )
  iris.position.z = 0.644
  camera.add(iris)
  objective(w, camera, 0.646, 0.275)
  w.anim.push((t) => {
    const since = Math.min(
      t - w.activity.lastAction + 0.39,
      t - w.activity.trigger,
      (t + 15) % 43,
    )
    const shot = Math.max(0, 1 - Math.abs(since - 0.52) / 0.23)
    flare.material.opacity = 0.17 + 0.82 * shot
    iris.scale.setScalar(1 - 0.92 * shot)
  })
}
function gondola(w: Globe) {
  const a = vec(-0.922, 1.157, 0.65),
    b = vec(0.772, 1.132, 0.684)
  function cable(u: number) {
    const p = a.clone().lerp(b, u)
    p.y -= 0.244 * u * (1 - u)
    return p
  }
  for (const [x, y, z] of [a, b]) {
    const sign = Math.sign(x)
    w.pen.rod(
      steel,
      [x - sign * 0.341, y - 0.637, z - 0.224],
      [x, y, z],
      0.027,
      0.013,
    )
    w.pen.box(steel, x, y, z, 0.041, 0.027, 0.192)
    w.pen.box(cherry, x, y + 0.022, z, 0.045, 0.02, 0.214)
    w.pen.oval(brass, x, y + 0.051, z, 0.017, 0.017, 0.017, 1)
  }
  for (let j = 0; j < 28; j++)
    for (const d of [-0.074, 0.074]) {
      const l = cable(j / 28),
        r = cable((j + 1) / 28)
      w.pen.rod(steel, [l.x, l.y, l.z + d], [r.x, r.y, r.z + d], 0.0033)
    }
  for (const side of [-1, 1])
    w.motion(
      w.pen,
      (q) => {
        q.box(steel, 0, -0.047, 0, 0.008, 0.093, 0.008)
        q.box(cherry, 0, -0.15, 0, 0.139, 0.119, 0.105, 0, true)
        q.box('#13355c', 0, -0.134, 0, 0.14, 0.061, 0.106)
        for (const d of [-1, 1])
          q.box('#70c3de', d * 0.03, -0.134, 0.055, 0.047, 0.044, 0.007, 0.21)
        q.box(ivory, 0, -0.083, 0, 0.145, 0.018, 0.111)
      },
      (g, t) => {
        g.position.copy(cable(0.5 + side * 0.43 * Math.cos(0.21 * t + 0.76)))
        g.position.z += 0.074 * side
        g.rotation.z = 0.042 * Math.sin(t * 1.13)
      },
    )
}
export function alpine(w: Globe) {
  for (const [i, [x, z, height, r]] of [
    [-0.442, -0.414, 0.804, 0.401],
    [0.327, -0.574, 0.842, 0.334],
    [0.672, -0.49, 0.504, 0.306],
    [-0.886, -0.17, 0.471, 0.343],
  ].entries()) {
    peak(w.plot(x, z, -0.12).scale(r, height, r), 3.71 * i)
    w.reserve(x, z, r * 0.71)
  }
  studio(w, w.plot(0.445, 0.213).rot(0, -0.532).scale(0.403))
  w.reserve(0.445, 0.213, 0.267)
  for (const [x, z, s] of [
    [-0.55, 0.286, 0.187],
    [-0.744, 0.132, 0.146],
    [-0.856, 0.459, 0.129],
    [0.74, 0.321, 0.157],
    [-0.313, -1.035, 0.189],
  ]) {
    house(w.plot(x, z).scale(s), ivory, '#c7432f')
    w.reserve(x, z, s * 0.73)
  }
  for (let i = 0; i < 124; i++) {
    const x = w.random() * 2.28 - 1.14,
      z = w.random() * 0.79 - 0.279
    if (
      Math.abs(x + 0.016) > 0.161 &&
      w.height(x, z) > 0.032 &&
      w.open(x, z, 0.069)
    )
      tree(w, x, z, 0.101 + w.random() * 0.133, 'snow')
  }
  for (let i = 0; i < 32; i++) {
    const x = (i % 2 ? -1 : 1) * (0.45 + w.random() * 0.71),
      z = 0.63 + w.random() * 0.87
    if (w.height(x, z) > -0.041) continue
    const q = w
      .plot(x, z, 0.002, true)
      .rot(0, w.random() * tau)
      .scale(0.012 + w.random() ** 2 * 0.085)
    for (let k = 0; k < 3; k++) {
      const f = q
        .at(k * 0.46, 0, w.random() * 0.46)
        .rot(0.071, w.random(), 0.044)
        .scale(1 - w.random() * 0.54)
      f.drum('#73c8df', 0, -0.04, 0, 0.71, 0.87, 0.174, 5)
      f.drum('#e7fcff', 0, 0.044, 0, 0.562, 0.705, 0.077, 5)
    }
  }
  for (let i = 0; i < 19; i++) {
    const x = 0.773 + w.random() * 0.57,
      z = 0.694 + w.random() * 0.578
    if (w.height(x, z) > 0.056 && w.open(x, z, 0.026))
      tree(w, x, z, 0.092 + w.random() * 0.093, 'snow')
  }
  for (let i = 0; i < 3; i++) {
    const x = i * 0.41 - 0.47,
      z = -0.86 + 0.05 * i
    peak(
      w.plot(x, z, -0.135).scale(0.34, 0.43 + 0.085 * Math.sin(i * 3), 0.36),
      8 + i,
    )
  }
  const lights = ribbon(w, 'polar', vec(0, 1.766, -0.68), 3.4, 0.79)
  lights.rotation.z = 0.108
  ribbon(w, 'fog', vec(0, 1.03, 0.52), 2.36, 0.38)
  // Sunlight seen in the saddle sweeps across one part of the ice.
  const sun = glow(w.root, vec(0.09, 1.736, -0.605), '#ffcc76', 0.77)
  const ray = new T.Mesh(
    new T.PlaneGeometry(0.66, 1.696),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      uniforms: { strength: { value: 0 } },
      vertexShader: `varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 q;uniform float strength;void main(){
      float x=(q.x-.5)/(1.14-.81*q.y);
      float beam=exp(-x*x*17.)*(.62+.19*sin(x*71.)+.15*cos(109.*x));
      gl_FragColor=vec4(1.,.653,.23,beam*strength*sin(q.y*3.14159));
    }`,
    }),
  )
  ray.position.set(0.008, 1.248, 0.014)
  ray.rotation.set(-0.92, 0, -0.105)
  w.root.add(ray)
  w.anim.push((t) => {
    const dawn = Math.pow(0.5 + 0.5 * Math.sin(t * 0.281), 7)
    sun.position.x = 0.054 + 0.102 * Math.cos(t * 0.281)
    sun.material.opacity = 0.084 + 0.77 * dawn
    ray.material.uniforms.strength.value = 0.46 * dawn
    ray.position.x = sun.position.x - 0.086
  })
  gondola(w)
  landscape(w)
}
