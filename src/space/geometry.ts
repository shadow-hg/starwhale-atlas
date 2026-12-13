import { SceneryIndex } from './detail'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { SimplexNoise } from 'three/examples/jsm/math/SimplexNoise.js'

export const pi = Math.PI,
  tau = 2 * pi,
  X = new T.Vector3(1, 0, 0),
  Y = new T.Vector3(0, 1, 0),
  Z = new T.Vector3(0, 0, 1)
export type Point = [number, number, number]
export type Paint = string | T.Color
export const vec = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
export const clamp = (x: number) => Math.min(1, Math.max(0, x))
export function smooth(a: number, b: number, t: number) {
  const f = clamp((t - a) / (b - a))
  return f * f * (3 - 2 * f)
}
export function generator(seed: number) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647
}
const field = new SimplexNoise({ random: generator(17603) })
export const noise = (x: number, y: number, z: number) => field.noise3d(x, y, z)
export const tint = (c: Paint, k: number) => new T.Color(c).multiplyScalar(k)
export const blend = (a: Paint, b: Paint, t: number) =>
  new T.Color(a).lerp(new T.Color(b), clamp(t))

const shapes = new Map<string, T.BufferGeometry>()
function memo(key: string, build: () => T.BufferGeometry) {
  let g = shapes.get(key)
  if (!g) {
    g = build()
    shapes.set(key, g)
  }
  return g
}
const cube = new T.BoxGeometry()
const rounded = new RoundedBoxGeometry(1, 1, 1, 1, 0.11)
const unitBall = new T.SphereGeometry(1, 10, 7)
const gem = mergeVertices(
  new T.IcosahedronGeometry(1, 0)
    .deleteAttribute('uv')
    .deleteAttribute('normal'),
)
gem.computeVertexNormals()
const colors = new Map<string, T.Color>()
function color(p: Paint) {
  if (typeof p !== 'string') return p
  if (!colors.has(p)) colors.set(p, new T.Color(p))
  return colors.get(p)!
}
// Indexed, vertex-painted batches. One draw call for all rigid scenery, with
// a separate local frame for each moving assembly.
export enum Finish {
  Matte,
  Timber,
  Brass,
  Glass,
  Ice,
  WetPlanks,
}
export class Batch {
  distant?: SceneryIndex
  positions: number[] = []
  normals: number[] = []
  inks: number[] = []
  indices: number[] = []
  effects: number[] = []
  finishes: number[] = []
  vertex(
    p: T.Vector3,
    n: T.Vector3,
    c: T.Color,
    gain = 1,
    fx = 0,
    finish = Finish.Matte,
  ) {
    this.positions.push(p.x, p.y, p.z)
    this.normals.push(n.x, n.y, n.z)
    this.inks.push(c.r * gain, c.g * gain, c.b * gain)
    this.effects.push(fx)
    this.finishes.push(finish)
  }
  geo() {
    const g = new T.BufferGeometry()
    for (const [key, arr] of Object.entries({
      position: this.positions,
      normal: this.normals,
      color: this.inks,
      fx: this.effects,
    }))
      g.setAttribute(
        key,
        new T.Float32BufferAttribute(arr, key === 'fx' ? 1 : 3),
      )
    g.setAttribute('finish', new T.Uint8BufferAttribute(this.finishes, 1))
    this.finishes = []
    g.setIndex(this.indices)
    this.positions = []
    this.normals = []
    this.inks = []
    this.effects = []
    this.indices = []
    return g
  }
}
const p = vec(),
  normal = vec(),
  basis = new T.Matrix3(),
  transform = new T.Matrix4()
