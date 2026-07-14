import { create } from 'zustand'
import { db, newId } from '../lib/db'
import type { BuylistQuote } from '../types/collection'

interface BuylistState {
  quotes: BuylistQuote[]
  init: () => Promise<void>
  addQuote: (cardId: string, vendor: string, priceUsd: number) => Promise<void>
  removeQuote: (id: string) => Promise<void>
}

export const useBuylistStore = create<BuylistState>((set) => ({
  quotes: [],

  init: async () => {
    const quotes = await db.buylistQuotes.orderBy('quotedAt').reverse().toArray()
    set({ quotes })
  },

  addQuote: async (cardId, vendor, priceUsd) => {
    const quote: BuylistQuote = { id: newId(), cardId, vendor, priceUsd, quotedAt: new Date().toISOString() }
    await db.buylistQuotes.put(quote)
    set((s) => ({ quotes: [quote, ...s.quotes] }))
  },

  removeQuote: async (id) => {
    await db.buylistQuotes.delete(id)
    set((s) => ({ quotes: s.quotes.filter((q) => q.id !== id) }))
  },
}))

/** Best (highest) buylist quote per card, from the most recent quotes. */
export function bestQuoteForCard(quotes: BuylistQuote[], cardId: string): BuylistQuote | undefined {
  return quotes.filter((q) => q.cardId === cardId).sort((a, b) => b.priceUsd - a.priceUsd)[0]
}
