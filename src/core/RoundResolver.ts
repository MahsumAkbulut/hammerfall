import { balance, glassValues, type Boost } from '../config/balance.ts'
import { worlds, type Checkpoint } from '../config/worldLevels.ts'
import { incomePercent, stats } from './Economy.ts'
import type { SaveData } from './GameState.ts'
import type { JarKind } from './Lanes.ts'

export interface RoundResult {
  trapLoss: number
  combo: number
  perfect: number
  chest: number
  gems: number
  slow: boolean
  extra: number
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
  boost?: Boost,
  reviveAt = -1,
): RoundResult {
  let needed = 0
  const world = worlds[save.currentWorldLevel - 1]
  const { reward } = balance
  const hammer = save.powerLevel
  const values = glassValues(world.level, save.wingsLevel, hammer)
  let gems = 0, extra = 0, streak = 0, combo = 1, traps = 0
  let magnet = boost === 'magnet' ? 8 : 0
  let ice = boost === 'slow' ? 6 : 0
  let life = hammer >= 85
  let key = false
  let remaining = power
  let broken = 0
  let base = 0
  let laneBonus = 0
  let shielded = boost === 'shield' || save.wingsLevel === 100
  let blockedTrap = false
  let previousDamage = false
  let trapLoss = 0, damaged = false

  while (broken < world.boxes && broken < kinds.length) {
    const resistance = resistanceAt(world.level, broken)
    needed = resistance
    if (broken === reviveAt) {
      remaining += Math.ceil(power * 0.3)
      shielded = true
      previousDamage = false
    }
    if (remaining < needed && life && remaining > 0) {
      remaining += Math.ceil(power * 0.1)
      life = false
    }
    if (remaining < needed) break
    remaining -= needed
    const kind = kinds[broken]
    blockedTrap = kind === 'trap' && shielded
    const row = Math.min(broken, balance.campaign.rewardRowCap)
    const value = Math.round((reward.start + reward.step * row) * world.rewardScale)
    if (magnet > 0) { extra += values.gold; magnet-- }
    if (ice > 0) ice--
    if (kind === 'trap') {
      traps++
      streak = 0
      if (!shielded) {
        const penalty = !damaged && save.wingsLevel >= 50 ? Math.round(values.trap * 0.75) : values.trap
        trapLoss = previousDamage ? remaining : Math.min(remaining, penalty)
        remaining -= trapLoss
        damaged = true
      }
      shielded = false
    } else {
      streak++
      if (kind === 'coins' || kind === 'gold') base += value
      if (kind === 'gold') laneBonus += values.gold
      if (kind === 'charge') remaining += values.charge
      if (kind === 'shield') shielded = true
      if (kind === 'gem') gems++
      if (kind === 'magnet') magnet = 4
      if (kind === 'bomb') extra += 2 * value
      if (kind === 'ice') ice = 3
      if (kind === 'rainbow') extra += 5 * value
      if (kind === 'heart') life = true
      if (kind === 'vault' && key) { extra += 10 * value; key = false }
      if (kind === 'gold') key = true
      if (hammer >= 25 && (broken + 1) % 10 === 0) extra += value
      if (hammer >= 30 && kind === 'empty') extra += values.gold
      if (hammer >= 65 && (broken + 1) % 7 === 0) extra += value
    }
    combo = streak >= 20 ? 2 : streak >= 15 ? 1.75 : streak >= 10 ? 1.5 : streak >= 5 ? 1.25 : streak >= 3 ? 1.1 : 1
    if (kind === 'coins' || kind === 'gold') extra += Math.round(value * (combo - 1))
    previousDamage = kind === 'trap' && !blockedTrap
    broken++
  }

  const checkpoints = world.checkpoints.filter(
    (point) => broken >= point.depth && !save.claimedCheckpointIds.includes(point.id),
  )
  const normal = Math.floor(base * incomePercent(save.incomeLevel) * (boost === 'rush' ? 1.5 : 1) / 100)
  const completed = broken === world.boxes
  const first = checkpoints.some(c => c.depth === world.boxes)
  const chest = completed && first && world.level % 5 === 0 ? Math.round(50 * world.rewardScale) * (hammer === 100 ? 2 : 1) : 0
  return {
    trapLoss, combo, extra, gems, chest, perfect: completed && traps === 0 ? Math.floor(normal / 2) : 0,
    slow: ice > 0 || (hammer >= 45 && broken % 10 === 0),
    previousRoundId: save.lastSettledRoundId,
    world: world.level,
    broken,
    needed,
    power,
    remaining,
    normal,
    bonus: checkpoints.reduce((sum, point) => sum + point.bonus, 0),
    laneBonus,
    shielded,
    blockedTrap,
    checkpoints,
    completed: broken === world.boxes,
  }
}

export function payout(r: RoundResult) {
  return r.normal + r.bonus + r.laneBonus + r.extra + r.perfect + r.chest
}
