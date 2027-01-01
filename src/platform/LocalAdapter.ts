import { en } from '../i18n/en.ts'
import type { AdResult, PlatformAdapter } from './PlatformAdapter.ts'

export class LocalAdapter implements PlatformAdapter {
  readonly previewAds = true
  readonly supportsAds: boolean
  constructor(preview = false) { this.supportsAds = preview }

  async init() {}
  gameplayStart() {}
  gameplayStop() {}

  async showRewardedAd(_placement: string): Promise<AdResult> {
    if (!this.supportsAds) return 'unavailable'
    const preview = document.createElement('dialog')
    preview.className = 'reward-preview'
    preview.setAttribute('aria-labelledby', 'preview-title')
    preview.innerHTML = `<form method="dialog">
      <h1 id="preview-title">${en.rewardTitle}</h1><p>${en.testReward}</p>
      <button class="primary" value="apply">${en.applyReward}</button>
      <button class="skip-preview" value="skip">${en.close}</button>
    </form>`
    document.body.append(preview)
    try {
      preview.showModal()
      return await new Promise<AdResult>(resolve => {
        preview.querySelector('form')!.onsubmit = event => {
          event.preventDefault()
          const apply = event.submitter?.getAttribute('value') === 'apply'
          preview.close()
          resolve(apply ? 'completed' : 'cancelled')
        }
        preview.oncancel = () => resolve('cancelled')
      })
    } finally {
      preview.remove()
    }
  }
}
