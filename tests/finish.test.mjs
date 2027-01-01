import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Landing } from '../src/scene/Landing.ts'
import { FinishPlatform } from '../src/scene/FinishPlatform.ts'
import { worlds, defaultSave, resolveRound, settleRound } from '../src/core/GameState.ts'

test('the last shatter cannot advance or pay before landing, including at low frame rates', () => {
  for (const reduced of [true, false]) {
    for (const fps of [16, 30, 60, 120]) {
      let save = defaultSave()
      const round = resolveRound(save)
      assert.equal(round.completed, true)
      const drop = new Landing(reduced)
      let impacts = 0
      let finished = false
      let previous = 0
      for (let frame = 0; frame <= 2 * fps; frame++) {
        const t = frame / fps
        const { progress, after, impact, finished: ready } = drop.sample(t)
        assert.ok(progress >= previous && progress <= 1)
        previous = progress
        if (after < 0) {
          assert.equal(impact, false)
          assert.equal(ready, false)
          assert.equal(save.currentWorldLevel, 1)
          assert.equal(save.coins, 0)
          assert.ok(progress < 1)
        }
        if (impact) {
          assert.equal(progress, 1)
          assert.equal(ready, false)
          assert.equal(drop.sample(t).impact, false)
          save = settleRound(save, round, 'impact-' + ++impacts)
        }
        if (ready) {
          finished = true
          assert.equal(impacts, 1)
          assert.equal(save.currentWorldLevel, 2)
          assert.equal(save.coins, round.normal + round.bonus + round.extra + round.perfect)
          assert.equal(save.bestDepthByLevel[1], worlds[0].boxes)
        }
      }
      assert.equal(finished, true)
    }
  }
})

test('finish starts in slow motion and accelerates into contact', () => {
  const drop = new Landing(false)
  assert.equal(drop.sample(0).progress, 0)
  assert.ok(drop.sample(0.48).progress < 0.3)
  assert.equal(drop.sample(0.96).impact, true)
})

test('all worlds reuse one podium and a bounded confetti pool, including after resize', () => {
  const podium = new FinishPlatform()
  const pool = podium.children.find((x) => x.isInstancedMesh)
  const original = [...podium.children]
  for (const world of worlds) {
    const rows = world.boxes
    const update = (depth, spacing, after, low = false, reduced = false) =>
      podium.update(depth, rows, spacing, 10, after, low, reduced)
    update(0, 8.15, -1)
    assert.equal(podium.visible, false)
    update(rows - 1, 8.15, -0.2)
    assert.equal(podium.visible, true)
    assert.equal(podium.position.y, 0.7 - rows * 8.15)
    assert.equal(pool.count, 0)
    update(rows, 14, 0.1)
    assert.equal(podium.position.y, 0.7 - rows * 14)
    const count = pool.count
    assert.ok(count > 0 && count <= pool.instanceMatrix.count)
    update(rows, 14, 0.2, true)
    assert.ok(pool.count > 0 && pool.count < count)
    update(rows, 14, 0.3, false, true)
    assert.equal(pool.count, 0)
    update(rows, 14, 0.72)
    assert.equal(pool.count, 0)
    assert.deepEqual(podium.children, original)
  }
})
