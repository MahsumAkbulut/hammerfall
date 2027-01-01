import { worlds } from '../config/worldLevels'
import type { SaveData } from '../core/GameState'
import { en as t } from '../i18n/en'
import { paintPreview } from '../scene/Landscape'
import { skyTheme } from '../scene/SkyArt'
import { icon } from './icons'
import './level-select.css'

function levelCard(save: SaveData, level: number, metres: number) {
  const best = save.bestDepthByLevel[level] ?? 0
  const locked = level > save.highestUnlockedWorldLevel
  const current = level === save.currentWorldLevel
  const cleared = !locked && (best >= metres || level < save.highestUnlockedWorldLevel)
  const state = locked ? t.locked : cleared ? t.cleared : t.unlocked
  const progress = locked ? t.goal + ' ' + metres + ' m' : t.best + ' ' + best + ' / ' + metres + ' m'
  const { top, middle, haze } = skyTheme(level)
  return `<button data-action="world-${level}" ${locked ? 'disabled' : ''} ${current ? 'aria-current="step" autofocus' : ''}
    aria-label="${t.level} ${level}, ${state}, ${progress}">
    <span class="level-view" data-level="${level}" style="background:linear-gradient(${top},${middle},${haze})"></span>
    <span class="level-id">${level}</span>
    ${locked ? '<span class="level-lock">' + icon('lock') + '</span>' : cleared ? '<span class="level-done">✓</span>' : ''}
    <small>${locked ? icon('flag') : icon('trophy')}${locked ? '' : best + ' / '}${metres} m</small>
  </button>`
}

// Keep just the visible rows and one row on each side rasterised. The underlying
// sky gradient stays visible when rapidly scrolling past newly visible levels.
function previews(dialog: HTMLDialogElement, grid: HTMLElement) {
  const pending = new Set<HTMLElement>()
  let timer: number | undefined
  function paintSome() {
    timer = undefined
    if (!dialog.open || !grid.isConnected) return
    const start = performance.now()
    for (const view of pending) {
      pending.delete(view)
      const canvas = document.createElement('canvas')
      canvas.width = 216
      canvas.height = 144
      paintPreview(canvas, Number(view.dataset.level))
      view.append(canvas)
      if (performance.now() - start > 5) break
    }
    if (pending.size) timer = window.setTimeout(paintSome, 0)
  }
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const view = entry.target as HTMLElement
        if (entry.isIntersecting) {
          if (!view.childElementCount) pending.add(view)
        } else {
          pending.delete(view)
          view.replaceChildren()
        }
      }
      if (pending.size && timer === undefined) paintSome()
    },
    { root: grid, rootMargin: '130px 0px' },
  )
  grid.querySelectorAll('.level-view').forEach((view) => observer.observe(view))
  dialog.addEventListener(
    'close',
    () => {
      observer.disconnect()
      clearTimeout(timer)
      pending.clear()
      grid.replaceChildren()
    },
    { once: true },
  )
}

export function showLevels(dialog: HTMLDialogElement, save: SaveData) {
  const cards = worlds.map(({ level, metres }) => levelCard(save, level, metres)).join('')
  dialog.innerHTML = `<h1 id="title">${t.levels}</h1>
    <div class="level-summary">
      <span>${icon('flag')}${t.level} ${save.currentWorldLevel}</span>
      <span>${save.highestUnlockedWorldLevel} / ${worlds.length} ${t.unlocked}</span>
    </div>
    <div class="worlds" tabindex="0" role="group" aria-label="${t.levels}">${cards}</div>
    <button class="primary" data-action="close">${t.close}</button>`
  dialog.showModal()
  const grid = dialog.querySelector<HTMLElement>('.worlds')!
  const current = grid.querySelector<HTMLElement>('[aria-current]')!
  current.focus({ preventScroll: true })
  grid.scrollTop = current.offsetTop - (grid.clientHeight - current.offsetHeight) / 2
  previews(dialog, grid)
}
