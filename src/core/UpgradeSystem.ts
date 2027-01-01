import { balance, limits, type UpgradeKey } from '../config/balance.ts'
import type { SaveData } from './GameState.ts'

export function cost(save: SaveData, key: UpgradeKey): number | null {
  const level = save[`${key}Level`]
  if (!Number.isInteger(level) || level < 1 || level >= limits[key]) return null
  const { baseCost, growth } = balance.upgrades[key]
  // Start with exponential prices, then grow with the product of power and income.
  const pivot = key === 'critical' ? limits.critical : balance.quadraticPricingLevel
  if (level <= pivot) return Math.ceil(baseCost * growth ** (level - 1))
  return Math.ceil(baseCost * growth ** (pivot - 1) * (level / pivot) ** 2)
}

export function upgrade(save: SaveData, key: UpgradeKey, free = false): SaveData {
  const price = cost(save, key)
  if (price === null) return save
  const debit = free ? 0 : price
  if (!Number.isSafeInteger(save.coins) || save.coins < debit) return save
  const field = `${key}Level` as const
  return { ...save, coins: save.coins - debit, [field]: save[field] + 1 }
}
