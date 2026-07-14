import { useMemo, useState } from 'react'
import { useCollectionStore } from '../../store/collectionStore'
import { cardImage } from '../../types/card'

type SortKey = 'name' | 'quantity' | 'price' | 'dateAdded'

export function CollectionTable() {
  const entries = useCollectionStore((s) => s.entries)
  const cardsById = useCollectionStore((s) => s.cardsById)
  const updateEntry = useCollectionStore((s) => s.updateEntry)
  const removeEntry = useCollectionStore((s) => s.removeEntry)
  const [filter, setFilter] = useState('')
  const [sortKey, setSortKey] = useState<SortKey>('dateAdded')

  const rows = useMemo(() => {
    const filtered = entries.filter((e) => {
      const card = cardsById[e.cardId]
      if (!card) return false
      return card.name.toLowerCase().includes(filter.toLowerCase())
    })
    return filtered.sort((a, b) => {
      const cardA = cardsById[a.cardId]
      const cardB = cardsById[b.cardId]
      if (sortKey === 'name') return cardA.name.localeCompare(cardB.name)
      if (sortKey === 'quantity') return b.quantity - a.quantity
      if (sortKey === 'price') {
        const pa = Number((a.foil ? cardA.prices.usd_foil : cardA.prices.usd) ?? 0)
        const pb = Number((b.foil ? cardB.prices.usd_foil : cardB.prices.usd) ?? 0)
        return pb - pa
      }
      return b.dateAdded.localeCompare(a.dateAdded)
    })
  }, [entries, cardsById, filter, sortKey])

  if (entries.length === 0) {
    return <p className="mt-6 text-sm text-white/40">Your collection is empty. Search above to add your first card.</p>
  }

  return (
    <div className="mt-4">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <input
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Filter by name…"
          className="rounded-md border border-white/15 bg-[#1a1822] px-2 py-1 text-sm text-white placeholder:text-white/40"
        />
        <select
          value={sortKey}
          onChange={(e) => setSortKey(e.target.value as SortKey)}
          className="rounded-md border border-white/15 bg-[#1a1822] px-2 py-1 text-sm text-white"
        >
          <option value="dateAdded">Recently added</option>
          <option value="name">Name</option>
          <option value="quantity">Quantity</option>
          <option value="price">Price</option>
        </select>
        <span className="text-xs text-white/40">{rows.length} of {entries.length} entries</span>
      </div>

      <div className="overflow-hidden rounded-lg border border-white/10">
        <table className="w-full text-left text-sm">
          <thead className="bg-white/5 text-xs uppercase tracking-wide text-white/50">
            <tr>
              <th className="px-3 py-2"></th>
              <th className="px-3 py-2">Card</th>
              <th className="px-3 py-2">Set</th>
              <th className="px-3 py-2">Qty</th>
              <th className="px-3 py-2">Cond.</th>
              <th className="px-3 py-2">Foil</th>
              <th className="px-3 py-2">Price</th>
              <th className="px-3 py-2">Total</th>
              <th className="px-3 py-2">Trade</th>
              <th className="px-3 py-2"></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((e) => {
              const card = cardsById[e.cardId]
              const price = Number((e.foil ? card.prices.usd_foil : card.prices.usd) ?? 0)
              return (
                <tr key={e.id} className="border-t border-white/5 hover:bg-white/5">
                  <td className="px-3 py-2">
                    <img src={cardImage(card, 'small')} alt={card.name} className="h-10 w-auto rounded" />
                  </td>
                  <td className="px-3 py-2 text-white/90">{card.name}</td>
                  <td className="px-3 py-2 text-white/50">{card.set.toUpperCase()}</td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      min={0}
                      value={e.quantity}
                      onChange={(ev) => updateEntry(e.id, { quantity: Math.max(0, Number(ev.target.value)) })}
                      className="w-14 rounded border border-white/15 bg-[#1a1822] px-1 py-0.5 text-white"
                    />
                  </td>
                  <td className="px-3 py-2 text-white/60">{e.condition}</td>
                  <td className="px-3 py-2">
                    <input
                      type="checkbox"
                      checked={e.foil}
                      onChange={(ev) => updateEntry(e.id, { foil: ev.target.checked })}
                    />
                  </td>
                  <td className="px-3 py-2 text-white/70">{price ? `$${price.toFixed(2)}` : '—'}</td>
                  <td className="px-3 py-2 font-medium text-emerald-400">${(price * e.quantity).toFixed(2)}</td>
                  <td className="px-3 py-2">
                    <input
                      type="checkbox"
                      checked={Boolean(e.forTrade)}
                      onChange={(ev) => updateEntry(e.id, { forTrade: ev.target.checked })}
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
    </div>
  )
}
