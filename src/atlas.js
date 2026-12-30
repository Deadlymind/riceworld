import { random, terrain } from './terrain.js'
import {t,invented} from './i18n.js'
import {starts,ends} from './names.js'

export function atlas(state) {
  const terrainData = terrain(state.points, state.width, state.height)
  const {w,h,z,seed} = terrainData
  const rng = random(seed)
  const choose = words => words[Math.floor(words.length*rng())]
  const name = () => choose(starts) + choose(ends)
  const defaultTitle = t('title',{name:name()}), generated = new Set()
  const title = state.title?.trim() || defaultTitle
  const towns = [], locations = []
  const yOf = i => Math.floor(i/w)
  for (let i=0; i<z.length; ++i) {
    const x=i%w, y=yOf(i)
    if (z[i]<=.02 || x<32 || x>w-32 || y<38 || y>h-26) continue
    if ((x>w-72 && y<78) || (x<72 && y>h-72)) continue
    locations.push({x,y,cost:Math.abs(z[i]-.29)+rng()*.48})
  }
  // Prefer low ground, then spread the towns across the world.
  const gap = Math.min(w,h)*.24
  for (let t=0; t<Math.min(6, Math.ceil(state.points.length/30)); ++t) {
    let best=Infinity, point
    for (const p of locations) {
      let distance=1000
      for (const town of towns) distance=Math.min(distance, Math.hypot((town.x-p.x)*.85,town.y-p.y))
      if (distance<gap*.85) continue
      const score=p.cost - Math.min(distance,gap*2)*.012
      if (score<best) {point=p; best=score}
    }
    if (!point) break
    let label=name()
    while (generated.has(label)) label=name()
    generated.add(label)
    towns.push({...point, label:state.names[t]?.trim() || invented(label)})
  }
  if (!towns.length && state.points.length) {
    const peak = z.indexOf(z.reduce((max,v)=>Math.max(max,v),-1))
    if (z[peak]>0) towns.push({x:peak%w,y:yOf(peak),label:state.names[0]?.trim() || invented(name())})
  }
  return {...terrainData, towns, title}
}
