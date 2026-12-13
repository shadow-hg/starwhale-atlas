import { Finish, Pen, pi, tau, tint, vec } from './geometry'
import { env } from './climate'
import { harbor } from './harbor'
import { lighthouseBeam, wake, ribbon } from './effects'
import { biplane, drift, riverPetals } from './weather'
import { Globe } from './atlas'
import { tree, landscape } from './nature'

const oak = '#763e2c',
  honey = '#cc8048',
  cream = '#ffe9bd',
  cherry = '#d94b33',
  slate = '#23536b',
  gold = '#ffb04e',
  iron = '#283854'
export function pane(
  p: Pen,
  x: number,
  y: number,
  z: number,
  scale = 1,
  shutters = true,
  bedroom = false,
) {
  const q = p.at(x, y, z).scale(scale)
  q.box(oak, 0, 0, 0, 0.21, 0.272, 0.04)
  q.surface(Finish.Glass).box(
    '#ffb442',
    0,
    0,
    0.023,
    0.165,
    0.224,
    0.018,
    bedroom ? 3.52 : 0.86,
  )
  q.box('#4e3230', 0, 0.121, 0.019, 0.205, 0.025, 0.031)
  q.box(cream, 0, 0, 0.04, 0.016, 0.236, 0.024)
  q.box(cream, 0, 0.024, 0.042, 0.181, 0.016, 0.022)
  q.box(honey, 0, -0.141, 0.015, 0.266, 0.027, 0.108)
  if (shutters)
    for (const d of [-1, 1]) {
      q.box(slate, 0.149 * d, 0, 0.01, 0.075, 0.242, 0.02)
      for (let i = 0; i < 4; i++)
        q.box('#448680', 0.149 * d, 0.09 - i * 0.06, 0.024, 0.076, 0.022, 0.019)
    }
}
function gable(q: Pen, wall: string, roof: string) {
  q.box(wall, 0, 0.31, 0, 1, 0.652, 0.829)
  for (const s of [-1, 1]) {
    q.tri(
      wall,
      [-0.5, 0.624, s * 0.41],
      [0.5, 0.624, s * 0.41],
      [0, 1.225, s * 0.41],
    )
    const top = q.at(s * 0.29, 0.914, 0).rot(0, 0, -s * 0.859)
    top.box(oak, 0, -0.03, 0, 0.944, 0.081, 1.066)
    // Overlapping courses with staggered joints and slightly varied glaze.
    for (let j = 0; j < 10; j++) {
      const line = top.at((j - 4.5) * 0.091 * s, 0, 0)
      for (let i = 0; i < 8; i++) {
        line.box(
          tint(roof, 0.76 + ((i * 5 + j * 13) % 7) * 0.067),
          0,
          0.042,
          (i - 3.5) * 0.135 + (j % 2) * 0.018,
          0.099,
          0.062,
          0.132,
        )
      }
      line.box(tint(roof, 1.35), 0.045 * s, 0.071, 0, 0.015, 0.014, 1.114)
    }
    top.box('#f7c478', 0, -0.022, 0.548, 0.97, 0.053, 0.037)
    q.box(oak, s * 0.455, 0.293, 0, 0.056, 0.635, 0.862)
    q.box('#7b4832', 0, 0.551, s * 0.415, 0.988, 0.025, 0.025)
    q.box(oak, 0, 0.586, s * 0.417, 1, 0.052, 0.043)
  }
  q.rod(roof, [0, 1.273, -0.581], [0, 1.273, 0.585], 0.049, 0.049, 12)
  for (let i = 0; i < 4; i++)
    q.box(oak, 0, 0.615 + i * 0.081, 0.421, 0.79 - i * 0.151, 0.014, 0.024)
  q.hoop(oak, 0, 0.841, 0.447, 0.108, 0.024)
  q.at(0, 0.841, 0.443)
    .rot(pi / 2)
    .drum(gold, 0, 0, 0, 0.099, 0.099, 0.024, 24, 0.85)
  q.box(cream, 0, 0.841, 0.468, 0.195, 0.015, 0.018)
  q.box(cream, 0, 0.841, 0.468, 0.015, 0.195, 0.018)
  q.box('#715948', 0, -0.057, 0, 1.03, 0.216, 0.883)
}
export function house(p: Pen, roof = slate, wall = cream, wing = false) {
  gable(p, wall, roof)
  p.box(oak, 0, 0.198, 0.431, 0.217, 0.456, 0.041)
  p.box('#397276', 0, 0.195, 0.46, 0.163, 0.411, 0.027)
  p.oval(gold, 0.057, 0.211, 0.481, 0.016)
  for (const d of [-1, 1]) {
    pane(
      p,
      0.288 * d,
      0.302,
      0.413,
      wing && d < 0 ? 0.976 : 0.733,
      false,
      wing && d > 0,
    )
    pane(
      p.at(0.513 * d, 0.296, 0.136).rot(0, (d * pi) / 2),
      0,
      0,
      0,
      0.868,
      false,
    )
    pane(p, 0.194 * d, 0.307, -0.42, 0.75, false)
    p.box(oak, 0.12 * d, 0.237, 0.594, 0.024, 0.474, 0.029)
  }
  for (let i = 0; i < 3; i++)
    p.box(
      '#bc9072',
      0,
      0.036 - i * 0.039,
      0.508 + i * 0.083,
      0.317,
      0.042,
      0.126,
    )
  p.at(0, 0.489, 0.55).rot(0.23).box(roof, 0, 0, 0, 0.362, 0.057, 0.323)
  const chim = p.at(0.319, 0.985, -0.236)
  chim.box('#b55235', 0, 0, 0, 0.175, 0.594, 0.199)
  for (let k = 0; k < 4; k++)
    chim.box('#e19a64', 0, 0.029 + 0.086 * k, 0, 0.178, 0.025, 0.2)
  chim.box(oak, 0, 0.327, 0, 0.216, 0.075, 0.226)
  if (wing) {
    const g = p
      .at(-0.581, 0, -0.052)
      .rot(0, -pi / 2, 0)
      .scale(0.746)
    gable(g, wall, roof)
    pane(g, 0, 0.29, 0.415)
    pane(g.at(0.511, 0.29, 0).rot(0, pi / 2), 0, 0, 0)
  }
}

