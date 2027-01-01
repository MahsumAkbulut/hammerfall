import {
  BackSide,
  BoxGeometry,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  FrontSide,
  Group,
  InstancedMesh,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  TorusGeometry,
  Vector2,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { Effects } from './Effects.ts'
import { makeIndicator, makeSymbol, type Breakability } from './JarArt.ts'
import type { JarKind } from '../core/Lanes.ts'
import { hitCost, resistanceAt } from '../core/RoundResolver.ts'
import { balance } from '../config/balance.ts'

export const BOX_SPACING = 8.15
export const LANE_SPACING = 3.85
const glassTints = [0x02cafa, 0x00d8e6, 0x009dfd, 0x06e1ff, 0x11bbef]

function breakability(
  kind: JarKind,
  resistance: number,
  power: number,
  shielded: boolean,
): Breakability {
  if (power < resistance || (kind === 'trap' && !shielded)) return 'danger'
  const consumed = kind === 'charge' ? resistance - balance.chargePower : resistance
  return consumed >= power * 0.4 ? 'costly' : 'safe'
}

// Bake the rim, inset face and embossing into a single instanced geometry.
function makeCoin() {
  const vertices: number[] = []
  const colors: number[] = []
  const profile = new LatheGeometry(
    [
      [0, -0.066],
      [0.31, -0.066],
      [0.35, -0.038],
      [0.35, 0.038],
      [0.315, 0.075],
      [0.27, 0.075],
      [0.25, 0.048],
      [0, 0.048],
    ].map(([r, y]) => new Vector2(r, y)),
    14,
  ).toNonIndexed()
  const position = profile.getAttribute('position')
  const tint = new Color()
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i)
    const x = position.getX(i)
    const z = position.getZ(i)
    const band = Math.floor(i / 6) % 7
    const gleam = 0.5 + 0.5 * Math.cos(6 * x - 4 * z)
    tint.setHex([0x9a3105, 0xb94601, 0xe97703, 0xfffba0, 0xffdd31, 0xb85304, 0xffc711][band])
    tint.multiplyScalar(0.71 + 0.5 * gleam - 0.5 * z)
    vertices.push(x, y, z)
    colors.push(tint.r, tint.g, tint.b)
  }
  for (const [x, width, height] of [
    [-0.096, 0.078, 0.31],
    [0.096, 0.078, 0.31],
    [0, 0.16, 0.078],
  ]) {
    const bar = new BoxGeometry(width, 0.038, height).toNonIndexed().translate(x, 0.067, 0)
    const points = bar.getAttribute('position')
    for (let i = 0; i < points.count; i++) {
      tint.setHex(bar.getAttribute('normal').getY(i) > 0.9 ? 0xb44c00 : 0xffed6c)
      vertices.push(points.getX(i), points.getY(i), points.getZ(i))
      colors.push(tint.r, tint.g, tint.b)
    }
  }
  const coin = new BufferGeometry()
  coin.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  coin.setAttribute('color', new Float32BufferAttribute(colors, 3))
  return coin
}

