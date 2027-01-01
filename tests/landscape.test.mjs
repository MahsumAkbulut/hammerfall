import assert from 'node:assert/strict'
import test from 'node:test'
import { drawLandscape, paintPreview, scrollLandscape, swingTravel } from '../src/scene/Landscape.ts'
import { skyTheme } from '../src/scene/SkyArt.ts'
import { worlds } from '../src/config/worldLevels.ts'

function makeCanvas() {
  const noop = () => {}
  const context = {
    globalAlpha: 1,
    draws: [],
    clouds: [],
    wind: 0,
    createLinearGradient: () => ({ addColorStop: noop }),
    createRadialGradient: () => ({ addColorStop: noop }),
    drawImage(tile, x, y) {
      this.draws.push([tile, y])
    },
    translate(x, y) {
      this.clouds.push([x, y])
    },
    clearRect() {
      this.clouds.length = 0
    },
    fill() {
      this.wind++
    },
    beginPath: noop,
    closePath: noop,
    moveTo: noop,
    lineTo: noop,
    quadraticCurveTo: noop,
    fillRect: noop,
    stroke: noop,
    arc: noop,
    ellipse: noop,
    save: noop,
    restore: noop,
    scale: noop,
    resetTransform: noop,
    clip: noop,
  }
  return { getContext: () => context }
}

test('each world has a repeatable sky and cloud layout with only three cached layers', () => {
  const sky = makeCanvas()
  const layers = []
  const reduced = { matches: false }
  Object.assign(globalThis, {
    innerWidth: 390,
    innerHeight: 844,
    devicePixelRatio: 3,
    matchMedia: () => reduced,
    document: {
      createElement() {
        const tile = makeCanvas()
        layers.push(tile)
        return tile
      },
    },
  })
  const layouts = new Set()
  const themes = new Set()
  const cloudLayout = () => JSON.stringify(layers.slice(1).map((layer) => layer.getContext().clouds))
  for (const world of worlds) {
    drawLandscape(sky, world.level)
    assert.equal(layers.length, 3)
    assert.equal(sky.width, 585)
    layouts.add(cloudLayout())
    const { top, middle, haze } = skyTheme(world.level)
    themes.add(top + middle + haze)
  }
  assert.equal(layouts.size, worlds.length)
  assert.equal(themes.size, worlds.length)
  drawLandscape(sky, 1)
  assert.equal(cloudLayout(), layouts.values().next().value)
  const screen = sky.getContext()
  const { draws } = screen
  draws.length = 0
  const thumbnail = makeCanvas()
  thumbnail.width = 216
  thumbnail.height = 144
  function preview(level) {
    thumbnail.getContext().clearRect()
    paintPreview(thumbnail, level)
    return JSON.stringify(thumbnail.getContext().clouds)
  }
  const first = preview(1)
  assert.notEqual(first, preview(100))
  assert.equal(preview(1), first)
  assert.equal(cloudLayout(), layouts.values().next().value)
  assert.equal(layers.length, 3)
  assert.equal(draws.length, 0)
  scrollLandscape(1)
  assert.ok(screen.wind > 0)
  assert.equal(draws.length, 5)
  const [land, far, near] = layers
  for (const tile of [far, near]) {
    const ys = draws.filter(([image]) => image === tile).map(([, y]) => y)
    assert.equal(ys[1] - ys[0], sky.height)
  }
  assert.ok(draws[3][1] < draws[1][1] && draws[1][1] < draws[0][1] && draws[0][1] < 0)
  const finish = worlds[0].boxes + swingTravel
  scrollLandscape(finish)
  assert.equal(draws.findLast(([tile]) => tile === land)[1], sky.height - land.height)
  scrollLandscape(finish) // Erase the last wind streaks, then stop drawing.
  draws.length = 0
  scrollLandscape(finish)
  assert.equal(draws.length, 0)
  reduced.matches = true
  scrollLandscape(2)
  scrollLandscape(3)
  assert.deepEqual(
    draws.map(([, y]) => y),
    [-0, -0, -0],
  )
  reduced.matches = false
  drawLandscape(sky, 1, true)
  assert.equal(sky.width, 390)
  screen.wind = 0
  scrollLandscape(1)
  assert.equal(screen.wind, 0)
  assert.equal(layers.length, 3)
})
