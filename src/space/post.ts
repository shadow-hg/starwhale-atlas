import * as T from 'three'
import { Pen, pi, tau, blend } from './geometry'
import { Globe } from './atlas'
import { landscape, tree } from './nature'
import { glow, ribbon, cone, place } from './effects'
import { env } from './climate'
import { vec, smooth } from './geometry'
import { bridge, house } from './village'

const red = '#dd3743',
  plaster = '#ffebc8',
  gold = '#ffbd45',
  copper = '#278b85',
  timber = '#71323b',
  ink = '#373256'
function clockTower(q: Pen) {
  q.box(timber, 0, 0.413, 0, 0.582, 1.32, 0.588)
  q.box(plaster, 0, 0.634, 0, 0.562, 1.236, 0.608)
  q.box('#fbad86', 0, 0.235, 0, 0.64, 0.491, 0.645)
  for (let i = 0; i < 4; i++) {
    const f = q.rot(0, (i * pi) / 2)
    f.box(timber, 0.275, 0.776, 0.315, 0.045, 0.971, 0.037)
    f.box(timber, 0, 0.23, 0.321, 0.21, 0.39, 0.034)
    f.box(red, 0, 0.23, 0.345, 0.173, 0.345, 0.021)
    f.box(ink, 0, 0.244, 0.365, 0.121, 0.026, 0.016)
    f.box(gold, 0, 0.264, 0.368, 0.127, 0.009, 0.023)
    f.at(0, 0.914, 0.327)
      .rot(pi / 2)
      .drum(plaster, 0, 0, 0, 0.216, 0.216, 0.048, 32, 0.26)
    f.hoop(ink, 0, 0.914, 0.356, 0.214, 0.026)
    f.hoop(gold, 0, 0.914, 0.38, 0.213, 0.013)
    for (let j = 0; j < 12; j++)
      f.at(0, 0.914, 0.355)
        .rot(0, 0, (j * pi) / 6)
        .box(ink, 0, 0.163, 0, 0.015, 0.044, 0.012)
    f.rod(ink, [0, 0.914, 0.376], [0.119, 1.03, 0.376], 0.012)
    f.rod(ink, [0, 0.914, 0.376], [-0.105, 0.948, 0.376], 0.012)
  }
  q.box(ink, 0, 0.616, 0, 0.687, 0.066, 0.692)
  q.box(copper, 0, 1.231, 0, 0.727, 0.072, 0.722)
  q.drum(gold, 0, 1.31, 0, 0.398, 0.421, 0.116, 8)
  q.lathe(copper, [
    [0.409, 1.348],
    [0.388, 1.438],
    [0.276, 1.536],
    [0.187, 1.69],
    [0.068, 1.892],
    [0.026, 1.952],
    [0, 2.125],
  ])
  q.oval(gold, 0, 1.933, 0, 0.073)
  q.rod(timber, [0, 1.946, 0], [0, 2.198, 0], 0.013)
  q.tri(red, [0, 2.193, 0], [0, 2.023, 0], [0.332, 2.126, 0.044])
}
function balloon(q: Pen, col: string) {
  // Revolved balloon gores with a subtly scalloped cross section.
  const profile: [number, number][] = [
    [0.124, 0.28],
    [0.188, 0.389],
    [0.343, 0.597],
    [0.434, 0.775],
    [0.451, 0.905],
    [0.442, 1.04],
    [0.386, 1.16],
    [0.308, 1.24],
    [0.195, 1.303],
    [0.087, 1.333],
    [0, 1.34],
  ]
  const bands = 16
  for (let i = 0; i < bands; i++) {
    const g = new T.LatheGeometry(
      profile.map(([r, y]) => new T.Vector2(r, y)),
      6,
      (i * tau) / bands,
      tau / bands,
    )
    const v = g.attributes.position
    for (let j = 0; j < v.count; j++) {
      const gain =
        1 + 0.039 * Math.sin((pi * Math.floor(j / profile.length)) / 6)
      v.setXYZ(j, v.getX(j) * gain, v.getY(j), v.getZ(j) * gain)
    }
    g.computeVertexNormals()
    q.draw(g, i % 2 ? plaster : col, 0, 0, 0, 1, 1, 1)
    const x = Math.sin((i * tau) / bands),
      z = Math.cos((i * tau) / bands)
    if (i % 2 === 0) {
      q.rod(
        timber,
        [x * 0.105, 0.051, z * 0.105],
        [x * 0.19, 0.39, z * 0.19],
        0.006,
      )
      q.rod(
        gold,
        [x * 0.19, 0.39, z * 0.19],
        [x * 0.359, 0.63, z * 0.359],
        0.007,
      )
    }
  }
  q.drum(timber, 0, 0, 0, 0.127, 0.106, 0.133, 8)
  q.drum(gold, 0, 0.056, 0, 0.13, 0.13, 0.026, 8)
  q.drum(copper, 0, 0.28, 0, 0.139, 0.121, 0.063, 24)
  q.drum(gold, 0, 1.333, 0, 0.041, 0.086, 0.051)
  q.oval('#ffc650', 0, 0.211, 0, 0.045, 0.079, 0.045, 1.43)
}
function envelope(q: Pen) {
  q.box(plaster, 0, 0, 0, 1, 0.661, 0.045)
  for (const i of [-1, 1]) {
    q.rod('#d88b53', [0, -0.136, 0.034], [i * 0.496, 0.314, 0.034], 0.012)
    q.rod(
      '#d88b53',
      [i * 0.499, -0.316, 0.034],
      [i * 0.136, -0.028, 0.034],
      0.011,
    )
    for (let j = 0; j < 3; j++) {
      const wing = q
        .at(i * 0.53, 0.047 - j * 0.096, 0)
        .rot(0, 0, i * (0.52 - j * 0.172))
      wing.oval('#fff8ec', i * 0.136, 0, 0, 0.221 - j * 0.044, 0.063, 0.041)
    }
  }
  q.oval(red, 0, -0.096, 0.049, 0.113, 0.113, 0.029)
}

