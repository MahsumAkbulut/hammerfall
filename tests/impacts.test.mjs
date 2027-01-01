import assert from 'node:assert/strict'
import test from 'node:test'
import { Color, CylinderGeometry, Matrix4, Scene, Vector3 } from 'three'
import { Effects } from '../src/scene/Effects.ts'

function setup() {
  const scene = new Scene()
  const geometry = new CylinderGeometry()
  const effects = new Effects(scene, geometry)
  const coins = scene.children.find((node) => node.geometry === geometry)
  const shards = scene.children.find((node) => node.isInstancedMesh && node !== coins)
  const flash = scene.children.find((node) => !node.isInstancedMesh)
  return { effects, scene, coins, shards, flash }
}

test('gold fans out, converges and disappears before the next impact', (t) => {
  t.mock.method(Math, 'random', () => 0.5)
  const { effects, coins } = setup()
  const matrix = new Matrix4()
  function separation() {
    coins.getMatrixAt(0, matrix)
    const left = new Vector3().setFromMatrixPosition(matrix)
    coins.getMatrixAt(1, matrix)
    return left.distanceTo(new Vector3().setFromMatrixPosition(matrix))
  }
  effects.burst(0, 0, false, 'gold')
  effects.update(0)
  const start = separation()
  effects.update(0.1)
  assert.ok(separation() > start)
  effects.update(0.22)
  assert.ok(coins.count > 0 && separation() < start * 0.25)
  effects.update(0.1)
  assert.equal(coins.count, 0)
})

test('special impacts have distinct emblems and tints, with a protective flash for blocked traps', () => {
  const { effects, coins, shards, flash } = setup()
  const geometries = new Set()
  const colors = new Set()
  for (const kind of ['gold', 'shield', 'charge', 'trap', 'blocked']) {
    effects.reset()
    const blocked = kind === 'blocked'
    effects.burst(-3, -7, false, blocked ? 'trap' : kind, blocked)
    effects.update(0.05)
    const color = new Color()
    shards.getColorAt(0, color)
    colors.add(color.getHex())
    assert.equal(flash.visible, true, kind)
    assert.equal(flash.position.x, -3)
    assert.ok(Math.abs(flash.position.y + 7) < 1)
    geometries.add(flash.geometry)
    assert.equal(coins.count > 0, kind === 'gold')
    effects.update(0.35)
    assert.equal(flash.visible, false)
  }
  assert.equal(colors.size, 5)
  assert.equal(geometries.size, 5)
})

test('gold showers more coins, low graphics reduces motion and particles, and reset clears all', () => {
  const { scene, effects, coins, shards, flash } = setup()
  const original = [...scene.children]
  for (const low of [false, true]) {
    effects.burst(0, 0, low, 'coins')
    effects.update(0.01)
    const regular = coins.count
    assert.ok(regular > 0)
    assert.equal(flash.visible, false)
    effects.reset()
    effects.burst(0, 0, low, 'gold')
    effects.update(0.01)
    assert.ok(coins.count > regular)
    assert.equal(shards.count < 20, low)
    const scale = flash.scale.x
    effects.update(0.15)
    assert.equal(flash.scale.x === scale, low)
    effects.reset()
    assert.equal(flash.visible, false)
    assert.equal(shards.count + coins.count, 0)
  }
  for (let i = 0; i < 100; i++) {
    effects.burst(0, 0, false, i % 2 ? 'gold' : 'trap')
    effects.update(0.01)
    for (const mesh of [shards, coins]) assert.ok(mesh.count <= mesh.instanceMatrix.count)
  }
  effects.update(1)
  assert.equal(shards.count + coins.count, 0)
  assert.equal(flash.visible, false)
  assert.deepEqual(scene.children, original)
})

test('energized and final glass impacts intensify a reused shard pool and shockwave', () => {
  const { effects, scene, shards } = setup()
  const ring = scene.children.find((node) => node.geometry?.type === 'RingGeometry')
  assert.ok(shards.material.isMeshPhongMaterial)
  assert.ok(shards.geometry.attributes.normal)
  function strike(energized, final, low = false) {
    effects.reset()
    effects.burst(2, -3, low, 'coins', false, energized, final)
    effects.update(0.03)
    assert.equal(ring.visible, (energized || final) && !low)
    return shards.count
  }
  const normal = strike(false, false)
  const energized = strike(true, false)
  const final = strike(false, true)
  assert.ok(normal < energized && energized < final)
  assert.ok(strike(true, true, true) < normal)
  effects.reset()
  assert.equal(ring.visible, false)
  assert.equal(shards.count, 0)
})
