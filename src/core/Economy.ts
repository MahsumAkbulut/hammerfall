import { balance } from '../config/balance.ts'
import { upgradesPerTier } from '../config/hammerTiers.ts'
import type { SaveData } from './GameState.ts'

export function addReward(balance: number, amount: number) {
  if (!Number.isSafeInteger(amount) || amount < 0) return balance
  return Math.min(Number.MAX_SAFE_INTEGER, balance + amount)
}

function statValue(level: number, stat: typeof balance.power | typeof balance.incomePercent) {
  return stat.start + (level - 1) * stat.step + Math.floor(level / upgradesPerTier) * stat.milestone
}

export function incomePercent(level: number) {
  return statValue(level, balance.incomePercent)
}

export function stats(save: SaveData) {
  const { power, criticalPerThousand } = balance
  const chance = criticalPerThousand.start + (save.criticalLevel - 1) * criticalPerThousand.step
  return {
    power: statValue(save.powerLevel, power),
    income: incomePercent(save.incomeLevel) / 100,
    critical: Math.min(criticalPerThousand.max, chance) / 1000,
  }
}
