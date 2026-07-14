import { useState } from 'react'
import type { GameRoom, PlayerGameState } from '../../types/game'
import type { ScryfallCard } from '../../types/card'
import { useGameStore } from '../../store/gameStore'
import { Battlefield } from './Battlefield'
import { ZonePile } from './ZonePile'
import { HandStrip } from './HandStrip'
import { TokenCreatorModal } from './TokenCreatorModal'

function LifeButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="h-7 w-7 rounded-full border border-white/20 text-sm text-white/80 hover:border-amber-400/50 hover:text-amber-300">
      {label}
    </button>
  )
}

export function PlayerBoard({ room, player, cardsById, isSelf }: { room: GameRoom; player: PlayerGameState; cardsById: Record<string, ScryfallCard>; isSelf: boolean }) {
  const setLife = useGameStore((s) => s.setLife)
  const setPoison = useGameStore((s) => s.setPoison)
  const setCommanderDamage = useGameStore((s) => s.setCommanderDamage)
  const drawCard = useGameStore((s) => s.drawCard)
  const mulliganLondon = useGameStore((s) => s.mulliganLondon)
  const playToBattlefield = useGameStore((s) => s.playToBattlefield)
  const [showTokenCreator, setShowTokenCreator] = useState(false)

  const opponents = Object.values(room.players).filter((p) => p.uid !== player.uid && !p.isSpectator)
  const isActive = room.turn.activePlayerUid === player.uid

  return (
    <div className={`rounded-lg border p-3 ${isActive ? 'border-amber-400/50 bg-amber-500/5' : 'border-white/10 bg-[#16141c]'}`}>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {isActive && <span className="h-2 w-2 rounded-full bg-amber-400" />}
          <span className="font-medium text-white">{player.displayName}</span>
          {isSelf && <span className="text-xs text-white/30">(you)</span>}
          {player.isSpectator && <span className="text-xs text-white/30">(spectator)</span>}
        </div>

        {!player.isSpectator && (
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1">
              {isSelf && <LifeButton label="−" onClick={() => setLife(-1)} />}
              <span className="w-10 text-center text-lg font-bold text-white">{player.life}</span>
              {isSelf && <LifeButton label="+" onClick={() => setLife(1)} />}
            </div>
            <div className="flex items-center gap-1 text-xs text-emerald-300">
              {isSelf && <LifeButton label="−" onClick={() => setPoison(-1)} />}
              <span className="w-8 text-center">☠{player.poison}</span>
              {isSelf && <LifeButton label="+" onClick={() => setPoison(1)} />}
            </div>
          </div>
        )}
      </div>

      {isSelf && opponents.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-2 text-[11px] text-white/50">
          {opponents.map((opp) => (
            <div key={opp.uid} className="flex items-center gap-1 rounded bg-white/5 px-1.5 py-0.5">
              <span>Cmdr dmg from {opp.displayName}:</span>
              <button onClick={() => setCommanderDamage(opp.uid, -1)} className="px-1 hover:text-amber-300">−</button>
              <span className="w-4 text-center text-white">{player.commanderDamage[opp.uid] ?? 0}</span>
              <button onClick={() => setCommanderDamage(opp.uid, 1)} className="px-1 hover:text-amber-300">+</button>
            </div>
          ))}
        </div>
      )}

      {!player.isSpectator && (
        <>
          <Battlefield player={player} cardsById={cardsById} interactive={isSelf} />

          <div className="mt-2 flex items-center justify-between gap-2">
            <div className="flex gap-3">
              <ZonePile
                label="Library"
                cardIds={player.library}
                cardsById={cardsById}
                faceDown
                onAction={isSelf ? { label: 'Draw', onClick: drawCard } : undefined}
              />
              <ZonePile label="Hand" cardIds={player.hand} cardsById={cardsById} faceDown={!isSelf} />
              <ZonePile label="Graveyard" cardIds={player.graveyard} cardsById={cardsById} />
              <ZonePile label="Exile" cardIds={player.exile} cardsById={cardsById} />
              {player.command.length > 0 && (
                <ZonePile
                  label="Command"
                  cardIds={player.command}
                  cardsById={cardsById}
                  onCardClick={isSelf ? (id) => playToBattlefield(id, 'command', 50, 20) : undefined}
                  cardClickLabel="Cast"
                />
              )}
            </div>
            {isSelf && (
              <div className="flex flex-col gap-1">
                <button onClick={mulliganLondon} className="rounded border border-white/15 px-2 py-1 text-[10px] text-white/60 hover:border-amber-400/50">
                  Mulligan ({player.mulligans})
                </button>
                <button onClick={() => setShowTokenCreator(true)} className="rounded border border-white/15 px-2 py-1 text-[10px] text-white/60 hover:border-amber-400/50">
                  + Token
                </button>
              </div>
            )}
          </div>

          {isSelf && (
            <div className="mt-2 border-t border-white/10 pt-2">
              <HandStrip hand={player.hand} cardsById={cardsById} />
            </div>
          )}
        </>
      )}

      {showTokenCreator && <TokenCreatorModal onClose={() => setShowTokenCreator(false)} />}
    </div>
  )
}
