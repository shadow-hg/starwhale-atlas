import * as T from 'three'
import { time } from '../space/light'
import type { View } from './view'

// A bounded ring of births. The GPU integrates velocity, twinkle and fading.
// Near and distant trails live in separate depth layers.
export function sparks(scene: T.Scene, view: View, near = false) {
  const count = near ? 420 : 620
  const geo = new T.BufferGeometry()
  const data = new T.InterleavedBuffer(
    new Float32Array(count * 12),
    12,
  ).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position', new T.InterleavedBufferAttribute(data, 3, 0))
  geo.setAttribute('speed', new T.InterleavedBufferAttribute(data, 3, 3))
  geo.setAttribute('life', new T.InterleavedBufferAttribute(data, 3, 6))
  geo.setAttribute('tint', new T.InterleavedBufferAttribute(data, 3, 9))
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { uTime: time, dpr: { value: 1 } },
    vertexShader: `
      attribute vec3 speed,life,tint;
      uniform float uTime,dpr;
      varying vec4 ink;
      void main(){
        float t=uTime-life.x;
        float f=t/max(.001,life.y);
        if(life.y<=0.||f>1.||f<0.){gl_PointSize=1.;gl_Position=vec4(3.,3.,3.,1.);return;}
        vec3 p=position+speed*t*(1.-f*.26);
        ink=vec4(tint,(1.-f)*(.76+.24*sin(23.*t+life.z*91.)));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        gl_PointSize=max(1.,life.z*dpr*(1.-.45*f)*3.*projectionMatrix[1][1]/gl_Position.w);
      }`,
    fragmentShader: `
      varying vec4 ink;
      void main(){
        vec2 p=abs(2.*gl_PointCoord-1.);
        float r=length(p);
        float w=exp(-r*r*14.)+.23*exp(-r*r*4.)+.45*exp(-p.x*p.y*90.-r*3.);
        gl_FragColor=vec4(ink.rgb,ink.a*w);
      }`,
  })
  const points = new T.Points(geo, mat)
  points.name = near ? 'near-sparks' : 'far-sparks'
  points.renderOrder = near ? 6 : -4
  points.frustumCulled = false
  scene.add(points)
  let write = 0,
    expiry = -1
  function emit(
    x: number,
    y: number,
    z: number,
    dx: number,
    dy: number,
    dz: number,
    life: number,
    size: number,
    r: number,
    g: number,
    b: number,
  ) {
    const i = write * 12
    data.array[i] = x
    data.array[i + 1] = y
    data.array[i + 2] = z
    data.array[i + 3] = dx
    data.array[i + 4] = dy
    data.array[i + 5] = dz
    data.array[i + 6] = view.t
    data.array[i + 7] = life
    data.array[i + 8] = size
    data.array[i + 9] = r
    data.array[i + 10] = g
    data.array[i + 11] = b
    write = (write + 1) % count
    data.needsUpdate = true
    expiry = Math.max(expiry, view.t + life)
  }
  function tick() {
    points.visible = expiry > view.t
    mat.uniforms.dpr.value = view.dpr
  }
  return { emit, tick }
}
export type Sparks = ReturnType<typeof sparks>
