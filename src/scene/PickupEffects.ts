import { Mesh, PlaneGeometry, ShaderMaterial, SphereGeometry, Vector3, type Object3D, type Scene } from 'three'
import type { RoundResult } from '../core/RoundResolver.ts'
import type { JarKind } from '../core/Lanes.ts'

const colors: Record<JarKind, number> = {
  coins: 0xffdc60, gold: 0xffad16, empty: 0xc5eeff, trap: 0xff2042,
  shield: 0x89dfff, charge: 0x38ff88, gem: 0x32ffe9, magnet: 0xff59cc,
  bomb: 0xff7221, rainbow: 0xee95ff, vault: 0xffda40, heart: 0xff669b,
}

export class PickupEffects {
  private start = -10
  private shield = false
  private center = new Vector3()
  private bubble = new Mesh(new SphereGeometry(2.28, 40, 24), new ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { pulse: { value: 0 } },
    vertexShader: `
      varying vec3 n;
      void main(){
        n = normalMatrix * normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 n;
      uniform float pulse;
      void main(){
        vec3 v = normalize(n);
        float edge = pow(1.-abs(v.z), 2.);
        float glint = 1.-smoothstep(.02,.18,length((v.xy-vec2(-.49,.68))*vec2(.76,1.6)));
        vec3 c = mix(vec3(.14,.48,1.),vec3(.8,1.,1.),edge+glint+.18*pulse);
        gl_FragColor = vec4(c,.055+edge*.98+glint*.74+.14*pulse);
        #include <colorspace_fragment>
      }`,
  }))
  private burst = new Mesh(new PlaneGeometry(6,6), new ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false,
    uniforms: { age:{value:0}, tint:{value:new Vector3()}, mode:{value:0}, strength:{value:1} },
    vertexShader: `
      varying vec2 p;
      void main(){
        p = uv*2.-1.;
        gl_Position = projectionMatrix * (modelViewMatrix*vec4(0.,0.,0.,1.)+vec4(position.xy,0.,0.));
      }`,
    fragmentShader: `
      varying vec2 p;
      uniform float age,mode,strength;
      uniform vec3 tint;
      void main(){
        float r=length(p);
        float a=atan(p.y,p.x+.00001);
        float t=mode==2.?1.-age:age;
        float spikes=pow(abs(cos(a*6.+t*2.)),12.);
        float d=r-(.14+.64*t);
        if(mode==1.) d+=.09*abs(sin(a*7.));
        float wave=1.-smoothstep(.012,.055,abs(d));
        float rays=spikes*(1.-smoothstep(.02,.21,abs(d-.05)));
        vec3 c=mode==3.?.54+.46*cos(a+age*5.+vec3(0.,2.,4.)):tint;
        gl_FragColor=vec4(mix(c,vec3(1.),.4*rays),max(wave*.79,rays)*(1.-age)*strength);
        #include <colorspace_fragment>
      }`,
  }))

  constructor(scene: Scene) {
    this.bubble.renderOrder = 6
    this.burst.renderOrder = 7
    scene.add(this.bubble, this.burst)
    this.reset(false)
  }

  reset(shield: boolean) {
    this.start = -10
    this.bubble.visible = this.shield = shield
    this.burst.visible = false
  }

  hit(result: RoundResult, time: number) {
    this.shield = !!result.shielded
    const kind = result.blockedTrap ? 'shield' : result.lastKind
    if (!kind || kind === 'empty') return
    this.start = time
    const u = this.burst.material.uniforms
    const rgb = colors[kind]
    u.tint.value.set(rgb >> 16, (rgb >> 8) & 255, rgb & 255).multiplyScalar(1/255)
    u.mode.value = kind === 'trap' || kind === 'bomb' ? 1 :
      kind === 'magnet' || kind === 'charge' ? 2 : kind === 'rainbow' ? 3 : 0
    u.strength.value = kind === 'coins' ? .42 : 1
  }

  update(hammer: Object3D, time: number, reduced: boolean) {
    const age = (time-this.start)/.44
    this.bubble.visible = this.shield
    this.burst.visible = age < 1
    if (!this.shield && !this.burst.visible) return
    this.center.set(0,-1.16,0).multiplyScalar(hammer.scale.x).applyQuaternion(hammer.quaternion).add(hammer.position)
    this.bubble.position.copy(this.center)
    this.bubble.scale.copy(hammer.scale)
    this.bubble.material.uniforms.pulse.value = reduced ? 0 : Math.max(0,1-age)
    this.burst.position.copy(this.center)
    this.burst.material.uniforms.age.value = reduced ? .65 : age
  }
}
