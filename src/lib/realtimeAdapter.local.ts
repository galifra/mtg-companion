import type { GameRoom } from '../types/game'
import { applyPatch, type RealtimeAdapter } from './realtimeAdapter'

const CHANNEL_NAME = 'the-stack-game-sync'
const STORAGE_PREFIX = 'the-stack-room-'

type WireMessage =
  | { type: 'create'; roomId: string; room: GameRoom }
  | { type: 'patch'; roomId: string; patch: Record<string, unknown> }
  | { type: 'request-state'; roomId: string }
  | { type: 'state'; roomId: string; room: GameRoom | null }

function loadFromStorage(roomId: string): GameRoom | null {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + roomId)
    return raw ? (JSON.parse(raw) as GameRoom) : null
  } catch {
    return null
  }
}

function saveToStorage(room: GameRoom): void {
  try {
    localStorage.setItem(STORAGE_PREFIX + room.id, JSON.stringify(room))
  } catch {
    // Storage full or unavailable — sync still works via BroadcastChannel for open tabs.
  }
}

/**
 * Syncs game rooms across browser tabs/windows on this device via BroadcastChannel —
 * no server, no network, no account. Also persists to localStorage so a room survives
 * a page reload even with only one tab open. Works for local same-device play/testing
 * today, and is the fallback whenever a real backend (Firebase) isn't configured.
 */
export class LocalAdapter implements RealtimeAdapter {
  readonly mode = 'local' as const
  private channel = new BroadcastChannel(CHANNEL_NAME)
  private rooms = new Map<string, GameRoom>()
  private listeners = new Map<string, Set<(room: GameRoom | null) => void>>()

  constructor() {
    this.channel.onmessage = (ev: MessageEvent<WireMessage>) => this.handleMessage(ev.data)
  }

  private handleMessage(msg: WireMessage) {
    if (msg.type === 'create') {
      this.rooms.set(msg.roomId, msg.room)
      saveToStorage(msg.room)
      this.notify(msg.roomId)
    } else if (msg.type === 'patch') {
      const existing = this.rooms.get(msg.roomId) ?? loadFromStorage(msg.roomId)
      if (existing) {
        const updated = applyPatch(existing, msg.patch)
        this.rooms.set(msg.roomId, updated)
        saveToStorage(updated)
        this.notify(msg.roomId)
      }
    } else if (msg.type === 'request-state') {
      const room = this.rooms.get(msg.roomId) ?? loadFromStorage(msg.roomId)
      if (room) this.channel.postMessage({ type: 'state', roomId: msg.roomId, room } satisfies WireMessage)
    } else if (msg.type === 'state') {
      // A live tab is authoritative over whatever we loaded from localStorage.
      if (msg.room) {
        this.rooms.set(msg.roomId, msg.room)
        saveToStorage(msg.room)
        this.notify(msg.roomId)
      }
    }
  }

  private notify(roomId: string) {
    const room = this.rooms.get(roomId) ?? null
    this.listeners.get(roomId)?.forEach((cb) => cb(room))
  }

  async createRoom(room: GameRoom): Promise<void> {
    this.rooms.set(room.id, room)
    saveToStorage(room)
    this.channel.postMessage({ type: 'create', roomId: room.id, room } satisfies WireMessage)
    this.notify(room.id)
  }

  subscribeRoom(roomId: string, cb: (room: GameRoom | null) => void): () => void {
    if (!this.listeners.has(roomId)) this.listeners.set(roomId, new Set())
    this.listeners.get(roomId)!.add(cb)

    const cached = this.rooms.get(roomId) ?? loadFromStorage(roomId)
    if (cached) {
      this.rooms.set(roomId, cached)
      cb(cached)
    }
    // Also ask other tabs in case they have a newer version than what's in storage.
    this.channel.postMessage({ type: 'request-state', roomId } satisfies WireMessage)

    return () => {
      this.listeners.get(roomId)?.delete(cb)
    }
  }

  async updateRoom(roomId: string, patch: Record<string, unknown>): Promise<void> {
    const existing = this.rooms.get(roomId) ?? loadFromStorage(roomId)
    if (!existing) return
    const updated = applyPatch(existing, patch)
    this.rooms.set(roomId, updated)
    saveToStorage(updated)
    this.channel.postMessage({ type: 'patch', roomId, patch } satisfies WireMessage)
    this.notify(roomId)
  }
}
