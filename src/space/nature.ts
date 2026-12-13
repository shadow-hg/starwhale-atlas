import * as T from 'three'
import { Pen, pi, tau, vec, noise, blend, tint, Point, Paint } from './geometry'
import { Globe, road, river } from './atlas'

function lump(seed: number, n: number) {
  const g = new T.SphereGeometry(1, n, Math.ceil(n * 0.67)),
    p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const v = vec().fromBufferAttribute(p, i)
    const f =
      1 +
      noise(v.x * 1.74 + seed, v.y * 1.74, v.z * 1.74) * 0.175 +
      noise(v.x * 3.5, v.y * 3.5 + seed, v.z * 3.5) * 0.056
    p.setXYZ(i, v.x * f, v.y * f, v.z * f)
  }
  // Preserve rounded normals on scalloped crowns.
  return g
}
const lobes = [lump(1, 10), lump(2, 10), lump(3, 10), lump(7, 14)]
function branches() {
  const g = new T.CylinderGeometry(0.04, 1, 1, 32, 5),
    p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      a = Math.atan2(z, x)
    const tooth =
      (Math.sin(a * 11) + 0.58 * Math.cos(a * 7) + 0.46 * Math.sin(a * 5)) *
      (0.51 - y)
    const f =
      1 +
      tooth * 0.164 +
      0.105 * Math.sin(y * 12) +
      0.067 * Math.sin(a * 4 + y * 3)
    p.setXYZ(i, x * f, y + tooth * 0.152, z * f)
  }
  g.computeVertexNormals()
  return g
}
const tier = branches()
function pine(p: Pen, rand: () => number, ice: boolean) {
  const shade = blend('#105056', '#268b62', rand())
  p.drum('#633928', 0, 0.27, 0, 0.018, 0.055, 0.77, 6)
  const lean = rand() - 0.5
  for (let i = 0; i < 4; i++) {
    const y = 0.345 + 0.149 * i,
      r = 0.306 - i * 0.049
    const q = p
      .at(0.16 * lean * y, y, 0.04 * lean)
      .rot(0.135 * lean, rand() * 6, 0.12 * Math.sin(i * 1.6 + lean * 5))
    for (let j = 0; j < 5; j++) {
      const tuft = q
        .rot(0, (tau * j) / 5)
        .at(0, -0.116, r * 0.69)
        .rot(0.43)
      const ink = ice ? '#aed9ea' : blend(shade, '#abdc6a', 0.09 + i * 0.11)
      tuft.draw(
        lobes[1],
        ink,
        0,
        0,
        0,
        r * 0.31,
        r * 0.5,
        r * 0.38,
        -0.52,
        0.52,
      )
    }
    q.draw(
      tier,
      blend(shade, ice ? '#70bccc' : '#acc94c', i * 0.147),
      0,
      0,
      0,
      r,
      0.46,
      r,
      -0.37,
      0.8,
    )
    if (ice)
      q.draw(
        tier,
        '#e7fbff',
        0,
        0.059,
        0,
        r * 0.84,
        0.392,
        r * 0.84,
        -0.37,
        0.63,
      )
  }
}
export function crown(
  p: Pen,
  rand: () => number,
  pink = false,
  blossom = false,
) {
  const trunk = '#76422b'
  p.rod(trunk, [0, -0.15, 0], [-0.019, 0.39, 0.052], 0.074, 0.049)
  const base = pink ? '#c63268' : blossom ? '#eb907d' : '#188548',
    top = pink ? '#ffccde' : blossom ? '#fff7dc' : '#d1ee55'
  for (let j = 0; j < 6; j++) {
    const a = j * 2.41,
      off = j === 5 ? 0 : 0.16 + rand() * 0.156,
      h = j === 5 ? 0.839 : 0.538 + 0.165 * rand()
    const end: Point = [off * Math.cos(a), h, off * Math.sin(a)]
    p.rod(trunk, [-0.015, 0.255, 0.028], end, 0.04, 0.016, 6)
    const q = p.at(...end).rot(rand() * 0.21, a, rand() * 0.38)
    const shade = blend(base, top, (h - 0.453) * 1.96 + 0.095 * rand())
    const w = (pink ? 0.181 : 0.213) + 0.103 * rand()
    q.draw(
      lobes[j % 4],
      shade,
      0,
      0,
      0,
      w,
      w * (pink ? 0.68 : 0.86),
      w,
      -0.54,
      0.47,
    )
    for (let i = 0; i < 35; i++) {
      const u = rand() * tau,
        v = rand() * 2 - 1,
        r = w * Math.sqrt(1 - v * v)
      const t = q
        .at(r * Math.cos(u), w * 0.77 * v, r * Math.sin(u))
        .rot(v, u, rand() * pi)
      const leaf = rand() * 0.23 + 0.83 + v * 0.18
      if (pink && i % 3 === 0) {
        rand()
        continue
      }
      t.pebble(
        tint(shade, leaf),
        0,
        0,
        0,
        pink ? 0.034 : 0.046,
        pink ? 0.02 : 0.039,
        pink ? 0.031 : 0.041,
        -0.81,
      )
      if (rand() > 0.5)
        t.tri(
          tint(shade, leaf * 1.27),
          [-0.06, 0, 0],
          [0.031, 0.041, 0.019],
          [0.042, -0.041, 0.022],
          -1,
        )
    }
  }
}
export function cypress(q: Pen) {
  q.drum('#6e432c', 0, 0.18, 0, 0.019, 0.039, 0.48, 6)
  for (let i = 0; i < 4; i++) {
    const w = 0.187 - 0.027 * i
    q.draw(
      lobes[i],
      blend('#0a515b', '#6fac65', i * 0.3),
      0,
      0.32 + 0.167 * i,
      0,
      w,
      0.285,
      w,
      -0.43,
      0.45,
    )
  }
}
export function palm(q: Pen) {
  q.rod('#a55531', [0, -0.06, 0], [0.05, 0.42, 0], 0.055, 0.035)
  q.rod('#cb7951', [0.05, 0.42, 0], [0, 0.86, 0], 0.035, 0.026)
  for (let j = 0; j < 12; j++) {
    const fan = q.at(0, 0.855, 0).rot(0, j * 2.4, j % 2 ? 0.346 : -0.218)
    const col = j % 2 ? '#73ae44' : '#258d52'
    for (let i = 0; i < 8; i++) {
      const x = i * 0.06,
        y = x * 0.89 - 2.33 * x * x,
        w = 0.075 * Math.sin(i * 0.37) + 0.033
      for (const d of [-1, 1]) {
        fan.tri(
          col,
          [x, y, 0],
          [x + 0.079, y + 0.04 - 0.265 * x, 0],
          [x + 0.113, y - 0.042, w * d],
          -0.84,
        )
      }
    }
  }
}
export function tree(
  w: Globe,
  x: number,
  z: number,
  size: number,
  kind: 'cherry' | 'leaf' | 'fir' | 'snow' | 'cypress' | 'palm' | 'blossom',
) {
  const q = w
    .plot(x, z, -0.008)
    .rot(0, w.random() * tau)
    .scale(size)
  if (kind === 'fir' || kind === 'snow')
    pine(q, w.random, kind === 'snow' && w.random() > 0.27)
  else if (kind === 'palm') palm(q)
  else if (kind === 'cypress') cypress(q)
  else crown(q, w.random, kind === 'cherry', kind === 'blossom')
  w.reserve(x, z, size * (kind === 'cypress' ? 0.14 : 0.27))
}
function flower(q: Pen, color: Paint, large: boolean) {
  q.tri('#4e8f21', [-0.06, 0, 0], [0.06, 0, 0], [0, 0.94, 0.02], -0.28)
  if (large) {
    for (let i = 0; i < 5; i++) {
      const a = (i * tau) / 5
      q.pebble(
        color,
        0.22 * Math.sin(a),
        0.93,
        0.22 * Math.cos(a),
        0.18,
        0.15,
        0.18,
        -0.5,
      )
    }
    q.pebble('#ffa329', 0, 1.03, 0, 0.185, 0.147, 0.185, -0.5)
  } else q.pebble(color, 0, 0.98, 0, 0.28, 0.32, 0.28, -0.46)
}
export function rocky(q: Pen, ink: Paint, w: number, h: number, d: number) {
  q.draw(lobes[3], ink, 0, 0, 0, w, h, d, 0, 0.44)
}
function distance(x: number, z: number) {
  return Math.hypot(x, z)
}
const wildflowers = ['#fffbe6', '#ffc324', '#fff9cf', '#ff7943', '#ffadce']
export function landscape(w: Globe) {
  const { random: r, id } = w
  const meadow = id === 0 || id === 3,
    ice = id === 1
  for (let i = 0; i < (id === 2 ? 0 : 740); i++) {
    const x = r() * 5.8 - 2.9,
      z = r() * 5.8 - 2.9
    if (distance(x, z) > 2.96 || w.height(x, z) < 0.045 || !w.open(x, z, 0.016))
      continue
    if (
      !id &&
      ((Math.abs(x - 0.12) < 0.15 && Math.abs(z - 0.494) < 0.13) ||
        (Math.abs(x - road(z)) < 0.114 && z > 0 && z < 1.3) ||
        (river(x, z) < 0.125 && z > -0.33 && z < 1.08))
    )
      continue
    const lush = noise(x * 3, 7, z * 3)
    if (ice && w.height(x, z) > 0.238) continue
    if (lush < -0.37) continue
    if (!id)
      tree(
        w,
        x,
        z,
        0.103 + r() * 0.166,
        r() < 0.72 ? 'fir' : r() < 0.15 ? 'cherry' : 'leaf',
      )
    else if (ice) tree(w, x, z, 0.114 + r() * 0.196, 'snow')
    else if (id === 3)
      tree(w, x, z, 0.107 + r() * 0.149, r() < 0.48 ? 'blossom' : 'cherry')
    else tree(w, x, z, 0.131 + r() * 0.151, r() > 0.32 ? 'cypress' : 'palm')
  }
  // Small inshore rocks merge shallows into the coast. Cold shores get snow caps.
  for (let i = 0; i < 2700; i++) {
    const x = r() * 6 - 3,
      z = r() * 6 - 3
    if (distance(x, z) > 3) continue
    const h = w.height(x, z)
    if (
      h < -0.042 ||
      h > 0.034 ||
      !w.open(x, z, 0.025) ||
      noise(x * 4, 5, z * 4) < 0.074
    )
      continue
    const size = 0.016 + 0.065 * r() ** 2
    const q = w.plot(x, z).rot(0, r() * tau)
    rocky(
      q,
      blend(w.colors.rock, w.colors.shore, r() * 0.58),
      size,
      size * 0.7,
      size * 0.84,
    )
    if (ice)
      rocky(
        q.at(0, size * 0.482, 0),
        '#e6f7fc',
        size * 0.82,
        size * 0.36,
        size * 0.693,
      )
  }
  if (!meadow && id !== 4) return
  // Patch distribution and seed-head shading keep grass readable from orbit.
  for (let i = 0; i < (meadow ? 17200 : 3200); i++) {
    const x = r() * 3.3 - 1.65,
      z = r() * 3.3 - 1.65
    if (distance(x, z) > 1.54) continue
    const h = w.height(x, z)
    if (h < 0.034 || h > 0.22) continue
    if (
      id === 0 &&
      ((Math.abs(x - road(z)) < 0.046 && z > 0.237) ||
        (z > 0.391 && z < 0.574 && x > -0.349 && x < 0.152))
    )
      continue
    if (id === 3 && Math.abs(z - 0.236) < 0.087 && x > 0.046 && x < 0.72)
      continue
    const patch = noise(x * 7, 3, z * 7),
      q = w.plot(x, z, -0.003).rot(0, r() * tau)
    const size = 0.012 + 0.024 * r() ** 2
    const grass = blend(
      id === 4 ? '#d67829' : '#4b941a',
      id === 3 ? '#f5ed9a' : '#eddc34',
      0.36 + 0.28 * patch + 0.14 * r(),
    )
    if (patch > 0.254 && r() > 0.71 && id !== 4) {
      flower(
        q.scale(size * 1.3),
        wildflowers[Math.floor(r() * wildflowers.length)],
        r() > 0.66,
      )
    } else if (patch > 0.34 && r() > 0.925) {
      q.draw(
        lobes[1],
        blend('#389547', '#89b933', r()),
        0,
        0.021,
        0,
        0.041,
        0.034,
        0.04,
        -0.37,
        0.6,
      )
    } else
      for (let k = 0; k < 3; k++) {
        const t = k * 0.009
        q.tri(
          grass,
          [t - 0.004, 0, 0],
          [t + 0.005, 0, 0],
          [t + (k - 1) * 0.012, size * (0.73 + r() * 0.47), 0.006],
          -0.48,
        )
      }
  }
}
