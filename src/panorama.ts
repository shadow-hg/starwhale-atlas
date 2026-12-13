import * as T from 'three'
import type { View } from './cosmos/view'

const { clamp, degToRad } = T.MathUtils
const coastTime = 0.06

// Drag the scenery with the pointer. Each lens keeps its own framing and
// limits, even when both are transitioning between the same two planets.
export function panorama(
  view: View,
  limits: { yaw: number; down: number; up: number },
) {
  const pending = new T.Vector2()
  const velocity = new T.Vector2()
  const forward = new T.Vector3()
  let yaw = 0,
    pitch = 0,
    last = 0,
    coasting = false

  function stop() {
    velocity.set(0, 0)
    coasting = false
  }
  function begin(ms: number) {
    stop()
    last = ms
  }
  function drag(dx: number, dy: number, ms: number) {
    pending.x += dx
    pending.y += dy
    const dt = Math.max(8, ms - last)
    last = ms
    // Smooth the measured velocity in CSS pixels per second.
    const k = 1 - Math.exp(-dt / 24)
    velocity.x += ((dx * 1000) / dt - velocity.x) * k
    velocity.y += ((dy * 1000) / dt - velocity.y) * k
  }
  function release(ms: number, distance: number) {
    if (view.reduce || ms - last >= 75) return stop()
    // Limit the extra travel to 24px and a fifth of a short gesture.
    velocity.clampLength(0, Math.min(24, distance * 0.2) / coastTime)
    velocity.multiplyScalar(Math.exp(-(ms - last) / 38))
    coasting = true
  }
  function reset() {
    stop()
    pending.set(0, 0)
    yaw = pitch = 0
  }
  function apply(eye: T.PerspectiveCamera, up: T.Vector3, blend: number) {
    if (coasting) {
      const decay = Math.exp(-view.dt / coastTime)
      pending.addScaledVector(velocity, coastTime * (1 - decay))
      velocity.multiplyScalar(decay)
      if (velocity.lengthSq() < 4) stop()
    }

    // Inverse focal length in CSS pixels. Turning around the surface normal
    // shortens horizontal travel by cos(elevation), most visibly on the pier.
    const radians = (view.px / 3) * Math.tan(degToRad(eye.fov) / 2)
    forward.set(0, 0, -1).applyQuaternion(eye.quaternion)
    const base = Math.asin(clamp(forward.dot(up), -1, 1))
    const ceiling = Math.max(0, degToRad(75) - base)
    const next = clamp(
      pitch + pending.y * radians,
      -limits.down,
      Math.min(limits.up, ceiling),
    )
    const latitude = base + (pitch + next) / 2
    yaw = clamp(
      yaw + (pending.x * radians) / Math.max(0.5, Math.cos(latitude)),
      -limits.yaw,
      limits.yaw,
    )
    pitch = next
    pending.set(0, 0)

    // Both eyes are unparented. Yaw around the planet's local vertical in
    // world space, then pitch around the camera's horizontal axis. No roll.
    eye.rotateOnWorldAxis(up, yaw * blend)
    eye.rotateX(pitch * blend)
  }
  return { begin, drag, release, stop, reset, apply }
}
