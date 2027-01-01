import { en } from '../i18n/en.ts'
import type { AdResult, PlatformAdapter } from './PlatformAdapter.ts'

export class LocalAdapter implements PlatformAdapter {
  readonly supportsAds: boolean
  constructor(preview = false) { this.supportsAds = preview }

  async init() {}
  gameplayStart() {}
  gameplayStop() {}

  async showRewardedAd(_placement: string): Promise<AdResult> {
    if (!this.supportsAds) return 'unavailable'
    return window.confirm(en.testReward) ? 'completed' : 'cancelled'
  }
}
