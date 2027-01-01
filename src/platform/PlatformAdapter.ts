export type AdResult = 'completed' | 'cancelled' | 'unavailable' | 'error'

export interface PlatformAdapter {
  readonly previewAds?: boolean
  readonly supportsAds: boolean
  readonly store?: Pick<Storage, "getItem" | "setItem">
  readonly paused?: boolean
  readonly audioEnabled?: boolean
  onChange?: () => void
  saveFailed?: () => void
  ready?(): void
  init(): Promise<void>
  gameplayStart(): void
  gameplayStop(): void
  showRewardedAd(placement: string): Promise<AdResult>
}
