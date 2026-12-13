import * as T from 'three'
import type { Globe } from './atlas'
import { backdrop, refractionGLSL } from './refraction'

// The objectives and reactor are on separate planets. They can reuse a
// single small framebuffer crop, including when the selected planet changes.
const glass = backdrop(1.01)
const cap = new T.SphereGeometry(
  1.25,
  40,
  12,
  0,
  Math.PI * 2,
  0,
  Math.asin(0.8),
)
  .translate(0, -0.75, 0)
  .rotateX(Math.PI / 2)

const vs = /*glsl*/ `
  varying vec3 point, toEye, surface;
  void main() {
    point = position;
    surface = normalMatrix * normal;
    vec4 mv = modelViewMatrix * vec4(position,1.);
    toEye = -mv.xyz;
    gl_Position = projectionMatrix * mv;
  }
`

const fs =
  refractionGLSL +
  /*glsl*/ `
  varying vec3 point, toEye, surface;
  uniform bool prism;
  void main() {
    vec3 eye = normalize(toEye);
    vec3 n = normalize(surface);
    float face = clamp(dot(n,eye),0.,1.);
    float sheen = .04+.96*pow(1.-face,4.);
    vec3 reflected = reflect(-eye,n);
    float sky = .5+.5*reflected.y;
    float glint = pow(max(0.,dot(reflected,normalize(vec3(-.42,.62,.66)))),38.);
    vec2 bend = bendRay(eye,n,1./1.51);
    if(prism) {
      // The octahedron's flat normals split the skyline at the facet seams.
      float width = 1.-abs(point.y);
      float path = .73*width*smoothstep(.05,.55,face);
      vec3 skyColor = mix(vec3(.17,.11,.57),vec3(.16,.83,1.),sky);
      vec3 city = uOptics.x>0. ? through(bend*path*pixelScale(toEye.z),.115) : skyColor;
      vec3 crystal = mix(city*vec3(.63,.82,1.),skyColor,.43+.19*width);
      float heart = exp(-4.7*length(point.xy*vec2(1.,1.51)));
      crystal+=vec3(.06,.44,.69)*(.29+heart+.27*point.y);
      crystal+=vec3(.63,.89,1.)*(.62*sheen+.43*glint);
      gl_FragColor=vec4(crystal,1.);
    } else {
      // The iris sits under a spherical cap. Rays meet the housing at its
      // rim and magnify the aperture progressively towards the centre.
      float radius = length(point.xy);
      float path = .20 + 1.36*point.z;
      vec2 shift = bend*path*pixelScale(toEye.z);
      vec3 coating = mix(vec3(.38,.16,.88),vec3(.12,.91,1.),sky);
      float stripe = exp(-13.*abs(reflected.y-.36*reflected.x-.39));
      vec3 light = coating*(.1+.24*stripe+.63*sheen)
                 +vec3(.86,.97,1.)*glint*.95;
      float edge = smoothstep(.88,.99,radius);
      if(uOptics.x>0.) {
        vec3 iris = through(shift*(1.-edge),.072);
        gl_FragColor = vec4(iris*vec3(.86,.94,1.)+light,1.-edge*.74);
      } else {
        gl_FragColor = vec4(coating,.16+.42*sheen);
      }
    }
  }
`

function material(world: Globe, prism: boolean) {
  const m = new T.ShaderMaterial({
    transparent: true,
    depthWrite: prism,
    uniforms: { ...glass.uniforms, prism: { value: prism } },
    vertexShader: vs,
    fragmentShader: fs,
  })
  m.onBeforeRender = glass.capture(() => world.activity.active)
  return m
}

export function objective(
  world: Globe,
  mount: T.Object3D,
  z: number,
  radius: number,
) {
  const lens = new T.Mesh(cap, material(world, false))
  lens.name = 'objective'
  lens.scale.setScalar(radius)
  lens.position.z = z
  lens.renderOrder = 0.4
  mount.add(lens)
}

export function prism(world: Globe, mount: T.Object3D) {
  const crystal = new T.Mesh(new T.OctahedronGeometry(1), material(world, true))
  crystal.name = 'reactor-prism'
  crystal.scale.set(0.243, 0.424, 0.243)
  crystal.renderOrder = 0.4
  mount.add(crystal)
}
