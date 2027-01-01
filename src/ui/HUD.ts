import { en as t } from '../i18n/en'
import { icon, coin } from './icons'
import { hammerArt, hammerCollection, wingArt, wingCollection } from './HammerCollection'
import { showLevels } from './LevelSelect'
import { metresAt } from '../config/worldLevels'
import './collection.css'
import './victory.css'
import { evolution, tiers, tierIndex, unlockLevel, upgradesPerTier, upgradeStep } from '../config/hammerTiers'
import { payout } from '../core/RoundResolver'
import { boosts, boostPrice, glassValues } from '../config/balance'
import type { JarKind } from '../core/Lanes'
import {
  cost,
  stats,
  upgrade,
  worlds,
  type SaveData,
  type UpgradeKey,
  type RoundResult,
} from '../core/GameState'

const keys: UpgradeKey[] = ['power', 'income', 'wings']
const format = (n: number) => n.toLocaleString('en-US', n >= 1000000 ? { notation: 'compact' } : {})
const get = (s: string) => document.querySelector<HTMLElement>(s)!
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
function progress(filled: number, attributes: string) {
  const parts = Array.from(
    { length: upgradesPerTier },
    (_, i) => `<i class="${i < filled ? 'lit' : ''}"></i>`,
  )
  return `<span ${attributes} role="img" aria-label="${filled}/${upgradesPerTier}">${parts.join('')}</span>`
}

const stat = (save: SaveData, key: UpgradeKey) => {
  const n = stats(save)[key]
  if (key === 'income') return Number(n.toFixed(2)) + '×'
  return String(n)
}

export class HUD {
  readonly root = get('main')
  readonly dialog: HTMLDialogElement
  constructor(private ads: boolean) {
    this.root.innerHTML = `
      <header>
        <div class="wallet"><div class="balance" aria-label="${t.coins}">${coin}<span id="coins"></span></div>
        <button id="collection" data-action="collection" aria-haspopup="dialog">
          <span id="models"></span><span id="tier"></span><span id="evolution"></span>
        </button>
        <button id="wing-book" data-action="wing-collection" aria-haspopup="dialog" aria-label="${t.wingCollection}"></button></div>
        <button id="level" data-action="levels"><span></span><small></small></button>
        <div id="tools"><button aria-label="${t.guide}" data-action="guide">?</button><button id="gear" aria-label="${t.settings}" data-action="settings">${icon('gear')}</button></div>
      </header>
      <aside id="track"></aside>
      <div id="tutorial"><span>${icon('hand')}</span><b>${matchMedia('(pointer:coarse)').matches ? t.move : t.keys}</b><span>${icon('hand')}</span></div>
      <div id="steer">
        <div id="gauge"></div>
        <span id="hint"></span>
      </div>
      <div id="flash" role="status"></div>
      <div id="unlocked" role="status"></div>
      <div id="controls"><section></section>
        <div class="start-row"><button data-action="boosts" class="boost-open">ϟ ${t.boosts}</button>
        <button data-action="smash" id="smash" class="primary">${t.smash}</button></div>
      </div>
      <div id="warning" hidden>${t.unavailable}</div>
      <dialog aria-labelledby="title"></dialog>`
    this.dialog = document.querySelector('dialog')!
  }

  wallet(save: SaveData, available: boolean) {
    get('#warning').hidden = available
    get('#coins').textContent = format(save.coins)
    this.values = glassValues(save.currentWorldLevel, save.wingsLevel, save.powerLevel)
    const tier = tierIndex(save.powerLevel)
    const wing = tierIndex(save.wingsLevel)
    get('#wing-book').innerHTML = wingArt(save.wingsLevel) +
      `<span>${t.wings} <small>${wing + 1}/${t.wingNames.length}</small></span>`
    const emblem = tierIndex(save.currentWorldLevel)
    get('#gauge').innerHTML = hammerArt(emblem) + `<span>${tiers[emblem]}<br>${t.power}</span>`
    const { filled } = evolution(save.powerLevel)
    const current = tiers[tier] + ' ' + t.lv + save.powerLevel
    get('#collection').setAttribute(
      'aria-label',
      `${t.collection}, ${current}, ${filled}/${upgradesPerTier}`,
    )
    get('#collection').title = t.collection
    get('#models').textContent = t.hammers + ' ' + (tier + 1) + '/' + tiers.length
    get('#tier').innerHTML =
      hammerArt(tier) + `<span>${tiers[tier]} <small>${t.lv}${save.powerLevel}</small></span>`
    get('#evolution').innerHTML = progress(filled, 'id="dots"')
  }

