import {
  BufferGeometry,
  Color,
  DynamicDrawUsage,
  Float32BufferAttribute,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshPhongMaterial,
  Object3D,
  RingGeometry,
  Scene,
  Shape,
  ShapeGeometry,
  Vector2,
  Vector3,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { BasicJar as JarKind } from '../core/Lanes.ts'

type Impact = JarKind | 'blocked'
const tints: Record<Impact, Color> = {
  coins: new Color(0x44dfff),
  empty: new Color(0xb8cde4),
  gold: new Color(0xffbd1a),
  charge: new Color(0x4fff80),
  shield: new Color(0xc177ff),
  trap: new Color(0xff354b),
  blocked: new Color(0x63fff4),
}
type Point = [number, number]
const shield: Point[] = [
  [0, 1],
  [-0.87, 0.67],
  [-0.72, -0.34],
  [0, -1],
  [0.72, -0.34],
  [0.87, 0.67],
]
const silhouettes: Record<Exclude<Impact, 'coins' | 'empty'>, Point[]> = {
  gold: Array.from({ length: 10 }, (_, i) => {
    const angle = (i * Math.PI) / 5
    const r = i % 2 ? 0.5 : 1
    return [r * Math.sin(angle), r * Math.cos(angle)]
  }),
  shield,
  blocked: shield,
  charge: [
    [0.04, 1],
    [0.7, 1],
    [0.17, 0.19],
    [0.65, 0.19],
    [-0.39, -1],
    [-0.12, -0.13],
    [-0.65, -0.13],
  ],
  trap: [
    [0, 0.38],
    [0.51, 0.9],
    [0.9, 0.51],
    [0.38, 0],
    [0.9, -0.51],
    [0.51, -0.9],
    [0, -0.38],
    [-0.51, -0.9],
    [-0.9, -0.51],
    [-0.38, 0],
    [-0.9, 0.51],
    [-0.51, 0.9],
  ],
}

// Bake the rim, face and radial streaks together. One mesh is enough because
// the flash lasts less than the shortest time between two rows.
function makeFlash(kind: keyof typeof silhouettes) {
  const parts: ShapeGeometry[] = []
  const white = new Color(0xffffff)
  function layer(points: Point[], size: number, color: Color) {
    const shape = new Shape(points.map(([x, y]) => new Vector2(x * size, y * size)))
    const geometry = new ShapeGeometry(shape)
    const colors = []
    for (let i = 0; i < geometry.attributes.position.count; i++)
      colors.push(color.r, color.g, color.b)
    geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
    parts.push(geometry)
  }
  for (let i = 0; i < 12; i++) {
    const angle = (i * Math.PI) / 6
    const radius = i % 2 ? 1.35 : 1.72
    const ray = (a: number, r: number): Point => [r * Math.cos(a), r * Math.sin(a)]
    layer(
      [ray(angle - 0.05, 1.08), ray(angle, radius), ray(angle + 0.05, 1.08)],
      1,
      i % 2 ? white : tints[kind],
    )
  }
  layer(silhouettes[kind], 1, new Color(0x26113e))
  layer(silhouettes[kind], 0.89, white)
  layer(silhouettes[kind], 0.75, tints[kind])
  if (kind === 'blocked') {
    layer(
      [
        [-0.46, 0.02],
        [-0.31, 0.17],
        [-0.1, -0.04],
        [0.33, 0.39],
        [0.47, 0.25],
        [-0.1, -0.34],
      ],
      1,
      new Color(0x284b83),
    )
  }
  return mergeGeometries(parts)
}

function shardGeometry() {
  const vertices = [
    [-0.55, -0.42, 0],
    [0.3, -0.28, -0.15],
    [0.42, 0.82, 0],
    [0, -0.12, 0.25],
  ]
  const positions: number[] = []
  const colors: number[] = []
  for (const [a, b, c, tint] of [
    [0, 1, 2, 0xdddddd],
    [2, 1, 3, 0xffffff],
    [3, 1, 0, 0x979797],
    [3, 0, 2, 0xfafafa],
  ]) {
    const color = new Color(tint)
    for (const index of [a, c, b]) {
      positions.push(...vertices[index])
      colors.push(color.r, color.g, color.b)
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  return geometry
}

function particlePool(
  scene: Scene,
  geometry: BufferGeometry,
  capacity: number,
  material: MeshBasicMaterial | MeshPhongMaterial,
) {
  const mesh = new InstancedMesh(geometry, material, capacity)
  mesh.instanceMatrix.setUsage(DynamicDrawUsage)
  mesh.frustumCulled = false
  mesh.count = 0
  scene.add(mesh)
  return {
    mesh,
    particles: Array.from({ length: capacity }, () => ({
      position: new Vector3(),
      velocity: new Vector3(),
      collectionPoint: new Vector3(),
      age: 0,
      life: 0,
      size: 0,
      spin: 0,
      tint: tints.coins,
    })),
    cursor: 0,
  }
}

/** Two bounded ring buffers, shared by all impacts in a run. */
export class Effects {
  private readonly shards
  private readonly coins
  private readonly transform = new Object3D()
  private readonly flashes = {
    gold: makeFlash('gold'),
    charge: makeFlash('charge'),
    shield: makeFlash('shield'),
    blocked: makeFlash('blocked'),
    trap: makeFlash('trap'),
  }
  private readonly flash = new Mesh(
    this.flashes.gold,
    new MeshBasicMaterial({
      transparent: true,
      vertexColors: true,
      depthWrite: false,
    }),
  )
  private flashTime = 0
  private quiet = false
  private readonly shockwave = new Mesh(
    new RingGeometry(0.91, 1, 40),
    new MeshBasicMaterial({ transparent: true, depthWrite: false }),
  )
  private waveTime = 0
  private waveRadius = 0

  constructor(scene: Scene, coin: BufferGeometry) {
    this.shards = particlePool(
      scene,
      shardGeometry(),
      72,
      new MeshPhongMaterial({ vertexColors: true, shininess: 56, specular: 0xfaffff }),
    )
    this.coins = particlePool(scene, coin, 24, new MeshBasicMaterial({ vertexColors: true }))
    this.flash.visible = false
    this.flash.rotation.x = -0.24
    this.flash.renderOrder = 4
    this.shockwave.visible = false
    this.shockwave.rotation.x = -0.24
    this.shockwave.renderOrder = 3
    scene.add(this.flash, this.shockwave)
  }

  reset() {
    this.flash.visible = false
    this.shockwave.visible = false
    for (const pool of [this.shards, this.coins]) {
      for (const particle of pool.particles) particle.life = 0
      pool.mesh.count = 0
    }
  }

  burst(
    x: number,
    y: number,
    low: boolean,
    kind: JarKind,
    blocked = false,
    energized = false,
    final = false,
  ) {
    const impact = blocked && kind === 'trap' ? 'blocked' : kind
    const strength = final ? 1.8 : energized ? 1.45 : 1
    const count = Math.round((low ? 10 : 34) * strength)
    this.emit(this.shards, count, x, y, low, tints[impact], strength)
    this.shockwave.visible = (energized || final) && !low
    if (this.shockwave.visible) {
      this.shockwave.position.set(x, y + 0.31, 1.3)
      this.shockwave.material.color.setHex(final ? 0xffdf62 : 0xff6197)
      this.waveTime = 0
      this.waveRadius = final ? 2.7 : 2
    }
    if (kind === 'coins' || kind === 'gold') {
      const coins = (kind === 'gold' ? 2 : 1) * (low ? 3 : 8)
      this.emit(this.coins, coins, x, y, low, tints.gold, strength)
    }
    if (impact === 'empty' || impact === 'coins') {
      this.flash.visible = false
      return
    }
    this.flash.geometry = this.flashes[impact]
    this.flash.position.set(x, y + 0.55, 1.58)
    this.flashTime = 0
    this.quiet = low
    this.flash.visible = true
  }

  private emit(
    pool: ReturnType<typeof particlePool>,
    amount: number,
    x: number,
    y: number,
    low: boolean,
    tint: Color,
    strength: number,
  ) {
    const gold = pool === this.coins
    for (let i = 0; i < amount; i++) {
      const particle = pool.particles[pool.cursor]
      pool.cursor = (pool.cursor + 1) % pool.particles.length
      const side = i % 2 === 0 ? 1 : -1
      particle.position.set(
        x + side * Math.random() * 1.16,
        y + Math.random() - 0.45,
        Math.random() * 2 - 0.8,
      )
      particle.velocity.set(
        side * (2 + Math.random() * 5),
        (gold ? 4 : -2) + Math.random() * 6,
        Math.random() * 5 - 1,
      )
      if (gold) particle.collectionPoint.set(x - (low ? 0.1 : 0.45), y + (low ? 0.35 : 1.65), 1.65)
      else particle.velocity.multiplyScalar(Math.sqrt(strength))
      particle.size = gold ? 0.85 : 0.09 + Math.random() ** 2 * 0.56
      particle.spin = side * (6 + Math.random() * 10)
      particle.age = 0
      particle.life = gold ? 0.29 + Math.random() * 0.11 : 0.45 + Math.random() * 0.34
      particle.tint = !gold && strength > 1 && i % 4 === 1 ? tints.gold : tint
      if (low) {
        particle.velocity.multiplyScalar(0.32)
        particle.life *= 0.52
        particle.spin *= 0.22
      }
    }
  }

  update(dt: number) {
    this.advance(this.shards, dt)
    this.advance(this.coins, dt)
    if (this.shockwave.visible) {
      this.waveTime += dt
      const t = Math.min(1, this.waveTime / 0.31)
      this.shockwave.scale.setScalar(0.46 + this.waveRadius * t * (2 - t))
      this.shockwave.material.opacity = 0.88 * (1 - t) ** 2
      this.shockwave.visible = t < 1
    }
    if (!this.flash.visible) return
    this.flashTime += dt
    const t = this.flashTime / 0.38
    this.flash.visible = t < 1
    this.flash.material.opacity = Math.min(1, Math.max(0, (1 - t) * 2))
    this.flash.scale.setScalar(this.quiet ? 0.94 : 0.54 + 0.61 * (1 - (1 - Math.min(1, t)) ** 4))
  }

  private advance(pool: ReturnType<typeof particlePool>, dt: number) {
    let count = 0
    const temp = this.transform
    for (const particle of pool.particles) {
      particle.age += dt
      if (particle.age >= particle.life) continue
      const t = particle.age
      temp.position.copy(particle.position).addScaledVector(particle.velocity, t)
      temp.position.y -= 11 * t * t
      if (pool === this.coins) {
        // Fan out, then converge under the single HUD token flying to the wallet.
        const u = Math.max(0, (t / particle.life - 0.33) / 0.67)
        const collect = u * u * (3 - 2 * u)
        temp.position.lerp(particle.collectionPoint, collect)
        temp.rotation.set(1.18, t * particle.spin * (1 - collect), 0.15)
        temp.scale.setScalar(particle.size * (1 - collect * collect))
      } else {
        temp.rotation.set(1.1 + t * particle.spin, t * 5, particle.spin + t * 3)
        temp.scale.setScalar(particle.size * Math.min(1, (particle.life - t) * 4))
      }
      temp.updateMatrix()
      if (pool === this.shards) pool.mesh.setColorAt(count, particle.tint)
      pool.mesh.setMatrixAt(count++, temp.matrix)
    }
    pool.mesh.count = count
    if (count) pool.mesh.instanceMatrix.needsUpdate = true
    if (count && pool.mesh.instanceColor) pool.mesh.instanceColor.needsUpdate = true
  }
}
