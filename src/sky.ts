import * as T from 'three'
import { env } from './space/climate'
import { grain, time } from './space/light'
import { layoutScale, type View } from './cosmos/view'
import { noise, generator, clamp } from './space/geometry'

// Curl the star dust into two airy ribbons. Paint only on resize.
function sky(w: number, h: number) {
  const paper = document.createElement('canvas')
  const width = (paper.width = Math.round(Math.min(850, (540 * w) / h))),
    height = (paper.height = Math.round(Math.min(814, (width * h) / w)))
  const c = paper.getContext('2d')!,
    im = c.createImageData(width, height)
  const rnd = generator(9482)
  for (let j = 0; j < height; j++)
    for (let i = 0; i < width; i++) {
      const x = i / width,
        y = j / height,
        s = x * 1.55 + 0.27,
        t = y * 0.98 + 0.31
      let grit = 0
      for (let k = 2; k <= 128; k *= 2)
        grit += noise(s * k, t * k, 2.13) / k ** 0.76
      const a = y - 0.77 + 0.6 * x - 0.12 * Math.sin(5.8 * x) + 0.082 * grit
      const b = y - 0.1 - 0.57 * x + 0.07 * grit
      const core = Math.exp(-((a * 7) ** 2)) * (0.52 + grit * 0.52)
      const glow = Math.exp(-((a * 3.1) ** 2)) * (0.62 + grit * 0.41)
      const mist = Math.exp(-((b * 7.8) ** 2)) * (0.38 + grit * 0.49)
      const backlight = Math.exp(
        -(((x - 0.51) * 3.61) ** 2 + ((y - 0.389) * 3.73) ** 2),
      )
      const violet = clamp((0.66 - x) * 2)
      const vignette = 0.85 + backlight * 0.34 - 0.42 * clamp((y - 0.71) * 4.5)
      const dust = (rnd() - 0.5) * 5
      im.data.set(
        [
          8 +
            dust +
            vignette *
              (10 +
                core * (19 + 64 * violet) +
                glow * 14 +
                mist * 47 +
                grit * 8) +
            backlight * 17,
          13 +
            dust +
            vignette *
              (12 +
                core * (48 - 19 * violet) +
                glow * (58 - 41 * violet) +
                mist * 27 +
                grit * 9) +
            backlight * 34,
          34 +
            dust +
            vignette * (23 + core * 69 + glow * 57 + mist * 49 + grit * 17) +
            backlight * 45,
          255,
        ],
        (j * width + i) * 4,
      )
    }
  c.putImageData(im, 0, 0)

  return paper
}

// Two dusty logarithmic arms and scattered clusters around a warm nucleus.
function spiral() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const c = canvas.getContext('2d')!
  c.translate(256, 256)
  c.globalCompositeOperation = 'lighter'
  const r = generator(7831)
  function haze(x: number, y: number, size: number, ink: string) {
    const halo = c.createRadialGradient(x, y, 0, x, y, size)
    halo.addColorStop(0, ink)
    halo.addColorStop(1, 'rgba(10,18,50,0)')
    c.fillStyle = halo
    c.fillRect(x - size, y - size, size * 2, size * 2)
  }
  haze(0, 0, 247, 'rgba(70,88,165,.67)')
  for (let i = 0; i < 13800; i++) {
    const k = r() ** 1.25
    const a =
      Math.log(k + 0.09) * 3.37 +
      Math.PI * (i % 2) +
      (r() + r() + r() - 1.5) * 0.71
    const radius = 201 * k + 28 * (r() + r() - 1)
    const x = Math.cos(a) * radius,
      y = Math.sin(a) * radius
    c.globalAlpha = 1 - k * k
    if (i % 34 === 0)
      haze(
        x,
        y,
        r() * 27 + 10,
        i % 3 ? 'rgba(80,148,247,.21)' : 'rgba(229,114,198,.28)',
      )
    c.fillStyle = i % 9 ? 'rgba(151,201,255,.49)' : 'rgba(255,221,194,.91)'
    const d = 0.7 + r() ** 6 * 2.2
    c.fillRect(x, y, d, d)
  }
  c.globalAlpha = 1
  haze(0, 0, 82, '#ffbd98')
  haze(0, 0, 26, '#fff2c2')
  return new T.CanvasTexture(canvas)
}