  ready(save: SaveData, arriving = false) {
    const returning = this.dialog.open
    this.dialog.close()
    this.root.classList.remove('playing', 'stopped', 'landing', 'landed')
    get('#flash')
      .getAnimations()
      .forEach((a) => a.cancel())
    if (arriving && !reduced.matches) {
      get('#controls').animate([{ opacity: 0, translate: '0 25%' }, {}], {
        duration: 440,
        easing: 'ease-out',
      })
      get('#level').animate([{ scale: 1.24, opacity: 0.3 }, {}], { duration: 530, easing: 'ease-out' })
    }
    if (returning) get('#smash').focus({ preventScroll: true })
    const world = worlds[save.currentWorldLevel - 1]
    const best = save.bestDepthByLevel[world.level] ?? 0
    get('#level span').textContent = t.level + ' ' + world.level
    get('#level small').textContent = t.goal + ' ' + world.metres + ' m'
    get('#track').innerHTML =
      `<div id="fill"></div><b id="percent">0 m</b>
      <div id="record" aria-label="${t.best} ${best} m" style="--at:${(best / world.metres) * 100}%">${icon('trophy')}${best} m</div>` +
      world.checkpoints
        .map(
          (p, i) => `<div class="mark m${i}" style="--at:${(p.depth / world.boxes) * 100}%">
      ${icon(i === world.checkpoints.length - 1 ? 'flag' : 'target')}${save.claimedCheckpointIds.includes(p.id) ? '<span>✓</span>' : ''}</div>`,
        )
        .join('')
    get('section').innerHTML = keys
      .map((key) => {
        const price = cost(save, key)
        const offer = price !== null && price > save.coins && this.ads
        const attribute =
          offer
            ? `class="reward-card" title="${t.watchUpgrade} · ${t.test}"`
            : price === null
            ? 'disabled'
            : price > save.coins
              ? `data-short title="${t.shortfall} · ${format(price - save.coins)}"`
              : ''
        const value = key === 'wings'
          ? price === null ? t.finalTier : t.nextHammer + ' · ' + t.lv + unlockLevel(tierIndex(save.wingsLevel) + 1)
          : stat(save, key) + (price !== null ? ' → ' + stat(upgrade(save, key, true), key) : '')
        return `<div class="upgrade ${key}">
        <button data-action="${offer ? 'ad-' + key : key}" ${attribute}>
          ${key === 'wings' ? wingArt(save.wingsLevel) : icon(key)}<span class="name">${t[key]} <small>${t.lv}${save[`${key}Level`]}</small></span>
          <span class="stat">${value}</span>
          ${progress(upgradeStep(save[`${key}Level`]), 'class="steps"')}
          <strong>${offer
            ? `<span>${t.watchUpgrade}</span><small>${t.test}</small>`
            : price === null ? t.max : coin + format(price)}</strong>
        </button>
        ${this.ads && !offer && price !== null ? `<button class="extra-offer" data-action="ad-${key}">${t.watchUpgrade}<small>${t.test}</small></button>` : ""}
      </div>`
      })
      .join('')
  }

  flash(text: string, duration = 1350) {
    const flash = get('#flash')
    flash.textContent = text
    flash.classList.toggle('final-stretch', text === t.finalStretch)
    flash.getAnimations().forEach((a) => a.cancel())
    flash.animate([{ opacity: 1 }, { opacity: 1, offset: 0.68 }, { opacity: 0 }], { duration })
  }

  evolving(name: string, wings: boolean) {
    this.root.classList.add('evolving')
    get('#controls').inert = true
    get('header').inert = true
    get('#unlocked').textContent = (wings ? t.wingUnlocked : t.evolved) + ' · ' + name
    for (const dot of document.querySelectorAll(wings ? '.wings .steps i' : '#dots i')) {
      dot.animate(
        [
          { background: '#fff980', boxShadow: '0 0 .55rem #ffbd16' },
          { background: '#ffbd16', offset: 0.8 },
          {},
        ],
        { duration: 900 },
      )
    }
  }

  finishEvolution() {
    this.root.classList.remove('evolving')
    get('#controls').inert = false
    get('header').inert = false
    get('#unlocked').textContent = ''
  }

