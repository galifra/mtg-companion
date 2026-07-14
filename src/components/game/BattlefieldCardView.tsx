import { useDraggable } from '@dnd-kit/core'
import { CSS } from '@dnd-kit/utilities'
import { useState } from 'react'
import type { BattlefieldCard } from '../../types/game'
import type { ScryfallCard } from '../../types/card'
import { cardImage } from '../../types/card'
import { useGameStore } from '../../store/gameStore'

interface Props {
  card: BattlefieldCard
  scryfallCard: ScryfallCard | undefined
  interactive: boolean
}

export function BattlefieldCardView({ card, scryfallCard, interactive }: Props) {
  const toggleTap = useGameStore((s) => s.toggleTap)
  const adjustCounter = useGameStore((s) => s.adjustCounter)
  const returnToHand = useGameStore((s) => s.returnToHand)
  const [menuOpen, setMenuOpen] = useState(false)

  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: card.instanceId,
    disabled: !interactive,
  })

  const counterEntries = Object.entries(card.counters).filter(([, v]) => v !== 0)

  return (
    <div
      ref={setNodeRef}
      style={{
        position: 'absolute',
        left: `${card.x}%`,
        top: `${card.y}%`,
        zIndex: isDragging ? 999 : card.zIndex,
        transform: CSS.Translate.toString(transform),
      }}
      className="w-16 -translate-x-1/2 -translate-y-1/2 touch-none select-none"
    >
      <div
        {...listeners}
        {...attributes}
        onClick={() => interactive && setMenuOpen((o) => !o)}
        className={`relative cursor-grab overflow-hidden rounded border border-white/20 shadow-lg active:cursor-grabbing ${card.tapped ? 'rotate-90' : ''}`}
      >
        {card.isToken ? (
          <div className="flex aspect-[63/88] items-center justify-center bg-purple-950 p-1 text-center text-[9px] text-purple-200">
            {card.tokenLabel}
          </div>
        ) : scryfallCard ? (
          <img src={cardImage(scryfallCard, 'small')} alt={scryfallCard.name} className="w-full" draggable={false} />
        ) : (
          <div className="aspect-[63/88] w-full bg-[#2a2735]" />
        )}
        {counterEntries.length > 0 && (
          <div className="absolute bottom-0 left-0 right-0 flex flex-wrap gap-0.5 bg-black/70 p-0.5">
            {counterEntries.map(([kind, v]) => (
              <span key={kind} className="rounded bg-amber-500/80 px-1 text-[8px] font-bold text-black">
                {kind}:{v}
              </span>
            ))}
          </div>
        )}
      </div>

      {menuOpen && interactive && (
        <div
          className="absolute left-1/2 top-full z-[1000] mt-1 w-32 -translate-x-1/2 rounded-md border border-white/15 bg-[#1a1822] p-1 text-[11px] shadow-xl"
          onClick={(e) => e.stopPropagation()}
        >
          <button onClick={() => { toggleTap(card.instanceId); setMenuOpen(false) }} className="block w-full rounded px-2 py-1 text-left text-white/80 hover:bg-white/10">
            {card.tapped ? 'Untap' : 'Tap'}
          </button>
          <button onClick={() => adjustCounter(card.instanceId, '+1/+1', 1)} className="block w-full rounded px-2 py-1 text-left text-white/80 hover:bg-white/10">
            +1/+1 counter
          </button>
          <button onClick={() => adjustCounter(card.instanceId, '-1/-1', 1)} className="block w-full rounded px-2 py-1 text-left text-white/80 hover:bg-white/10">
            -1/-1 counter
          </button>
          <button onClick={() => { returnToHand(card.instanceId); setMenuOpen(false) }} className="block w-full rounded px-2 py-1 text-left text-red-300 hover:bg-white/10">
            {card.isToken ? 'Remove' : 'Return to hand'}
          </button>
          <button onClick={() => setMenuOpen(false)} className="block w-full rounded px-2 py-1 text-left text-white/40 hover:bg-white/10">
            Close
          </button>
        </div>
      )}
    </div>
  )
}
