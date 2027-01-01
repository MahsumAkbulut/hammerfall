import type { AdResult, PlatformAdapter } from './PlatformAdapter.ts'

interface Playables {
  ads?: {
    requestRewardedAd?(rewardId: string): Promise<boolean>
  }
  game: {
    firstFrameReady(): void
    gameReady(): void
    loadData(): Promise<string | null>
    saveData(data: string): Promise<void>
  }
  system: {
    isAudioEnabled(): boolean
    onAudioEnabledChange(listener: (enabled: boolean) => void): void
    onPause(listener: () => void): void
    onResume(listener: () => void): void
  }
}

declare global {
  interface Window { ytgame?: Playables }
}

export class YouTubeAdapter implements PlatformAdapter {
  get supportsAds() {
    return typeof this.sdk?.ads?.requestRewardedAd === 'function'
  }
  paused = false
  audioEnabled = false
  onChange?: () => void
  private data: string | null = null
  private writable = false
  private pending = Promise.resolve()
  private sdk = window.ytgame

  async init() {
    if (!this.sdk) return
    const { system, game } = this.sdk
    system.onPause(() => { this.paused = true; this.onChange?.() })
    system.onResume(() => { this.paused = false; this.onChange?.() })
    system.onAudioEnabledChange(enabled => {
      this.audioEnabled = enabled
      this.onChange?.()
    })
    this.audioEnabled = system.isAudioEnabled()
    game.firstFrameReady()
    let timeout: ReturnType<typeof setTimeout> | undefined
    try {
      this.data = await Promise.race([
        game.loadData(),
        new Promise<never>((_, reject) => { timeout = setTimeout(reject, 5000) }),
      ])
      this.writable = true
    } catch {
      // Never overwrite a remote save that could not be read.
      this.writable = false
    } finally {
      clearTimeout(timeout)
    }
  }

  readonly store = {
    getItem: () => {
      if (!this.writable) throw new Error('Cloud save unavailable')
      return this.data
    },
    setItem: (_key: string, data: string) => {
      const game = this.sdk?.game
      if (!game || !this.writable) throw new Error('Cloud save unavailable')
      this.data = data
      this.pending = this.pending.then(async () => {
        if (this.data === data) await game.saveData(data)
      }).catch(() => {
        this.saveFailed?.()
      })
    },
  }

  saveFailed?: () => void
  ready() { this.sdk?.game.gameReady() }
  gameplayStart() {}
  gameplayStop() {}
  async showRewardedAd(placement: string): Promise<AdResult> {
    const ads = this.sdk?.ads
    if (!ads?.requestRewardedAd) return 'unavailable'
    try {
      const earned = await ads.requestRewardedAd(placement)
      if (earned === true) return 'completed'
      return earned === false ? 'cancelled' : 'unavailable'
    } catch {
      return 'error'
    }
  }
}
