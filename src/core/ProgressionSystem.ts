import { metresAt, worlds } from '../config/worldLevels.ts'
import { addReward } from './Economy.ts'
import type { SaveData } from './GameState.ts'
import type { RoundResult } from './RoundResolver.ts'

export function settleRound(save: SaveData, result: RoundResult, id: string): SaveData {
  if (!id || id === save.lastSettledRoundId || result.previousRoundId !== save.lastSettledRoundId)
    return save
  if (result.world !== save.currentWorldLevel) return save

  const { world, broken, completed, checkpoints } = result
  const next = completed ? Math.min(world + 1, worlds.length) : world
  const best = Math.max(save.bestDepthByLevel[world] ?? 0, metresAt(world, broken))
  return {
    ...save,
    coins: addReward(save.coins, result.normal + result.bonus + result.laneBonus),
    totalRounds: addReward(save.totalRounds, 1),
    totalGlassBroken: addReward(save.totalGlassBroken, broken),
    currentWorldLevel: next,
    highestUnlockedWorldLevel: Math.max(save.highestUnlockedWorldLevel, next),
    bestDepthByLevel: { ...save.bestDepthByLevel, [world]: best },
    claimedCheckpointIds: [...save.claimedCheckpointIds, ...checkpoints.map((point) => point.id)],
    lastSettledRoundId: id,
  }
}
