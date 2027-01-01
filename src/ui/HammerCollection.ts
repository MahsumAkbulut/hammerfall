import { tierIndex, tiers, unlockLevel } from '../config/hammerTiers.ts'
import { en as t } from '../i18n/en.ts'
import { icon } from './icons.ts'

export function hammerArt(index: number) {
  const columns = 3
  const rows = Math.ceil(tiers.length / columns)
  const x = ((index % columns) * 100) / (columns - 1)
  const y = (Math.floor(index / columns) * 100) / (rows - 1)
  return `<span aria-hidden="true" class="hammer-art" style="background-size:${columns * 100}% ${rows * 100}%;background-position:${x}% ${y}%"></span>`
}

export function hammerCollection(level: number) {
  const current = tierIndex(level)
  const next = tiers[current + 1]
  const cards = tiers.map((name, i) => {
    const locked = i > current
    const status = locked ? t.locked : i === current ? t.equipped : t.unlocked
    const threshold = t.power + ' ' + unlockLevel(i)
    return `<li class="${locked ? 'locked' : 'owned'}" ${i === current ? 'aria-current="true"' : ''}
      aria-label="${name}, ${status}, ${threshold}">
      ${hammerArt(i)}
      <span class="ownership" aria-hidden="true">${locked ? icon('lock') : '✓'}</span>
      <span>${name}</span>
      <small>${i === current ? t.equipped : threshold}</small>
    </li>`
  })
  return `<div class="collection-summary">
    ${hammerArt(current)}
    <div>${tiers[current]} <small>${t.lv}${level}</small>
      <span>${next ? t.nextHammer + ' · ' + next + ' / ' + t.power + ' ' + unlockLevel(current + 1) : t.finalTier}</span>
    </div>
    <div>${current + 1}/${tiers.length}<span>${t.unlocked}</span></div>
  </div>
  <ul class="gallery" tabindex="0" aria-label="${t.collection}">${cards.join('')}</ul>`
}
