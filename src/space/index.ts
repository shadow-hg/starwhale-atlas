import { drift } from './weather'
import { vec } from './geometry'
import { Globe } from './atlas'
import { home } from './village'
import { alpine } from './alpine'
import { city } from './city'
import { post } from './post'
import { library } from './library'

export const worlds = [
  {
    name: 'Tidehaven',
    note: '海风与灯塔',
    action: '探索家园',
    build: home,
    angle: 0.43,
    scale: 1.285,
  },
  {
    name: 'Frostpeak',
    note: '冰川与湖泊',
    action: '切换取景',
    build: alpine,
    angle: 0.465,
    scale: 1.166,
  },
  {
    name: 'Prism City',
    note: '棱镜光路',
    action: '切换输入',
    build: city,
    angle: 0.37,
    scale: 1.119,
  },
  {
    name: 'Cloudpost',
    note: '云端纸坊',
    action: '拓印叶片',
    build: post,
    angle: 0.393,
    scale: 1.215,
  },
  {
    name: 'Astrarium',
    note: '海岸天文台',
    action: '转动星仪',
    build: library,
    angle: 0.416,
    scale: 1.112,
  },
]
export function createWorld(i: number) {
  const w = new Globe(i)
  worlds[i].build(w)
  if (i === 1) drift(w, vec(), 'snow', 364)
  if (i === 3) drift(w, vec(), 'petals', 112)
  if (i === 4) drift(w, vec(), 'embers', 84)
  return w.finish()
}
