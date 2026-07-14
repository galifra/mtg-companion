import { useMemo } from 'react'
import { useWishlistStore } from '../../store/wishlistStore'
import { cardImage } from '../../types/card'
import { PriceSparkline } from '../shared/PriceSparkline'

const PRIORITY_COLOR: Record<string, string> = {
  high: 'text-red-300',
  medium: 'text-amber-300',
  low: 'text-white/50',
}

export function WishlistTable() {
  const entries = useWishlistStore((s) => s.entries)
  const cardsById = useWishlistStore((s) => s.cardsById)
  const updateEntry = useWishlistStore((s) => s.updateEntry)
  const removeEntry = useWishlistStore((s) => s.removeEntry)

  const rows = useMemo(() => {
    const priorityRank = { high: 0, medium: 1, low: 2 }
    return [...entries]
      .filter((e) => cardsById[e.cardId])
      .sort((a, b) => priorityRank[a.priority] - priorityRank[b.priority])
  }, [entries, cardsById])

  if (entries.length === 0) {
    return <p className="mt-6 text-sm text-white/40">Your wishlist is empty. Search above to add cards you want.</p>
  }

  return (
    <div className="mt-4 overflow-hidden rounded-lg border border-white/10">
      <table className="w-full text-left text-sm">
        <thead className="bg-white/5 text-xs uppercase tracking-wide text-white/50">
          <tr>
            <th className="px-3 py-2"></th>
            <th className="px-3 py-2">Card</th>
            <th className="px-3 py-2">Qty</th>
            <th className="px-3 py-2">Priority</th>
            <th className="px-3 py-2">Market</th>
            <th className="px-3 py-2">Trend</th>
            <th className="px-3 py-2">Alert at</th>
            <th className="px-3 py-2"></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((e) => {
            const card = cardsById[e.cardId]
            const price = card.prices.usd ? Number(card.prices.usd) : null
            const hit = e.maxPriceUsd != null && price != null && price <= e.maxPriceUsd
            return (
              <tr key={e.id} className={`border-t border-white/5 hover:bg-white/5 ${hit ? 'bg-emerald-500/5' : ''}`}>
                <td className="px-3 py-2">
                  <img src={cardImage(card, 'small')} alt={card.name} className="h-10 w-auto rounded" />
                </td>
                <td className="px-3 py-2 text-white/90">{card.name}</td>
                <td className="px-3 py-2">
                  <input
                    type="number"
                    min={1}
                    value={e.quantity}
                    onChange={(ev) => updateEntry(e.id, { quantity: Math.max(1, Number(ev.target.value)) })}
                    className="w-14 rounded border border-white/15 bg-[#1a1822] px-1 py-0.5 text-white"
                  />
                </td>
                <td className={`px-3 py-2 font-medium capitalize ${PRIORITY_COLOR[e.priority]}`}>
                  <select
                    value={e.priority}
                    onChange={(ev) => updateEntry(e.id, { priority: ev.target.value as typeof e.priority })}
                    className="rounded border border-white/15 bg-[#1a1822] px-1 py-0.5 capitalize text-inherit"
                  >
                    <option value="high">high</option>
                    <option value="medium">medium</option>
                    <option value="low">low</option>
                  </select>
                </td>
                <td className="px-3 py-2 text-white/70">{price != null ? `$${price.toFixed(2)}` : '—'}</td>
                <td className="px-3 py-2"><PriceSparkline cardId={card.id} /></td>
                <td className="px-3 py-2">
                  <input
                    type="number"
                    step="0.01"
                    value={e.maxPriceUsd ?? ''}
                    placeholder="—"
                    onChange={(ev) =>
                      updateEntry(e.id, { maxPriceUsd: ev.target.value ? Number(ev.target.value) : undefined })
                    }
                    className={`w-20 rounded border px-1 py-0.5 ${hit ? 'border-emerald-400 text-emerald-300' : 'border-white/15 text-white'} bg-[#1a1822]`}
                  />
                </td>
                <td className="px-3 py-2">
                  <button onClick={() => removeEntry(e.id)} className="text-white/40 hover:text-red-400">
                    Remove
                  </button>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
