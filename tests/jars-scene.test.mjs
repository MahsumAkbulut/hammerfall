import assert from 'node:assert/strict'
import test from 'node:test'
import { BackSide, Box3, FrontSide, Matrix4, Scene } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { GlassCourse, LANE_SPACING } from '../src/scene/GlassCourse.ts'
import { resistanceAt } from '../src/core/RoundResolver.ts'
import { worlds } from '../src/config/worldLevels.ts'

test('coin chests have no decoration and the checkpoint capsule fits between lanes', () => {
  const scene = new Scene()
  const course = new GlassCourse(scene)
  const layout = [
    ['gold', 'coins', 'gold'],
    ['coins', 'gold', 'coins'],
  ]
  course.reset(1, [], [2, 4, 6], layout)
  const boxes = scene.children.filter((node) => node.isGroup && node.visible)
  for (const box of boxes.filter((node) => node.position.y === 0)) {
    const visible = box.children.filter((node) => node.visible && node.name !== 'breakability')
    assert.equal(visible.length, 3)
    assert.ok(visible.every((node) => node.isInstancedMesh || node.material.isShaderMaterial))
  }
  const row = boxes.filter((box) => box.position.y === -course.spacing)
  scene.updateMatrixWorld()
  const capsule = row.flatMap((box) => box.children).find((node) => node.isGroup)
  const bounds = new Box3().setFromObject(capsule, true)
  for (const box of row) {
    const shell = box.children.find((node) => node.material?.isShaderMaterial)
    const glass = new Box3().setFromObject(shell, true)
    assert.ok(bounds.min.x > glass.max.x || bounds.max.x < glass.min.x)
  }
})

test('pooled blue chests can reveal a full gold pile without losing front coins to culling', () => {
  const scene = new Scene()
  const course = new GlassCourse(scene)
  course.reset(1, [], [4, 8, 12], [['coins'], ...Array(7), ['gold']])
  const box = scene.children.find((node) => node.isGroup && node.position.x === -LANE_SPACING)
  const coins = box.children.find((node) => node.isInstancedMesh)
  const matrix = new Matrix4()
  const matrices = coins.instanceMatrix
  const normalCount = coins.count
  assert.equal(normalCount, 6)
  course.update(0, 11, false)
  assert.equal(box.position.y, -8 * course.spacing)
  assert.equal(coins.count, 37)
  assert.ok(coins.count <= matrices.count)
  let extraFront = 0
  for (let i = normalCount; i < coins.count; i++) {
    coins.getMatrixAt(i, matrix)
    const sphere = coins.geometry.boundingSphere.clone().applyMatrix4(matrix)
    assert.ok(
      sphere.center.distanceTo(coins.boundingSphere.center) + sphere.radius <=
        coins.boundingSphere.radius + 1e-6,
    )
    if (sphere.center.z > 0.4) extraFront++
  }
  assert.ok(extraFront >= 5)
  course.reset(1, [], [4, 8, 12])
  assert.equal(coins.count, normalCount)
  assert.equal(coins.instanceMatrix, matrices)
})

test('reused jars display and burst coins only for the two paying types', () => {
  const scene = new Scene()
  const course = new GlassCourse(scene)
  const box = scene.children.find((node) => node.isGroup && node.position.x === LANE_SPACING)
  const contents = box.children.find((node) => node.isInstancedMesh)
  const burst = scene.children.find(
    (node) => node.isInstancedMesh && node.geometry === contents.geometry,
  )
  for (const kind of ['empty', 'gold', 'trap', 'charge', 'shield', 'coins', undefined]) {
    course.reset(1, [], [4, 8, 12], [['empty', 'coins', kind]])
    const pays = !kind || kind === 'coins' || kind === 'gold'
    assert.equal(contents.visible, pays, kind)
    course.breakBox(0, 1)
    course.update(0.03, 0, false)
    assert.equal(burst.count > 0, pays, kind)
  }
})