function fillChest(geometry: BufferGeometry, material: MeshBasicMaterial, variant: number) {
  const coins = new InstancedMesh(geometry, material, 40)
  // Compensate for the box's non-uniform scale and keep coins below the inner lip.
  coins.scale.set(0.96, 0.85, 1)
  const temp = new Object3D()
  let count = 0
  function place(x: number, y: number, z: number, pitch: number, yaw: number, roll: number) {
    temp.position.set(x, y, z)
    temp.rotation.set(pitch, yaw, roll, 'YXZ')
    temp.updateMatrix()
    coins.setMatrixAt(count++, temp.matrix)
  }
  function stack(column: number, start: number, end: number) {
    for (let i = start; i < end; i++) {
      const x = column * 0.71 + 0.022 * Math.sin(i * 3 + column + variant)
      place(x, -0.55 + i * 0.149, -0.19, 0.015, i, 0)
    }
  }

  // The first six instances are the entire blue chest. Gold reveals the rest.
  stack(0, 0, 4)
  place(-0.72, -0.24, 0.71, 1.14, -0.17, -0.27)
  place(0.72, -0.24, 0.71, 1.29, 0.26, 0.28)
  coins.userData.normalCount = count
  stack(0, 4, 8)
  for (const side of [-1, 1]) {
    stack(side, 0, 6)
    stack(2 * side, 0, 4)
    place(side * 1.44, -0.24, 0.71, 1.2, side * 0.22, -side * 0.36)
    place(side * 1.07, 0.29, 0.49, 0.87, -side * 0.22, side * 0.18)
    place(side * 0.36, 0.29, 0.49, 1.08, side * 0.25, -side * 0.29)
  }
  place(0, -0.24, 0.82, 1.35, 0.12, -0.12)
  coins.userData.goldCount = count
  coins.count = count
  // Compute bounds for the largest pile before the first draw, even if initially blue.
  coins.computeBoundingSphere()
  coins.computeBoundingBox()
  return coins
}

// One shared shell. The back pass paints the cavity behind opaque contents.
// The front pass only reflects light near the shoulders and curved edge.
function glassSurface(
  color: number,
  shadow: number,
  opacity: number,
  side: typeof FrontSide | typeof BackSide,
) {
  return new ShaderMaterial({
    side,
    transparent: true,
    depthWrite: false,
    uniforms: {
      tint: { value: new Color(color) },
      shadow: { value: new Color(shadow) },
      density: { value: opacity },
      shine: { value: 0 },
    },
    vertexShader: `
      varying vec3 point;
      varying vec3 face;
      varying vec3 viewNormal;
      void main() {
        point = position;
        face = normal;
        viewNormal = normalMatrix * normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }
    `,
    fragmentShader: `
      varying vec3 point;
      varying vec3 face;
      varying vec3 viewNormal;
      uniform vec3 tint;
      uniform vec3 shadow;
      uniform float density;
      uniform float shine;

      // Round the inner lip independently of the outer silhouette.
      float inset(vec2 p, vec2 halfSize) {
        vec2 corner = abs(p) - halfSize + .32;
        return .32 - length(max(corner, 0.)) - min(max(corner.x, corner.y), 0.);
      }

      void main() {
        vec3 n = normalize(face);
        float height = clamp(point.y / 1.4 + .5, 0., 1.);
        float width = point.x / 1.9;
        float depth = point.z / 2.35 + .5;
        float rim = inset(point.xy, vec2(1.9, .7));
        float top = inset(point.xz, vec2(1.9, 1.175));
        float center = 1. - width * width;

        #ifdef FLIP_SIDED
          // Deep back wall, cool lower bounce and a luminous floor.
          float bounce = smoothstep(.1, .95, center) * (1. - height);
          vec3 wall = mix(shadow, tint, .12 + .42 * height + .32 * bounce);
          wall *= .54 + .46 * smoothstep(.0, .32, rim);
          vec3 floorColor = mix(shadow, tint, .2 + .74 * depth);
          floorColor += vec3(.26) * center * depth * depth;
          vec3 color = mix(wall, floorColor, smoothstep(.18, .92, -n.y));
          color = mix(color, shadow, .53 * abs(n.x));
          float seam = 1. - smoothstep(.0, .085, abs(rim - .135));
          color += tint * seam * .4;
          float alpha = density * (.81 + .14 * abs(n.y));
        #else
          // The rim has an inner shadow and a polished, light-catching edge.
          float side = abs(n.x);
          float lid = max(0., n.y);
          float edge = mix(rim, top, smoothstep(.4, .85, lid));
          edge = mix(edge, inset(point.yz, vec2(.7, 1.175)), smoothstep(.48, .94, side));
          float aa = clamp(fwidth(edge), .012, .06);
          float band = 1. - smoothstep(.10, .215, edge);
          float fine = 1. - smoothstep(.012, .027 + aa, abs(edge - .185));
          float flatFace = smoothstep(.87, .995, max(lid, side));
          float grazing = (1. - flatFace) * (1. - smoothstep(.04, .5, normalize(viewNormal).z));
          float bevel = smoothstep(.1, .68, lid + side * .58);
          float lit = .42 + .44 * height - .22 * width;
          vec3 color = mix(shadow, tint, lit);
          color = mix(color, shadow, .48 * side + .33 * grazing);
          color += tint * band * .4;

          // Soft, asymmetric highlights leave the middle of the pane clear.
          float left = 1. - smoothstep(.02, .53, abs(width + .61));
          float right = 1. - smoothstep(.0, .4, abs(width - .76));
          float skylight = (.012 + .04 * depth + .08 * left) * lid;
          float polish = 1. - smoothstep(.09, .39, abs(n.y - .62));
          float highlight = polish * (.5 + .47 * left);
          highlight += fine * (.28 + .42 * left + .26 * right);
          highlight += grazing * (.23 + .31 * height);
          highlight += right * band * (1. - height) * .72;
          highlight += (1. - smoothstep(.05, .28, abs(n.x + .53))) * height * .82;
          // A curved, translucent sky reflection fades before reaching the contents.
          float arc = height - .79 - .11 * width - .16 * width * width;
          float sheen = smoothstep(-.045, .012, arc) * (1. - smoothstep(.015, .19, arc));
          sheen *= smoothstep(.87, 1., n.z) * (.18 + .23 * left);
          // Narrow reflected windows follow the lid and fade towards the bottom rim.
          float reflection = width - .42 * height + .34 * depth;
          float windowLight = 1. - smoothstep(.066, .095, abs(reflection + .58));
          windowLight += 1. - smoothstep(.01, .026, abs(reflection + .42));
          sheen += windowLight * smoothstep(.16, .94, height) * .33;
          // A moving caustic is confined to the bevel, clear of symbols and coins.
          float caustic = 1. - smoothstep(.02, .32, abs(width - shine + .19 * height));
          highlight += caustic * (.65 * band + .45 * fine + .21 * lid);
          color = mix(color, vec3(1.), min(1., highlight + skylight + sheen));
          float alpha = .042 + .085 * height * height + .47 * bevel + .27 * side + .62 * sheen;
          alpha -= .26 * flatFace;
          alpha += .66 * band + .15 * fine + .52 * highlight + .42 * grazing;
        #endif
        gl_FragColor = vec4(color, min(1., alpha));
        #include <colorspace_fragment>
      }
    `,
  })
}

