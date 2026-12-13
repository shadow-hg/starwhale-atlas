import * as T from 'three'
import { panorama } from './panorama'
import type { View } from './cosmos/view'
import type { createWorld } from './space'
import { vec, smooth } from './space/geometry'

// The map remains in world coordinates. Only the observer moves along the
// pier, so swimming, the weather and the tides all keep their original phase.
export function shore(view: View, model: ReturnType<typeof createWorld>) {
  const eye = view.camera.clone(),
    from = vec(),
    up = vec(),
    along = vec(),
    right = vec(),
    aim = vec(),
    landing = vec()
  const orbit = new T.Quaternion(),
    final = new T.Quaternion(),
    basis = new T.Matrix4()
  const pan = panorama(view, { yaw: 1.25, down: 0.38, up: 0.8 })
  let progress = 0
  // On departure the model is already moving back to a side orbit. Keep the
  // old deck pose until the camera is out of the landing area.
  function lens() {
    const camera = view.camera
    const goal = Number(view.lookingUp)
    progress = view.reduce
      ? goal
      : T.MathUtils.clamp(progress + view.dt * (goal ? 0.423 : -0.72), 0, 1)
    const p = (view.passage = smooth(0, 1, progress))
    if (!progress) {
      pan.reset()
      return camera
    }
    if (view.lookingUp) {
      const root = model.root
      landing.copy(model.markers.get('landing')!).applyMatrix4(root.matrixWorld)
      root.getWorldPosition(up)
      up.subVectors(landing, up).normalize()
      along
        .copy(model.markers.get('house')!)
        .applyMatrix4(root.matrixWorld)
        .sub(landing)
        .projectOnPlane(up)
        .normalize()
      right.crossVectors(along, up).normalize()
      from
        .copy(landing)
        .addScaledVector(up, 0.036)
        .addScaledVector(along, 0.93)
        .addScaledVector(right, 0.08)
      const portrait = camera.aspect < 0.98
      aim
        .copy(landing)
        .addScaledVector(up, portrait ? 0.796 : 1.124)
        .addScaledVector(along, 0.02)
        .addScaledVector(right, portrait ? -0.12 : -0.39)
    }
    const portrait = camera.aspect < 0.98
    eye.copy(camera)
    eye.near = 0.017
    // Orbit about the landing while descending. Never interpolate lookAt.up
    // through the optical axis when crossing the zenith of this tiny world.
    const descend = smooth(0, 0.92, progress)
    const raise = smooth(0.5, 1, progress)
    orbit.setFromRotationMatrix(basis.lookAt(from, landing, up))
    final.setFromRotationMatrix(basis.lookAt(from, aim, up))
    eye.quaternion.slerp(orbit, smooth(0.2, 0.9, progress))
    const near = from.distanceTo(landing)
    const distance =
      near * Math.pow(camera.position.length() / near, 1 - descend)
    eye.position
      .set(0, 0, distance)
      .applyQuaternion(eye.quaternion)
      .addScaledVector(landing, smooth(0, 0.69, progress))
    eye.position.x += camera.position.x * (1 - descend)
    eye.position.y += camera.position.y * (1 - descend)
    eye.quaternion.slerp(final, raise)
    const fov = portrait ? 116 : 115
    const aperture = T.MathUtils.lerp(
      Math.tan((camera.fov * Math.PI) / 360) * camera.position.z,
      near * Math.tan((fov * Math.PI) / 360),
      descend,
    )
    eye.fov = (Math.atan(aperture / distance) * 360) / Math.PI
    if (!view.lookingUp) pan.stop()
    pan.apply(eye, up, p)
    eye.updateProjectionMatrix()
    eye.updateMatrixWorld()
    return eye
  }
  return { pan, lens }
}
