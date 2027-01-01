import { atmosphere, cloud, randomStream, skyTheme } from './SkyArt.ts'
import { drawHorizon } from './Horizon.ts'
import { drawSkyIslands } from './SkyIslands.ts'
import { worlds } from '../config/worldLevels.ts'

let paintDepth: ((depth: number, speed: number) => void) | undefined
let layers: HTMLCanvasElement[] | undefined
export const swingTravel = 0.36
const skyOverscan = 0.17

export function scrollLandscape(depth: number, speed = 1) {
  paintDepth?.(depth, speed)
}

// Each cloud bank is painted once, including any lobes crossing the tile seam.
function paintBank(ctx: CanvasRenderingContext2D, w: number, h: number, level: number, near: boolean) {
  const theme = skyTheme(level)
  const random = randomStream(level * 17 + (near ? 5 : 2))
  const unit = Math.min(w, h)
  const count = near ? 3 : 5
  for (const side of [-1, 1]) {
    for (let i = 0; i < count; i++) {
      const inset = near ? -0.05 + 0.09 * random() : 0.04 + 0.2 * random()
      const x = w * (side < 0 ? inset : 1 - inset)
      const y = h * ((i + 0.13 + 0.7 * random()) / count)
      const width = (near ? 0.4 + 0.23 * random() : 0.16 + 0.25 * random()) * Math.min(w, h * 1.7)
      const height = Math.min(
        width * 0.37,
        unit * (near ? 0.12 + 0.12 * random() : 0.045 + 0.09 * random()),
      )
      // Keep the floating city visible through low wisps at the start of the dive.
      const veil = side < 0 && y > h * 0.19 && y < h * 0.54
      const alpha = near ? (veil ? 0.32 : 0.92) : 0.38 + 0.29 * random()
      const seed = Math.floor(random() * 1e5)
      cloud(ctx, theme, randomStream(seed), x, y, width, height, alpha)
      if (y < height * 1.1) cloud(ctx, theme, randomStream(seed), x, y + h, width, height, alpha)
      if (y + height > h) cloud(ctx, theme, randomStream(seed), x, y - h, width, height, alpha)
    }
  }
  if (!near) drawSkyIslands(ctx, w, h, level)
}

function paintSky(ctx: CanvasRenderingContext2D, w: number, h: number, level: number) {
  const theme = skyTheme(level)
  atmosphere(ctx, w, h, level, theme)
  drawHorizon(ctx, w, h, level, theme.haze, theme.night)
}

/** Use the same drawing passes as the level without modifying the game's cached bitmaps. */
export function paintPreview(canvas: HTMLCanvasElement, level: number) {
  const ctx = canvas.getContext('2d', { alpha: false })!
  const w = 864,
    h = 576
  ctx.save()
  ctx.scale(canvas.width / w, canvas.height / h)
  paintSky(ctx, w, h * (1 + skyOverscan), level)
  paintBank(ctx, w, h, level, false)
  paintBank(ctx, w, h, level, true)
  ctx.restore()
}

// Precompute the streaks so the fall only changes their vertical offsets.
function makeWind(w: number, h: number, level: number) {
  const random = randomStream(level * 33)
  const streaks = Array.from({ length: 24 }, (_, i) => {
    const side = i % 2 ? -1 : 1
    const edge = (0.015 + random() ** 2 * 0.24) * w
    return {
      side,
      x: side < 0 ? edge : w - edge,
      top: h * random(),
      length: h * (0.035 + 0.12 * random()),
      width: 1 + random() * Math.min(w, h) * 0.003,
      opacity: 0.16 + random() * 0.34,
    }
  })
  return (ctx: CanvasRenderingContext2D, distance: number, speed: number) => {
    ctx.fillStyle = '#ffffff'
    for (const { x, top, length, width, side, opacity } of streaks) {
      const y = (top + h - (distance % h)) % h
      ctx.globalAlpha = opacity * speed
      ctx.beginPath()
      for (let offset = y; offset < h + length; offset += h) {
        ctx.moveTo(x, offset)
        ctx.lineTo(x + width, offset - length * 0.14)
        ctx.lineTo(x + side * width * 2, offset - length)
        ctx.lineTo(x - width * 0.35, offset - length * 0.2)
      }
      ctx.fill()
    }
    ctx.globalAlpha = 1
  }
}

/** Cache scenery on level / size changes. Scrolling needs only cropped bitmap draws. */
export function drawLandscape(canvas: HTMLCanvasElement, level = 1, low = false) {
  const w = Math.max(1, innerWidth)
  const h = Math.max(1, innerHeight)
  const ratio = Math.min(devicePixelRatio, low ? 1 : 1.5, Math.sqrt(2_100_000 / (w * h)))
  const width = Math.round(w * ratio)
  const height = Math.round(h * ratio)
  if (canvas.width !== width) canvas.width = width
  if (canvas.height !== height) canvas.height = height
  const screen = canvas.getContext('2d', { alpha: false })!
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const distancePerRow = height * 0.38
  const totalDistance = distancePerRow * (worlds[level - 1].boxes + swingTravel)
  const wind = low ? undefined : makeWind(width, height, level)
  const extra = Math.round(height * skyOverscan)
  layers ??= Array.from({ length: 3 }, () => document.createElement('canvas'))
  const [sky, far, near] = layers
  for (const tile of layers) {
    const tileHeight = tile === sky ? height + extra : height
    if (tile.width !== width) tile.width = width
    if (tile.height !== tileHeight) tile.height = tileHeight
    const ctx = tile.getContext('2d', { alpha: tile !== sky })!
    ctx.resetTransform()
    ctx.clearRect(0, 0, width, tileHeight)
    ctx.scale(width / w, height / h)
    if (tile === sky) {
      const skyHeight = (h * tileHeight) / height
      paintSky(ctx, w, skyHeight, level)
    } else {
      paintBank(ctx, w, h, level, tile === near)
    }
  }
  // The nearest layer has the fastest apparent travel. Hide streaks at rest.
  function tileAt(tile: HTMLCanvasElement, distance: number) {
    const shift = Math.round(distance) % height
    screen.drawImage(tile, 0, -shift)
    if (shift) screen.drawImage(tile, 0, height - shift)
  }
  let previous = -1
  let moving = false
  paintDepth = (depth, speed) => {
    const distance = reduced.matches ? 0 : Math.round(depth * distancePerRow)
    if (previous === distance && !moving) return
    moving = previous >= 0 && distance > previous
    previous = distance
    const shift = Math.round(extra * Math.min(1, distance / totalDistance))
    screen.drawImage(sky, 0, -shift)
    const progress = Math.min(1, distance / totalDistance)
    // Indigo mid-flight haze gives way to a warm lower cloud deck.
    screen.fillStyle = '#5546bc'
    screen.globalAlpha = 0.35 * Math.sin(progress * Math.PI) ** 2
    screen.fillRect(0, 0, width, height)
    screen.globalAlpha = 1 - 0.45 * Math.sin(progress * Math.PI) ** 2
    tileAt(far, distance * 0.31)
    screen.fillStyle = '#ffb851'
    screen.globalAlpha = Math.max(0, progress - 0.66)
    screen.fillRect(0, 0, width, height)
    screen.globalAlpha = 1
    tileAt(near, distance)
    if (moving) wind?.(screen, distance * 1.6, speed)
  }
  paintDepth(0, 0)
}
