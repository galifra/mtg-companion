import { useState } from 'react'
import type { ScryfallCard } from '../../types/card'
import { cardImage } from '../../types/card'

interface Props {
  label: string
  cardIds: string[]
  cardsById: Record<string, ScryfallCard>
  faceDown?: boolean
  onAction?: { label: string; onClick: () => void }
  onCardClick?: (cardId: string) => void
  cardClickLabel?: string
}

export function ZonePile({ label, cardIds, cardsById, faceDown, onAction, onCardClick, cardClickLabel }: Props) {
  const [open, setOpen] = useState(false)
  const topCard = !faceDown ? cardsById[cardIds[cardIds.length - 1]] : undefined

  return (
    <div className="flex flex-col items-center gap-1">
      <button
        onClick={() => !faceDown && cardIds.length > 0 && setOpen(true)}
        className="relative flex h-16 w-12 items-center justify-center overflow-hidden rounded border border-white/15 bg-[#1a1822]"
      >
        {topCard ? (
          <img src={cardImage(topCard, 'small')} alt={topCard.name} className="h-full w-full object-cover" />
        ) : (
          <span className="text-[10px] text-white/30">{faceDown ? '🂠' : '—'}</span>
        )}
        {cardIds.length > 0 && (
          <span className="absolute bottom-0 right-0 rounded-tl bg-black/80 px-1 text-[9px] text-white">{cardIds.length}</span>
        )}
      </button>
      <span className="text-[10px] text-white/40">{label}</span>
      {onAction && (
        <button onClick={onAction.onClick} className="text-[9px] text-amber-300 hover:underline">
          {onAction.label}
        </button>
      )}

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={() => setOpen(false)}>
          <div className="max-h-[80vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-white/10 bg-[#16141c] p-4" onClick={(e) => e.stopPropagation()}>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">{label} ({cardIds.length})</h3>
              <button onClick={() => setOpen(false)} className="text-white/50 hover:text-white">✕</button>
            </div>
            <div className="grid grid-cols-5 gap-2 sm:grid-cols-7">
              {cardIds.map((id, i) => {
                const c = cardsById[id]
                return (
                  <div key={`${id}-${i}`} className="flex flex-col items-center gap-1">
                    {c ? (
                      <img src={cardImage(c, 'small')} alt={c.name} className="rounded border border-white/10" />
                    ) : (
                      <div className="aspect-[63/88] w-full rounded bg-[#2a2735]" />
                    )}
                    {onCardClick && (
                      <button
                        onClick={() => { onCardClick(id); setOpen(false) }}
                        className="w-full rounded bg-emerald-600/80 py-0.5 text-[10px] text-white hover:bg-emerald-500"
                      >
                        {cardClickLabel ?? 'Play'}
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
