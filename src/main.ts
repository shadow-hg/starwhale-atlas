import { journey } from './journey'
import { shore } from './shore'
import * as T from 'three'
import { worlds, createWorld } from './space'
import { cosmos } from './cosmos'
import { layoutScale } from './cosmos/view'
import { time } from './space/light'
import { climate } from './space/climate'
import { homestead } from './home'
import terms from '../LICENSE?raw'
import notices from '../THIRD_PARTY_NOTICES.txt?raw'
import './style.css'
const el = (s: string) => document.querySelector<HTMLElement>(s)!
const credits = el('#credits') as HTMLDialogElement
el('#terms').textContent = terms
el('#notices').textContent = notices
el('#credit').onclick = () => credits.showModal()
const canvas = el('canvas') as HTMLCanvasElement
function createRenderer() {
  try {
    return new T.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    })
  } catch (error) {
    el('#curtain').textContent =
      '星鲸漫游需要 WebGL 2，请开启浏览器硬件加速后刷新。'
    throw error
  }
}
const renderer = createRenderer()
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap
const scene = new T.Scene()
const sun = new T.DirectionalLight(0xffebc4, 2.47)
sun.castShadow = true
sun.shadow.mapSize.set(1536, 1536)
// A fixed texel density keeps shadow edges steady through a dolly.
const extent = 3.05
sun.shadow.camera = new T.OrthographicCamera(
  -extent,
  extent,
  extent,
  -extent,
  0.1,
  18,
)
sun.shadow.radius = 2.83
sun.shadow.normalBias = 0.003
sun.shadow.bias = -0.00021
const rim = new T.DirectionalLight(0xfff1d2, 2.3)
rim.position.set(2, 4, -5)
const fill = new T.HemisphereLight(0xfffaff, 0xafb2ff, 1.49)
scene.add(sun, sun.target, rim, fill)
const bodies = worlds.map((w, i) => {
  const root = new T.Group()
  root.visible = false
  scene.add(root)
  const tag = document.createElement('button')
  tag.style.display = 'none'
  tag.className = 'tag'
  tag.textContent = w.name
  tag.setAttribute('aria-label', w.name)
  el('#labels').append(tag)
  tag.onclick = () => select(i)
  tag.dataset.note = w.note
  tag.onmouseenter = tag.onfocus = () => {
    view.hovered = i
  }
  tag.onmouseleave = tag.onblur = () => {
    if (view.hovered === i) view.hovered = -1
  }
  return {
    root,
    tag,
    spin: 0,
    tilt: 0,
    tick: null as null | ((t: number) => void),
    pulse: { value: 0 },
    casters: [] as T.Object3D[],
    model: undefined as ReturnType<typeof createWorld> | undefined,
    interested: false,
    born: 0,
  }
})
const universe = cosmos(
  scene,
  bodies.map((b) => b.root),
)
const { view } = universe
const { camera } = view
const day = climate(view, sun, rim, fill)
const sideDepth = [-3, -5.25, -2.8, -1.95, -4]
const sideSize = [1, 0.91, 1.06, 1.105, 0.96]
const maxZoom = 2.2
const pierSteps = 3
const finePointer = matchMedia('(any-pointer: fine)')
const homeZoom = () => (portrait ? 1.22 : 1.28)
let approachZoom = 1
let selected = 0,
  zoom = 1,
  aspect = 1,
  unit = 1,
  portrait = false,
  first = true
