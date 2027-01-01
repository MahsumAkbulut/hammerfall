import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { planFlip, sampleFlip, planSteer, sampleSteer } from '../src/scene/Flip.ts'
import { Energy } from '../src/scene/Energy.ts'
import { defaultSave, worlds } from '../src/core/GameState.ts'
import { resolvePath } from '../src/core/RoundResolver.ts'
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
    assert.equal(save.wingsLevel, level)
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
    energy.update(pos, frame / 60, 0xffffff, 1, 1, pos, 1, false, false)
    assert.equal(energy.mesh.instanceMatrix, buffer)
    assert.ok(energy.mesh.count > 0 && energy.mesh.count <= buffer.count)
  }
  energy.reset()
  energy.update(pos, 201, 0xffffff, 1, 1, pos, 1, true, true)
  assert.equal(energy.mesh.visible, false)
})

test('saved Momentum upgrades become cosmetic Wings without reducing glass costs', () => {
  const service = new SaveService({ getItem: () => JSON.stringify({version: 2, momentumLevel: 25}) })
  const save = service.load()
  assert.equal(save.wingsLevel, 25)
  const path = Array(12).fill('coins')
  assert.deepEqual(resolvePath(save, 30, path), resolvePath(defaultSave(), 30, path))
})

test('steering ends at the selected lane with an aligned face, including last-frame taps', () => {
  for (const fps of [15, 24, 30, 60, 90, 120, 144]) {
    for (const left of [0.001, 0.09, 0.199, 0.2, 0.31, 0.54, 0.9]) {
      for (const direction of [-1, 1]) {
        const move = planSteer(rest, direction, direction, 0, left)
        const hit = sampleSteer(move, Math.ceil(left * fps) / fps)
        assert.equal(hit.lane, direction)
        assert.equal(hit.arc, 0)
        assert.equal(Math.cos(hit.roll), 1)
        const visible = move.rebound
          ? planSteer({ ...rest, lane: direction }, direction, move.rebound, 0, 0.54 - 1 / fps)
          : move
        const mid = sampleSteer(visible, Math.round(visible.duration * fps / 2) / fps)
        assert.ok(mid.arc > 0.5)
        assert.ok(-direction * mid.roll > 0.5)
        assert.equal(sampleSteer(visible, 1).roll, -direction * Math.PI * 2)
      }
    }
  }
})

test('retargeting preserves pose and replaces a pending rebound without moving the hit time', () => {
  let move = planSteer(rest, 1, 1, 0, 0.54)
  for (const [time, target] of [[0.12, 0], [0.16, -1], [0.36, 0], [0.52, 1]]) {
    const pose = sampleSteer(move, time)
    move = planSteer(pose, target, target - move.target, time, 0.54 - time)
    assert.deepEqual(sampleSteer(move, time), pose)
  }
  assert.equal(move.rebound, 1)
  assert.equal(sampleSteer(move, 0.54).lane, 1)
  assert.equal(sampleSteer(move, 0.54).arc, 0)
})
