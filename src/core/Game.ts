import { boosts, boostPrice, type Boost } from '../config/balance'
import { impactKind } from "./Lanes"
import {
  settleRound,
  stats,
  cost,
  upgrade,
  tierIndex,
  tiers,
  worlds,
  type RoundResult,
  type SaveData,
  type UpgradeKey,
} from './GameState'
import { en as t } from '../i18n/en'
import { jarLayout, type JarKind } from './Lanes'
import { metresAt } from '../config/worldLevels'
import { resolvePath, startStrike } from './RoundResolver'
import { SceneManager } from '../scene/SceneManager'
import { SaveService } from '../services/SaveService'
import { AudioService } from '../services/AudioService'
import { RewardService } from '../services/RewardService'
import type { PlatformAdapter } from '../platform/PlatformAdapter'
import { HUD } from '../ui/HUD'

type Phase = 'LOADING' | 'READY' | 'EVOLVING' | 'STRIKING' | 'RESULT' | 'OFFER' | 'AD_PLAYING'

export class Game {
  private phase: Phase = 'LOADING'
  private storage = new SaveService()
  private save = this.storage.load()
  private scene: SceneManager
  private audio = new AudioService()
  private hud: HUD
  private rewards: RewardService
  private round?: RoundResult
  private record = false
  private resolveOffer?: (resume: boolean) => void

  constructor(private platform: PlatformAdapter) {
    this.hud = new HUD(platform.supportsAds)
    this.scene = new SceneManager(() => this.hud.dialog.open)
    this.rewards = new RewardService(platform)
  }

