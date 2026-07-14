import { useState } from 'react'
import type { ScryfallCard } from '../../types/card'
import { cardImage } from '../../types/card'
import type { ResolvedDeckCard } from '../../lib/legality'

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function expandPool(cards: ResolvedDeckCard[]): ScryfallCard[] {
  const pool: ScryfallCard[] = []
  for (const c of cards) {
    if (c.board !== 'main') continue
    for (let i = 0; i < c.quantity; i++) pool.push(c.card)
  }
  return pool
}

export function PlaytestPanel({ mainCards }: { mainCards: ResolvedDeckCard[] }) {
  const [library, setLibrary] = useState<ScryfallCard[] | null>(null)
  const [hand, setHand] = useState<ScryfallCard[]>([])
  const [mulligans, setMulligans] = useState(0)

  function startGame() {
    const pool = shuffle(expandPool(mainCards))
    const opening = pool.slice(0, 7)
    setLibrary(pool.slice(7))
    setHand(opening)
    setMulligans(0)
  }

  function mulligan() {
    if (!library) return
    const pool = shuffle([...library, ...hand])
    const opening = pool.slice(0, 7)
    setLibrary(pool.slice(7))
    setHand(opening)
    setMulligans((m) => m + 1)
  }

  function drawCard() {
    if (!library || library.length === 0) return
    setHand((h) => [...h, library[0]])
    setLibrary((l) => (l ? l.slice(1) : l))
  }

  const totalPoolSize = expandPool(mainCards).length

  return (
    <div>
      {totalPoolSize < 7 ? (
        <p className="text-sm text-white/40">Add at least 7 main-deck cards to start a playtest hand.</p>
      ) : library === null ? (
        <button
          onClick={startGame}
          className="rounded-md bg-amber-500 px-4 py-2 text-sm font-medium text-black hover:bg-amber-400"
        >
          Draw opening hand
        </button>
      ) : (
        <div>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <button onClick={mulligan} className="rounded-md border border-white/15 px-3 py-1.5 text-xs text-white/80 hover:border-amber-400/50">
              Mulligan ({mulligans} taken)
            </button>
            <button
              onClick={drawCard}
              disabled={library.length === 0}
              className="rounded-md border border-white/15 px-3 py-1.5 text-xs text-white/80 hover:border-amber-400/50 disabled:opacity-30"
            >
              Draw a card
            </button>
            <button onClick={startGame} className="rounded-md border border-white/15 px-3 py-1.5 text-xs text-white/80 hover:border-amber-400/50">
              New hand
            </button>
            <span className="text-xs text-white/40">{library.length} cards left in library</span>
          </div>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
            {hand.map((card, i) => (
              <img
                key={`${card.id}-${i}`}
                src={cardImage(card, 'normal')}
                alt={card.name}
                className="w-full rounded-md border border-white/10"
              />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
