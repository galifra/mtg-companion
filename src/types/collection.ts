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
}

export interface WishlistEntry {
  id: string
  cardId: string
  quantity: number
  priority: 'low' | 'medium' | 'high'
  maxPriceUsd?: number
  dateAdded: string
}
