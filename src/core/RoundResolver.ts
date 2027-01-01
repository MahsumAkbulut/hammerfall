import { balance } from '../config/balance.ts'
import { worlds, type Checkpoint } from '../config/worldLevels.ts'
import { incomePercent, stats } from './Economy.ts'
import type { SaveData } from './GameState.ts'
import type { JarKind } from './Lanes.ts'

export interface RoundResult {
  previousRoundId: string | null
  world: number
  broken: number
  needed: number
  power: number
  remaining: number
  normal: number
  bonus: number
  laneBonus: number
  shielded?: boolean
  blockedTrap?: boolean
  checkpoints: Checkpoint[]
  completed: boolean
}

export function resistanceAt(world: number, index: number) {
  return worlds[world - 1].resistance[index]
}

export function startStrike(save: SaveData) {
  return { power: stats(save).power, world: save.currentWorldLevel }
}

export function resolveRound(save: SaveData): RoundResult {
  const { power, world } = startStrike(save)
  return resolvePath(save, power, Array<JarKind>(worlds[world - 1].boxes).fill('coins'))
}

export function resolvePath(
  save: SaveData,
  power: number,
  kinds: JarKind[],
): RoundResult {
  let needed = 0
  const world = worlds[save.currentWorldLevel - 1]
  const { reward, goldLaneReward, chargePower, trapPenalty } = balance
  let remaining = power
  let broken = 0
  let base = 0
  let laneBonus = 0
  let shielded = false
  let blockedTrap = false
  let previousDamage = false

  while (broken < world.boxes && broken < kinds.length) {
    const resistance = resistanceAt(world.level, broken)
    needed = resistance
    if (remaining < needed) break
    remaining -= needed
    const kind = kinds[broken]
    blockedTrap = kind === 'trap' && shielded
    if (kind === 'coins' || kind === 'gold') {
      const row = Math.min(broken, balance.campaign.rewardRowCap)
      base += Math.round((reward.start + reward.step * row) * world.rewardScale)
      if (kind === 'gold') laneBonus += goldLaneReward
    } else if (kind === 'charge') {
      remaining += chargePower
    } else if (kind === 'shield') {
      shielded = true
    } else if (kind === 'trap') {
      if (!shielded) remaining = previousDamage ? 0 : Math.max(0, remaining - trapPenalty)
      shielded = false
    }
    previousDamage = kind === 'trap' && !blockedTrap
    broken++
  }

  const checkpoints = world.checkpoints.filter(
    (point) => broken >= point.depth && !save.claimedCheckpointIds.includes(point.id),
  )
  return {
    previousRoundId: save.lastSettledRoundId,
    world: world.level,
    broken,
    needed,
    power,
    remaining,
    normal: Math.floor((base * incomePercent(save.incomeLevel)) / 100),
    bonus: checkpoints.reduce((sum, point) => sum + point.bonus, 0),
    laneBonus,
    shielded,
    blockedTrap,
    checkpoints,
    completed: broken === world.boxes,
  }
}
