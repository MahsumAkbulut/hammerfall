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
  const { power, momentum } = balance
  return {
    power: statValue(save.powerLevel, power),
    income: incomePercent(save.incomeLevel) / 100,
    momentum: (momentum.start + (save.momentumLevel - 1) * momentum.step) / 100,
  }
}
