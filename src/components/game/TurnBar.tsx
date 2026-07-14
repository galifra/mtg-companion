import type { GameRoom } from '../../types/game'
import { PHASES, PHASE_LABELS } from '../../types/game'
import { useGameStore } from '../../store/gameStore'

export function TurnBar({ room }: { room: GameRoom }) {
  const nextPhase = useGameStore((s) => s.nextPhase)
  const passTurn = useGameStore((s) => s.passTurn)
  const activePlayer = room.turn.activePlayerUid ? room.players[room.turn.activePlayerUid] : null

  return (
    <div className="mb-3 flex flex-wrap items-center gap-3 rounded-lg border border-white/10 bg-[#16141c] px-3 py-2">
      <span className="text-xs text-white/50">Turn {room.turn.turnNumber}</span>
      <span className="text-sm font-medium text-amber-300">{activePlayer?.displayName ?? '—'}</span>
      <div className="flex gap-1">
        {PHASES.map((p) => (
          <span
            key={p}
            className={`rounded px-1.5 py-0.5 text-[10px] ${p === room.turn.phase ? 'bg-amber-500 text-black' : 'bg-white/5 text-white/40'}`}
          >
            {PHASE_LABELS[p]}
          </span>
        ))}
      </div>
      <button onClick={nextPhase} className="ml-auto rounded border border-white/15 px-2 py-1 text-xs text-white/70 hover:border-amber-400/50">
        Next phase
      </button>
      <button onClick={passTurn} className="rounded bg-amber-500 px-2 py-1 text-xs font-medium text-black hover:bg-amber-400">
        Pass turn
      </button>
    </div>
  )
}
