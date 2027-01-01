import { doubleRows, specialGlass } from "../config/balance.ts"
import { worlds } from '../config/worldLevels.ts'
import type { SaveData } from './GameState.ts'

export type BasicJar = 'coins' | 'empty' | 'gold' | 'trap' | 'charge' | 'shield'

export type JarKind = BasicJar | typeof specialGlass[number]
const safe: JarKind[] = ['empty', 'shield', 'charge', 'empty']

export function jarLayout(save: SaveData): JarKind[][] {
  const world = worlds[save.currentWorldLevel - 1]
  const tutorial = world.level === 1 && save.totalRounds === 0
  // The scene and resolver can rebuild the same layout without touching the critical roll.
  let seed = Math.imul(save.totalRounds, 2654435761) ^ world.level
  function next() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 2 ** 32
  }

  // Three center traps defeat even a shielded strike before the finish.
  const start = 2 + Math.floor(next() * (world.boxes - 5))
  const specials: JarKind[] = ['shield', 'charge', 'empty']
  for (let i = 3; i < world.traps - Number(tutorial); i++) specials.push('trap')
  const fixedRows = tutorial ? 5 : 4
  while (specials.length < world.boxes - fixedRows) {
    specials.push(safe[Math.floor(next() * safe.length)])
  }
  for (let i = specials.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1))
    ;[specials[i], specials[j]] = [specials[j], specials[i]]
  }

  let remainingTraps = world.traps - 3 - Number(tutorial)
  let doubles = doubleRows(world.level)
  let rare = 0
  const unlocked = Math.min(specialGlass.length, Math.floor(world.level / 10) - Number(world.level >= 40))
  return Array.from({ length: world.boxes }, (_, row): JarKind[] => {
    if (row === 0) return ['gold', 'coins', tutorial ? 'trap' : 'empty']
    if (tutorial && row === 1) return ['empty', 'charge', 'gold']
    if (row >= start && row < start + 3) {
      return next() < 0.5 ? ['gold', 'trap', 'coins'] : ['coins', 'trap', 'gold']
    }

    // A paying jar is always reachable with one move.
    const special = specials.pop()!
    if (special === 'trap' && doubles > 0 && next() < doubles / remainingTraps--) {
      doubles--
      return ["trap","gold","trap"]
    }
    if (unlocked && special !== "trap" && (rare === 0 || next() < 0.4)) {
      const rareKind = specialGlass[(save.totalRounds % unlocked + rare++) % unlocked]
      return next() < 0.5 ? [rareKind,"coins",special] : [special,"coins",rareKind]
    }
    const lanes: JarKind[] = next() < 0.45 ? ['gold', special, 'coins'] : ['gold', 'coins', special]
    return next() < 0.5 ? lanes : lanes.reverse()
  })
}

export function impactKind(kind: JarKind): BasicJar {
  return specialGlass.includes(kind as typeof specialGlass[number]) ? 'gold' : kind as BasicJar
}
