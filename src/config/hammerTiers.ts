export const tiers = [
  'Wood',
  'Stone',
  'Iron',
  'Gold',
  'Crystal',
  'Lava',
  'Galaxy',
  'Jade',
  'Ruby',
  'Frost',
  'Solar',
  'Onyx',
  'Coral',
  'Storm',
  'Venom',
  'Pearl',
  'Nova',
  'Phoenix',
  'Aurora',
  'Eclipse',
  'Titan',
] as const
export const upgradesPerTier = 5

export function tierIndex(powerLevel: number) {
  return Math.min(tiers.length - 1, Math.floor(powerLevel / upgradesPerTier))
}

export function unlockLevel(index: number) {
  return Math.max(1, index * upgradesPerTier)
}

export function upgradeStep(level: number) {
  return ((level - 1) % upgradesPerTier) + 1
}

export function evolution(powerLevel: number) {
  const next = tiers[tierIndex(powerLevel) + 1]
  const filled = upgradeStep(powerLevel)
  return { filled, next }
}
