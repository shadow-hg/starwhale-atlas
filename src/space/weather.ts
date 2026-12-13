import * as T from 'three'
import { env } from './climate'
import { Globe, channel } from './atlas'
import { generator, pi } from './geometry'
import { time } from './light'

// Drifting particles live in planet space. The shader projects their size using
// the active globe's scale so distant planets don't fill the sky with flakes.
export function drift(
  w: Globe,
  origin: T.Vector3,
  kind: 'snow' | 'petals' | 'smoke' | 'embers' | 'rain',
  count: number,
) {
  const random = generator(4552)
  const geometry = new T.BufferGeometry()
  const seeds = Float32Array.from({ length: count * 3 }, random)
  geometry.setAttribute('position', new T.BufferAttribute(seeds, 3))
  const rain = kind === 'rain'
  const smoke = kind === 'smoke',
    pink = kind === 'petals',
    spark = kind === 'embers'
  const mat = new T.ShaderMaterial({
    defines: { MODE: smoke ? 1 : pink ? 2 : spark ? 3 : rain ? 4 : 0 },
    transparent: true,
    depthWrite: false,
    uniforms: { uTime: time, wind: env.wind },
    vertexShader: `
   uniform float uTime,wind;
   varying float alpha;
   void main(){
     float t=uTime;
     float age=fract(position.x+t*.127);
     float radius=.013;
     vec3 p=position;
     #if MODE == 1
       age=fract(position.x+t*.329);
       p=vec3(age*(.14+wind*.21)+.054*sin(age*6.+t)+position.z*.023,age*.344,.032*sin(position.y*6.3+t));
       radius=.048+age*.122;
       alpha=sin(age*3.14)*.223;
     #elif MODE==4
       age=fract(t*1.32+position.x);
       p=vec3((position.y-.5)*2.4+.15*age,1.89-age*1.44,(position.z-.5)*2.48);
       alpha=.62*sin(age*3.14159);
       radius=.048;
     #else
       float a=position.y*6.283+sin(t*.6+position.z*16.)*.068;
       float h=1.73-age*1.2;
       float r=.36+position.z*.78;
       p=vec3(cos(a)*r,h,sin(a)*r);
       p.x+=wind*(.2*age+.145*sin(t*.58+position.x));
       alpha=sin(3.141*age)*.92;
       #if MODE == 2
         radius=.018;
         p.y+=.032*sin(t*1.9+a);
       #elif MODE == 3
         p.y+=.049*sin(t*1.2+a);
         radius=.028;
         alpha*=.72+.28*sin(t*4.+18.*position.x);
       #endif
     #endif
     gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
     gl_PointSize=max(1.,radius*length(modelViewMatrix[0].xyz)*196.*3.*projectionMatrix[1][1]/gl_Position.w);
   }`,
    fragmentShader: `
   varying float alpha;
   void main(){
     vec2 uv=gl_PointCoord-.5;
     vec3 ink=vec3(1.);
     #if MODE == 1
       ink=vec3(1.,.94,.84);
     #elif MODE == 2
       uv.y*=1.5; ink=vec3(1.,.86,.76);
     #elif MODE == 4
       uv.x=(uv.x+uv.y*.153)*6.;
       ink=vec3(.6,.87,1.);
     #elif MODE == 3
       ink=vec3(1.,.85,.44);
     #endif
     gl_FragColor=vec4(ink,alpha*(1.-smoothstep(.04,.49,length(uv))));
   }`,
  })
  const points = new T.Points(geometry, mat)
  points.frustumCulled = false
  points.name = kind
  if (smoke) points.position.copy(origin)
  w.anim.push((t) => {
    const wet = env.shower.value
    const snowfall =
      kind === 'snow' ? 0.32 + 0.68 * (0.5 + 0.5 * Math.cos(0.16 * t)) : 1
    points.visible =
      (!rain || wet > 0.01) && (w.activity.active || !env.compact.value)
    geometry.setDrawRange(
      0,
      Math.floor(
        count *
          (rain ? wet : snowfall) *
          (w.activity.active ? 1 : 0.36) *
          (env.compact.value ? 0.58 : 1),
      ),
    )
  })
  points.renderOrder = 3
  w.root.add(points)
}

