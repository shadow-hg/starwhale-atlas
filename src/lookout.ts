import * as T from 'three'
import { panorama } from './panorama'
import type { View } from './cosmos/view'
import { vec, smooth } from './space/geometry'

// Second lens on the same ice shelf. When entering, preserve the pinhole
// projection onto the valley as the camera travels down to the treeline.
export function lookout(view: View, root: T.Group) {
  const eye = view.camera.clone(),
    viewpoint = vec(),
    line = vec(),
    up = vec(),
    aim = vec()
  const pan = panorama(view, { yaw: 0.87, down: 0.46, up: 0.68 })
  let phase = 0,
    enabled = false
  function switchLens(on: boolean) {
    if (!on) pan.stop()
    enabled = on
    document.body.classList.toggle('viewfinder', on)
  }
  function camera() {
    const base = view.camera
    phase = view.reduce
      ? Number(enabled)
      : T.MathUtils.clamp(phase + view.dt * (enabled ? 0.75 : -1.23), 0, 1)
    if (phase === 0) {
      pan.reset()
      return base
    }
    const k = smooth(0, 1, phase)
    if (enabled) {
      root.updateWorldMatrix(true, false)
      viewpoint.set(-0.092, 1.393, 1.956).applyMatrix4(root.matrixWorld)
      line.set(-0.071, 1.033, -0.172).applyMatrix4(root.matrixWorld)
      up.set(0, 1, 0).transformDirection(root.matrixWorld)
    }
    eye.copy(base)
    eye.position.lerp(viewpoint, 1 - Math.expm1((1 - k) * Math.log(32)) / 31)
    eye.near = 0.014
    eye.up.lerp(up, k).normalize()
    aim.copy(line).multiplyScalar(k)
    eye.lookAt(aim)
    const end =
      Math.tan(((base.aspect < 1 ? 74 : 54) * Math.PI) / 360) *
      viewpoint.distanceTo(line)
    const width = T.MathUtils.lerp(
      base.position.z * Math.tan((base.fov * Math.PI) / 360),
      end,
      k,
    )
    eye.fov = (Math.atan(width / eye.position.distanceTo(aim)) * 360) / Math.PI
    pan.apply(eye, up, k)
    eye.updateProjectionMatrix()
    eye.updateMatrixWorld()
    return eye
  }
  return {
    switchLens,
    pan,
    camera,
    get active() {
      return enabled
    },
    get departing() {
      return !enabled && phase > 0.31
    },
    get moving() {
      return phase > 0
    },
  }
}
