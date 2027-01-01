const tau = Math.PI * 2
const ease = (p: number) => p * p * (3 - 2 * p)

export interface Pose {
  lane: number
  roll: number
  arc: number
}

export function planFlip(from: Pose, target: number, direction: number, start: number, timeLeft: number) {
  const reach = Math.min(1, Math.max(0, Math.abs(target - from.lane) - 1))
  const duration = Math.min(timeLeft * 0.91, 0.38 + reach * 0.12)
  // Finish on a whole revolution, preserving the current pose on interruption.
  const turns = -direction * from.roll / tau
  const end = -direction * (Math.ceil(turns) + 1) * tau
  return { from, target, start, duration, end, reach }
}

export function sampleFlip(flip: ReturnType<typeof planFlip>, time: number): Pose {
  const { from, target, start, duration, reach, end } = flip
  const p = Math.min(1, Math.max(0, (time - start) / duration))
  const travel = ease(p)
  const rotation = ease(Math.min(1, p / 0.96))
  return {
    lane: from.lane + (target - from.lane) * travel,
    roll: from.roll + (end - from.roll) * rotation,
    arc: Math.max(from.arc * (1 - travel), (1 + reach * 0.55) * Math.sin(Math.PI * p) ** 2),
  }
}