  purchased(key: UpgradeKey) {
    const card = get('.upgrade.' + key)
    if (!reduced.matches)
      card.animate([{}, { scale: 1.055, filter: 'brightness(1.37)', offset: 0.35 }, {}], {
        duration: 340,
      })
    if (!this.root.classList.contains('evolving') && document.activeElement === document.body)
      card.querySelector('button')?.focus({ preventScroll: true })
  }

  shortfall(key: UpgradeKey, amount: number) {
    const card = get('.upgrade.' + key + ' strong')
    card.getAnimations().forEach((a) => a.cancel())
    card.animate(
      [
        { background: '#db234e', translate: reduced.matches ? '0' : '-4px' },
        { translate: reduced.matches ? '0' : '4px' },
        {},
      ],
      { duration: 360 },
    )
    this.flash(t.shortfall + ' · ' + format(amount), 1050)
  }

  private peak = 0
  startRound(power: number) {
    get('#flash')
      .getAnimations()
      .forEach((a) => a.cancel())
    this.root.classList.add('playing')
    this.peak = power
    this.power(power)
  }

  power(left: number, shielded = false) {
    const hint = get('#hint')
    const panel = get('#steer')
    this.peak = Math.max(this.peak, left)
    const ratio = left / this.peak
    panel.dataset.state =
      ratio <= 0.18 ? 'danger' : ratio <= 0.36 ? 'low' : ratio <= 0.6 ? 'medium' : 'safe'
    hint.innerHTML = (shielded ? icon('shield') : '') + left
    if (!reduced.matches) hint.animate([{ scale: 1.14 }, {}], { duration: 180, easing: 'ease-out' })
  }

  stop(left: number, needed: number) {
    this.root.classList.add('stopped')
    get('#steer').dataset.state = 'danger'
    get('#hint').textContent = left + ' / ' + needed
    this.flash(t.out, 900)
  }

  hit(
    depth: number,
    total: number,
    offset: number,
    kind: JarKind,
    protectedHit: boolean,
    coins: number,
    remaining: number,
    combo: number,
    trapLoss: number,
  ) {
    const percent = Math.round((100 * depth) / total) + '%'
    get('#fill').style.setProperty('--progress', percent)
    get('#percent').textContent = depth + ' m'
    const labels = {
      ...t.rare,
      coins: '+' + coins + ' HC',
      gold: '+' + coins + ' HC',
      empty: t.empty,
      trap: protectedHit ? t.blocked : remaining === 0 ? t.out : '−' + trapLoss + ' ' + t.power,
      charge: '+' + this.values.charge + ' ' + t.power,
      shield: t.shield,
    }
    const damage = kind === 'trap' && !protectedHit
    if (damage && !reduced.matches) {
      this.root.animate(
        [{ boxShadow: 'inset 0 0 6rem #ff173ccc' }, { boxShadow: 'inset 0 0 0 transparent' }],
        { duration: 440 },
      )
    }
    if (combo > 1) get('#hint').insertAdjacentHTML('afterbegin', `<small class="chain">×${combo}</small>`)
    if (kind !== 'coins') {
      const popup = document.createElement('div')
      popup.className = 'hit-bonus ' + (kind === 'trap' && protectedHit ? 'shield' : kind)
      popup.textContent = kind === 'vault' && !coins ? t.lockedVault :
        labels[kind] + (kind in t.rare && coins ? ' +' + coins : '')
      popup.style.left = Math.max(25, Math.min(75, 50 + offset * 100)) + '%'
      this.root.append(popup)
      popup.animate([{ opacity: 1 }, { opacity: 1, offset: 0.65 }, { opacity: 0 }], {
        duration: 650,
      }).onfinish = () => popup.remove()
    }
    if (!coins || reduced.matches) return
    const token = document.createElement('div')
    token.className = 'flying'
    token.innerHTML = coin
    this.root.append(token)
    const end = get('.balance i').getBoundingClientRect()
    token.animate(
      [
        { transform: `translateX(${offset * 100}vw) scale(.5)` },
        { transform: 'translate(-8vw,-16vh) scale(1.4)', offset: 0.35 },
        { transform: `translate(${end.x - innerWidth / 2}px,${end.y - innerHeight / 2}px) scale(.8)` },
      ],
      { duration: 620, easing: 'ease-in' },
    ).onfinish = () => token.remove()
  }

