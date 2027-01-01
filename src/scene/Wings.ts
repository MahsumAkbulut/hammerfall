import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Mesh, MeshPhongMaterial } from 'three'
import { wingDesign } from '../config/wings.ts'

// Fold each feather along its spine. All facets share one draw call.
export function createWings(world: number, level: number) {
  const { feathers, color, trim } = wingDesign(world, level)
  const positions: number[] = []
  const colors: number[] = []
  for (const side of [-1, 1]) {
    feathers.forEach((points, i) => {
      const z = 0.04 * i
      const [x, y] = points[2]
      for (let edge = 0; edge < 4; edge++) {
        const a = points[edge]
        const b = points[(edge + 1) % 4]
        positions.push(side * a[0], a[1], z, side * b[0], b[1], z, side * x * 0.55, y * 0.55, z + 0.14)
        for (const tint of [edge === 0 ? trim : color, edge === 3 ? trim : color, edge < 2 ? '#ffffff' : trim]) {
          colors.push(...new Color(tint).toArray())
        }
      }
    })
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  const mesh = new Mesh(geometry, new MeshPhongMaterial({ vertexColors: true, side: DoubleSide }))
  geometry.translate(0, -1.42, 0)
  mesh.name = 'wings'
  return mesh
}
