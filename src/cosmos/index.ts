import { passages } from './passage'
import { whale } from './whale'
import { traveler } from './traveler'
import { companions } from './orbit'
import * as T from 'three'
import { View } from './view'
import { heavens } from '../sky'
import { stars } from '../space/stars'
import { sparks } from './sparks'
import { meteors } from './meteors'

export function cosmos(scene: T.Scene, planets: T.Group[]) {
  const view = new View()
  const sky = heavens(scene, view)
  const field = stars(scene, view, planets)
  const near = sparks(scene, view, true),
    far = sparks(scene, view)
  const cetacean = whale(scene, view, near, far)
  const escort = companions(scene, view, planets)
  const paths = passages(scene, view, planets)
  const ship = traveler(scene, view, planets, near)
  const showers = meteors(scene, view, near, far)
  function resize(w: number, h: number, dpr: number) {
    view.resize(w, h, dpr)
    sky.resize(w, h)
  }
  function tick(zoom: number) {
    sky.tick()
    field.tick()
    cetacean()
    escort()
    paths()
    ship.tick(zoom)
    showers.tick()
    near.tick()
    far.tick()
  }
  // Pick on press: a fast meteor can travel far before pointerup.
  function pick(e: PointerEvent, blocked: boolean) {
    if (view.reduce) return
    const p = new T.Vector2(
      e.clientX * view.px - view.half.x,
      3 - e.clientY * view.px,
    )
    if (ship.hit(p)) return ship.summon
    const streak = showers.hit(p, blocked)
    if (streak) return () => showers.burst(streak)
    if (blocked) return
    const star = field.nearest(p)
    if (star) return () => field.connect(star)
  }
  return { view, resize, tick, pick }
}
