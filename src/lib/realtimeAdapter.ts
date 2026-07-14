import type { GameRoom } from '../types/game'

/**
 * Backend-agnostic sync interface for game rooms. A patch is a flat object whose keys
 * are slash-delimited paths relative to the room root (matching Firebase Realtime
 * Database's multi-path update semantics) — e.g. { 'players/uid1/life': 39 }.
 * A value of `undefined` deletes that path, mirroring RTDB's `null`-deletes behavior.
 */
export interface RealtimeAdapter {
  readonly mode: 'local' | 'online'
  createRoom(room: GameRoom): Promise<void>
  subscribeRoom(roomId: string, cb: (room: GameRoom | null) => void): () => void
  updateRoom(roomId: string, patch: Record<string, unknown>): Promise<void>
}

/** Applies a flat slash-path patch onto a plain object tree, mutating a shallow clone. */
export function applyPatch<T extends object>(target: T, patch: Record<string, unknown>): T {
  const result: Record<string, unknown> = { ...(target as Record<string, unknown>) }
  for (const [path, value] of Object.entries(patch)) {
    const keys = path.split('/')
    let cursor = result
    for (let i = 0; i < keys.length - 1; i++) {
      const key = keys[i]
      const existing = cursor[key]
      cursor[key] = existing && typeof existing === 'object' ? { ...(existing as Record<string, unknown>) } : {}
      cursor = cursor[key] as Record<string, unknown>
    }
    const lastKey = keys[keys.length - 1]
    if (value === undefined) {
      delete cursor[lastKey]
    } else {
      cursor[lastKey] = value
    }
  }
  return result as T
}
