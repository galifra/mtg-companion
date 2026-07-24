import { useCollectionStore } from '../store/collectionStore'
import { useDeckStore } from '../store/deckStore'
import { useWishlistStore } from '../store/wishlistStore'
import type { ChatMessage, ProposedAction } from '../types/assistant'

/** Compact text summary of the user's account, sent as context on every request (function is stateless). */
export function buildAssistantContext(): string {
  const collection = useCollectionStore.getState()
  const decks = useDeckStore.getState()
  const wishlist = useWishlistStore.getState()

  const collectionLines = collection.entries.slice(0, 200).map((e) => {
    const card = collection.cardsById[e.cardId]
    return `${e.quantity}x ${card?.name ?? '?'}${e.foil ? ' (foil)' : ''} [${e.condition}]${e.forTrade ? ' [for trade]' : ''}`
  })

  const deckLines = decks.decks.map((d) => `- ${d.name} (${d.format})`)

  let currentDeckLines: string[] = []
  if (decks.currentDeckId) {
    const deck = decks.decks.find((d) => d.id === decks.currentDeckId)
    if (deck) {
      const cards = decks.deckCards.map((dc) => {
        const card = decks.cardsById[dc.cardId]
        return `${dc.quantity}x ${card?.name ?? '?'} [${dc.board}]`
      })
      currentDeckLines = [`Currently open deck: "${deck.name}" (${deck.format})`, ...cards]
    }
  }

  const wishlistLines = wishlist.entries.map((e) => {
    const card = wishlist.cardsById[e.cardId]
    return `${e.quantity}x ${card?.name ?? '?'} (priority: ${e.priority})`
  })

  return [
    `Collection (${collection.entries.length} entries):`,
    collectionLines.length ? collectionLines.join('\n') : '(empty)',
    '',
    `Decks (${decks.decks.length}):`,
    deckLines.length ? deckLines.join('\n') : '(none)',
    '',
    ...currentDeckLines,
    '',
    `Wishlist (${wishlist.entries.length}):`,
    wishlistLines.length ? wishlistLines.join('\n') : '(empty)',
  ].join('\n')
}

export interface AssistantResponse {
  reply: string
  actions: ProposedAction[]
  error?: string
}

export async function callAssistant(messages: ChatMessage[]): Promise<AssistantResponse> {
  const res = await fetch('/api/assistant', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ messages, context: buildAssistantContext() }),
  })

  if (!res.ok) {
    const body = await res.json().catch(() => null)
    return { reply: '', actions: [], error: body?.error ?? `Assistant request failed (${res.status})` }
  }

  const data = (await res.json()) as { reply: string; actions: ProposedAction[] }
  return { reply: data.reply, actions: data.actions ?? [] }
}
