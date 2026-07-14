import { useEffect, useMemo } from 'react'
import { useWishlistStore, selectPriceAlerts } from '../store/wishlistStore'
import { AddWishlistPanel } from '../components/wishlist/AddWishlistPanel'
import { WishlistTable } from '../components/wishlist/WishlistTable'
import { cardImage } from '../types/card'

export function WishlistPage() {
  const init = useWishlistStore((s) => s.init)
  const entries = useWishlistStore((s) => s.entries)
  const cardsById = useWishlistStore((s) => s.cardsById)
  const alerts = useMemo(() => selectPriceAlerts({ entries, cardsById }), [entries, cardsById])

  useEffect(() => {
    init()
  }, [init])

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <div className="mb-4">
        <h1 className="text-xl font-semibold text-white">Wishlist</h1>
        <p className="text-sm text-white/50">{entries.length} card{entries.length === 1 ? '' : 's'} tracked</p>
      </div>

      {alerts.length > 0 && (
        <div className="mb-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-emerald-300">
            {alerts.length} price alert{alerts.length === 1 ? '' : 's'} triggered
          </p>
          <div className="flex flex-wrap gap-3">
            {alerts.map(({ entry, card }) => (
              <div key={entry.id} className="flex items-center gap-2 rounded-md bg-black/20 px-2 py-1">
                <img src={cardImage(card, 'small')} alt={card.name} className="h-8 w-auto rounded" />
                <span className="text-sm text-white">{card.name}</span>
                <span className="text-xs text-emerald-300">
                  ${Number(card.prices.usd).toFixed(2)} ≤ ${entry.maxPriceUsd?.toFixed(2)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <AddWishlistPanel />
      <WishlistTable />
    </div>
  )
}
