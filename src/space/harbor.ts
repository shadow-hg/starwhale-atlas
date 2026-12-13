import { objective } from './glass'
import { printOn } from './print'
import * as T from 'three'
import { Finish, Pen, vec, pi, smooth, type Point } from './geometry'
import { type Globe } from './atlas'
import { painted } from './light'
import { env } from './climate'
import { glow, place, fireflies } from './effects'

const wood = '#75422e',
  cream = '#fff1c6',
  red = '#ed5635',
  brass = '#ffb94e',
  blue = '#28546b',
  dark = '#302239'
function part(parent: T.Object3D, offset: Point, build: (q: Pen) => void) {
  const q = new Pen()
  build(q)
  const m = new T.Mesh(q.batch.geo(), painted)
  m.position.set(...offset)
  m.castShadow = m.receiveShadow = true
  parent.add(m)
  return m
}
function badge(w: Globe, p: Pen) {
  const c = document.createElement('canvas')
  c.width = 384
  c.height = 104
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#ffc079'
  ctx.font = 'bold 58px Georgia'
  ctx.textAlign = 'center'
  ctx.fillText('Starwhale', 192, 70)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  const m = new T.Mesh(
    new T.PlaneGeometry(0.214, 0.058),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  )
  p.box(wood, 0, 0.041, 0, 0.023, 0.166, 0.022)
  // Fix the carving on its post at a legible angle, in planet space.
  const board = w.pen
    .at(...p.point(0, 0.142, 0).toArray())
    .rot(-0.52, -0.14, -0.109)
  board.box(wood, 0, 0, 0, 0.251, 0.077, 0.023, 0, true)
  for (const side of [-1, 1]) board.oval(brass, 0.114 * side, 0, 0.012, 0.005)
  m.name = 'harbor-sign'
  place(w.root, board.at(0, 0, 0.014)).add(m)
}
function furniture(w: Globe, p: Pen) {
  for (const d of [-1, 1]) {
    const box = p.at(d * 0.289, 0.147, 0.511)
    box.box('#a94a29', 0, 0, 0, 0.19, 0.072, 0.073)
    for (let i = 0; i < 6; i++) {
      const x = (i - 2.5) * 0.031
      box.pebble('#439553', x, 0.04, 0.014, 0.045, 0.043, 0.038, -0.6)
      box.oval(
        i % 2 ? cream : '#fe7685',
        x,
        0.076,
        0.019,
        0.028,
        0.029,
        0.028,
        -0.61,
      )
    }
    const lamp = p.at(d * 0.147, 0.384, 0.56)
    lamp.drum(wood, 0, 0.071, 0, 0.013, 0.073, 0.059)
    lamp.drum('#ffd06b', 0, 0, 0, 0.052, 0.04, 0.104, 8, 1.65)
    lamp.oval(brass, 0, -0.059, 0, 0.027)
    const lantern = glow(w.root, lamp.point(), '#ffab48', 0.143, 0.52)
    const windowGlow = glow(
      w.root,
      p.point(d * 0.288, 0.302, 0.49),
      '#ffbb52',
      0.208,
    )
    w.anim.push(() => {
      const lit = 0.12 + 0.29 * env.dusk.value + 0.36 * env.night.value
      lantern.material.opacity = lit
      windowGlow.material.opacity = lit * (d > 0 ? 1 - env.midnight.value : 1)
    })
  }
  // The lit workroom keeps the passing whale as a cool moving reflection.
  const glass = place(w.root, p.at(-0.288, 0.302, 0.447))
  const reflected = new T.Mesh(
    new T.PlaneGeometry(0.156, 0.211),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { whale: env.whaleLight },
      vertexShader: `varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 q;uniform vec4 whale;
      void main(){
        vec2 p=q-.5;
        float gleam=exp(-8.*pow(abs(p.x+.22*p.y-.35*whale.x),2.));
        float shadow=1.-smoothstep(.178,.193,length((p-vec2(.1,-.11))*vec2(.83,1.)));
        shadow=max(shadow,1.-smoothstep(.24,.265,length((p-vec2(.06,-.5))*vec2(1.,.72))));
        vec3 film=mix(vec3(.21,.89,1.),vec3(.067,.12,.26),shadow*.86);
        gl_FragColor=vec4(film,gleam*whale.w*.89);
      }`,
    }),
  )
  glass.add(reflected)
  const front = p.point(0, 0.32, 0.62)
  const warmth = glow(w.root, front, '#ff8a39', 0.58)
  w.anim.push((t) => {
    warmth.material.opacity =
      0.12 + 0.43 * env.night.value + 0.05 * Math.sin(t * 2)
    env.porch.value.copy(front).applyMatrix4(w.root.matrixWorld)
  })
  const mail = w.plot(0.227, 0.554).rot(-0.25, -0.28)
  mail.box(wood, 0, 0.06, 0, 0.021, 0.151, 0.023)
  mail.box(red, 0, 0.129, 0, 0.101, 0.077, 0.071, 0, true)
  mail.box(cream, 0, 0.133, 0.036, 0.069, 0.011, 0.003)
  mail.box(brass, 0.052, 0.164, 0, 0.013, 0.056, 0.014)
  mail.box(red, 0.071, 0.191, 0, 0.042, 0.024, 0.012)
  w.markers.set('mail', mail.point(0, 0.146, 0))
  const bike = w.plot(-0.295, 0.335).rot(-0.28, 0.16, -0.14)
  for (const d of [-1, 1]) {
    bike.hoop(dark, d * 0.048, 0.041, 0, 0.041, 0.005)
    bike.hoop(cream, d * 0.048, 0.041, 0, 0.036, 0.002)
    bike.rod(red, [d * 0.048, 0.041, 0], [0, 0.041, 0], 0.004)
    bike.rod(red, [d * 0.048, 0.041, 0], [d * 0.029, 0.095, 0], 0.004)
    bike.rod(red, [d * 0.029, 0.095, 0], [0, 0.041, 0], 0.004)
  }
  bike.box(wood, -0.03, 0.096, 0, 0.036, 0.011, 0.019)
  bike.box(cream, 0.029, 0.098, 0, 0.011, 0.01, 0.055)
  bike.rod(red, [-0.03, 0.085, 0], [0.032, 0.085, 0], 0.004)
  // Mount the sign beyond the orchard fence, clear of the path to the pier.
  const marker = w.plot(0.639, 0.673).rot(-0.11, -0.17, 0.22)
  w.reserve(0.639, 0.673, 0.129)
  badge(w, marker)
  const rope = w.plot(0.525, 0.269).rot(-0.26, -0.41)
  for (const d of [-1, 1])
    rope.drum(wood, 0.136 * d, 0.079, 0, 0.004, 0.006, 0.196, 7)
  rope.rod(cream, [-0.136, 0.166, 0], [0.136, 0.166, 0], 0.002)
  for (let j = 0; j < 3; j++)
    w.motion(
      rope.at(0.082 * (j - 1), 0.166, 0),
      (q) => {
        q.box(
          [cream, '#84c5f7', '#ee9175'][j],
          0,
          -0.041,
          0,
          0.061,
          0.082,
          0.004,
        )
        q.box(cream, 0, -0.069, 0.003, 0.061, 0.008, 0.002)
      },
      (g, t) =>
        (g.rotation.x =
          0.22 * env.wind.value * (1 + Math.sin(t * 2 + j * 0.57))),
    )
  const desk = w.plot(-0.46, 0.605).rot(-0.49, 0.24).surface(Finish.Timber)
  for (const d of [-1, 1])
    for (const a of [-1, 1])
      desk.box(wood, d * 0.089, 0.042, a * 0.036, 0.015, 0.12, 0.012)
  desk.box('#e6a359', 0, 0.088, 0, 0.211, 0.016, 0.111)
  desk.box(blue, -0.044, 0.127, 0, 0.098, 0.079, 0.009)
  desk.box('#74daeb', -0.044, 0.128, 0.006, 0.083, 0.065, 0.003, 0.52)
  desk.box(blue, -0.044, 0.098, 0.027, 0.098, 0.006, 0.058)
  for (let i = 0; i < 3; i++)
    desk.box(
      [red, cream, blue][i],
      0.056,
      0.106 + i * 0.015,
      0,
      0.057,
      0.014,
      0.078,
    )
  const shelf = desk.at(-0.027, 0.093, -0.085)
  for (const d of [-1, 1])
    shelf.box(wood, d * 0.117, 0.069, 0, 0.011, 0.156, 0.06)
  for (let i = 0; i < 3; i++)
    shelf.box(wood, 0, 0.074 * i, 0, 0.245, 0.009, 0.066)
  const bindings = [red, brass, blue, '#4daaa7', cream, '#cf6652']
  for (let row = 0; row < 2; row++)
    for (let j = 0; j < 10; j++) {
      const h = 0.052 + 0.012 * Math.cos(5 * j + 8 * row),
        x = -0.099 + 0.022 * j,
        y = row * 0.074 + 0.004
      shelf.box(bindings[(j + row * 3) % 6], x, y + h * 0.5, 0, 0.018, h, 0.043)
      shelf.box(cream, x, y + 0.012, 0.022, 0.016, 0.005, 0.002)
    }
  w.markers.set('desk', shelf.point(0, 0.14, 0))
  const album = w.plot(0.642, 0.275).rot(-0.3, -0.67, 0.18)
  w.reserve(0.642, 0.275, 0.071)
  for (const d of [-1, 1])
    album.rod(wood, [0.063 * d, -0.02, 0], [0, 0.237, 0], 0.007)
  album.rod(wood, [0, -0.02, -0.067], [0, 0.217, 0], 0.007)
  album.box('#f6c187', 0, 0.137, 0, 0.189, 0.143, 0.019)
  album.box(cream, 0, 0.137, 0.011, 0.177, 0.131, 0.005)
  album.box('#5abde4', 0, 0.145, 0.015, 0.157, 0.093, 0.005)
  album.oval('#ffdb77', 0.036, 0.166, 0.019, 0.014, 0.014, 0.003, 0.32)
  album.tri(
    '#27647d',
    [-0.076, 0.099, 0.021],
    [0.05, 0.099, 0.021],
    [-0.013, 0.17, 0.021],
  )
  album.tri(
    cream,
    [-0.032, 0.149, 0.022],
    [0.005, 0.149, 0.022],
    [-0.013, 0.17, 0.022],
  )
  album.tri(
    '#488966',
    [-0.05, 0.099, 0.023],
    [0.076, 0.099, 0.023],
    [0.04, 0.137, 0.023],
  )
  printOn(w, album.at(0, 0.145, 0.024), 0.16, 0.094)
  printOn(w, desk.at(-0.044, 0.128, 0.009), 0.084, 0.064)
  w.markers.set('album', album.point(0, 0.152, 0))

  const bench = w.plot(-0.616, 0.731).rot(-0.36, 0.7)
  w.markers.set('seat', bench.point(0, 0.079, 0.015))
  const journal = bench.at(-0.063, 0.077, 0.002).rot(0, -0.28)
  journal.box('#972f39', 0, 0, 0, 0.054, 0.012, 0.073)
  journal.box(cream, 0, 0.008, 0, 0.041, 0.004, 0.055)
  journal.box(red, 0, 0.009, 0.031, 0.006, 0.003, 0.041)
  w.markers.set('journal', journal.point(0, 0.017, 0))
  for (const d of [-1, 1])
    bench.box(wood, d * 0.057, 0.029, 0, 0.025, 0.067, 0.057)
  for (let j = 0; j < 3; j++)
    bench.box('#e8a453', 0, 0.064, -0.044 + j * 0.042, 0.178, 0.016, 0.037)
  bench.box(wood, 0, 0.112, -0.062, 0.172, 0.065, 0.015)
  const cat = w.motion(
    w.plot(-0.331, 0.733).rot(-0.59, -0.7),
    (q) => {
      q.oval('#e48a39', 0, 0.033, 0, 0.041, 0.032, 0.065)
      q.oval(cream, 0, 0.044, 0.042, 0.042, 0.039, 0.037)
      for (const d of [-1, 1]) {
        q.drum('#e88441', d * 0.023, 0.082, 0.042, 0, 0.018, 0.04, 6)
        q.oval(dark, d * 0.018, 0.05, 0.076, 0.004)
      }
      q.rod('#ef9846', [0, 0.024, -0.046], [0.022, 0.083, -0.083], 0.012)
    },
    (g, t) => {
      g.scale.z = 1 + 0.4 * Math.sin(0.43 * t) ** 14
      const light = env.whaleLight.value
      const watch = light.w * (1 - smooth(1.25, 2.7, Math.abs(light.x)))
      g.rotation.x = 0.11 * Math.sin(t) - 0.41 * watch
      g.rotation.y = 0.43 * watch * light.x
      g.position.y =
        0.067 *
        Math.max(0, 1 - (t - w.activity.pet) * 0.61) *
        Math.abs(Math.sin(7 * (t - w.activity.pet)))
    },
  )
  cat.name = 'harbor-cat'
  w.markers.set('cat', w.plot(-0.331, 0.733, 0.059).point())
}

