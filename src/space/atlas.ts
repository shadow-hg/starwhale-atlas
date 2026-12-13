import { SceneryIndex, grid } from './detail'
import * as T from 'three'
import { Pen, blend, vec, noise, smooth, generator, Y } from './geometry'
import { ocean, painted, atmosphere } from './light'

export const palettes = [
  {
    shore: '#ffdc96',
    low: '#67b953',
    high: '#bfda50',
    rock: '#947665',
    abyss: '#0645a5',
    sea: '#00b9ce',
    foam: '#78ffe1',
    air: '#78efff',
  },
  {
    shore: '#c4e8ef',
    low: '#5bb7bf',
    high: '#e3faff',
    rock: '#466090',
    abyss: '#142c86',
    sea: '#2675ca',
    foam: '#8ffbff',
    air: '#92daff',
  },
  {
    shore: '#547ac9',
    low: '#353678',
    high: '#29355d',
    rock: '#201758',
    abyss: '#100b4d',
    sea: '#4039bf',
    foam: '#29edf4',
    air: '#9f79ff',
  },
  {
    shore: '#ffe5cc',
    low: '#8bc77e',
    high: '#dfee8c',
    rock: '#bd7c87',
    abyss: '#5768ce',
    sea: '#f3a7cf',
    foam: '#ffedcf',
    air: '#ffc19a',
  },
  {
    shore: '#ffe29b',
    low: '#ec9a49',
    high: '#ffca71',
    rock: '#ac5040',
    abyss: '#074675',
    sea: '#039798',
    foam: '#81f7cf',
    air: '#ffd578',
  },
]
// Arc coordinates around the north pole. Every prop is planted on the same
// elevation function as the sea floor. No pole or UV discontinuity in the noise.
export function direction(x: number, z: number) {
  const r = Math.hypot(x, z),
    f = r === 0 ? 1 : Math.sin(r) / r
  return vec(f * x, Math.cos(r), f * z)
}
export const channel = (z: number) =>
  -0.25 + 0.149 * Math.sin(6.7 * z - 1.45) + 0.15 * z
