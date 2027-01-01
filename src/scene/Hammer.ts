import {
  BufferGeometry,
  CircleGeometry,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshPhongMaterial,
  RingGeometry,
  Shape,
  ShapeGeometry,
} from 'three'
import { tiers } from '../config/hammerTiers.ts'

const oak = {
  timber: 0xe58936,
  grain: 0x9e451f,
  light: 0xffbb5c,
  end: 0xfda848,
  steel: 0x384666,
  edge: 0x8395af,
  brass: 0xffb223,
  shine: 0xffe379,
  shadow: 0x231c36,
  grip: 0x903c29,
  gem: 0x17688a,
}

function forged(
  surface: 'cracks' | 'stars' | 'facet' | 'plate',
  body: number,
  metal: number,
  trim: number,
  core: number,
) {
  return {
    ...oak,
    surface,
    timber: body,
    steel: metal,
    grip: metal,
    shadow: 0x15142e,
    grain: trim,
    edge: trim,
    brass: trim,
    light: core,
    gem: body,
    shine: 0xfff9d8,
    end: trim,
  }
}

const finishes = {
  Wood: { ...oak, surface: 'grain' },
  Stone: {
    ...oak,
    surface: 'cracks',
    timber: 0x8794a6,
    grain: 0x39415a,
    light: 0xd7e3eb,
    end: 0xadb6bd,
    steel: 0x293753,
    brass: 0xe2853b,
    shine: 0xffc66c,
    gem: 0x35435c,
  },
  Iron: {
    ...oak,
    surface: 'plate',
    timber: 0x566f90,
    light: 0xc8e7fc,
    end: 0xabcce7,
    steel: 0x233854,
    edge: 0x95c6d9,
    brass: 0x94c0d8,
    shine: 0xffffff,
    grip: 0x405984,
  },
  Gold: {
    ...oak,
    surface: 'plate',
    timber: 0xffac17,
    light: 0xffed90,
    end: 0xffd859,
    steel: 0x974117,
    edge: 0xffb927,
    brass: 0xffda48,
    shine: 0xfff9c5,
    gem: 0x981638,
  },
  Crystal: {
    ...oak,
    surface: 'facet',
    timber: 0x32cee9,
    light: 0xe5ffff,
    end: 0xbaf5ff,
    steel: 0x4b46a7,
    edge: 0xa58ffd,
    brass: 0x87f8ff,
    shine: 0xffffff,
    gem: 0x3d40ce,
    grip: 0x5e4c9d,
  },
  Lava: {
    ...oak,
    surface: 'cracks',
    timber: 0x46233b,
    grain: 0xff4b0c,
    light: 0xffda30,
    end: 0xfb4621,
    steel: 0x1a1930,
    edge: 0xd3381b,
    brass: 0xff7504,
    shine: 0xffeb49,
    gem: 0xb7290c,
    grip: 0x502035,
  },
  Galaxy: {
    ...oak,
    surface: 'stars',
    timber: 0x5334a8,
    light: 0x67ffff,
    end: 0xce72ff,
    steel: 0x242553,
    edge: 0xdf65ed,
    brass: 0x51dcff,
    shine: 0xfff8ff,
    gem: 0x9f36c1,
    grip: 0x723da4,
  },
  Jade: forged('facet', 0x057b71, 0x12323e, 0xffc43f, 0x65ffcd),
  Ruby: forged('plate', 0xb5123d, 0x411533, 0xff9b41, 0xffcccc),
  Frost: forged('cracks', 0x2474b8, 0x243d81, 0x81fbff, 0xe0ffff),
  Solar: forged('stars', 0xff7808, 0x772022, 0xffed69, 0xffffe7),
  Onyx: forged('plate', 0x292644, 0x0e0b28, 0xb285fc, 0xe0cdff),
  Coral: forged('facet', 0xe54261, 0x912052, 0xffaf6d, 0xffd7ec),
  Storm: forged('cracks', 0x2c36a0, 0x201658, 0x5df7ff, 0xe3feff),
  Venom: forged('plate', 0x11783c, 0x163526, 0xb9ff23, 0xffffff),
  Pearl: forged('facet', 0x827bca, 0x466da0, 0xffcc78, 0xf2f8ff),
  Nova: forged('stars', 0x8e068a, 0x430851, 0xff63cd, 0x86fcff),
  Phoenix: forged('cracks', 0xaf1821, 0x4b1724, 0xff8120, 0xffec53),
  Aurora: forged('facet', 0x0b847d, 0x42218f, 0x3df6be, 0xbe87ff),
  Eclipse: forged('stars', 0x1b1947, 0x0a0a20, 0xff7d32, 0xffed97),
  Titan: forged('plate', 0x1d4cb1, 0x12193a, 0xffc127, 0xbbfbff),
} as const