function resize() {
  const w = innerWidth,
    h = innerHeight
  aspect = w / h
  portrait = aspect < 0.97
  unit = portrait
    ? Math.min(0.632, aspect * 1.4)
    : Math.min(1.055, aspect / 1.337)
  const density = Math.min(
    portrait || w < 780 ? 1.55 : 2,
    devicePixelRatio,
    Math.sqrt(4200000 / (w * h)),
  )
  universe.resize(w, h, density)
  renderer.setPixelRatio(density)
  renderer.setSize(w, h)
}
resize()
let resizing = 0
window.addEventListener('resize', () => {
  clearTimeout(resizing)
  resizing = window.setTimeout(resize, 75)
})
function prepare(i: number) {
  const body = bodies[i]
  if (body.tick) return
  const model = createWorld(i)
  body.model = model
  scene.add(model.sky)
  body.root.add(model.root)
  model.root.traverse((object) => {
    if (object.castShadow) body.casters.push(object)
  })
  body.tick = model.tick
  body.pulse = model.pulse
  body.born = performance.now()
}
prepare(0)
const home = homestead(
  view,
  bodies[0].root,
  bodies[0].model!,
  select,
  () => el('#overview').click(),
  () => dock(true),
)
const shoreView = shore(view, bodies[0].model!)
const voyage = journey(view, scene, bodies, select, () => {
  select(0)
  open()
})
function dock(enter: boolean) {
  if (enter) {
    view.hovered = -1
    // The wheel can reach the pier from any longitude, even after many turns.
    const spin = bodies[0].spin
    bodies[0].spin = Math.atan2(Math.sin(spin), Math.cos(spin))
    approachZoom = zoom
    zoom = homeZoom()
  }
  home.dock(enter)
  update()
}
function update() {
  voyage.sync()
  const w = worlds[selected]
  el('strong').textContent = w.name
  el('#code').textContent =
    '✦  PLANET  ' + String(selected + 1).padStart(2, '0') + '  ✦'
  refreshSubtitle()
  if (!view.reduce)
    el('#title').animate(
      [
        { opacity: 0.27, transform: 'translateY(5px)' },
        { opacity: 1, transform: 'translateY(0)' },
      ],
      { duration: 460, easing: 'ease-out' },
    )
}
let pierScroll = 0,
  pierTimer = 0
function subtitleText() {
  const w = worlds[selected]
  if (view.lookingUp) return '拖动环顾  ·  返回家园  ↶'
  if (!selected && zoom === maxZoom && finePointer.matches) {
    const remaining = pierSteps - Math.floor(pierScroll + 1e-6)
    return `再向前滚 ${remaining} 格进入码头`
  }
  return home.open
    ? '拉远或点击返回星系  ↶'
    : w.note + '  ·  ' + w.action + ' ✦'
}
function refreshSubtitle() {
  const subtitle = el('#subtitle')
  const text = subtitleText()
  if (subtitle.textContent !== text) subtitle.textContent = text
}
function resetPierScroll() {
  if (!pierScroll) return
  clearTimeout(pierTimer)
  pierScroll = 0
  refreshSubtitle()
}
function select(i: number) {
  view.departure = -100
  view.hovered = -1
  if (voyage.photo.active) voyage.photo.switchLens(false)
  if (view.lookingUp) home.dock(false)
  if (home.open) home.show(false)
  const index = (i + bodies.length) % bodies.length
  if (selected !== index) {
    const { x, y } = bodies[index].root.position
    view.select(x, y)
  }
  view.selected = selected = index
  prepare(selected)
  bodies[selected].model!.activity.trigger = view.t
  setZoom(1)
  update()
}
function open() {
  if (view.lookingUp) {
    dock(false)
    return
  }
  if (!selected) {
    if (home.open) {
      el('#overview').click()
      return
    }
    bodies[0].spin = bodies[0].tilt = 0
    view.hovered = -1
    setZoom(homeZoom())
    home.show(true)
    update()
    return
  }
  if (!view.reduce && selected !== 1) view.departure = view.t
  voyage.activate()
}
el('#title').onclick = open
el('#prev').onclick = () => select(selected - 1)
el('#next').onclick = () => select(selected + 1)
el('#brand').onclick = el('#overview').onclick = () => {
  select(0)
  bodies.forEach((b) => (b.spin = b.tilt = 0))
}
window.onkeydown = (e) => {
  if (credits.open || home.reading || voyage.reading) return
  if (e.key === 'ArrowLeft') select(selected - 1)
  if (e.key === 'ArrowRight') select(selected + 1)
  if (e.key === 'Escape') {
    if (voyage.photo.active) {
      voyage.photo.switchLens(false)
      voyage.sync()
      return
    }
    if (view.lookingUp) dock(false)
    else el('#overview').click()
  }
}
el('#full').onclick = async () => {
  if (document.fullscreenElement) await document.exitFullscreen()
  else await document.documentElement.requestFullscreen()
}
let audio: AudioContext | undefined
el('#sound').onclick = async () => {
  if (!audio) {
    audio = new AudioContext()
    const ac = audio
    function chime() {
      if (ac.state !== 'running') return
      const osc = ac.createOscillator(),
        g = ac.createGain(),
        t = ac.currentTime
      osc.frequency.value = [196, 246.94, 293.66, 392, 440, 493.88, 587.33][
        Math.floor(Math.random() * 7)
      ]
      osc.connect(g).connect(ac.destination)
      g.gain.setValueAtTime(0, t)
      g.gain.linearRampToValueAtTime(0.046, t + 0.35)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 5)
      osc.start()
      osc.stop(t + 5)
    }
    await ac.resume()
    chime()
    setInterval(chime, 1650)
  } else if (audio.state === 'running') await audio.suspend()
  else await audio.resume()
  const playing = audio.state === 'running'
  el('#sound').setAttribute('aria-pressed', String(playing))
  el('#wave').setAttribute(
    'd',
    playing ? 'M16 9q3 3 0 6M19 6q6 6 0 12' : 'm16 10 5 5m0-5-5 5',
  )
}
const touches = new Map<number, T.Vector2>()
let distance = 0,
  moved = 0,
  drag = -1
