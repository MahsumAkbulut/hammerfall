const worldCount = 100

export const balance = {
  power: { start: 30, step: 12, milestone: 3 },
  incomePercent: { start: 100, step: 7, milestone: 5 },
  wings: { start: 1, step: 1, levels: 100 },
  durability: { start: 10, step: 2 },
  reward: { start: 3, step: 0.5 },
  checkpointRewards: [10, 20, 35],
  campaign: {
    worlds: worldCount,
    initialBoxes: 12,
    finalBoxes: 54,
    distance: { start: 12, linear: 3, quadratic: 0.0705 },
    rewardRowCap: 16,
    // Targets at the ends of each difficulty band. Interpolate between them.
    bands: [
      { level: 1, resistance: 27, traps: 5, interval: 0.9, rewardScale: 1 },
      { level: 5, resistance: 72, traps: 7, interval: 0.87, rewardScale: 1.25 },
      { level: 10, resistance: 135, traps: 8, interval: 0.84, rewardScale: 1.6 },
      { level: 20, resistance: 260, traps: 10, interval: 0.8, rewardScale: 2.35 },
      { level: 35, resistance: 450, traps: 13, interval: 0.76, rewardScale: 4 },
      { level: 50, resistance: 640, traps: 17, interval: 0.72, rewardScale: 6 },
      { level: worldCount, resistance: 1270, traps: 29, interval: 0.65, rewardScale: 12 },
    ],
    minimumInterval: 0.54,
    acceleration: 0.016,
  },
  quadraticPricingLevel: 20,
  upgrades: {
    power: { baseCost: 35, growth: 1.19 },
    income: { baseCost: 55, growth: 1.23 },
    wings: { baseCost: 30, growth: 1.18 },
  },
} as const

export type UpgradeKey = keyof typeof balance.upgrades

export const limits = {
  power: 100,
  income: 100,
  wings: balance.wings.levels,
} as const

export const boosts = ['shield', 'power', 'rush', 'magnet', 'slow'] as const
export type Boost = typeof boosts[number]
export const adLimits = { power: 3, income: 2, wings: 3 }
export const specialGlass = ['gem','magnet','bomb','ice','rainbow','vault','heart'] as const
export const boostPrice = (world: number) => 25 + world * 8
export const doubleRows = (world: number) => Math.floor(world / 20)
export function glassValues(world: number, wings: number, power: number) {
  const band = [10,25,50,75,100].findIndex(end => world <= end)
  return {
    gold: Math.round((5 + Math.floor(world / 3)) * (power >= 15 ? 1.1 : 1)),
    charge: Math.round([18,25,40,65,90][band] * (1 + Math.floor(wings / 10) * 0.02)),
    trap: Math.round([15,22,35,55,80][band] * (1 - Math.floor(wings / 20) * 0.02)),
  }
}

export const pairColors: Record<string,number> = {
  '5-4': 0xff571a, '9-8': 0x79faff, '6-15': 0xcb66ff, '13-13': 0x7785ff, '20-20': 0xffd338,
}