export class Pen {
  constructor(
    public batch = new Batch(),
    public frame = new T.Matrix4(),
    public finish = Finish.Matte,
  ) {}
  surface(finish: Finish) {
    return new Pen(this.batch, this.frame, finish)
  }
  local(m: T.Matrix4) {
    return new Pen(this.batch, this.frame.clone().multiply(m), this.finish)
  }
  at(x: number, y: number, z: number) {
    return this.local(new T.Matrix4().makeTranslation(x, y, z))
  }
  rot(x = 0, y = 0, z = 0) {
    return this.local(
      new T.Matrix4().makeRotationFromEuler(new T.Euler(x, y, z, 'YXZ')),
    )
  }
  scale(x: number, y = x, z = x) {
    return this.local(new T.Matrix4().makeScale(x, y, z))
  }
  point(x = 0, y = 0, z = 0) {
    return vec(x, y, z).applyMatrix4(this.frame)
  }
  draw(
    g: T.BufferGeometry,
    ink: Paint,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    fx = 0,
    gradient = 0,
  ) {
    const b = this.batch,
      offset = b.positions.length / 3,
      c = color(ink)
    transform.makeScale(w, h, d).setPosition(x, y, z).premultiply(this.frame)
    basis.getNormalMatrix(transform)
    const { position, normal: n } = g.attributes
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i)
      const k = 1 + p.y * gradient
      p.applyMatrix4(transform)
      normal.fromBufferAttribute(n, i).applyNormalMatrix(basis)
      b.vertex(p, normal, c, k, fx, this.finish)
    }
    const start = b.indices.length
    const index = g.index?.array
    if (index) {
      for (let i = 0; i < index.length; i++) b.indices.push(offset + index[i])
    } else for (let i = 0; i < position.count; i++) b.indices.push(offset + i)
    b.distant?.record(
      g,
      transform.getMaxScaleOnAxis(),
      offset,
      start,
      b.indices,
    )
  }
  box(
    c: Paint,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    fx = 0,
    soft = false,
  ) {
    this.draw(soft ? rounded : cube, c, x, y, z, w, h, d, fx, 0.16)
  }
  oval(
    c: Paint,
    x: number,
    y: number,
    z: number,
    w: number,
    h = w,
    d = w,
    fx = 0,
  ) {
    this.draw(unitBall, c, x, y, z, w, h, d, fx, 0.24)
  }
  pebble(
    c: Paint,
    x: number,
    y: number,
    z: number,
    w: number,
    h = w,
    d = w,
    fx = 0,
  ) {
    this.draw(gem, c, x, y, z, w, h, d, fx, 0.36)
  }
  drum(
    c: Paint,
    x: number,
    y: number,
    z: number,
    top: number,
    base: number,
    h: number,
    n = 16,
    fx = 0,
  ) {
    const s = Math.max(base, top)
    const a = Math.round((top / s) * 100),
      b = Math.round((base / s) * 100)
    const geo = memo(
      'd' + a + ':' + b + ':' + n,
      () => new T.CylinderGeometry(a / 100, b / 100, 1, n),
    )
    this.draw(geo, c, x, y, z, s, h, s, fx, 0.21)
  }
  hoop(
    c: Paint,
    x: number,
    y: number,
    z: number,
    r: number,
    w: number,
    fx = 0,
  ) {
    const q = Math.max(1, Math.round((1000 * w) / r))
    const geo = memo('h' + q, () => new T.TorusGeometry(1, q / 1000, 6, 64))
    this.draw(geo, c, x, y, z, r, r, r, fx)
  }
  rod(c: Paint, from: Point, to: Point, r: number, tip = r, n = 7, fx = 0) {
    const a = vec(...from),
      b = vec(...to),
      mid = a.clone().lerp(b, 0.5),
      axis = b.sub(a),
      len = axis.length()
    const m = new T.Matrix4()
      .makeRotationFromQuaternion(
        new T.Quaternion().setFromUnitVectors(Y, axis.normalize()),
      )
      .setPosition(mid)
    this.local(m).drum(c, 0, 0, 0, tip, r, len, n, fx)
  }
  tri(c: Paint, a: Point, b: Point, d: Point, fx = 0) {
    const k = this.batch.positions.length / 3
    const va = this.point(...a),
      vb = this.point(...b),
      vd = this.point(...d)
    const n = new T.Triangle(va, vb, vd).getNormal(vec())
    for (const v of [va, vb, vd]) this.batch.vertex(v, n, color(c), 1, fx)
    this.batch.indices.push(k, k + 1, k + 2)
  }
  // Surface of revolution for bell towers, domes and trim.
  lathe(c: Paint, points: [number, number][], fx = 0) {
    const geo = memo(
      'l' + JSON.stringify(points),
      () =>
        new T.LatheGeometry(
          points.map(([r, y]) => new T.Vector2(r, y)),
          32,
        ),
    )
    this.draw(geo, c, 0, 0, 0, 1, 1, 1, fx, 0.25)
  }
}
