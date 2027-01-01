import { AdditiveBlending, Group, Mesh, MeshPhongMaterial, PlaneGeometry, ShaderMaterial } from 'three'
import { createHammer } from './Hammer.ts'

// Both meshes use the same cutting plane in hammer-local space, even while rotating.
function sweep(group: Group, edge: { value: number }, side: number) {
  group.traverse((child) => {
    if (!(child instanceof Mesh) || !(child.material instanceof MeshPhongMaterial)) return
    const material = child.material
    material.onBeforeCompile = (shader) => {
      shader.uniforms.edgeHeight = edge
      shader.uniforms.sweepSide = { value: side }
      shader.vertexShader =
        'varying float hammerHeight;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nhammerHeight=position.y+.085*position.x;',
        )
      shader.fragmentShader =
        'varying float hammerHeight; uniform float edgeHeight, sweepSide;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
        float d=hammerHeight-edgeHeight;
        if(d*sweepSide<0.) discard;
        float edge=1.-smoothstep(.025,.22,abs(d));
        outgoingLight=mix(outgoingLight,vec3(2.,1.35,.35),edge);
        #include <opaque_fragment>
      `,
        )
    }
    material.needsUpdate = true
  })
}

export function releaseHammer(group: Group) {
  group.removeFromParent()
  group.traverse((child) => {
    if (child instanceof Mesh) {
      child.geometry.dispose()
      child.material.dispose()
    }
  })
}

export class HammerEvolution {
  readonly next: Group
  readonly tier: number
  readonly done: () => void
  private old: Group
  private elapsed = 0
  private edge = { value: -3.7 }
  private light = new Mesh(
    new PlaneGeometry(6.6, 6.6),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { progress: { value: 0 } },
      vertexShader: `
      varying vec2 point;
      void main(){
        point=uv*2.-1.;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      varying vec2 point;
      uniform float progress;
      void main(){
        float r=length(point);
        float a=atan(point.y,point.x)+progress*.65;
        float rays=pow(abs(sin(7.*a)),12.)*.65+pow(abs(cos(11.*a)),22.)*.35;
        float glow=(1.-smoothstep(.15,.97,r))*(.6+rays);
        float t=clamp((progress-.45)*2.,0.,1.);
        float ring=(1.-smoothstep(.0,.022,abs(r-.22-.71*t)))*sin(t*3.14159);
        gl_FragColor=vec4(1.,.76,.32,(glow+ring)*sin(progress*3.14159));
      }`,
    }),
  )

  constructor(old: Group, tier: number, done: () => void, nextWings?: Mesh) {
    this.old = old
    this.tier = tier
    this.done = done
    this.next = createHammer(tier)
    if (nextWings) this.next.add(nextWings)
    sweep(old, this.edge, 1)
    sweep(this.next, this.edge, -1)
    old.parent!.add(this.next, this.light)
  }

  // SceneManager restores the idle pose each frame. Apply only this frame's offsets.
  update(dt: number, reduced: boolean) {
    this.elapsed += dt
    const p = Math.min(1, this.elapsed / (reduced ? 0.42 : 1.4))
    const reveal = Math.max(0, Math.min(1, (p - 0.1) / 0.72))
    this.edge.value = -3.7 + 5 * reveal
    const lift = Math.sin(Math.PI * p)
    if (!reduced) {
      this.old.rotation.y += Math.PI * 2 * p * p * (3 - 2 * p)
      this.old.rotation.z += 0.22 * lift
      this.old.scale.multiplyScalar(1 + 0.12 * lift)
      this.old.position.y += 0.22 * lift
    }
    this.next.position.copy(this.old.position)
    this.next.rotation.copy(this.old.rotation)
    this.next.scale.copy(this.old.scale)
    this.light.visible = !reduced
    this.light.position.copy(this.old.position)
    this.light.position.z -= 1.75
    this.light.rotation.x = -0.24
    this.light.scale.copy(this.old.scale)
    this.light.material.uniforms.progress.value = p
    if (p < 1) return false
    releaseHammer(this.old)
    // Return to the stock shader once the sweep is complete.
    this.next.traverse((child) => {
      if (child instanceof Mesh) {
        const transitionMaterial = child.material
        child.material = transitionMaterial.clone()
        transitionMaterial.dispose()
      }
    })
    this.light.removeFromParent()
    this.light.geometry.dispose()
    this.light.material.dispose()
    return true
  }
}
