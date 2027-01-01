import { randomStream, skyTheme } from './SkyArt.ts'

type Paint = string | CanvasGradient

/** Build two silhouettes on the distant cloud tile, leaving the centre of the course clear. */
export function drawSkyIslands(ctx: CanvasRenderingContext2D, w: number, h: number, level: number) {
  const theme = skyTheme(level)
  const random = randomStream(level * 47)
  const { night, top, shade, light, sun } = theme
  const stone = night ? '#24245a' : '#555592'
  const moss = night ? '#359ca7' : '#5bbda1'
  const gem = ['#88ffff', '#f9a9ff', '#88ffeb', '#fdc5ff'][level % 4]
  const style = level % 3

  function shape(color: Paint, ...points: number[]) {
    ctx.fillStyle = color
    ctx.beginPath()
    for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1])
    ctx.closePath()
    ctx.fill()
  }

  function crystal(x: number, y: number, size: number, lean: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(size, size)
    const halo = ctx.createRadialGradient(lean, -46, 0, lean, -46, 38)
    halo.addColorStop(0, gem + (night ? 'a9' : '62'))
    halo.addColorStop(1, gem + '00')
    ctx.fillStyle = halo
    ctx.fillRect(lean - 38, -84, 76, 76)
    shape(gem, -12, 0, -14 + lean, -43, lean, -65, lean + 14, -38, 13, 0)
    shape(light, -12, 0, -14 + lean, -43, lean, -65, lean - 4, -36)
    shape('#655ccc99', lean - 4, -36, lean + 14, -38, 13, 0, 0, 0)
    ctx.restore()
  }

  function turret(x: number, size: number) {
    ctx.save()
    ctx.translate(x, -10)
    ctx.scale(size, size)
    const roof = style ? '#8858bc' : '#388cd3'
    ctx.fillStyle = light
    ctx.fillRect(-14, -51, 28, 52)
    ctx.fillStyle = shade
    ctx.fillRect(2, -51, 12, 52)
    ctx.fillStyle = night ? '#ffe998' : stone
    ctx.fillRect(-8, -34, 5, 14)
    ctx.fillRect(5, -34, 4, 14)
    ctx.fillStyle = sun
    ctx.fillRect(-1, -105, 2, 34)
    shape(sun, 0, -106, 26, -100, 0, -94)
    shape(roof, -22, -46, 0, -90, 22, -46)
    shape(top + '77', 0, -90, 22, -46, 4, -46)
    shape(sun, -24, -46, 24, -46, 15, -41, -15, -41)
    shape(shade, -15, -12, 15, -12, 19, 0, -19, 0)
    shape(light, -16, -11, 1, -11, -3, 0, -19, 0)
    ctx.restore()
  }

  function tree(x: number, y: number, size: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(size, size)
    ctx.fillStyle = stone
    ctx.fillRect(-2, -18, 4, 19)
    for (let i = 0; i < 3; i++) {
      const width = 14 - i * 2
      const base = -6 - i * 10
      shape(moss, -width, base, 0, base - 22, width, base)
      shape(top + '99', 0, base, 0, base - 22, width, base)
    }
    ctx.restore()
  }

  function stream(x: number, y: number, width: number, length: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(width, length)
    const water = ctx.createLinearGradient(0, 0, 0, 1)
    water.addColorStop(0, '#9bffff')
    water.addColorStop(0.35, '#68d3f9db')
    water.addColorStop(0.74, light + '88')
    water.addColorStop(1, light + '00')
    shape(water, -0.56, 0, 0.56, 0, 0.43, 0.32, 0.67, 1, -0.72, 1, -0.43, 0.28)
    shape('#fbffffc9', -0.58, 0, 0.55, 0, 0.5, 0.035, -0.34, 0.028, -0.47, 0.62)
    for (let i = 0; i < 8; i++) {
      const px = random() - 0.5
      const py = random() * 0.62
      shape('#ffffff85', px, py, px + 0.065, py, px, py + 0.06 + random() * 0.22)
    }
    ctx.restore()
  }

  for (const side of [1, -1]) {
    const large = side > 0
    const radius = Math.min(w * 0.136, h * 0.135) * (large ? 1 : 0.65 + 0.18 * random())
    const inset = w * (0.095 + 0.028 * random())
    const portrait = w < h
    const altitude = large ? (portrait && level % 2 ? 0.29 : 0.34) : portrait ? 0.64 : 0.55
    ctx.save()
    ctx.translate(large ? inset : w - inset, h * (altitude + 0.05 * random()))
    ctx.scale((side * radius) / 100, radius / 100)
    ctx.globalAlpha = large ? 0.79 : 0.63
    // Basalt spires below the island's grass shelf.
    shape(stone, -99, 0, -50, -18, 80, -10, 99, 1, 58, 45, 36, 42, 8, 99, -26, 49, -55, 53)
    shape(top, -99, 0, -48, 2, -55, 53)
    shape(shade, -48, 2, -8, 12, 8, 99, -26, 49)
    shape(top, 8, 99, 7, 43, 30, 21, 36, 42)
    shape(shade, 58, 45, 55, 9, 99, 1)
    shape(stone, 32, 75, 46, 72, 36, 96)
    shape(shade, -65, 72, -50, 69, -59, 83)
    shape(stone, -89, 40, -76, 44, -83, 57)
    shape(moss, -100, 0, -53, -26, 20, -20, 81, -14, 100, 1, 51, 18, -51, 10)
    shape(night ? '#9ff7d6' : '#caf39c', -100, 0, -53, -26, 20, -20, 81, -14, 100, 1, 16, -4)
    shape('#94ffef', -19, -17, 0, -15, 28, -3, 41, 14, 6, 13, 3, -2)
    tree(-65, -7, 0.91)
    tree(-76, -3, 0.64)
    tree(68, -9, 0.87)
    tree(77, -4, 0.61)
    if (large) {
      if (style !== 2) turret(-27, 0.62)
      turret(0, 0.86 + 0.34 * random())
      if (style === 1) turret(27, 0.72)
      else crystal(26, -6, 0.7, 17)
    }
    crystal(-54, -4, 0.43, -20)
    crystal(-39, -3, 0.66, -7)
    crystal(55, -4, 0.5, 18)
    if (!large) {
      crystal(-6, -4, 1.35, -11)
      crystal(17, -4, 0.9, 24)
    }
    stream(-45, 8, 11, 112)
    stream(24, 11, 33, 170 + random() * 55)
    stream(47, 9, 6, 131)
    ctx.restore()
  }
}
