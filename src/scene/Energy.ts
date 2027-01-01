import { Color, InstancedMesh, Object3D, PlaneGeometry, ShaderMaterial, Vector3, type Quaternion } from 'three'

// One draw call for the wake, orbiting sparks and contact flash.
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
  private history = Array.from({ length: 16 }, () => ({ pos: new Vector3(), tip: new Vector3(), intensity: 0, time: -1 }))
  private tip = new Vector3()
  private cursor = 0
  private lastStamp = -1
  private stamp = new Object3D()
  private color = new Color()
  private white = new Color(0xffffff)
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

  private glow(x: number, y: number, z: number, size: number, alpha: number, height = size, angle = 0) {
    const i = this.mesh.count++
    this.stamp.position.set(x, y, z)
    this.stamp.scale.set(size, height, 1)
    this.stamp.rotation.z = angle
    this.stamp.updateMatrix()
    this.mesh.setMatrixAt(i, this.stamp.matrix)
    this.mesh.setColorAt(i, this.tint.copy(this.color).multiplyScalar(alpha))
  }

  update(pos: Vector3, time: number, edge: number, speed: number,
    arc: number, impact: Vector3, flash: number, low: boolean, reduced: boolean, orientation?: Quaternion) {
    this.mesh.count = 0
    this.color.setHex(edge).multiplyScalar(1.7)
    if (!reduced && !low) {
      // Follow the grip around the head, even for turns with no lateral travel.
      this.tip.set(0, -2.85, 0)
      if (orientation) this.tip.applyQuaternion(orientation)
      this.tip.add(pos)
      const intensity = Math.min(1, arc)
      const n = this.history.length
      let newer = this.tip
      let newerTime = time
      for (let i = 1; i <= n; i++) {
        const s = this.history[(this.cursor + n - i) % n]
        const age = time - s.time
        const fade = 1 - age / 0.21
        if (fade <= 0) break
        const step = Math.min(0.05, newerTime - s.time)
        newerTime = s.time
        this.glow(s.pos.x, s.pos.y, s.pos.z - 0.8, (1.2 + s.intensity + speed) * fade,
          fade * step * (2 + s.intensity * 6 + speed * 2))
        const dx = newer.x - s.tip.x
        const dy = newer.y - s.tip.y
        const span = Math.hypot(dx, dy)
        if (s.intensity > 0 && span < 5) {
          this.glow(s.tip.x + dx / 2, s.tip.y + dy / 2, s.tip.z - 0.45,
            span * 1.95 + 0.4, fade * s.intensity * 1.25, 0.6 * fade, Math.atan2(dy, dx))
        }
        newer = s.tip
      }
      if (time - this.lastStamp >= 1 / 80) {
        const sample = this.history[this.cursor]
        sample.time = this.lastStamp = time
        sample.pos.copy(pos)
        sample.tip.copy(this.tip)
        sample.intensity = intensity
        this.cursor = (this.cursor + 1) % n
      }
      for (let i = 0; i < 6 && intensity > 0; i++) {
        const a = time * 7 + i * 2.4
        const radius = 0.45 + (i % 3) * 0.29
        this.glow(this.tip.x + Math.cos(a) * radius, this.tip.y + Math.sin(a) * radius,
          this.tip.z + 0.2, 0.23 + 0.08 * Math.cos(a), intensity)
      }
    }
    if (!reduced && flash > 0) {
      const power = Math.min(1, flash)
      this.glow(impact.x, impact.y, 1.4, 3.6, power * 0.78)
      this.color.lerp(this.white, 0.72)
      this.glow(impact.x, impact.y, 1.5, 4.5, power * power, 0.48)
    }
    this.mesh.visible = this.mesh.count > 0
    this.mesh.instanceMatrix.needsUpdate = true
    this.mesh.instanceColor!.needsUpdate = true
  }
}
