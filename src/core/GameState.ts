export interface SaveData {
  version: number
  chestAd?: string
  gems?: number
  runs?: Record<number, { attempts: number; wins: number }>
  adDay?: string
  adUses?: Partial<Record<import("../config/balance.ts").UpgradeKey, number>>
  coins: number
  powerLevel: number
  incomeLevel: number
  wingsLevel: number
  totalRounds: number
  totalGlassBroken: number
  currentWorldLevel: number
  highestUnlockedWorldLevel: number
  bestDepthByLevel: Record<string, number>
  claimedCheckpointIds: string[]
  lastSettledRoundId: string | null
  lastBonusRoundId: string | null
  soundEnabled: boolean
  musicEnabled: boolean
  lowGraphics: boolean
}

export function defaultSave(): SaveData {
  return {
    version: 2,
    coins: 0,
    powerLevel: 1,
    incomeLevel: 1,
    wingsLevel: 1,
    totalRounds: 0,
    totalGlassBroken: 0,
    currentWorldLevel: 1,
    highestUnlockedWorldLevel: 1,
    bestDepthByLevel: {},
    claimedCheckpointIds: [],
    lastSettledRoundId: null,
    lastBonusRoundId: null,
    soundEnabled: true,
    musicEnabled: true,
    lowGraphics: false,
  }
}

export { limits, type UpgradeKey } from '../config/balance.ts'
export { worlds, type Checkpoint } from '../config/worldLevels.ts'
export { tiers, tierIndex } from '../config/hammerTiers.ts'
export { stats, addReward } from './Economy.ts'
export { cost, upgrade } from './UpgradeSystem.ts'
export { settleRound } from './ProgressionSystem.ts'
export { resolveRound, type RoundResult } from './RoundResolver.ts'