export const road = (z: number) => 0.22 + 0.135 * Math.sin(6.5 * z - 1.7)
export const river = (x: number, z: number) => Math.abs(x - channel(z))
const hill = (
  x: number,
  z: number,
  cx: number,
  cz: number,
  w: number,
  d: number,
) => Math.exp(-(((x - cx) / w) ** 2 + ((z - cz) / d) ** 2))
export function relief(
  id: number,
  x: number,
  z: number,
  n: T.Vector3,
  r: number,
) {
  const a = n.x + id * 8.4,
    b = n.y,
    c = n.z
  const rough = noise(a * 2.4, b * 2.4, c * 2.4),
    detail = noise(a * 7, b * 7, c * 7),
    grain = noise(a * 19, b * 19, c * 19)
  const edge = rough * 0.19 + detail * 0.058 + grain * 0.021
  const island = 0.085 * rough + 0.052 * detail + 0.018 * grain
  const offshore = -0.153 + island * 1.38 + 0.186 * smooth(2.18, 3, r)
  let h = 0
  if (id === 0) {
    // Protected cove cut into a broad, forested cape with a tidal river.
    const bay = hill(x, z, -0.14, 1.19, 0.43, 0.39)
    const coast =
      1.36 - r + edge - 0.58 * bay - 0.32 * hill(x, z, 0.96, 0.29, 0.32, 0.27)
    h =
      0.091 * Math.tanh(coast * 4.9) +
      0.036 * smooth(0.04, 0.48, coast) +
      island * 0.55 * smooth(0.02, 0.29, coast)
    h +=
      0.215 * hill(x, z, -0.5, -0.46, 0.52, 0.31) +
      0.13 * hill(x, z, 0.55, -0.63, 0.49, 0.36)
    h = T.MathUtils.lerp(h, 0.127, 0.91 * hill(x, z, 0.135, 0.185, 0.34, 0.31))
    const width = 0.045 + 0.039 * smooth(0.31, 0.8, z)
    const cut = smooth(
      width - 0.038,
      width + 0.093,
      river(x, z) + grain * 0.007,
    )
    h = T.MathUtils.lerp(
      h,
      Math.min(h, -0.024 + cut * 0.148),
      smooth(-0.43, -0.14, z),
    )
    h +=
      0.105 * hill(x, z, -0.59, 0.197, 0.26, 0.25) +
      0.123 * hill(x, z, 0.12, -0.53, 0.41, 0.31)
    h += 0.112 * hill(x, z, 1.37, 0.63, 0.195, 0.19)
    h = Math.max(
      h,
      0.152 *
        Math.tanh((0.197 - Math.hypot(x - 1.06, z - 0.575) + 0.28 * edge) * 12),
    )
    for (const [ix, iz, span] of [
      [-0.781, 1.436, 0.098],
      [0.89, 1.68, 0.124],
    ]) {
      h = Math.max(
        h,
        -0.11 + 0.169 * hill(x, z, ix, iz, span, span * 1.17) + 0.01 * grain,
      )
    }
    const beach = hill(x, z, -0.49, 0.85, 0.19, 0.18)
    h = T.MathUtils.lerp(
      h,
      0.012 + 0.095 * (0.86 - z) + grain * 0.009,
      beach * 0.84,
    )
  } else if (id === 1) {
    // U-shaped glacier valley backed by a sharp, snow covered ridge.
    const shore =
      1.12 -
      Math.hypot(x * 0.87, z + 0.19) +
      edge -
      0.81 * hill(x, z, 0, 0.82, 0.49, 0.47)
    const ridge =
      hill(x, z, -0.46, -0.46, 0.43, 0.34) +
      0.84 * hill(x, z, 0.33, -0.62, 0.35, 0.45) +
      0.64 * hill(x, z, 0.87, -0.15, 0.31, 0.48)
    h =
      0.103 * Math.tanh(shore * 5) +
      island * 0.64 +
      0.55 * ridge * (1 - Math.abs(detail) * 0.47 + grain * 0.115)
    h += 0.13 * hill(x, z, -0.82, 0.77, 0.32, 0.3)
    // Carve the narrow glacial runnel up to the break between the ridges.
    h = T.MathUtils.lerp(
      h,
      -0.043,
      (1 - smooth(0.071, 0.201, Math.abs(x + 0.023 * Math.cos(15 * z)))) *
        smooth(-0.39, 0.035, z) *
        (1 - smooth(0.39, 0.615, z)),
    )
  } else if (id === 2) {
    const grid = Math.sin(5 * x) * Math.cos(7 * z)
    h =
      0.067 * Math.tanh((0.99 - r + 0.13 * grid + edge) * 7) +
      island * 0.76 -
      0.096 * hill(x, z, 0, 0.76, 0.65, 0.24)
    h += 0.097 * hill(x, z, -0.82, 0.83, 0.18, 0.19)
    h = T.MathUtils.lerp(0.063, h, smooth(0.28, 0.51, r))
    if (r > 0.26 && r < 1.2) {
      const cuts = Math.min(
        Math.abs(x + 0.074 * Math.sin(z * 6)),
        Math.abs(z - 0.47 * Math.abs(x)),
      )
      const chasm = 1 - smooth(0.022, 0.128, cuts)
      h +=
        smooth(0.26, 0.47, r) *
        (1 - smooth(0.89, 1.2, r)) *
        (0.083 - 0.215 * chasm)
    }
  } else if (id === 3) {
    const west = 0.59 - Math.hypot(x + 0.56, (z + 0.116) * 0.77)
    const east = 0.495 - Math.hypot(x - 0.569, (z - 0.055) * 0.916)
    const cut = Math.abs(x + 0.053 * Math.sin(6 * z)) - 0.107
    const coast = Math.min(cut, Math.max(west, east)) + 0.33 * edge
    h =
      0.165 * Math.tanh(coast * 13) +
      0.116 * smooth(0, 0.26, coast) +
      island * 0.29
    h += 0.106 * hill(x, z, -0.51, -0.37, 0.32, 0.31)
  } else {
    const coast = 1.28 - r + edge - 0.7 * hill(x, z, 0.52, 0.98, 0.53, 0.47)
    const mesa = smooth(-0.05, 0.22, rough + 0.32 * detail)
    h =
      0.098 * Math.tanh(coast * 6) +
      0.103 * smooth(0.03, 0.42, coast) * mesa +
      island * 0.53
    const cliff = 0.85 - Math.hypot(x + 0.32, z - 0.26)
    h +=
      0.119 *
      smooth(-0.08, 0.06, cliff) *
      (1 - smooth(-0.2, 0.45, x)) *
      (1 - smooth(0.19, 0.43, cliff))
    h +=
      0.17 * hill(x, z, 0.47, -0.61, 0.48, 0.44) +
      0.16 * hill(x, z, -1, 0.04, 0.34, 0.42)
  }
  h = T.MathUtils.lerp(h, offshore, smooth(1.48, 1.99, r))
  // The atlas coast curls around the western side and returns as a chain
  // of sandbars. Keep the southern cap continuous across longitudes.
  if (id === 4 && r < 2.62) {
    const curl = Math.max(
      0.62 - Math.hypot((x + 1.118) * 1.35, (z - 1.139) * 0.774),
      0.293 - Math.hypot(x + 0.861, (z - 1.847) * 1.144),
      0.157 - Math.hypot(x + 0.234, z - 1.921),
      0.19 - Math.hypot(x - 1.275, z - 1.21),
    )
    const cape = 0.102 * Math.tanh((curl + edge * 0.65) * 5.1) + island * 0.252
    h = Math.max(h, T.MathUtils.lerp(cape, -0.45, smooth(2.19, 2.62, r)))
  }
  if (id === 0 && r > 1.35 && r < 2.3) {
    const isles = Math.max(
      0.117 - Math.hypot(x + 0.79, z - 1.445),
      0.101 - Math.hypot(x - 0.89, z - 1.68),
    )
    h = Math.max(h, 0.106 * Math.tanh((isles + 0.32 * edge) * 9) - 0.027)
  }
  if (id === 1 && r < 2.41) {
    const glacier = 0.54 - Math.hypot((x - 0.973) * 1.12, (z - 0.959) * 0.81)
    h = Math.max(
      h,
      0.163 * Math.tanh((glacier + edge * 0.76) * 4.3) +
        island * 0.39 -
        0.41 * smooth(1.98, 2.41, r),
    )
  }
  return h
}

