import { useCollectionStore } from '../store/collectionStore'
import { useDeckStore } from '../store/deckStore'
import { useWishlistStore } from '../store/wishlistStore'
import { getCardByExactName } from './scryfall'
import type { ActionLogEntry, ProposedAction } from '../types/assistant'

/** Applies assistant-proposed actions one at a time against the local stores, in order. */
export async function applyAssistantActions(actions: ProposedAction[]): Promise<ActionLogEntry[]> {
  const log: ActionLogEntry[] = []
  let lastDeckId: string | null = null

  for (const action of actions) {
    try {
      log.push(await applyOne(action, () => lastDeckId, (id) => (lastDeckId = id)))
    } catch (err) {
      log.push({ action, status: 'failed', message: err instanceof Error ? err.message : String(err) })
    }
  }
  return log
}

async function applyOne(
  action: ProposedAction,
  getLastDeckId: () => string | null,
  setLastDeckId: (id: string) => void,
): Promise<ActionLogEntry> {
  const deckStore = useDeckStore.getState()

  if (action.type === 'create_deck') {
    if (!action.format) throw new Error('create_deck requires a format')
    const deck = await deckStore.createDeck(action.deckName || 'New Deck', action.format as never)
    await useDeckStore.getState().loadDeck(deck.id)
    setLastDeckId(deck.id)
    return { action, status: 'applied', message: `Created deck "${deck.name}" (${deck.format})` }
  }

  if (!action.cardName) throw new Error(`${action.type} requires cardName`)
  const card = await getCardByExactName(action.cardName)

  switch (action.type) {
    case 'add_to_collection': {
      await useCollectionStore.getState().addCard(card, {
        quantity: action.quantity ?? 1,
        foil: action.foil ?? false,
        condition: action.condition ?? 'NM',
        language: 'en',
      })
      return { action, status: 'applied', message: `Added ${action.quantity ?? 1}x ${card.name} to collection` }
    }
    case 'add_to_wishlist': {
      await useWishlistStore.getState().addCard(card, {
        quantity: action.quantity ?? 1,
        priority: action.priority ?? 'medium',
        maxPriceUsd: action.maxPriceUsd,
      })
      return { action, status: 'applied', message: `Added ${action.quantity ?? 1}x ${card.name} to wishlist` }
    }
    case 'add_to_deck':
    case 'set_commander': {
      const deckId = await resolveDeckId(action.deckName, getLastDeckId())
      await useDeckStore.getState().loadDeck(deckId)
      if (action.type === 'set_commander') {
        await useDeckStore.getState().setCommander(card)
        return { action, status: 'applied', message: `Set ${card.name} as commander` }
      }
      await useDeckStore.getState().addCard(card, action.board ?? 'main', action.quantity ?? 1)
      return { action, status: 'applied', message: `Added ${action.quantity ?? 1}x ${card.name} to deck (${action.board ?? 'main'})` }
    }
    default:
      throw new Error(`Unknown action type: ${action.type}`)
  }
}

async function resolveDeckId(deckName: string | undefined, lastDeckId: string | null): Promise<string> {
  const decks = useDeckStore.getState().decks
  if (deckName) {
    const match = decks.find((d) => d.name.toLowerCase() === deckName.toLowerCase())
    if (match) return match.id
  }
  const current = useDeckStore.getState().currentDeckId
  if (current) return current
  if (lastDeckId) return lastDeckId
  throw new Error('No deck specified and no deck is currently open')
}
