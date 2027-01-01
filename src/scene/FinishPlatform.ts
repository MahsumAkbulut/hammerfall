import {
  AdditiveBlending,
  BoxGeometry,
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PlaneGeometry,
  ShaderMaterial,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

// Merge the ribbons, gold trim, flags and checkerboard into one lit vertex buffer.
function podium() {
  const points: number[] = []
  const colors: number[] = []
  const ink = 0x191638,
    gold = 0xffb218,
    white = 0xfff9d4
  const tint = new Color()
  function part(geometry: BufferGeometry, color: number) {
    const pos = geometry.getAttribute('position')
    const normal = geometry.getAttribute('normal')
    tint.setHex(color)
    for (let i = 0; i < (geometry.index?.count ?? pos.count); i++) {
      const v = geometry.index?.getX(i) ?? i
      const light = 0.71 + 0.42 * normal.getY(v) - 0.24 * normal.getX(v) + 0.2 * normal.getZ(v)
      points.push(pos.getX(v), pos.getY(v), pos.getZ(v))
      colors.push(tint.r * light, tint.g * light, tint.b * light)
    }
    geometry.dispose()
  }
  function slab(w: number, h: number, d: number, y: number, color: number, x = 0, z = 0, angle = 0) {
    const geo = new RoundedBoxGeometry(w, h, d, 1, 0.09)
    part(geo.rotateZ(angle).translate(x, y, z), color)
  }
  slab(8.4, 0.36, 2.7, -1.32, ink)
  slab(9.3, 0.28, 3, -1.13, gold)
  slab(10.35, 0.83, 3.18, -0.64, ink)
  slab(10.68, 0.31, 3.54, -0.155, gold)
  slab(2.45, 0.04, 2.1, 0, 0xffdb59)
  slab(1.9, 0.045, 1.7, 0, 0xff9616)
  slab(10.5, 0.072, 0.06, -0.085, white, 0, 1.78)
  for (let x = 0; x < 28; x++) {
    for (let row = 0; row < 2; row++) {
      if ((x + row) % 2) continue
      part(
        new BoxGeometry(0.35, 0.35, 0.01).translate((x - 13.5) * 0.35, -0.477 - row * 0.35, 1.6),
        white,
      )
    }
  }
  for (const side of [-1, 1]) {
    const x = 4.9 * side
    for (let i = 0; i < 3; i++) {
      const stripe = side * (1.8 + 0.7 * i)
      slab(0.18, 0.025, 3.15, 0, 0xffe367, stripe)
    }
    slab(0.13, 3.85, 0.13, 1.9, gold, x, -1.28)
    slab(0.31, 0.31, 0.31, 3.87, white, x, -1.28, Math.PI / 4)
    slab(0.42, 0.6, 0.42, 0.25, gold, x, -1.28)
    slab(0.54, 0.54, 3.35, -0.63, gold, x, 0)
    slab(3.05, 0.08, 0.09, -1.32, 0x7bffff, side * 2.37, 1.36)
    // A rippled sheet with continuous folds across the checked squares.
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 6; i++) {
        const patch = new PlaneGeometry(0.365, 0.365, 3, 1)
        const vertices = patch.getAttribute('position')
        for (let k = 0; k < vertices.count; k++) {
          const u = (i + 0.5) * 0.365 + vertices.getX(k)
          const wave = Math.sin(3.2 * u)
          vertices.setXYZ(
            k,
            x - side * u,
            3.73 - (j + 0.5) * 0.365 + vertices.getY(k) + 0.12 * wave,
            -1.28 + 0.27 * wave,
          )
        }
        patch.computeVertexNormals()
        part(patch, (i + j) % 2 ? ink : 0xffffff)
      }
  }
  for (const [size, z, color] of [
    [1.48, 1.72, gold],
    [1.19, 1.85, ink],
    [0.72, 1.98, 0xffbe18],
    [0.43, 2.1, white],
  ]) {
    slab(size, size, 0.22, -0.68, color, 0, z, Math.PI / 4)
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(points, 3))
  geo.setAttribute('color', new Float32BufferAttribute(colors, 3))
  return new Mesh(geo, new MeshBasicMaterial({ vertexColors: true, side: DoubleSide }))
}

function radiance() {
  return new Mesh(
    new PlaneGeometry(18, 18),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { time: { value: 0 }, burst: { value: -1 } },
      vertexShader: `
      varying vec2 p;
      void main(){
        p = uv*2.-1.;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      varying vec2 p;
      uniform float time, burst;
      void main() {
        float r=length(p);
        float a=atan(p.y,p.x);
        float rays=pow(abs(sin(a*9.+time*.7)),9.);
        float glow=(1.-smoothstep(.04,.78,r))*(.28+.25*rays);
        float wave=0.;
        if(burst>=0.){
          float d = r - burst*.94;
          wave = (1.-smoothstep(.0,.052,abs(d))) + (1.-smoothstep(.0,.024,abs(d+.18)));
          wave = (wave+(1.-r)*(.6+rays))*max(0.,1.-burst);
        }
        gl_FragColor=vec4(1.,.69,.16,glow+wave);
      }`,
    }),
  )
}

const palette = [0xffdb33, 0xff5b90, 0xfffbb1, 0x12e7ff, 0x94ff59, 0xff8c12]
const capacity = 84

export class FinishPlatform extends Group {
  private halo = radiance()
  private scraps = new InstancedMesh(
    new PlaneGeometry(1, 1),
    new MeshBasicMaterial({ side: DoubleSide }),
    capacity,
  )
  private stamp = new Object3D()
  constructor() {
    super()
    this.visible = false
    this.halo.position.set(0, 0.38, -2)
    this.halo.rotation.x = -0.24
    this.scraps.frustumCulled = false
    for (let i = 0; i < capacity; i++) this.scraps.setColorAt(i, new Color(palette[i % palette.length]))
    this.scraps.count = 0
    this.add(podium(), this.halo, this.scraps)
  }

  update(
    depth: number,
    rows: number,
    spacing: number,
    time: number,
    after: number,
    low: boolean,
    reduced: boolean,
  ) {
    this.visible = depth >= rows - 2
    if (!this.visible) {
      this.scraps.count = 0
      return
    }
    this.position.y = 0.7 - rows * spacing
    this.halo.material.uniforms.time.value = reduced ? 0 : time
    this.halo.material.uniforms.burst.value = reduced ? -1 : after / 0.69
    const count = reduced || after < 0 || after >= 0.68 ? 0 : low ? 30 : capacity
    this.scraps.count = count
    if (!count) return
    for (let i = 0; i < count; i++) {
      const side = i % 2 ? -1 : 1
      const speed = 7 + ((i * 31) % 85) * 0.1
      const x = side * (4.3 - after * ((i * 17) % 107) * 0.1)
      const y = after * (speed - after * 12)
      this.stamp.position.set(x, y, 0.7 + Math.cos(i * 7) * 1.7)
      this.stamp.rotation.set(i + after * 11, after * 5, i + after * speed)
      this.stamp.scale.set(0.13, 0.24, 1).multiplyScalar(Math.min(1, 5 * (0.68 - after)))
      this.stamp.updateMatrix()
      this.scraps.setMatrixAt(i, this.stamp.matrix)
    }
    this.scraps.instanceMatrix.needsUpdate = true
  }
}
