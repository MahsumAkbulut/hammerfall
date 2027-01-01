import assert from 'node:assert/strict'
import test from 'node:test'
import { worlds, defaultSave, resolveRound, settleRound } from '../src/core/GameState.ts'
import { SaveService } from '../src/services/SaveService.ts'

const key = 'hammer-fall:save:v1'

function memoryStore(initial = null) {
  return {
    value: initial,
    writes: 0,
    getItem(name) {
      assert.equal(name, key)
      return this.value
    },
    setItem(name, value) {
      assert.equal(name, key)
      this.writes++
      this.value = value
    },
  }
}

test('an unfinished strike is never saved, one write settles all completed progress', () => {
  const store = memoryStore()
  const saves = new SaveService(store)
  const save = { ...saves.load(), powerLevel: 35, soundEnabled: false, lowGraphics: true }
  saves.write(save)
  const result = resolveRound(save)
  assert.deepEqual(new SaveService(store).load(), save)
  const settled = settleRound(save, result, 'round1')
  assert.equal(saves.write(settled), true)
  assert.equal(store.writes, 2)
  const reloaded = new SaveService(store).load()
  assert.deepEqual(reloaded, settled)
  assert.equal(reloaded.currentWorldLevel, 2)
  assert.equal(resolveRound({ ...reloaded, currentWorldLevel: 1 }).bonus, 0)
})

test('malformed JSON and invalid fields are safe, valid settings and claims survive', () => {
  for (const raw of ['{', 'null', 'true', '[]', '1', '"foo"']) {
    assert.deepEqual(new SaveService(memoryStore(raw)).load(), defaultSave())
  }
  const store = memoryStore(
    JSON.stringify({
      version: 1,
      coins: Number.MAX_SAFE_INTEGER + 1,
      powerLevel: -1,
      criticalLevel: 26,
      incomeLevel: '3',
      totalRounds: 2.5,
      totalGlassBroken: -1,
      highestUnlockedWorldLevel: 101,
      currentWorldLevel: 4,
      bestDepthByLevel: { 1: 8, 2: 13, 101: 11 },
      claimedCheckpointIds: ['1:1', '1:1', '101:2', '1:7', 5],
      soundEnabled: 'false',
      lowGraphics: true,
      lastSettledRoundId: {},
      lastBonusRoundId: '',
    }),
  )
  assert.deepEqual(new SaveService(store).load(), {
    ...defaultSave(),
    bestDepthByLevel: { 1: 8 },
    claimedCheckpointIds: ['1:1', '1:2'],
    lowGraphics: true,
  })
})

test('former final-world saves unlock world six once and preserve records and replay selection', () => {
  const completed = {
    ...defaultSave(),
    powerLevel: 35,
    incomeLevel: 35,
    momentumLevel: 25,
    coins: 8200,
    highestUnlockedWorldLevel: 5,
    currentWorldLevel: 5,
    bestDepthByLevel: { 1: 12, 2: 15, 3: 18, 4: 22, 5: 25 },
  }
  const store = memoryStore(JSON.stringify(completed))
  const service = new SaveService(store)
  const migrated = service.load()
  assert.deepEqual(migrated, {
    ...completed,
    highestUnlockedWorldLevel: 6,
    currentWorldLevel: 6,
    claimedCheckpointIds: Array.from({ length: 5 }, (_, index) =>
      [1, 2, 3].map((id) => index + 1 + ':' + id),
    ).flat(),
  })
  assert.equal(service.write(migrated), true)
  assert.deepEqual(service.load(), migrated)
  assert.equal(resolveRound({ ...migrated, currentWorldLevel: 5 }).bonus, 0)
  store.value = JSON.stringify({ ...completed, currentWorldLevel: 3 })
  assert.equal(service.load().currentWorldLevel, 3)
  assert.equal(service.load().highestUnlockedWorldLevel, 6)
  store.value = JSON.stringify({ ...completed, bestDepthByLevel: { 5: 11 } })
  assert.equal(service.load().highestUnlockedWorldLevel, 5)
})

test('maximum levels and the final record survive a save and reload', () => {
  const service = new SaveService(memoryStore())
  const final = {
    ...defaultSave(),
    powerLevel: 100,
    incomeLevel: 100,
    momentumLevel: 25,
    currentWorldLevel: 100,
    highestUnlockedWorldLevel: 100,
  }
  const saved = settleRound(
    final,
    resolveRound(final),
    'last',
  )
  assert.equal(saved.bestDepthByLevel[100], 1000)
  assert.equal(service.write(saved), true)
  assert.deepEqual(service.load(), saved)
})

test('unversioned data migrates on next write and a future version is preserved', () => {
  const store = memoryStore(JSON.stringify({ powerLevel: 6, coins: 100 }))
  const saves = new SaveService(store)
  assert.deepEqual(saves.load(), { ...defaultSave(), powerLevel: 6, coins: 100 })
  assert.equal(saves.write(saves.load()), true)
  assert.equal(JSON.parse(store.value).version, 2)
  store.value = '{"version":3}'
  const older = new SaveService(store)
  assert.deepEqual(older.load(), defaultSave())
  assert.equal(older.available, false)
  assert.equal(older.write(defaultSave()), false)
  assert.equal(store.value, '{"version":3}')
})

test('blocked reads preserve stored data and support play in memory', () => {
  const store = memoryStore()
  store.getItem = () => {
    throw new Error('blocked')
  }
  const saves = new SaveService(store)
  const save = saves.load()
  assert.equal(saves.available, false)
  const played = settleRound(
    save,
    resolveRound(save),
    'A',
  )
  assert.equal(saves.write(played), false)
  assert.equal(store.writes, 0)
  assert.deepEqual(saves.load(), played)
})

test('a quota error keeps the latest session, then a retry restores persistence', () => {
  const store = memoryStore()
  const write = store.setItem
  store.setItem = () => {
    throw new Error('quota')
  }
  const saves = new SaveService(store)
  const save = { ...saves.load(), coins: 100 }
  assert.equal(saves.write(save), false)
  assert.equal(saves.available, false)
  assert.deepEqual(saves.load(), save)
  store.setItem = write
  assert.equal(saves.write(save), true)
  assert.equal(saves.available, true)
  assert.deepEqual(new SaveService(store).load(), save)
})

test('pre-balance v1 records and checkpoint receipts for the entire campaign still load intact', () => {
  const saved = {
    ...defaultSave(),
    currentWorldLevel: 81,
    highestUnlockedWorldLevel: 100,
    powerLevel: 95,
    incomeLevel: 83,
    version: 1,
    criticalLevel: 21,
    coins: 67213,
    lastSettledRoundId: 'legacy',
  }
  for (let level = 1; level <= 100; level++) {
    const metres = 12 + Math.round((6 * Math.max(0, level - 5)) / 95)
    saved.bestDepthByLevel[level] = metres
    saved.claimedCheckpointIds.push(`${level}:1`, `${level}:2`, `${level}:3`)
  }
  delete saved.momentumLevel
  const loaded = new SaveService(memoryStore(JSON.stringify(saved))).load()
  delete saved.criticalLevel
  saved.version = 2
  saved.momentumLevel = 21
  for (const world of worlds) saved.bestDepthByLevel[world.level] = world.metres
  assert.deepEqual(loaded, saved)
  assert.equal(resolveRound(loaded).bonus, 0)
})
