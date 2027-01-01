import test from 'node:test'
import assert from 'node:assert/strict'
import { wingDesign } from '../src/config/wings.ts'
import { createWings } from '../src/scene/Wings.ts'
import { SaveService } from '../src/services/SaveService.ts'

test('wing designs change at every fifth Wings level and use one mesh', () => {
  const colors = new Set()
  for (let world = 1; world <= 100; world++) {
    const design = wingDesign(world)
    colors.add(design.color)
    if (world > 1) {
      const previous = wingDesign(world - 1)
      if (world % 5) assert.deepEqual(design, previous)
      else assert.notDeepEqual(design.feathers, previous.feathers)
    }
    const mesh = createWings(world)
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
    if (level % 5 === 0) assert.notEqual(wingDesign(level).trim, wingDesign(level - 1).trim)
  }
})

import { wingCollection } from '../src/ui/HammerCollection.ts'
import { tierIndex, unlockLevel } from '../src/config/hammerTiers.ts'

test('wing gallery follows every upgrade threshold including the final unlock', () => {
  for (let level = 1; level <= 100; level++) {
    const html = wingCollection(level)
    const current = tierIndex(level)
    assert.equal(html.match(/class="owned"/g).length, current + 1)
    assert.equal((html.match(/class="locked"/g) ?? []).length, 20 - current)
    assert.equal(html.match(/aria-current="true"/g).length, 1)
    assert.ok(html.includes('Equipped, Wings ' + unlockLevel(current)))
    assert.ok(html.includes(current === 20 ? 'Final form' : '/ Wings ' + unlockLevel(current + 1)))
    if (level % 5) assert.deepEqual(wingDesign(level), wingDesign(unlockLevel(current)))
  }
})
