import * as T from 'three'
import { smooth, vec } from './geometry'
import type { View } from '../cosmos/view'

// Shared across the five materials. Positions are world coordinates.
export const env = {
  night: { value: 0 },
  midnight: { value: 0 },
  dusk: { value: 0 },
  dawn: { value: 0 },
  wind: { value: 0.5 },
  shower: { value: 0 },
  tide: { value: 0 },
  whaleLight: { value: new T.Vector4(0, 0, 0, 0) },
  ship: { value: new T.Vector4() },
  jet: { value: new T.Vector4() },

  flash: { value: new T.Vector4(0, 0, 0, 0) },
  aircraft: { value: new T.Vector4(0, 0, 0, 0) },
  cityCore: { value: new T.Vector4(0, 0, 0, 0) },

  seaHit: { value: new T.Vector4(0, 0, 0, -20) },
  beacon: { value: vec() },
  beam: { value: vec() },
  porch: { value: vec() },
  compact: { value: 0 },
}
export const phases = ['随当地时间', '晨曦', '晴昼', '落日', '星夜', '深夜']
export const glyphs = ['◐', '☼', '☀', '◒', '☾', '✧']
export function climate(
  view: View,
  sun: T.DirectionalLight,
  rim: T.DirectionalLight,
  fill: T.HemisphereLight,
) {
  const button = document.querySelector<HTMLButtonElement>('#season')!
  let mode = 0,
    first = true
  const cold = new T.Color('#9fc8ff'),
    gold = new T.Color('#ffc17e'),
    pink = new T.Color('#ffd2bf')
  const light = new T.Color('#ffebc5'),
    violet = new T.Color('#9ca7ff'),
    ice = new T.Color('#91faff')
  function change() {
    const label = phases[mode] + ' · 点击切换光照'
    button.setAttribute('aria-label', label)
    button.setAttribute(
      'aria-description',
      '依次切换晨曦、晴昼、落日、星夜、深夜和自动光照',
    )
    button.textContent = glyphs[mode]
    button.dataset.phase = phases[mode]
  }
  change()
  button.onclick = () => {
    mode = (mode + 1) % phases.length
    change()
  }
  return () => {
    const date = new Date()
    const h = [date.getHours() + date.getMinutes() / 60, 6.2, 13, 17.9, 21, 1][
      mode
    ]
    const k = first || view.reduce ? 1 : 1 - Math.exp(-view.dt * 2.15)
    first = false
    const follow = (u: { value: number }, target: number) =>
      (u.value += (target - u.value) * k)
    follow(env.night, 1 - smooth(4.7, 7.4, h) + smooth(17.6, 20.5, h))
    follow(env.dawn, smooth(4.8, 6.25, h) * (1 - smooth(6.25, 8.9, h)))
    follow(env.dusk, smooth(15.3, 17.9, h) * (1 - smooth(17.9, 20.4, h)))
    const night = env.night.value,
      dawn = env.dawn.value,
      dusk = env.dusk.value
    const t = view.t,
      cycle = (t * (view.demo ? 3 : 1) + 5) % 124
    env.compact.value = Number(view.compact)
    env.shower.value = view.reduce
      ? 0
      : smooth(47, 53, cycle) * (1 - smooth(63, 70, cycle))
    env.wind.value =
      0.54 +
      0.23 * Math.sin(t * 0.73) +
      0.18 * Math.sin(t * 1.33) +
      0.3 * env.shower.value
    env.tide.value =
      t * 0.91 + 0.16 * Math.sin(0.73 * t) + 0.08 * Math.sin(1.33 * t)
    follow(env.midnight, 1 - smooth(3.5, 5, h) + smooth(22, 24, h))
    const midnight = env.midnight.value
    sun.color
      .copy(light)
      .lerp(pink, dawn)
      .lerp(gold, dusk)
      .lerp(cold, night * 0.84)
    sun.intensity = 2.61 - 0.54 * night - 0.22 * midnight + 0.2 * dusk
    rim.color
      .set('#ffe3b5')
      .lerp(ice, 0.22 + night * 0.58)
      .lerp(pink, dawn)
      .lerp(gold, dusk)
    rim.intensity = 1.8 + 0.18 * night + 0.44 * dusk
    fill.color
      .set('#fffbf4')
      .lerp(pink, 0.5 * dawn)
      .lerp(gold, 0.37 * dusk)
      .lerp(violet, 0.1 + 0.5 * night)
    fill.groundColor
      .set('#a69be1')
      .lerp(ice, 0.37)
      .lerp(violet, 0.44 * night)
    fill.intensity = 1.32 - 0.41 * night
    // Keep the key's azimuth consistent when changing time.
    sun.position
      .set(-4.8, 7 - 2.4 * dusk - 1.3 * dawn, 4.15)
      .add(sun.target.position)
  }
}
export const airGLSL = `
 uniform float night,dusk,dawn,midnight,wind,shower,tide,compact;
 uniform vec4 whaleLight,flash,aircraft,cityCore,seaHit;
 uniform vec3 beacon,beam,porch;

 varying vec3 vWorld;
 float halo(vec3 d,float spread){return exp(-dot(d,d)*spread);}
 float cetacean(vec3 pos){
    vec3 d=pos-whaleLight.xyz;
    return whaleLight.w*exp(-.64*d.x*d.x-2.6*d.y*d.y)*smoothstep(0.,2.,-d.z);
 }
 float sweep(vec3 pos){
    vec3 d=pos-beacon;
    float l=max(.001,length(d));
    return smoothstep(.94,.999,dot(d/l,beam))*exp(-l*1.4);
 }
 vec3 atmosphereLight(vec3 color,vec3 pos,float rim){
    float z=max(0.,-pos.z-1.5);
    color=mix(color,vec3(.135,.19,.42),min(.136,z*.018));
    color+=vec3(.08,.56,.89)*cetacean(pos)*(.048+.28*rim);
    vec2 streak=pos.xy-flash.xy;
    color+=vec3(.36,.69,1.)*exp(-dot(streak,streak)*.93)*flash.w*(.13+.85*rim);
    return color;
 }
`
