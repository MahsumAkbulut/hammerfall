import { randomStream } from './SkyArt.ts'

type Point = [number, number]

/** Paint the coastline once into the sky layer. The land stays distant during a fall. */
export function drawHorizon(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  level: number,
  haze: string,
  night: boolean,
) {
  const random = randomStream(level)
  const horizon = h * (0.71 + random() * 0.016)
  const unit = Math.min(w, h * 1.3)
  const blue = night ? '#142953' : '#317eb2'
  const shallows = night ? '#416091' : '#6cd4d2'
  const rock = night ? '#172341' : ['#416992', '#3d7c89', '#636a9a'][level % 3]
  const light = night ? '#a8d2f9' : '#fffadf'

  ctx.save()
  const opacity = ctx.globalAlpha
  function polygon(color: string, alpha: number, ...points: Point[]) {
    ctx.globalAlpha = opacity * alpha
    ctx.beginPath()
    for (const [x, y] of points) ctx.lineTo(x, y)
    ctx.closePath()
    ctx.fillStyle = color
    ctx.fill()
  }

  const water = ctx.createLinearGradient(0, horizon, 0, h)
  water.addColorStop(0, haze)
  water.addColorStop(0.22, shallows)
  water.addColorStop(1, blue)
  ctx.fillStyle = haze
  ctx.fillRect(0, horizon, w, h - horizon)
  ctx.globalAlpha = opacity * 0.72
  ctx.fillStyle = water
  ctx.fillRect(0, horizon, w, h - horizon)
  // Perspective compresses the ripples almost to a line at the horizon.
  for (let i = 0; i < 95; i++) {
    const distance = random() ** 2
    const y = horizon + distance * (h - horizon)
    const x = random() * w
    const span = unit * (0.006 + 0.07 * random()) * (0.28 + distance)
    const thickness = 0.35 + distance * unit * 0.003
    polygon(
      i % 4 ? light : blue,
      0.06 + random() * 0.19,
      [x - span, y],
      [x, y - thickness],
      [x + span, y],
      [x - span * 0.4, y + thickness * 0.3],
    )
  }

  function ridge(x: number, y: number, radius: number, height: number, strength: number) {
    const left: Point = [x - radius, y]
    const peak: Point = [x, y - height]
    const right: Point = [x + radius, y]
    const shoulder: Point = [x + radius * 0.34, y - height * (0.45 + random() * 0.25)]
    const spur: Point = [x - radius * 0.44, y - height * (0.32 + random() * 0.39)]
    const edge: Point = [x + radius * 0.06, y - height * 0.53]
    const base: Point = [x - radius * 0.18, y]
    polygon(rock, strength, left, spur, peak, shoulder, right)
    polygon(rock, strength * 0.55, peak, edge, base, right, shoulder)
    polygon(light, strength * 0.34, spur, peak, edge, [x - radius * 0.33, y - height * 0.31])
    polygon(blue, strength * 0.44, spur, base, left)
    if (level % 3 === 1 && height > h * 0.028) {
      polygon(
        light,
        strength * 0.78,
        peak,
        [x + radius * 0.11, y - height * 0.86],
        [x + radius * 0.013, y - height * 0.91],
        [x - radius * 0.12, y - height * 0.81],
      )
    }
  }

  // Two broken ranges leave a channel of open water between the headlands.
  for (let row = 0; row < 2; row++) {
    const y = horizon + h * row * 0.008
    for (let x = 0; x < w + unit * 0.2;) {
      const radius = unit * (0.08 + random() * 0.14)
      const height = Math.min(h * (row ? 0.071 : 0.119), radius * 0.81) * (0.48 + random() * 0.52)
      if (row === 0 || Math.abs(x / w - 0.5) > 0.23) {
        ridge(x, y, radius, height, row === 0 ? 0.21 : 0.34)
      }
      x += radius * (0.74 + random() * 0.7)
    }
  }

  function island(x: number, y: number, radius: number, depth: number) {
    const coast: Point[] = []
    const foam: Point[] = []
    const relief = Math.min(radius * 0.25, h * 0.041)
    for (let i = 0; i < 12; i++) {
      const angle = (i * Math.PI) / 6
      const irregularity = 0.72 + random() * 0.28
      const dx = radius * Math.cos(angle) * irregularity
      const dy = relief * Math.sin(angle) * irregularity
      coast.push([x + dx, y + dy])
      foam.push([x + dx * 1.07, y + dy * 1.13])
    }
    polygon(light, 0.34, ...foam)
    polygon(rock, 0.36 + depth * 0.41, ...coast)
    ridge(x - radius * 0.08, y, radius * 0.72, relief * 1.78, 0.27 + depth * 0.4)
    polygon(shallows, 0.22, coast[4], coast[5], coast[6], [x + radius * 0.48, y])
  }

  for (let i = 0; i < 7; i++) {
    const depth = (i + random() * 0.5) / 7
    const x = w * (0.02 + random() * 0.31)
    const y = horizon + (h - horizon) * (0.095 + depth * 0.93)
    const radius = unit * (0.035 + depth * (0.12 + random() * 0.13))
    island((i + level) % 2 ? x : w - x, y, radius, depth)
  }
  ctx.restore()
}
