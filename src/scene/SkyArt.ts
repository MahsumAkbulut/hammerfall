// The sky cycles through times of day. Each new pass has a different tint and layout.
const skies = [
  // upper sky, lower sky, horizon, cloud light, cloud shadow, sun
  ['#1854bf', '#359df1', '#baf5ff', '#fffdf3', '#6eacec', '#ffef9e'],
  ['#323ea6', '#eb7495', '#ffdc91', '#ffecba', '#af537c', '#fff4b4'],
  ['#06488a', '#09b4cb', '#fff2b7', '#fcfff6', '#59a9c2', '#ffffd7'],
  ['#111442', '#384dad', '#b58ae2', '#abaef7', '#363283', '#fffceb'],
  ['#4034ae', '#a37aea', '#ffd7ac', '#ffe9fd', '#7767c8', '#fff190'],
  ['#074d88', '#3687c1', '#c2ede4', '#e7fbff', '#517cae', '#fff9bc'],
  ['#7e2f85', '#fe8447', '#ffe089', '#ffdeb0', '#b64c70', '#fffbaf'],
  ['#091637', '#125881', '#32cbb1', '#91e2e4', '#1e517e', '#d3fff9'],
  ['#2057b3', '#739deb', '#fad5ec', '#fff9fc', '#8f97e5', '#fffbe1'],
  ['#1a1043', '#612799', '#ec80b5', '#dfa7fe', '#602e94', '#ffd2ed'],
]

export function randomStream(seed: number) {
  let state = Math.imul(seed, 2654435761)
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
}

export function skyTheme(level: number) {
  const index = level - 1
  const variant = Math.floor(index / skies.length)
  const phase = (index + variant * 3) % skies.length
  // Preserve the first ten skies, then blend each recurring sky with a different
  // season. Hex colours let the drawing routines append their own opacity.
  const accent = skies[(phase + variant) % skies.length]
  const blend = 0.24 + (variant % 4) * 0.05
  const [top, middle, haze, light, shade, sun] = skies[phase].map((color, i) => {
    if (!variant) return color
    return color.replace(/[a-f0-9]{2}/g, (channel, offset) => {
      const tint = parseInt(accent[i].slice(offset, offset + 2), 16)
      return Math.round(parseInt(channel, 16) * (1 - blend) + tint * blend)
        .toString(16)
        .padStart(2, '0')
    })
  })
  return { top, middle, haze, light, shade, sun, phase, variant, night: [3, 7, 9].includes(phase) }
}
type Theme = ReturnType<typeof skyTheme>
type Context = CanvasRenderingContext2D

// A cloud is a single connected mass. Paint its lit rim, a cool lower face and wisps.
export function cloud(
  ctx: Context,
  theme: Theme,
  random: () => number,
  x: number,
  y: number,
  width: number,
  height: number,
  alpha: number,
) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(width, height)
  ctx.globalAlpha = alpha
  const crown = random() * 0.26 - 0.13
  const puffs: number[][] = []
  for (let i = 0; i < 13; i++) {
    const dx = (i - 6) * 0.076
    const scale = 1 - Math.abs(dx) * 1.7
    const size = (0.13 + random() * 0.21 + 0.42 * Math.exp(-30 * (dx - crown) ** 2)) * scale
    puffs.push([dx, -0.34 * size, (0.1 + random() * 0.08) * scale, size])
  }
  function mass(offset: number, scale: number, paint: CanvasGradient | string) {
    ctx.beginPath()
    function lobe(x: number, y: number, rx: number, ry: number) {
      ctx.moveTo(x + rx, y)
      ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
    }
    lobe(0, 0.035, 0.5, 0.155)
    for (const [left, top, rx, ry] of puffs) lobe(left + offset * 0.12, top + offset, rx, ry * scale)
    ctx.fillStyle = paint
    ctx.fill()
  }
  const body = ctx.createLinearGradient(0, -0.7, 0, 0.26)
  body.addColorStop(0, theme.light)
  body.addColorStop(0.48, theme.light)
  body.addColorStop(1, theme.shade)
  mass(0, 1, body)
  ctx.clip()
  ctx.globalAlpha = alpha * 0.31
  mass(0.2, 0.88, theme.shade)
  ctx.globalAlpha = alpha * 0.52
  mass(0.32, 0.74, theme.shade)
  ctx.restore()
}

