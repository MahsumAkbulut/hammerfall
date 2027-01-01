const tau = Math.PI * 2
const clamp = (p: number) => Math.min(1, Math.max(0, p))
const ease = (p: number) => p * p * (3 - 2 * p)

export interface Pose {
  lane: number
  roll: number
  arc: number
}

export function planFlip(from: Pose, target: number, direction: number, start: number, timeLeft: number) {
  const reach = clamp(Math.abs(target - from.lane) - 1)
  const available = Math.max(0, timeLeft)
  const duration = Math.min(available * 0.92, 0.42 + reach * 0.105)
  const slide = Math.min(duration, 0.31 + reach * 0.15)
  // Retarget from the visible angle. Avoid adding an extra revolution for
  // tiny rounding errors or for a turn that has barely started.
  const turns = -direction * from.roll / tau
  const end = -direction * Math.ceil(turns + 0.78) * tau
  return { from, target, start, duration, slide, end, reach }
}

export function sampleFlip(flip: ReturnType<typeof planFlip>, time: number): Pose {
  const { from, target, start, duration, slide, reach, end } = flip
  const age = time - start
  if (age >= duration) return { lane: target, roll: end, arc: 0 }
  if (age <= 0) return from
  const p = age / duration
  const travel = ease(clamp(age / slide))
  const rotation = ease(clamp(p / 0.94))
  const peak = 1 + reach * 0.65
  const arc = p < 0.5
    ? from.arc + (peak - from.arc) * ease(p * 2)
    : peak * ease(2 - p * 2)
  return {
    lane: from.lane + (target - from.lane) * travel,
    roll: from.roll + (end - from.roll) * rotation,
    arc,
  }
}

// With fewer than three frames at 15 Hz, a whole turn aliases into a snap.
// Land on the requested lane, then use the rebound for the visible turn.
export function planSteer(from: Pose, target: number, direction: number, start: number, left: number) {
  const flip = planFlip(from, target, direction, start, left)
  const late = left < 0.2
  if (late) flip.end = Math.round(from.roll / tau) * tau
  return { ...flip, rebound: late ? direction : 0 }
}

export function sampleSteer(flip: ReturnType<typeof planSteer>, time: number): Pose {
  if (!flip.rebound) return sampleFlip(flip, time)
  const pose = sampleFlip(flip, time)
  const remaining = flip.duration > 0 ? 1 - clamp((time - flip.start) / flip.duration) : 0
  return { ...pose, arc: flip.from.arc * ease(remaining) }
}
