import { objective } from './glass'
import * as T from 'three'
import { glow, place, cone } from './effects'
import { Finish, vec, Pen, pi, tau } from './geometry'
import { Globe, relief, direction } from './atlas'
import { landscape, tree } from './nature'
import { boat } from './village'

const stone = '#ffe7ae',
  sand = '#f2b066',
  azure = '#126692',
  teal = '#22a39e',
  ink = '#1a3852',
  gold = '#ffbc3e'
function arch(p: Pen) {
  p.box(ink, 0, 0.12, 0.003, 0.129, 0.24, 0.018)
  p.rot(pi / 2).drum(ink, 0, 0.005, -0.239, 0.066, 0.066, 0.019, 16)
  for (const d of [-1, 1])
    p.drum(stone, d * 0.082, 0.114, 0.024, 0.014, 0.021, 0.266, 8)
  for (let i = 0; i <= 10; i++) {
    const q = p.at(0, 0.239, 0.022).rot(0, 0, ((i - 5) * pi) / 10)
    q.box(i % 2 === 0 ? sand : stone, 0, 0.079, 0, 0.026, 0.023, 0.041)
  }
}
function dome(p: Pen, col: string) {
  p.lathe(col, [
    [0.352, 0],
    [0.351, 0.067],
    [0.327, 0.142],
    [0.29, 0.206],
    [0.22, 0.282],
    [0.083, 0.379],
    [0.021, 0.455],
    [0, 0.465],
  ])
  for (let i = 0; i < 12; i++) {
    const q = p.rot(0, (tau * i) / 12)
    q.rod(gold, [0, 0.064, 0.354], [0, 0.201, 0.291], 0.006)
    q.rod(gold, [0, 0.201, 0.291], [0, 0.277, 0.229], 0.006)
    q.rod(gold, [0, 0.277, 0.229], [0, 0.39, 0.077], 0.006)
  }
  p.oval(gold, 0, 0.437, 0, 0.046)
  p.drum(gold, 0, 0.498, 0, 0.006, 0.016, 0.131)
}
function rotunda(p: Pen, col: string) {
  p.drum(sand, 0, 0.047, 0, 0.391, 0.433, 0.991, 12)
  for (let j = 0; j < 12; j++) {
    const wing = p.rot(0, ((j + 0.5) * tau) / 12)
    arch(wing.at(0, 0.102, 0.38))
    wing.box(stone, 0, 0.061, 0.357, 0.224, 0.068, 0.146)
  }
  p.drum(col, 0, 0.478, 0, 0.427, 0.423, 0.046, 24)
  p.drum(stone, 0, 0.525, 0, 0.439, 0.412, 0.062, 24)
  dome(p.at(0, 0.563, 0), col)
}
function tower(p: Pen) {
  p.drum(stone, 0, 0.465, 0, 0.108, 0.155, 1.398, 12)
  for (let i = 0; i < 4; i++) {
    const q = p.rot(0, (i * pi) / 2)
    arch(q.at(0, 0.654, 0.104).scale(0.69))
  }
  for (const h of [0.57, 0.904, 1.154]) {
    p.drum(azure, 0, h, 0, 0.173, 0.144, 0.044, 16)
    p.drum(gold, 0, h + 0.033, 0, 0.184, 0.179, 0.024, 16)
  }
  p.drum(sand, 0, 1.057, 0, 0.147, 0.139, 0.179)
  dome(p.at(0, 1.212, 0).scale(0.478), teal)
}
function observatory(w: Globe) {
  const top = w.plot(0.244, 0.128).scale(0.461)
  const q = top.at(0, 0.564, 0)
  const pivot = place(w.root, q)
  for (const d of [-1, 1]) {
    const half = new T.Mesh(
      new T.SphereGeometry(
        0.367,
        28,
        14,
        d > 0 ? Math.PI / 2 : -Math.PI / 2,
        Math.PI,
        0,
        pi / 2,
      ),
      new T.MeshStandardMaterial({
        color: azure,
        side: T.DoubleSide,
        metalness: 0.23,
        roughness: 0.4,
      }),
    )
    pivot.add(half)
    half.castShadow = true
    w.anim.push(
      () =>
        (half.rotation.z =
          -d * 1.04 * (w.activity.active ? 1 : w.activity.interest)),
    )
  }
  const scope = w.motion(
    q,
    (p) => {
      const tube = p.rot(pi / 2)
      tube.drum(ink, 0, 0.294, 0, 0.111, 0.153, 0.609, 18, 4.13)
      for (let k = 0; k < 4; k++)
        tube.drum(
          gold,
          0,
          k * 0.186,
          0,
          0.16 - k * 0.012,
          0.17 - k * 0.012,
          0.047,
          18,
          4.18,
        )
      tube.drum('#65fffd', 0, 0.608, 0, 0.116, 0.116, 0.039, 24, 0.5)
      tube.drum('#14518c', 0, 0.629, 0, 0.088, 0.088, 0.004, 24)
      tube.drum('#2bcced', 0, 0.632, 0, 0.052, 0.052, 0.004, 24, 0.49)
    },
    (g, t) =>
      !w.activity.active &&
      g.rotation.set(
        -0.45 - 0.27 * w.activity.interest,
        0.65 * Math.sin(t * 0.29),
        0,
        'YXZ',
      ),
  )
  scope.name = 'seeker'
  objective(w, scope, 0.635, 0.114)
  const scan = cone(scope, '#7dcfff', 0.32, 1.84)
  scan.position.z = 0.61
  const chart = place(w.root, w.pen.at(-0.04, 1.66, 0.32))
  const stars = [
    [-0.67, 0.12],
    [-0.55, 0.28],
    [-0.42, 0.23],
    [-0.27, 0.39],
    [-0.07, 0.29],
    [0.19, 0.38],
    [0.34, 0.22],
    [0.56, 0.34],
    [0.73, 0.13],
  ]
  const path = new T.Line(
    new T.BufferGeometry().setFromPoints(
      stars.map(([x, y]) => vec(x, y, 0.031)),
    ),
    new T.LineBasicMaterial({
      color: '#ffe6a6',
      transparent: true,
      depthWrite: false,
    }),
  )
  chart.add(path)
  for (const [x, y] of stars)
    glow(chart, vec(x, y, 0.031), '#ffcf62', 0.102, 0.96)
  w.anim.push((t) => {
    const f = Math.max(
      w.activity.interest,
      0.82 * T.MathUtils.smoothstep(Math.cos(t * 0.156 - 3), 0.67, 1),
    )
    chart.rotation.y = 0.18 * Math.sin(t * 0.8)
    chart.visible = !w.activity.active && f > 0.02
    chart.scale.setScalar(f)
    scan.material.uniforms.power.value = w.activity.active
      ? 0.27
      : 0.13 + 0.27 * f
  })
  for (let i = 0; i < 5; i++) {
    const book = w
      .plot(-0.77 + 0.107 * i, 0.71 + 0.117 * i)
      .rot(-0.55, 0.45)
      .at(0, 0.114, 0)
    book.box(sand, 0, -0.14, 0, 0.171, 0.119, 0.119)
    arch(book.at(0, -0.109, -0.02))
    book.box(ink, 0, 0, 0, 0.148, 0.226, 0.044)
    for (let j = 0; j < 5; j++)
      book.box(
        [gold, teal, '#bd5141', stone, azure][(i + j) % 5],
        0.028 * (j - 2),
        -0.02,
        0.026,
        0.023,
        0.148 - 0.013 * ((i + j) % 4),
        0.026,
      )
    book.box(gold, 0, -0.101, 0.023, 0.164, 0.018, 0.035, 0.27)
  }
  for (let i = 0; i < 3; i++)
    w.motion(
      w.pen,
      (q) => {
        for (const d of [-1, 1]) {
          const leaf = q.rot(0, d * 0.45)
          leaf.box(stone, d * 0.044, 0, 0, 0.089, 0.105, 0.004, 0.47)
          for (let j = 0; j < 4; j++)
            leaf.box(
              sand,
              d * 0.044,
              -0.031 + 0.016 * j,
              0.003,
              0.059,
              0.004,
              0.003,
            )
        }
      },
      (g, t) => {
        const a = i * 2.4 + t * 0.23
        g.position.set(
          Math.cos(a) * 1.31,
          0.31 + 0.13 * Math.sin(3 * a),
          Math.sin(a) * 1.31,
        )
        g.rotation.set(t * 0.31 + i, a + pi / 2, Math.sin(t + i) * 0.6)
      },
    )
}
function armillary(w: Globe) {
  const p = w.plot(-0.232, -0.122, 0.008).rot(-0.24, 0.09).scale(0.591)
  p.drum(sand, 0, -0.125, 0, 0.47, 0.579, 0.756, 32)
  p.drum(azure, 0, -0.062, 0, 0.532, 0.532, 0.037, 32)
  p.drum(stone, 0, -0.004, 0, 0.556, 0.543, 0.048, 32)
  for (let i = 0; i < 14; i++)
    arch(
      p
        .rot(0, (i * tau) / 14)
        .at(0, 0.017, 0.476)
        .scale(0.798),
    )
  p.drum(azure, 0, 0.331, 0, 0.548, 0.553, 0.083, 36)
  p.drum(stone, 0, 0.404, 0, 0.581, 0.52, 0.068, 36)
  p.drum(gold, 0, 0.475, 0, 0.145, 0.294, 0.091, 18)
  const frame = p.at(0, 1.066, 0).surface(Finish.Brass)
  frame.hoop(gold, 0, 0, 0, 0.581, 0.032, 0.27)
  w.markers.set('ring', frame.point())
  frame.hoop(azure, 0, 0, 0, 0.55, 0.019)
  for (let i = 0; i < 48; i++) {
    const notch = frame.rot(0, 0, (i * tau) / 48)
    notch.box(gold, 0, 0.536, 0.015, 0.014, i % 4 ? 0.036 : 0.084, 0.016, 4.2)
    if (i % 12 === 0) notch.oval(teal, 0, 0.59, 0.025, 0.047)
  }
  w.motion(
    frame,
    (q) => {
      q.hoop(gold, 0, 0, 0, 0.518, 0.014, 4.11)
      q.oval('#98ffed', 0.518, 0, 0, 0.046, 0.046, 0.046, 0.78)
    },
    (g, t) => {
      g.rotation.z = 0.11 * t
      g.rotation.y = 0.22 * Math.sin(0.29 * t)
    },
  )
  w.reserve(-0.232, -0.122, 0.345)
}
// The brass inset charts a real destination. Compute each coastline once,
// from the very same arc coordinates used to tessellate its land.
function chartTable(w: Globe) {
  const table = w.pen.at(0.09, 0.762, 0.886).rot(-0.71, 0.036)
  for (const d of [-1, 1]) {
    table.box(ink, d * 0.161, -0.127, -0.075, 0.028, 0.315, 0.04)
    table.box(gold, d * 0.221, 0, 0.002, 0.016, 0.359, 0.028, 0.24)
    table.box(gold, 0, d * 0.174, 0.002, 0.451, 0.017, 0.033, 0.23)
  }
  table.box(ink, 0, 0, -0.011, 0.46, 0.363, 0.041)
  const cache = new Map<number, T.CanvasTexture>()
  const atlas = new T.Mesh(
    new T.PlaneGeometry(0.419, 0.319),
    new T.MeshBasicMaterial({ color: '#fff1da' }),
  )
  atlas.name = 'destination-chart'
  place(w.root, table.at(0, 0, 0.017)).add(atlas)
  w.anim.push(() => {
    const id = w.activity.channel
    if (atlas.userData.target === id) return
    if (!cache.has(id)) {
      const sheet = document.createElement('canvas')
      sheet.width = 128
      sheet.height = 96
      const c = sheet.getContext('2d')!
      const ink = c.createImageData(128, 96)
      for (let j = 0; j < 96; j++)
        for (let i = 0; i < 128; i++) {
          const x = (i - 64) * 0.033,
            z = (j - 45) * 0.033
          const h = relief(id, x, z, direction(x, z), Math.hypot(x, z))
          const col =
            h > 0.055
              ? [221, 168, 84]
              : h > 0
                ? [255, 235, 149]
                : h > -0.039
                  ? [56, 128, 137]
                  : [18, 59, 84]
          ink.data.set([...col, 255], 4 * (j * 128 + i))
        }
      c.putImageData(ink, 0, 0)
      c.fillStyle = 'rgba(244,224,161,.32)'
      for (let k = 0; k < 8; k++) {
        c.fillRect(16 * k, 0, 1, 96)
        c.fillRect(0, 16 * k, 128, 1)
      }
      const map = new T.CanvasTexture(sheet)
      map.colorSpace = T.SRGBColorSpace
      cache.set(id, map)
    }
    atlas.userData.target = id
    atlas.material.map = cache.get(id)!
    atlas.material.needsUpdate = true
  })
}
export function library(w: Globe) {
  chartTable(w)
  armillary(w)
  for (const [i, [x, z, s]] of [
    [0.244, 0.128, 0.461],
    [-0.691, 0.057, 0.311],
    [-0.431, 0.398, 0.202],
    [0.735, -0.23, 0.366],
    [0.57, 0.098, 0.263],
    [-0.82, -0.43, 0.38],
    [0.39, -0.77, 0.34],
  ].entries()) {
    if (i === 0) {
      const base = w.plot(x, z).scale(s)
      base.drum(stone, 0, 0.081, 0, 0.416, 0.417, 0.92, 18)
      for (let j = 0; j < 12; j++)
        arch(base.rot(0, (j * tau) / 12).at(0, 0.065, 0.422))
      base.drum(gold, 0, 0.53, 0, 0.46, 0.47, 0.056, 24)
      observatory(w)
    } else
      rotunda(
        w
          .plot(x, z)
          .rot(0, 0.096 * i)
          .scale(s),
        i % 2 ? teal : azure,
      )
    w.reserve(x, z, 0.47 * s)
  }
  for (const [x, z, s] of [
    [-0.797, 0.188, 0.348],
    [0.561, -0.374, 0.377],
    [-0.376, -0.663, 0.295],
    [0.806, 0.173, 0.32],
  ]) {
    tower(w.plot(x, z).scale(s))
    w.reserve(x, z, 0.09)
  }
  for (let j = 0; j < 15; j++) {
    const a = j * 2.4,
      r = 0.5 + w.random() * 0.57,
      x = Math.sin(a) * r,
      z = Math.cos(a) * r
    if (w.height(x, z) < 0.03 || !w.open(x, z, 0.047)) continue
    const p = w
      .plot(x, z)
      .rot(0, a)
      .scale(0.115 + w.random() * 0.097)
    const color = j % 2 ? stone : '#ffe7ce'
    p.box(color, 0, 0.158, 0, 0.694, 0.687, 0.557)
    p.box(sand, 0, 0.516, 0, 0.749, 0.068, 0.606)
    p.box(color, 0, 0.662, 0, 0.513, 0.264, 0.431)
    for (const d of [-1, 1]) arch(p.at(0.176 * d, 0.071, 0.279))
    p.box(azure, 0, 0.812, 0, 0.559, 0.051, 0.469)
    w.reserve(x, z, 0.085)
  }
  // An open aqueduct follows the curved bank with genuine gaps between piers.
  for (let i = 0; i < 8; i++) {
    const theta = (i - 3.5) * 0.132

    const d = w.pen
      .rot(0, theta + 0.294)
      .rot(0.813)
      .at(0, 0.961, 0)
      .rot(-0.99)
    d.box(sand, 0, 0.013, 0, 0.043, 0.319, 0.066)
    d.box(stone, 0, 0.146, 0, 0.066, 0.041, 0.077)
    d.box(stone, 0, 0.216, 0, 0.159, 0.044, 0.082)
    d.box(stone, 0, 0.242, 0, 0.124, 0.014, 0.086)
    if (i === 7) continue
    for (let j = 0; j < 11; j++) {
      const s = d.at(0.048, 0.155, 0).rot(0, 0, ((j - 5) * pi) / 10)
      s.box(j % 2 ? sand : stone, 0, 0.043, 0, 0.016, 0.021, 0.062)
    }
  }
  for (const [x, z] of [
    [-0.66, 0.457],
    [-0.783, 0.742],
    [0.715, 0.39],
  ])
    tree(w, x, z, 0.276, 'palm')
  boat(
    w,
    w.plot(0.193, 1.437, 0.007, true).rot(-1.089, 0.174),
    0.178,
    '#fff5cc',
  )
  boat(
    w,
    w.plot(-0.174, 1.574, 0.006, true).rot(-1.092, -0.134),
    0.124,
    '#ff9047',
  )
  const ruins = w.plot(-1.057, 1.247).rot(0, -0.6)
  ruins.box(sand, 0, 0, 0, 0.271, 0.108, 0.177)
  ruins.box(stone, 0, 0.051, 0, 0.285, 0.017, 0.183)
  for (let j = 0; j < 5; j++)
    for (const side of [-1, 1]) {
      const x = j * 0.057 - 0.114
      const h = j === 4 ? 0.051 : 0.124
      ruins.drum(stone, x, 0.059 + h / 2, side * 0.066, 0.012, 0.016, h, 9)
      ruins.box(stone, x, 0.059 + h, side * 0.066, 0.036, 0.016, 0.036)
    }
  ruins.box(stone, -0.028, 0.196, 0, 0.222, 0.023, 0.175)
  w.reserve(-1.057, 1.247, 0.154)
  for (const [x, z] of [
    [-0.87, 1.815],
    [-1.246, 1.435],
    [-1.295, 1.017],
  ])
    tree(w, x, z, 0.216, 'palm')
  landscape(w)
}
