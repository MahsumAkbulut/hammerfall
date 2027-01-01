import {
  addReward,
  cost,
  upgrade,
  type RoundResult,
  type SaveData,
  type UpgradeKey,
} from '../core/GameState.ts'
import type { PlatformAdapter } from '../platform/PlatformAdapter.ts'

import { payout } from '../core/RoundResolver.ts'

export class RewardService {
  private readonly adapter: PlatformAdapter
  private pending = false
  private lastDouble: string | null = null

  private readonly onUnavailable?: () => void

  constructor(adapter: PlatformAdapter, onUnavailable?: () => void) {
    this.onUnavailable = onUnavailable
    this.adapter = adapter
  }

  async double(save: SaveData, round: RoundResult, id: string): Promise<SaveData> {
    const eligible = () =>
      id && id === save.lastSettledRoundId && id !== save.lastBonusRoundId && id !== this.lastDouble
    if (!eligible() || !Number.isSafeInteger(payout(round)) || payout(round) <= 0) return save
    const amount = payout(round) - (save.chestAd === id ? round.chest : 0)
    return this.request('double', save, () => {
      if (!eligible()) return save
      this.lastDouble = id
      return { ...save, coins: addReward(save.coins, amount), lastBonusRoundId: id }
    })
  }

  async triple(save: SaveData, round: RoundResult, id: string) {
    if (!id || id !== save.lastSettledRoundId || save.chestAd === id || !round.chest) return save
    const bonus = round.chest * (save.lastBonusRoundId === id ? 1 : 2)
    return this.request('chest', save, () => ({ ...save, chestAd: id, coins: addReward(save.coins, bonus) }))
  }

  async watch(placement: string) {
    if (this.pending || !this.adapter.supportsAds) return false
    this.pending = true
    try {
      const result = await this.adapter.showRewardedAd(placement)
      if (result === 'error' || result === 'unavailable') this.onUnavailable?.()
      return result === 'completed'
    } catch {
      this.onUnavailable?.()
      return false
    } finally {
      this.pending = false
    }
  }

  async freeUpgrade(save: SaveData, key: UpgradeKey): Promise<SaveData> {
    if (cost(save, key) === null) return save
    return this.request(`upgrade-${key}`, save, () => upgrade(save, key, true))
  }

  private async request(placement: string, save: SaveData, grant: () => SaveData) {
    return await this.watch(placement) ? grant() : save
  }
}
