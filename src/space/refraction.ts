import * as T from 'three'
import { env } from './climate'

// Angular extent of a sphere on one screen axis. At the pier, the horizon
// can be a narrow sliver even when the camera is inside the planet's AABB.
function tangent(
  x: number,
  depth: number,
  radius: number,
  focal: number,
  side: number,
) {
  const distance = Math.hypot(x, depth)
  if (distance <= radius) return side
  const angle = Math.atan2(x, depth) + side * Math.asin(radius / distance)
  return focal * Math.tan(T.MathUtils.clamp(angle, -Math.PI / 2, Math.PI / 2))
}

// Draw from the current frame, immediately before the transparent surface.
// A layer can be shared by materials that never need their snapshots at once.
export function backdrop(bounds: number | T.Box3) {
  const box = new T.Box3()
  const projected = new T.Matrix4()
  const origin = new T.Vector2()
  const size = new T.Vector2()
  const image = { value: null as T.FramebufferTexture | null }
  const crop = new T.Vector4()
  const optics = new T.Vector2()
  const uniforms = {
    uBackdrop: image,
    uCrop: { value: crop },
    uOptics: { value: optics },
  }

  function capture(
    enabled: () => boolean = () => true,
  ): T.Material['onBeforeRender'] {
    return (renderer, _scene, camera, _geometry, object) => {
      optics.set(0, 0)
      if (!enabled() || renderer.getRenderTarget()) return
      const mv = object.modelViewMatrix
      const scale = mv.getMaxScaleOnAxis()
      const e = mv.elements,
        p = camera.projectionMatrix.elements
      if (typeof bounds === 'number') {
        const r = bounds * scale
        if (e[14] >= r) return
        box.min.x = tangent(e[12], -e[14], r, p[0], -1) - p[8]
        box.max.x = tangent(e[12], -e[14], r, p[0], 1) - p[8]
        box.min.y = tangent(e[13], -e[14], r, p[5], -1) - p[9]
        box.max.y = tangent(e[13], -e[14], r, p[5], 1) - p[9]
      } else {
        box.copy(bounds).applyMatrix4(mv)
        if (box.min.z >= 0) return
        if (box.max.z < 0) {
          projected.multiplyMatrices(camera.projectionMatrix, mv)
          box.copy(bounds).applyMatrix4(projected)
        } else {
          box.min.set(-1, -1, -1)
          box.max.set(1, 1, 1)
        }
      }
      const { x: w, y: h } = renderer.getDrawingBufferSize(size)
      const x = Math.max(0, (1 + box.min.x) * w * 0.5)
      const y = Math.max(0, (1 + box.min.y) * h * 0.5)
      const dx = Math.min(w, (1 + box.max.x) * w * 0.5) - x
      const dy = Math.min(h, (1 + box.max.y) * h * 0.5) - y
      if (dx < 2 || dy < 2) return

      // Quantize and keep some slack to avoid reallocations as the animal
      // rolls. Only copy the visible rectangle, never read pixels to the CPU.
      const width = Math.min(w, Math.ceil((dx + 12) / 128) * 128)
      const height = Math.min(h, Math.ceil((dy + 12) / 128) * 128)
      const last = image.value?.image
      if (
        !last ||
        last.width < width ||
        last.height < height ||
        last.width > w ||
        last.height > h ||
        last.width > width + 128 ||
        last.height > height + 128
      ) {
        image.value?.dispose()
        image.value = new T.FramebufferTexture(width, height)
        image.value.minFilter = image.value.magFilter = T.LinearFilter
      }
      const frame = image.value!
      const cw = frame.image.width,
        ch = frame.image.height
      origin.set(
        T.MathUtils.clamp(Math.floor(x + (dx - cw) / 2), 0, w - cw),
        T.MathUtils.clamp(Math.floor(y + (dy - ch) / 2), 0, h - ch),
      )
      renderer.copyFramebufferToTexture(frame, origin)
      crop.set(origin.x, origin.y, cw, ch)
      optics.set(0.5 * h * p[5] * scale, 1 - env.compact.value)
    }
  }
  return { uniforms, capture }
}

// All three consumers mix the captured pixels in display space. The focal
// scale is divided by each fragment's depth, also for wide-angle views.
export const refractionGLSL = /*glsl*/ `
  uniform sampler2D uBackdrop;
  uniform vec4 uCrop;
  uniform vec2 uOptics; // focal scale, full quality
  float pixelScale(float depth) { return uOptics.x / max(.001, depth); }
  vec2 bendRay(vec3 eye, vec3 n, float eta) {
    vec3 ray = refract(-eye, n, eta);
    return (ray + eye * dot(-ray, eye)).xy;
  }
  vec3 through(vec2 shift, float dispersion) {
    vec2 p = gl_FragCoord.xy-uCrop.xy;
    vec2 space = min(p, uCrop.zw-p);
    // Fade the bend near the canvas boundary instead of stretching edge texels.
    shift *= smoothstep(vec2(.5),abs(shift)*1.2+2.,space);
    vec2 uv = (p+shift)/uCrop.zw;
    vec3 rgb = texture2D(uBackdrop,uv).rgb;
    if (dispersion>0. && uOptics.y>.5) {
      vec2 split = shift * min(dispersion, 1.35/max(1.,length(shift))) / uCrop.zw;
      rgb.r = texture2D(uBackdrop,uv-split).r;
      rgb.b = texture2D(uBackdrop,uv+split).b;
    }
    return rgb;
  }
`
