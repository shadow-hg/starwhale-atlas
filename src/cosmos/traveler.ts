import { env } from '../space/climate'
import * as T from 'three'
import { Pen, pi, smooth, tau, vec } from '../space/geometry'
import { glow } from '../space/effects'
import { painted, time } from '../space/light'
import type { View } from './view'
import type { Sparks } from './sparks'

export function shipModel() {
  const q = new Pen()
  const red = '#db3a23',
    brass = '#efa542',
    ivory = '#fff0cd',
    ink = '#253359'
  const body = q.rot(0, 0, -pi / 2)
  body.lathe(ivory, [
    [0.16, -0.85],
    [0.29, -0.62],
    [0.37, -0.29],
    [0.38, 0.08],
    [0.33, 0.41],
    [0.255, 0.64],
    [0.08, 0.907],
    [0, 0.959],
  ])
  body.lathe(red, [
    [0.295, 0.56],
    [0.262, 0.653],
    [0.16, 0.826],
    [0, 1.03],
  ])
  body.drum(brass, 0, 0.558, 0, 0.306, 0.322, 0.064, 32)
  body.drum(red, 0, -0.515, 0, 0.366, 0.322, 0.14, 32)
  body.drum(ink, 0, -0.838, 0, 0.182, 0.253, 0.236, 24)
  body.drum(brass, 0, -0.933, 0, 0.24, 0.26, 0.068, 24)
  body.drum('#60d9fc', 0, -0.99, 0, 0.22, 0.232, 0.051, 20, 2.87)
  for (let i = 0; i < 3; i++) {
    const fin = q.rot((i * tau) / 3 + 0.43)
    fin
      .at(-0.712, 0.323, 0)
      .rot(0, 0, -0.58)
      .oval(red, 0, 0, 0, 0.45, 0.139, 0.048)
    fin.oval(brass, -0.978, 0.51, 0, 0.078, 0.061, 0.06)
  }
  for (const d of [-1, 1]) {
    const side = q.rot(d > 0 ? 0 : pi)
    side.oval(ink, 0.083, 0, 0.352, 0.249, 0.249, 0.056)
    side.hoop(brass, 0.083, 0, 0.404, 0.208, 0.036)
    side.oval('#146d9e', 0.083, 0, 0.414, 0.181, 0.18, 0.064, 0.35)
    side.oval('#51d9ec', 0.109, 0.029, 0.449, 0.147, 0.127, 0.046, 0.68)
    side.oval('#fffde7', 0.156, 0.081, 0.486, 0.052, 0.045, 0.017, 2.1)
    for (let k = 0; k < 3; k++)
      side.oval(brass, -0.331, 0.118 * (k - 1), 0.346, 0.03)
  }
  const ship = new T.Mesh(q.batch.geo(), painted)
  ship.name = 'traveler'
  const plume = new T.Mesh(
    new T.PlaneGeometry(2.15, 1.28),
    new T.ShaderMaterial({
      uniforms: { t: time, burn: { value: 1 } },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec2 q; void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `
      varying vec2 q;uniform float t,burn;
      void main(){
        float x=(1.-q.x)/burn,y=abs(q.y-.5);
        float jet=max(.001,1.-x*(1.35+.15*cos(25.*t)));
        float a=exp(-y*5.7-x*3.65)+jet*exp(-y*9./jet);
        gl_FragColor=vec4(mix(vec3(.06,.48,.99),vec3(.84,1.,1.),jet),a*(1.-smoothstep(.34,.5,y)));
      }`,
    }),
  )
  plume.position.x = -2.074
  plume.renderOrder = 4
  ship.add(plume)
  glow(ship, vec(-1.04, 0, 0), '#40caff', 1.54, 0.79)
  return { ship, plume }
}

