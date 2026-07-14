import { useState } from 'react'
import { searchCards, ScryfallError } from '../../lib/scryfall'
import { buildScryfallQuery, EMPTY_FILTERS, type DeckSearchFilters } from '../../lib/query'
import type { ManaColor, ScryfallCard, Format } from '../../types/card'
import { cardImage, cardUsdPrice } from '../../types/card'
import { isCommanderEligible } from '../../lib/legality'
import { useDeckStore } from '../../store/deckStore'

const COLORS: ManaColor[] = ['W', 'U', 'B', 'R', 'G']
const RARITIES = ['common', 'uncommon', 'rare', 'mythic']

interface DeckFilterPanelProps {
  format: Format
  isCommanderFormat: boolean
  commanderIdentity?: ManaColor[]
}

export function DeckFilterPanel({ format, isCommanderFormat, commanderIdentity }: DeckFilterPanelProps) {
  const addCard = useDeckStore((s) => s.addCard)
  const setCommander = useDeckStore((s) => s.setCommander)
  const [filters, setFilters] = useState<DeckSearchFilters>(EMPTY_FILTERS)
  const [results, setResults] = useState<ScryfallCard[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [restrictLegal, setRestrictLegal] = useState(true)

  function toggleColor(c: ManaColor) {
    setFilters((f) => ({
      ...f,
      colors: f.colors.includes(c) ? f.colors.filter((x) => x !== c) : [...f.colors, c],
    }))
  }

  function toggleRarity(r: string) {
    setFilters((f) => ({
      ...f,
      rarities: f.rarities.includes(r) ? f.rarities.filter((x) => x !== r) : [...f.rarities, r],
    }))
  }

  async function runSearch() {
    setLoading(true)
    setError(null)
    try {
      const query = buildScryfallQuery(
        filters,
        restrictLegal ? format : undefined,
        isCommanderFormat ? commanderIdentity : undefined,
      )
      const res = await searchCards(query, { order: 'name' })
      setResults(res.data.slice(0, 60))
    } catch (e) {
      setResults([])
      setError(e instanceof ScryfallError ? e.message : 'Search failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="rounded-lg border border-white/10 bg-[#16141c] p-4">
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-white/60">Find cards</h2>

      <div className="space-y-3">
        <input
          value={filters.text}
          onChange={(e) => setFilters((f) => ({ ...f, text: e.target.value }))}
          onKeyDown={(e) => e.key === 'Enter' && runSearch()}
          placeholder="Name or oracle text…"
          className="w-full rounded-md border border-white/15 bg-[#1a1822] px-3 py-2 text-sm text-white placeholder:text-white/40"
        />

        <div className="flex flex-wrap gap-1.5">
          {COLORS.map((c) => (
            <button
              key={c}
              onClick={() => toggleColor(c)}
              className={`h-7 w-7 rounded-full border text-xs font-bold mana-${c} ${
                filters.colors.includes(c) ? 'border-amber-400 bg-white/10' : 'border-white/15'
              }`}
            >
              {c}
            </button>
          ))}
          <label className="ml-1 flex items-center gap-1 text-xs text-white/50">
            <input
              type="checkbox"
              checked={filters.colorExact}
              onChange={(e) => setFilters((f) => ({ ...f, colorExact: e.target.checked }))}
            />
            exact
          </label>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <input
            value={filters.types}
            onChange={(e) => setFilters((f) => ({ ...f, types: e.target.value }))}
            placeholder="Type (creature, instant…)"
            className="rounded-md border border-white/15 bg-[#1a1822] px-2 py-1.5 text-xs text-white placeholder:text-white/40"
          />
          <input
            value={filters.keywords}
            onChange={(e) => setFilters((f) => ({ ...f, keywords: e.target.value }))}
            placeholder="Keywords (flying, trample…)"
            className="rounded-md border border-white/15 bg-[#1a1822] px-2 py-1.5 text-xs text-white placeholder:text-white/40"
          />
        </div>

        <div className="flex flex-wrap gap-1.5 text-xs">
          {RARITIES.map((r) => (
            <button
              key={r}
              onClick={() => toggleRarity(r)}
              className={`rounded px-2 py-1 capitalize ${
                filters.rarities.includes(r) ? 'bg-amber-500 text-black' : 'bg-white/5 text-white/60'
              }`}
            >
              {r}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-4 gap-2">
          <input
            value={filters.cmcMin}
            onChange={(e) => setFilters((f) => ({ ...f, cmcMin: e.target.value }))}
            placeholder="MV min"
            className="rounded-md border border-white/15 bg-[#1a1822] px-2 py-1.5 text-xs text-white placeholder:text-white/40"
          />
          <input
            value={filters.cmcMax}
            onChange={(e) => setFilters((f) => ({ ...f, cmcMax: e.target.value }))}
            placeholder="MV max"
            className="rounded-md border border-white/15 bg-[#1a1822] px-2 py-1.5 text-xs text-white placeholder:text-white/40"
          />
          <input
            value={filters.priceMin}
            onChange={(e) => setFilters((f) => ({ ...f, priceMin: e.target.value }))}
            placeholder="$ min"
            className="rounded-md border border-white/15 bg-[#1a1822] px-2 py-1.5 text-xs text-white placeholder:text-white/40"
          />
          <input
            value={filters.priceMax}
            onChange={(e) => setFilters((f) => ({ ...f, priceMax: e.target.value }))}
            placeholder="$ max"
            className="rounded-md border border-white/15 bg-[#1a1822] px-2 py-1.5 text-xs text-white placeholder:text-white/40"
          />
        </div>

        <label className="flex items-center gap-1.5 text-xs text-white/50">
          <input type="checkbox" checked={restrictLegal} onChange={(e) => setRestrictLegal(e.target.checked)} />
          Only show cards legal in {format}
        </label>

        <button
          onClick={runSearch}
          disabled={loading}
          className="w-full rounded-md bg-amber-500 py-1.5 text-sm font-medium text-black hover:bg-amber-400 disabled:opacity-40"
        >
          {loading ? 'Searching…' : 'Search'}
        </button>
        {error && <p className="text-xs text-red-400">{error}</p>}
      </div>

      {results.length > 0 && (
        <div className="mt-4 grid max-h-[520px] grid-cols-3 gap-2 overflow-y-auto pr-1">
          {results.map((card) => (
            <div key={card.id} className="flex flex-col overflow-hidden rounded-md border border-white/10 bg-[#1a1822]">
              <img src={cardImage(card, 'small')} alt={card.name} className="aspect-[63/88] w-full object-cover" />
              <div className="p-1 text-center text-[10px] text-white/70">
                {card.name}
                <div className="text-emerald-400">{cardUsdPrice(card) != null ? `$${cardUsdPrice(card)!.toFixed(2)}` : '—'}</div>
              </div>
              <div className="flex gap-0.5 p-1">
                <button
                  onClick={() => addCard(card, 'main', 1)}
                  className="flex-1 rounded bg-emerald-600/80 py-0.5 text-[10px] text-white hover:bg-emerald-500"
                >
                  + Main
                </button>
                <button
                  onClick={() => addCard(card, 'sideboard', 1)}
                  className="flex-1 rounded bg-white/10 py-0.5 text-[10px] text-white/80 hover:bg-white/20"
                >
                  + Side
                </button>
                {isCommanderFormat && isCommanderEligible(card) && (
                  <button
                    onClick={() => setCommander(card)}
                    className="flex-1 rounded bg-purple-600/80 py-0.5 text-[10px] text-white hover:bg-purple-500"
                  >
                    Cmdr
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
