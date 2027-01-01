import { Howl, Howler } from 'howler'
import type { BasicJar as JarKind } from '../core/Lanes'
import type { SaveData } from '../core/GameState'

function sound(file: string, volume: number, loop = false) {
  return new Howl({
    src: [import.meta.env.BASE_URL + 'sounds/' + file + '.mp3'],
    volume,
    loop,
    preload: false,
  })
}

// Short pitch contours over the common glass recording, in Hz and seconds.
const accents = {
  trap: [265, 54, 0.22],
  shield: [810, 430, 0.22],
  charge: [260, 1180, 0.2],
  gold: [1510, 2080, 0.15],
  coins: [1120, 1210, 0.075],
  empty: [470, 350, 0.11],
  landing: [156, 42, 0.34],
} as const

export class AudioService {
  private music = sound('valley', 0.26, true)
  private hit = sound('impact', 0.42)
  private pickup = sound('coins', 0.6)
  private enabled = true
  private unlocked = false
  private paused = false
  private musicId?: number

  sync(save: SaveData, gesture = false) {
    this.unlocked ||= gesture
    this.enabled = save.soundEnabled
    if (!this.unlocked) return
    if (!this.enabled) {
      this.hit.stop()
      this.pickup.stop()
    }
    if (this.enabled && this.hit.state() === 'unloaded') {
      this.hit.load()
      this.pickup.load()
    }
    if (save.musicEnabled && !this.paused) {
      if (this.music.state() === 'unloaded') this.music.load()
      if (this.musicId === undefined || !this.music.playing(this.musicId)) {
        this.musicId = this.music.play(this.musicId)
      }
    } else this.music.pause()
  }

  pause(paused: boolean, save: SaveData) {
    this.paused = paused
    Howler.mute(paused)
    if (paused) {
      this.hit.stop()
      this.pickup.stop()
    }
    this.sync(save)
  }

  impact(kind: JarKind | 'landing', blocked: boolean, energized: boolean) {
    if (!this.enabled || this.paused) return
    const sound = blocked ? 'shield' : kind
    const [from, to, duration] = accents[sound]
    if (kind === 'landing') this.effect('stop')
    else this.effect('hit', (energized ? 1.13 : 1) * (0.74 + from / 2700))
    if (sound === 'gold' || sound === 'coins' || sound === 'landing') {
      this.effect('pickup', sound === 'coins' ? 1.6 : sound === 'gold' ? 1.24 : 0.96)
    }
    const ctx = Howler.ctx
    if (!ctx || !Howler.usingWebAudio) return
    const source = ctx.createOscillator()
    const gain = ctx.createGain()
    const now = ctx.currentTime
    source.type = sound === 'trap' || sound === 'charge' ? 'triangle' : 'sine'
    source.frequency.setValueAtTime(from, now)
    source.frequency.exponentialRampToValueAtTime(to, now + duration)
    gain.gain.setValueAtTime(0, now)
    gain.gain.linearRampToValueAtTime(kind === 'landing' ? 0.33 : 0.13, now + 0.006)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)
    source.connect(gain).connect(Howler.masterGain)
    source.onended = () => {
      source.disconnect()
      gain.disconnect()
    }
    source.start(now)
    source.stop(now + duration)
  }

  effect(kind: 'hit' | 'pickup' | 'stop', rate = 1) {
    if (!this.enabled || this.paused) return
    if (kind === 'stop') {
      // Only the low initial thud, before the glass shatter.
      const id = this.hit.play()
      this.hit.rate(0.55, id)
      this.hit.fade(0.5, 0, 180, id)
      return
    }
    const clip = this[kind]
    const id = clip.play()
    clip.rate(rate, id)
  }
}
