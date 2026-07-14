import { create } from 'zustand'
import { getAdapter } from '../lib/realtimeAdapter.factory'
import { ensureSignedIn, isFirebaseConfigured } from '../lib/firebase'
import { newId, db } from '../lib/db'
import {
  newBattlefieldCard,
  newPlayerState,
  PHASES,
  type BattlefieldCard,
  type ChatMessage,
  type GameRoom,
  type Phase,
  type StackItem,
} from '../types/game'
import type { ScryfallCard } from '../types/card'

const LOCAL_UID_KEY = 'the-stack-local-uid'

function getLocalUid(): string {
  let uid = localStorage.getItem(LOCAL_UID_KEY)
  if (!uid) {
    uid = 'local-' + newId()
    localStorage.setItem(LOCAL_UID_KEY, uid)
  }
  return uid
}

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 5; i++) code += chars[Math.floor(Math.random() * chars.length)]
  return code
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

interface GameState {
  room: GameRoom | null
  roomId: string | null
  myUid: string | null
  displayName: string
  cardsById: Record<string, ScryfallCard>
  connecting: boolean
  error: string | null
  mode: 'local' | 'online'

  init: () => Promise<string>
  createRoom: (displayName: string, startingLife: number) => Promise<string>
  joinRoom: (code: string, displayName: string, asSpectator: boolean) => Promise<void>
  leaveRoom: () => void
  loadDeck: (deckId: string) => Promise<void>

  setLife: (delta: number) => void
  setPoison: (delta: number) => void
  setCommanderDamage: (fromUid: string, delta: number) => void

  drawCard: () => void
  mulliganLondon: () => void
  moveCard: (cardId: string, from: 'hand' | 'library' | 'graveyard' | 'exile' | 'command', to: 'hand' | 'library' | 'graveyard' | 'exile' | 'command' | 'battlefield') => void
  playToBattlefield: (cardId: string, from: 'hand' | 'library' | 'graveyard' | 'exile' | 'command', x: number, y: number) => void
  moveBattlefieldCard: (instanceId: string, x: number, y: number) => void
  toggleTap: (instanceId: string) => void
  adjustCounter: (instanceId: string, kind: string, delta: number) => void
  returnToHand: (instanceId: string) => void
  createToken: (label: string, power: string, toughness: string) => void

  nextPhase: () => void
  passTurn: () => void

  rollDice: (sides: number) => void
  sendChat: (text: string) => void

  addToStack: (label: string) => void
  removeFromStack: (id: string) => void

  /** @internal wires up the room subscription; not meant to be called from components */
  subscribeInternal: (roomId: string) => void
}