const pinch = () => {
  const [a, b] = [...touches.values()]
  return a.distanceTo(b)
}
let interaction: (() => void) | undefined
function hit(e: PointerEvent) {
  if (
    view.lookingUp ||
    voyage.photo.active ||
    view.passage > 0.025 ||
    voyage.photo.moving
  )
    return -1
  const x = e.clientX * view.px - view.half.x,
    y = 3 - e.clientY * view.px
  return bodies.findIndex(({ root: r }) => {
    if (!r.visible || (home.open && r !== bodies[0].root)) return false
    const units = view.unitsAt(r.position.z)
    return (
      Math.hypot(
        x * units + view.pan.x - r.position.x,
        y * units + view.pan.y - r.position.y - 0.17 * r.scale.x,
      ) <
      r.scale.x * 1.34
    )
  })
}
const activePan = () =>
  view.lookingUp
    ? shoreView.pan
    : voyage.photo.active
      ? voyage.photo.pan
      : undefined
// A two-finger gesture can start over a projected landmark.
function press(e: PointerEvent) {
  canvas.setPointerCapture(e.pointerId)
  view.hovered = -1
  touches.set(e.pointerId, new T.Vector2(e.clientX, e.clientY))
  if (touches.size === 1) {
    const pan = activePan()
    if (pan) {
      canvas.style.cursor = ''
      pan.begin(e.timeStamp)
    }
    moved = 0
    drag = hit(e)
    const pin = (e.target as Element).closest<HTMLButtonElement>('.pin')
    interaction = pan
      ? undefined
      : pin
        ? () => pin.click()
        : home.open && drag === selected
          ? undefined
          : universe.pick(e, drag >= 0)
  } else {
    activePan()?.stop()
    moved = 20
    interaction = undefined
    distance = pinch()
  }
}
canvas.onpointerdown = press
el('#landmarks').onpointerdown = (e) => {
  if (e.pointerType === 'touch') press(e)
}
const setZoom = (s: number) => {
  resetPierScroll()
  if (voyage.photo.active) {
    if (s < zoom) {
      voyage.photo.switchLens(false)
      voyage.sync()
    }
    return
  }
  if (view.lookingUp) {
    if (s >= zoom) return
    dock(false)
  }
  const wasAtLimit = zoom === maxZoom
  zoom = T.MathUtils.clamp(s, 0.68, maxZoom)
  if (wasAtLimit !== (zoom === maxZoom)) refreshSubtitle()
  // Keep the requested dolly distance. The pinch can continue through the exit.
  if (home.open && zoom <= 1.09) {
    home.show(false)
    view.hovered = -1
    update()
  }
  document.body.classList.toggle('inside', zoom > 1.12)
}
canvas.onpointerleave = () => {
  view.hovered = -1
}
canvas.onpointermove = (e) => {
  const pt = touches.get(e.pointerId)
  if (!pt) {
    const hovered = hit(e)
    view.hovered = home.open ? -1 : hovered
    canvas.style.cursor =
      !view.lookingUp &&
      !voyage.photo.active &&
      (hovered >= 0 || universe.pick(e, false))
        ? 'pointer'
        : ''
    return
  }
  const x = e.clientX - pt.x,
    y = e.clientY - pt.y
  pt.set(e.clientX, e.clientY)
  if (touches.size > 1) {
    const d = pinch()
    setZoom((zoom * d) / Math.max(1, distance))
    distance = d
    return
  }
  moved += Math.hypot(x, y)
  const pan = activePan()
  if (pan) {
    pan.drag(x, y, e.timeStamp)
    return
  }
  const b = bodies[drag < 0 ? selected : drag]
  b.spin += x * 0.009
  b.tilt = T.MathUtils.clamp(b.tilt + y * 0.007, -1.99, 1.3)
}
canvas.onpointerup = (e) => {
  if (!touches.delete(e.pointerId)) return
  if (!touches.size && moved >= 6) activePan()?.release(e.timeStamp, moved)
  if (moved < 6 && interaction) {
    interaction()
    interaction = undefined
    return
  }
  if (moved < 6 && drag >= 0 && hit(e) === drag) {
    if (drag === selected && home.open) home.touch(e)
    else if (drag === selected && zoom > 1.12) setZoom(1)
    else if (drag === selected) open()
    else select(drag)
  }
}
function cancelDrag() {
  resetPierScroll()
  activePan()?.stop()
  touches.clear()
  interaction = undefined
  moved = 20
}
canvas.onpointercancel = canvas.onlostpointercapture = (e) => {
  if (touches.has(e.pointerId)) cancelDrag()
}
window.addEventListener('pointerdown', resetPierScroll)
window.addEventListener('blur', cancelDrag)
document.addEventListener('visibilitychange', cancelDrag)
window.addEventListener(
  'wheel',
  (e) => {
    if (credits.open || home.reading || voyage.reading || e.ctrlKey)
      return resetPierScroll()
    if (!e.deltaY) return
    // Only fresh forward input at the zoom stop counts. Cap each event so
    // a single large delta cannot skip straight into the pier.
    if (
      e.deltaY < 0 &&
      zoom === maxZoom &&
      selected === 0 &&
      !view.lookingUp &&
      !view.passage &&
      !voyage.photo.moving &&
      !touches.size
    ) {
      const notch = e.deltaMode === 1 ? 3 : e.deltaMode === 2 ? 1 : 100
      pierScroll += Math.min(1, -e.deltaY / notch)
      if (pierScroll >= pierSteps - 1e-6) {
        resetPierScroll()
        dock(true)
      } else {
        refreshSubtitle()
        clearTimeout(pierTimer)
        pierTimer = window.setTimeout(resetPierScroll, 1400)
      }
      return
    }
    const pixels =
      e.deltaY * (e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? innerHeight : 1)
    setZoom(zoom * Math.exp(-pixels * 0.001))
  },
  { passive: true },
)
update()
let last = 0,
  exploreBlend = 0
