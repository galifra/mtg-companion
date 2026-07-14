import { useEffect, useState } from 'react'
import { CardSearchBox } from '../shared/CardSearchBox'
import { cardImage } from '../../types/card'
import type { ScryfallCard } from '../../types/card'
import { useBuylistStore } from '../../store/buylistStore'
import { getCardById } from '../../lib/scryfall'

export function BuylistPanel() {
  const init = useBuylistStore((s) => s.init)
  const quotes = useBuylistStore((s) => s.quotes)
  const addQuote = useBuylistStore((s) => s.addQuote)
  const removeQuote = useBuylistStore((s) => s.removeQuote)

  const [selected, setSelected] = useState<ScryfallCard | null>(null)
  const [vendor, setVendor] = useState('')
  const [price, setPrice] = useState('')
  const [cardsById, setCardsById] = useState<Record<string, ScryfallCard>>({})

  useEffect(() => {
    init()
  }, [init])

  useEffect(() => {
    const missing = Array.from(new Set(quotes.map((q) => q.cardId))).filter((id) => !cardsById[id])
    if (missing.length === 0) return
    Promise.all(missing.map((id) => getCardById(id).catch(() => null))).then((cards) => {
      setCardsById((prev) => {
        const next = { ...prev }
        cards.forEach((c) => {
          if (c) next[c.id] = c
        })
        return next
      })
    })
  }, [quotes, cardsById])

  async function handleAdd() {
    if (!selected || !vendor.trim() || !price) return
    await addQuote(selected.id, vendor.trim(), Number(price))
    setSelected(null)
    setVendor('')
    setPrice('')
  }

  return (
    <div>
      <div className="mb-3 space-y-2">
        <CardSearchBox onSelect={setSelected} placeholder="Search for a card to record a buylist quote…" />
        {selected && (
          <div className="flex flex-wrap items-center gap-2 rounded-md border border-white/10 bg-[#1a1822] p-2">
            <img src={cardImage(selected, 'small')} alt={selected.name} className="h-14 rounded" />
            <span className="text-sm text-white">{selected.name}</span>
            <span className="text-xs text-white/40">market ${selected.prices.usd ?? '—'}</span>
            <input
              value={vendor}
              onChange={(e) => setVendor(e.target.value)}
              placeholder="Vendor (e.g. Card Kingdom)"
              className="rounded border border-white/15 bg-[#16141c] px-2 py-1 text-sm text-white placeholder:text-white/40"
            />
            <input
              type="number"
              step="0.01"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="Quote $"
              className="w-24 rounded border border-white/15 bg-[#16141c] px-2 py-1 text-sm text-white placeholder:text-white/40"
            />
            <button
              onClick={handleAdd}
              className="rounded-md bg-amber-500 px-3 py-1 text-sm font-medium text-black hover:bg-amber-400"
            >
              Save quote
            </button>
          </div>
        )}
      </div>

      {quotes.length === 0 ? (
        <p className="text-sm text-white/40">No buylist quotes recorded yet.</p>
      ) : (
        <table className="w-full text-left text-sm">
          <thead className="text-xs uppercase tracking-wide text-white/50">
            <tr>
              <th className="py-1">Card</th>
              <th className="py-1">Vendor</th>
              <th className="py-1">Quote</th>
              <th className="py-1">Market</th>
              <th className="py-1">Spread</th>
              <th className="py-1"></th>
            </tr>
          </thead>
          <tbody>
            {quotes.map((q) => {
              const card = cardsById[q.cardId]
              const market = card?.prices.usd ? Number(card.prices.usd) : null
              const spread = market != null ? q.priceUsd - market : null
              return (
                <tr key={q.id} className="border-t border-white/5">
                  <td className="py-1.5 text-white/90">{card?.name ?? '…'}</td>
                  <td className="py-1.5 text-white/60">{q.vendor}</td>
                  <td className="py-1.5 text-white/80">${q.priceUsd.toFixed(2)}</td>
                  <td className="py-1.5 text-white/50">{market != null ? `$${market.toFixed(2)}` : '—'}</td>
                  <td className={`py-1.5 font-medium ${spread != null && spread >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {spread != null ? `${spread >= 0 ? '+' : ''}$${spread.toFixed(2)}` : '—'}
                  </td>
                  <td className="py-1.5">
                    <button onClick={() => removeQuote(q.id)} className="text-white/30 hover:text-red-400">✕</button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
    </div>
  )
}
