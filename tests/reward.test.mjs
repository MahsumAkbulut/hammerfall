import assert from 'node:assert/strict'
import test from 'node:test'
import { defaultSave, limits, resolveRound, settleRound } from '../src/core/GameState.ts'
import { LocalAdapter } from '../src/platform/LocalAdapter.ts'
import { RewardService } from '../src/services/RewardService.ts'

function ads(show = async () => 'completed') {
  const placements = []
  const service = new RewardService({
    supportsAds: true,
    showRewardedAd(placement) {
      placements.push(placement)
      return show()
    },
  })
  return { service, placements }
}

const round = resolveRound(defaultSave(), () => 0)
const save = Object.freeze(settleRound(defaultSave(), round, 'first'))

test('local play never grants ad rewards', async () => {
  const adapter = new LocalAdapter()
  await adapter.init()
  assert.equal(adapter.supportsAds, false)
  assert.equal(await adapter.showRewardedAd('double'), 'unavailable')
  const service = new RewardService(adapter)
  assert.equal(await service.double(save, round, 'first'), save)
  assert.equal(await service.freeUpgrade(save, 'income'), save)
})

test('double credits only the normal share and persists its receipt across reloads', async () => {
  const { service, placements } = ads()
  const doubled = await service.double(save, round, 'first')
  assert.deepEqual(doubled, {
    ...save,
    coins: round.normal * 2 + round.bonus,
    lastBonusRoundId: 'first',
  })
  assert.equal(await service.double(save, round, 'first'), save)
  assert.deepEqual(placements, ['double'])
  const restored = JSON.parse(JSON.stringify(doubled))
  const nextSession = ads()
  assert.equal(await nextSession.service.double(restored, round, 'first'), restored)
  assert.deepEqual(nextSession.placements, [])
})

test('old and unsettled round IDs are rejected before contacting the adapter', async () => {
  const { service, placements } = ads()
  const next = settleRound(
    save,
    resolveRound(save, () => 1),
    'second',
  )
  assert.equal(await service.double(next, round, 'first'), next)
  assert.equal(await service.double(save, round, 'unknown'), save)
  assert.deepEqual(placements, [])
})

test('one pending ad blocks both placements and duplicate callbacks resolve only once', async () => {
  const deferred = Promise.withResolvers()
  const { service, placements } = ads(() => deferred.promise)
  const pending = service.freeUpgrade(save, 'power')
  assert.equal(await service.freeUpgrade(save, 'income'), save)
  assert.equal(await service.double(save, round, 'first'), save)
  deferred.resolve('completed')
  deferred.resolve('completed')
  assert.deepEqual(await pending, { ...save, powerLevel: 2 })
  assert.deepEqual(placements, ['upgrade-power'])
})

test('capped upgrades never display an ad', async () => {
  const { service, placements } = ads()
  for (const [key, level] of Object.entries(limits)) {
    const capped = { ...save, [key + 'Level']: level }
    assert.equal(await service.freeUpgrade(capped, key), capped)
  }
  assert.deepEqual(placements, [])
})

test('cancelled, unavailable, failed or rejected ads leave progress intact and unlock retry', async () => {
  for (const result of ['cancelled', 'unavailable', 'error', 'rejection']) {
    let attempts = 0
    const { service } = ads(async () => {
      if (++attempts > 2) return 'completed'
      if (result === 'rejection') throw new Error('adapter failed')
      return result
    })
    assert.equal(await service.double(save, round, 'first'), save)
    assert.equal(await service.freeUpgrade(save, 'income'), save)
    assert.equal((await service.freeUpgrade(save, 'income')).incomeLevel, 2)
  }
})
