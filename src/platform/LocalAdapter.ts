import type { AdResult, PlatformAdapter } from './PlatformAdapter.ts'

export class LocalAdapter implements PlatformAdapter {
  readonly supportsAds = false

  async init() {}
  gameplayStart() {}
  gameplayStop() {}

  async showRewardedAd(_placement: string): Promise<AdResult> {
    return 'unavailable'
  }
}
