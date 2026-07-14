import { useEffect } from 'react'
import { useCollectionStore } from '../store/collectionStore'
import { TradeBinderList } from '../components/trade/TradeBinderList'
import { BuylistPanel } from '../components/trade/BuylistPanel'

export function TradeBinderPage() {
  const init = useCollectionStore((s) => s.init)
  const entries = useCollectionStore((s) => s.entries)

  useEffect(() => {
    if (entries.length === 0) init()
  }, [entries.length, init])

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <h1 className="mb-4 text-xl font-semibold text-white">Trade &amp; Buylist</h1>

      <section className="mb-6 rounded-lg border border-white/10 bg-[#16141c] p-4">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-white/60">Trade binder</h2>
        <TradeBinderList />
      </section>

      <section className="rounded-lg border border-white/10 bg-[#16141c] p-4">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-white/60">Buylist quotes</h2>
        <p className="mb-3 text-xs text-white/40">
          Manually record buy prices you've seen from vendors and compare them against current market price.
        </p>
        <BuylistPanel />
      </section>
    </div>
  )
}
