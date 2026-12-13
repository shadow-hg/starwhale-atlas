import * as T from 'three'
import type { Pen } from './geometry'
import type { Globe } from './atlas'

// One local exposure shared by the darkroom and the harbor. It never
// touches storage, the user's camera, clipboard, or a network endpoint.
export const photograph = document.createElement('canvas')
const texture = new T.CanvasTexture(photograph)
texture.colorSpace = T.SRGBColorSpace
texture.anisotropy = 4
let developed = false
export function expose(source: HTMLCanvasElement) {
  const s = Math.min(1, 1250 / Math.max(source.width, source.height))
  photograph.width = Math.round(source.width * s)
  photograph.height = Math.round(source.height * s)
  photograph
    .getContext('2d')!
    .drawImage(source, 0, 0, photograph.width, photograph.height)
  texture.needsUpdate = true
  developed = true
}
export function printOn(w: Globe, pen: Pen, width: number, height: number) {
  const frame = new T.Group()
  frame.applyMatrix4(pen.frame)
  w.root.add(frame)
  const print = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({ map: texture }),
  )
  print.name = 'voyage-print'
  frame.add(print)
  print.visible = false
  w.anim.push(() => {
    print.visible = developed
    if (print.visible) {
      const scale = Math.min(
        width / photograph.width,
        height / photograph.height,
      )
      print.scale.set(photograph.width * scale, photograph.height * scale, 1)
    }
  })
}
