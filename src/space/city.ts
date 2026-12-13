import * as T from 'three'
import { Pen, tau, pi, blend, Point } from './geometry'
import { prism } from './glass'
import { env } from './climate'
import { ribbon, glow } from './effects'
import { vec } from './geometry'
import { Globe, direction } from './atlas'
import { landscape } from './nature'

const metal = '#24274c',
  glass = '#112d4b',
  energy = '#59fcff',
  violet = '#ae73ff',
  rose = '#ff68d4'
const emit = [energy, violet, rose, '#fff0ac']
// Additive, depth-tested halo around light sources; units follow the scene.
function light(w: Globe, where: T.Vector3, ink: string, r: number) {
  const mesh = new T.Mesh(
    new T.PlaneGeometry(r, r),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { ink: { value: new T.Color(ink) } },
      vertexShader: `varying vec2 point;void main(){
    point=uv-.5;vec4 center=modelViewMatrix*vec4(0.,0.,0.,1.);
    center.xy+=position.xy*length(modelViewMatrix[0].xyz);
    gl_Position=projectionMatrix*center;}`,
      fragmentShader: `varying vec2 point;uniform vec3 ink;
  void main(){gl_FragColor=vec4(ink,.66*pow(max(0.,1.-length(point)*2.),2.3));}`,
    }),
  )
  mesh.position.copy(where)
  mesh.renderOrder = 2
  w.root.add(mesh)
}
function tower(w: Globe, p: Pen, h: number, d: number) {
  const r = w.random,
    c = emit[Math.floor(r() * 3)]
  p.drum(metal, 0, 0.006, 0, d * 0.95, d * 1.02, 0.16, 6)
  p.drum(c, 0, 0.089, 0, d * 0.871, d * 0.89, 0.006, 6, 1)
  const levels = Math.max(3, Math.floor(h / 0.033))
  const vertical = r() > 0.6
  for (let i = 0; i < levels; i++) {
    const y = 0.098 + i * 0.032,
      width = d * (1 - 0.11 * Math.floor(i / 6))
    p.box(
      blend(glass, '#403a7b', r() * 0.51),
      0,
      y,
      0,
      width,
      0.033,
      width,
      4.07,
    )
    for (let k = 0; k < 4; k++) {
      const q = p.rot(0, (k * pi) / 2)
      if (r() < 0.63)
        q.box(
          r() < 0.8 ? c : emit[3],
          (r() - 0.5) * width * 0.49,
          y + 0.006,
          width * 0.505,
          width * (0.12 + r() * 0.37),
          0.004,
          0.002,
          r() * 0.39 + 0.064,
        )
      if (vertical)
        q.box(c, -width * 0.46, y, width * 0.506, 0.004, 0.033, 0.003, 0.29)
    }
  }
  const y = levels * 0.032 + 0.103
  p.box(metal, 0, y, 0, d * 0.68, 0.02, d * 0.68)
  p.box(c, 0, y + 0.011, 0, d * 0.683, 0.006, d * 0.685, 1.45)
  p.box(glass, 0, y + 0.038, 0, d * 0.51, 0.053, d * 0.513)
  if (h > 0.23) {
    p.drum(metal, 0, y + 0.096, 0, 0.002, 0.009, 0.119, 8)
    p.oval(c, 0, y + 0.159, 0, 0.009, 0.012, 0.009, 2.7)
    if (h > 0.46) light(w, p.point(0, y + 0.159, 0), c, 0.185)
  }
}
function reactor(w: Globe) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const p = w.plot(0, 0, 0.09, true)
  for (let i = 0; i < 5; i++) {
    const radius = 0.397 - i * 0.041
    p.drum(
      i % 2 ? glass : metal,
      0,
      0.033 * i,
      0,
      radius,
      radius + 0.015,
      0.038,
      48,
    )
    p.rot(pi / 2).hoop(
      i % 2 ? '#328da8' : '#5453ad',
      0,
      0,
      -0.033 * i,
      radius,
      0.006,
      0.25,
    )
  }
  for (let i = 0; i < 12; i++) {
    const q = p
      .rot(0, (i * tau) / 12)
      .at(0, 0.07, 0.339)
      .rot(0.238)
    q.box(glass, 0, 0.064, 0, 0.06, 0.199, 0.047)
    q.box(energy, 0, 0.09, 0.024, 0.009, 0.126, 0.005, 0.41)
  }
  const center = p.at(0, 0.567, 0)
  const coreMount = w.motion(
    center,
    (q) => {
      for (let i = 0; i < 4; i++) {
        const side = q.rot(0, pi * 0.5 * i)
        for (const d of [-1, 1])
          side.rod(
            '#adf6ff',
            [0, 0, 0.246],
            [0, d * 0.445, 0],
            0.006,
            0.005,
            7,
            1.3,
          )
      }
    },
    (g, t) => {
      const elapsed =
        (t - Math.max(w.activity.lastAction, w.activity.trigger)) % 12
      const turn =
        T.MathUtils.smoothstep(elapsed, 0.71, 1.45) *
        (1 - T.MathUtils.smoothstep(elapsed, 3.62, 5.1))
      g.rotation.y = t * 0.072 + (0.43 + 0.47 * w.activity.channel) * turn
      g.position.y = 0.028 * Math.sin(t * 2)
    },
  )
  prism(w, coreMount)
  light(w, center.point(0, 0, 0.15), energy, 0.51)
  // An inlet, one prism and three separate paths cut into the rock.
  const core = center.point(0, 0, 0.11)
  const inlet = new T.CatmullRomCurve3([
    vec(-0.35, 0.389, 1.034),
    vec(-0.292, 1.097, 0.732),
    vec(-0.106, 1.31, 0.436),
    core,
  ])
  const packet = new T.Mesh(
    new T.SphereGeometry(0.045, 14, 10),
    new T.MeshBasicMaterial({ color: '#fff6d9' }),
  )
  packet.name = 'router-signal'
  const radiance = glow(packet, vec(), energy, 0.49, 0.94)
  w.root.add(packet)
  const lines = [
    [-0.887, 0.414],
    [0.117, 1.126],
    [0.927, 0.43],
  ].map(([x, z], i) => {
    const station = w.plot(x, z, 0.092, true).rot(-0.68 * z, 0.1, 0.49 * x)
    const ink = emit[i]
    const h = [0.14, 0.105, 0.183][i]
    station.drum(metal, 0, 0.02, 0, 0.173, 0.21, 0.246, 6)
    station.drum(glass, 0, h * 0.5 + 0.113, 0, 0.12, 0.16, h, 8, 4.006)
    station.drum(ink, 0, h + 0.111, 0, 0.121, 0.124, 0.015, 8, 0.14)
    const tip = station.point(0, h + 0.182, 0)
    if (i === 0) {
      for (let l = 0; l < 3; l++)
        station.box(
          ink,
          0,
          h + 0.155 + l * 0.029,
          0,
          0.168 - l * 0.024,
          0.012,
          0.055,
          0.35,
        )
    } else if (i === 1) {
      station
        .rot(0, 0, 0.785)
        .box(
          ink,
          (h + 0.211) * 0.707,
          (h + 0.211) * 0.707,
          0,
          0.145,
          0.145,
          0.054,
          0.41,
        )
    } else {
      for (let l = -2; l <= 2; l++)
        station.box(
          ink,
          l * 0.041,
          h + 0.185,
          0,
          0.019,
          0.159 - 0.047 * Math.abs(l),
          0.047,
          0.47,
        )
    }
    const beacon = glow(w.root, tip, ink, 0.69, 0.11)
    const curve = new T.CatmullRomCurve3([
      core,
      vec(x * 0.28, i === 1 ? 1.487 : 1.46, 0.24 + z * 0.32),
      vec(x * 0.62, i === 1 ? 1.19 : 1.31, 0.29 + z * 0.62),
      tip,
    ])
    const line = new T.Mesh(
      new T.TubeGeometry(curve, 30, 0.015, 6, false),
      new T.MeshBasicMaterial({
        transparent: true,
        opacity: 0.12,
        color: ink,
        depthWrite: false,
      }),
    )
    line.name = 'channel-' + i
    w.root.add(line)
    return { curve, line, beacon }
  })
  const trace = new T.Mesh(
    new T.TubeGeometry(inlet, 36, 0.009, 5, false),
    new T.MeshBasicMaterial({
      color: '#81c8e5',
      transparent: true,
      opacity: 0.27,
      depthWrite: false,
    }),
  )
  w.root.add(trace)
  w.anim.push((t) => {
    const a = w.activity
    const elapsed = t - Math.max(a.lastAction, a.trigger)
    const dt = still ? 2.55 : elapsed % 12
    const chosen = a.channel
    packet.visible = dt < 4.07
    packet.userData.channel = chosen
    if (dt < 0.93) inlet.getPointAt(Math.max(0, dt / 0.93), packet.position)
    else
      lines[chosen].curve.getPointAt(
        T.MathUtils.smoothstep(dt, 1.32, 2.36) *
          (1 - T.MathUtils.smoothstep(dt, 2.87, 4.06)),
        packet.position,
      )
    radiance.material.color.set(emit[chosen])
    packet.scale.setScalar(1 + 0.43 * Math.exp(-14 * (dt - 1.2) ** 2))
    packet.material.color.set(dt < 1.16 ? '#fffbe1' : emit[chosen])
    trace.material.opacity =
      0.13 + 0.43 * (1 - T.MathUtils.smoothstep(dt, 0.84, 1.26))
    lines.forEach(({ line, beacon }, i) => {
      const power =
        i === chosen
          ? T.MathUtils.smoothstep(dt, 1.25, 1.94) *
            (1 - T.MathUtils.smoothstep(dt, 3.4, 4.37))
          : 0
      line.material.opacity = 0.26 + 0.74 * power
      beacon.material.opacity =
        0.04 + power * T.MathUtils.smoothstep(dt, 2, 2.36)
    })
  })
}
export function city(w: Globe) {
  reactor(w)
  const shine = glow(w.root, vec(0, 1.62, 0.17), '#37deff', 1.4)
  ribbon(w, 'fog', vec(0, 0.45, 1.1), 2.16, 0.53)
  const origin = vec()
  w.anim.push((t) => {
    w.root.getWorldPosition(origin)
    env.cityCore.value.set(
      origin.x,
      origin.y,
      origin.z,
      w.root.matrixWorld.getMaxScaleOnAxis(),
    )

    const dt = t - Math.max(w.activity.lastAction, w.activity.trigger)

    shine.material.opacity =
      0.11 + 0.035 * Math.sin(2 * t) + 0.73 * Math.exp(-10 * (dt - 1.27) ** 2)
  })
  const r = w.random
  w.pen.drum(metal, 0, 1.023, 0, 0.384, 0.434, 0.136, 48)
  for (let i = 0; i < 21; i++) {
    const a = (i * tau) / 21
    const h = 0.136 + 0.111 * r() + 0.146 * Math.cos(2 * a)
    const x = (0.692 + r() * 0.071) * Math.cos(a),
      z = (0.701 + r() * 0.157) * Math.sin(a)
    if (
      z > 0.16 ||
      Math.abs(x) < 0.28 ||
      Math.abs(z - 0.47 * Math.abs(x)) < 0.148
    )
      continue
    tower(
      w,
      w
        .plot(x, z, -0.021)
        .rot(-0.43 * z, 0, 0.24 * x)
        .rot(0, -a),
      h * (z > 0.22 ? 0.32 + r() * 0.4 : 1),
      0.078 + r() * 0.058,
    )
  }
  for (let i = 0; i < 23; i++) {
    const a = i * 2.4,
      rad = 0.834 + r() * 0.413
    const x = rad * Math.sin(a),
      z = rad * Math.cos(a)
    if (w.height(x, z) < -0.032 || z > 0.12 || Math.abs(x) < 0.24) continue
    tower(
      w,
      w.plot(x, z, -0.042).rot(0, a),
      0.054 + r() * 0.172,
      0.053 + r() * 0.058,
    )
  }
  // A submerged computing lattice emerges through the dark side of the bay.
  const coords = (x: number, z: number): Point =>
    direction(x, z).multiplyScalar(1.034).toArray()
  const nodes: Point[] = []
  for (let j = 0; j < 7; j++)
    for (let k = 0; k < 8; k++) {
      const lat = 1.116 + 0.157 * j,
        angle = (k - 3.5 + (j % 2) * 0.5) * 0.183
      const x = lat * Math.sin(angle),
        z = lat * Math.cos(angle)
      if (r() < 0.41 || Math.abs(x) < 0.135 || w.height(x, z) > 0.005) continue
      const plate = w.plot(x, z, 0, true).rot(0, angle)
      const lum = j % 2 === 0 || k % 3 === 1 ? energy : violet
      const size = (0.068 + r() * 0.026) * Math.sin(lat)
      plate.drum('#1a2157', 0, 0.009, 0, size, size, 0.018, 6)
      plate.drum(lum, 0, 0.017, 0, size * 0.82, size * 0.956, 0.006, 6, 0.22)
      plate.drum('#283569', 0, 0.021, 0, size * 0.784, size * 0.79, 0.009, 6)
      if (r() > 0.61) {
        plate.oval(lum, 0, 0.028, 0, 0.014, 0.015, 0.014, 0.33)
        nodes.push(coords(x, z))
      }
    }
  for (const a of nodes)
    for (const b of nodes) {
      if (
        a[0] < b[0] &&
        Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 0.34
      )
        w.pen.rod(energy, a, b, 0.0022, 0.0022, 5, 0.24)
    }
  landscape(w)
}
