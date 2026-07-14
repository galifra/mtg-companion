export type CardCondition = 'NM' | 'LP' | 'MP' | 'HP' | 'DMG'

export interface CollectionEntry {
  id: string
  cardId: string
  quantity: number
  foil: boolean
  condition: CardCondition
  language: string
  purchasePriceUsd?: number
  notes?: string
  dateAdded: string
  forTrade?: boolean
}

export interface WishlistEntry {
  id: string
  cardId: string
  quantity: number
  priority: 'low' | 'medium' | 'high'
  maxPriceUsd?: number
  dateAdded: string
}

export interface PriceSnapshot {
  id: string
  cardId: string
  usd: number | null
  usdFoil: number | null
  capturedAt: string
  /** YYYY-MM-DD, used to dedupe to one snapshot per card per day */
  day: string
}

export interface BuylistQuote {
  id: string
  cardId: string
  vendor: string
  priceUsd: number
  quotedAt: string
}
