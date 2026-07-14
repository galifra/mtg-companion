import type { ScryfallCard } from '../../types/card'
import { cardImage, cardUsdPrice } from '../../types/card'

interface CardTileProps {
  card: ScryfallCard
  onClick?: () => void
  badge?: string
  subtitle?: string
}

export function CardTile({ card, onClick, badge, subtitle }: CardTileProps) {
  const img = cardImage(card, 'normal')
  const price = cardUsdPrice(card)

  return (
    <button
      type="button"
      onClick={onClick}
      className="group relative flex w-full flex-col overflow-hidden rounded-lg border border-white/10 bg-[#1a1822] text-left transition hover:border-amber-400/50 hover:shadow-lg hover:shadow-amber-900/20"
    >
      <div className="aspect-[63/88] w-full bg-[#0f0e13]">
        {img ? (
          <img src={img} alt={card.name} loading="lazy" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center px-2 text-center text-xs text-white/40">
            {card.name}
          </div>
        )}
      </div>
      {badge && (
        <span className="absolute right-1 top-1 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-medium text-amber-300">
          {badge}
        </span>
      )}
      <div className="flex items-center justify-between gap-1 px-2 py-1.5">
        <span className="truncate text-xs text-white/80">{subtitle ?? card.set.toUpperCase()}</span>
        <span className="text-xs font-medium text-emerald-400">{price != null ? `$${price.toFixed(2)}` : '—'}</span>
      </div>
    </button>
  )
}
