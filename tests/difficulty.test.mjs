import assert from 'node:assert/strict'
import test from 'node:test'
import { defaultSave, resolveRound, stats } from '../src/core/GameState.ts'
import { jarLayout } from '../src/core/Lanes.ts'
import { resolvePath, resistanceAt } from '../src/core/RoundResolver.ts'
import { flightTime, worlds } from '../src/config/worldLevels.ts'
import { balance } from '../src/config/balance.ts'

test('starter clears every route in world one, including its trap with no shield or charge', () => {
  const first = worlds[0]
  const power = stats(defaultSave()).power
  const effort = first.resistance.reduce((sum, value) => sum + value, 0)
  for (let totalRounds = 0; totalRounds < 100; totalRounds++) {
    const save = { ...defaultSave(), totalRounds }
    const layout = jarLayout(save)
    // An upper bound on every possible choice sequence, even unrestricted jumps.
    const traps = layout.filter((row) => row.includes('trap')).length
    assert.ok(effort + balance.trapPenalty * traps <= power)
    const worst = layout.map((row) =>
      row.includes('trap') ? 'trap' : row.find((kind) => kind === 'coins' || kind === 'gold'),
    )
    assert.equal(resolvePath(save, power, false, worst).completed, true)
  }
})

test('each difficulty band increases effort and hazards without reducing the reaction window below 540 ms', () => {
  const boundaries = [1, 5, 10, 20, 35, 50, 100].map((level) => worlds[level - 1])
  assert.deepEqual(
    boundaries.map((world) => world.traps),
    [1, 1, 2, 4, 6, 8, 12],
  )
  assert.deepEqual(
    boundaries.map((world) => world.resistance.reduce((sum, hp) => sum + hp, 0)),
    [15, 30, 66, 174, 354, 546, 1200],
  )
  let previousDelay = 0.9
  let previousTraps = 1
  let previousPay = 0
  for (const { level, boxes, traps } of worlds) {
    const save = { ...defaultSave(), currentWorldLevel: level }
    assert.ok(traps >= previousTraps && traps <= previousTraps + 1)
    previousTraps = traps
    const delay = flightTime(level, 0)
    assert.ok(delay <= previousDelay && previousDelay - delay <= 0.01)
    previousDelay = delay
    for (let row = 0; row < boxes; row++) {
      const hp = resistanceAt(level, row)
      assert.ok(Number.isSafeInteger(hp) && hp >= 1)
      if (row > 0) assert.ok(hp >= resistanceAt(level, row - 1))
      const seconds = flightTime(level, row)
      assert.ok(seconds >= 0.54 && seconds <= 0.9)
      if (row > 0) assert.ok(seconds <= flightTime(level, row - 1))
    }
    for (const totalRounds of [0, 1, 17, 847]) {
      const rows = jarLayout({ ...save, totalRounds })
      assert.equal(rows.flat().filter((kind) => kind === 'trap').length, traps)
      if (level <= 10) assert.ok(rows.every((row) => row[1] !== 'trap'))
    }
    const result = resolveRound({ ...save, powerLevel: 100 }, () => 1)
    assert.ok(result.normal + result.bonus >= previousPay)
    previousPay = result.normal + result.bonus
    if (level <= 5) assert.ok(resolveRound(save, () => 1).completed)
    if (level >= 11) assert.ok(!resolveRound(save, () => 1).completed)
  }
})