export class Globe {
  root = new T.Group()
  sky = new T.Group()
  pen = new Pen()
  private orbit = new SceneryIndex()
  random: () => number
  colors: (typeof palettes)[number]
  // The selected planet and the object under the pointer share an animation signal.
  activity = {
    interest: 0,
    trigger: -100,
    active: false,
    near: false,
    hello: -100,
    fish: -100,
    pet: -100,
    onPier: false,
    leftPier: -100,
    channel: 0,
    lastAction: -100,
  }
  anim: ((time: number) => void)[] = []
  markers = new Map<string, T.Vector3>()
  pads: { n: T.Vector3; r: number }[] = []
  constructor(public id: number) {
    this.pen.batch.distant = this.orbit
    this.random = generator(4373 + id * 589)
    this.colors = palettes[id]
  }
  height(x: number, z: number) {
    return relief(this.id, x, z, direction(x, z), Math.hypot(x, z))
  }
  plot(x: number, z: number, extra = 0, absolute = false) {
    const n = direction(x, z),
      r = (absolute ? 0 : this.height(x, z)) + extra + 1
    const m = new T.Matrix4()
      .makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(Y, n))
      .setPosition(n.multiplyScalar(r))
    return this.pen.local(m)
  }
  reserve(x: number, z: number, r: number) {
    this.pads.push({ n: direction(x, z), r })
  }
  open(x: number, z: number, margin: number) {
    const n = direction(x, z)
    return this.pads.every(
      (p) => n.distanceToSquared(p.n) > (p.r + margin) ** 2,
    )
  }
  motion(
    anchor: Pen,
    build: (p: Pen) => void,
    step: (p: T.Group, time: number) => void,
  ) {
    const part = new Pen()
    build(part)
    const pivot = new T.Group(),
      g = new T.Group()
    pivot.applyMatrix4(anchor.frame)
    this.root.add(pivot)
    pivot.add(g)
    const m = new T.Mesh(part.batch.geo(), painted)
    m.castShadow = m.receiveShadow = true
    g.add(m)
    this.anim.push((time) => step(g, time))
    return g
  }
  finish() {
    this.surface()
    const batch = this.pen.batch
    const distant = this.orbit.finish(batch.indices)
    const scenery = new T.Mesh(batch.geo(), painted)
    scenery.name = 'scenery'
    const close = scenery.geometry.index!
    this.anim.push(() =>
      scenery.geometry.setIndex(this.activity.near ? close : distant),
    )
    scenery.castShadow = scenery.receiveShadow = true
    this.root.add(scenery)
    const halo = atmosphere(this.colors.air)
    this.root.add(halo)
    return {
      root: this.root,
      sky: this.sky,
      activity: this.activity,
      markers: this.markers,
      pulse: halo.material.uniforms.pulse,
      tick: (time: number) => {
        for (const fn of this.anim) fn(time)
      },
    }
  }
  surface() {
    const res = this.id === 0 ? 166 : 134,
      mesh = new T.SphereGeometry(1, res * 2, res)
    mesh.deleteAttribute('uv')
    const water = mesh.clone(),
      pos = mesh.attributes.position
    const depth = new Float32Array(pos.count),
      paint = new Float32Array(pos.count * 3),
      n = vec()
    const pal = this.colors
    for (let i = 0; i < pos.count; i++) {
      n.fromBufferAttribute(pos, i)
      const r = Math.acos(Math.min(1, Math.max(-1, n.y))),
        s = r / Math.max(0.00001, Math.sin(r))
      const x = n.x * s,
        z = n.z * s
      const h = relief(this.id, x, z, n, r)
      pos.setXYZ(i, n.x * (1 + h), n.y * (1 + h), n.z * (1 + h))
      depth[i] = -h
      const patch = noise(n.x * 5, n.y * 5, n.z * 5),
        rock = noise(n.x * 13, n.y * 13, n.z * 13)
      const path =
        this.id === 0 && z > 0.224 && z < 1.14
          ? 1 -
            smooth(
              0.018,
              0.047,
              Math.min(
                Math.abs(x - road(z) + rock * 0.009),
                x > -0.58 && x < 0.27
                  ? Math.abs(
                      z - 0.479 + 0.52 * Math.max(0, -x - 0.302) + rock * 0.009,
                    )
                  : 1,
              ),
            )
          : 0
      const land = blend(pal.low, pal.high, 0.53 + patch * 0.49 + rock * 0.23)
      const sand = blend(pal.shore, '#bc7b5a', 0.12 + rock * 0.08)
      const base = blend(
        sand,
        land,
        smooth(0.017, 0.049, h + 0.012 * rock) * (1 - path),
      )
      if (this.id === 1) {
        base.lerp(new T.Color(pal.rock), smooth(0.092, 0.186, h))
        base.lerp(new T.Color('#fafbff'), smooth(0.125, 0.22, h + 0.076 * rock))
      } else if (this.id === 3 || this.id === 4) {
        base.lerp(
          new T.Color(pal.rock),
          smooth(0.018, 0.038, h) * (1 - smooth(0.071, 0.09, h + 0.014 * rock)),
        )
      } else if (this.id === 0)
        base.lerp(new T.Color(pal.rock), smooth(0.184, 0.29, h + rock * 0.021))
      if (h < 0) base.lerp(new T.Color(pal.sea), smooth(0, 0.067, -h))
      // Colour occlusion inside fractured ledges and valleys.
      if (h > -0.018 && h < 0.08)
        base.multiplyScalar(1 - 0.16 * smooth(0.2, 0.74, -rock))
      let occlusion = 1
      for (const pad of this.pads) {
        const d = n.distanceToSquared(pad.n) / (pad.r * pad.r)
        if (d < 2)
          occlusion = Math.min(occlusion, 0.34 + 0.66 * smooth(0.06, 2, d))
      }
      if (this.id === 0) {
        const pathSide = Math.abs(x - road(z))
        const underBridge = Math.hypot((x + 0.09) * 0.46, z - 0.493)
        occlusion *= 1 - 0.38 * Math.exp(-210 * underBridge ** 2)
        // Ambient shade from the deck, independent of solar direction.
        const pierGap = Math.abs(x - 0.14 + 0.37 * Math.max(0, z - 0.925))
        if (z > 0.82 && z < 1.4)
          occlusion *=
            1 -
            0.33 *
              Math.exp(-363 * pierGap * pierGap) *
              smooth(0.83, 0.95, z) *
              (1 - smooth(1.23, 1.4, z))
        occlusion += (1 - occlusion) * path * 0.61
        base.lerp(new T.Color('#edb46a'), path * 0.61)
        if (z > 0.3 && z < 0.86 && pathSide > 0.049)
          base.lerp(new T.Color('#1c927a'), 0.18 * (0.56 + patch * 0.47))
      }
      base
        .multiplyScalar(
          occlusion *
            (0.95 + 0.1 * rock + 0.055 * noise(n.x * 76, n.y * 76, n.z * 76)),
        )
        .toArray(paint, i * 3)
    }
    mesh.computeVertexNormals()
    // Hide the duplication of vertices along longitude zero.
    for (let j = 0; j <= res; j++) {
      const a = j * (res * 2 + 1),
        b = a + res * 2,
        attr = mesh.attributes.normal
      n.fromBufferAttribute(attr, a)
        .add(vec().fromBufferAttribute(attr, b))
        .normalize()
      attr.setXYZ(a, n.x, n.y, n.z)
      attr.setXYZ(b, n.x, n.y, n.z)
    }
    mesh.setAttribute('color', new T.BufferAttribute(paint, 3))
    mesh.setAttribute(
      'fx',
      new T.BufferAttribute(new Float32Array(pos.count), 1),
    )
    const shell = new T.Mesh(mesh, painted)
    shell.castShadow = shell.receiveShadow = true
    water.setAttribute('depthToFloor', new T.BufferAttribute(depth, 1))
    const surf = new T.Mesh(
      water,
      ocean(pal, this.id, () => this.activity.active),
    )
    surf.receiveShadow = true
    // Identical far triangles keep translucent water locked to the coastline.
    const full = mesh.index!
    const distant = new T.Uint16BufferAttribute(grid(res * 2, res, 2), 1)
    this.anim.push(() => {
      const index = this.activity.active ? full : distant
      mesh.setIndex(index)
      water.setIndex(index)
    })
    this.root.add(shell, surf)
  }
}
