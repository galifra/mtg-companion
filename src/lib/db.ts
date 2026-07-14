import Dexie, { type Table } from 'dexie'
import type { ScryfallCard } from '../types/card'
import type { BuylistQuote, CollectionEntry, PriceSnapshot, WishlistEntry } from '../types/collection'
import type { Deck, DeckCard } from '../types/deck'

class MtgCompanionDB extends Dexie {
  cards!: Table<ScryfallCard, string>
  collection!: Table<CollectionEntry, string>
  wishlist!: Table<WishlistEntry, string>
  decks!: Table<Deck, string>
  deckCards!: Table<DeckCard, string>
  priceHistory!: Table<PriceSnapshot, string>
  buylistQuotes!: Table<BuylistQuote, string>

  constructor() {
    super('mtg-companion')
    this.version(1).stores({
      cards: 'id, oracle_id, name',
      collection: 'id, cardId, dateAdded',
      wishlist: 'id, cardId, dateAdded',
      decks: 'id, name, format, updatedAt',
      deckCards: 'id, deckId, cardId, board, [deckId+board]',
    })
    this.version(2).stores({
      priceHistory: 'id, cardId, day, [cardId+day]',
      buylistQuotes: 'id, cardId, quotedAt',
    })
  }
}

export const db = new MtgCompanionDB()

export async function getCachedCard(id: string): Promise<ScryfallCard | undefined> {
  return db.cards.get(id)
}

export async function putCachedCards(cards: ScryfallCard[]): Promise<void> {
  if (cards.length === 0) return
  await db.cards.bulkPut(cards)
  await recordPriceSnapshots(cards)
}

/** Snapshots current prices for later trend charts. At most one snapshot per card per calendar day. */
async function recordPriceSnapshots(cards: ScryfallCard[]): Promise<void> {
  const now = new Date()
  const day = now.toISOString().slice(0, 10)
  const existing = await db.priceHistory
    .where('[cardId+day]')
    .anyOf(cards.map((c) => [c.id, day]))
    .toArray()
  const existingCardIds = new Set(existing.map((s) => s.cardId))

  const snapshots: PriceSnapshot[] = cards
    .filter((c) => !existingCardIds.has(c.id))
    .map((c) => ({
      id: newId(),
      cardId: c.id,
      usd: c.prices.usd ? Number(c.prices.usd) : null,
      usdFoil: c.prices.usd_foil ? Number(c.prices.usd_foil) : null,
      capturedAt: now.toISOString(),
      day,
    }))
  if (snapshots.length > 0) await db.priceHistory.bulkPut(snapshots)
}

export function newId(): string {
  return crypto.randomUUID()
}
