import { env, airGLSL } from './climate'
import { backdrop, refractionGLSL } from './refraction'
import * as T from 'three'
import { generator, smooth } from './geometry'

export const time = { value: 0 }
// Packed seamless texture: two independent noise fields, a Voronoi caustic
// network, and fine grain. Noise is evaluated once, not per fragment.
function field() {
  const size = 256,
    rng = generator(7802),
    pixels = new Uint8Array(size * size * 4)
  const tile = (n: number) => Array.from({ length: n * n }, () => rng())
  const a = tile(16),
    b = tile(32),
    xv = tile(8),
    yv = tile(8)
  const lookup = (a: number[], n: number, x: number, y: number) =>
    a[((y + n) % n) * n + ((x + n) % n)]
  function sample(arr: number[], n: number, x: number, y: number) {
    const u = x * n,
      v = y * n,
      i = Math.floor(u),
      j = Math.floor(v),
      tx = smooth(0, 1, u - i),
      ty = smooth(0, 1, v - j)
    const row = (k: number) =>
      lookup(arr, n, i, k) * (1 - tx) + lookup(arr, n, i + 1, k) * tx
    return row(j) * (1 - ty) + row(j + 1) * ty
  }
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const k = (j * size + i) * 4,
        x = i / size,
        y = j / size
      let d1 = 3,
        d2 = 3
      for (let u = Math.floor(x * 8) - 1; u <= Math.floor(x * 8) + 1; u++)
        for (let v = Math.floor(y * 8) - 1; v <= Math.floor(y * 8) + 1; v++) {
          const d = Math.hypot(
            u + 0.12 + 0.76 * lookup(xv, 8, u, v) - x * 8,
            v + 0.12 + 0.76 * lookup(yv, 8, u, v) - y * 8,
          )
          if (d < d1) {
            d2 = d1
            d1 = d
          } else if (d < d2) d2 = d
        }
      pixels[k] = sample(a, 16, x, y) * 255
      pixels[k + 1] = sample(b, 32, x, y) * 255
      pixels[k + 2] = 255 * Math.exp((d1 - d2) * 10)
      pixels[k + 3] = rng() * 255
    }
  const tex = new T.DataTexture(pixels, size, size)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.generateMipmaps = true
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.magFilter = T.LinearFilter
  tex.needsUpdate = true
  return tex
}
export const grain = { value: field() }
const common =
  airGLSL +
  /*glsl*/ `
uniform sampler2D uField;
uniform float uTime;
varying vec3 vLocal;
vec4 field(vec3 p) {
  vec3 w=abs(normalize(vLocal));
  w*=w; w*=w;
  w/=max(0.00001,dot(w,vec3(1.)));
  return texture2D(uField,p.zy)*w.x+texture2D(uField,p.xz)*w.y+texture2D(uField,p.xy)*w.z;
}
`

