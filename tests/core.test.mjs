import assert from 'node:assert/strict'
import test from 'node:test'
import {
  addReward,
  cost,
  defaultSave,
  limits,
  resolveRound,
  settleRound,
  stats,
  tierIndex,
  tiers,
  upgrade,
  worlds,
} from '../src/core/GameState.ts'
import { jarLayout } from '../src/core/Lanes.ts'
import { resistanceAt, resolvePath, startStrike } from '../src/core/RoundResolver.ts'

test('a standard first strike clears the tutorial and leaves the input intact', () => {
  const save = defaultSave()
  const result = resolveRound(save)
  assert.equal(result.power, 30)
  assert.equal(result.remaining, 15)
  assert.equal(result.broken, 12)
  assert.equal(result.normal, 72)
  assert.equal(result.bonus, 65)
  assert.equal(result.completed, true)
  assert.deepEqual(save, defaultSave())
})

test('strikes have deterministic power and savings, including the last affordable glass', () => {
  const save = { ...defaultSave(), currentWorldLevel: 10 }
  const result = resolveRound(save)
  assert.deepEqual(resolveRound(save), result)
  assert.equal(result.power, 30)
  assert.equal(result.broken, 10)
  assert.equal(result.remaining, 0)
  assert.equal(result.needed, 4)
  assert.equal(result.bonus, 16)
  assert.equal(result.normal, 84)
})

test('a single tutorial funds a power purchase and the next price rounds up', () => {
  let save = defaultSave()
  assert.equal(cost(save, 'power'), 35)
  assert.equal(cost(save, 'income'), 45)
  assert.equal(cost(save, 'momentum'), 55)
  assert.equal(upgrade(save, 'power'), save)
  save = settleRound(save, resolveRound(save), '1')
  const stronger = upgrade(save, 'power')
  assert.equal(stronger.coins, 102)
  assert.equal(cost(stronger, 'power'), 42)
  assert.deepEqual(stats(stronger), { power: 42, income: 1, momentum: 0.08 })
  for (const [state, count] of [
    [save, 10],
    [stronger, 12],
  ]) {
    assert.equal(resolveRound({ ...state, currentWorldLevel: 10 }).broken, count)
  }
})

test('each upgrade changes its own stat and caps apply to free upgrades too', () => {
  const save = { ...defaultSave(), coins: 55 }
  const richer = upgrade(save, 'income')
  assert.equal(richer.coins, 10)
  assert.deepEqual(stats(richer), { power: 30, income: 1.2, momentum: 0.08 })
  const hit = resolveRound(richer)
  assert.equal(hit.normal, 86)
  assert.equal(hit.bonus, 65)
  const faster = upgrade(save, 'momentum')
  assert.equal(faster.coins, 0)
  assert.deepEqual(stats(faster), { power: 30, income: 1, momentum: 0.09 })
  for (const key of Object.keys(limits)) {
    const capped = { ...save, coins: 1_000_000, [key + 'Level']: limits[key] }
    assert.equal(cost(capped, key), null)
    assert.equal(upgrade(capped, key), capped)
    assert.equal(upgrade(capped, key, true), capped)
  }
  assert.equal(stats({ ...save, momentumLevel: 24 }).momentum, 0.31)
  assert.equal(stats({ ...save, momentumLevel: 25 }).momentum, 0.32)
})

test('every fifth step adds its own power or income milestone without changing other stats', () => {
  const save = defaultSave()
  for (let level = 2; level <= limits.power; level++) {
    const state = { ...save, incomeLevel: level - 1, powerLevel: level - 1 }
    const current = stats(state)
    const stronger = stats(upgrade(state, 'power', true))
    const richer = stats(upgrade(state, 'income', true))
    assert.equal(stronger.power - current.power, level % 5 ? 12 : 15)
    assert.equal(Math.round((richer.income - current.income) * 100), level % 5 ? 20 : 30)
    assert.equal(stronger.income, current.income)
    assert.equal(richer.power, current.power)
  }
})

test('skins evolve at level multiples of five with no progress reset', () => {
  let save = { ...defaultSave(), coins: 2_000_000 }
  assert.equal(tiers.length, 21)
  assert.deepEqual(limits, { power: 100, income: 100, momentum: 25 })
  for (let level = 1; level <= limits.power; level++) {
    assert.equal(save.powerLevel, level)
    assert.equal(tierIndex(level), Math.floor(level / 5))
    save = upgrade(save, 'power')
  }
})

test('prices increase continuously with an affordable early curve', () => {
  for (const [key, base, growth] of [
    ['power', 35, 1.19],
    ['income', 45, 1.21],
    ['momentum', 55, 1.23],
  ]) {
    let previous = 0
    for (let level = 1; level < limits[key]; level++) {
      const price = cost({ ...defaultSave(), [key + 'Level']: level }, key)
      assert.ok(Number.isSafeInteger(price) && price > previous)
      if (level <= 20 || key === 'momentum') assert.equal(price, Math.ceil(base * growth ** (level - 1)))
      previous = price
    }
  }
})