export function impactColor(tier: number) {
  return finishes[tiers[tier]].edge
}

/** Origin at the centre of the head. Rotate +90° about Z to strike with the -X face. */
export function createHammer(tier = 0): Group {
  const palette = finishes[tiers[tier]] ?? finishes.Wood
  const forgedHead = tier >= tiers.indexOf('Jade')
  const positions: number[] = []
  const colors: number[] = []

  // Bake the small fittings and bevels into the same draw call as the timber.
  function add(geometry: BufferGeometry, tint: number) {
    const color = new Color(tint)
    const vertices = geometry.getAttribute('position')
    const index = geometry.index
    for (let i = 0; i < (index?.count ?? vertices.count); i++) {
      const v = index ? index.getX(i) : i
      positions.push(vertices.getX(v), vertices.getY(v), vertices.getZ(v))
      colors.push(color.r, color.g, color.b)
    }
  }

  function headSection(x: number, length: number, radius: number, color: number, endRadius = radius) {
    const body = new CylinderGeometry(endRadius, radius, length, 8, 1, false, Math.PI / 8)
    add(body.rotateZ(-Math.PI / 2).translate(x, 0, 0), color)
  }

  function handleSection(y: number, length: number, radius: number, color: number, topRadius = radius) {
    const part = new CylinderGeometry(topRadius, radius, length, 12)
    add(part.translate(0, y, 0), color)
  }

  if (palette.surface === 'facet') {
    headSection(-0.55, 1.1, 0.68, palette.timber, 0.715)
    headSection(0.55, 1.1, 0.715, palette.light, 0.68)
  } else {
    headSection(0, 2.19, 0.68, palette.timber)
  }
  for (let face = 0; face < 8; face++) {
    const angle = (face * Math.PI) / 4
    if (palette.surface === 'plate') {
      for (const side of [-1, 1]) {
        const stud = new CylinderGeometry(0.044, 0.073, 0.05, 6)
        add(
          stud
            .rotateX(Math.PI / 2)
            .translate(0.47 * side, 0, 0.65)
            .rotateX(angle),
          palette.light,
        )
      }
      continue
    }
    if (palette.surface === 'cracks') {
      const crack = new Shape()
      crack.moveTo(-0.56, -0.26)
      crack.lineTo(-0.3, 0.05)
      crack.lineTo(0.14, -0.13)
      crack.lineTo(0.56, 0.26)
      crack.lineTo(0.14, -0.018)
      crack.lineTo(-0.3, 0.116)
      crack.closePath()
      add(
        new ShapeGeometry(crack).translate(0, 0, 0.629).rotateX(angle),
        face % 2 ? palette.light : palette.grain,
      )
      continue
    }
    if (palette.surface === 'stars') {
      for (let star = 0; star < 7; star++) {
        const dot = new CircleGeometry(star % 2 ? 0.018 : 0.042, 4)
        const y = 0.19 * Math.cos(star * 5 + face)
        add(
          dot.translate((star - 3) * 0.17, y, 0.629).rotateX(angle),
          star % 2 ? palette.shine : palette.light,
        )
      }
      continue
    }
    if (palette.surface !== 'grain') continue
    // Taper each streak against the flat of the corresponding octagonal stave.
    for (let row = 0; row < 5; row++) {
      const phase = 11 * face + row * 5
      const y = (row - 2) * 0.1
      const stripe = new Shape()
      stripe.moveTo(-1.09, y)
      stripe.lineTo(-0.25, y + 0.035 * Math.sin(phase))
      stripe.lineTo(0.45, y + 0.025 * Math.cos(phase))
      stripe.lineTo(1.09, y)
      stripe.lineTo(0.4, y + 0.025 * Math.cos(phase) + 0.019)
      stripe.lineTo(-0.25, y + 0.035 * Math.sin(phase) + 0.032)
      stripe.closePath()
      add(
        new ShapeGeometry(stripe).translate(0, 0, 0.629).rotateX(angle),
        row % 2 ? palette.light : palette.grain,
      )
    }
  }

  for (const side of [-1, 1]) {
    const x = side * 0.79
    headSection(x, 0.4, 0.7, palette.shadow)
    headSection(x, 0.34, 0.75, palette.steel)
    for (const edge of [-1, 1]) {
      headSection(x + edge * 0.148, 0.044, 0.76, palette.edge)
      headSection(x + edge * 0.102, 0.024, 0.756, palette.brass)
    }
    for (let i = 0; i < 8; i++) {
      // Later heads alternate between faceted crowns, flared bands and pointed studs.
      const height = forgedHead ? 0.12 + (tier % 4) * 0.063 : 0.05
      const bolt = forgedHead
        ? new CylinderGeometry(tier % 2 ? 0.012 : 0.084, 0.123, height, 4 + (tier % 3))
        : new CylinderGeometry(0.055, 0.082, height, 6)
      add(
        bolt
          .rotateX(Math.PI / 2)
          .translate(x, 0, 0.69 + height / 2)
          .rotateX((i * Math.PI) / 4),
        palette.shine,
      )
    }
    if (forgedHead && tier % 2 === 0) {
      headSection(side * 1.03, 0.115, 0.78, palette.brass)
    }
    const cap = new CylinderGeometry(0.59, 0.68, 0.08, 8, 1, false, Math.PI / 8)
    add(cap.translate(0, 1.135, 0).rotateZ((-side * Math.PI) / 2), palette.end)
    const wood = palette.surface === 'grain'
    for (const r of wood ? [0.16, 0.3, 0.46] : [0.31, 0.47]) {
      const ring = new RingGeometry(r - (wood ? 0.024 : 0.057), r, wood ? 12 : 8)
      add(ring.rotateY((side * Math.PI) / 2).translate(side * 1.176, wood ? 0.03 : 0, 0), palette.timber)
    }
  }

  // A recessed enamel badge with a raised gold lightning bolt.
  function badge(radius: number, z: number, color: number) {
    const seal = new CylinderGeometry(radius - 0.035, radius, 0.05, 8, 1, false, Math.PI / 8)
    add(seal.rotateX(Math.PI / 2).translate(0, 0, z), color)
  }
  badge(0.49, 0.65, palette.shadow)
  badge(0.445, 0.69, palette.brass)
  badge(0.354, 0.725, palette.gem)
  const bolt = new Shape()
  bolt.moveTo(0.02, 0.235)
  bolt.lineTo(-0.164, -0.031)
  bolt.lineTo(-0.03, -0.031)
  bolt.lineTo(-0.09, -0.245)
  bolt.lineTo(0.174, 0.053)
  bolt.lineTo(0.035, 0.053)
  bolt.lineTo(0.13, 0.235)
  bolt.closePath()
  add(new ShapeGeometry(bolt).translate(0, 0, 0.752), palette.shine)

  handleSection(-1.8, 2.65, 0.166, palette.timber, 0.214)
  handleSection(-0.68, 0.21, 0.27, palette.steel, 0.37)
  handleSection(-0.81, 0.08, 0.277, palette.brass)
  handleSection(-0.89, 0.08, 0.226, palette.shadow, 0.26)
  handleSection(-1.58, 0.12, 0.242, palette.brass)
  if (tier >= tiers.indexOf('Venom')) {
    handleSection(-1.18, 0.49, 0.16, palette.steel, 0.27)
    for (let i = 0; i <= tier % 3; i++) {
      handleSection(-1.08 - 0.14 * i, 0.065, 0.27, palette.edge)
    }
  }
  handleSection(-2.35, 1.46, 0.208, palette.shadow)
  for (let i = 0; i < 7; i++) {
    const wrap = new CylinderGeometry(0.221, 0.234, 0.176, 12)
    const vertices = wrap.getAttribute('position')
    for (let v = 0; v < vertices.count; v++) {
      vertices.setY(v, vertices.getY(v) + vertices.getX(v) * 0.3)
    }
    add(wrap.translate(0, -1.755 - i * 0.194, 0), palette.grip)
  }
  handleSection(-3.02, 0.09, 0.266, palette.brass)
  handleSection(-3.155, 0.18, 0.285, palette.steel, 0.263)
  handleSection(-3.2725, 0.055, 0.214, palette.shine, 0.286)

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  const material = new MeshPhongMaterial({ vertexColors: true, shininess: 24, specular: 0x353034 })
  const hammer = new Group()
  hammer.name = `hammer-${tier}`
  hammer.add(new Mesh(geometry, material))
  return hammer
}
