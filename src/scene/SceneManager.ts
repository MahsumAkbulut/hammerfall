import {
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  OrthographicCamera,
  RingGeometry,
  Scene,
  WebGLRenderer,
} from 'three'
import { gsap } from 'gsap'
import { createHammer, impactColor } from './Hammer'
import { HammerEvolution, releaseHammer } from './HammerEvolution'
import { GlassCourse, BOX_SPACING, LANE_SPACING } from './GlassCourse'
import { drawLandscape, scrollLandscape, swingTravel } from './Landscape'
import { flightTime } from '../config/worldLevels'
import { FinishPlatform } from './FinishPlatform'
import { Landing } from './Landing'
import { jarLayout } from '../core/Lanes'
import { stats, worlds, tierIndex, type SaveData, type RoundResult } from '../core/GameState'

const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const ease = gsap.parseEase('power2.in')
const accelerate = gsap.parseEase('power1.in')
const smooth = gsap.parseEase('sine.inOut')
const firstImpact = 1.22

export class SceneManager {
  private sky = document.querySelector<HTMLCanvasElement>('#sky')!
  private landscapeLevel = 0
  private scene = new Scene()
  private renderer = new WebGLRenderer({
    canvas: document.querySelector('#play')!,
    alpha: true,
    antialias: true,
  })
  private camera = new OrthographicCamera(-5, 5, 5, -5, 0.1, 80)
  private course = new GlassCourse(this.scene)
  private podium = new FinishPlatform()
  private arrival = 0
  private hammer = createHammer()
  private transformation?: HammerEvolution
  private ripple = new Mesh(
    new RingGeometry(0.94, 1, 48),
    new MeshBasicMaterial({ transparent: true, depthWrite: false }),
  )
  private tier = 0
  private time = 0
  private low = false
  private shake = 0
  private motion?: {
    elapsed: number
    hits: number
    lane: number
    nextImpact: number
    stoppedAt?: number
    landing?: Landing
    critical: boolean
    onLand: () => void
    flip?: { from: number; start: number; duration: number }
    onImpact: (index: number, lane: number, offset: number) => RoundResult
    done?: () => void
  }
  private last = 0
  private frame = 0
  private center = 0
  private start = 3.25
  private idleScale = 1
  private dirty = true

  constructor(private readonly covered: () => boolean) {
    const key = new DirectionalLight(0xffedd3, 2.1)
    key.position.set(-4, 7, 5)
    const rim = new DirectionalLight(0xffd68f, 2.6)
    rim.position.set(2, 4, -5)
    this.scene.add(this.hammer, new HemisphereLight(0xfff6ff, 0xbb99e0, 1.9), key, rim)
    this.ripple.rotation.x = -Math.PI / 2
    this.scene.add(this.ripple, this.podium)
    this.camera.rotation.x = -0.24
    this.resize()
    window.addEventListener('resize', () => {
      this.resize()
      drawLandscape(this.sky, this.landscapeLevel, this.low)
    })
    this.pause(document.hidden)
  }

