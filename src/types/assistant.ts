import type { CardCondition } from './collection'
import type { DeckBoard } from './deck'

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

export type ProposedActionType = 'create_deck' | 'add_to_deck' | 'set_commander' | 'add_to_collection' | 'add_to_wishlist'

export interface ProposedAction {
  type: ProposedActionType
  cardName?: string
  deckName?: string
  format?: string
  board?: DeckBoard
  quantity?: number
  foil?: boolean
  condition?: CardCondition
  priority?: 'low' | 'medium' | 'high'
  maxPriceUsd?: number
}

export interface ActionLogEntry {
  action: ProposedAction
  status: 'applied' | 'failed'
  message: string
}
