import { db } from './db'
import type { ScryfallCard } from '../types/card'
import type { BuylistQuote, CollectionEntry, PriceSnapshot, WishlistEntry } from '../types/collection'
import type { Deck, DeckCard } from '../types/deck'

export interface BackupFile {
  version: 1
  exportedAt: string
  tables: {
    cards: ScryfallCard[]
    collection: CollectionEntry[]
    wishlist: WishlistEntry[]
    decks: Deck[]
    deckCards: DeckCard[]
    buylistQuotes: BuylistQuote[]
    priceHistory: PriceSnapshot[]
  }
}

export async function exportBackup(): Promise<BackupFile> {
  const [cards, collection, wishlist, decks, deckCards, buylistQuotes, priceHistory] = await Promise.all([
    db.cards.toArray(),
    db.collection.toArray(),
    db.wishlist.toArray(),
    db.decks.toArray(),
    db.deckCards.toArray(),
    db.buylistQuotes.toArray(),
    db.priceHistory.toArray(),
  ])
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    tables: { cards, collection, wishlist, decks, deckCards, buylistQuotes, priceHistory },
  }
}

export function downloadBackup(backup: BackupFile): void {
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `the-stack-backup-${backup.exportedAt.slice(0, 10)}.json`
  a.click()
  URL.revokeObjectURL(url)
}

/** Merges a backup into the local database. Existing rows with the same id are overwritten (last-write-wins). */
export async function restoreBackup(parsed: BackupFile): Promise<{ restored: number }> {
  if (parsed.version !== 1 || !parsed.tables) {
    throw new Error('Unrecognized backup format.')
  }
  const { cards, collection, wishlist, decks, deckCards, buylistQuotes, priceHistory } = parsed.tables

  await db.transaction(
    'rw',
    [db.cards, db.collection, db.wishlist, db.decks, db.deckCards, db.buylistQuotes, db.priceHistory],
    async () => {
      await db.cards.bulkPut(cards)
      await db.collection.bulkPut(collection)
      await db.wishlist.bulkPut(wishlist)
      await db.decks.bulkPut(decks)
      await db.deckCards.bulkPut(deckCards)
      await db.buylistQuotes.bulkPut(buylistQuotes)
      await db.priceHistory.bulkPut(priceHistory)
    },
  )

  const restored =
    cards.length + collection.length + wishlist.length + decks.length + deckCards.length + buylistQuotes.length + priceHistory.length
  return { restored }
}

export async function importBackup(file: File): Promise<{ restored: number }> {
  const text = await file.text()
  const parsed = JSON.parse(text) as BackupFile
  return restoreBackup(parsed)
}