export const painted = new T.MeshLambertMaterial({
  vertexColors: true,
  side: T.DoubleSide,
})
painted.onBeforeCompile = (s) => {
  Object.assign(s.uniforms, env, { uTime: time, uField: grain })
  s.vertexShader =
    'attribute float fx,finish; varying float vFx,vFinish; varying vec3 vWorld,vLocal; uniform float uTime,wind; uniform vec4 aircraft;\n' +
    s.vertexShader.replace(
      '#include <begin_vertex>',
      `
    #include <begin_vertex>
    vFx=fx;vFinish=finish;vLocal=position;
    vWorld=(modelMatrix*vec4(transformed,1.)).xyz;
    if(fx<0.0){
      float gust=sin(1.7*uTime-5.*vWorld.x-2.*vWorld.z)*wind;
      vec2 offset=vWorld.xz-aircraft.xz;
      float wash=aircraft.w*exp(-9.*dot(offset,offset)-3.*abs(vWorld.y-aircraft.y));
      transformed.x+=(-fx)*(.013*gust+.012*wind+.026*wash*sin(14.*uTime+position.z*18.));
      transformed.z+=(-fx)*.005*sin(uTime*1.2+position.y*17.);
    }
  `,
    )
  s.fragmentShader =
    common +
    'varying float vFx,vFinish;\n' +
    s.fragmentShader
      .replace(
        '#include <color_fragment>',
        `
   #include <color_fragment>
   vec4 pat=field(vLocal*3.8);
   vec4 mottling=field(vLocal*1.07);
   diffuseColor.rgb*=.74+pat.r*.16+pat.g*.15+.13*mottling.r+.06*mottling.a;
  `,
      )
      .replace(
        '#include <opaque_fragment>',
        `
   float wrap=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
   float sunlight=max(0.,dot(normal, normalize(vec3(-.55,.73,.5))));
   if(vFx<-.02)outgoingLight+=diffuseColor.rgb*vec3(.26,.21,.055)*(.24+sunlight);
   float cloud=field(vWorld*.38+vec3(-.027*uTime,0.,.008*uTime)).g;
   outgoingLight*=1.-(.14+.14*shower)*smoothstep(.49,.77,cloud);
   float lamp=max(0.,vFx);
   vec3 facing=normalize(vViewPosition);
   vec3 whaleDir=normalize(mat3(viewMatrix)*(whaleLight.xyz-vWorld));
   float localBlue=cetacean(vWorld)*max(0.,dot(normal,whaleDir));
   vec3 specDir=normalize(facing+normalize(mat3(viewMatrix)*vec3(-.55,.73,.5)));
   float shine=max(0.,dot(normal,specDir));
   float whaleGlint=max(0.,dot(normal,normalize(facing+whaleDir)));
   vec3 amber=vec3(.98,.52,.18);
   vec3 azure=vec3(.15,.76,.98);
   if(vFinish==1.||vFinish==5.){
     float grain=texture2D(uField,vLocal.xz*vec2(.83,16.)+pat.gg*.011).g;
     outgoingLight*=.82+.26*grain;
     outgoingLight+=amber*pow(shine,9.)*.063;
     if(vFinish==5.)outgoingLight+=azure*localBlue*(.21+pow(whaleGlint,49.)+grain*.21);
   }
   if(vFinish==2.){
     outgoingLight*=.83;
     outgoingLight+=vec3(1.,.81,.42)*(pow(shine,63.)*1.67+.39*wrap);
     outgoingLight+=azure*localBlue*pow(whaleGlint,40.)*1.7;
   }
   if(vFinish==3.){
     outgoingLight+=azure*(localBlue*.52+.67*wrap+pow(shine,87.));
     outgoingLight+=vec3(.53,.97,.99)*localBlue*pow(whaleGlint,71.);
   }
   if(vFinish==4.)outgoingLight+=vec3(.47,.71,1.)*(.14*sunlight+.49*pow(shine,14.)*pat.r);
   outgoingLight+=azure*localBlue*(.04+.24*wrap);

   if(vFx>3.49&&vFx<3.55){
     lamp=.86*(1.-midnight);
     diffuseColor.rgb*=1.-.88*midnight;
     outgoingLight=mix(outgoingLight,vec3(.019,.042,.083),midnight);
   }
   if(vFx<-.25){
     float dew=pow(max(0.,dot(normal,normalize(vec3(-.27,.79,.41)))),23.);
     outgoingLight+=vec3(.46,.8,1.)*dawn*dew*pow(pat.a,5.);
   }
   if(lamp>3.9){
      vec3 eye=normalize(vViewPosition);
      outgoingLight+=vec3(.65,.89,1.)*pow(max(0.,dot(normal,normalize(eye+vec3(-.5,.7,.55)))),26.);
      outgoingLight+=diffuseColor.rgb*(.2+wrap*2.);
      lamp=max(0.,lamp-4.);
   }
   vec3 c=(vWorld-cityCore.xyz)/max(.01,cityCore.w);
   float zone=(1.-smoothstep(1.65,2.,length(c)))*step(.01,cityCore.w);
   outgoingLight+=diffuseColor.rgb*lamp*(.75+night*.94);

   outgoingLight+=vec3(.043,.088,.2)*zone*(.19+.19*cloud);
   outgoingLight+=vec3(1.,.38,.07)*halo(vWorld-porch,24.)*(.069+.32*night)*(.43+.57*max(0.,normal.z));
   outgoingLight+=vec3(.025,.114,.115)*(1.-smoothstep(.98,1.18,length(vLocal)))*max(0.,-normal.y);
   outgoingLight=atmosphereLight(outgoingLight,vWorld,wrap);
   outgoingLight+=wrap*vec3(.068,.093,.12)*(.7+.55*normal.y);
   outgoingLight+=vec3(.003,.005,.014);
   #include <opaque_fragment>
  `,
      )
}