function glassStyle(tint: number, shadow: number, density = 0.88) {
  return {
    front: glassSurface(tint, shadow, density, FrontSide),
    back: glassSurface(tint, shadow, density, BackSide),
  }
}

// Tapered ribbons keep the fracture readable on devices with 1 px WebGL lines.
function makeCracks() {
  const paths = [
    [
      [0, 0.67],
      [-0.24, 0.35],
      [0.08, 0.12],
      [-0.42, -0.25],
      [-0.28, -0.66],
    ],
    [
      [0.08, 0.12],
      [0.66, 0.24],
      [0.92, 0.06],
      [1.79, 0.42],
    ],
    [
      [0.08, 0.12],
      [0.48, -0.26],
      [0.82, -0.27],
      [1.27, -0.65],
    ],
    [
      [-0.24, 0.35],
      [-0.64, 0.26],
      [-0.86, 0.4],
      [-1.68, 0.18],
    ],
    [
      [-0.42, -0.25],
      [-0.9, -0.19],
      [-1.38, -0.52],
    ],
    [
      [0.66, 0.24],
      [0.59, 0.48],
      [0.9, 0.65],
    ],
    [
      [-0.9, -0.19],
      [-1.03, 0.04],
      [-1.38, 0.09],
    ],
  ]
  const group = new Group()
  for (const [width, color, z] of [
    [0.068, 0x081634, 1.19],
    [0.033, 0xffffff, 1.2],
  ]) {
    const points: number[] = []
    for (const path of paths) {
      for (let i = 1; i < path.length; i++) {
        const [x, y] = path[i - 1]
        const [endX, endY] = path[i]
        const angle = Math.atan2(endY - y, endX - x)
        const weight = width * (1 - (0.6 * (i - 1)) / path.length)
        const dx = Math.sin(angle) * weight
        const dy = -Math.cos(angle) * weight
        const a = [x + dx, y + dy, z]
        const b = [x - dx, y - dy, z]
        const c = [endX + dx, endY + dy, z]
        const d = [endX - dx, endY - dy, z]
        points.push(...a, ...c, ...b, ...b, ...c, ...d)
      }
    }
    const geometry = new BufferGeometry().setAttribute(
      'position',
      new Float32BufferAttribute(points, 3),
    )
    const fracture = new Mesh(geometry, new MeshBasicMaterial({ color }))
    group.add(fracture)
    const top = fracture.clone()
    top.rotation.x = -Math.PI / 2
    top.scale.y = 1.72
    top.position.y = -0.47
    group.add(top)
  }
  return group
}

