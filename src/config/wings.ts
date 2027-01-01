import { upgradesPerTier } from './hammerTiers.ts'

const colors = [
  '#7eeaff', '#ffae32', '#ec68ff', '#4af4ad', '#ff5366', '#749aff', '#ffed74',
  '#bd93ff', '#43f6ff', '#ff8564', '#bbff52', '#ff83c8', '#78baff', '#ffcc46',
  '#8affd2', '#e665ff', '#ff6051', '#46d2ff', '#dfff6c', '#ff8bab', '#fff4cc',
]
const trim = ['#294da4', '#813bd4', '#008d85', '#db3975', '#ed870b', '#ffcc38']

export function wingDesign(world: number, level: number) {
  const stage = Math.floor(world / upgradesPerTier)
  const rank = Math.floor(level / upgradesPerTier)
  const count = 3 + stage % 4
  const length = 1.14 + level * 0.016
  const feathers = Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1)
    const angle = 0.26 + (stage % 3) * 0.1 - t * 1.15
    const reach = length * (1 - t * 0.35) * (stage % 2 && i % 2 ? 0.83 : 1)
    const x = Math.cos(angle) * reach
    const y = Math.sin(angle) * reach
    const width = 0.64 / count
    return [[0.12, 0], [x * 0.6, y * 0.6 + width], [x, y], [x * 0.65, y * 0.65 - width]]
  })
  return { feathers, color: colors[stage], trim: trim[rank] }
}
