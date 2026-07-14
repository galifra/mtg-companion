import { useRef } from 'react'
import { DndContext, type DragEndEvent } from '@dnd-kit/core'
import type { PlayerGameState } from '../../types/game'
import type { ScryfallCard } from '../../types/card'
import { BattlefieldCardView } from './BattlefieldCardView'
import { useGameStore } from '../../store/gameStore'

interface Props {
  player: PlayerGameState
  cardsById: Record<string, ScryfallCard>
  interactive: boolean
}

export function Battlefield({ player, cardsById, interactive }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const moveBattlefieldCard = useGameStore((s) => s.moveBattlefieldCard)
  const cards = Object.values(player.battlefield)

  function handleDragEnd(event: DragEndEvent) {
    const container = containerRef.current
    if (!container) return
    const card = player.battlefield[event.active.id as string]
    if (!card) return
    const rect = container.getBoundingClientRect()
    const deltaXPct = (event.delta.x / rect.width) * 100
    const deltaYPct = (event.delta.y / rect.height) * 100
    const x = Math.min(97, Math.max(3, card.x + deltaXPct))
    const y = Math.min(94, Math.max(6, card.y + deltaYPct))
    moveBattlefieldCard(card.instanceId, x, y)
  }

  return (
    <div
      ref={containerRef}
      className={`relative h-56 w-full overflow-hidden rounded-md border border-white/10 ${interactive ? 'bg-emerald-950/20' : 'bg-white/[0.02]'}`}
    >
      {cards.length === 0 && (
        <p className="absolute inset-0 flex items-center justify-center text-xs text-white/20">
          {interactive ? 'Play cards from your hand here' : 'Empty battlefield'}
        </p>
      )}
      <DndContext onDragEnd={handleDragEnd}>
        {cards.map((c) => (
          <BattlefieldCardView key={c.instanceId} card={c} scryfallCard={cardsById[c.cardId]} interactive={interactive} />
        ))}
      </DndContext>
    </div>
  )
}
