import { useState } from 'react'
import type { ScryfallCard } from '../../types/card'
import { cardImage } from '../../types/card'
import { useGameStore } from '../../store/gameStore'

export function HandStrip({ hand, cardsById }: { hand: string[]; cardsById: Record<string, ScryfallCard> }) {
  const playToBattlefield = useGameStore((s) => s.playToBattlefield)
  const moveCard = useGameStore((s) => s.moveCard)
  const [openIdx, setOpenIdx] = useState<number | null>(null)

  if (hand.length === 0) {
    return <p className="text-xs text-white/30">Hand is empty.</p>
  }

  return (
    <div className="flex flex-wrap gap-2">
      {hand.map((cardId, i) => {
        const card = cardsById[cardId]
        return (
          <div key={`${cardId}-${i}`} className="relative">
            <button onClick={() => setOpenIdx(openIdx === i ? null : i)} className="block w-16 overflow-hidden rounded border border-white/15">
              {card ? (
                <img src={cardImage(card, 'small')} alt={card.name} className="w-full" />
              ) : (
                <div className="aspect-[63/88] w-full bg-[#2a2735]" />
              )}
            </button>
            {openIdx === i && (
              <div className="absolute bottom-full left-1/2 z-50 mb-1 w-32 -translate-x-1/2 rounded-md border border-white/15 bg-[#1a1822] p-1 text-[11px] shadow-xl">
                <button
                  onClick={() => { playToBattlefield(cardId, 'hand', 20 + Math.random() * 60, 30 + Math.random() * 40); setOpenIdx(null) }}
                  className="block w-full rounded px-2 py-1 text-left text-emerald-300 hover:bg-white/10"
                >
                  Play to battlefield
                </button>
                <button onClick={() => { moveCard(cardId, 'hand', 'graveyard'); setOpenIdx(null) }} className="block w-full rounded px-2 py-1 text-left text-white/80 hover:bg-white/10">
                  To graveyard
                </button>
                <button onClick={() => { moveCard(cardId, 'hand', 'exile'); setOpenIdx(null) }} className="block w-full rounded px-2 py-1 text-left text-white/80 hover:bg-white/10">
                  To exile
                </button>
                <button onClick={() => setOpenIdx(null)} className="block w-full rounded px-2 py-1 text-left text-white/40 hover:bg-white/10">
                  Cancel
                </button>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
