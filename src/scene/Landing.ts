// The podium is one gap after the last glass. It adds no distance to saved records.
// Sample the same timeline on resize or resume without ever paying twice.
export class Landing {
  private readonly duration: number
  private readonly reduced: boolean
  private touched = false

  constructor(reduced: boolean) {
    this.reduced = reduced
    this.duration = reduced ? 0.48 : 0.96
  }

  sample(elapsed: number) {
    const t = Math.min(1, Math.max(0, elapsed / this.duration))
    const progress = this.reduced ? t : t * (0.28 + 0.72 * t * t)
    const after = elapsed - this.duration
    const impact = after >= 0 && !this.touched
    this.touched ||= impact
    return { progress, after, impact, finished: after >= (this.reduced ? 0.22 : 0.68) }
  }
}
