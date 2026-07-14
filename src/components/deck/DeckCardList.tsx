import { useMemo } from 'react'
import { useDeckStore } from '../../store/deckStore'
import type { DeckBoard } from '../../types/deck'
import type { ScryfallCard } from '../../types/card'

const BOARD_LABELS: Record<DeckBoard, string> = {
  commander: 'Commander',
  main: 'Main deck',
  sideboard: 'Sideboard',
  maybeboard: 'Maybeboard',
}

function BoardSection({ board }: { board: DeckBoard }) {
  const deckCards = useDeckStore((s) => s.deckCards)
  const cardsById = useDeckStore((s) => s.cardsById)
  const setQuantity = useDeckStore((s) => s.setQuantity)
  const removeDeckCard = useDeckStore((s) => s.removeDeckCard)
  const moveBoard = useDeckStore((s) => s.moveBoard)

  const items = useMemo(() => {
    return deckCards
      .filter((c) => c.board === board)
      .map((c) => ({ deckCard: c, card: cardsById[c.cardId] as ScryfallCard | undefined }))
      .filter((x) => x.card)
      .sort((a, b) => a.card!.name.localeCompare(b.card!.name))
  }, [deckCards, cardsById, board])

  const count = items.reduce((sum, i) => sum + i.deckCard.quantity, 0)

  if (items.length === 0 && board !== 'main' && board !== 'commander') return null

  return (
    <div className="mb-4">
      <h3 className="mb-1.5 flex items-baseline gap-2 text-xs font-semibold uppercase tracking-wide text-white/50">
        {BOARD_LABELS[board]} <span className="text-white/30">({count})</span>
      </h3>
      {items.length === 0 ? (
        <p className="text-xs text-white/30">No cards yet.</p>
      ) : (
        <ul className="divide-y divide-white/5 rounded-md border border-white/10">
          {items.map(({ deckCard, card }) => (
            <li key={deckCard.id} className="flex items-center gap-2 px-2 py-1.5 text-sm hover:bg-white/5">
              <input
                type="number"
                min={0}
                value={deckCard.quantity}
                onChange={(e) => setQuantity(deckCard.id, Math.max(0, Number(e.target.value)))}
                className="w-12 rounded border border-white/15 bg-[#1a1822] px-1 py-0.5 text-center text-xs text-white"
              />
              <span className="flex-1 truncate text-white/85">{card!.name}</span>
              <span className="text-xs text-white/40">{card!.mana_cost}</span>
              <span className="w-14 text-right text-xs text-emerald-400">
                {card!.prices.usd ? `$${(Number(card!.prices.usd) * deckCard.quantity).toFixed(2)}` : '—'}
              </span>
              {board !== 'commander' && (
                <select
                  value={board}
                  onChange={(e) => moveBoard(deckCard.id, e.target.value as DeckBoard)}
                  className="rounded border border-white/15 bg-[#1a1822] px-1 py-0.5 text-xs text-white/70"
                >
                  <option value="main">Main</option>
                  <option value="sideboard">Side</option>
                  <option value="maybeboard">Maybe</option>
                </select>
              )}
              <button onClick={() => removeDeckCard(deckCard.id)} className="text-white/30 hover:text-red-400">
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export function DeckCardList({ isCommanderFormat }: { isCommanderFormat: boolean }) {
  return (
    <div>
      {isCommanderFormat && <BoardSection board="commander" />}
      <BoardSection board="main" />
      <BoardSection board="sideboard" />
      <BoardSection board="maybeboard" />
    </div>
  )
}