export class GlassCourse {
  spacing = BOX_SPACING
  private readonly shell = new RoundedBoxGeometry(3.8, 1.4, 2.35, 3, 0.24)
  private readonly styles = {
    coins: glassStyle(glassTints[0], 0x0a318e, 0.72),
    gold: glassStyle(0xffb000, 0xaa3602, 0.91),
    empty: glassStyle(0xc4e6ff, 0x456094, 0.22),
    trap: { ...glassStyle(0xff1739, 0x8f0038), symbol: makeSymbol('trap') },
    charge: { ...glassStyle(0x12ef68, 0x00615f), symbol: makeSymbol('charge') },
    shield: { ...glassStyle(0xb458ff, 0x370889), symbol: makeSymbol('shield') },
  }
  private readonly coin = makeCoin()
  private readonly cracks = makeCracks()
  private readonly fractured = new Mesh(this.shell, this.styles.coins.front)
  private readonly indicators = {
    safe: makeIndicator('safe'),
    costly: makeIndicator('costly'),
    danger: makeIndicator('danger'),
  }
  private readonly surfaces = Object.values(this.styles).map((style) => style.front)
  private readonly gold = new MeshBasicMaterial({ vertexColors: true })
  private readonly medals = [0xff9747, 0xd5edff, 0xffdf2f].map(
    (color) => new MeshBasicMaterial({ color }),
  )
  private readonly ring = new TorusGeometry(0.57, 0.057, 6, 32)
  private readonly sphere = new SphereGeometry(0.56, 24, 16)
  private readonly bubble = new MeshBasicMaterial({
    color: 0x82eeff,
    transparent: true,
    opacity: 0.23,
    depthWrite: false,
  })
  private readonly symbols: Mesh[] = []
  private readonly markers: { group: Group; prize: Mesh }[] = []
  private readonly rows: {
    box: Group
    front: Mesh<BufferGeometry, ShaderMaterial>
    back: Mesh
    coins: InstancedMesh
    symbol: Mesh
    indicator: Mesh
  }[][] = []
  private readonly effects: Effects
  private elapsed = 0
  private world = 1
  private power = 0
  private shielded = false
  private discount = 0
  private carry = 0
  private energized = false
  private crackAge = 0
  private crackExtent = 1
  private broken: number[] = []
  private layout: JarKind[][] = []
  private total = 0
  private low = false
  private first = -1
  private checkpoints: number[] = []
  private claimed: number[] = []