function mill(w: Globe, p: Pen) {
  p.drum('#e2bc8c', 0, 0.412, 0, 0.157, 0.274, 1.09, 32)
  for (let i = 0; i < 8; i++) {
    const q = p.rot(0, (i * pi) / 4)
    q.box('#60362c', 0, 0.207, 0.237, 0.119, 0.269, 0.061)
    pane(q, 0, 0.663, 0.177, 0.476, false)
    q.rod(oak, [0, 0.86, 0.181], [0, 0.938, 0.313], 0.017)
  }
  p.drum(oak, 0, 0.93, 0, 0.264, 0.274, 0.074, 32)
  p.lathe(cherry, [
    [0.281, 0.967],
    [0.24, 1.04],
    [0.198, 1.21],
    [0.129, 1.29],
    [0.024, 1.388],
    [0, 1.46],
  ])
  p.drum(gold, 0, 1.416, 0, 0.014, 0.018, 0.18)
  p.oval(gold, 0, 1.526, 0, 0.043)
  p.drum(oak, 0, 0.461, 0, 0.342, 0.32, 0.068, 32)
  p.rot(pi / 2).hoop(honey, 0, 0, -0.631, 0.338, 0.015)
  for (let j = 0; j < 18; j++)
    p.rot(0, (tau * j) / 18).box(oak, 0, 0.544, 0.33, 0.019, 0.151, 0.018)
  w.motion(
    p.at(0, 1.048, 0.35),
    (rotor) => {
      for (let i = 0; i < 4; i++) {
        const q = rotor.rot(0, 0, (i * pi) / 2)
        q.box(oak, 0, 0.394, 0, 0.044, 0.792, 0.043)
        q.box(honey, 0.149, 0.482, 0, 0.021, 0.62, 0.015)
        q.box(cream, 0.078, 0.493, -0.019, 0.14, 0.568, 0.018)
        for (let j = 0; j <= 7; j++)
          q.box('#965931', 0.08, 0.212 + j * 0.082, 0.005, 0.167, 0.016, 0.016)
      }
      rotor.oval(oak, 0, 0, 0.048, 0.097, 0.094, 0.076)
      rotor.oval(gold, 0, 0, 0.1, 0.062)
    },
    (g, t) =>
      (g.rotation.z =
        0.573 -
        0.395 * env.tide.value -
        0.55 * (1 - Math.exp(-Math.max(0, t - w.activity.hello) * 1.7))),
  )
}
export function lighthouse(p: Pen) {
  p.drum('#665976', 0, 0.023, 0, 0.242, 0.342, 0.338)
  for (let i = 0; i < 5; i++)
    p.drum(
      i % 2 ? cherry : cream,
      0,
      0.204 + i * 0.154,
      0,
      0.199 - i * 0.015,
      0.214 - i * 0.015,
      0.156,
      24,
    )
  p.drum(iron, 0, 0.901, 0, 0.237, 0.192, 0.098, 24)
  p.drum('#ffdc66', 0, 1.031, 0, 0.14, 0.14, 0.197, 16, 1.56)
  for (let i = 0; i < 8; i++)
    p.rot(0, (i * pi) / 4).box(iron, 0, 1.029, 0.138, 0.019, 0.209, 0.018)
  p.drum(cherry, 0, 1.212, 0, 0.019, 0.226, 0.193, 24)
  p.oval(gold, 0, 1.327, 0, 0.043)
  p.rot(pi / 2).hoop(iron, 0, 0, -1.012, 0.232, 0.012)
  for (let i = 0; i < 12; i++)
    p.rot(0, (i * pi) / 6).box(iron, 0, 0.977, 0.226, 0.013, 0.086, 0.013)
}