export function atmosphere(ctx: Context, w: number, h: number, level: number, theme: Theme) {
  const random = randomStream(level)
  const { top, middle, haze, night, sun, variant } = theme
  const unit = Math.min(w, h)
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.8)
  sky.addColorStop(0, top)
  sky.addColorStop(0.42 + variant * 0.017, middle)
  sky.addColorStop(1, haze)
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, w, h)
  const side = level % 2 ? 1 : -1
  if (theme.phase === 7 || (night && variant % 3 === 1)) {
    // Bands of polar light are baked behind the stars.
    for (let band = 0; band < 2; band++) {
      const curtain = ctx.createLinearGradient(0, 0, 0, h * 0.37)
      curtain.addColorStop(0, '#6afff600')
      curtain.addColorStop(0.73, band ? '#93ffcf55' : '#ac84ff66')
      curtain.addColorStop(1, '#62fff900')
      ctx.fillStyle = curtain
      ctx.beginPath()
      ctx.moveTo(0, 0)
      for (let i = 0; i <= 160; i++) {
        const t = i / 160
        const wave = Math.sin(8 * t + variant + band) * 0.07 + Math.sin(17 * t + band) * 0.04
        ctx.lineTo(w * t, h * (0.22 + band * 0.06 + wave))
      }
      ctx.lineTo(w, 0)
      ctx.fill()
    }
  } else if (theme.phase === 2 || (theme.phase === 8 && variant % 2)) {
    const radius = Math.min(w * 0.86, h * 0.52)
    const x = w * (side < 0 ? 0.82 : 0.18)
    const colors = ['#9074ff', '#5ec5ff', '#8cffa4', '#ffe36a', '#ff9364', '#ff7392']
    const bow = ctx.createRadialGradient(x, h * 0.72, 0, x, h * 0.72, radius)
    bow.addColorStop(0.88, '#9074ff00')
    colors.forEach((color, i) => bow.addColorStop(0.9 + i * 0.016, color + '52'))
    bow.addColorStop(1, '#ff739200')
    ctx.fillStyle = bow
    ctx.fillRect(0, 0, w, h * 0.72)
  }
  const offset = random()
  const x =
    w *
    (w > h
      ? 0.5 + side * (0.215 + offset * 0.055)
      : side < 0
        ? 0.095 + offset * 0.042
        : 0.672 + offset * 0.067)
  const y = h * (w <= h && side < 0 ? 0.24 + random() * 0.055 : 0.166 + random() * 0.075)
  const radius = unit * (0.045 + random() * 0.032)
  if (night) {
    for (let i = 0; i < 115; i++) {
      ctx.fillStyle = i % 5 ? '#ffffff99' : '#fffceb'
      const r = random() * 1.55 + 0.48
      ctx.fillRect(random() * w, random() * h * 0.57, r, r)
    }
  }
  const glow = ctx.createRadialGradient(x, y, 0, x, y, radius * 6.5)
  glow.addColorStop(0, sun)
  glow.addColorStop(0.21, sun + (night ? '44' : '83'))
  glow.addColorStop(1, sun + '00')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, w, h)
  ctx.save()
  ctx.translate(x, y)
  if (!night) {
    const shafts = ctx.createLinearGradient(0, 0, 0, h * 0.53)
    shafts.addColorStop(0, '#fffed52d')
    shafts.addColorStop(1, '#fffed500')
    ctx.fillStyle = shafts
    for (let i = 0; i < 8; i++) {
      const px = h * (i * 0.17 - 0.85) * side
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(px, h * 0.55)
      ctx.lineTo(px + h * (0.01 + random() * 0.09), h * 0.55)
      ctx.fill()
    }
  }
  ctx.beginPath()
  ctx.arc(0, 0, radius, 0, Math.PI * 2)
  ctx.fillStyle = night ? sun : '#ffffe9'
  ctx.fill()
  if (night) {
    ctx.fillStyle = '#7369aa32'
    for (const [cx, cy, r] of [
      [-0.29, 0.21, 0.31],
      [0.4, -0.32, 0.2],
      [-0.3, -0.56, 0.12],
      [0.34, 0.4, 0.12],
    ]) {
      ctx.beginPath()
      ctx.arc(cx * radius, cy * radius, r * radius, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  ctx.restore()
  // Thin, high cirrus and distant low banks define the scale of the sky.
  for (let i = 0; i < 12; i++) {
    const width = w * (0.06 + 0.25 * random())
    cloud(
      ctx,
      theme,
      random,
      w * random(),
      h * (0.08 + random() * 0.56),
      width,
      unit * (0.007 + random() * 0.017),
      0.12 + random() * 0.18,
    )
  }
  for (let i = 0; i < 8; i++) {
    const width = w * (0.19 + 0.27 * random())
    cloud(
      ctx,
      theme,
      random,
      w * (i / 7),
      h * (0.66 + 0.055 * random()),
      width,
      unit * (0.034 + random() * 0.077),
      0.53,
    )
  }
  if (!night) {
    const bx = w * (0.5 - side * (w > h ? 0.295 : 0.31))
    const by = h * (0.23 + random() * 0.115)
    ctx.save()
    ctx.lineCap = 'round'
    ctx.strokeStyle = top + 'b8'
    for (let i = 0; i < 3 + (level % 4); i++) {
      const size = unit * (0.007 + random() * 0.009)
      const px = bx + side * unit * (i - 2) * 0.032
      const py = by + unit * (random() - 0.5) * 0.07
      ctx.lineWidth = Math.max(1, size * 0.16)
      ctx.beginPath()
      ctx.moveTo(px - size, py - size * 0.4)
      ctx.quadraticCurveTo(px - size * 0.42, py - size * 0.52, px, py)
      ctx.quadraticCurveTo(px + size * 0.4, py - size * 0.53, px + size, py - size * 0.44)
      ctx.stroke()
    }
    ctx.restore()
  }
}