  constructor(scene: Scene) {
    this.effects = new Effects(scene, this.coin)
    this.fractured.visible = false
    this.fractured.renderOrder = 2
    scene.add(this.fractured)
    for (let slot = 0; slot < 8; slot++) {
      this.rows.push(
        [-1, 0, 1].map((lane) => {
          const box = new Group()
          const front = new Mesh(this.shell, this.styles.coins.front)
          front.renderOrder = 2
          const back = new Mesh(this.shell, this.styles.coins.back)
          back.renderOrder = 1
          const coins = fillChest(this.coin, this.gold, slot + lane)
          const symbol = new Mesh(this.styles.trap.symbol, this.gold)
          symbol.rotation.set(-0.24, 0.1, 0)
          symbol.scale.set(1.02, 0.66, 1)
          symbol.position.z = 0.88
          this.symbols.push(symbol)
          const indicator = new Mesh(this.indicators.safe, this.gold)
          indicator.name = 'breakability'
          indicator.position.y = -1.32
          indicator.rotation.set(-0.31, 0.1, 0)
          indicator.scale.x = 1.36
          indicator.visible = false
          box.add(front, back, coins, symbol, indicator)
          box.rotation.y = -0.1
          box.scale.set(0.735, 1, 0.72)
          box.position.x = lane * LANE_SPACING
          box.visible = false
          scene.add(box)
          return { box, front, back, coins, symbol, indicator }
        }),
      )
    }
    for (const medal of this.medals) {
      const marker = new Group()
      const prize = new Mesh(this.coin, this.gold)
      prize.rotation.x = Math.PI / 2
      prize.scale.setScalar(1.22)
      const bubble = new Mesh(this.sphere, this.bubble)
      bubble.renderOrder = 3
      marker.add(prize, bubble, new Mesh(this.ring, medal))
      // Keep checkpoint rewards in the gap between the center and right lanes.
      const center = this.rows[0][1].box
      marker.position.x = LANE_SPACING / (2 * center.scale.x * Math.cos(center.rotation.y))
      marker.scale.set(0.79, 0.58, 0.79)
      marker.rotation.set(-0.3, 0.14, 0)
      this.markers.push({ group: marker, prize })
    }
  }

  setSpacing(value: number) {
    this.spacing = value
    if (this.first >= 0) this.placeRows(this.first)
  }

  setPower(power: number, shielded: boolean, energized: boolean, discount = 0, carry = 0) {
    this.discount = discount
    this.carry = carry
    this.power = power
    this.shielded = shielded
    this.energized = energized
    this.updateIndicators()
  }

  private updateIndicators() {
    if (this.first < 0) return
    for (let index = this.first; index < this.first + this.rows.length; index++) {
      const active = index >= this.broken.length && index < this.total
      const resistance = active ? hitCost(resistanceAt(this.world, index), this.discount, this.carry) : 0
      const row = this.rows[index % this.rows.length]
      for (let column = 0; column < row.length; column++) {
        const indicator = row[column].indicator
        indicator.visible = active
        if (!active) continue
        const kind = this.layout[index]?.[column] ?? 'coins'
        const state = breakability(kind, resistance, this.power, this.shielded)
        indicator.geometry = this.indicators[state]
        indicator.userData.state = state
      }
    }
  }

  reset(world: number, claimedDepths: number[], checkpoints: number[], layout: JarKind[][] = []) {
    this.world = world
    this.power = balance.power.start
    this.discount = this.carry = 0
    this.energized = this.shielded = false
    this.total = checkpoints.at(-1) ?? 12
    this.checkpoints = checkpoints
    this.claimed = claimedDepths
    this.layout = layout
    this.cracks.removeFromParent()
    this.fractured.visible = false
    this.broken.length = 0
    this.first = -1
    const tint = glassTints[(world - 1) % glassTints.length]
    this.styles.coins.front.uniforms.tint.value.setHex(tint)
    this.styles.coins.back.uniforms.tint.value.setHex(tint)
    this.effects.reset()
    this.update(0, 0, this.low)
  }