export function bridge(p: Pen, l: number, h: number, d: number, arch = 1) {
  function y(u: number) {
    return h * (1 - arch * (u * 2 - 1) ** 2)
  }
  for (let i = 0; i <= 20; i++) {
    const u = i / 20,
      x = (u - 0.5) * l
    p.box(i % 3 ? honey : '#e6a462', x, y(u), 0, l / 21, 0.018, d)
    for (const k of [-1, 1]) {
      const z = d * 0.442 * k
      if (i % 4 === 0) p.box(oak, x, y(u) + 0.014, z, 0.012, 0.105, 0.012)
      if (i < 20)
        p.rod(
          oak,
          [x, y(u) + 0.054, z],
          [x + l / 20, y(u + 0.05) + 0.054, z],
          0.004,
        )
    }
  }
}
export function boat(w: Globe, p: Pen, size: number, col = cream) {
  const hull = w.motion(
    p.scale(size),
    (q) => {
      q.oval(iron, 0, -0.018, 0, 0.52, 0.134, 0.162)
      q.oval(cherry, 0, 0.026, 0, 0.54, 0.101, 0.171)
      q.box(oak, 0, 0.45, 0, 0.023, 0.883, 0.024)
      q.tri(
        col,
        [-0.026, 0.141, 0],
        [-0.026, 0.906, 0],
        [-0.406, 0.141, 0.043],
        -0.49,
      )
      q.tri(
        gold,
        [0.05, 0.14, 0],
        [0.439, 0.149, 0.066],
        [0.05, 0.732, 0],
        0.46,
      )
      q.tri(cherry, [0, 0.9, 0], [0, 1.053, 0], [-0.216, 0.975, 0])
    },
    (g, t) => {
      const course = 0.175 * t + size * 4
      g.position.x = 0.61 * Math.sin(course)
      g.position.z = 0.19 * Math.cos(course)
      g.position.y =
        0.024 * Math.sin(env.tide.value * 2.13) - size * 0.5 * g.position.x ** 2
      g.rotation.set(
        (0.046 + 0.069 * env.wind.value) * Math.sin(t * 1.25),
        0.21 * Math.sin(0.34 * t) +
          0.09 * (env.wind.value - 0.53) +
          Math.atan2(0.19 * Math.sin(course), 0.61 * Math.cos(course)),
        Math.sin(t * 1.75) * 0.065,
        'YXZ',
      )
    },
  )
  wake(w, hull, size)
}
export function home(w: Globe) {
  const p = w
    .plot(0.163, 0.195, 0.003)
    .rot(0, -0.31)
    .scale(0.378)
    .surface(Finish.Timber)
  house(p, '#225669', '#ffe6b0', true)
  w.reserve(0.132, 0.201, 0.256)
  drift(w, p.point(0.319, 1.356, -0.236), 'smoke', 21)
  biplane(w)
  mill(
    w,
    w.plot(-0.569, 0.227).rot(0, 0.32).scale(0.369).surface(Finish.Timber),
  )
  w.reserve(-0.569, 0.227, 0.164)
  const beacon = w.plot(1.052, 0.583, 0.126, true)
  beacon.drum('#956e59', 0, -0.04, 0, 0.086, 0.125, 0.196)
  beacon.drum('#ffe0a6', 0, 0.059, 0, 0.098, 0.095, 0.022)
  const tower = beacon.at(0, 0.063, 0).rot(0, 0, 0.44).scale(0.256)
  lighthouse(tower)
  lighthouseBeam(w, tower)
  w.reserve(1.052, 0.583, 0.165)
  tree(w, 0.585, 0.084, 0.424, 'cherry')
  tree(w, 0.778, 0.182, 0.351, 'cherry')
  tree(w, -0.881, 0.318, 0.338, 'leaf')
  tree(w, -0.916, -0.162, 0.411, 'fir')
  tree(w, 0.605, -0.332, 0.387, 'fir')
  bridge(
    w.plot(-0.09, 0.493, 0, true).rot(0, -0.116),
    0.476,
    0.155,
    0.103,
    0.48,
  )
  w.reserve(-0.1, 0.491, 0.166)
  // A ragged two rail fence beside the orchard.
  for (let i = 0; i < 12; i++) {
    const q = w.plot(0.456 + 0.048 * Math.sin(i * 0.51), 0.37 + i * 0.044)
    q.box('#fff3cf', 0, 0.03, 0, 0.013, 0.083, 0.012)
    for (const y of [0.027, 0.055])
      q.box('#e6b67b', 0, y, 0.023, 0.009, 0.009, 0.057)
  }
  boat(w, w.plot(-0.29, 1.275, 0.005, true).rot(-0.94, 0.16, 0.056), 0.196)
  boat(w, w.plot(0.476, 1.622, 0.002, true).rot(-1.16, -0.33, -0.126), 0.122)
  // Cherry grove and small village on the far side.
  for (const [x, z] of [
    [0.41, -0.81],
    [-0.26, -0.953],
    [-0.81, -0.5],
  ]) {
    house(w.plot(x, z).rot(0, 2.73).scale(0.154), cherry)
    w.reserve(x, z, 0.12)
  }
  const pier = w
    .plot(0.14, 0.925, 0.063, true)
    .rot(0.088, -0.39)
    .surface(Finish.WetPlanks)
  for (let j = 0; j < 18; j++) {
    pier.box(
      j >= 16 ? '#d7a46b' : j % 2 ? '#925536' : '#bc7442',
      0,
      0,
      j * 0.021,
      0.089,
      0.011,
      0.019,
    )
    for (const side of [-1, 1])
      pier
        .surface(Finish.Brass)
        .drum(
          '#bc9461',
          side * 0.034,
          0.0056,
          j * 0.021,
          0.0019,
          0.002,
          0.0011,
          6,
        )
    if (j % 4 === 0)
      for (const side of [-1, 1])
        pier.drum(oak, side * 0.043, -0.063, j * 0.021, 0.007, 0.008, 0.174, 7)
  }
  for (let i = 0; i < 24; i++) {
    const x = -0.82 + w.random() * 1.387,
      z = -0.376 - w.random() * 0.372
    if (w.open(x, z, 0.026)) tree(w, x, z, 0.168 + w.random() * 0.183, 'fir')
  }
  for (let i = 0; i < 10; i++) {
    const x = -0.49 + w.random() * 0.21,
      z = -0.04 + w.random() * 0.28
    if (w.open(x, z, 0.03)) tree(w, x, z, 0.16 + w.random() * 0.091, 'leaf')
  }
  harbor(w, p, pier, tower)
  w.reserve(-0.617, 0.726, 0.113)
  w.reserve(0.258, 0.688, 0.107)
  w.reserve(-0.482, 0.618, 0.133)
  w.reserve(-0.334, 0.731, 0.088)
  w.reserve(0.227, 0.554, 0.062)
  for (const [x, z] of [
    [-0.781, 1.436],
    [0.89, 1.68],
  ])
    tree(w, x, z, 0.115, 'leaf')
  riverPetals(w)
  ribbon(w, 'fog', vec(-0.16, 1.063, 0.553), 1.39, 0.265)
  drift(w, w.plot(0, 0).point(), 'rain', 310)
  drift(w, w.plot(0, 0).point(), 'petals', 55)
  landscape(w)
}
