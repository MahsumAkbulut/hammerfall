export type AdResult = 'completed' | 'cancelled' | 'unavailable' | 'error'

export interface PlatformAdapter {
  readonly supportsAds: boolean
  init(): Promise<void>
  gameplayStart(): void
  gameplayStop(): void
  showRewardedAd(placement: string): Promise<AdResult>
}
