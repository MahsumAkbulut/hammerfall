import test from 'node:test'
import assert from 'node:assert/strict'
import { wingDesign } from '../src/config/wings.ts'
import { createWings } from '../src/scene/Wings.ts'
import { SaveService } from '../src/services/SaveService.ts'

test('wing designs change at every fifth stage and use one mesh', () => {
  const colors = new Set()
  for (let world = 1; world <= 100; world++) {
    const design = wingDesign(world, 1)
    colors.add(design.color)
    if (world > 1) {
      const previous = wingDesign(world - 1, 1)
      if (world % 5) assert.deepEqual(design, previous)
      else assert.notDeepEqual(design.feathers, previous.feathers)
    }
    const mesh = createWings(world, 25)
    assert.equal(mesh.geometry.attributes.position.count, design.feathers.length * 24)
    mesh.geometry.dispose()
    mesh.material.dispose()
  }
  assert.equal(colors.size, 21)
})

test('existing Aura levels carry over, with new trim at each fifth upgrade', () => {
  for (let level = 1; level <= 25; level++) {
    const store = new SaveService({ getItem: () => JSON.stringify({version: 2, auraLevel: level}) })
    assert.equal(store.load().wingsLevel, level)
    if (level % 5 === 0) assert.notEqual(wingDesign(1, level).trim, wingDesign(1, level - 1).trim)
  }
})
