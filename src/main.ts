import '@fontsource/lilita-one/latin-400.css'
import './style.css'
import { Game } from './core/Game'
import { LocalAdapter } from './platform/LocalAdapter'
import { en } from './i18n/en'

import { YouTubeAdapter } from './platform/YouTubeAdapter'
const intro = document.getElementById('intro')!
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const ident = new Promise(resolve => setTimeout(resolve, reduced ? 0 : 1650))

async function start() {
  const youtube = import.meta.env.MODE === 'youtube'
  const platform = youtube ? new YouTubeAdapter() : new LocalAdapter(true)
  if (youtube) {
    document.querySelector('main')!.textContent = 'Hammer Fall'
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  }
  await platform.init()
  const play = document.querySelector<HTMLCanvasElement>('#play')!
  if (!play.getContext('webgl2', { alpha: true, antialias: true })) {
    intro.remove()
    document.querySelector('main')!.textContent = en.error
    return
  }
  await ident
  new Game(platform).start()
  if (!reduced) {
    await intro.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(1.08)' }],
      { duration: 320, easing: 'ease-in', fill: 'forwards' }).finished
  }
  intro.remove()
}
void start().catch(error => {
  intro.remove()
  document.querySelector('main')!.textContent = en.error
  console.error(error)
})
