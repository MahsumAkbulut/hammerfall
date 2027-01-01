import { balance } from '../config/balance.ts'
import { worlds, type Checkpoint } from '../config/worldLevels.ts'
import { incomePercent, stats } from './Economy.ts'
import type { SaveData } from './GameState.ts'
import type { JarKind } from './Lanes.ts'

export interface RoundResult {
  previousRoundId: string | null
  world: number
  broken: number
  momentum: number
  saved: number
  needed: number
  discount: number // basis points for the next glass
  carry: number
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

// Carry sub-unit savings forward. Every glass still costs at least one power.
export function hitCost(resistance: number, discount: number, carry: number) {
  return Math.max(1, resistance - Math.floor((resistance * discount + carry) / 10000))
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
  const config = balance.momentum
  const gain = config.gain + (save.momentumLevel - 1) * config.gainStep
  const cap = stats(save).momentum
  let momentum = 0
  let saved = 0
  let needed = 0
  let carry = 0
  let discount = 0
  const world = worlds[save.currentWorldLevel - 1]
  const { reward, goldLaneReward, chargePower, trapPenalty } = balance
  let remaining = power
  let broken = 0
  let base = 0
  let laneBonus = 0
  let shielded = false
  let blockedTrap = false

  while (broken < world.boxes && broken < kinds.length) {
    const resistance = resistanceAt(world.level, broken)
    needed = hitCost(resistance, discount, carry)
    if (remaining < needed) {
      momentum = Math.max(0, momentum - config.loss)
      discount = Math.round(cap * momentum * 100)
      break
    }
    carry = (carry + resistance * discount) % 10000
    remaining -= needed
    saved += resistance - needed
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
      if (!shielded) remaining = Math.max(0, remaining - trapPenalty)
      shielded = false
    }
    momentum = kind === 'trap' && !blockedTrap
      ? Math.max(0, momentum - config.loss)
      : Math.min(100, momentum + gain)
    discount = Math.round(cap * momentum * 100)
    broken++
  }

  const checkpoints = world.checkpoints.filter(
    (point) => broken >= point.depth && !save.claimedCheckpointIds.includes(point.id),
  )
  return {
    previousRoundId: save.lastSettledRoundId,
    world: world.level,
    broken,
    momentum,
    saved,
    needed,
    discount,
    carry,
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
