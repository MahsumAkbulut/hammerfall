import { wingDesign } from '../config/wings.ts'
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
  return gallery(level, tiers, t.power, t.collection, hammerArt)
}

export function wingCollection(level: number) {
  return gallery(level, t.wingNames, t.wings, t.wingCollection, i => wingArt(unlockLevel(i)))
}

function gallery(level: number, names: readonly string[], stat: string, title: string, art: (index: number) => string) {
  const current = tierIndex(level)
  const next = names[current + 1]
  const cards = names.map((name, i) => {
    const locked = i > current
    const status = locked ? t.locked : i === current ? t.equipped : t.unlocked
    const threshold = stat + ' ' + unlockLevel(i)
    return `<li class="${locked ? 'locked' : 'owned'}" ${i === current ? 'aria-current="true"' : ''}
      aria-label="${name}, ${status}, ${threshold}">
      ${art(i)}
      <span class="ownership" aria-hidden="true">${locked ? icon('lock') : '✓'}</span>
      <span>${name}</span>
      <small>${i === current ? t.equipped : threshold}</small>
    </li>`
  })
  return `<div class="collection-summary">
    ${art(current)}
    <div>${names[current]} <small>${t.lv}${level}</small>
      <span>${next ? t.nextHammer + ' · ' + next + ' / ' + stat + ' ' + unlockLevel(current + 1) : t.finalTier}</span>
    </div>
    <div>${current + 1}/${names.length}<span>${t.unlocked}</span></div>
  </div>
  <ul class="gallery" tabindex="0" aria-label="${title}">${cards.join('')}</ul>`
}

export function wingArt(level: number) {
  const { feathers, color, trim } = wingDesign(level)
  const fan = feathers.map(points =>
    `<polygon points="${points.map(p => p.join(',')).join(' ')}" fill="${color}" stroke="${trim}" stroke-width=".07"/>`
  ).join('')
  return `<svg class="wing-art" viewBox="-1.8 -1.1 3.6 2.2" aria-hidden="true">
    <g transform="scale(1 -1)">${fan}</g><g transform="scale(-1 -1)">${fan}</g>
    <path d="M0 -.44L.33 0 0 .48 -.33 0Z" fill="#ffed76" stroke="#692253" stroke-width=".08"/>
  </svg>`
}
