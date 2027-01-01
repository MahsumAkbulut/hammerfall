import { PickupEffects } from './PickupEffects.ts'
import { pairColors } from "../config/balance"
import { createWings } from './Wings'
import { planSteer, sampleSteer } from './Flip'
import { Energy } from './Energy'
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
  private pickups = new PickupEffects(this.scene)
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
  private energy = new Energy()
  private tier = 0
  private get trailColor() {
    return pairColors[this.tier + "-" + this.wingKey] ?? impactColor(this.tier)
  }
  private time = 0
  private low = false
  private slowFrames = 0
  private resolutionCap = 1.5
  private shake = 0
  private motion?: {
    elapsed: number
    hits: number
    lane: number
    interval: number
    nextImpact: number
    stoppedAt?: number
    landing?: Landing
    onLand: () => void
    flip?: ReturnType<typeof planSteer>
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
    this.hammer.add(this.wings)
    this.scene.add(this.hammer, new HemisphereLight(0xfff6ff, 0xbb99e0, 1.9), key, rim)
    this.ripple.rotation.x = -Math.PI / 2
    this.scene.add(this.energy.mesh, this.ripple, this.podium)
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
    this.setSpacing(height)
    Object.assign(this.camera, {
      left: -width / 2,
      right: width / 2,
      top: height / 2,
      bottom: -height / 2,
    })
    this.camera.updateProjectionMatrix()
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, this.low ? 1 : this.resolutionCap))
    this.renderer.setSize(w, h, false)
  }

  private setSpacing(height: number) {
    const interval = flightTime(this.landscapeLevel || 1, 0)
    this.course.setSpacing(Math.max(BOX_SPACING, height * 0.53) * (1 + (0.9 - interval) * 0.32))
  }

  private wings = createWings(1)
  private wingKey = 0

  reset(save: SaveData, arriving = false) {
    this.arrival = arriving && !reduced.matches ? 0.56 : 0
    this.dirty = true
    this.shake = 0
    const tier = tierIndex(save.powerLevel)
    if (this.tier !== tier) {
      this.wings.removeFromParent()
      releaseHammer(this.hammer)
      this.hammer = createHammer(tier)
      this.hammer.add(this.wings)
      this.scene.add(this.hammer)
      this.tier = tier
    }
    const wingKey = tierIndex(save.wingsLevel)
    if (this.wingKey !== wingKey) {
      this.wings.removeFromParent()
      this.wings.geometry.dispose()
      this.wings.material.dispose()
      this.wings = createWings(save.wingsLevel)
      this.hammer.add(this.wings)
      this.wingKey = wingKey
    }
    if (this.low !== save.lowGraphics) {
      this.low = save.lowGraphics
      this.resize()
      this.landscapeLevel = 0
    }
    const world = worlds[save.currentWorldLevel - 1]
    if (this.landscapeLevel !== world.level) {
      this.landscapeLevel = world.level
      this.setSpacing(this.camera.top * 2)
      drawLandscape(this.sky, world.level, this.low)
    }
    this.course.reset(
      world.level,
      world.checkpoints.filter((c) => save.claimedCheckpointIds.includes(c.id)).map((c) => c.depth),
      world.checkpoints.map((c) => c.depth),
      jarLayout(save),
    )
    this.course.setPower(stats(save).power, false)
    // Present the new course immediately, including before the first animation frame.
    if (!document.hidden) this.draw(0)
  }

  evolve(tier: number, wingsLevel: number, power: number, done: () => void) {
    this.course.setPower(power, false)
    // The outgoing wings are disposed with the old hammer after the sweep.
    this.wingKey = tierIndex(wingsLevel)
    this.wings = createWings(wingsLevel)
    this.transformation = new HammerEvolution(this.hammer, tier, done, this.wings)
  }

  play(
    power: number,
    onImpact: (index: number, lane: number, offset: number) => RoundResult,
    onLand: () => void,
    done: () => void,
    shield = false,
  ) {
    this.arrival = 0
    this.pickups.reset(shield)
    this.course.setPower(power, false)
    this.ripple.material.color.setHex(this.trailColor)
    this.motion = {
      interval: firstImpact,
      nextImpact: firstImpact,
      elapsed: 0,
      hits: 0,
      lane: 0,
      onImpact,
      onLand,
      done,
    }
  }

  resumeStrike(done: () => void) {
    const m = this.motion
    if (!m || m.stoppedAt === undefined || m.landing) return
    m.done = done
    this.pickups.reset(true)
    m.stoppedAt = undefined
    m.flip = undefined
    m.interval = 1
    m.nextImpact = m.elapsed + m.interval
  }

  move(direction: -1 | 1) {
    const m = this.motion
    if (!m || !m.done || m.stoppedAt !== undefined) return m?.lane ?? 0
    const next = m.lane + direction
    if (Math.abs(next) > 1) return m.lane
    const timeLeft = m.nextImpact - m.elapsed
    const from = m.flip ? sampleSteer(m.flip, m.elapsed) : { lane: m.lane, roll: 0, arc: 0 }
    m.flip = planSteer(from, next, direction, m.elapsed, timeLeft)
    m.lane = next
    return next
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
    const dt = this.last ? Math.min(0.12, (now - this.last) / 1000) : 0
    // Limit work on sustained slow devices without changing the simulation or sky cache.
    if (this.motion?.done && !this.low && this.resolutionCap > 0.75) {
      this.slowFrames = dt > 0.026 ? this.slowFrames + 1 : Math.max(0, this.slowFrames - 1)
      if (this.slowFrames >= 30) {
        this.slowFrames = 0
        this.resolutionCap = Math.max(0.75, Math.min(devicePixelRatio, this.resolutionCap) * 0.75)
        this.renderer.setPixelRatio(this.resolutionCap)
      }
    }
    this.last = now
    this.draw(dt)
  }

  private draw(dt: number) {
    this.time += dt
    this.shake = Math.max(0, this.shake - dt * 5.8)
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
    if (zoom !== this.camera.zoom) {
      this.camera.zoom = zoom
      this.camera.updateProjectionMatrix()
    }
    let scale = this.idleScale
    let x = (this.camera.right < 7.7 ? -1.15 : -0.72) * scale
    let yaw = -0.39
    let z = 0
    let arc = 0
    let speed = 0
    if (motion) {
      motion.elapsed += dt
      const wind = Math.min(1, motion.elapsed / 0.58)
      const swing = ease(Math.min(1, Math.max(0, (motion.elapsed - 0.58) / (firstImpact - 0.58))))
      const contact = motion.stoppedAt === undefined && motion.elapsed >= motion.nextImpact
      if (contact) {
        const row = motion.hits
        const hitX = motion.lane * LANE_SPACING
        this.ripple.position.set(hitX, 0.7 - row * spacing, 0)
        const result = motion.onImpact(row, motion.lane, (hitX * zoom) / (this.camera.right * 2))
        if (result.broken > row) {
          this.course.setPower(result.remaining, result.combo >= 1.75)
          this.pickups.hit(result, this.time)
          this.course.breakBox(row, motion.lane, result.blockedTrap)
          motion.hits++
        } else this.course.crackBox(row, motion.lane)
        if (result.completed || result.broken === row) {
          motion.stoppedAt = motion.nextImpact
          if (result.completed) motion.landing = new Landing(reduced.matches)
        } else {
          motion.interval = flightTime(this.landscapeLevel, row)
          motion.nextImpact += motion.interval
        }
        const rebound = motion.flip?.rebound
        motion.flip = rebound
          ? planSteer({ lane: motion.lane, roll: 0, arc: 0 }, motion.lane, rebound,
              motion.elapsed, motion.stoppedAt === undefined ? motion.nextImpact - motion.elapsed : 0.48)
          : undefined
        this.shake = result.completed ? 1.06 : result.broken === row ? 0.64 : 0.88
      }
      const stoppedFor = motion.stoppedAt === undefined ? -1 : contact ? 0 : motion.elapsed - motion.stoppedAt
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
      // Draw the exact contact pose even when a frame straddles the collision.
      if (contact && motion.stoppedAt === undefined) travel = motion.hits - 1
      else if (flight) travel = motion.hits - 1 + flight.progress
      else if (motion.stoppedAt === undefined && motion.hits > 0) {
        const duration = motion.interval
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
      const pose = motion.flip && sampleSteer(motion.flip, motion.elapsed)
      const lane = (pose?.lane ?? motion.lane) * (1 - smooth(finish))
      if (motion.hits && motion.stoppedAt === undefined)
        speed = 0.54 / motion.interval
      else if (!motion.hits) speed = swing * 0.6
      const tuck = Math.min(1, motion.elapsed / 0.45)
      scale += (1 - scale) * tuck
      x = x * (1 - tuck) + lane * LANE_SPACING
      yaw -= Math.max(0, lane) * 0.85
      turn = (1.21 - 0.38 * lift) * (1 - swing) + (Math.PI / 2) * swing - bounce * 0.62
      if (motion.flip && pose) {
        if (!reduced.matches) {
          arc = pose.arc
          turn += pose.roll
          // Open the silhouette toward the camera, especially on the right.
          const bank = Math.min(1, arc)
          yaw *= 1 - 0.88 * bank
          z = 1.35 * arc
          // Leave space for the grip below the HUD during the opening swing.
          y += 0.94 * arc - (1 - swing) * bank * Math.min(3.2, this.camera.top * 0.26)
          const margin = Math.max(0, 7.5 - this.camera.right / zoom)
          x -= lane * margin * bank * 0.78
          scale *= 1 + 0.07 * arc
        }
        if (!motion.flip.rebound && motion.elapsed >= motion.flip.start + motion.flip.duration) motion.flip = undefined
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
    const kick = reduced.matches ? 0 : Math.min(1, this.shake) ** 2
    this.camera.position.set(
      0.085 * kick * Math.sin(32 * this.shake),
      this.center + 3 - depth * spacing - follow * lookAhead - liftIn + 0.12 * kick * Math.cos(21 * this.shake),
      12.25,
    )
    this.course.update(dt, depth, this.low || reduced.matches)
    if (motion) this.energy.update(this.hammer.position, this.time, this.trailColor,
      speed, arc, this.ripple.position, this.shake, this.low, reduced.matches, this.hammer.quaternion)
    scrollLandscape(descent + arriving * 0.84, speed)
    this.pickups.update(this.hammer, this.time, reduced.matches)
    this.renderer.render(this.scene, this.camera)
  }

  rewind() {
    this.pickups.reset(false)
    this.energy.reset()
    this.motion = undefined
  }
}
