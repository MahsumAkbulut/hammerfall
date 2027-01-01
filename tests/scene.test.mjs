import { createWings } from '../src/scene/Wings.ts'
import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3, Scene } from 'three'
import { createHammer } from '../src/scene/Hammer.ts'
import { HammerEvolution } from '../src/scene/HammerEvolution.ts'
import { GlassCourse } from '../src/scene/GlassCourse.ts'
import { tiers, worlds } from '../src/core/GameState.ts'

test('evolution keeps both models during the sweep and releases the old one and glow at the end', () => {
  const scene = new Scene()
  let hammer = createHammer()
  scene.add(hammer)
  for (let tier = 1; tier < tiers.length; tier++) {
    const reduced = tier % 2 === 0
    const duration = reduced ? 0.42 : 1.4
    let released = false
    hammer.children[0].geometry.addEventListener('dispose', () => {
      released = true
    })
    const change = new HammerEvolution(hammer, tier, () => {})
    const initialRotation = hammer.rotation.clone()
    const initialPosition = hammer.position.clone()
    const initialScale = hammer.scale.clone()
    assert.equal(change.update(duration * 0.5, reduced), false)
    assert.equal(scene.children.length, 3)
    assert.equal(released, false)
    assert.equal(change.next.rotation.y === initialRotation.y, reduced)
    hammer.rotation.copy(initialRotation)
    hammer.position.copy(initialPosition)
    hammer.scale.copy(initialScale)
    assert.equal(change.update(duration * 0.5, reduced), true)
    assert.equal(released, true)
    assert.equal(scene.children.length, 1)
    assert.equal(scene.children[0], change.next)
    hammer = change.next
  }
})

test('only the hit box disappears and the cracked one resets after a round', () => {
  const scene = new Scene()
  const course = new GlassCourse(scene)
  const reset = () =>
    course.reset(
      1,
      [],
      [4, 8, 12],
      [
        ['gold', 'coins', 'trap'],
        ['empty', 'charge', 'gold'],
      ],
    )
  reset()
  const boxes = scene.children.filter((node) => node.isGroup && node.visible)
  const row = boxes.filter((box) => box.position.y === 0)
  assert.equal(row.length, 3)
  course.breakBox(0, -1)
  assert.equal(row.filter((box) => box.visible).length, 2)
  assert.equal(row.find((box) => box.position.x < 0).visible, false)
  const stuck = boxes.find((box) => box.position.y === -course.spacing && box.position.x === 0)
  const children = stuck.children.length
  course.crackBox(1, 0)
  course.setSpacing(4)
  assert.equal(stuck.position.y, -4)
  assert.equal(stuck.children.length, children + 1)
  reset()
  assert.ok(row.every((box) => box.visible))
  assert.equal(stuck.children.length, children)
})

test('every hammer has a single mesh and the same contact point', () => {
  for (const [index, name] of tiers.entries()) {
    const hammer = createHammer(index)
    hammer.rotation.set(0.04, -0.39, Math.PI / 2, 'YXZ')
    const bounds = new Box3().setFromObject(hammer, true)
    assert.ok(Math.abs(bounds.min.y + 1.175) < 0.05, name)
    let meshes = 0
    hammer.traverse((node) => {
      if (node.isMesh) meshes++
    })
    assert.equal(meshes, 1, name)
  }
})

test('100 rounds reuse course meshes and fully drain both particle pools', () => {
  const scene = new Scene()
  const course = new GlassCourse(scene)
  const original = [...scene.children]
  const pools = original.filter((node) => node.isInstancedMesh)
  assert.equal(pools.length, 2)
  for (let turn = 0; turn < 100; turn++) {
    const world = worlds[turn % worlds.length]
    const depths = world.checkpoints.map((c) => c.depth)
    course.reset(world.level, turn % 2 ? depths : [], depths)
    for (let index = 0; index < world.boxes; index++) {
      course.breakBox(index)
      course.update(0.03, index, turn % 2 === 0)
      for (const pool of pools) {
        assert.ok(pool.count > 0 && pool.count <= pool.instanceMatrix.count)
      }
    }
    course.update(1, world.boxes, false)
    assert.ok(pools.every((pool) => pool.count === 0))
    assert.ok(original.every((node) => node.parent === scene))
    assert.equal(scene.children.length, original.length)
  }
})

test('all wing evolutions sweep both pairs with the same hammer and release only the old pair', () => {
  const scene = new Scene()
  let hammer = createHammer(2)
  let wings = createWings(1)
  hammer.add(wings)
  scene.add(hammer)
  for (let level = 5; level <= 100; level += 5) {
    const next = createWings(level)
    let disposed = 0
    wings.geometry.addEventListener('dispose', () => disposed++)
    const change = new HammerEvolution(hammer, 2, () => {}, next)
    const reduced = level % 10 === 0
    const half = reduced ? 0.21 : 0.7
    assert.equal(change.update(half, reduced), false)
    assert.equal(wings.parent, hammer)
    assert.equal(next.parent, change.next)
    assert.equal(change.next.name, hammer.name)
    assert.equal(disposed, 0)
    assert.equal(change.update(half, reduced), true)
    assert.equal(disposed, 1)
    assert.equal(scene.children.length, 1)
    hammer = change.next
    wings = next
  }
})
