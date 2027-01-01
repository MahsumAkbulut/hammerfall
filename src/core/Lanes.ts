import { worlds } from '../config/worldLevels.ts'
import type { SaveData } from './GameState.ts'

export type JarKind = 'coins' | 'empty' | 'gold' | 'trap' | 'charge' | 'shield'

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

  return Array.from({ length: world.boxes }, (_, row): JarKind[] => {
    if (row === 0) return ['gold', 'coins', tutorial ? 'trap' : 'empty']
    if (tutorial && row === 1) return ['empty', 'charge', 'gold']
    if (row >= start && row < start + 3) {
      return next() < 0.5 ? ['gold', 'trap', 'coins'] : ['coins', 'trap', 'gold']
    }

    // A paying jar is always reachable with one move.
    const special = specials.pop()!
    const lanes: JarKind[] = next() < 0.45 ? ['gold', special, 'coins'] : ['gold', 'coins', special]
    return next() < 0.5 ? lanes : lanes.reverse()
  })
}