export function traveler(
  scene: T.Scene,
  view: View,
  planets: T.Group[],
  wake: Sparks,
) {
  const { ship, plume } = shipModel()
  scene.add(ship)
  const ports = [3.73, 2.81, 3.02, 0.18, 0.41]
  // An orbit takes the craft from the far side to the near side. Ports and
  // arcs are evaluated in world space so a planet change can't orphan a path.
  function harbor(i: number, a: number, out: T.Vector3) {
    const planet = planets[i]
    const r = planet.scale.x
    const s = Math.sin(a)
    return out
      .set(1.58 * Math.cos(a), 1.14 * s + 0.07, -1.31 * s)
      .multiplyScalar(r)
      .add(planet.position)
  }
  const dest = vec(),
    start = vec(),
    end = vec(),
    last = vec(),
    motor = vec(),
    target = vec()
  let heading = 2.5,
    call = -15,
    emission = 0,
    started = false
  function tick(zoom: number) {
    const { t, dt, compact, pan } = view
    const length = 17.5
    const age = Math.max(0, t - 1.05)
    const i = Math.floor(age / length) % ports.length,
      j = (i + 1) % ports.length
    const local = age % length
    const travel = smooth(0, 6.8, local)
    const circle = smooth(6.26, 15.5, local)
    const follow = smooth(0, 0.69, t - call) * (1 - smooth(4.6, 6.6, t - call))
    const throttle = Math.sin(pi * travel)
    const gain = 0.76 + 0.22 * throttle + 0.37 * follow
    const scale =
      (compact ? 0.112 : 0.158) * Math.min(1, Math.max(0.73, innerHeight / 822))
    const exit = 1 - smooth(1.1, 1.47, zoom)
    const jump = view.launch
    ship.visible =
      jump > 0.04 || (exit > 0.01 && planets[i].visible && planets[j].visible)
    if (!ship.visible) {
      env.ship.value.w = env.jet.value.w = 0
      started = false
      return
    }
    harbor(i, ports[i], start)
    harbor(j, ports[j] + tau * circle, end)
    dest.lerpVectors(start, end, travel)
    const dx = end.x - start.x,
      dy = end.y - start.y
    // Fold side-to-side detours inward on narrow screens.
    const bend =
      view.half.x < 2.6 && i !== 2
        ? (start.x + end.x) * dy > 0
          ? 0.43
          : -0.43
        : i === 2
          ? -0.52
          : 0.63
    const curve = (bend * throttle) / Math.max(0.1, Math.hypot(dx, dy))
    dest.x -= dy * curve
    dest.y += dx * curve + 0.038 * Math.sin(t * 2.1)
    dest.z += throttle * (4.62 + 0.31 * Math.sin(t))
    dest.x -= pan.x * 0.45 * throttle
    dest.y -= pan.y * 0.45 * throttle
    const followZ = 5.33
    const cursorUnits = view.unitsAt(followZ)
    target.set(
      pan.x + (view.cursor.x + 0.12 * Math.sin(t * 2.66)) * cursorUnits,
      pan.y + (view.cursor.y + 0.146 * Math.cos(t * 2.66)) * cursorUnits,
      followZ,
    )
    dest.lerp(target, follow)
    const units = view.unitsAt(dest.z)
    const margin = scale * 1.12
    dest.x = T.MathUtils.clamp(
      dest.x,
      pan.x - view.half.x * units + margin,
      pan.x + view.half.x * units - margin,
    )
    dest.y = T.MathUtils.clamp(
      dest.y,
      pan.y - (2.28 + 0.6 * follow) * units,
      pan.y + (2.69 + 0.16 * follow) * units,
    )
    if (jump > 0) {
      dest.lerp(
        target.set(
          -1.9 + 2.07 * jump,
          -1.3 + 1.47 * jump + 0.34 * Math.sin(jump * Math.PI),
          4.82 - 3.43 * jump,
        ),
        jump,
      )
    }
    last.copy(ship.position)
    ship.position.lerp(
      dest,
      started ? 1 - Math.exp(-dt * (follow > 0 ? 5 : 11)) : 1,
    )
    const x = ship.position.x - last.x,
      y = ship.position.y - last.y
    if (started && x * x + y * y > 0.019 * dt * dt && dt > 0) {
      const turn = Math.atan2(y, x) - heading
      heading +=
        Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 6))
    }
    started = true
    ship.rotation.set(
      0.29 * Math.sin(1.73 * t),
      -0.18 * Math.sin(t),
      heading,
      'ZYX',
    )
    ship.scale.setScalar(scale * Math.max(exit, jump))
    plume.material.uniforms.burn.value = gain
    motor
      .set(-1.22 * ship.scale.x, 0, 0)
      .applyQuaternion(ship.quaternion)
      .add(ship.position)
    env.ship.value.set(
      ship.position.x,
      ship.position.y,
      ship.position.z,
      ship.scale.x,
    )
    env.jet.value.set(
      motor.x,
      motor.y,
      motor.z,
      gain * (0.35 + throttle + jump),
    )
    emission += dt * (compact ? 22 : 46) * gain
    while (emission >= 1) {
      emission--
      const p = heading + Math.random() * 0.64 - 0.32
      const speed = (0.15 + Math.random() * 0.456) * gain
      wake.emit(
        motor.x,
        motor.y + scale * (Math.random() - 0.5) * 0.24,
        motor.z,
        -Math.cos(p) * speed,
        -Math.sin(p) * speed,
        0,
        0.29 + Math.random() * 0.56,
        2 + Math.random() * 7,
        0.23,
        0.77,
        1,
      )
    }
  }
  function hit(p: T.Vector2) {
    if (!ship.visible || view.t - call < 5) return false
    const units = view.unitsAt(ship.position.z)
    const dx = p.x * units + view.pan.x - ship.position.x,
      dy = p.y * units + view.pan.y - ship.position.y
    if (
      Math.hypot(dx, dy) >
      Math.max((view.compact ? 20 : 16) * view.px * units, ship.scale.x * 1.18)
    )
      return false
    return !planets.some((g) => {
      if (!g.visible) return false
      const ratio = view.unitsAt(g.position.z) / units
      const dx =
          (ship.position.x - view.pan.x) * ratio + view.pan.x - g.position.x,
        dy = (ship.position.y - view.pan.y) * ratio + view.pan.y - g.position.y
      const dz = Math.max(0, ship.position.z - g.position.z)
      return dx * dx + dy * dy + dz * dz < g.scale.x * g.scale.x
    })
  }
  return {
    tick,
    hit,
    summon() {
      call = view.t
    },
  }
}