// One carved leaf, mirrored in two ateliers. The notch and side veins
// are part of the same print, even when the sheets catch different winds.
function paperMill(w: Globe) {
  const canvas = document.createElement('canvas')
  canvas.width = 384
  canvas.height = 416
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#0d7777'
  ctx.fill(
    new Path2D(
      'M76 329Q9 156 324 39Q327 115 302 162L264 181L294 194Q251 319 76 329Z',
    ),
  )
  ctx.strokeStyle = '#ffefaf'
  ctx.lineWidth = 6
  ctx.lineCap = 'round'
  ctx.stroke(
    new Path2D(
      'M64 354Q139 241 299 74M117 286L118 214M119 285L189 282M158 235L162 149M159 234L236 227M205 183L213 119M204 182L254 166',
    ),
  )
  ctx.strokeStyle = '#1a795c'
  ctx.lineWidth = 10
  ctx.stroke(new Path2D('M65 351L91 314'))
  ctx.fillStyle = '#ed6741'
  ctx.fillRect(295, 325, 39, 39)
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const leaf = new T.CanvasTexture(canvas)
  leaf.colorSpace = T.SRGBColorSpace
  for (const d of [-1, 1]) {
    const press = w.pen
      .at(d * 0.493, d < 0 ? 1.132 : 1.099, 0.563)
      .rot(-0.286, -d * 0.117)
    w.reserve(d * 0.47, 0.485, 0.284)
    for (const j of [-1, 1]) {
      press.drum(timber, j * 0.229, -0.011, 0, 0.012, 0.022, 0.648, 10)
      press.oval(gold, j * 0.229, 0.308, 0, 0.024)
      press.box(red, j * 0.108, 0.286, 0.036, 0.031, 0.07, 0.027)
    }
    press.box(timber, 0, 0.282, 0, 0.539, 0.027, 0.03)
    const pivot = place(w.root, press.at(0, 0.276, 0.017))
    const geometry = new T.PlaneGeometry(0.37, 0.396, 16, 16)
    geometry.translate(0, -0.198, 0)
    const positions = geometry.attributes.position
    const paper = new T.Mesh(
      geometry,
      new T.MeshLambertMaterial({
        color: '#fff4d9',
        side: T.DoubleSide,
        emissive: '#ffeaca',
        emissiveIntensity: 0.34,
      }),
    )
    paper.castShadow = paper.receiveShadow = true
    const stamp = new T.Mesh(
      geometry,
      new T.MeshBasicMaterial({
        map: leaf,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      }),
    )
    stamp.position.z = 0.003
    stamp.name = d < 0 ? 'original' : 'impression'
    pivot.add(paper, stamp)
    const shine = glow(pivot, vec(0, -0.16, 0.055), '#fff7ac', 0.76)
    w.anim.push((t) => {
      const elapsed = t - Math.max(w.activity.lastAction, w.activity.trigger)
      const age = still ? (w.activity.lastAction > 0 ? 3 : 0) : elapsed % 16
      const gust = Math.exp(-2.5 * (age - 1.04) ** 2)
      const ink = d < 0 ? 1 : smooth(0.72, 1.96, age)
      stamp.material.opacity = ink
      stamp.visible = ink > 0.001
      shine.material.opacity = 0.34 * gust
      pivot.rotation.x = -0.1 - 0.12 * env.wind.value - 0.26 * gust
      for (let i = 0; i < positions.count; i++) {
        const x = positions.getX(i),
          y = positions.getY(i)
        positions.setZ(
          i,
          y *
            (0.058 + gust * 0.161) *
            Math.sin(t * 3.4 + 10 * y + 4 * x + d * 0.32),
        )
      }
      positions.needsUpdate = true
      geometry.computeVertexNormals()
    })
  }
}
export function post(w: Globe) {
  paperMill(w)
  const r = w.random
  const gate = w.plot(-0.462, -0.218).rot(0.166, 0.23, -0.28).scale(0.196)
  clockTower(gate)
  const door = w.motion(
    gate.at(-0.093, 0.236, 0.371),
    (p) => {
      p.box(red, 0.093, 0, 0, 0.185, 0.34, 0.025)
      p.box(gold, 0.118, 0.034, 0.018, 0.117, 0.021, 0.013)
    },
    (g) => (g.rotation.y = -1.32 * w.activity.interest),
  )
  door.name = 'post-office'
  ribbon(w, 'rainbow', vec(-0.13, 1.483, -0.73), 2.66, 0.27)
  const sunshine = cone(
    place(w.sky, w.pen.at(-0.78, 1.55, 0.23).rot(1.14, -0.36)),
    '#ffe9bc',
    0.66,
    1.64,
  )
  sunshine.material.uniforms.power.value = 0.15
  w.reserve(-0.462, -0.218, 0.181)
  house(w.plot(-0.811, 0.045).rot(0, 0.225).scale(0.163), red, '#ffd491')
  house(w.plot(0.577, -0.12).rot(0.16, -0.464, 0.42).scale(0.247), copper)
  w.reserve(-0.811, 0.045, 0.141)
  w.reserve(0.577, -0.12, 0.179)
  bridge(
    w.plot(0, 0.086, 0.21, true).rot(0, 0.072),
    0.684,
    0.114,
    0.059,
    -0.074,
  )
  for (const [x, z] of [
    [-0.819, 0.256],
    [0.773, 0.211],
    [0.408, -0.373],
    [-0.673, -0.443],
    [0.816, -0.12],
  ])
    tree(w, x, z, 0.236, 'blossom')
  for (let i = 0; i < 37; i++) {
    const a = i * 2.4,
      y = r() * 1.31 - 0.76,
      l = Math.sqrt(1 - y * y)
    const cloud = w.pen
      .at(Math.cos(a) * l * 1.034, y, Math.sin(a) * l * 1.034)
      .rot(0, -a)
      .scale(0.107 + r() * 0.154)
    for (let j = 0; j < 7; j++) {
      const col = blend('#897eb6', '#ffdfd8', 0.41 + y * 0.37 + r() * 0.31)
      const u = r() - 0.5,
        s = 0.4 + r() * 0.368
      cloud.oval(
        col,
        u * 0.847,
        0.5 - Math.abs(u) * 1.34,
        (r() - 0.5) * 1.666,
        s,
        s * 0.73,
        s,
        0.027,
      )
    }
  }
  for (const [i, [x, y, z, s]] of [
    [-0.939, 1.089, 0.154, 0.432],
    [0.708, 1.076, -0.424, 0.311],
    [1.267, 0.819, 0.115, 0.178],
  ].entries()) {
    w.motion(
      w.pen.at(x, y, z).scale(s),
      (p) => balloon(p, [red, '#347eac', '#ea8032'][i]),
      (g, t) => {
        g.position.y = 0.086 * Math.sin(t + 0.84 * i)
        g.rotation.set(
          0.1,
          t * 0.133,
          0.14 * env.wind.value * Math.sin(0.672 * t + i),
        )
      },
    )
  }
  for (let i = 0; i < 1; i++) {
    w.motion(
      w.pen.rot(0.033, 0, 0.278),
      (q) => envelope(q.scale(0.141)),
      (g, t) => {
        const a = (i * tau) / 5 + t * 0.25
        g.position.set(
          1.28 * Math.sin(a),
          0.054 * Math.sin(a * 5) - 0.157,
          1.28 * Math.cos(a),
        )
        g.rotation.set(0, a, 0.188 * Math.sin(t * 2 + i))
      },
    )
  }
  landscape(w)
}
