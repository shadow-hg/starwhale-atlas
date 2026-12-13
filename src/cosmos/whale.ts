import * as T from 'three'
import { generator, smooth, tau, vec, X, type Point } from '../space/geometry'
import { backdrop, refractionGLSL } from '../space/refraction'
import { grain, time } from '../space/light'
import type { Sparks } from './sparks'
import { env } from '../space/climate'
import { breath } from './breath'
import { layoutScale, type View } from './view'

// Continuous cross sections, from the caudal peduncle to the rostrum.
// The paired flukes and pectorals are swept, tapered airfoils.
function cetacean() {
  const verts: number[] = [],
    ids: number[] = [],
    diameters: number[] = [],
    indices: number[] = []
  function skin(
    rows: number,
    cols: number,
    id: number,
    at: (t: number, a: number) => T.Vector3,
    flip = false,
  ) {
    const n = verts.length / 3
    for (let i = 0; i <= rows; i++) {
      for (let j = 0; j < cols; j++) {
        const v = at(i / rows, (j * tau) / cols)
        verts.push(v.x, v.y, v.z)
        ids.push(id)
        if (i === rows) continue
        const k = n + i * cols + j,
          r = n + i * cols + ((j + 1) % cols)
        if (flip) indices.push(k, k + cols, r, r, k + cols, r + cols)
        else indices.push(k, r, k + cols, r, r + cols, k + cols)
      }
    }
  }
  // x, upper and lower outline
  const shape = new T.CatmullRomCurve3([
    vec(-1.33, 0.03, 0.018),
    vec(-1.25, 0.071, -0.047),
    vec(-1.08, 0.094, -0.069),
    vec(-0.76, 0.141, -0.122),
    vec(-0.45, 0.229, -0.184),
    vec(-0.1, 0.285, -0.256),
    vec(0.23, 0.317, -0.318),
    vec(0.49, 0.32, -0.335),
    vec(0.83, 0.293, -0.306),
    vec(1.12, 0.246, -0.225),
    vec(1.33, 0.193, -0.112),
    vec(1.424, 0.119, -0.006),
    vec(1.441, 0.052, 0.05),
  ])
  skin(106, 48, 0, (t, a) => {
    const { x, y, z } = shape.getPoint(t)
    const h = (y - z) * 0.5
    const radius = h * (0.68 + 0.39 * smooth(-1.16, 0.48, x))
    diameters.push(2 * radius)
    return vec(x, (y + z) * 0.5 + h * Math.cos(a), radius * Math.sin(a))
  })
  function foil(id: number, path: Point[], chord: number[], thickness: number) {
    const curve = new T.CatmullRomCurve3(path.map(([x, y, z]) => vec(x, y, z)))
    const width = new T.CatmullRomCurve3(chord.map((w, i) => vec(i, w)))
    skin(36, 18, id, (t, a) => {
      const p = curve.getPoint(t)
      const tangent = curve.getTangent(t)
      const cross = vec().crossVectors(tangent, X).normalize()
      const r = width.getPoint(t).y
      const half = thickness * Math.sqrt(Math.max(0, r))
      diameters.push(2 * half)
      return p
        .addScaledVector(X, Math.cos(a) * r)
        .addScaledVector(cross, Math.sin(a) * half)
    })
  }
  for (const d of [-1, 1]) {
    foil(
      1,
      [
        [-1.203, 0.015, 0],
        [-1.279, 0.006, 0.18 * d],
        [-1.36, 0.014, 0.39 * d],
        [-1.478, 0.046, 0.594 * d],
        [-1.65, 0.089, 0.749 * d],
      ],
      [0.095, 0.19, 0.152, 0.105, 0.001],
      0.094,
    )
    foil(
      2,
      [
        [0.446, -0.076, 0.233 * d],
        [0.341, -0.147, 0.405 * d],
        [0.135, -0.316, 0.627 * d],
        [-0.128, -0.424, 0.79 * d],
        [-0.363, -0.46, 0.94 * d],
        [-0.54, -0.447, 0.99 * d],
      ],
      [0.09, 0.161, 0.155, 0.117, 0.057, 0.003],
      0.128,
    )
  }
  foil(
    3,
    [
      [-0.52, 0.151, 0],
      [-0.561, 0.242, 0],
      [-0.663, 0.288, 0],
      [-0.728, 0.311, 0],
    ],
    [0.212, 0.102, 0.04, 0.002],
    0.11,
  )
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  g.setAttribute('part', new T.Float32BufferAttribute(ids, 1))
  g.setAttribute('diameter', new T.Float32BufferAttribute(diameters, 1))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

const bend = `
uniform float clock,curvature,greeting;
// Wrap the spine and both fins around the same horizontal arc on a turn.
// Keeping the cross sections normal to the spine preserves the body volume.
vec2 curve(vec2 p) {
  if(curvature<.001)return p;
  float a=p.x*curvature, radius=1./curvature;
  return vec2((radius-p.y)*sin(a), p.y+(radius-p.y)*(1.-cos(a)));
}
vec3 swim(vec3 p,float id){
  float amp=smoothstep(.025,1.47,-p.x);
  float glide=.23+.77*smoothstep(-.91,-.29,cos(.39*clock));
  float phase=1.48*clock+2.48*p.x+.24*sin(.42*clock);
  p.z+=.082*curvature*(p.x+.43)*sin(.84*clock+1.31*p.x);
  if(id>1.5&&id<2.5){
    float lift=smoothstep(.25,1.,abs(p.z));
    p.y+=lift*(.127*sin(clock*1.42+.9)+.25*curvature*sign(p.z)+.31*greeting*sign(p.z));
    amp=0.;
  }
  float bank=smoothstep(.77,1.23,-p.x)*(.54+.14*cos(clock*1.48-2.7));
  p.yz=mat2(cos(bank),sin(bank),-sin(bank),cos(bank))*p.yz;
  // A final fluke stroke carries the last third of the turn.
  float impulse=smoothstep(.22,.8,curvature);
  float stroke=amp*amp*(glide*sin(phase)+impulse*.39*sin(phase-.78));
  p.z+=.078*impulse*amp*amp*cos(phase-.82);
  p.y+=.236*stroke+.095*amp;
  p.x+=.043*amp*(1.-cos(phase*2.));
  p.z+=.126*amp*sin(phase*.62)*glide;
  return p;
}`
const vs =
  bend +
  `
  attribute float part,diameter;
  varying vec3 local,vN,toEye,localEye;
  varying float fin,span;
  void main(){
    local=position;fin=part;
    vec3 pos=swim(position,part);
    vec3 delta=(swim(position+vec3(.01,0.,0.),part)-pos)*100.;
    vec3 n=normal;
    float bank=smoothstep(.77,1.23,-position.x)*(.54+.14*cos(clock*1.48-2.7));
    n.yz=mat2(cos(bank),sin(bank),-sin(bank),cos(bank))*n.yz;
    n.x-=dot(n.yz,delta.yz);
    float sweep=pos.x*curvature;
    n.xz=mat2(cos(sweep),sin(sweep),-sin(sweep),cos(sweep))*n.xz;
    pos.xz=curve(pos.xz);
    vN=normalMatrix*n;
    vec4 mv=modelViewMatrix*vec4(pos,1.);
    toEye=-mv.xyz;
    span=diameter;
    // Bring the viewing ray back into the swimming body's rest frame so
    // layers of suspended starlight move behind one another during a turn.
    localEye=normalize(toEye*mat3(modelViewMatrix));
    localEye.xz=mat2(cos(sweep),-sin(sweep),sin(sweep),cos(sweep))*localEye.xz;
    localEye.yz=mat2(cos(bank),-sin(bank),sin(bank),cos(bank))*localEye.yz;
    gl_Position=projectionMatrix*mv;
  }`
const fs =
  refractionGLSL +
  `
  uniform float clock,alpha,flank,depthFade,midnight;
  float lineTo(vec2 p,vec2 a,vec2 b){
    vec2 ab=b-a;
    float u=clamp(dot(p-a,ab)/dot(ab,ab),0.,1.);
    float d=length(p-a-u*ab);
    return .58*exp(-d*138.)+exp(-length(p-a)*66.);
  }
  uniform sampler2D field;
  varying vec3 local,vN,toEye,localEye;
  varying float fin,span;
  void main(){
    vec3 p=local;
    vec3 n=normalize(vN);
    vec3 viewDir=normalize(toEye);
    float facing=clamp(dot(n,viewDir),0.,1.);
    float rim=pow(1.-facing,1.74);
    float chord=span*facing;
    vec2 q=p.xy+vec2(.16,.34)*p.z;
    vec2 tide=texture2D(field,q*.26+vec2(clock*.012,0.)).rg;
    vec4 mist=texture2D(field,q*.54+tide*.076+vec2(clock*.015,.074));
    vec3 ink=mix(vec3(.062,.149,.574),vec3(.013,.64,.96),mist.r*.42+tide.x*.58);
    float polar=sin(22.*q.y+4.*q.x+3.*tide.x+clock*.63);
    ink+=vec3(.196,.23,.45)*smoothstep(.4,1.,polar)*tide.x;
    float gleam=smoothstep(.21,.8,n.y)*(.62+.38*tide.y);
    ink+=vec3(.08,.23,.26)*gleam;
    float side=0.;
    float eyeLight=0.;
    // Broken strands of starlight stream back along the flank.
    float river=p.y-.075*sin(3.7*p.x+.32*clock)-.053*(tide.y-.5);
    float lines=pow(.5+.5*cos(147.*river+mist.g*2.),8.)*exp(-45.*river*river);
    ink+=vec3(.15,.45,.61)*lines*(.3+mist.r)*smoothstep(.0,.57,.85-p.x);
    if(fin<.5){
      // Ventral pleats follow the curved jawline; the eye is a gold pinprick.
      float j=p.y-(-.15+.119*(p.x-.48)*(p.x-.48)+.116*smoothstep(1.1,1.49,p.x));
      float belly=(1.-smoothstep(-.03,.024,j))*smoothstep(-.27,.72,p.x);
      float pleat=.5+.5*cos(j*172.+p.x*3.);
      ink=mix(ink,vec3(.5,.86,1.)*(.79+.21*pleat),belly);
      float mouth=(1.-smoothstep(.002,.011,abs(j)))*smoothstep(.65,.83,p.x);
      ink=mix(ink,vec3(.04,.19,.53),mouth);
      float eye=length((p.xy-vec2(.734,-.048))*vec2(.86,1.));
      ink=mix(ink,vec3(.02,.095,.24),1.-smoothstep(.026,.039,eye));
      eyeLight=1.-smoothstep(.025,.048,eye);
      ink+=vec3(1.,.81,.4)*exp(-eye*eye*3220.)*2.27;
      ink+=vec3(.76,.93,1.)*exp(-abs(j-.019)*130.)*smoothstep(.66,.85,p.x)*.62;
      side=belly;
    }else{
      ink+=vec3(.09,.31,.38)*abs(p.z);
      ink+=vec3(.104,.215,.42)*sin(49.*p.x+28.*abs(p.z))*.39;
    }
    float stars=texture2D(field,q*.29+vec2(.006*clock,.0)).a;
    ink+=smoothstep(.78,1.,stars)*vec3(.4,.75,1.);
    float breath=.92+.09*sin(clock*.92);
    float crest=exp(-5.*pow(abs(p.x-1.52+mod(.54*clock,5.8)),2.));
    ink*=breath*(1.+.104*midnight);
    float mapTime=mod(clock+10.,26.);
    if(fin<.5&&mapTime>13.&&mapTime<20.){
      float show=smoothstep(13.,15.,mapTime)*(1.-smoothstep(18.,20.,mapTime));
      vec2 v=p.xy+vec2(.016*sin(clock),.009*cos(clock));
      vec2 a=vec2(.53,.09),b=vec2(.30,.163),c=vec2(.19,.064),d=vec2(-.07,.105),e=vec2(-.24,.025),f=vec2(-.53,.051);
      float link=lineTo(v,a,b)+lineTo(v,b,c)+lineTo(v,c,d)+lineTo(v,d,e)+lineTo(v,e,f)+exp(-length(v-f)*66.);
      ink+=vec3(.61,.96,1.)*link*show;
    }
    if(fin>1.5&&fin<2.5) ink+=vec3(.32,.91,1.)*pow(rim,3.)*(.7+.24*cos(8.*p.z+clock));
    ink+=vec3(.12,.39,.46)*crest*(.21+lines);
    ink+=rim*vec3(.69,1.08,1.06)*(1.+.25*side);
    ink+=smoothstep(.85,1.,-p.x)*vec3(.08,.22,.27)*pow(abs(sin(1.48*clock-3.26)),5.);
    ink=mix(ink,vec3(.14,.24,.55),.26*depthFade);
    float behind=fin>1.5 && fin<2.5 ? mix(.22,.99,smoothstep(-.28,.08,p.z*flank)) : .99;
    float pigment=min(.96,.43+rim*.74+.19*side+.119*tide.x+eyeLight);
    if(uOptics.x<=0.){
      gl_FragColor=vec4(ink,alpha*behind*pigment);
      return;
    }

    // Light travels farther through the broad forehead and ribs than
    // through a foil. At grazing angles the transmitted image closes up.
    float head=(1.-step(.5,fin))*smoothstep(.34,1.18,p.x);
    vec2 shift=bendRay(viewDir,n,1./(1.19+.135*head))*chord;
    shift+=.016*chord*(mist.rg-.5);
    shift*=pixelScale(toEye.z)*smoothstep(.025,.32,facing);
    vec3 background=through(shift,.031+.038*rim);
    vec3 transmission=exp(-vec3(.92,.42,.17)*chord);
    vec3 deep=background*transmission+vec3(.016,.135,.38)*(1.-transmission);

    // Sample at successive depths on the viewing ray, behind the painted
    // constellation. The caustics ride the dorsal surface, not the screen.
    vec3 ray=normalize(localEye)*chord;
    float glow=0.;
    for(int i=0;i<3;i++) {
      if(i>0 && uOptics.y<.5)break;
      float layer=float(i);
      vec3 at=p-ray*(.18+.28*layer);
      vec2 uv=at.xy+vec2(-.29,.61)*at.z;
      vec4 dust=texture2D(field,uv*(.41+.26*layer)+vec2(clock*.008,.26*layer));
      glow+=dust.r*dust.g*.39+smoothstep(.79,.99,dust.a)*.62;
    }
    float pool=texture2D(field,q*.82+vec2(clock*.017,-clock*.006)+tide*.06).b;
    float filaments=pow(min(1.,mist.b*.68+pool*.73),2.);
    float shimmer=smoothstep(-.37,.65,n.y)*(.31+.69*tide.y);
    vec3 reflected=reflect(-viewDir,n);
    float fresnel=.025+.975*pow(1.-facing,5.);
    float gleamLine=exp(-15.*abs(reflected.y-.24*reflected.x-.43));
    float clear=(1.-eyeLight)*(1.-.78*side);
    vec3 light=vec3(.08,.48,.94)*chord*glow*(uOptics.y>.5?.42:1.09)
        +vec3(.34,.94,1.)*filaments*shimmer*(.075+.35*chord)
        +mix(vec3(.14,.24,.7),vec3(.67,.94,1.),.5+.5*reflected.y)
          *(fresnel*.32+gleamLine*(.035+.28*rim));
    // Fold the original tint into the sampled background only once. A
    // second straight-through blend would leave a ghost of the shoreline.
    float coverage=mix(smoothstep(0.,.82,alpha*behind),alpha*behind,step(.5,fin)*.74);
    float dye=min(1.,pigment*alpha*behind/max(.001,coverage))*(1.-.16*clear*facing);
    gl_FragColor=vec4(mix(deep,ink,dye)+light*clear,coverage);
  }`

// Each leg meets the next at the same point, facing into or out of the sky.
// A distant arc is always followed by a close pass, with a chance of staying
// near for a second sweep. Random choices stay fixed throughout a leg.
function crossing(front: boolean, demo: boolean, first = false) {
  const random = Math.random()
  const route = first
    ? 'harbor'
    : !front
      ? random > 0.42
        ? 'dive'
        : 'cloud'
      : random < 0.23
        ? 'flyby'
        : random < 0.52
          ? 'climb'
          : random < 0.74
            ? 'drift'
            : 'orbit'
  return {
    route,
    front,
    duration:
      (demo ? 0.64 : 1) *
      (first
        ? 30
        : route === 'flyby'
          ? 36
          : front
            ? 28 + 10 * random
            : 23 + 5 * random),
    depth:
      route === 'flyby'
        ? 12.9
        : front
          ? 5.25 + Math.random() * 0.95
          : -8.4 - Math.random() * (route === 'dive' ? 6.7 : 2.7),
    height: first
      ? -0.68
      : front
        ? (Math.random() < 0.56 ? -0.88 : 0.66) + 0.42 * Math.random()
        : Math.random() < 0.5
          ? -1.58 + 0.24 * Math.random()
          : 1.94 + 0.16 * Math.random(),
  }
}

export function whale(scene: T.Scene, view: View, near: Sparks, far: Sparks) {
  const group = new T.Group()
  group.name = 'star-whale'
  const uniforms = {
    clock: time,
    field: grain,
    alpha: { value: 0 },
    pixel: { value: 1 },
    flank: { value: 1 },
    curvature: { value: 0 },
    greeting: { value: 0 },
    midnight: env.midnight,
    depthFade: { value: 0 },
  }
  const geometry = cetacean()
  // Include the displaced flukes and the bow of the spine during a turn.
  const envelope = new T.Box3(vec(-1.7, -0.67, -1.16), vec(1.62, 0.99, 1.26))
  const glass = backdrop(envelope)
  const skin = new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { ...uniforms, ...glass.uniforms },
      vertexShader: vs,
      fragmentShader: fs,
    }),
  )
  skin.material.onBeforeRender = glass.capture()
  const aura = new T.Mesh(
    new T.PlaneGeometry(4.3, 1.94),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 q;uniform float alpha;
    void main(){
      vec2 d=(q-vec2(.16,0.))*vec2(.93,2.19);
      gl_FragColor=vec4(.04,.32,.79,.43*alpha*exp(-dot(d,d)));
    }`,
    }),
  )
  // Sample the actual hull, so these stars remain attached as the tail bends.
  const rand = generator(882)
  const seeds = [],
    data = [],
    parts = []
  const attr = geometry.attributes
  for (let i = 0; i < 620; i++) {
    const k = Math.floor(rand() * attr.position.count)
    const p = vec().fromBufferAttribute(attr.position, k)
    p.multiplyScalar(0.954 + rand() * 0.069)
    data.push(p.x, p.y, p.z)
    parts.push(attr.part.getX(k))
    seeds.push(rand(), rand() * (1 - smooth(1.21, 1.48, p.x)))
  }
  const cluster = new T.BufferGeometry()
  cluster.setAttribute('position', new T.Float32BufferAttribute(data, 3))
  cluster.setAttribute('part', new T.Float32BufferAttribute(parts, 1))
  cluster.setAttribute('seed', new T.Float32BufferAttribute(seeds, 2))
  const stars = new T.Points(
    cluster,
    new T.ShaderMaterial({
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      uniforms,
      vertexShader:
        bend +
        `
    attribute float part; attribute vec2 seed;
    varying float energy;
    uniform float pixel;
    void main(){
      vec3 p=swim(position,part);
      p.xz=curve(p.xz);
      float a=.58+.42*sin(seed.x*80.+clock*1.47+p.x*4.);
      energy=a;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      gl_PointSize=max(1.,pixel*(1.8+pow(seed.y,5.)*9.)*(.7+a*.47));
    }`,
      fragmentShader: `
    uniform float alpha; varying float energy;
    void main(){
      vec2 p=abs(gl_PointCoord*2.-1.);
      float r=length(p);
      float ray=exp(-p.x*p.y*83.-r*3.)+exp(-r*r*9.);
      gl_FragColor=vec4(.75,.94,1.,alpha*energy*ray);
    }`,
    }),
  )
  group.add(skin, stars, aura)
  scene.add(group)
  const spray = breath(scene, view)
  let due = view.demo ? 4.45 : 13.3
  const tail = vec()
  let leg = crossing(true, view.demo, true)
  // Start mid-swim with the full silhouette already framed, even at t=0.
  let start = -0.217 * leg.duration,
    direction = -1,
    closePasses = 1,
    carry = 0
  return () => {
    const { t, compact, pan, half } = view
    while (t - start >= leg.duration) {
      start += leg.duration
      direction *= -1
      const nextNear = !leg.front || (closePasses < 2 && Math.random() < 0.36)
      closePasses = nextNear ? closePasses + 1 : 0
      leg = crossing(nextNear, view.demo)
    }
    const progress = (t - start) / leg.duration
    const theta =
      Math.PI * progress +
      (leg.route === 'drift' ? 0.44 * Math.sin(2 * Math.PI * progress) : 0)
    const across = Math.sin(theta),
      side = Math.cos(theta)
    const arc = across * across
    const portrait = half.x < 2.91
    const radius = half.x * (portrait ? 0.59 : 0.796)
    const x = -direction * side * radius
    const edge = portrait ? 1.14 : 0.173
    const altitude = portrait
      ? leg.front
        ? leg.height * 0.64
        : 2.08
      : leg.height
    const rise =
      leg.route === 'climb'
        ? -2.55 * arc * side
        : leg.route === 'flyby'
          ? 0.17 * arc
          : 0
    const y = edge + (altitude - edge) * arc * arc + rise
    if (t >= due && leg.front && across > 0.57) {
      view.summon()
      due = t + (view.demo ? 14 : 50 + Math.random() * 34)
    }
    const lift =
      0.14 *
      smooth(0, 1, t - view.breath) *
      (1 - smooth(1, 3.2, t - view.breath))
    // The entire hull, not just its origin, stays in front of the near plane
    // even at full dolly + departure. Spread the approach over the entire leg.
    const flyby = leg.route === 'flyby'
    const path = flyby ? arc : smooth(0, 0.86, across)
    const z =
      -1.65 +
      (leg.depth + 1.65) * path -
      direction * 2.4 * across * (1 - across)
    const proximity = smooth(-7.4, 4.9, z)
    const size = portrait
      ? Math.min(0.76, half.x * 0.35)
      : Math.min(1.39, half.x * 0.189)
    // Author the route in the overview frame. The animal keeps one physical
    // length throughout both legs, including its turn through the depth axis.
    const frame = layoutScale(z)
    const scale = size * 0.95
    const fade = smooth(2, 13, -z)
    const alpha = 0.88 + 0.1 * proximity - 0.14 * arc * proximity - 0.15 * fade
    const parallax = 0.72 - 0.97 * proximity
    group.position.set(
      x * frame + pan.x * parallax,
      (y + lift + 0.064 * Math.sin(t * 0.667)) * frame + pan.y * parallax,
      z,
    )
    // Turn in 3D at the edge instead of flipping the mesh when it reverses.
    // Steer into the approaching arc before the ribs and flukes bank.
    const lead = flyby ? 1.25 * across ** 2 * side : 0
    const yaw = Math.atan2(
      direction * side * 1.16 * (1 - across) ** 1.33 - lead,
      direction * across,
    )
    const flank = Math.cos(yaw)
    const turn = 1 - flank * flank
    const curvature = 0.93 * turn + 0.12 * Math.abs(lead)
    const pitch = Math.atan2(4 * (altitude - edge) * arc * side, radius)
    group.rotation.set(
      flank * (0.168 + 0.142 * Math.sin(t * 0.76)),
      yaw,
      flank * (pitch * 0.65 + 0.087 * Math.cos(t * 0.667) + lift * 0.94) +
        (leg.route === 'climb' ? 0.43 * direction * arc : 0),
      'ZYX',
    )
    group.rotateZ(turn * 0.36 + 0.18 * lead)
    const salute = leg.front && view.selected === 0 && Math.abs(x) < 1.19
    uniforms.greeting.value = salute
      ? (1 - smooth(0.21, 1.19, Math.abs(x))) *
        (0.56 + 0.44 * Math.cos(2.1 * t))
      : 0
    envelope.min.x = -1.7 - Math.min(0.76, 1.7 * curvature)
    envelope.min.y = -0.68 - 0.25 * curvature - 0.31 * uniforms.greeting.value
    uniforms.depthFade.value = fade
    env.whaleLight.value.set(
      group.position.x,
      group.position.y,
      z,
      proximity * alpha,
    )
    group.scale.setScalar(scale)
    group.userData.route = leg.route
    spray(group)
    // Transparent water writes depth. Draw the near whale after the ocean,
    // while letting the distant whale disappear behind the shore.
    const order = z > 0 ? 1 : -8
    aura.renderOrder = order - 0.25
    skin.renderOrder = order
    stars.renderOrder = order + 0.25
    uniforms.flank.value = flank
    uniforms.curvature.value = curvature
    uniforms.alpha.value = alpha
    uniforms.pixel.value = (view.dpr * scale) / Math.max(0.11, view.unitsAt(z))
    cluster.setDrawRange(0, compact ? 291 : 620)
    carry += view.dt * alpha * (compact ? 25 : 67)
    while (carry >= 1) {
      carry--
      const u = Math.random() - 0.5
      tail.set(
        -1.34 + Math.random() * 0.48,
        0.086 + 0.21 * Math.sin(t * 1.48 - 3.24) - 0.57 * u,
        u * 0.86,
      )
      if (curvature >= 0.001) {
        const angle = tail.x * curvature
        const r = 1 / curvature - tail.z
        tail.x = r * Math.sin(angle)
        tail.z += r * (1 - Math.cos(angle))
      }
      tail
        .multiply(group.scale)
        .applyQuaternion(group.quaternion)
        .add(group.position)
      const trail = tail.z > 0 ? near : far
      trail.emit(
        tail.x,
        tail.y,
        tail.z,
        -flank * rand() * 0.128 + 0.09 * Math.cos(u * 6.28 + t),
        u * 0.16 + 0.084 * Math.sin(u * 6.28 + t),
        rand() * 0.19,
        1.3 + 2.07 * rand(),
        2 + rand() ** 2 * 8,
        0.3,
        0.63 + rand() * 0.37,
        1,
      )
    }
  }
}
