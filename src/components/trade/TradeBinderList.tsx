import { useMemo } from 'react'
import { useCollectionStore } from '../../store/collectionStore'
import { cardImage } from '../../types/card'

export function TradeBinderList() {
  const entries = useCollectionStore((s) => s.entries)
  const cardsById = useCollectionStore((s) => s.cardsById)
  const updateEntry = useCollectionStore((s) => s.updateEntry)

  const tradeEntries = useMemo(
    () => entries.filter((e) => e.forTrade && cardsById[e.cardId]).sort((a, b) => cardsById[a.cardId].name.localeCompare(cardsById[b.cardId].name)),
    [entries, cardsById],
  )

  const totalValue = tradeEntries.reduce((sum, e) => {
    const card = cardsById[e.cardId]
    const price = Number((e.foil ? card.prices.usd_foil : card.prices.usd) ?? 0)
    return sum + price * e.quantity
  }, 0)

  if (tradeEntries.length === 0) {
    return (
      <p className="text-sm text-white/40">
        No cards marked for trade yet. Go to your <span className="text-white/60">Collection</span> and check the
        "Trade" box on cards you're willing to trade away.
      </p>
    )
  }

  return (
    <div>
      <p className="mb-2 text-xs text-white/50">
        {tradeEntries.length} card{tradeEntries.length === 1 ? '' : 's'} · binder value{' '}
        <span className="font-medium text-emerald-400">${totalValue.toFixed(2)}</span>
      </p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6">
        {tradeEntries.map((e) => {
          const card = cardsById[e.cardId]
          const price = Number((e.foil ? card.prices.usd_foil : card.prices.usd) ?? 0)
          return (
            <div key={e.id} className="overflow-hidden rounded-md border border-white/10 bg-[#1a1822]">
              <img src={cardImage(card, 'normal')} alt={card.name} className="aspect-[63/88] w-full object-cover" />
              <div className="p-1.5 text-center">
                <p className="truncate text-xs text-white/80">{card.name}</p>
                <p className="text-xs text-emerald-400">${price.toFixed(2)} × {e.quantity}</p>
                <button
                  onClick={() => updateEntry(e.id, { forTrade: false })}
                  className="mt-1 w-full rounded bg-white/10 py-0.5 text-[10px] text-white/60 hover:bg-white/20"
                >
                  Remove from binder
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