export function biplane(w: Globe) {
  const paint = '#e14521',
    metal = '#483533',
    cream = '#fff1c5',
    wing = '#ffbb37'
  const aircraft = w.motion(
    w.pen,
    (q) => {
      q.oval(paint, 0, 0, 0, 0.141, 0.038, 0.039)
      q.oval(cream, 0.037, 0.027, 0, 0.043, 0.027, 0.027)
      q.oval('#215574', 0.031, 0.033, 0, 0.037, 0.024, 0.024)
      q.oval(wing, -0.119, 0.019, 0, 0.036, 0.04, 0.008)
      q.oval(cream, -0.107, 0, 0, 0.033, 0.005, 0.068)
      for (const y of [-0.027, 0.064]) {
        q.box(wing, 0.028, y, 0, 0.074, 0.011, 0.337, 0, true)
        for (const d of [-1, 1]) {
          q.oval(paint, 0.028, y, d * 0.159, 0.035, 0.006, 0.022)
          q.box(cream, 0.028, y, d * 0.118, 0.074, 0.012, 0.014)
        }
      }
      for (const side of [-1, 1])
        for (const x of [0.002, 0.05])
          q.rod(
            metal,
            [x, -0.024, side * 0.118],
            [x, 0.062, side * 0.113],
            0.0028,
          )
      q.rod(metal, [0.104, 0, 0], [0.136, 0, 0], 0.03, 0.026, 12)
      q.oval(cream, 0.148, 0, 0, 0.014)
    },
    (g, t) => {
      const a = t * 0.32 + 0.51
      g.position.set(
        1.52 * Math.sin(a),
        0.665 + 0.211 * Math.sin(a * 2),
        1.54 * Math.cos(a),
      )
      g.rotation.set(-0.28, a, 0.21 * Math.cos(a * 2), 'YXZ')
    },
  )
  aircraft.name = 'biplane'
  const plane = new T.Vector3()
  w.anim.push(() => {
    aircraft.getWorldPosition(plane)
    env.aircraft.value.set(plane.x, plane.y, plane.z, 1)
  })
  const prop = new T.Mesh(
    new T.SphereGeometry(1, 12, 10),
    new T.MeshBasicMaterial({
      color: 0xfff0b1,
      transparent: true,
      opacity: 0.63,
    }),
  )
  prop.scale.set(0.004, 0.009, 0.085)
  prop.position.x = 0.14
  aircraft.add(prop)
  w.anim.push((t) => (prop.rotation.x = pi * 12 * t))
}
// A second, waterborne phase of the cherry blossom shower. Real depth
// testing carries petals underneath the bridge and out into the estuary.
export function riverPetals(w: Globe) {
  const rng = generator(228),
    count = 32
  const petal = new T.SphereGeometry(1, 7, 4)
  const petals = new T.InstancedMesh(
    petal,
    new T.MeshBasicMaterial({ color: 0xffffff }),
    count,
  )
  const seed = Array.from({ length: count }, (_, i) => {
    petals.setColorAt(i, new T.Color(i % 3 ? '#ffb6d3' : '#fff2d9'))
    return [rng(), rng(), rng()]
  })
  const obj = new T.Object3D()
  petals.name = 'river-petals'
  petals.frustumCulled = false
  w.root.add(petals)
  w.anim.push((t) => {
    petals.visible = w.activity.active
    if (!petals.visible) return
    petals.count = env.compact.value ? 16 : count
    for (let i = 0; i < petals.count; i++) {
      const [a, b, c] = seed[i]
      const u = (a + t * (0.064 + 0.016 * b)) % 1
      const z = -0.05 + 1.26 * u,
        fall = Math.max(0, 1 - u * 4.8)
      const x =
        channel(z) +
        0.052 * (b - 0.5) +
        0.009 * Math.sin(t * 2 + c * 12) -
        env.wind.value * 0.193 * fall
      const dist = Math.hypot(x, z),
        k = Math.sin(dist) / dist
      obj.position
        .set(k * x, Math.cos(dist), k * z)
        .multiplyScalar(1.005 + fall * 0.284)
      obj.rotation.set(
        z + 0.09 * Math.sin(c * 14 + t) + fall * t,
        t * c * 1.21,
        x - 0.05,
      )
      const r = (0.008 + c * 0.006) * Math.min(1, u * 14, (1 - u) * 8)
      obj.scale.set(r, r * 0.24, r * 0.56)
      obj.updateMatrix()
      petals.setMatrixAt(i, obj.matrix)
    }
    petals.instanceMatrix.needsUpdate = true
  })
}
