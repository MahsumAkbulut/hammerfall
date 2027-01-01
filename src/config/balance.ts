const worldCount = 100

export const balance = {
  power: { start: 30, step: 12, milestone: 3 },
  incomePercent: { start: 100, step: 20, milestone: 10 },
  criticalPerThousand: { start: 50, step: 15, max: 400 },
  criticalMultiplier: 2,
  durability: { start: 10, step: 2 },
  reward: { start: 3, step: 0.5 },
  checkpointRewards: [10, 20, 35],
  goldLaneReward: 5,
  chargePower: 18,
  trapPenalty: 15,
  campaign: {
    worlds: worldCount,
    // Keep the original row counts, so saved metres and checkpoint ids stay valid.
    firstDepthIncreaseAfter: 5,
    initialBoxes: 12,
    finalBoxes: 18,
    // Targets at the ends of each difficulty band. Interpolate between them.
    bands: [
      { level: 1, resistance: 15, traps: 1, interval: 0.9, rewardScale: 1 },
      { level: 5, resistance: 30, traps: 1, interval: 0.87, rewardScale: 1.25 },
      { level: 10, resistance: 66, traps: 2, interval: 0.84, rewardScale: 1.6 },
      { level: 20, resistance: 174, traps: 4, interval: 0.8, rewardScale: 2.35 },
      { level: 35, resistance: 354, traps: 6, interval: 0.76, rewardScale: 4 },
      { level: 50, resistance: 546, traps: 8, interval: 0.72, rewardScale: 6 },
      { level: worldCount, resistance: 1200, traps: 12, interval: 0.65, rewardScale: 12 },
    ],
    centerTrapAfter: 10,
    minimumInterval: 0.54,
    acceleration: 0.016,
  },
  quadraticPricingLevel: 20,
  upgrades: {
    power: { baseCost: 35, growth: 1.19 },
    income: { baseCost: 45, growth: 1.21 },
    critical: { baseCost: 55, growth: 1.23 },
  },
} as const

export type UpgradeKey = keyof typeof balance.upgrades

const chance = balance.criticalPerThousand
export const limits = {
  power: 100,
  income: 100,
  critical: 1 + Math.ceil((chance.max - chance.start) / chance.step),
} as const
