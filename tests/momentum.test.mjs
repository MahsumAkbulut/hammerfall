import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { planFlip, sampleFlip } from '../src/scene/Flip.ts'
import { Energy } from '../src/scene/Energy.ts'
import { defaultSave, worlds } from '../src/core/GameState.ts'
import { resolvePath, hitCost } from '../src/core/RoundResolver.ts'
import { flightTime, metresAt } from '../src/config/worldLevels.ts'
import { SaveService } from '../src/services/SaveService.ts'

const rest = { lane: 0, roll: 0, arc: 0 }
test('short, late and long moves finish a directional revolution before contact', () => {
  for (const direction of [-1, 1]) {
    for (const left of [0.015, 0.12, flightTime(100, 50), 0.9]) {
      for (const distance of [0.02, 1, 2]) {
        const from = { ...rest, lane: direction * (1 - distance) }
        const flip = planFlip(from, direction, direction, 0, left)
        const mid = sampleFlip(flip, flip.duration / 2)
        assert.ok(mid.arc >= 1 && -direction * mid.roll > Math.PI)
        if (distance === 2) assert.ok(mid.arc > 1.5)
        for (const fps of [15, 30, 60, 120, 144]) {
          let last = 0
          for (let frame = 0; frame <= Math.ceil(left * fps); frame++) {
            const pose = sampleFlip(flip, frame / fps)
            assert.ok(-direction * (pose.roll - last) >= 0)
            last = pose.roll
            if (frame / fps >= left) {
              assert.equal(pose.lane, direction)
              assert.ok(pose.arc < 1e-10)
              assert.equal(pose.roll, -direction * 2 * Math.PI)
            }
          }
        }
      }
    }
  }
})

test('rapid retargets start on the sampled pose, then settle on the requested lane', () => {
  let flip = planFlip(rest, -1, -1, 0, 0.54)
  for (const [i, target] of [0, 1, 0, -1, 0, 1].entries()) {
    const time = (i + 1) * 0.07
    const pose = sampleFlip(flip, time)
    flip = planFlip(pose, target, target - flip.target, time, 0.54 - time)
    assert.deepEqual(sampleFlip(flip, time), pose)
  }
  const contact = sampleFlip(flip, 0.54)
  assert.equal(contact.lane, 1)
  assert.ok(Math.abs(Math.cos(contact.roll) - 1) < 1e-9)
})

test('savings apply on the next glass, scale with upgrades and never give free hits', () => {
  const save = { ...defaultSave(), currentWorldLevel: 100 }
  const path = Array(54).fill('coins')
  let previous = 0
  for (let momentumLevel = 1; momentumLevel <= 25; momentumLevel++) {
    const state = { ...save, momentumLevel }
    const first = resolvePath(state, 1200, ['coins'])
    assert.equal(first.saved, 0)
    assert.equal(first.momentum, 8 + (momentumLevel - 1) / 2)
    const result = resolvePath(state, 1200, path)
    assert.equal(result.momentum, 100)
    assert.equal(result.saved, result.remaining)
    assert.ok(result.saved > previous && result.saved <= 1200 * 0.32)
    previous = result.saved
    assert.equal(hitCost(1, result.discount, 9999), 1)
  }
})

test('shields protect momentum, traps and misses drain it, new rounds start empty', () => {
  const save = { ...defaultSave(), momentumLevel: 25, currentWorldLevel: 100 }
  const path = Array(5).fill('coins')
  const play = (kinds, power = 1200) => resolvePath(save, power, kinds)
  assert.equal(play([...path, 'trap']).momentum, 55)
  assert.equal(play([...path, 'shield', 'trap']).momentum, 100)
  const failed = play([...path, 'coins'], 1200 - play(path).remaining)
  assert.equal(failed.broken, 5)
  assert.equal(failed.momentum, 55)
  assert.equal(play([]).momentum, 0)
})

test('distance increases smoothly while the longest descent stays under 33 seconds', () => {
  let last = 0
  for (const { level, metres, boxes } of worlds) {
    assert.ok(metres > last && metres - last <= 18)
    last = metres
    let seconds = 1.22 + 0.96
    for (let row = 0; row < boxes; row++) {
      assert.ok(metresAt(level, row + 1) > metresAt(level, row))
      if (row + 1 < boxes) seconds += flightTime(level, row)
    }
    assert.ok(seconds < 33)
    assert.equal(metresAt(level, boxes), metres)
  }
})

test('legacy investments, partial records and checkpoint receipts survive repeated saves', () => {
  for (let level = 1; level <= 25; level++) {
    let raw = JSON.stringify({ version: 1, criticalLevel: level, coins: 6789,
      highestUnlockedWorldLevel: 100, currentWorldLevel: 100, bestDepthByLevel: { 100: 9 } })
    const service = new SaveService({ getItem: () => raw, setItem: (_, data) => raw = data })
    const save = service.load()
    assert.equal(save.momentumLevel, level)
    assert.equal(save.coins, 6789)
    assert.equal(save.bestDepthByLevel[100], 500)
    assert.deepEqual(save.claimedCheckpointIds, ['100:1'])
    service.write(save)
    assert.deepEqual(service.load(), save)
  }
})

test('energy uses one fixed buffer across long falls, low graphics and reduced motion', () => {
  const energy = new Energy()
  const buffer = energy.mesh.instanceMatrix
  const pos = new Vector3()
  for (let frame = 0; frame < 12000; frame++) {
    pos.y -= 0.2
    energy.update(pos, frame / 60, 0xffffff, 100, 1, 1, pos, 1, false, false)
    assert.equal(energy.mesh.instanceMatrix, buffer)
    assert.ok(energy.mesh.count > 0 && energy.mesh.count <= buffer.count)
  }
  energy.reset()
  energy.update(pos, 201, 0xffffff, 0, 1, 1, pos, 1, true, true)
  assert.equal(energy.mesh.visible, false)
})
