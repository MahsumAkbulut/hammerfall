import { metresAt } from '../config/worldLevels.ts'
import { defaultSave, limits, worlds, type SaveData } from '../core/GameState.ts'

const key = 'hammer-fall:save:v1'
type Store = Pick<Storage, 'getItem' | 'setItem'>

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function integer(value: unknown, min = 0, max = Number.MAX_SAFE_INTEGER) {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= min && value <= max
    ? value
    : min
}

function roundId(value: unknown) {
  return typeof value === 'string' && value.length > 0 ? value : null
}

function migrate(raw: Record<string, unknown>): SaveData {
  // Unversioned saves use the same fields. Missing settings take the v1 defaults.
  const save = defaultSave()
  if (typeof raw.chestAd === "string") save.chestAd = raw.chestAd
  save.coins = integer(raw.coins)
  if (integer(raw.gems)) save.gems = integer(raw.gems)
  if (typeof raw.adDay === "string" && isRecord(raw.adUses)) {
    save.adDay = raw.adDay
    save.adUses = {}
    for (const k of ["income","power","wings"] as const) if (integer(raw.adUses[k])) save.adUses[k] = integer(raw.adUses[k])
  }
  save.powerLevel = integer(raw.powerLevel, 1, limits.power)
  save.incomeLevel = integer(raw.incomeLevel, 1, limits.income)
  const legacyWings = integer(raw.auraLevel ?? raw.momentumLevel ?? raw.criticalLevel, 1, 25)
  save.wingsLevel = integer(raw.wingsLevel ?? legacyWings, 1, limits.wings)
  save.totalRounds = integer(raw.totalRounds)
  save.totalGlassBroken = integer(raw.totalGlassBroken)
  save.highestUnlockedWorldLevel = integer(raw.highestUnlockedWorldLevel, 1, worlds.length)
  save.currentWorldLevel = integer(raw.currentWorldLevel, 1, save.highestUnlockedWorldLevel)
  save.lastSettledRoundId = roundId(raw.lastSettledRoundId)
  save.lastBonusRoundId = roundId(raw.lastBonusRoundId)

  for (const field of ['soundEnabled', 'musicEnabled', 'lowGraphics'] as const) {
    if (typeof raw[field] === 'boolean') save[field] = raw[field]
  }

  const best = isRecord(raw.bestDepthByLevel) ? raw.bestDepthByLevel : {}
  const claimed = new Set(Array.isArray(raw.claimedCheckpointIds) ? raw.claimedCheckpointIds : [])
  for (const world of worlds) {
    const run = isRecord(raw.runs) ? raw.runs[world.level] : null
    if (isRecord(run) && integer(run.attempts)) {
      save.runs ??= {}
      save.runs[world.level] = { attempts: integer(run.attempts), wins: integer(run.wins, 0, integer(run.attempts)) }
    }
    const legacy = raw.version !== 2
    const oldRows = 12 + Math.round(6 * Math.max(0, world.level - 5) / 95)
    const record = integer(best[world.level], 0, legacy ? oldRows : world.metres)
    const depth = legacy ? Math.round(record * world.metres / oldRows) : record
    if (depth > 0) save.bestDepthByLevel[world.level] = depth
    // Recover missing claims from a valid record without paying a second bonus.
    for (const [i, point] of world.checkpoints.entries()) {
      const threshold = legacy ? Math.round(oldRows * (i + 1) / 3) : metresAt(world.level, point.depth)
      if (claimed.has(point.id) || record >= threshold) save.claimedCheckpointIds.push(point.id)
    }
  }
  // A former final world can have a completion record without a successor unlocked.
  const highest = worlds[save.highestUnlockedWorldLevel - 1]
  if (highest.level < worlds.length && save.bestDepthByLevel[highest.level] === highest.metres) {
    save.highestUnlockedWorldLevel = highest.level + 1
    if (save.currentWorldLevel === highest.level) save.currentWorldLevel = highest.level + 1
  }
  return save
}

export class SaveService {
  available = true
  private readonly store?: Store
  private session?: SaveData
  private readOnly = false

  constructor(store?: Store) {
    try {
      this.store = store ?? globalThis.localStorage
      this.available = Boolean(this.store)
    } catch {
      // Browsers can reject even the initial localStorage property access.
      this.available = false
    }
  }

  load(): SaveData {
    if (this.session) return structuredClone(this.session)
    let raw: string | null
    try {
      raw = this.store?.getItem(key) ?? null
    } catch {
      this.available = false
      this.readOnly = true
      return defaultSave()
    }
    if (!raw) return defaultSave()

    try {
      const data: unknown = JSON.parse(raw)
      if (!isRecord(data)) return defaultSave()
      if (typeof data.version === 'number' && data.version > defaultSave().version) {
        // A newer client owns this save. Keep this session in memory.
        this.available = false
        this.readOnly = true
        return defaultSave()
      }
      return migrate(data)
    } catch {
      return defaultSave()
    }
  }

  write(save: SaveData): boolean {
    try {
      if (this.store && !this.readOnly) {
        this.store.setItem(key, JSON.stringify(save))
        this.session = undefined
        this.available = true
        return true
      }
    } catch {
      // Keep the current progress in memory if quota or access changes mid-game.
    }
    this.session = structuredClone(save)
    this.available = false
    return false
  }
}
