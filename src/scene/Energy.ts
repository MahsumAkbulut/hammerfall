import { Color, InstancedMesh, Object3D, PlaneGeometry, ShaderMaterial, Vector3 } from 'three'

// One draw call for the wake, orbiting sparks, aura and contact flash.
export class Energy {
  readonly mesh = new InstancedMesh(new PlaneGeometry(), new ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: `
      varying vec2 point;
      varying vec3 tint;
      void main() {
        tint = instanceColor;
        point = uv * 2.0 - 1.0;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec2 point;
      varying vec3 tint;
      void main() {
        float r = max(0.0, 1.0 - dot(point, point));
        float strength = max(0.001, max(tint.r, max(tint.g, tint.b)));
        gl_FragColor = vec4(tint / strength, r * r * strength);
        #include <colorspace_fragment>
      }`,
  }), 48)
  private history = Array.from({ length: 16 }, () => ({ pos: new Vector3(), time: -1 }))
  private cursor = 0
  private lastStamp = -1
  private stamp = new Object3D()
  private color = new Color()
  private mint = new Color(0x31ffea)
  private tint = new Color()

  constructor() {
    this.mesh.frustumCulled = false
    this.mesh.setColorAt(0, this.color)
    this.reset()
  }

  reset() {
    this.lastStamp = -1
    this.mesh.visible = false
    for (const sample of this.history) sample.time = -1
  }

  private glow(x: number, y: number, z: number, size: number, alpha: number) {
    const i = this.mesh.count++
    this.stamp.position.set(x, y, z)
    this.stamp.scale.setScalar(size)
    this.stamp.updateMatrix()
    this.mesh.setMatrixAt(i, this.stamp.matrix)
    this.mesh.setColorAt(i, this.tint.copy(this.color).multiplyScalar(alpha))
  }

  update(pos: Vector3, time: number, edge: number, momentum: number, speed: number,
    arc: number, impact: Vector3, flash: number, low: boolean, reduced: boolean) {
    const { x, y, z } = pos
    this.mesh.count = 0
    this.color.setHex(edge).lerp(this.mint, momentum / 160)
    if (!reduced && !low) {
      const sample = this.history[this.cursor]
      if (time - this.lastStamp >= 1 / 70) {
        sample.time = this.lastStamp = time
        sample.pos.copy(pos)
        this.cursor = (this.cursor + 1) % this.history.length
      }
      for (const s of this.history) {
        const fade = 1 - (time - s.time) / 0.23
        if (fade <= 0 || s.time === time) continue
        this.glow(s.pos.x, s.pos.y, s.pos.z - 0.7, (1.2 + arc + speed) * fade,
          fade * (0.055 + arc * 0.24 + speed * 0.07))
      }
      const sparks = (arc > 0 ? 6 : 0) + Math.floor(momentum / 25) * 2
      for (let i = 0; i < sparks; i++) {
        const a = time * 6 + i * 2.4
        this.glow(x + Math.cos(a) * 1.55, y + Math.sin(a) * 1.25 + i % 3 * 0.33,
          z + Math.sin(a * 2), 0.16 + 0.09 * Math.cos(a), 1)
      }
    }
    if (momentum >= 50) this.glow(x, y, z - 1, 4, 0.15)
    if (momentum === 100) {
      this.color.copy(this.mint)
      this.glow(x, y, z - 0.7, reduced ? 5 : 5 + Math.sin(time * 9) * 0.5, 0.32)
    }
    if (!reduced && flash > 0) this.glow(impact.x, impact.y, 1.4, 3.8, flash * 0.8)
    this.mesh.visible = this.mesh.count > 0
    this.mesh.instanceMatrix.needsUpdate = true
    this.mesh.instanceColor!.needsUpdate = true
  }
}
