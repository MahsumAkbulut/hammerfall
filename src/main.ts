import '@fontsource/lilita-one/latin-400.css'
import './style.css'
import { Game } from './core/Game'
import { LocalAdapter } from './platform/LocalAdapter'
import { en } from './i18n/en'

async function start() {
  const platform = new LocalAdapter(true)
  await platform.init()
  const play = document.querySelector<HTMLCanvasElement>('#play')!
  if (!play.getContext('webgl2', { alpha: true, antialias: true })) {
    document.querySelector('main')!.textContent = en.error
    return
  }
  new Game(platform).start()
}
void start()
