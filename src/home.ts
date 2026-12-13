import { worlds } from './space'
import * as T from 'three'
import type { View } from './cosmos/view'
import type { createWorld } from './space'
import { env } from './space/climate'
import { vec } from './space/geometry'

type House = ReturnType<typeof createWorld>
const letters = [
  [
    '来自冰川的信',
    '山口的风刚停，雪线正好落在湖面中央。我把相机留在了木桥边，快来拍一张。',
  ],
  [
    '来自棱镜城的信',
    '今夜试灯。把声音送进谷口的棱镜，看看哪一扇窗会先亮起来。',
  ],
  [
    '来自纸坊的信',
    '风从河对岸捎来一片叶子。把它印到纸上，连边缘被咬掉的小缺口都会留下来。',
  ],
  [
    '来自天文台的信',
    '我在星仪上刻了四道细线。转一转黄铜圆环，让望远镜带你找到回家的路。',
  ],
]
const notes = [
  [
    '关于这里',
    '欢迎靠岸。小屋背后有一座风车，海湾尽头是等星鲸的老码头。等你想出发时，去信箱看看其他星球寄来的明信片吧。',
  ],
  [
    '造一片海',
    '这条河从屋后的树林流过木桥。远处的海水更深，礁石边的浪花最亮。等星鲸游过，你还能看见海上的蓝色倒影。',
  ],
  [
    '会呼吸的星空',
    '一片星空被分成不同距离的星层。点一点远方的亮星，周围的星星会连成星座。',
  ],
  [
    '一次漫游',
    '从雪山镜头到云端纸坊，四条航线各有自己的目的地。回到星系全景，点一颗小星球就能出发。',
  ],
  [
    '开发历程',
    '最初，这里只有五颗能旋转的星球。后来海岸有了潮汐，星鲸能穿过近景，再后来小屋有了信箱。你刚刚翻开的这本日记，放在河边的长椅上。',
  ],
]
export function homestead(
  view: View,
  root: T.Group,
  model: House,
  go: (i: number) => void,
  reset: () => void,
  visitPier: () => void,
) {
  const pins = document.getElementById('landmarks')!
  const dialog = document.querySelector<HTMLDialogElement>('#story')!
  const close = document.querySelector<HTMLButtonElement>('#fold')!
  const title = document.getElementById('heading')!,
    line = document.getElementById('paper')!
  const actions = document.getElementById('choices')!
  const label = document.getElementById('say')!
  const { markers, activity } = model
  let note = 0,
    hide = 0,
    inside = false
  let boarding = 0
  function say(text: string, delay = 3400) {
    label.textContent = text
    label.classList.add('show')
    clearTimeout(hide)
    hide = window.setTimeout(() => {
      label.classList.remove('show')
      label.replaceChildren()
    }, delay)
  }
  function action(text: string, fn: () => void) {
    const b = document.createElement('button')
    b.textContent = text
    b.onclick = fn
    actions.append(b)
    return b
  }
  function read(page: number) {
    note = page % notes.length
    dialog.dataset.story = note ? 'book' : 'home'
    title.textContent = notes[note][0]
    line.textContent = notes[note][1]
    actions.replaceChildren()
    action(note === 0 ? '翻开建站手记' : '下一页', () => read(note + 1))
    if (note !== 4) action('开发历程', () => read(4))
    action('去摄影星', () => {
      dialog.close()
      go(1)
    })
    action('读明信片', () => postcard(0))
    if (!dialog.open) dialog.showModal()
  }
  function postcard(index: number) {
    const [heading, message] = letters[index]
    dialog.dataset.story = 'mail'
    title.textContent = heading
    line.textContent = message
    actions.replaceChildren()
    action('前往 ' + worlds[index + 1].name, () => {
      dialog.close()
      go(index + 1)
    })
    action('下一封', () => postcard((index + 1) % letters.length))
    if (!dialog.open) dialog.showModal()
  }
  close.onclick = () => dialog.close()
  dialog.onclick = (e) => {
    if (e.target === dialog) dialog.close()
  }
  function summon() {
    if (view.reduce) {
      read(2)
      return
    }
    activity.hello = view.t
    view.summon()
    say('星鲸吐息 · 抬头看星光')
  }
  const entries: [string, string, () => void][] = [
    ['house', '关于这里', () => read(0)],
    ['mail', '星际信箱', () => postcard(0)],
    ['desk', '建站手记', () => read(1)],
    [
      'keeper',
      '打招呼',
      () => {
        activity.hello = view.t
        read(0)
      },
    ],
    ['mill', '星鲸吐息', summon],
    ['light', '望远镜 · 星系全景', reset],
    [
      'cat',
      '摸摸猫',
      () => {
        activity.hello = view.t
        activity.pet = view.t
        say('喵～')
      },
    ],
    ['dock', '码头垂钓', visitPier],
    ['album', '光影相册', () => go(1)],
    ['journal', '开发日记', () => read(4)],
  ]
  const icons: Record<string, string> = {
    journal: 'M5 3h15v18H5zM5 7H3m2 5H3m2 5H3m10-14v8l-2-2-2 2V3',
    mail: 'M2 5h20v14H2z M2 6l10 8 10-8',
    desk: 'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
    house: 'M2 11 12 2l10 9M5 10v11h5v-7h4v7h5V10',
    album: 'M3 7h5l2-3h4l2 3h5v13H3z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
    light: 'M12 3a9 9 0 1 1-.01 0 M8 16l2-6 6-2-2 6z',
    cat: 'M3 12 4 3l5 5h6l5-5 1 9q1 9-9 9t-9-9 M8 12v1m8-1v1 M11 16h2',
    dock: 'M4 11Q11 3 18 10l4-3v10l-4-3Q11 21 4 13z M9 11v1',
    keeper:
      'M3 14l3 4q6 6 12-1l3-5q2-5-2-3l-3 4 2-8q.5-4-3-2l-3 7 1-7q-1-3-3 0l-1 7-2-5q-3-2-3 1l2 7-2-2q-3-1-1 3',
  }
  const buttons = entries.map(([id, name, fn]) => {
    const pin = document.createElement('button')
    pin.className = 'pin'
    pin.setAttribute('aria-label', name)
    pin.dataset.spot = id
    if (icons[id]) {
      const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
      icon.setAttribute('viewBox', '0 0 24 24')
      icon.setAttribute('aria-hidden', 'true')
      const line = document.createElementNS(icon.namespaceURI, 'path')
      line.setAttribute('d', icons[id])
      icon.append(line)
      pin.append(icon)
    }
    const thread = document.createElement('i')
    pin.append(thread)
    const span = document.createElement('span')
    span.textContent = name
    pin.append(span)
    pin.onclick = fn
    pins.append(pin)
    return { pin, thread, position: markers.get(id)!, anchor: new T.Vector2() }
  })
  const p = vec(),
    center = vec()
  const sphere = new T.Sphere()
  const ray = new T.Raycaster()
  const spark = new T.Mesh(
    new T.RingGeometry(0.975, 1, 72),
    new T.MeshBasicMaterial({
      color: '#ffe5aa',
      transparent: true,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  spark.visible = false
  spark.renderOrder = 5
  root.add(spark)
  let birth = -100
  function splash(point: T.Vector3) {
    birth = view.t
    env.seaHit.value.set(point.x, point.y, point.z, birth)
    spark.position.copy(root.worldToLocal(point))
    spark.quaternion.copy(root.quaternion).invert()
  }
  function touch(e: PointerEvent) {
    const pointer = new T.Vector2(e.clientX, e.clientY)
    const nearest = buttons
      .filter((b) => !b.pin.hidden)
      .sort(
        (a, b) =>
          pointer.distanceToSquared(a.anchor) -
          pointer.distanceToSquared(b.anchor),
      )[0]
    if (
      nearest &&
      pointer.distanceTo(nearest.anchor) < (view.compact ? 17 : 22)
    ) {
      nearest.pin.click()
      return
    }
    if (view.reduce) {
      read(0)
      return
    }
    ray.setFromCamera(
      new T.Vector2(
        (2 * e.clientX) / innerWidth - 1,
        1 - (2 * e.clientY) / innerHeight,
      ),
      view.camera,
    )
    model.root.getWorldPosition(sphere.center)
    sphere.radius = root.scale.x
    const point = ray.ray.intersectSphere(sphere, p)
    if (point) splash(point)
    if (view.t - view.breath > 4.7) summon()
    else {
      activity.hello = view.t
      say('你好，欢迎来到 Tidehaven')
    }
  }
  function show(value: boolean) {
    inside = value
    document.body.classList.toggle('explore', value)
    pins.hidden = !value
    if (!value) {
      dialog.close()
      clearTimeout(hide)
      label.classList.remove('show')
      label.replaceChildren()
    } else if (!view.lookingUp) {
      activity.hello = view.t
      if (!view.reduce) view.summon()
      say('轻点星光，探索海边的家园')
    }
  }
  function tick() {
    pins.hidden = !inside || view.lookingUp || view.passage > 0.07
    if (pins.hidden) {
      spark.visible = false
      return
    }
    const age = view.t - birth
    spark.visible = age < 1.2 && !view.reduce
    if (spark.visible) spark.scale.setScalar(0.033 + 0.32 * age)
    spark.material.opacity = Math.max(0, 1 - age / 1.2)
    model.root.getWorldPosition(center)
    const used: number[][] = []
    const gap = view.compact ? 37 : 41
    const pad = view.compact ? 18 : 21
    const top = view.compact ? 61 : 49
    for (const { pin, thread, position, anchor } of buttons) {
      p.copy(position).applyMatrix4(model.root.matrixWorld)
      const back = p.z < center.z - 0.031
      p.project(view.camera)
      anchor.set(((p.x + 1) * innerWidth) / 2, ((1 - p.y) * innerHeight) / 2)
      const x = T.MathUtils.clamp(anchor.x, pad, innerWidth - pad)
      const preferred =
        anchor.y +
        (pin.dataset.spot === 'dock' ? 1 : -1) * (view.compact ? 23 : 30)
      const y = [
        preferred,
        preferred - gap,
        anchor.y + gap,
        anchor.y + gap * 2,
        preferred - gap * 2,
      ].find(
        (y) =>
          y > top &&
          y < innerHeight - 90 &&
          !used.some(([u, v]) => Math.hypot(x - u, y - v) < gap),
      )
      if (
        back ||
        anchor.x < -3 ||
        anchor.x > innerWidth + 3 ||
        anchor.y < 15 ||
        anchor.y > innerHeight - 65 ||
        y === undefined
      ) {
        pin.hidden = true
        continue
      }
      pin.hidden = false
      used.push([x, y])
      pin.style.left = x + 'px'
      pin.style.top = y + 'px'
      pin.style.setProperty(
        '--slide',
        String(T.MathUtils.clamp(x, 54, innerWidth - 54) - x) + 'px',
      )
      thread.style.height = Math.abs(y - anchor.y) + 'px'
      thread.style.rotate = y > anchor.y ? '180deg' : '0deg'
      pin.classList.toggle('below', y < 110)
    }
  }
  show(false)
  return {
    dock(value: boolean) {
      view.lookingUp = activity.onPier = value
      if (value && !inside) show(true)
      pins.hidden = value || !inside
      document.body.classList.toggle('on-pier', value)
      if (value) {
        activity.fish = view.t
        activity.hello = -100
        say('鱼漂动了！', 9000)
        const sail = document.createElement('button')
        boarding = 1 + (boarding % (worlds.length - 1))
        const dest = boarding
        sail.textContent = '启航去' + worlds[dest].name + '  ›'
        sail.onclick = () => go(dest)
        label.append(sail)
        splash(
          markers.get('dock')!.clone().applyMatrix4(model.root.matrixWorld),
        )
      } else {
        clearTimeout(hide)
        label.classList.remove('show')
        label.replaceChildren()
        activity.leftPier = view.t
      }
    },
    show,
    touch,
    tick,
    get open() {
      return inside
    },
    get reading() {
      return dialog.open
    },
  }
}
