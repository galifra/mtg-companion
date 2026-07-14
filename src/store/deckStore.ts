import { create } from 'zustand'
import { db, newId } from '../lib/db'
import type { Deck, DeckCard, DeckBoard } from '../types/deck'
import type { Format, ScryfallCard } from '../types/card'

interface DeckState {
  decks: Deck[]
  currentDeckId: string | null
  deckCards: DeckCard[]
  cardsById: Record<string, ScryfallCard>
  loading: boolean

  initDecks: () => Promise<void>
  createDeck: (name: string, format: Format) => Promise<Deck>
  deleteDeck: (id: string) => Promise<void>
  renameDeck: (id: string, name: string) => Promise<void>
  setFormat: (id: string, format: Format) => Promise<void>
  loadDeck: (id: string) => Promise<void>
  addCard: (card: ScryfallCard, board: DeckBoard, quantity?: number) => Promise<void>
  removeDeckCard: (deckCardId: string) => Promise<void>
  setQuantity: (deckCardId: string, quantity: number) => Promise<void>
  moveBoard: (deckCardId: string, board: DeckBoard) => Promise<void>
  setCommander: (card: ScryfallCard) => Promise<void>
}

export const useDeckStore = create<DeckState>((set, get) => ({
  decks: [],
  currentDeckId: null,
  deckCards: [],
  cardsById: {},
  loading: false,

  initDecks: async () => {
    const decks = await db.decks.orderBy('updatedAt').reverse().toArray()
    set({ decks })
  },

  createDeck: async (name, format) => {
    const now = new Date().toISOString()
    const deck: Deck = { id: newId(), name, format, createdAt: now, updatedAt: now }
    await db.decks.put(deck)
    set((s) => ({ decks: [deck, ...s.decks] }))
    return deck
  },

  deleteDeck: async (id) => {
    await db.deckCards.where('deckId').equals(id).delete()
    await db.decks.delete(id)
    set((s) => ({
      decks: s.decks.filter((d) => d.id !== id),
      currentDeckId: s.currentDeckId === id ? null : s.currentDeckId,
    }))
  },

  renameDeck: async (id, name) => {
    await db.decks.update(id, { name, updatedAt: new Date().toISOString() })
    set((s) => ({ decks: s.decks.map((d) => (d.id === id ? { ...d, name } : d)) }))
  },

  setFormat: async (id, format) => {
    await db.decks.update(id, { format, updatedAt: new Date().toISOString() })
    set((s) => ({ decks: s.decks.map((d) => (d.id === id ? { ...d, format } : d)) }))
  },

  loadDeck: async (id) => {
    set({ loading: true, currentDeckId: id })
    const deckCards = await db.deckCards.where('deckId').equals(id).toArray()
    const cardIds = Array.from(new Set(deckCards.map((c) => c.cardId)))
    const cards = await db.cards.bulkGet(cardIds)
    const cardsById: Record<string, ScryfallCard> = {}
    cards.forEach((c) => {
      if (c) cardsById[c.id] = c
    })
    set({ deckCards, cardsById, loading: false })
  },

  addCard: async (card, board, quantity = 1) => {
    const deckId = get().currentDeckId
    if (!deckId) return
    await db.cards.put(card)

    const existing = get().deckCards.find((c) => c.cardId === card.id && c.board === board)
    if (existing) {
      const newQty = existing.quantity + quantity
      await db.deckCards.update(existing.id, { quantity: newQty })
      set((s) => ({
        deckCards: s.deckCards.map((c) => (c.id === existing.id ? { ...c, quantity: newQty } : c)),
      }))
    } else {
      const deckCard: DeckCard = { id: newId(), deckId, cardId: card.id, quantity, board }
      await db.deckCards.put(deckCard)
      set((s) => ({
        deckCards: [...s.deckCards, deckCard],
        cardsById: { ...s.cardsById, [card.id]: card },
      }))
    }
    await db.decks.update(deckId, { updatedAt: new Date().toISOString() })
  },

  removeDeckCard: async (deckCardId) => {
    await db.deckCards.delete(deckCardId)
    set((s) => ({ deckCards: s.deckCards.filter((c) => c.id !== deckCardId) }))
  },

  setQuantity: async (deckCardId, quantity) => {
    if (quantity <= 0) return get().removeDeckCard(deckCardId)
    await db.deckCards.update(deckCardId, { quantity })
    set((s) => ({
      deckCards: s.deckCards.map((c) => (c.id === deckCardId ? { ...c, quantity } : c)),
    }))
  },

  moveBoard: async (deckCardId, board) => {
    await db.deckCards.update(deckCardId, { board })
    set((s) => ({
      deckCards: s.deckCards.map((c) => (c.id === deckCardId ? { ...c, board } : c)),
    }))
  },

  setCommander: async (card) => {
    const deckId = get().currentDeckId
    if (!deckId) return
    // Clear any existing commander entries, then add this card to the commander board.
    const prevCommanders = get().deckCards.filter((c) => c.board === 'commander')
    for (const c of prevCommanders) await db.deckCards.delete(c.id)
    await db.cards.put(card)
    const deckCard: DeckCard = { id: newId(), deckId, cardId: card.id, quantity: 1, board: 'commander' }
    await db.deckCards.put(deckCard)
    await db.decks.update(deckId, { commanderCardId: card.id, updatedAt: new Date().toISOString() })
    set((s) => ({
      deckCards: [...s.deckCards.filter((c) => c.board !== 'commander'), deckCard],
      cardsById: { ...s.cardsById, [card.id]: card },
      decks: s.decks.map((d) => (d.id === deckId ? { ...d, commanderCardId: card.id } : d)),
    }))
  },
}))
