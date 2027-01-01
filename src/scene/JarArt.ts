import { BufferGeometry, Color, Float32BufferAttribute, Shape, ShapeGeometry, Vector2 } from 'three'

type SymbolKind = 'trap' | 'charge' | 'shield'
export type Breakability = 'safe' | 'costly' | 'danger'

function polygon(points: number[][]) {
  return new Shape(points.map(([x, y]) => new Vector2(x, y)))
}

function layeredIcon() {
  const positions: number[] = []
  const colors: number[] = []
  let depth = 0
  // Bake all the layers of the emblem into a single mesh.
  function layer(shape: Shape, color: number, scale = 1, yOffset = 0) {
    const geometry = new ShapeGeometry(shape, 8)
    const vertices = geometry.getAttribute('position')
    const tint = new Color(color)
    depth += 0.012
    for (const index of geometry.index!.array) {
      const y = vertices.getY(index) * scale + yOffset
      positions.push(vertices.getX(index) * scale, y, depth)
      const light = 0.97 + y * 0.52 - vertices.getX(index) * 0.1
      colors.push(tint.r * light, tint.g * light, tint.b * light)
    }
  }

  function finish() {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
    geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
    return geometry
  }
  return { layer, finish }
}

// The symbol remains legible when the lane colour cannot be distinguished.
// Bake the outline, fill and symbol into one shared draw per visible marker.
export function makeIndicator(state: Breakability) {
  const { layer, finish } = layeredIcon()
  const ink = 0x111a36
  const fill = { safe: 0x54f69e, costly: 0xffd644, danger: 0xff4e60 }[state]
  function pill(radius: number) {
    const shape = new Shape()
    shape.absarc(0.32, 0, radius, -Math.PI / 2, Math.PI / 2, false)
    shape.absarc(-0.32, 0, radius, Math.PI / 2, Math.PI * 1.5, false)
    return shape
  }
  layer(pill(0.265), ink)
  layer(pill(0.212), fill)
  if (state === 'safe') {
    layer(
      polygon([
        [-0.19, 0.01],
        [-0.12, 0.079],
        [-0.04, 0.003],
        [0.12, 0.148],
        [0.19, 0.08],
        [-0.04, -0.14],
      ]),
      ink,
    )
  } else if (state === 'costly') {
    layer(
      polygon([
        [-0.061, 0.16],
        [0.061, 0.16],
        [0.04, -0.04],
        [-0.04, -0.04],
      ]),
      ink,
    )
    layer(
      polygon([
        [-0.046, -0.074],
        [0.046, -0.074],
        [0.046, -0.155],
        [-0.046, -0.155],
      ]),
      ink,
    )
  } else {
    layer(
      polygon([
        [-0.149, 0.084],
        [-0.081, 0.15],
        [0, 0.066],
        [0.081, 0.15],
        [0.149, 0.084],
        [0.067, 0],
        [0.149, -0.084],
        [0.081, -0.15],
        [0, -0.066],
        [-0.081, -0.15],
        [-0.149, -0.084],
        [-0.067, 0],
      ]),
      ink,
    )
  }
  return finish()
}

export function makeSymbol(kind: SymbolKind) {
  const { layer, finish } = layeredIcon()
  if (kind === 'trap') {
    const skull = new Shape()
    skull.moveTo(-0.4, -0.23)
    skull.bezierCurveTo(-0.93, -0.12, -0.78, 0.68, 0, 0.68)
    skull.bezierCurveTo(0.78, 0.68, 0.93, -0.12, 0.4, -0.23)
    skull.lineTo(0.4, -0.55)
    skull.lineTo(-0.4, -0.55)
    skull.closePath()
    layer(skull, 0x4a0325, 1.18, -0.035)
    layer(skull, 0xffae9c, 1.03, -0.018)
    layer(skull, 0xfff9e4)
    for (const side of [-1, 1]) {
      const eye = new Shape()
      eye.absellipse(side * 0.32, 0.13, 0.205, 0.155, 0, Math.PI * 2, false, side * 0.41)
      layer(eye, 0x4e001b)
      const x = side * 0.125
      layer(
        polygon([
          [x - 0.04, -0.59],
          [x, -0.31],
          [x + 0.04, -0.59],
        ]),
        0x600022,
      )
    }
    layer(
      polygon([
        [-0.11, -0.21],
        [0, 0.005],
        [0.11, -0.21],
      ]),
      0x600022,
    )
  } else if (kind === 'charge') {
    const bolt = polygon([
      [0.04, 0.73],
      [0.59, 0.73],
      [0.19, 0.16],
      [0.63, 0.16],
      [-0.43, -0.78],
      [-0.16, -0.1],
      [-0.6, -0.1],
    ])
    layer(bolt, 0x003f36, 1.17, -0.025)
    layer(bolt, 0xfffecc)
    layer(bolt, 0xffc51d, 0.76)
  } else {
    const shield = new Shape()
    shield.moveTo(0, 0.76)
    shield.lineTo(0.71, 0.51)
    shield.bezierCurveTo(0.71, -0.16, 0.61, -0.46, 0, -0.76)
    shield.bezierCurveTo(-0.61, -0.46, -0.71, -0.16, -0.71, 0.51)
    shield.closePath()
    layer(shield, 0x310757, 1.13, -0.025)
    layer(shield, 0xc1a1ff, 1.02, -0.022)
    layer(shield, 0xfff8f0)
    layer(shield, 0x8639fa, 0.76)
    layer(
      polygon([
        [0, 0.56],
        [0.52, 0.37],
        [0.44, -0.19],
        [0, -0.55],
      ]),
      0x5312cf,
    )
    layer(
      polygon([
        [0, 0.36],
        [0.11, 0.1],
        [0.31, 0],
        [0.11, -0.08],
        [0, -0.35],
        [-0.1, -0.08],
        [-0.31, 0],
        [-0.1, 0.1],
      ]),
      0xffffff,
    )
  }
  return finish()
}
