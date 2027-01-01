import { BufferGeometry, Color, Float32BufferAttribute, Shape, ShapeGeometry, Vector2 } from 'three'

const shapes = {
  gem: [[-7,2],[-4,6],[4,6],[7,2],[0,-6]],
  magnet: [[-6,6],[-2,6],[-2,-2],[2,-2],[2,6],[6,6],[6,-3],[3,-6],[-3,-6],[-6,-3]],
  heart: [[0,3],[3,6],[7,4],[7,0],[0,-6],[-7,0],[-7,4],[-3,6]],
  vault: [[-6,-6],[-6,2],[-4,2],[-4,6],[4,6],[4,2],[6,2],[6,-6]],
  ice: [[-6,1],[-2,2],[0,7],[2,2],[6,1],[2,-1],[0,-6],[-2,-1]],
  rainbow: [[-7,-3],[-6,2],[-3,5],[3,5],[6,2],[7,-3],[3,-3],[2,1],[-2,1],[-3,-3]],
  bomb: [[-5,-3],[-5,2],[-2,4],[1,4],[4,7],[6,5],[3,3],[5,0],[4,-4],[0,-6]],
}
type SymbolKind = keyof typeof shapes | 'trap' | 'charge' | 'shield'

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

export function makeSymbol(kind: SymbolKind) {
  const { layer, finish } = layeredIcon()
  if (kind in shapes) {
    const shape = polygon(shapes[kind as keyof typeof shapes].map(([x,y]) => [x/10,y/10]))
    layer(shape, 0x161739, 1.2)
    layer(shape, 0xffffff)
    layer(shape, kind === 'heart' ? 0xff2671 : 0x2f2479, 0.72)
    return finish()
  }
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