  resize = () => {
    this.dirty = true
    const w = innerWidth,
      h = innerHeight
    const height = Math.max(12.8, (12.05 * h) / w)
    const width = (height * w) / h
    this.center = height * (h < 530 && w > h ? 0.015 : -0.034)
    this.start = height * 0.235
    this.idleScale = Math.min(1.56, height / 12.4)
    this.course.setSpacing(Math.max(BOX_SPACING, height * 0.53))
    Object.assign(this.camera, {
      left: -width / 2,
      right: width / 2,
      top: height / 2,
      bottom: -height / 2,
    })
    this.camera.updateProjectionMatrix()
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, this.low ? 1 : 1.5))
    this.renderer.setSize(w, h, false)
  }

  reset(save: SaveData, arriving = false) {
    this.arrival = arriving && !reduced.matches ? 0.56 : 0
    this.dirty = true
    this.shake = 0
    const tier = tierIndex(save.powerLevel)
    if (this.tier !== tier) {
      releaseHammer(this.hammer)
      this.hammer = createHammer(tier)
      this.scene.add(this.hammer)
      this.tier = tier
    }
    if (this.low !== save.lowGraphics) {
      this.low = save.lowGraphics
      this.resize()
      this.landscapeLevel = 0
    }
    const world = worlds[save.currentWorldLevel - 1]
    if (this.landscapeLevel !== world.level) {
      this.landscapeLevel = world.level
      drawLandscape(this.sky, world.level, this.low)
    }
    this.course.reset(
      world.level,
      world.checkpoints.filter((c) => save.claimedCheckpointIds.includes(c.id)).map((c) => c.depth),
      world.checkpoints.map((c) => c.depth),
      jarLayout(save),
    )
    this.course.setPower(stats(save).power, false, false)
    // Present the new course immediately, including before the first animation frame.
    if (!document.hidden) this.draw(performance.now(), 0)
  }

  evolve(tier: number, power: number, done: () => void) {
    this.course.setPower(power, false, false)
    this.transformation = new HammerEvolution(this.hammer, tier, done)
  }

  play(
    power: number,
    critical: boolean,
    onImpact: (index: number, lane: number, offset: number) => RoundResult,
    onLand: () => void,
    done: () => void,
  ) {
    this.arrival = 0
    this.course.setPower(power, false, critical)
    this.ripple.material.color.setHex(critical ? 0xff5486 : impactColor(this.tier))
    this.motion = {
      nextImpact: firstImpact,
      elapsed: 0,
      hits: 0,
      lane: 0,
      onImpact,
      critical,
      onLand,
      done,
    }
  }

  move(direction: -1 | 1) {
    const m = this.motion
    if (!m || !m.done || m.stoppedAt !== undefined) return m?.lane ?? 0
    const next = m.lane + direction
    if (Math.abs(next) > 1) return m.lane
    const timeLeft = m.nextImpact - m.elapsed
    const from = this.lanePosition(m)
    m.flip = { from, start: m.elapsed, duration: Math.max(0.001, Math.min(0.36, timeLeft)) }
    m.lane = next
    return next
  }

  private lanePosition(m: NonNullable<SceneManager['motion']>) {
    if (!m.flip) return m.lane
    const progress = Math.min(1, (m.elapsed - m.flip.start) / m.flip.duration)
    return m.flip.from + (m.lane - m.flip.from) * smooth(progress)
  }

  pause(paused: boolean) {
    cancelAnimationFrame(this.frame)
    this.last = 0
    if (!paused) this.frame = requestAnimationFrame(this.tick)
  }

  private tick = (now: number) => {
    this.frame = requestAnimationFrame(this.tick)
    if (
      !this.arrival &&
      !this.transformation &&
      !this.dirty &&
      (this.motion ? !this.motion.done : reduced.matches || this.covered())
    )
      return
    if ((this.low || (!this.motion && !this.transformation && !this.arrival)) && now - this.last < 31)
      return
    this.dirty = false
    const dt = this.last ? Math.min(0.06, (now - this.last) / 1000) : 0
    this.last = now
    this.draw(now, dt)
  }

  private draw(now: number, dt: number) {
    this.time += dt
    const idle = reduced.matches ? 0 : Math.sin(this.time * 2)
    const motion = this.motion
    // The depth value follows row coordinates and stays independent of screen size.
    let depth = 0
    let descent = 0
    let y = this.start + 0.085 * idle
    let turn = 1.21 + 0.025 * idle
    const spacing = this.course.spacing
    // On wide displays the fixed minimum gap is proportionally larger.
    const follow = motion ? smooth(Math.min(1, (motion.elapsed + dt) / firstImpact)) : 0
    let finish = 0
    let landed = -1
    let zoom = 1 - follow * Math.max(0, 1 - (this.camera.top * 0.965) / spacing)
    this.arrival = Math.max(0, this.arrival - dt)
    const arriving = smooth(this.arrival / 0.56)
    zoom *= 1 - 0.14 * arriving
    if (motion?.critical && !reduced.matches) {
      const pulse = Math.min(1, Math.max(0, (motion.elapsed + dt - firstImpact + 0.15) / 0.42))
      zoom *= 1 + 0.065 * Math.sin(pulse * Math.PI)
    }
    if (zoom !== this.camera.zoom) {
      this.camera.zoom = zoom
      this.camera.updateProjectionMatrix()
    }
    let scale = this.idleScale
    let x = (this.camera.right < 7.7 ? -1.15 : -0.72) * scale
    let yaw = -0.39
    let z = 0
    if (motion) {
      motion.elapsed += dt
      const wind = Math.min(1, motion.elapsed / 0.58)
      const swing = ease(Math.min(1, Math.max(0, (motion.elapsed - 0.58) / (firstImpact - 0.58))))
      if (motion.stoppedAt === undefined && motion.elapsed >= motion.nextImpact) {
        const row = motion.hits
        const hitX = motion.lane * LANE_SPACING
        this.ripple.position.set(hitX, 0.7 - row * spacing, 0)
        const result = motion.onImpact(row, motion.lane, (hitX * zoom) / (this.camera.right * 2))
        if (result.broken > row) {
          this.course.breakBox(row, motion.lane, result.blockedTrap)
          this.course.setPower(result.remaining, !!result.shielded, motion.critical)
          motion.hits++
        } else this.course.crackBox(row, motion.lane)
        if (result.completed || result.broken === row) {
          motion.stoppedAt = motion.nextImpact
          if (result.completed) motion.landing = new Landing(reduced.matches)
        } else motion.nextImpact += flightTime(this.landscapeLevel, row)
        this.shake = motion.critical ? 1.28 : 0.78
      }
      const stoppedFor = motion.stoppedAt === undefined ? -1 : motion.elapsed - motion.stoppedAt
      const flight = motion.landing?.sample(stoppedFor)
      if (flight) {
        finish = flight.progress
        landed = flight.after
        if (flight.impact) {
          this.shake = 1.52
          this.ripple.position.set(0, 0.71 - motion.hits * spacing, 0)
          this.ripple.material.color.setHex(0xffdf46)
          motion.onLand()
        }
      }
      let travel = motion.hits
      if (flight) travel = motion.hits - 1 + flight.progress
      else if (motion.stoppedAt === undefined && motion.hits > 0) {
        const duration = flightTime(this.landscapeLevel, motion.hits - 1)
        travel -= (motion.nextImpact - motion.elapsed) / duration
      }
      depth = travel
      descent = travel + swingTravel * swing
      const lift = reduced.matches ? 0 : Math.sin((wind * Math.PI) / 2)
      const bounce = reduced.matches ? 0 : 0.22 * Math.sin((travel % 1) * Math.PI)
      y =
        (this.start + 0.48 * lift) * (1 - swing) +
        1.875 * swing +
        bounce -
        spacing * (travel + 0.28 * (accelerate(travel % 1) - (travel % 1)))
      const lane = this.lanePosition(motion) * (1 - smooth(finish))
      const tuck = Math.min(1, motion.elapsed / 0.45)
      scale += (1 - scale) * tuck
      x = x * (1 - tuck) + lane * LANE_SPACING
      yaw -= Math.max(0, lane) * 0.85
      turn = (1.21 - 0.38 * lift) * (1 - swing) + (Math.PI / 2) * swing - bounce * 0.62
      if (motion.flip) {
        const flip = motion.flip
        const progress = Math.min(1, (motion.elapsed - flip.start) / flip.duration)
        if (!reduced.matches && flip.duration > 0.18) {
          turn += Math.sign(flip.from - motion.lane) * Math.PI * 2 * smooth(progress)
          z = 2.3 * Math.sin(progress * Math.PI)
          y += 0.55 * Math.sin(progress * Math.PI)
        }
        if (progress >= 1) motion.flip = undefined
      }
      if (flight && !reduced.matches) {
        turn -= 0.45 * Math.sin(Math.PI * finish)
        if (landed > 0) y += Math.abs(Math.sin(landed * 12)) * 0.28 * Math.exp(-landed * 6)
      } else if (!flight && stoppedFor >= 0 && !reduced.matches) {
        const recoil = Math.abs(Math.sin(stoppedFor * 7.5)) * Math.exp(-stoppedFor * 3)
        y += recoil * 1.7
        turn += recoil * 0.7
      }
      if ((flight ? flight.finished : stoppedFor >= 0.88) && motion.done) {
        const done = motion.done
        motion.done = undefined
        done()
      }
    }
    this.shake = Math.max(0, this.shake - dt * 5)
    this.ripple.visible = this.shake > 0 && !reduced.matches
    this.ripple.scale.setScalar(0.6 + (1 - this.shake) * 2.15)
    this.ripple.material.opacity = Math.min(1, this.shake)
    this.hammer.scale.setScalar(scale)
    this.hammer.rotation.set(0.04, yaw, turn, 'YXZ')
    this.hammer.position.set(x, y, z)
    const transformation = this.transformation
    if (transformation?.update(dt, reduced.matches)) {
      this.hammer = transformation.next
      this.tier = transformation.tier
      this.transformation = undefined
      transformation.done()
    }
    // Keep the approaching row visible while leaving the hammer below the power bar.
    const lookAhead = (this.center + this.camera.top * 0.254) * (1 - smooth(finish))
    const liftIn = this.camera.top * 0.67 * arriving
    this.podium.update(
      depth,
      worlds[this.landscapeLevel - 1].boxes,
      spacing,
      this.time,
      landed,
      this.low,
      reduced.matches,
    )
    this.camera.position.set(
      reduced.matches ? 0 : 0.09 * this.shake * Math.sin(now * 0.085),
      this.center + 3 - depth * spacing - follow * lookAhead - liftIn,
      12.25,
    )
    this.course.update(dt, depth, this.low || reduced.matches)
    scrollLandscape(descent + arriving * 0.84)
    this.renderer.render(this.scene, this.camera)
  }

  rewind() {
    this.motion = undefined
  }
}
