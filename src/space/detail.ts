import * as T from 'three'

// Distant and near meshes share positions, normals, colour, and animation.
// Only which triangles we submit changes. Preserve both ends of the UV seam.
const sampled = new Map<string, number[]>()
export function grid(columns: number, rows: number, step: number) {
  const key = [columns, rows, step].join('/')
  const known = sampled.get(key)
  if (known) return known
  const indices: number[] = []
  for (let y = 0; y < rows; y += step) {
    const a = y * (columns + 1),
      b = Math.min(y + step, rows) * (columns + 1)
    for (let x = 0; x < columns; x += step) {
      const right = Math.min(columns, x + step)
      indices.push(a + right, a + x, b + right, a + x, b + x, b + right)
    }
  }
  sampled.set(key, indices)
  return indices
}

export class SceneryIndex {
  private orbit: number[] = []
  private copied = 0
  private copy(full: number[], until: number) {
    for (let j = this.copied; j < until; j++) this.orbit.push(full[j])
    this.copied = until
  }
  record(
    g: T.BufferGeometry,
    size: number,
    base: number,
    start: number,
    full: number[],
  ) {
    let low: number[] | undefined
    if (size < 0.012)
      low = [] // under a pixel on a satellite
    else if (g instanceof T.SphereGeometry) {
      const { widthSegments, heightSegments } = g.parameters
      low = grid(widthSegments, heightSegments, 2)
    } else if (
      g instanceof T.CylinderGeometry &&
      g.parameters.heightSegments >= 4
    ) {
      const { radialSegments, heightSegments } = g.parameters
      low = grid(radialSegments, heightSegments, radialSegments > 40 ? 3 : 2)
    }
    if (!low) return
    this.copy(full, start)
    for (let j = 0; j < low.length; j++) this.orbit.push(base + low[j])
    this.copied = full.length
  }
  finish(full: number[]) {
    this.copy(full, full.length)
    const result = new T.Uint32BufferAttribute(this.orbit, 1)
    this.orbit = []
    return result
  }
}
