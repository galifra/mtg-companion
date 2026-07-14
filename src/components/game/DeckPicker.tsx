import { useEffect, useState } from 'react'
import { db } from '../../lib/db'
import type { Deck } from '../../types/deck'
import { useGameStore } from '../../store/gameStore'

export function DeckPicker() {
  const loadDeck = useGameStore((s) => s.loadDeck)
  const [decks, setDecks] = useState<Deck[]>([])
  const [selected, setSelected] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    db.decks.orderBy('updatedAt').reverse().toArray().then(setDecks)
  }, [])

  async function handleLoad() {
    if (!selected) return
    setLoading(true)
    await loadDeck(selected)
    setLoading(false)
  }

  return (
    <div className="rounded-lg border border-white/10 bg-[#16141c] p-4">
      <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-white/60">Bring a deck</h2>
      {decks.length === 0 ? (
        <p className="text-sm text-white/40">
          You don't have any decks yet. Build one in the Decks tab first, then come back here.
        </p>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
            className="rounded-md border border-white/15 bg-[#1a1822] px-3 py-2 text-sm text-white"
          >
            <option value="">Choose a deck…</option>
            {decks.map((d) => (
              <option key={d.id} value={d.id}>{d.name} ({d.format})</option>
            ))}
          </select>
          <button
            onClick={handleLoad}
            disabled={!selected || loading}
            className="rounded-md bg-amber-500 px-4 py-2 text-sm font-medium text-black hover:bg-amber-400 disabled:opacity-40"
          >
            {loading ? 'Shuffling…' : 'Shuffle in & draw opening hand'}
          </button>
        </div>
      )}
    </div>
  )
}