test('100 worlds grow steadily to an affordable 54-row finish with three checkpoints', () => {
  assert.equal(worlds.length, 100)
  let previousPower = 0
  let previousBoxes = 12
  for (const world of worlds) {
    const { level, boxes, checkpoints } = world
    const power = Array.from({ length: boxes }, (_, row) => resistanceAt(level, row)).reduce(
      (total, value) => total + value,
      0,
    )
    assert.ok(power > previousPower && power - previousPower <= 15)
    assert.ok(boxes === previousBoxes || boxes === previousBoxes + 1)
    assert.ok(world.metres >= boxes)
    assert.deepEqual(
      checkpoints.map((point) => point.depth),
      [Math.round(boxes / 3), Math.round((2 * boxes) / 3), boxes],
    )
    assert.equal(checkpoints.length, 3)
    assert.equal(checkpoints[2].depth, boxes)
    const save = { ...defaultSave(), currentWorldLevel: level, powerLevel: limits.power }
    assert.equal(resolveRound(save).completed, true)
    previousPower = power
    previousBoxes = boxes
  }
  assert.equal(previousBoxes, 54)
  assert.ok(Math.abs(1200 - previousPower) < 1)
})

test('reload preserves claims and best depth, duplicate and stale settlements are inert', () => {
  let save = { ...defaultSave(), currentWorldLevel: 10, highestUnlockedWorldLevel: 10 }
  const first = resolveRound(save)
  save = settleRound(save, first, 'A')
  assert.equal(save.coins, 100)
  assert.equal(settleRound(save, first, 'A'), save)
  save = JSON.parse(JSON.stringify(save))
  const repeat = resolveRound(save)
  assert.equal(repeat.bonus, 0)
  assert.equal(repeat.normal, 84)
  save = settleRound(save, repeat, 'B')
  assert.equal(settleRound(save, first, 'A'), save)
  save = settleRound(save, resolveRound(save), 'C')
  assert.equal(save.coins, 268)
  assert.equal(save.totalRounds, 3)
  assert.equal(save.totalGlassBroken, 30)
  assert.equal(save.bestDepthByLevel[10], 28)
  assert.deepEqual(save.claimedCheckpointIds, ['10:1'])
})

test('multi-capsule completion unlocks the next level and replay preserves later progress', () => {
  const save = { ...defaultSave(), powerLevel: 35 }
  const first = resolveRound(save)
  assert.equal(first.broken, 12)
  assert.equal(first.normal, 72)
  assert.equal(first.bonus, 65)
  const next = settleRound(save, first, '1')
  assert.equal(next.currentWorldLevel, 2)
  assert.equal(next.highestUnlockedWorldLevel, 2)
  assert.equal(next.powerLevel, 35)
  assert.equal(next.coins, 137)
  assert.equal(settleRound(next, first, 'another'), next)
  const advanced = settleRound(next, resolveRound(next), '2')
  const replay = { ...advanced, currentWorldLevel: 1 }
  const again = resolveRound(replay)
  assert.equal(again.bonus, 0)
  const after = settleRound(replay, again, '3')
  assert.equal(after.highestUnlockedWorldLevel, 3)
  assert.equal(after.currentWorldLevel, 2)
  assert.equal(after.coins, replay.coins + 72)
})

test('unsafe credits cannot change a valid balance or cause overflow', () => {
  for (const amount of [NaN, Infinity, -5, 0.5, Number.MAX_SAFE_INTEGER + 1]) {
    assert.equal(addReward(100, amount), 100)
  }
  const save = { ...defaultSave(), coins: Number.MAX_SAFE_INTEGER - 1 }
  assert.equal(settleRound(save, resolveRound(save), '1').coins, Number.MAX_SAFE_INTEGER)
})

function playCampaign(steer) {
  let save = defaultSave()
  for (let round = 1; round <= 1000; round++) {
    const { power } = startStrike(save)
    let lane = 1
    const choices = jarLayout(save).map((row) => {
      if (steer) {
        lane = [1, 0, 2].find(
          (next) => Math.abs(next - lane) <= 1 && ['coins', 'gold'].includes(row[next]),
        )
      }
      return row[lane]
    })
    const strike = resolvePath(save, power, choices)
    if (round <= 10) assert.equal(strike.completed, true, `world ${strike.world}`)
    save = settleRound(save, strike, String(round))
    // Buy the cheapest remaining upgrade whenever possible.
    while (true) {
      const [key] = Object.keys(limits)
        .filter((key) => cost(save, key) !== null)
        .sort((a, b) => cost(save, a) - cost(save, b))
      if (!key || cost(save, key) > save.coins) break
      save = upgrade(save, key)
    }
    if (
      Object.keys(limits).every((key) => cost(save, key) === null) &&
      save.bestDepthByLevel[100] === 1000
    )
      break
  }
  assert.equal(save.currentWorldLevel, 100)
  assert.equal(save.highestUnlockedWorldLevel, 100)
  for (const world of worlds) {
    assert.equal(save.bestDepthByLevel[world.level], world.metres)
    assert.equal(world.checkpoints.length, 3)
  }
  assert.deepEqual(
    save.claimedCheckpointIds,
    worlds.flatMap((w) => w.checkpoints.map((c) => c.id)),
  )
  for (const [key, max] of Object.entries(limits)) {
    assert.equal(save[key + 'Level'], max)
  }
  const replay = resolveRound(save)
  assert.equal(replay.completed, true)
  assert.equal(replay.bonus, 0)
  assert.ok(replay.normal > 24000)
  return save.totalRounds
}

test('100 worlds and all upgrades are achievable ad-free, with and without steering', () => {
  const centered = playCampaign(false)
  const steered = playCampaign(true)
  assert.ok(steered < centered && steered < 300 && centered < 600)
})