  start() {
    this.ready()
    document.addEventListener('visibilitychange', () => this.pause())
    const canvas = document.querySelector<HTMLCanvasElement>('#play')!
    let gesture: { x: number; id: number } | undefined
    canvas.addEventListener('pointerdown', (pointer) => {
      if (this.phase !== 'STRIKING' || !pointer.isPrimary || pointer.button !== 0) return
      gesture = { x: pointer.clientX, id: pointer.pointerId }
      canvas.setPointerCapture(pointer.pointerId)
    })
    const steer = (pointer: PointerEvent) => {
      if (gesture?.id !== pointer.pointerId) return
      const delta = pointer.clientX - gesture.x
      const swipe = Math.abs(delta) > 24
      if (!swipe && pointer.type !== 'pointerup') return
      this.move((swipe ? delta : pointer.clientX - innerWidth / 2) < 0 ? -1 : 1)
      gesture = undefined
    }
    canvas.addEventListener('pointermove', steer)
    canvas.addEventListener('pointerup', steer)
    canvas.addEventListener('pointercancel', () => {
      gesture = undefined
    })
    document.addEventListener('click', (event) => {
      if (document.hidden || this.phase === 'AD_PLAYING') return
      const target = event.target as HTMLElement
      const action = target.closest('button')?.dataset.action
      this.audio.sync(this.save, true)
      if (target.id === 'play') this.strike()
      else if (action) this.act(action)
    })
    document.addEventListener('keydown', (event) => {
      if (
        this.phase === 'STRIKING' &&
        ['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(event.code)
      ) {
        event.preventDefault()
        if (!event.repeat) this.move(event.code === 'ArrowLeft' || event.code === 'KeyA' ? -1 : 1)
        return
      }
      if (![' ', 'Enter'].includes(event.key)) return
      if (event.repeat) {
        event.preventDefault()
        return
      }
      if (this.hud.dialog.open || event.target instanceof HTMLButtonElement) return
      event.preventDefault()
      this.audio.sync(this.save, true)
      this.strike()
    })
    this.hud.dialog.oncancel = (event) => {
      if (this.phase !== 'READY') event.preventDefault()
    }
    this.hud.dialog.onchange = (event) => {
      const input = event.target as HTMLInputElement
      const key = input.dataset.key
      if (this.phase !== 'READY' || !key) return
      this.commit({ ...this.save, [key]: input.checked })
      this.audio.sync(this.save, true)
      this.scene.reset(this.save)
    }
  }

  private move(direction: -1 | 1) {
    if (this.phase !== 'STRIKING' || document.hidden) return
    this.scene.move(direction)
  }

  private pause() {
    const paused = document.hidden || this.phase === 'AD_PLAYING'
    this.scene.pause(paused)
    this.audio.pause(paused, this.save)
    if (this.phase === 'STRIKING') {
      if (paused) this.platform.gameplayStop()
      else this.platform.gameplayStart()
    }
  }

  private commit(save: SaveData) {
    this.save = save
    this.hud.wallet(save, this.storage.write(save))
  }

  private ready(arriving = false) {
    this.phase = 'READY'
    this.round = undefined
    this.scene.rewind()
    this.scene.reset(this.save, arriving)
    this.hud.ready(this.save, arriving)
    this.hud.wallet(this.save, this.storage.available)
  }

  private strike(boost?: Boost) {
    if (this.phase !== 'READY' || this.hud.dialog.open || document.hidden) return
    this.phase = 'STRIKING'
    this.platform.gameplayStart()
    const round = startStrike(this.save)
    if (boost === 'power') round.power = Math.ceil(round.power * 1.2)
    let reviveAt = -1
    let scored = resolvePath(this.save, round.power, [], boost)
    this.hud.startRound(round.power)
    this.hud.power(round.power, scored.shielded)
    const layout = jarLayout(this.save)
    const choices: JarKind[] = []
    // resolvePath reports all glass broken before the landing. Keep that score
    // provisional until contact, or settle a failed strike after its recoil.
    const settle = () => {
      this.round = scored
      this.record = metresAt(round.world, scored.broken) > (this.save.bestDepthByLevel[round.world] ?? 0)
      this.commit(settleRound(this.save, scored, Date.now() + '-' + this.save.totalRounds))
    }
    const finish = () => {
      this.platform.gameplayStop()
      const bank = () => {
        if (!scored.completed) settle()
        this.phase = 'RESULT'
        if (scored.normal + scored.bonus > 0) this.audio.effect('pickup')
        this.hud.result(scored, this.save, this.record)
      }
      if (!scored.completed && this.platform.supportsAds && reviveAt < 0 &&
          scored.broken * 2 >= worlds[round.world - 1].boxes) {
        this.phase = 'OFFER'
        this.hud.menu(t.out, `<p>${t.revive}</p><button data-action="revive">${t.ad} · +30%</button>`, 'bank', t.bank)
        this.resolveOffer = resume => {
          this.resolveOffer = undefined
          if (!resume) return bank()
          reviveAt = scored.broken
          choices.length = reviveAt
          this.phase = 'STRIKING'
          this.hud.dialog.close()
          this.hud.root.classList.remove('stopped')
          this.hud.power(scored.remaining + Math.ceil(round.power * 0.3), true)
          this.platform.gameplayStart()
          this.scene.resumeStrike(finish)
        }
      } else bank()
    }
    this.scene.play(
      round.power,
      (index, lane, offset) => {
        const kind = layout[index][lane + 1]
        choices.push(kind)
        const previous = scored
        scored = resolvePath(this.save, round.power, choices, boost, reviveAt)
        if (scored.broken === index) {
          this.hud.stop(scored.remaining, scored.needed)
          this.audio.effect('stop')
          return scored
        }
        this.hud.power(scored.remaining, scored.shielded)
        this.audio.impact(impactKind(kind), !!scored.blockedTrap, false)
        const world = worlds[round.world - 1]
        if (scored.broken === world.boxes - 3) {
          this.audio.effect('pickup', 1.9)
          this.hud.flash(t.finalStretch, 720)
        }
        this.hud.hit(
          metresAt(round.world, scored.broken),
          world.metres,
          offset,
          kind,
          scored.blockedTrap ?? false,
          scored.normal - previous.normal + scored.laneBonus - previous.laneBonus + scored.extra - previous.extra,
          scored.remaining,
          scored.combo,
          scored.trapLoss,
        )
        const point = scored.checkpoints.find((p) => p.depth === scored.broken)
        if (point) this.hud.flash('+' + point.bonus + ' HC', 760)
        if (scored.completed) this.hud.root.classList.add('landing')
        return scored
      },
      () => {
        settle()
        this.audio.impact('landing', false, false)
        this.hud.root.classList.add('landed')
      },
      finish,
      scored.shielded,
    )
  }

  private act(action: string) {
    if (this.phase === 'OFFER') {
      if (action === 'bank') this.resolveOffer?.(false)
      if (action === 'revive') void this.watch('revive', () => this.resolveOffer?.(true))
      return
    }
    if (this.phase === 'RESULT') {
      if (action === 'continue')
        this.ready(this.round?.completed && this.round.world !== this.save.currentWorldLevel)
      if (action === 'retry' && this.round && !this.round.completed) {
        this.ready()
        this.strike()
      }
      if (action === 'double' || action === 'triple') void this.ad(undefined, action === 'triple')
      return
    }
    if (this.phase !== 'READY') return
    if (action === 'boosts') this.hud.boosts(this.save)
    const [method, choice] = action.split('-')
    const boost = boosts.find(b => b === choice)
    if (boost && ['buy','gem','watch'].includes(method)) {
      const launch = () => {
        this.hud.dialog.close()
        this.strike(boost)
      }
      if (method === 'watch') void this.watch('boost-' + boost, launch)
      else if (method === 'gem' && this.save.gems) {
        this.commit({ ...this.save, gems: this.save.gems - 1 })
        launch()
      } else if (method === 'buy') {
        const price = boostPrice(this.save.currentWorldLevel)
        if (this.save.coins >= price) {
          this.commit({ ...this.save, coins: this.save.coins - price })
          launch()
        }
      }
      return
    }
    if (action === 'smash') this.strike()
    if (action === 'levels') this.hud.levels(this.save)
    if (action === 'collection') this.hud.collection(this.save)
    if (action === 'wing-collection') this.hud.collection(this.save, true)
    if (action === 'settings') this.hud.settings(this.save)
    if (action === 'guide') this.hud.guide()
    if (action === 'close') this.hud.dialog.close()
    if (action.startsWith('world-')) {
      const level = Number(action.slice(6))
      if (worlds[level - 1] && level <= this.save.highestUnlockedWorldLevel) {
        this.commit({ ...this.save, currentWorldLevel: level })
        this.ready()
      }
    }
    if (action === 'income' || action === 'power' || action === 'wings') {
      const price = cost(this.save, action)
      if (price !== null && price > this.save.coins) this.hud.shortfall(action, price - this.save.coins)
      else this.buy(upgrade(this.save, action))
    }
    if (action.startsWith('ad-')) void this.ad(action.slice(3) as UpgradeKey)
  }

  private buy(next: SaveData) {
    if (next === this.save) return
    const key =
      next.powerLevel !== this.save.powerLevel
        ? 'power'
        : next.incomeLevel !== this.save.incomeLevel
          ? 'income'
          : 'wings'
    const tier = tierIndex(next.powerLevel)
    const wingEvolved = tierIndex(next.wingsLevel) !== tierIndex(this.save.wingsLevel)
    const evolved = wingEvolved || tier !== tierIndex(this.save.powerLevel)
    this.commit(next)
    this.audio.effect('pickup', evolved ? 1.5 : 1.18)
    if (!evolved) {
      this.ready()
      this.hud.purchased(key)
      return
    }
    this.phase = 'EVOLVING'
    this.hud.ready(next)
    this.hud.evolving(wingEvolved ? t.wingNames[tierIndex(next.wingsLevel)] : tiers[tier], wingEvolved)
    this.hud.purchased(key)
    this.scene.evolve(tier, next.wingsLevel, stats(next).power, () => {
      this.hud.finishEvolution()
      this.phase = 'READY'
    })
  }

  private async watch(placement: string, grant: () => void) {
    const previous = this.phase
    this.phase = 'AD_PLAYING'
    this.pause()
    const completed = await this.rewards.watch(placement)
    this.phase = previous
    this.pause()
    if (completed) grant()
  }

  private async ad(key?: UpgradeKey, triple = false) {
    if (!this.platform.supportsAds) return
    const previous = this.phase
    this.phase = 'AD_PLAYING'
    this.pause()
    try {
      if (key) this.buy(await this.rewards.freeUpgrade(this.save, key))
      else if (this.round && this.save.lastSettledRoundId) {
        const next = triple
          ? await this.rewards.triple(this.save, this.round, this.save.lastSettledRoundId)
          : await this.rewards.double(this.save, this.round, this.save.lastSettledRoundId)
        if (next !== this.save) this.commit(next)
        this.hud.result(this.round, this.save, this.record)
      }
    } finally {
      if (this.phase === 'AD_PLAYING') this.phase = previous
      this.pause()
    }
  }
}
