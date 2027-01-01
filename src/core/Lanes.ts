import { balance } from '../config/balance.ts'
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

  // Shuffle an exact budget of trap rows. The tutorial already places its one trap.
  const specials: JarKind[] = []
  for (let row = tutorial ? 2 : 0; row < world.boxes; row++) {
    specials.push(row < world.traps ? 'trap' : safe[row % safe.length])
  }
  for (let i = specials.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1))
    ;[specials[i], specials[j]] = [specials[j], specials[i]]
  }

  return Array.from({ length: world.boxes }, (_, row): JarKind[] => {
    if (tutorial && row === 0) return ['gold', 'coins', 'trap']
    if (tutorial && row === 1) return ['empty', 'charge', 'gold']

    // Every later row pays in the center or on both sides, always within a single step.
    const special = specials.pop()!
    const canCenter = special !== 'trap' || world.level > balance.campaign.centerTrapAfter
    const lanes: JarKind[] = ['gold', 'coins', special]
    if (row > 0 && canCenter && next() < 0.55) {
      lanes[1] = special
      lanes[2] = 'coins'
    } else if (row > 0 && next() < 0.5) {
      const other = safe[Math.floor(next() * safe.length)]
      lanes[0] = other === special ? 'coins' : other
      if (next() < 0.5) lanes[1] = 'gold'
    }
    return next() < 0.5 ? lanes : lanes.reverse()
  })
}
