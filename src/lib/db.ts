import Dexie, { type Table } from 'dexie'
import type { ScryfallCard } from '../types/card'
import type { CollectionEntry, WishlistEntry } from '../types/collection'
import type { Deck, DeckCard } from '../types/deck'

class MtgCompanionDB extends Dexie {
  cards!: Table<ScryfallCard, string>
  collection!: Table<CollectionEntry, string>
  wishlist!: Table<WishlistEntry, string>
  decks!: Table<Deck, string>
  deckCards!: Table<DeckCard, string>

  constructor() {
    super('mtg-companion')
    this.version(1).stores({
      cards: 'id, oracle_id, name',
      collection: 'id, cardId, dateAdded',
      wishlist: 'id, cardId, dateAdded',
      decks: 'id, name, format, updatedAt',
      deckCards: 'id, deckId, cardId, board, [deckId+board]',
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
}

export function newId(): string {
  return crypto.randomUUID()
}
