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
import { adLimits } from '../config/balance.ts'

const today = () => new Date().toISOString().slice(0, 10)
export function remainingAds(save: SaveData, key: UpgradeKey) {
  return adLimits[key] - (save.adDay === today() ? save.adUses?.[key] ?? 0 : 0)
}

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
      return await this.adapter.showRewardedAd(placement) === 'completed'
    } catch {
      return false
    } finally {
      this.pending = false
    }
  }

  async freeUpgrade(save: SaveData, key: UpgradeKey): Promise<SaveData> {
    if (cost(save, key) === null || remainingAds(save, key) <= 0) return save
    return this.request(`upgrade-${key}`, save, () => {
      const adDay = today()
      const uses = save.adDay === adDay ? save.adUses : {}
      return { ...upgrade(save, key, true), adDay, adUses: { ...uses, [key]: (uses?.[key] ?? 0) + 1 } }
    })
  }

  private async request(placement: string, save: SaveData, grant: () => SaveData) {
    return await this.watch(placement) ? grant() : save
  }
}
