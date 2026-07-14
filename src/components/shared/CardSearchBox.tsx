import { useEffect, useRef, useState } from 'react'
import { autocomplete, getCardByExactName, ScryfallError } from '../../lib/scryfall'
import type { ScryfallCard } from '../../types/card'

interface CardSearchBoxProps {
  placeholder?: string
  onSelect: (card: ScryfallCard) => void
}

export function CardSearchBox({ placeholder = 'Search for a card...', onSelect }: CardSearchBoxProps) {
  const [query, setQuery] = useState('')
  const [suggestions, setSuggestions] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    if (query.trim().length < 2) {
      setSuggestions([])
      return
    }
    debounceRef.current = setTimeout(async () => {
      try {
        const results = await autocomplete(query)
        setSuggestions(results)
        setOpen(true)
      } catch {
        // ignore autocomplete failures
      }
    }, 200)
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [query])

  async function selectName(name: string) {
    setLoading(true)
    setError(null)
    setOpen(false)
    try {
      const card = await getCardByExactName(name)
      onSelect(card)
      setQuery('')
      setSuggestions([])
    } catch (e) {
      setError(e instanceof ScryfallError ? e.message : 'Failed to load card.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="relative">
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onFocus={() => suggestions.length > 0 && setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && suggestions.length > 0) selectName(suggestions[0])
          if (e.key === 'Escape') setOpen(false)
        }}
        placeholder={placeholder}
        className="w-full rounded-md border border-white/15 bg-[#1a1822] px-3 py-2 text-sm text-white placeholder:text-white/40 focus:border-amber-400/60 focus:outline-none"
      />
      {loading && <span className="absolute right-3 top-2.5 text-xs text-white/40">Loading…</span>}
      {error && <p className="mt-1 text-xs text-red-400">{error}</p>}
      {open && suggestions.length > 0 && (
        <ul className="absolute z-20 mt-1 max-h-64 w-full overflow-auto rounded-md border border-white/10 bg-[#1a1822] shadow-xl">
          {suggestions.map((name) => (
            <li key={name}>
              <button
                type="button"
                onClick={() => selectName(name)}
                className="block w-full px-3 py-2 text-left text-sm text-white/85 hover:bg-amber-400/10"
              >
                {name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
