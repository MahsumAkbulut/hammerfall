import assert from 'node:assert/strict'
import test from 'node:test'
import { defaultSave, limits, resolveRound, worlds, settleRound } from '../src/core/GameState.ts'
import { evolution } from '../src/config/hammerTiers.ts'
import { RewardService } from '../src/services/RewardService.ts'
import { jarLayout } from '../src/core/Lanes.ts'
import { resolvePath } from '../src/core/RoundResolver.ts'

test('tutorial and subsequent layouts are reproducible by world and round', () => {
  const save = defaultSave()
  const first = jarLayout(save)
  assert.deepEqual(first[0], ['gold', 'coins', 'trap'])
  assert.deepEqual(first[1], ['empty', 'charge', 'gold'])
  assert.deepEqual(first, jarLayout(save))
  const second = jarLayout({ ...save, totalRounds: 1 })
  assert.notDeepEqual(first, second)
  assert.notDeepEqual(second, jarLayout({ ...save, totalRounds: 2 }))
  assert.notDeepEqual(second, jarLayout({ ...save, totalRounds: 1, currentWorldLevel: 2 }))
})

test('all layouts offer an adjacent paying path to the finish and every kind of jar', () => {
  for (const world of worlds) {
    for (const totalRounds of [0, 1, 2, 3, 4, 5, 6, Number.MAX_SAFE_INTEGER]) {
      const save = {
        ...defaultSave(),
        currentWorldLevel: world.level,
        totalRounds,
        powerLevel: limits.power,
      }
      const layout = jarLayout(save)
      assert.equal(layout.length, world.boxes)
      assert.equal(layout[0][1], 'coins')
      assert.equal(new Set(layout.flat()).size, 6)
      let lane = 1
      const paying = []
      for (const row of layout) {
        assert.equal(row.length, 3)
        const target = [1, 0, 2].find(
          (next) => Math.abs(next - lane) <= 1 && ['coins', 'gold'].includes(row[next]),
        )
        assert.notEqual(target, undefined)
        paying.push(row[target])
        lane = target
      }
      const strike = resolveRound(save, () => 0)
      const result = resolvePath(save, strike.power, strike.critical, paying)
      assert.equal(result.completed, true)
      assert.equal(result.normal, strike.normal)
    }
  }
})

test('charge extends a strike, traps shorten it, and unaffordable rows have no effect', () => {
  const save = defaultSave()
  const charged = resolvePath(save, 2, false, ['coins', 'charge', 'coins', 'gold'])
  assert.equal(charged.broken, 4)
  assert.equal(charged.remaining, 16)
  assert.equal(charged.normal, 12)
  assert.equal(charged.laneBonus, 5)
  const risky = resolvePath(save, 16, false, ['trap', 'charge', 'coins'])
  assert.equal(risky.broken, 1)
  assert.equal(risky.remaining, 0)
  assert.equal(risky.normal, 0)
  assert.equal(resolvePath(save, 10, false, ['trap']).remaining, 0)
  assert.equal(resolvePath(save, 0, false, ['charge']).remaining, 0)
  assert.deepEqual(save, defaultSave())
})

test('a shield blocks one trap, empty jars still cost power and count toward capsules', () => {
  const save = defaultSave()
  const kinds = ['shield', 'empty', 'trap', 'trap']
  const partial = resolvePath(save, 80, true, kinds.slice(0, 2))
  assert.equal(partial.shielded, true)
  assert.equal(partial.remaining, 78)
  const blocked = resolvePath(save, 80, true, kinds.slice(0, 3))
  assert.equal(blocked.blockedTrap, true)
  assert.equal(blocked.remaining, 77)
  const result = resolvePath(save, 80, true, kinds)
  assert.equal(result.blockedTrap, false)
  assert.equal(result.shielded, false)
  assert.equal(result.remaining, 61)
  assert.equal(result.broken, 4)
  assert.equal(result.normal, 0)
  assert.equal(result.bonus, 10)
  assert.equal(result.critical, true)
  assert.equal(result.power, 80)
})

test('gold pays a fixed extra 5 HC, settlement is unique and the ad only doubles normal income', async () => {
  const save = { ...defaultSave(), incomeLevel: 2 }
  const result = resolvePath(save, 30, false, ['gold', 'gold'])
  assert.equal(result.normal, 8)
  assert.equal(result.laneBonus, 10)
  const earned = settleRound(save, result, 'flip')
  assert.equal(earned.coins, 18)
  assert.equal(settleRound(earned, result, 'flip'), earned)
  const service = new RewardService({ supportsAds: true, showRewardedAd: async () => 'completed' })
  assert.equal((await service.double(earned, result, 'flip')).coins, 26)
})

test('the current level lights one to five dots, including the last tier', () => {
  for (let level = 1; level <= limits.power; level++)
    assert.equal(evolution(level).filled, level % 5 || 5)
  assert.deepEqual(evolution(3), { filled: 3, next: 'Stone' })
  assert.deepEqual(evolution(5), { filled: 5, next: 'Iron' })
  assert.deepEqual(evolution(8), { filled: 3, next: 'Iron' })
  assert.deepEqual(evolution(30), { filled: 5, next: 'Jade' })
  assert.deepEqual(evolution(100), { filled: 5, next: undefined })
})
