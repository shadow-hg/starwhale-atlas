import { lookout } from './lookout'
import * as T from 'three'
import type { View } from './cosmos/view'
import { worlds, type createWorld } from './space'
import { vec, tau } from './space/geometry'
import { photograph, expose } from './space/print'

type Body = { root: T.Group; model?: ReturnType<typeof createWorld> }
export function journey(
  view: View,
  scene: T.Scene,
  bodies: Body[],
  go: (i: number) => void,
  back: () => void,
) {
  const photo = lookout(view, bodies[1].root)
  const bar = document.getElementById('journey')!
  const preview = document.querySelector<HTMLDialogElement>('#negative')!
  photograph.setAttribute('aria-label', '本次取景照片')
  preview.prepend(photograph)
  preview.querySelector('button')!.onclick = () => preview.close()
  preview.onclick = (e) => {
    if (e.target === preview) preview.close()
  }
  const finder = new T.Group()
  finder.name = 'atlas-finder'
  scene.add(finder)
  const wire = new T.LineBasicMaterial({
    color: '#ffdd89',
    transparent: true,
    opacity: 0.87,
    depthWrite: false,
  })
  const scaleMarks: T.Vector3[] = []
  for (let i = 0; i < 64; i++) {
    const a = (i * tau) / 64,
      r = i % 8 ? 1.024 : 1.086
    scaleMarks.push(
      vec(Math.cos(a), Math.sin(a)),
      vec(r * Math.cos(a), r * Math.sin(a)),
    )
  }
  finder.add(
    new T.LineSegments(new T.BufferGeometry().setFromPoints(scaleMarks), wire),
  )
  for (let i = 0; i < 4; i++) {
    const rim = new T.Mesh(
      new T.TorusGeometry(1, 0.009, 5, 32, 1.44),
      new T.MeshBasicMaterial({ color: '#f7c269' }),
    )
    rim.rotation.z = (i * Math.PI) / 2 + 0.065
    finder.add(rim)
  }
  const route = new T.Line(
    new T.BufferGeometry().setFromPoints([vec(), vec()]),
    new T.LineDashedMaterial({
      color: '#ffd48c',
      dashSize: 0.038,
      gapSize: 0.042,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    }),
  )
  route.frustumCulled = false
  scene.add(route)
  const history = new Set<number>()
  const bearings = bodies.slice(0, 4).map(() => {
    const mark = new T.Mesh(
      new T.TorusGeometry(1, 0.018, 6, 30, 0.54),
      new T.MeshBasicMaterial({
        color: '#ffdc86',
        transparent: true,
        opacity: 0.72,
      }),
    )
    mark.rotation.z = 1.295
    scene.add(mark)
    return mark
  })
  const direction = vec(),
    localZ = vec(0, 0, 1),
    turn = new T.Quaternion()
  const start = vec(),
    end = vec()
  let chosen = 0,
    last = -1,
    shutter = false,
    developed = false
  function action(id: string, label: string, fn: () => void) {
    const button = document.createElement('button')
    button.id = id
    button.textContent = label
    button.onclick = fn
    bar.append(button)
    return button
  }
  // The centre planet, its title and the corresponding tool share one action.
  let primary: (() => void) | undefined
  function primaryAction(id: string, label: string, fn: () => void) {
    primary = fn
    return action(id, label, fn)
  }
  function sync() {
    primary = undefined
    bar.replaceChildren()
    const i = view.selected,
      act = bodies[i].model!.activity
    if (i !== 1 && photo.active) photo.switchLens(false)
    if (i !== last) {
      if (i === 4) {
        chosen = 0
        history.clear()
        history.add(0)
        act.channel = 0
      }
      last = i
    }
    if (i === 1) {
      primaryAction(
        'viewfinder',
        photo.active ? '退出取景' : '山口取景',
        () => {
          photo.switchLens(!photo.active)
          sync()
        },
      )
    }
    if (i === 1 || view.lookingUp) {
      action('capture', developed ? '重新取景' : '拍下此刻', () => {
        shutter = true
        act.lastAction = view.t
      })
    }
    if (developed && (i === 0 || i === 1))
      action('album', '看相片', () => preview.showModal())
    if (view.lookingUp) action('studio', '去摄影星', () => go(1))
    if (i === 1 && developed) action('return-print', '带回家', back)
    if (i === 2) {
      const label = () => '切换输入 · ' + ['文字', '图像', '声音'][act.channel]
      const change = primaryAction('channel', label(), () => {
        act.channel = (act.channel + 1) % 3
        act.lastAction = view.t
        change.textContent = label()
      })
    }
    if (i === 3) {
      const press = primaryAction('copy-print', '同步拓印', () => {
        act.lastAction = view.t
        press.textContent = '再次拓印'
      })
    }
    if (i === 4) {
      const next = primaryAction('seek', '转动星仪', () => {
        chosen = (chosen + 1) % 4
        history.add(chosen)
        act.channel = chosen
        act.lastAction = view.t
        next.title =
          '已找到 ' + Array.from(history, (n) => worlds[n].name).join(' · ')
        visit.textContent = '前往 ' + worlds[chosen].name + '  ›'
      })
      const visit = action('visit', '前往 ' + worlds[chosen].name + '  ›', () =>
        go(chosen),
      )
    }
  }
  function aim() {
    const target = bodies[chosen].root
    route.visible = finder.visible =
      view.selected === 4 &&
      target.visible &&
      target.scale.x > 0.02 &&
      Math.abs(target.position.x) <
        view.half.x * view.unitsAt(target.position.z)
    bearings.forEach((mark, i) => {
      const b = bodies[i].root
      mark.visible =
        view.selected === 4 && history.has(i) && i !== chosen && b.visible
      if (mark.visible) {
        mark.position.copy(b.position)
        mark.scale.setScalar(b.scale.x * 1.49)
      }
    })
    if (!finder.visible) return
    const atlas = bodies[4].model!
    start.copy(atlas.markers.get('ring')!).applyMatrix4(atlas.root.matrixWorld)
    const scope = atlas.root.getObjectByName('seeker')!
    scope.parent!.worldToLocal(direction.copy(target.position))
    turn.setFromUnitVectors(localZ, direction.normalize())
    scope.quaternion.slerp(turn, view.reduce ? 1 : 1 - Math.exp(-view.dt * 5.1))
    end.copy(target.position)
    const radius = target.scale.x * 1.49
    finder.position.lerp(
      end,
      view.reduce || view.warp > 0.14 ? 1 : 1 - Math.exp(-view.dt * 6.8),
    )
    finder.scale.setScalar(radius)
    finder.rotation.z = view.reduce ? 0 : view.t * 0.08
    end.copy(finder.position)
    end.lerp(start, Math.min(1, radius / start.distanceTo(end)))
    const points = route.geometry.attributes.position
    points.setXYZ(0, start.x, start.y, start.z)
    points.setXYZ(1, end.x, end.y, end.z)
    points.needsUpdate = true
    const lengths = route.geometry.attributes.lineDistance
    lengths.setX(1, end.distanceTo(start))
    lengths.needsUpdate = true
    route.material.dashSize = 0.032 + 0.01 * Math.sin(view.t * 3)
  }
  route.computeLineDistances()
  function afterFrame(canvas: HTMLCanvasElement) {
    if (!shutter) return
    shutter = false
    expose(canvas)
    developed = true
    if (!view.reduce)
      canvas.animate([{ opacity: 0.44 }, { opacity: 1 }], { duration: 330 })
    sync()
    if (document.querySelector(':focus-visible'))
      document.getElementById('album')?.focus({ preventScroll: true })
  }
  return {
    sync,
    activate: () => primary?.(),
    photo,
    aim,
    afterFrame,
    get reading() {
      return preview.open
    },
  }
}
