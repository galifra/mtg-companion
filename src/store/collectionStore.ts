import { create } from 'zustand'
import { db, newId } from '../lib/db'
import { getCardsCollection, type CardIdentifier } from '../lib/scryfall'
import type { CollectionEntry, CardCondition } from '../types/collection'
import type { ScryfallCard } from '../types/card'

interface AddCardInput {
  quantity: number
  foil: boolean
  condition: CardCondition
  language: string
  purchasePriceUsd?: number
}

interface CsvImportResult {
  imported: number
  notFound: CardIdentifier[]
}

interface CollectionState {
  entries: CollectionEntry[]
  cardsById: Record<string, ScryfallCard>
  loading: boolean
  init: () => Promise<void>
  addCard: (card: ScryfallCard, input: AddCardInput) => Promise<void>
  updateEntry: (id: string, patch: Partial<CollectionEntry>) => Promise<void>
  removeEntry: (id: string) => Promise<void>
  importCsv: (rows: CardIdentifier[], quantities: number[]) => Promise<CsvImportResult>
}

export const useCollectionStore = create<CollectionState>((set) => ({
  entries: [],
  cardsById: {},
  loading: false,

  init: async () => {
    set({ loading: true })
    const entries = await db.collection.toArray()
    const cardIds = Array.from(new Set(entries.map((e) => e.cardId)))
    const cards = await db.cards.bulkGet(cardIds)
    const cardsById: Record<string, ScryfallCard> = {}
    cards.forEach((c) => {
      if (c) cardsById[c.id] = c
    })
    set({ entries, cardsById, loading: false })
  },

  addCard: async (card, input) => {
    const entry: CollectionEntry = {
      id: newId(),
      cardId: card.id,
      quantity: input.quantity,
      foil: input.foil,
      condition: input.condition,
      language: input.language,
      purchasePriceUsd: input.purchasePriceUsd,
      dateAdded: new Date().toISOString(),
    }
    await db.cards.put(card)
    await db.collection.put(entry)
    set((s) => ({
      entries: [...s.entries, entry],
      cardsById: { ...s.cardsById, [card.id]: card },
    }))
  },

  updateEntry: async (id, patch) => {
    await db.collection.update(id, patch)
    set((s) => ({
      entries: s.entries.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    }))
  },

  removeEntry: async (id) => {
    await db.collection.delete(id)
    set((s) => ({ entries: s.entries.filter((e) => e.id !== id) }))
  },

  importCsv: async (identifiers, quantities) => {
    const { found, notFound } = await getCardsCollection(identifiers)
    const now = new Date().toISOString()
    const newEntries: CollectionEntry[] = []
    const newCardsById: Record<string, ScryfallCard> = {}

    // Match found cards back to their row's requested quantity, in order.
    let idx = 0
    for (const card of found) {
      const qty = quantities[idx] ?? 1
      idx++
      newEntries.push({
        id: newId(),
        cardId: card.id,
        quantity: qty,
        foil: false,
        condition: 'NM',
        language: 'en',
        dateAdded: now,
      })
      newCardsById[card.id] = card
    }

    await db.cards.bulkPut(found)
    await db.collection.bulkPut(newEntries)
    set((s) => ({
      entries: [...s.entries, ...newEntries],
      cardsById: { ...s.cardsById, ...newCardsById },
    }))

    return { imported: newEntries.length, notFound }
  },
}))

export function selectTotalValueUsd(state: CollectionState): number {
  let total = 0
  for (const e of state.entries) {
    const card = state.cardsById[e.cardId]
    if (!card) continue
    const priceStr = e.foil ? card.prices.usd_foil : card.prices.usd
    const price = priceStr ? Number(priceStr) : 0
    total += (Number.isFinite(price) ? price : 0) * e.quantity
  }
  return total
}