// A hinged resident with an independent head, scarf, arms and legs.
function keeper(w: Globe, pier: Pen) {
  const body = new T.Group()
  body.name = 'harbor-keeper'
  w.root.add(body)
  const coat = part(body, [0, 0.41, 0], (q) => {
    q.drum('#1b6e84', 0, 0.029, 0, 0.176, 0.233, 0.425, 14)
    q.oval('#215072', 0, -0.154, 0, 0.216, 0.089, 0.152)
    q.oval(red, 0, 0.224, 0, 0.237, 0.062, 0.207)
    q.box('#ee6443', -0.115, 0.085, 0.183, 0.077, 0.242, 0.036, -0.44)
    for (let i = 0; i < 3; i++)
      q.oval(brass, 0, -0.032 + i * 0.078, 0.203, 0.019)
    q.box('#a75726', 0, 0.113, -0.209, 0.274, 0.253, 0.168, 0, true)
    q.box('#d78442', 0, 0.161, -0.292, 0.236, 0.116, 0.029, 0, true)
    for (const d of [-1, 1]) {
      q.box(wood, d * 0.076, 0.108, -0.303, 0.022, 0.197, 0.018)
      q.box(brass, d * 0.076, 0.084, -0.32, 0.043, 0.026, 0.008)
    }
  })
  const head = part(coat, [0, 0.455, 0], (q) => {
    q.oval(wood, 0, 0.007, -0.028, 0.297, 0.298, 0.277)
    q.oval('#ffce91', 0, -0.036, 0.052, 0.276, 0.259, 0.248)
    for (const d of [-1, 1]) {
      q.oval(dark, d * 0.105, -0.031, 0.278, 0.022, 0.043, 0.015)
      q.oval('#f48364', d * 0.165, -0.087, 0.23, 0.049, 0.021, 0.019)
      q.oval(wood, d * 0.229, 0.089, 0.138, 0.07, 0.108, 0.044)
    }
    q.oval('#db4932', 0, 0.166, -0.011, 0.314, 0.217, 0.307)
    q.drum('#fc813c', 0, 0.115, 0, 0.33, 0.338, 0.082, 22)
    q.oval(cream, 0, 0.385, 0, 0.081)
    q.oval('#ffc64e', 0, 0.178, 0.299, 0.062, 0.062, 0.014, 0.75)
    q.hoop(brass, 0, 0.179, 0.302, 0.071, 0.011)
  })
  const limbs = [-1, 1].map((d) => {
    const arm = part(coat, [d * 0.193, 0.14, 0], (q) => {
      q.oval('#256983', 0, -0.134, 0, 0.07, 0.181, 0.076)
      q.oval('#ffcf9c', 0, -0.296, 0, 0.061, 0.078, 0.068)
    })
    const leg = part(body, [d * 0.106, 0.279, 0], (q) => {
      q.oval('#28374e', 0, -0.118, 0, 0.08, 0.164, 0.084)
      q.oval(wood, 0, -0.256, 0.044, 0.092, 0.082, 0.132)
    })
    return { arm, leg, d }
  })
  const book = part(coat, [0, -0.014, 0.323], (q) => {
    for (const d of [-1, 1]) {
      const page = q.rot(-0.51, d * 0.27)
      page.box(red, d * 0.127, 0, 0, 0.257, 0.263, 0.031)
      page.box(cream, d * 0.127, 0, -0.02, 0.246, 0.25, 0.018)
    }
  })
  const rod = part(coat, [0.198, 0.01, 0.181], (q) => {
    q.rod(wood, [0, 0, 0], [0.3, 0.47, 0.84], 0.021, 0.007)
    q.rod('#f3f4d7', [0.3, 0.47, 0.84], [0.3, -0.5, 0.84], 0.003)
    q.oval(red, 0.3, -0.5, 0.84, 0.039)
  })
  const can = part(coat, [0.229, -0.066, 0.254], (q) => {
    q.drum('#edc144', 0, 0, 0, 0.146, 0.148, 0.241)
    q.rod('#ebae41', [0, 0, 0], [0.073, 0.116, 0.247], 0.064, 0.038)
    q.hoop('#ffd052', 0, 0.147, 0, 0.101, 0.021)
    for (let i = 0; i < 9; i++)
      q.oval(
        '#9eefff',
        0.073,
        0.097 - i * 0.05,
        0.27 + 0.02 * i,
        0.012,
        0.018,
        0.012,
        0.41,
      )
  })
  const scope = part(coat, [0.097, 0.42, 0.252], (q) => {
    q.rot(pi / 2).drum(blue, 0, 0.21, 0, 0.117, 0.05, 0.504)
    q.rot(pi / 2).drum(brass, 0, 0.465, 0, 0.132, 0.132, 0.052)
    q.rot(pi / 2).drum('#55e5ff', 0, 0.501, 0, 0.099, 0.099, 0.021, 14, 1)
  })
  // The path follows the deck, meadow and individual bridge planks.
  const end = pier.point(0, 0.008, 0.303)
  w.markers.set('landing', end)
  const deck = vec(0, 1, 0).transformDirection(pier.frame)
  const seat = w.markers.get('seat')!
  const segments = [
    end,
    pier.point(0, 0.008, 0.135),
    pier.point(0, 0.009, 0),
    w.plot(0.187, 0.81, 0.01).point(),
    w.plot(0.265, 0.697, 0.009).point(),
    w.plot(0.307, 0.594, 0.008).point(),
    w.plot(0.208, 0.491, 0.009).point(),
  ]
  const bridge = w.plot(-0.09, 0.493, 0, true).rot(0, -0.116)
  for (let i = 0; i <= 5; i++) {
    const u = i / 5
    segments.push(
      bridge.point(
        0.476 * (0.5 - u),
        0.155 * (1 - 0.48 * (u * 2 - 1) ** 2) + 0.012,
        0,
      ),
    )
  }
  segments.push(
    w.plot(-0.43, 0.512, 0.01).point(),
    w.plot(-0.56, 0.582, 0.01).point(),
    seat,
  )
  const here = vec(),
    anchor = vec(),
    up = vec(0, 1, 0),
    look = vec(),
    normal = vec()
  w.markers.set('keeper', here)
  const a = w.activity
  w.anim.push((t) => {
    const cycle = t % 96
    const fishing = t - a.fish
    const pierVisit =
      smooth(0, 1.5, fishing) *
      (a.onPier ? 1 : 1 - smooth(0, 4, t - a.leftPier))
    const garden = smooth(14, 22, cycle) * (1 - smooth(85, 96, cycle))
    const bench = smooth(34, 49, cycle) * (1 - smooth(65, 80, cycle))
    const last = segments.length - 1
    const u = (garden * 4 + (last - 4) * bench) * (1 - pierVisit)
    const j = Math.min(last - 1, Math.floor(u))
    anchor.lerpVectors(segments[j], segments[j + 1], u - j)
    const atSeat = u > last - 0.06,
      atDock = u < 0.06,
      atGarden = Math.abs(u - 4) < 0.06
    const onFoot = !atGarden && !atSeat && !atDock
    const whale = env.whaleLight.value
    const near = whale.w > 0.33 && Math.abs(whale.x) < 1.06 && a.active
    const plane = env.aircraft.value
    const planeDistance = look
      .set(plane.x, plane.y, plane.z)
      .distanceTo(body.getWorldPosition(normal))
    const watch = Number(a.active) * (1 - smooth(0.69, 1.99, planeDistance))
    const greet = 1 - smooth(2.6, 3.64, t - a.hello)
    const wave = greet > 0.12 || (near && (a.onPier || fishing > 6))
    const waveAmount = Math.max(
      greet,
      near && (a.onPier || fishing > 6)
        ? 1 - smooth(0.58, 1.12, Math.abs(whale.x))
        : 0,
    )
    const sit =
      Math.max(1 - smooth(0.0, 0.19, u), smooth(last - 0.21, last, u)) *
      (1 - waveAmount)
    const bob = onFoot ? Math.abs(Math.sin(t * 7)) * 0.008 : 0
    const stand = 1 - smooth(1, 2.6, u)
    normal.copy(anchor).normalize().lerp(deck, stand).normalize()
    body.position
      .copy(anchor)
      .addScaledVector(
        normal,
        bob + 0.009 - 0.041 * sit + (atSeat ? 0.042 * waveAmount : 0),
      )
    body.quaternion.setFromUnitVectors(up, normal)
    const back = cycle > 65 || fishing < 3.4
    const heading = onFoot
      ? back
        ? 0.16
        : pi + 0.16
      : atSeat
        ? 0.68
        : atGarden
          ? 0.35
          : -0.24
    body.rotateY(heading * (1 - greet))
    body.rotateX(-0.09 * stand - 0.29 * (1 - stand) - 0.16 * waveAmount)
    body.scale.setScalar(0.17)
    body.updateMatrix()
    here.set(0, 0.96, 0).applyMatrix4(body.matrix)
    const read = atSeat && !wave
    const water = atGarden && !wave
    body.userData.action = wave
      ? 'wave'
      : read
        ? 'read'
        : onFoot
          ? 'walk'
          : water
            ? 'water'
            : env.night.value > 0.55 && fishing > 6 && cycle > 8
              ? 'observe'
              : 'fish'
    book.visible = read
    can.visible = water
    can.rotation.x = 0.46 + 0.17 * Math.sin(t * 3)
    scope.visible =
      !wave &&
      !onFoot &&
      atDock &&
      env.night.value > 0.55 &&
      fishing > 6 &&
      cycle > 8
    rod.visible = !wave && atDock && !scope.visible
    rod.rotation.x =
      0.04 * Math.sin(t * 1.23) -
      0.41 * Math.max(0, 1 - Math.abs(fishing - 2.2)) ** 2
    coat.rotation.z = 0.05 * Math.sin(t * 2.62)
    head.rotation.y = near ? 0.57 * whale.x : 0.31 * Math.sin(t * 0.93)
    head.rotation.x = read
      ? 0.38
      : wave
        ? -0.17
        : scope.visible
          ? -0.33
          : 0.04 * Math.sin(t * 2) - 0.48 * watch
    for (const { d, arm, leg } of limbs) {
      arm.rotation.z =
        d * (wave && d === 1 ? 2.38 + 0.37 * Math.sin(t * 7) : 0.22)
      arm.rotation.x = onFoot
        ? d * 0.59 * Math.sin(t * 7)
        : read || scope.visible
          ? -1.44
          : rod.visible || water
            ? -0.88
            : -0.24
      leg.rotation.x = onFoot ? -d * 0.62 * Math.sin(t * 7) : -0.13 - 1.12 * sit
    }
  })
}
export function harbor(w: Globe, cottage: Pen, pier: Pen, beacon: Pen) {
  furniture(w, cottage)
  w.markers.set('house', cottage.point(0, 0.87, 0.36))
  const lookout = beacon.at(0.21, 0.983, -0.07).rot(0.04, 0.61, -0.38)
  lookout.drum(wood, 0, 0.1, 0, 0.023, 0.035, 0.196)
  const telescope = lookout
    .at(0, 0.19, 0)
    .rot(0, 1.14)
    .rot(Math.PI / 2 - 0.26)
  telescope.drum(blue, 0, 0.03, 0, 0.081, 0.046, 0.39)
  telescope.drum(brass, 0, 0.218, 0, 0.086, 0.086, 0.035)
  telescope.drum('#69e1ff', 0, 0.238, 0, 0.067, 0.066, 0.008, 20, 0.53)
  telescope.drum('#165283', 0, 0.244, 0, 0.049, 0.049, 0.004, 20)
  const tube = place(w.root, telescope.rot(-pi / 2))
  objective(w, tube, 0.247, 0.067)
  w.markers.set('light', beacon.point(0, 1.035, 0))
  w.markers.set('mill', w.plot(-0.57, 0.23, 0.36).point())
  w.markers.set('dock', pier.point(0, 0, 0.378))
  keeper(w, pier)
  const glint = glow(w.root, pier.point(0.047, 0.022, 0.335), '#63eaff', 0.196)
  const wash = new T.Mesh(
    new T.RingGeometry(0.903, 1, 60),
    new T.MeshBasicMaterial({
      color: '#73e6ff',
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  const waterline = pier.point(0.025, -0.08, 0.318).normalize()
  wash.position.copy(waterline).multiplyScalar(1.004)
  wash.quaternion.setFromUnitVectors(vec(0, 0, 1), waterline)
  wash.renderOrder = 2
  w.root.add(wash)
  let passing = false,
    after = -100
  const bobber = w.motion(
    pier.at(-0.09, -0.072, 0.356),
    (q) => {
      q.oval(cream, 0, 0, 0, 0.013, 0.021, 0.013, 0.15)
      q.oval(red, 0, 0.012, 0, 0.012, 0.015, 0.012)
    },
    (g, t) => {
      const whale = env.whaleLight.value
      const approach = whale.w * (1 - smooth(1.16, 2.99, Math.abs(whale.x)))
      const dip = Math.exp(-2 * (t - w.activity.fish - 2.2) ** 2)
      const swell = 0.007 + 0.012 * approach + 0.021 * dip
      g.position.y = -0.012 + swell * Math.sin(t * 3.5)
      g.position.z = 0.014 * Math.sin(t * 1.5)
      glint.material.opacity = approach * 0.79
      if (passing && approach < 0.29) after = t
      passing = approach >= 0.29
      const age = t - after
      wash.visible = age < 3.7
      if (wash.visible) {
        const r = 0.018 + age * 0.076
        wash.scale.setScalar(r)
        wash.position.copy(waterline).multiplyScalar(Math.sqrt(1.012 - r * r))
        wash.material.opacity = 0.54 * (1 - smooth(0, 3.7, age))
      }
    },
  )
  bobber.name = 'harbor-buoy'
  fireflies(w)
}
