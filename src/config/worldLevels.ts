import { balance } from './balance.ts'

export interface Checkpoint {
  id: string
  depth: number
  bonus: number
}

const { campaign, durability } = balance
const fractions = [1 / 3, 2 / 3, 1]

// Distribute a fixed total across rows. Keep each hit integral, at least one,
// and no cheaper than the row before it, even when a new row appears.
function rowCosts(boxes: number, total: number) {
  const weight = boxes * (durability.start + ((boxes - 1) * durability.step) / 2)
  const costs = Array.from(
    { length: boxes },
    (_, row) => 1 + Math.floor(((total - boxes) * (durability.start + row * durability.step)) / weight),
  )
  const remainder = total - costs.reduce((sum, cost) => sum + cost, 0)
  for (let i = boxes - remainder; i < boxes; i++) costs[i]++
  return costs
}

function world(level: number) {
  const { distance, initialBoxes, finalBoxes, bands } = campaign
  const n = level - 1
  const metres = Math.round(distance.start + n * distance.linear + distance.quadratic * n ** 2)
  const progress = n / (campaign.worlds - 1)
  const boxes = initialBoxes + Math.round((finalBoxes - initialBoxes) * progress)
  const index = Math.max(
    1,
    bands.findIndex((band) => level <= band.level),
  )
  const from = bands[index - 1]
  const to = bands[index]
  const mix = (key: 'resistance' | 'traps' | 'interval' | 'rewardScale') =>
    from[key] + ((to[key] - from[key]) * (level - from.level)) / (to.level - from.level)
  const resistance = rowCosts(boxes, Math.round(mix('resistance')))
  const traps = Math.round(mix('traps'))
  const interval = mix('interval')
  const rewardScale = mix('rewardScale')
  const checkpoints: Checkpoint[] = fractions.map((fraction, index) => ({
    id: `${level}:${index + 1}`,
    depth: Math.round(boxes * fraction),
    bonus: Math.round(balance.checkpointRewards[index] * rewardScale),
  }))
  return { level, metres, boxes, resistance, traps, interval, rewardScale, checkpoints }
}

export const worlds = Array.from({ length: campaign.worlds }, (_, index) => world(index + 1))

export function metresAt(level: number, broken: number) {
  const { metres, boxes } = worlds[level - 1]
  return Math.round(metres * broken / boxes)
}

// Seconds between the zero-based impact and the next row.
export function flightTime(level: number, row: number) {
  return Math.max(campaign.minimumInterval, worlds[level - 1].interval - row * campaign.acceleration)
}
