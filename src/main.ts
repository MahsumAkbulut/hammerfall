import '@fontsource/lilita-one/latin-400.css'
import './style.css'
import { Game } from './core/Game'
import { LocalAdapter } from './platform/LocalAdapter'
import { en } from './i18n/en'

import { YouTubeAdapter } from './platform/YouTubeAdapter'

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
    document.querySelector('main')!.textContent = en.error
    return
  }
  new Game(platform).start()
}
void start()
