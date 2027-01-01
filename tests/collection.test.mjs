import test from 'node:test'
import assert from 'node:assert/strict'
import { hammerArt, hammerCollection } from '../src/ui/HammerCollection.ts'
import { tiers, tierIndex, unlockLevel } from '../src/config/hammerTiers.ts'

test('each model has its own artwork and unlocks at its first playable power level', () => {
  const art = new Set()
  for (const [index] of tiers.entries()) {
    art.add(hammerArt(index))
    const threshold = unlockLevel(index)
    assert.equal(tierIndex(threshold), index)
    if (index) assert.equal(tierIndex(threshold - 1), index - 1)
  }
  assert.equal(art.size, tiers.length)
})

test('collection shows the equipped model, unlocked count and next threshold throughout progression', () => {
  for (let level = 1; level <= 100; level++) {
    const html = hammerCollection(level)
    const current = tierIndex(level)
    assert.equal(html.match(/<li /g).length, tiers.length)
    assert.equal(html.match(/class="owned"/g).length, current + 1)
    assert.equal((html.match(/class="locked"/g) ?? []).length, tiers.length - current - 1)
    assert.equal(html.match(/aria-current="true"/g).length, 1)
    assert.ok(html.includes(`${tiers[current]}, Equipped, Power ${unlockLevel(current)}`))
    assert.ok(
      html.includes(
        tiers[current + 1]
          ? `Next · ${tiers[current + 1]} / Power ${unlockLevel(current + 1)}`
          : 'Final form',
      ),
    )
  }
})