export const useGameStore = create<GameState>((set, get) => ({
  room: null,
  roomId: null,
  myUid: null,
  displayName: '',
  cardsById: {},
  connecting: false,
  error: null,
  mode: isFirebaseConfigured() ? 'online' : 'local',

  init: async () => {
    if (isFirebaseConfigured()) {
      const user = await ensureSignedIn()
      set({ myUid: user.uid })
      return user.uid
    }
    const uid = getLocalUid()
    set({ myUid: uid })
    return uid
  },

  createRoom: async (displayName, startingLife) => {
    set({ connecting: true, error: null })
    const uid = await get().init()
    const code = generateRoomCode()
    const now = new Date().toISOString()
    const welcomeMsgId = newId()
    const room: GameRoom = {
      id: code,
      code,
      createdAt: now,
      hostUid: uid,
      status: 'lobby',
      turn: { activePlayerUid: uid, phase: 'main1', turnNumber: 1 },
      players: { [uid]: newPlayerState(uid, displayName, false, startingLife) },
      stack: {},
      chat: {
        [welcomeMsgId]: { id: welcomeMsgId, uid: 'system', displayName: 'System', text: `${displayName} created the room.`, at: now, kind: 'system' },
      },
    }
    await getAdapter().createRoom(room)
    get().subscribeInternal(code)
    set({ displayName, connecting: false })
    return code
  },

  joinRoom: async (codeRaw, displayName, asSpectator) => {
    set({ connecting: true, error: null })
    const uid = await get().init()
    const code = codeRaw.trim().toUpperCase()
    get().subscribeInternal(code)

    // Give the subscription a moment to resolve whether the room exists before we add ourselves.
    await new Promise((r) => setTimeout(r, 400))
    const room = get().room
    if (!room) {
      set({ connecting: false, error: 'No room found with that code.' })
      return
    }
    if (!room.players[uid]) {
      const now = new Date().toISOString()
      await getAdapter().updateRoom(code, {
        [`players/${uid}`]: newPlayerState(uid, displayName, asSpectator, 20),
        [`chat/${newId()}`]: { id: newId(), uid: 'system', displayName: 'System', text: `${displayName} joined.`, at: now, kind: 'system' } satisfies ChatMessage,
      })
    }
    set({ displayName, connecting: false })
  },

  // Not part of the public interface — internal helper for wiring the subscription.
  subscribeInternal(roomId: string) {
    getAdapter().subscribeRoom(roomId, (room) => {
      set({ room, roomId })
      if (room) {
        const missing = new Set<string>()
        Object.values(room.players).forEach((p) => {
          ;[...p.library, ...p.hand, ...p.graveyard, ...p.exile, ...p.command].forEach((id) => {
            if (!get().cardsById[id]) missing.add(id)
          })
          Object.values(p.battlefield).forEach((c) => {
            if (!get().cardsById[c.cardId]) missing.add(c.cardId)
          })
        })
        if (missing.size > 0) {
          db.cards.bulkGet(Array.from(missing)).then((cards) => {
            const found: Record<string, ScryfallCard> = {}
            cards.forEach((c) => {
              if (c) found[c.id] = c
            })
            set((s) => ({ cardsById: { ...s.cardsById, ...found } }))
          })
        }
      }
    })
  },

  leaveRoom: () => set({ room: null, roomId: null }),

  loadDeck: async (deckId) => {
    const { roomId, myUid } = get()
    if (!roomId || !myUid) return
    const deckCards = await db.deckCards.where('deckId').equals(deckId).toArray()
    const cardIds = Array.from(new Set(deckCards.map((c) => c.cardId)))
    const cards = await db.cards.bulkGet(cardIds)
    const cardsById: Record<string, ScryfallCard> = {}
    cards.forEach((c) => {
      if (c) cardsById[c.id] = c
    })
    set((s) => ({ cardsById: { ...s.cardsById, ...cardsById } }))

    const mainPool: string[] = []
    const commandPool: string[] = []
    for (const dc of deckCards) {
      if (dc.board === 'commander') {
        for (let i = 0; i < dc.quantity; i++) commandPool.push(dc.cardId)
      } else if (dc.board === 'main') {
        for (let i = 0; i < dc.quantity; i++) mainPool.push(dc.cardId)
      }
    }
    const library = shuffle(mainPool)
    const hand = library.splice(0, 7)

    await getAdapter().updateRoom(roomId, {
      [`players/${myUid}/library`]: library,
      [`players/${myUid}/hand`]: hand,
      [`players/${myUid}/command`]: commandPool,
    })
  },

  setLife: (delta) => {
    const { room, roomId, myUid } = get()
    if (!room || !roomId || !myUid) return
    const player = room.players[myUid]
    if (!player) return
    getAdapter().updateRoom(roomId, { [`players/${myUid}/life`]: player.life + delta })
  },

  setPoison: (delta) => {
    const { room, roomId, myUid } = get()
    if (!room || !roomId || !myUid) return
    const player = room.players[myUid]
    if (!player) return
    getAdapter().updateRoom(roomId, { [`players/${myUid}/poison`]: Math.max(0, player.poison + delta) })
  },

  setCommanderDamage: (fromUid, delta) => {
    const { room, roomId, myUid } = get()
    if (!room || !roomId || !myUid) return
    const player = room.players[myUid]
    if (!player) return
    const current = player.commanderDamage[fromUid] ?? 0
    getAdapter().updateRoom(roomId, { [`players/${myUid}/commanderDamage/${fromUid}`]: Math.max(0, current + delta) })
  },

  drawCard: () => {
    const { room, roomId, myUid } = get()
    if (!room || !roomId || !myUid) return
    const player = room.players[myUid]
    if (!player || player.library.length === 0) return
    const [drawn, ...rest] = player.library
    getAdapter().updateRoom(roomId, {
      [`players/${myUid}/library`]: rest,
      [`players/${myUid}/hand`]: [...player.hand, drawn],
    })
  },

  mulliganLondon: () => {
    const { room, roomId, myUid } = get()
    if (!room || !roomId || !myUid) return
    const player = room.players[myUid]
    if (!player) return
    const pool = shuffle([...player.library, ...player.hand])
    const hand = pool.slice(0, 7)
    const library = pool.slice(7)
    getAdapter().updateRoom(roomId, {
      [`players/${myUid}/library`]: library,
      [`players/${myUid}/hand`]: hand,
      [`players/${myUid}/mulligans`]: player.mulligans + 1,
    })
  },

  moveCard: (cardId, from, to) => {
    const { room, roomId, myUid } = get()
    if (!room || !roomId || !myUid) return
    const player = room.players[myUid]
    if (!player) return
    const fromArr = [...player[from]]
    const idx = fromArr.indexOf(cardId)
    if (idx === -1) return
    fromArr.splice(idx, 1)
    if (to === 'battlefield') return
    const toArr = [...player[to], cardId]
    getAdapter().updateRoom(roomId, {
      [`players/${myUid}/${from}`]: fromArr,
      [`players/${myUid}/${to}`]: toArr,
    })
  },

  playToBattlefield: (cardId, from, x, y) => {
    const { room, roomId, myUid } = get()
    if (!room || !roomId || !myUid) return
    const player = room.players[myUid]
    if (!player) return
    const fromArr = [...player[from]]
    const idx = fromArr.indexOf(cardId)
    if (idx === -1) return
    fromArr.splice(idx, 1)
    const maxZ = Math.max(0, ...Object.values(player.battlefield).map((c) => c.zIndex))
    const card: BattlefieldCard = newBattlefieldCard(cardId, x, y, maxZ + 1)
    getAdapter().updateRoom(roomId, {
      [`players/${myUid}/${from}`]: fromArr,
      [`players/${myUid}/battlefield/${card.instanceId}`]: card,
    })
  },

  moveBattlefieldCard: (instanceId, x, y) => {
    const { roomId, myUid } = get()
    if (!roomId || !myUid) return
    getAdapter().updateRoom(roomId, {
      [`players/${myUid}/battlefield/${instanceId}/x`]: x,
      [`players/${myUid}/battlefield/${instanceId}/y`]: y,
    })
  },

  toggleTap: (instanceId) => {
    const { room, roomId, myUid } = get()
    if (!room || !roomId || !myUid) return
    const card = room.players[myUid]?.battlefield[instanceId]
    if (!card) return
    getAdapter().updateRoom(roomId, { [`players/${myUid}/battlefield/${instanceId}/tapped`]: !card.tapped })
  },

  adjustCounter: (instanceId, kind, delta) => {
    const { room, roomId, myUid } = get()
    if (!room || !roomId || !myUid) return
    const card = room.players[myUid]?.battlefield[instanceId]
    if (!card) return
    const current = card.counters[kind] ?? 0
    // Counter kinds like "+1/+1" contain slashes, which would be misread as nested path
    // segments by the patch mechanism — so the whole counters map is replaced in one write.
    const nextCounters = { ...card.counters, [kind]: current + delta }
    getAdapter().updateRoom(roomId, { [`players/${myUid}/battlefield/${instanceId}/counters`]: nextCounters })
  },

  returnToHand: (instanceId) => {
    const { room, roomId, myUid } = get()
    if (!room || !roomId || !myUid) return
    const player = room.players[myUid]
    const card = player?.battlefield[instanceId]
    if (!player || !card) return
    if (card.isToken) {
      getAdapter().updateRoom(roomId, { [`players/${myUid}/battlefield/${instanceId}`]: undefined })
      return
    }
    getAdapter().updateRoom(roomId, {
      [`players/${myUid}/battlefield/${instanceId}`]: undefined,
      [`players/${myUid}/hand`]: [...player.hand, card.cardId],
    })
  },

  createToken: (label, power, toughness) => {
    const { room, roomId, myUid } = get()
    if (!room || !roomId || !myUid) return
    const player = room.players[myUid]
    if (!player) return
    const maxZ = Math.max(0, ...Object.values(player.battlefield).map((c) => c.zIndex))
    const card: BattlefieldCard = {
      ...newBattlefieldCard('token', 50, 50, maxZ + 1),
      isToken: true,
      tokenLabel: `${label}${power && toughness ? ` (${power}/${toughness})` : ''}`,
    }
    getAdapter().updateRoom(roomId, { [`players/${myUid}/battlefield/${card.instanceId}`]: card })
  },

  nextPhase: () => {
    const { room, roomId } = get()
    if (!room || !roomId) return
    const idx = PHASES.indexOf(room.turn.phase)
    const next: Phase = PHASES[(idx + 1) % PHASES.length]
    getAdapter().updateRoom(roomId, { 'turn/phase': next })
  },

  passTurn: () => {
    const { room, roomId } = get()
    if (!room || !roomId) return
    const uids = Object.keys(room.players).filter((uid) => !room.players[uid].isSpectator)
    const currentIdx = uids.indexOf(room.turn.activePlayerUid ?? '')
    const nextUid = uids[(currentIdx + 1) % uids.length]
    getAdapter().updateRoom(roomId, {
      'turn/activePlayerUid': nextUid,
      'turn/phase': 'untap',
      'turn/turnNumber': room.turn.turnNumber + 1,
    })
  },

  rollDice: (sides) => {
    const { room, roomId, myUid, displayName } = get()
    if (!room || !roomId || !myUid) return
    const result = Math.floor(Math.random() * sides) + 1
    const msg: ChatMessage = {
      id: newId(),
      uid: myUid,
      displayName,
      text: `rolled a d${sides}: ${result}`,
      at: new Date().toISOString(),
      kind: 'dice',
    }
    getAdapter().updateRoom(roomId, { [`chat/${msg.id}`]: msg })
  },

  sendChat: (text) => {
    const { room, roomId, myUid, displayName } = get()
    if (!room || !roomId || !myUid || !text.trim()) return
    const msg: ChatMessage = { id: newId(), uid: myUid, displayName, text: text.trim(), at: new Date().toISOString(), kind: 'chat' }
    getAdapter().updateRoom(roomId, { [`chat/${msg.id}`]: msg })
  },

  addToStack: (label) => {
    const { roomId, myUid } = get()
    if (!roomId || !myUid || !label.trim()) return
    const item: StackItem = { id: newId(), controllerUid: myUid, label: label.trim(), createdAt: new Date().toISOString() }
    getAdapter().updateRoom(roomId, { [`stack/${item.id}`]: item })
  },

  removeFromStack: (id) => {
    const { roomId } = get()
    if (!roomId) return
    getAdapter().updateRoom(roomId, { [`stack/${id}`]: undefined })
  },
}))
