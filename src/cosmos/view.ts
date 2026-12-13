import * as T from 'three'
import { smooth } from '../space/geometry'

// Layout and input use a six-unit-high frame. At rest it coincides with
// the z=0 plane. Only the camera moves when the user zooms.
const distance = 48
export function layoutScale(z: number) {
  return (distance - z) / distance
}

export class View {
  readonly camera = new T.PerspectiveCamera(
    T.MathUtils.radToDeg(2 * Math.atan(3 / distance)),
    1,
    1,
    160,
  )
  readonly reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  readonly demo =
    import.meta.env.DEV &&
    new URLSearchParams(location.search).get('demo') === '1'
  half = new T.Vector2(3, 3)
  pan = new T.Vector2()
  cursor = new T.Vector2()
  direction = new T.Vector2(1, 0)
  warp = 0
  pulse = 0
  hovered = -1
  selected = 0
  passage = 0
  departure = -100
  launch = 0
  breath = -100
  gestures = 0
  summon() {
    this.breath = this.t
    this.gestures++
  }
  dpr = 1
  px = 1
  compact = false
  t = 0
  dt = 0
  cruise = 0
  pull = 0
  private inside = false
  private lastInput = 0
  private jump = -10
  lookingUp = false
  private last = 0
  private target = new T.Vector2()
  private gaze = new T.Vector2()

  constructor() {
    this.camera.position.z = distance
    const wake = () => {
      this.lastInput = this.t
    }
    const point = (e: PointerEvent) => {
      wake()
      this.inside = true
      this.cursor.set(
        e.clientX * this.px - this.half.x,
        3 - e.clientY * this.px,
      )
      this.target.copy(this.cursor).divide(this.half)
    }
    const leave = () => {
      this.inside = false
      this.target.set(0, 0)
    }
    window.addEventListener('pointermove', point)
    window.addEventListener('pointerdown', point)
    window.addEventListener('pointerup', (e) => {
      if (e.pointerType === 'touch') leave()
      wake()
    })
    window.addEventListener('pointercancel', leave)
    window.addEventListener('blur', leave)
    document.documentElement.addEventListener('pointerleave', leave)
    window.addEventListener('wheel', wake, { passive: true })
    window.addEventListener('keydown', wake)
    document.addEventListener('visibilitychange', () => {
      this.last = 0
      leave()
      wake()
    })
  }

  // Inverse projection of one screen unit onto a plane parallel to the lens.
  unitsAt(z: number) {
    return (this.camera.position.z - z) / distance
  }
  dolly(zoom: number, k: number) {
    const current = distance / this.camera.position.z
    const next = T.MathUtils.lerp(current, zoom, k)
    this.camera.position.set(this.pan.x, this.pan.y, distance / next)
    return next
  }
  resize(w: number, h: number, dpr: number) {
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    this.half.x = (3 * w) / h
    this.px = 6 / h
    this.compact = w < 780 || w / h < 0.97 || h < 520
    this.dpr = dpr
    this.cursor.copy(this.target).multiply(this.half)
  }
  select(x: number, y: number) {
    this.lastInput = this.t
    if (this.reduce) return
    this.jump = this.t
    this.direction.set(-x, -y)
    if (this.direction.lengthSq() < 0.001) this.direction.set(1, 0)
    this.direction.normalize()
  }
  step(ms: number, canCruise: boolean) {
    this.dt =
      this.last && !this.reduce
        ? Math.min(0.12, Math.max(0, (ms - this.last) * 0.001))
        : 0
    this.last = ms
    if (this.reduce) {
      this.t = 1
      return
    }
    this.t += this.dt
    const elapsed = this.t - this.jump
    this.launch =
      smooth(0, 0.58, this.t - this.departure) *
      (1 - smooth(0.65, 1.36, this.t - this.departure))
    this.warp = Math.max(
      this.launch,
      smooth(0, 0.16, elapsed) * (1 - smooth(0.16, 1.04, elapsed)),
    )
    this.pulse = smooth(0, 0.43, elapsed) * (1 - smooth(0.43, 1.55, elapsed))
    const idle = canCruise && this.t - this.lastInput > (this.demo ? 14 : 45)
    this.cruise +=
      ((idle ? 1 : 0) - this.cruise) *
      (1 - Math.exp(-this.dt * (idle ? 0.46 : 4.5)))
    this.pull +=
      ((this.inside ? 1 : 0) - this.pull) * (1 - Math.exp(-this.dt * 6))
    this.gaze.lerp(this.target, 1 - Math.exp(-this.dt * 3.7))
    const gain = Math.min(1, this.half.x / 3)
    this.pan.set(
      gain *
        (0.079 * this.gaze.x + 0.196 * this.cruise * Math.sin(0.16 * this.t)),
      gain *
        (0.052 * this.gaze.y +
          0.1 * this.cruise * Math.sin(0.223 * this.t + 0.7)),
    )
  }
}
