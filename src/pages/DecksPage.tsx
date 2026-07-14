import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDeckStore } from '../store/deckStore'
import { TRACKED_FORMATS, type Format } from '../types/card'

export function DecksPage() {
  const initDecks = useDeckStore((s) => s.initDecks)
  const decks = useDeckStore((s) => s.decks)
  const createDeck = useDeckStore((s) => s.createDeck)
  const deleteDeck = useDeckStore((s) => s.deleteDeck)
  const navigate = useNavigate()

  const [name, setName] = useState('')
  const [format, setFormat] = useState<Format>('commander')

  useEffect(() => {
    initDecks()
  }, [initDecks])

  async function handleCreate() {
    if (!name.trim()) return
    const deck = await createDeck(name.trim(), format)
    setName('')
    navigate(`/decks/${deck.id}`)
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-6">
      <h1 className="mb-4 text-xl font-semibold text-white">Decks</h1>

      <div className="mb-6 flex flex-wrap items-center gap-2 rounded-lg border border-white/10 bg-[#16141c] p-4">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
          placeholder="New deck name…"
          className="flex-1 rounded-md border border-white/15 bg-[#1a1822] px-3 py-2 text-sm text-white placeholder:text-white/40"
        />
        <select
          value={format}
          onChange={(e) => setFormat(e.target.value as Format)}
          className="rounded-md border border-white/15 bg-[#1a1822] px-3 py-2 text-sm capitalize text-white"
        >
          {TRACKED_FORMATS.map((f) => (
            <option key={f} value={f}>{f}</option>
          ))}
        </select>
        <button
          onClick={handleCreate}
          className="rounded-md bg-amber-500 px-4 py-2 text-sm font-medium text-black hover:bg-amber-400"
        >
          Create deck
        </button>
      </div>

      {decks.length === 0 ? (
        <p className="text-sm text-white/40">No decks yet — create your first one above.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {decks.map((d) => (
            <li key={d.id} className="flex items-center justify-between rounded-lg border border-white/10 bg-[#16141c] p-3">
              <button onClick={() => navigate(`/decks/${d.id}`)} className="text-left">
                <p className="font-medium text-white">{d.name}</p>
                <p className="text-xs capitalize text-white/50">{d.format}</p>
              </button>
              <button
                onClick={() => {
                  if (confirm(`Delete "${d.name}"? This cannot be undone.`)) deleteDeck(d.id)
                }}
                className="text-white/30 hover:text-red-400"
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
