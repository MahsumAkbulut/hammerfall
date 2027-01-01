import assert from 'node:assert/strict'
import test from 'node:test'
import { defaultSave, resolveRound, stats } from '../src/core/GameState.ts'
import { jarLayout } from '../src/core/Lanes.ts'
import { resolvePath, resistanceAt } from '../src/core/RoundResolver.ts'
import { flightTime, worlds } from '../src/config/worldLevels.ts'
import { balance } from '../src/config/balance.ts'

test('each difficulty band increases effort and hazards without reducing the reaction window below 540 ms', () => {
  const boundaries = [1, 5, 10, 20, 35, 50, 100].map((level) => worlds[level - 1])
  assert.deepEqual(
    boundaries.map((world) => world.traps),
    [5, 7, 8, 10, 13, 17, 29],
  )
  assert.deepEqual(
    boundaries.map((world) => world.resistance.reduce((sum, hp) => sum + hp, 0)),
    [27, 72, 135, 260, 450, 640, 1270],
  )
  let previousDelay = 0.9
  let previousTraps = 5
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
      assert.equal(rows.flat().filter((kind) => kind === 'trap').length, traps + Math.floor(level / 20))
      const power = stats({ ...save, powerLevel: 100 }).power
      assert.equal(resolvePath(save, power, rows.map(row => row[1])).completed, false)
    }
    const result = resolveRound({ ...save, powerLevel: 100 })
    assert.ok(result.normal + result.bonus >= previousPay)
    previousPay = result.normal + result.bonus
    if (level === 1) assert.ok(resolveRound(save).completed)
    if (level >= 2) assert.ok(!resolveRound(save).completed)
  }
})

test('only consecutive unshielded hits drain the entire hammer', () => {
  const strike = (...kinds) => resolvePath(defaultSave(), 100, kinds)
  assert.equal(strike('trap', 'trap', 'coins').broken, 2)
  assert.ok(strike('trap', 'coins', 'trap').remaining > 0)
  assert.ok(strike('shield', 'trap', 'trap').remaining > 0)
  assert.equal(strike('shield', 'trap', 'trap', 'trap').remaining, 0)
})
