import {
  addReward,
  cost,
  upgrade,
  type RoundResult,
  type SaveData,
  type UpgradeKey,
} from '../core/GameState.ts'
import type { PlatformAdapter } from '../platform/PlatformAdapter.ts'

export class RewardService {
  private readonly adapter: PlatformAdapter
  private pending = false
  private lastDouble: string | null = null

  constructor(adapter: PlatformAdapter) {
    this.adapter = adapter
  }

  async double(save: SaveData, round: RoundResult, id: string): Promise<SaveData> {
    const eligible = () =>
      id && id === save.lastSettledRoundId && id !== save.lastBonusRoundId && id !== this.lastDouble
    if (!eligible() || !Number.isSafeInteger(round.normal) || round.normal <= 0) return save
    const amount = round.normal
    return this.request('double', save, () => {
      if (!eligible()) return save
      this.lastDouble = id
      return { ...save, coins: addReward(save.coins, amount), lastBonusRoundId: id }
    })
  }

  async freeUpgrade(save: SaveData, key: UpgradeKey): Promise<SaveData> {
    if (cost(save, key) === null) return save
    return this.request(`upgrade-${key}`, save, () => upgrade(save, key, true))
  }

  private async request(placement: string, save: SaveData, grant: () => SaveData) {
    if (this.pending || !this.adapter.supportsAds) return save
    this.pending = true
    try {
      const status = await this.adapter.showRewardedAd(placement)
      return status === 'completed' ? grant() : save
    } catch {
      return save
    } finally {
      this.pending = false
    }
  }
}
