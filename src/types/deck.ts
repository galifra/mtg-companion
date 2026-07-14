import type { Format } from './card'

export type DeckBoard = 'main' | 'sideboard' | 'commander' | 'maybeboard'

export interface Deck {
  id: string
  name: string
  format: Format
  description?: string
  commanderCardId?: string
  partnerCommanderCardId?: string
  createdAt: string
  updatedAt: string
}

export interface DeckCard {
  id: string
  deckId: string
  cardId: string
  quantity: number
  board: DeckBoard
}