export function heavens(scene: T.Scene, view: View) {
  const uniforms = {
    shore: { value: 0 },
    gas: { value: new T.Texture() },
    night: env.night,
    midnight: env.midnight,
    dusk: env.dusk,
    dawn: env.dawn,
    comet: env.flash,
    halfSize: { value: view.half },
    field: grain,
    t: time,
    pan: { value: new T.Vector2() },
  }
  const mat = new T.ShaderMaterial({
    depthWrite: false,
    uniforms,
    vertexShader: `varying vec2 vUv;
      varying vec3 line;void main(){vUv=uv;line=vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.)*mat3(viewMatrix);gl_Position=vec4(position.xy,.9999,1.);}`,
    fragmentShader: `
      uniform sampler2D gas,field;
      uniform float shore,t,night,dusk,dawn,midnight;
      uniform vec4 comet;uniform vec2 halfSize;
      uniform vec2 pan;
      varying vec2 vUv;
      varying vec3 line;
      void main(){
        vec2 uv=vUv*.965+.0175+pan*.018;
        vec3 sight=normalize(line);
        vec2 skyPoint=sight.xy/(1.+abs(sight.z));
        uv=mix(uv,.5+.477*skyPoint,shore);
        float u=t*.00086;
        vec2 f=texture2D(field,uv*.43+vec2(.72*u,-u)).rg-.5;
        vec2 q=uv+f*.016+.004*vec2(sin(t*.026+uv.y*6.),cos(t*.018+uv.x*9.));
        vec3 ink=texture2D(gas,q).rgb;
        vec2 dust=texture2D(field,q*.82-f*.048-vec2(u,.6*u)).rg;
        float knot=f.x*.24+dust.x*.42+dust.y*.34;
        float d=q.y-.21-.61*q.x+.12*sin(q.x*5.8)+.115*f.x;
        float lane=exp(-d*d*35.);
        float split=exp(-d*d*620.)*smoothstep(.21,.62,knot);
        vec3 color=mix(vec3(.32,.06,.25),vec3(.0,.35,.35),smoothstep(.2,.9,q.x+f.x*.4));
        ink*=1.+.13*f.y+.064*sin(t*.07+uv.x*7.+f.y*3.)-.21*split;
        ink+=color*lane*knot*.48;
        ink+=vec3(.16,.15,.29)*smoothstep(.41,.80,knot)*lane;
        float dark=sin(uv.x*6.+.8)*.17+.36+.39*uv.x+f.r*.14;
        float clouds=smoothstep(.29,.77,knot)*exp(-36.*pow(abs(uv.y-dark),2.));
        ink*=1.-clouds*.46;
        vec2 beam=(uv-vec2(.757,.732))*vec2(halfSize.x/halfSize.y,1.);
        float theta=atan(beam.y,beam.x);
        float rays=texture2D(field,vec2(theta*.77+.008*t,.19)).r;
        float distanceToStar=length(beam);
        float corona=.52*exp(-47.*distanceToStar)+.18*exp(-12.*distanceToStar);
        float crossLight=exp(-1.1e4*abs(beam.x*beam.y)-distanceToStar*49.);
        vec3 starlight=mix(vec3(.54,.8,1.),vec3(1.,.68,.35),dusk+.35*dawn);
        ink+=starlight*(.12*pow(rays,2.)*exp(-6.*distanceToStar)*(.6+clouds)+corona+.77*crossLight);
        float plume=clamp(lane*.52+clouds*.5+.5*knot,0.,1.);
        ink+=vec3(.30,.078,.036)*dusk*plume;
        ink+=vec3(.114,.078,.182)*dawn*plume;
        ink=mix(ink,ink.bgr, .095*dawn);
        ink*=1.-.045*night-.145*midnight;
        ink+=vec3(.037,.013,.078)*midnight*lane;
        vec2 glow=2.*(vUv-.5)*halfSize-comet.xy;
        ink+=vec3(.128,.21,.342)*comet.w*exp(-dot(glow,glow)*.66);
        if(shore>0.){
          vec2 cell=skyPoint*109.;
          vec2 seed=vec2(textureLod(field,(floor(cell)+.5)/256.,0.).a, textureLod(field,(floor(cell)+69.5)/256.,0.).a);
          float star=1.-smoothstep(.008,.14,length(fract(cell)-.085-.83*seed));
          ink+=vec3(.58,.83,1.)*shore*star*smoothstep(.8,1.,fract(seed.x*9.74));
        }
        gl_FragColor=vec4(ink,1.);
      }`,
  })
  const skyPlane = new T.Mesh(new T.PlaneGeometry(2, 2), mat)
  skyPlane.frustumCulled = false
  skyPlane.renderOrder = -30
  scene.add(skyPlane)
  const texture = spiral()
  const galaxies = [
    [-0.77, -0.025, 0.39, 0.8, 0xacbaff],
    [0.491, 0.823, -0.34, 1.28, 0x97deff],
  ].map(([x, y, a, size, color]) => {
    const layer = new T.Mesh(
      new T.PlaneGeometry(1, 1),
      new T.MeshBasicMaterial({
        map: texture,
        color,
        transparent: true,
        depthWrite: false,
        opacity: 0.49,
        blending: T.AdditiveBlending,
      }),
    )
    layer.renderOrder = -18
    layer.rotation.z = a
    scene.add(layer)
    return { x, y, size, layer }
  })
  function resize(w: number, h: number) {
    uniforms.gas.value.dispose()
    uniforms.gas.value = new T.CanvasTexture(sky(w, h))
  }
  function tick() {
    const { t, pan, half, compact } = view
    uniforms.shore.value = view.passage
    uniforms.pan.value.copy(pan).divide(half)
    texture.center.set(0.5, 0.5)
    texture.rotation = 0.003 * t
    for (const { x, y, size, layer } of galaxies) {
      const depth = -53
      const frame = layoutScale(depth)
      const s = size * Math.min(1.3, half.x * 0.229) * frame
      layer.scale.set(s, s * 0.36, s)
      layer.visible = !compact || x > 0
      layer.position.set(
        x * half.x * frame + 0.928 * pan.x,
        y * 3 * frame + 0.928 * pan.y,
        depth,
      )
    }
  }
  return { resize, tick }
}