// Only the focused planet needs a high-resolution view of its seabed.
const seabed = backdrop(1.004)
export function ocean(
  pal: { abyss: string; sea: string; foam: string },
  id: number,
  active: () => boolean,
) {
  const m = new T.MeshLambertMaterial({ transparent: true, depthWrite: true })
  m.onBeforeRender = seabed.capture(() => id !== 3 && active())
  m.customProgramCacheKey = () => 'tide'
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, env, seabed.uniforms, {
      planet: { value: id },
      uTime: time,
      uField: grain,
      deep: { value: new T.Color(pal.abyss) },
      mid: { value: new T.Color(pal.sea) },
      shoal: { value: new T.Color(pal.foam) },
      cloudSea: { value: id === 3 ? 1 : 0 },
    })
    s.vertexShader =
      'attribute float depthToFloor; varying vec3 vLocal,vWorld; varying float vDepth; uniform float uTime;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vLocal=position;
      float swell=sin(17.*position.x+12.*position.y+uTime*1.26)*sin(21.*position.z+uTime*.96)*.0026;
      transformed+=normal*swell;
      vWorld=(modelMatrix*vec4(transformed,1.)).xyz;
      vDepth=depthToFloor+swell;
    `,
      )
    s.fragmentShader =
      common +
      refractionGLSL +
      'uniform vec3 deep,mid,shoal; uniform float cloudSea,planet; varying float vDepth;\n' +
      s.fragmentShader
        .replace(
          '#include <opaque_fragment>',
          `
      float t=uTime;
      float angle=acos(clamp(vLocal.y,-.99999,.99999));
      vec2 arc=vLocal.xz*angle/max(.0001,sin(angle));
      float channel=-.25+.149*sin(6.7*arc.y-1.45)+.15*arc.y;
      vec2 flow=vec2(arc.x-channel,arc.y);
      float river=(1.-smoothstep(.065,.112,abs(flow.x)))*smoothstep(-.3,.0,arc.y)*(1.-smoothstep(.82,1.16,arc.y))*(1.-step(.5,planet));
      vec3 drift=vec3(.027,.013,-.021)*t;
      drift.z-=.048*t;
      vec2 pierDelta=flow-vec2(.048,.51), rockDelta=flow-vec2(-.069,.715);
      float eddy=sin(76.*length(pierDelta)-t*5.)*exp(-104.*dot(pierDelta,pierDelta))
                +sin(67.*length(rockDelta)-t*4.3)*exp(-96.*dot(rockDelta,rockDelta));
      vec2 run=flow+vec2(.006*eddy,-.17*t);
      float streaming=texture2D(uField,run*vec2(4.3,.34)).g;
      vec4 waves=field(vLocal*.94+drift);
      vec4 ripples=field(vLocal*2.8-drift*1.54+.08*waves.rgb);
      vec3 perturb=vec3(ripples.rg-.5,waves.r-.5);
      float depth=max(0.,vDepth+.012*(waves.g-.5)+.004*(ripples.r-.5));
      float shallow=1.-smoothstep(.005,.079,depth);
      float a=field(vLocal*2.9+perturb*.048+drift*.61).b;
      float b=compact>.5?waves.b:field(vLocal*3.6+perturb*.054-drift*.84).b;
      float caustics=pow(min(1.,a*.75+b*.68),1.48);
      vec3 color=mix(shoal,mid,smoothstep(.0,.058,depth));
      color=mix(color,deep,smoothstep(.041,.158,depth*.95+.03*waves.r));
      float surge=field(vLocal*vec3(2.,8.,2.)+perturb*.087+drift).b;
      float phase=depth*357.-t*1.98+waves.r*3.3;
      float lace=(.41+waves.b*.38)*smoothstep(.79,.995,cos(phase))*(1.-smoothstep(.003,.037,depth));
      float breakline=.015+.008*sin(1.83*t+5.*waves.r+vLocal.x*11.);
      float foam=1.-smoothstep(.002,.011,abs(depth-breakline));
      float wash=1.-smoothstep(.001,.008,depth-.0025*sin(t*2.67+waves.r*7.));
      vec3 wn=normalize(normal+vec3((waves.rg-.5)*.19+perturb.xy*.175,0.));
      vec3 eye=normalize(vViewPosition);
      float face=clamp(dot(wn,eye),0.,1.);
      float fresnel=pow(1.-face,3.);
      float key=max(0.,dot(wn,normalize(vec3(-.55,.78,.43))));
      float highlight=max(0.,dot(wn,normalize(vec3(-.38,.28,.88))));
      float glints=pow(highlight,93.)*(.3+1.86*ripples.g);
      float sheen=pow(highlight,12.);
      float edge=pow(1.-clamp(dot(normal,eye),0.,1.),2.);
      // Keep shadowed shallows cool. Real submerged geometry shows through.
      float light=clamp(outgoingLight.g,.12,1.21);
      color*=.4+light*.36+key*.29+.12*(ripples.r-.5)+.135*(waves.r-.5);
      color*=1.-night*.27;
      color=mix(color,vec3(.19,.84,.84),river*.21);
      color+=vec3(.59,1.,1.)*river*(.37*smoothstep(.5,.94,streaming)+.145*eddy);
      color+=vec3(.65,.97,1.)*foam*shallow*(.09+.39*ripples.g);
      float ridge=sin(vLocal.y*156.+vLocal.x*24.+3.1*tide+waves.g*9.+5.*ripples.g);
      float streak=smoothstep(.6,.99,ridge)*smoothstep(.33,.79,ripples.r);
      color+=vec3(.38,.82,.94)*streak*(.045+.21*key+.12*shower)*smoothstep(.24,.52,waves.g);
      float skyGlow=.05+.24*sheen+.3*pow(max(0.,wn.y),3.);
      color+=skyGlow*(dusk*vec3(1.,.22,.05)+dawn*vec3(.58,.17,.53));
      color*=1.-.13*midnight;
      // Ripples break up the lights reflected across the bay.
      vec3 disturbed=vWorld+vec3(perturb.x*.32,perturb.y*.11,0.);
      float blue=cetacean(disturbed);
      float pier=exp(-24.*pow(abs(disturbed.x-porch.x),2.))*halo((vWorld-porch)*vec3(1.,.24,.3),1.8);
      float lamp=sweep(disturbed)+.31*halo(disturbed-beacon,2.);
      color+=vec3(.066,.82,1.)*blue*(.17+.71*streak+.36*caustics);
      color+=vec3(1.,.48,.15)*(.12+night*.55+dusk*.33)*(lamp+ .45*pier)*(.24+streak*2.);
      float stars=compact>.5?0.:smoothstep(.90,.99,texture2D(uField,reflect(-eye,wn).xy*.4+perturb.xy*.016).a);
      vec3 mirror=reflect(-eye,wn);
      float milky=exp(-18.*pow(abs(mirror.y-.5*mirror.x+.16*waves.g),2.))*.23;
      color+=night*vec3(.33,.7,1.)*(stars*(.16+.25*sheen)+milky*(.23+.44*waves.g));
      color*=1.-.27*exp(-88.*pow(abs(flow.y-.493),2.))*river;
      if(planet<.5)color*=1.-.33*exp(-176.*pow(abs(arc.x-.14+.37*max(0.,arc.y-.925)),2.))*smoothstep(.85,.98,arc.y)*(1.-smoothstep(1.26,1.39,arc.y));
      float age=t-seaHit.w;
      float dist=length(vWorld-seaHit.xyz);
      if(age>=0. && age<2.2)color+=vec3(.53,1.,.94)*exp(-160.*pow(abs(dist-age*.42),2.))*pow(.5+.5*cos(87.*dist-age*32.),3.)*(1.-age/2.2);
      color=atmosphereLight(color,vWorld,edge);
      color+=vec3(.41,1.,.89)*caustics*(.027+.31*shallow)*(.33+light*.57);
      color+=vec3(.5,.97,1.)*smoothstep(.24,.86,surge)*smoothstep(.44,.90,ripples.g)*(.23+.74*sheen);
      color+=vec3(.76,.99,1.)*smoothstep(.61,.83,ripples.r)*smoothstep(.81,.95,waves.r)*.64;
      color=mix(color,vec3(.78,1.,.98),clamp(wash*.73+lace,0.,1.)*(.25+.64*smoothstep(.16,.75,waves.g+.15*ripples.r))*(.47+.47*light));
      color+=vec3(.72,.98,1.)*(.061*sheen+glints*.77+(fresnel*.15+edge*.19)*(.08+key+.16*waves.g))*(.29+.67*light);
      if(cloudSea>.5){
        vec3 belt=vLocal*vec3(.21,.82,.21)+.001*t;
        float cloud=field(belt+waves.rrg*.054).r*.57+ripples.r*.1+waves.r*.19+.18*field(vLocal*.49-drift*.17).g;
        color=mix(mix(deep,mid,smoothstep(.16,.64,cloud)),shoal,smoothstep(.52,.9,cloud));
        float cover=(.31+.52*light)*(.65+.29*normal.y)*(1.-.43*night);
        color=mix(vec3(.082,.074,.189),color,clamp(cover,.12,.83));
        color+=vec3(.29,.17,.09)*smoothstep(.57,.92,cloud)*(.26+.56*key);
        color+=vec3(.035,.012,.062)*(1.-cloud)+edge*(.036+.12*key);
      }
      if(planet>.5&&planet<1.5){
       float gold=pow(.5+.5*sin(t*.281),7.);
       float glimmer=exp(-55.*pow(abs(vLocal.x+.023-.096*cos(t*.281)+.091*perturb.x),2.));
       color+=vec3(1.,.541,.127)*glimmer*gold*(.25+.72*streak+.62*ripples.g)*smoothstep(.19,.64,vLocal.z);
       float cracks=smoothstep(.8,1.,field(vLocal*.36).b);
       color=mix(color,vec3(.19,.57,.83)+vec3(.032,.59,.42)*waves.g*max(.12,mirror.y),.19+.22*fresnel);
       color+=vec3(.1,.76,.9)*(.47*cracks+.17*waves.r);
       color+=vec3(.12,.76,.57)*pow(.5+.5*sin(13.*vLocal.x+3.*ripples.g+t*.65),3.)*(.054+.077*night);
      }
      outgoingLight=color;
      diffuseColor.a=clamp(.43+depth*9.5+fresnel+wash*.55+lace+glints+cloudSea,0.,1.);
      #include <opaque_fragment>
    `,
        )
        .replace(
          '#include <colorspace_fragment>',
          `
      #include <colorspace_fragment>
      if(uOptics.x>0. && depth<.15) {
        // Project the underwater ray to the floor. Keep the surf, reflected
        // lights and glints on the surface, and let deep water absorb the bed.
        bool ice=planet>.5 && planet<1.5;
        vec3 surface=wn;
        if (ice) {
          vec2 facets=field(vLocal*1.8).rg-.5;
          surface=normalize(normal+vec3(facets*.23+perturb.xy*.025,0.));
        }
        float travel=min(depth,.092)/max(.68,face);
        vec2 shift=bendRay(eye,surface,ice?.763:.75)*travel;
        float bank=smoothstep(.002,.021,depth)*smoothstep(.12,.52,face);
        shift*=bank*min(pixelScale(vViewPosition.z),700.);
        float submerged=(1.-smoothstep(.046,.15,depth))*(1.-clamp(wash+lace+glints+fresnel,0.,1.));
        float clarity=max(1.-gl_FragColor.a,(ice?.24:.18)*submerged);
        vec3 floorColor=through(shift,ice?.065:0.);
        floorColor*=exp(-depth*vec3(3.2,1.2,.45));
        gl_FragColor=vec4(mix(gl_FragColor.rgb,floorColor,clarity),1.);
      }
    `,
        )
  }
  return m
}

export function atmosphere(ink: string) {
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.BackSide,
    uniforms: { air: { value: new T.Color(ink) }, pulse: { value: 0 } },
    vertexShader: `varying vec3 vN,eye;
      void main(){
        vN=normalMatrix*normal;
        vec4 mv=modelViewMatrix*vec4(position,1.);
        eye=-mv.xyz;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: `varying vec3 vN,eye;uniform vec3 air;uniform float pulse;
      void main(){float a=smoothstep(0.,.55,abs(dot(normalize(vN),normalize(eye))));gl_FragColor=vec4(mix(air,vec3(1.),pulse*.39),(.21+.26*pulse)*a*a*a*(.54+.46*smoothstep(-.41,.44,normalize(vN).y)));
      #include <colorspace_fragment>
      }`,
  })
  const m = new T.Mesh(new T.SphereGeometry(1.16, 64, 40), mat)
  m.renderOrder = -2
  return m
}