  boosts(save: SaveData) {
    const price = boostPrice(save.currentWorldLevel)
    this.menu(t.boosts, `<p>${t.oneRun}</p><div>${format(save.coins)} HC · ◆ ${save.gems ?? 0}</div>` +
      boosts.map(key => `<div class="boost-row"><b>${t.boostNames[key]}<small>${t.boostInfo[key]}</small></b>
        <button data-action="buy-${key}" ${save.coins < price ? 'disabled' : ''}>${price} HC</button>
        ${save.gems ? `<button data-action="gem-${key}">◆ 1</button>` : ''}
        ${this.ads ? `<button data-action="watch-${key}">${t.ad}</button>` : ''}</div>`).join(''))
  }

  private values = glassValues(1, 1, 1)
  guide() {

    this.menu(
      t.guide,
      `<p>${t.swipe} ${t.signals}</p><p>${t.evolveHint}</p><p>${t.wingsGuide}</p><p>${t.comboHelp}</p><p>${t.specials}</p><p>${t.perks}</p><p>${t.pairGuide}</p>
      <div class="row gold">★ ${t.laneBonus}<span>+${this.values.gold} HC</span></div>
      <div class="row trap">☠ ${t.trap}<span>−${this.values.trap} ${t.power}</span></div>
      <div class="row charge">ϟ ${t.charge}<span>+${this.values.charge} ${t.power}</span></div>
      <div class="row shield">${t.shield}<span>${t.blockOne}</span></div>
      <div class="row">${t.empty}<span>${t.zero}</span></div>`,
    )
  }

  menu(title: string, body: string, action = 'close', label = t.close) {
    this.dialog.innerHTML = `<h1 id="title">${title}</h1>${body}<button class="primary" data-action="${action}">${label}</button>`
    if (!this.dialog.open) this.dialog.showModal()
  }

  settings(save: SaveData) {
    const run = save.runs?.[save.currentWorldLevel]
    const toggles = ['musicEnabled', 'soundEnabled', 'lowGraphics'] as const
    this.menu(
      t.settings,
      toggles
        .map(
          (k) =>
            `<label>${t[k]}<input type="checkbox" data-key="${k}" ${save[k] ? 'checked' : ''}></label>`,
        )
        .join('') + `<div class="row">${t.language}<span>${t.english}</span></div><div class="row">${t.runs}<span>${run?.wins ?? 0} / ${run?.attempts ?? 0}</span></div>`,
    )
  }

  levels(save: SaveData) {
    showLevels(this.dialog, save)
  }

  collection(save: SaveData, wings = false) {
    if (wings) this.menu(t.wingCollection, wingCollection(save.wingsLevel))
    else this.menu(t.collection, hammerCollection(save.powerLevel))
    const grid = get('.gallery')
    const active = get('.gallery [aria-current]')
    const stride = active.offsetHeight + parseFloat(getComputedStyle(grid).rowGap)
    grid.scrollTop = Math.max(
      0,
      active.offsetTop - Math.floor(grid.clientHeight / (2 * stride)) * stride,
    )
  }