test('all six styles share a rectangular shell, with distinct tints and three special symbols', () => {
  const scene = new Scene()
  const course = new GlassCourse(scene)
  const layout = [
    ['coins', 'empty', 'gold'],
    ['trap', 'charge', 'shield'],
  ]
  course.reset(1, [], [4, 8, 12], layout)
  const shells = new Set()
  const tints = new Set()
  const symbols = new Set()
  for (const [row, kinds] of layout.entries()) {
    for (const [column, kind] of kinds.entries()) {
      const box = scene.children.find(
        (node) =>
          node.isGroup &&
          node.visible &&
          node.position.y === -course.spacing * row &&
          node.position.x === LANE_SPACING * (column - 1),
      )
      const front = box.children.find(
        (node) => node.material?.isShaderMaterial && node.material.side === FrontSide,
      )
      const back = box.children.find((node) => node.material?.side === BackSide)
      assert.ok(front.geometry instanceof RoundedBoxGeometry, kind)
      assert.equal(front.geometry, back.geometry, kind)
      assert.equal(front.material.depthWrite, false)
      assert.equal(back.material.depthWrite, false)
      assert.ok(back.renderOrder < front.renderOrder)
      assert.ok(back.material.uniforms.tint.value.equals(front.material.uniforms.tint.value))
      shells.add(front.geometry)
      tints.add(front.material.uniforms.tint.value.getHex())
      const emblems = box.children.filter(
        (node) =>
          node.visible &&
          node.material?.vertexColors &&
          !node.isInstancedMesh &&
          node.name !== 'breakability',
      )
      assert.equal(emblems.length, row === 1 ? 1 : 0, kind)
      if (emblems.length) symbols.add(emblems[0].geometry)
    }
  }
  assert.equal(shells.size, 1)
  assert.equal(tints.size, 6)
  assert.equal(symbols.size, 3)
})

test('independent markers warn before a hit and never recolour the glass', () => {
  const scene = new Scene()
  const course = new GlassCourse(scene)
  course.reset(1, [], [4, 8, 12], [['coins', 'charge', 'trap']])
  const row = scene.children.filter((node) => node.isGroup && node.visible && node.position.y === 0)
  const indicators = row.map((box) => box.getObjectByName('breakability'))
  const glass = () =>
    row.map((box) => box.children.find((node) => node.material?.isShaderMaterial).material.uuid)
  const materials = glass()
  const states = () => indicators.map((node) => node.userData.state)
  const cost = resistanceAt(1, 0)
  assert.ok(indicators.every((node) => node.visible && node.position.y < -1))
  course.setPower(cost, false, false)
  assert.deepEqual(states(), ['costly', 'safe', 'danger'])
  assert.equal(new Set(indicators.map((node) => node.geometry)).size, 3)
  course.setPower(3 * cost, true, true)
  assert.deepEqual(states(), ['safe', 'safe', 'safe'])
  course.setPower(0, true, false)
  assert.deepEqual(states(), ['danger', 'danger', 'danger'])
  assert.deepEqual(glass(), materials)
})

test('fastest world keeps upcoming markers current across recycled rows and removes impact cracks', () => {
  const scene = new Scene()
  const course = new GlassCourse(scene)
  const world = worlds.at(-1)
  course.reset(
    world.level,
    [],
    world.checkpoints.map((point) => point.depth),
  )
  const boxes = scene.children.filter((node) => node.isGroup)
  for (let index = 0; index < world.boxes; index++) {
    course.setPower(resistanceAt(world.level, index), false, false)
    const row = boxes.filter((box) => box.visible && box.position.y === -index * course.spacing)
    assert.equal(row.length, 3)
    for (const box of row) {
      const marker = box.getObjectByName('breakability')
      assert.ok(marker.visible)
      assert.equal(marker.userData.state, 'costly')
    }
    course.breakBox(index)
    assert.ok(row.every((box) => !box.getObjectByName('breakability').visible))
    course.update(0.03, index, false)
    const cracked = scene.children.find((node) => node.material?.isShaderMaterial && node.visible)
    assert.ok(cracked)
    course.update(0.19, index + 0.5, false)
    assert.equal(cracked.visible, false)
    course.update(0.18, index + 1, false)
  }
})

test('a stopped strike leaves a wider fracture when more power reaches the same pane', () => {
  const scene = new Scene()
  const course = new GlassCourse(scene)
  function extent(ratio) {
    course.reset(1, [], [4, 8, 12])
    course.setPower(ratio * resistanceAt(1, 0), false, false)
    course.crackBox(0, 0)
    course.update(0.2, 0, false)
    const center = scene.children.find(
      (node) => node.isGroup && node.position.x === 0 && node.position.y === 0,
    )
    return center.children.find((node) => node.isGroup).scale.x
  }
  assert.ok(extent(0.9) > extent(0.1))
})
