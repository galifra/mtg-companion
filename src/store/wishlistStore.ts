import { create } from 'zustand'
import { db, newId } from '../lib/db'
import type { ScryfallCard } from '../types/card'
import type { WishlistEntry } from '../types/collection'

interface AddWishlistInput {
  quantity: number
  priority: WishlistEntry['priority']
  maxPriceUsd?: number
}

interface WishlistState {
  entries: WishlistEntry[]
  cardsById: Record<string, ScryfallCard>
  loading: boolean
  init: () => Promise<void>
  addCard: (card: ScryfallCard, input: AddWishlistInput) => Promise<void>
  updateEntry: (id: string, patch: Partial<WishlistEntry>) => Promise<void>
  removeEntry: (id: string) => Promise<void>
}

export const useWishlistStore = create<WishlistState>((set) => ({
  entries: [],
  cardsById: {},
  loading: false,

  init: async () => {
    set({ loading: true })
    const entries = await db.wishlist.toArray()
    const cardIds = Array.from(new Set(entries.map((e) => e.cardId)))
    const cards = await db.cards.bulkGet(cardIds)
    const cardsById: Record<string, ScryfallCard> = {}
    cards.forEach((c) => {
      if (c) cardsById[c.id] = c
    })
    set({ entries, cardsById, loading: false })
  },

  addCard: async (card, input) => {
    const entry: WishlistEntry = {
      id: newId(),
      cardId: card.id,
      quantity: input.quantity,
      priority: input.priority,
      maxPriceUsd: input.maxPriceUsd,
      dateAdded: new Date().toISOString(),
    }
    await db.cards.put(card)
    await db.wishlist.put(entry)
    set((s) => ({
      entries: [...s.entries, entry],
      cardsById: { ...s.cardsById, [card.id]: card },
    }))
  },

  updateEntry: async (id, patch) => {
    await db.wishlist.update(id, patch)
    set((s) => ({ entries: s.entries.map((e) => (e.id === id ? { ...e, ...patch } : e)) }))
  },

  removeEntry: async (id) => {
    await db.wishlist.delete(id)
    set((s) => ({ entries: s.entries.filter((e) => e.id !== id) }))
  },
}))

/** Wishlist entries whose current market price has dropped to or below the target. */
export function selectPriceAlerts(state: Pick<WishlistState, 'entries' | 'cardsById'>) {
  return state.entries
    .map((e) => ({ entry: e, card: state.cardsById[e.cardId] }))
    .filter((x): x is { entry: WishlistEntry; card: ScryfallCard } => Boolean(x.card))
    .filter(({ entry, card }) => {
      if (entry.maxPriceUsd == null) return false
      const price = card.prices.usd ? Number(card.prices.usd) : null
      return price != null && price <= entry.maxPriceUsd
    })
}