const reduce = view.reduce
const target = new T.Vector3()
renderer.setAnimationLoop((ms) => {
  if (!first && ms - last < 1000 / 65) return
  view.step(
    ms,
    !home.open && !voyage.photo.active && touches.size === 0 && zoom === 1,
  )
  const { t, pan, cruise } = view
  const k =
    first || reduce ? 1 : 1 - Math.exp(-(5.75 + view.warp * 1.04) * view.dt)
  // Start the descent at the current magnification. Ease back to the
  // normal home framing only once the shore camera has taken over.
  const targetZoom = view.lookingUp
    ? T.MathUtils.lerp(
        approachZoom,
        zoom,
        T.MathUtils.smoothstep(view.passage, 0.65, 1),
      )
    : zoom
  const magnification = view.dolly(targetZoom * (1 + 0.195 * view.launch), k)
  const retreat = T.MathUtils.smoothstep(magnification, 1.04, 1.52)
  // Keep the shore or ice field under the lens until the observer clears it.
  // Accept destinations immediately, even if a second input changes the target.
  const departing =
    !reduce && !view.lookingUp && view.passage > 0.235
      ? 0
      : !reduce && voyage.photo.departing
        ? 1
        : -1
  const centre = departing < 0 ? selected : departing
  const holding = departing >= 0 && centre !== selected
  document.body.classList.toggle('departing', holding)
  const homeFade = Number(home.open || voyage.photo.active || holding)
  exploreBlend = T.MathUtils.lerp(exploreBlend, homeFade, k)
  time.value = t
  last = ms
  bodies.forEach(({ root, tag, tick, spin, tilt }, i) => {
    // Each planet owns a bearing. Home holds the selected planet's place.
    const slot =
        bodies.length > 5
          ? (i - centre + bodies.length) % bodies.length
          : i === centre
            ? 0
            : i === 0
              ? centre
              : i,
      active = slot === 0
    root.visible =
      slot <= 4 &&
      tick !== null &&
      (active || (exploreBlend < 0.971 && magnification < 1.53))
    const sky = bodies[i].model?.sky
    if (sky) sky.visible = root.visible
    if (!root.visible || !tick) {
      tag.style.display = 'none'
      return
    }
    const u = slot > 2 ? 1 : -1,
      v = slot === 1 || slot === 4 ? 1 : -1
    const z = active
      ? 0
      : (sideDepth[i] ?? -3) + 0.52 * bodies[i].model!.activity.interest
    const body = bodies[i],
      activity = body.model!.activity
    const hover = !home.open && view.hovered === i
    if (hover && !body.interested) activity.trigger = t
    body.interested = hover
    activity.active = active
    activity.near = active && (!view.compact || magnification > 1.12)
    activity.interest = T.MathUtils.lerp(
      activity.interest,
      hover || (!view.reduce && t - activity.trigger < 2.35) ? 1 : 0,
      k,
    )
    root.userData.interest = activity.interest
    tag.classList.toggle('lit', hover)
    const layout = layoutScale(z)
    const x = active
      ? 0
      : u *
        (1 + retreat * 1.18 + exploreBlend * 1.26) *
        (portrait ? 0.331 : 0.313 + u * v * 0.021) *
        aspect *
        6
    const y = active
      ? ((home.open ? 0.02 : 0.21) - Math.max(0, targetZoom - 1) * 0.41) /
        Math.max(1, targetZoom)
      : portrait
        ? v > 0
          ? 1.864
          : -1.117
        : 0.154 + v * 1.134 + u * 0.151
    // Pull back the side worlds during a pass and bring their tags back
    // once the viewer has a clear line of sight to the destinations.
    const scale =
      layout *
      worlds[i].scale *
      (active
        ? 1
        : (1 - 0.37 * view.warp) *
          (sideSize[i] ?? 1) *
          (1 + 0.042 * activity.interest)) *
      (active
        ? unit * (1 + cruise * 0.038 * Math.sin(0.18 * t))
        : portrait
          ? Math.min(0.214, aspect * 0.414)
          : 0.412 * Math.min(1, aspect * 0.76))
    const born = bodies[i].born
    const age =
      reduce || i === 0 ? 1 : Math.max(0, Math.min(1, (ms - born) / 420))
    const fade = age * age * (3 - 2 * age)
    const arriving = !active && age < 1
    const arc = active ? 1 : -1
    const moving = Math.min(1, Math.abs(root.position.x - x * layout))
    if (!holding)
      root.position.lerp(
        target.set(x * layout, y * layout + arc * moving * view.warp * 0.28, z),
        arriving ? 1 : k,
      )
    if (!holding)
      root.scale.setScalar(
        T.MathUtils.lerp(
          root.scale.x,
          arriving ? Math.max(0.001, scale * fade) : scale,
          arriving ? 1 : k,
        ),
      )
    const align =
      active && i === 0 && view.lookingUp
        ? 1 - T.MathUtils.smoothstep(view.passage, 0, 0.65)
        : 1
    if (!align) {
      body.tilt = body.spin = 0
    }
    root.rotation.set(
      worlds[i].angle + tilt * align + (active ? 0.186 * retreat : 0),
      spin * align +
        0.064 * Math.sin(t * 0.237 + i) +
        cruise * 0.188 * Math.sin(0.134 * t + i),
      active ? -0.035 : 0.058 * u,
      'XYZ',
    )
    body.pulse.value = Math.max(
      active ? view.pulse : 0,
      activity.interest * 0.82,
    )
    for (const caster of bodies[i].casters) caster.castShadow = active
    root.children[0].position.y = 0.028 * Math.sin(t * 0.571 + i)
    if (sky) {
      // A shared centre and scale, with an independent horizon for weather.
      root.children[0].getWorldPosition(sky.position)
      sky.scale.copy(root.scale)
    }
    tick(t)
    tag.style.display =
      active || home.open || voyage.photo.active ? 'none' : 'flex'
    tag.style.opacity = String(
      fade *
        (1 - exploreBlend) *
        (1 - retreat) *
        (1 - T.MathUtils.smoothstep(view.warp, 0.23, 0.82)),
    )
    const unavailable =
      view.warp > 0.67 ||
      retreat > 0.87 ||
      view.passage > 0.025 ||
      voyage.photo.moving
    tag.style.pointerEvents = unavailable ? 'none' : ''
    tag.tabIndex = unavailable ? -1 : 0
    const units = view.unitsAt(root.position.z)
    const left = 50 + ((root.position.x - pan.x) / (aspect * 6 * units)) * 100
    // Reserve the label's half width during portrait parallax and cruise.
    tag.style.left = portrait
      ? `clamp(58px, ${left}%, 100% - 58px)`
      : left + '%'
    const top =
      50 +
      ((-root.position.y + pan.y + root.scale.x * 1.37) / (6 * units)) * 100
    tag.style.top = top + '%'
    if (
      view.passage > 0.025 ||
      voyage.photo.moving ||
      left < 0 ||
      left > 100 ||
      top < 0 ||
      top > 98 ||
      (!portrait && Math.min(left, 100 - left) * 0.01 * innerWidth < 61)
    ) {
      tag.style.display = 'none'
      tag.tabIndex = -1
    }
  })
  sun.target.position.copy(bodies[centre].root.position)
  day()
  const lens =
    view.lookingUp || view.passage > 0
      ? shoreView.lens()
      : voyage.photo.active || voyage.photo.moving
        ? voyage.photo.camera()
        : camera
  universe.tick(magnification)
  voyage.aim()
  renderer.render(scene, lens)
  voyage.afterFrame(canvas)
  home.tick()
  if (voyage.photo.moving) el('#landmarks').hidden = true
  if (first) {
    first = false
    document.body.classList.add('ready')
    el('#curtain').setAttribute('aria-hidden', 'true')
    function loadNext() {
      const i = bodies.findIndex((b) => !b.tick)
      if (i < 0) return
      prepare(i)
      requestAnimationFrame(() => setTimeout(loadNext, 50))
    }
    requestAnimationFrame(() => setTimeout(loadNext, 150))
  }
})