  result(r: RoundResult, save: SaveData, record: boolean) {
    const doubled = save.lastBonusRoundId === save.lastSettledRoundId
    const factor = doubled ? 2 : 1
    const triple = save.chestAd === save.lastSettledRoundId
    const chestName = t.chestNames[[5,10,15,20,45,70,95,100].findIndex(n => r.world <= n)]
    const chest = r.chest * (triple ? 3 : factor)
    const normal = r.normal * factor
    const final = r.world === worlds.length
    const earned = (payout(r) - r.chest) * factor + chest
    const celebrate = r.completed && !this.dialog.open
    const title = r.completed ? (final ? t.allClear : t.complete) : t.out
    const world = worlds[r.world - 1]
    const detail = r.completed
      ? t.level + ' ' + r.world
      : t.power + ' ' + r.remaining + ' · ' + t.required + ' ' + r.needed
    this.menu(
      title,
      `
      <div class="outcome">${detail}</div>
      <div class="payout"><div class="total">${coin} +${format(earned)}</div>
      <div class="bank">${t.balance}<span>${coin}<span id="bank-total">${format(save.coins)}</span></span></div></div>
      <div class="results">
        <div>${t.broken}<span>${r.broken} / ${world.boxes}</span></div>
        <div>${t.depth}<span>${metresAt(r.world, r.broken)} m</span></div>
        <div>${record ? t.newBest : t.best}<span>${save.bestDepthByLevel[r.world]} m</span></div>
      </div>
      <div class="details">
      <div>${t.normal}<span>+${format(normal)}</span></div>
      <div>${t.laneBonus}<span>+${format(r.laneBonus * factor)}</span></div>
      <div>${t.bonus}<span>+${format(r.bonus * factor)}</span></div>
      </div>
      <div class="extras">
      ${r.extra ? `<div>${t.extra} +${format(r.extra * factor)}</div>` : ''}
      ${r.perfect ? `<div>${t.perfect} +${format(r.perfect * factor)}</div>` : ''}
      ${r.gems ? `<div>◆ +${r.gems}</div>` : ''}
      ${chest ? `<div>🎁 ${chestName} · ${t.chest} +${format(chest)}</div>` : ''}
      </div>
      ${this.ads && !doubled && payout(r) > 0 ? `<button data-action="double">${t.ad} · 2× +${format(payout(r) - (triple ? r.chest : 0))} HC</button>` : ''}
      ${this.ads && chest && !triple ? `<button data-action="triple">${t.ad} · 🎁 3× (+${format(3*r.chest-chest)})</button>` : ''}
      ${!r.completed ? `<button data-action="retry">${t.retry}</button>` : ''}`,
      'continue',
      r.world !== save.currentWorldLevel
        ? `${t.next} · ${save.currentWorldLevel}`
        : r.completed
          ? t.continue
          : t.backToMenu,
    )
    if (r.completed) {
      const prize = document.createElement('div')
      prize.className = 'victory'
      prize.setAttribute('aria-hidden', 'true')
      prize.innerHTML = `<span>★</span>${icon('trophy')}<span>★</span>`
      this.dialog.prepend(prize)
      this.dialog.scrollTop = 0
      if (celebrate && !reduced.matches) {
        this.celebrate(prize, save.lowGraphics)
        this.transfer(save.coins, earned)
      }
    }
  }

  private transfer(total: number, earned: number) {
    const bank = get('#bank-total')
    const wallet = get('#coins')
    const initial = total - earned
    bank.textContent = wallet.textContent = format(initial)
    const start = get('.payout .total i')
    const target = get('.bank i')
    const dx = target.offsetLeft - start.offsetLeft
    const dy = target.offsetTop - start.offsetTop
    for (let i = 1; i <= 6; i++) {
      const token = start.cloneNode(true) as HTMLElement
      token.classList.add('transfer')
      token.style.left = start.offsetLeft + 'px'
      token.style.top = start.offsetTop + 'px'
      get('.payout').append(token)
      const flight = token.animate(
        [
          { transform: 'scale(.6)', opacity: 0 },
          {
            transform: `translate(${dx * 0.48}px,${dy * 0.45 - 22}px) scale(1)`,
            opacity: 1,
            offset: 0.48,
          },
          { transform: `translate(${dx}px,${dy}px) scale(.63)`, opacity: 0.65 },
        ],
        { duration: 300, delay: 170 + 42 * i, fill: 'backwards' },
      )
      flight.onfinish = () => {
        token.remove()
        if (!bank.isConnected || !this.dialog.open) return
        bank.textContent = wallet.textContent = format(initial + Math.round((earned * i) / 6))
        if (i === 6) bank.animate([{ scale: 1.2, color: '#fff' }, {}], { duration: 210 })
      }
    }
  }

  private celebrate(prize: HTMLElement, low: boolean) {
    prize.classList.add('pop')
    this.dialog.animate(
      [{ transform: 'scale(.88)', opacity: 0.45 }, { transform: 'scale(1.025)', offset: 0.72 }, {}],
      { duration: 350, easing: 'ease-out' },
    )
    const count = low ? 8 : 22
    for (let i = 0; i < count; i++) {
      const piece = document.createElement('i')
      prize.append(piece)
      const x = (i % 2 ? 1 : -1) * (3 + ((i * 7) % 13) / 2)
      const y = -1 - ((i * 5) % 7) * 0.38
      piece.animate(
        [
          { transform: 'translate(0,0) scale(.3)' },
          { transform: `translate(${x * 0.65}rem,${y}rem) rotate(190deg)`, offset: 0.32 },
          { opacity: 1, offset: 0.64 },
          { transform: `translate(${x}rem,9rem) rotate(520deg)`, opacity: 0 },
        ],
        { duration: 780 + (i % 5) * 90, delay: 110 + (i % 3) * 30, fill: 'backwards' },
      ).onfinish = () => piece.remove()
    }
  }
}