  update(dtSeconds: number, cameraDepth: number, low: boolean) {
    this.low = low
    this.effects.update(dtSeconds)
    this.elapsed += dtSeconds
    const shine = low ? -1.6 : ((this.elapsed * 0.75) % 4.8) - 1.55
    for (const surface of this.surfaces) surface.uniforms.shine.value = shine
    if (this.cracks.parent) {
      this.crackAge += dtSeconds
      const spread = low ? 1 : Math.min(1, this.crackAge / (this.fractured.visible ? 0.065 : 0.16))
      this.cracks.scale.x = this.crackExtent * (0.28 + 0.72 * spread)
      if (this.fractured.visible && this.crackAge >= 0.105) {
        this.fractured.visible = false
        this.cracks.removeFromParent()
      }
    }
    for (let i = 0; i < this.symbols.length; i++) {
      if (!this.symbols[i].visible) continue
      const lift = low ? 0 : 0.025 * Math.sin(this.elapsed * 4 + i)
      this.symbols[i].position.y = -0.035 + lift
    }
    const first = Math.max(0, Math.floor(cameraDepth) - 3)
    if (first === this.first) return
    this.placeRows(first)
  }

  private placeRows(first: number) {
    this.first = first
    for (const marker of this.markers) marker.group.removeFromParent()
    for (let index = first; index < first + this.rows.length; index++) {
      const slot = index % this.rows.length
      const row = this.rows[slot]
      for (let lane = -1; lane <= 1; lane++) {
        const { box, front, back, coins, symbol } = row[lane + 1]
        box.position.y = -index * this.spacing
        box.visible = index < this.total && this.broken[index] !== lane
        const kind = this.layout[index]?.[lane + 1] ?? 'coins'
        const style = this.styles[kind]
        front.material = style.front
        back.material = style.back
        coins.visible = kind === 'coins' || kind === 'gold'
        coins.count = kind === 'gold' ? coins.userData.goldCount : coins.userData.normalCount
        symbol.visible = 'symbol' in style
        if ('symbol' in style) symbol.geometry = style.symbol
      }
      const marker = this.markers[this.checkpoints.indexOf(index + 1)]
      if (marker && index >= this.broken.length) {
        marker.prize.visible = !this.claimed.includes(index + 1)
        row[1].box.add(marker.group)
      }
    }
    this.updateIndicators()
  }

  breakBox(index: number, lane = 0, blocked = false) {
    if (index !== this.broken.length || index >= this.total) return
    const target = this.rows[index % this.rows.length][lane + 1]
    if (!target) return
    target.box.visible = false
    this.fractured.position.copy(target.box.position)
    this.fractured.rotation.copy(target.box.rotation)
    this.fractured.scale.copy(target.box.scale)
    this.fractured.material = target.front.material
    this.fractured.visible = true
    this.fractured.add(this.cracks)
    this.crackAge = 0
    const resistance = resistanceAt(this.world, index)
    this.crackExtent = this.energized
      ? 1
      : 0.74 + 0.26 * Math.min(1, resistance / Math.max(1, this.power))
    this.markers[this.checkpoints.indexOf(index + 1)]?.group.removeFromParent()
    const kind = this.layout[index]?.[lane + 1] ?? 'coins'
    this.effects.burst(
      lane * LANE_SPACING,
      -index * this.spacing,
      this.low,
      kind,
      blocked,
      this.energized,
      index + 1 === this.total,
    )
    this.broken.push(lane)
    for (const slot of this.rows[index % this.rows.length]) slot.indicator.visible = false
  }

  crackBox(index: number, lane: number) {
    if (index < this.broken.length || index >= this.total) return
    this.fractured.visible = false
    this.crackAge = 0
    const resistance = resistanceAt(this.world, index)
    this.crackExtent = 0.32 + 0.68 * Math.min(1, this.power / resistance)
    this.rows[index % this.rows.length][lane + 1]?.box.add(this.cracks)
  }
}
