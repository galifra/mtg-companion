import { useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useGameStore } from '../store/gameStore'
import { TurnBar } from '../components/game/TurnBar'
import { PlayerBoard } from '../components/game/PlayerBoard'
import { SidePanel } from '../components/game/SidePanel'
import { DeckPicker } from '../components/game/DeckPicker'

export function GameRoomPage() {
  const { roomId } = useParams<{ roomId: string }>()
  const navigate = useNavigate()
  const room = useGameStore((s) => s.room)
  const myUid = useGameStore((s) => s.myUid)
  const cardsById = useGameStore((s) => s.cardsById)
  const init = useGameStore((s) => s.init)
  const joinRoom = useGameStore((s) => s.joinRoom)
  const subscribeInternal = useGameStore((s) => s.subscribeInternal)
  const leaveRoom = useGameStore((s) => s.leaveRoom)

  useEffect(() => {
    if (!roomId) return
    // If we navigated here directly (e.g. page refresh) without going through the
    // lobby's create/join flow, rejoin using whatever name we last used.
    if (!useGameStore.getState().room) {
      const savedName = localStorage.getItem('the-stack-display-name')
      if (savedName) {
        joinRoom(roomId, savedName, false)
      } else {
        init().then(() => subscribeInternal(roomId))
      }
    }
    return () => leaveRoom()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId])

  if (!roomId) return null

  if (!room) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-6">
        <p className="text-sm text-white/40">Connecting to room {roomId}…</p>
        <button onClick={() => navigate('/play')} className="mt-2 text-sm text-amber-400 hover:underline">← Back to lobby</button>
      </div>
    )
  }

  const me = myUid ? room.players[myUid] : undefined
  const others = Object.values(room.players).filter((p) => p.uid !== myUid)
  const haveDeck = me && (me.hand.length > 0 || me.library.length > 0 || me.command.length > 0)

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <div className="mb-3 flex items-center justify-between">
        <button onClick={() => navigate('/play')} className="text-xs text-white/40 hover:text-amber-400">← Leave room</button>
        <span className="text-xs text-white/40">
          Room <span className="font-mono tracking-widest text-amber-300">{room.code}</span> · share this code to invite others
        </span>
      </div>

      <TurnBar room={room} />

      {me && !me.isSpectator && !haveDeck && (
        <div className="mb-3">
          <DeckPicker />
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1fr_260px]">
        <div className="space-y-3">
          {others.map((p) => (
            <PlayerBoard key={p.uid} room={room} player={p} cardsById={cardsById} isSelf={false} />
          ))}
          {me && <PlayerBoard room={room} player={me} cardsById={cardsById} isSelf />}
        </div>
        <div className="h-[520px] lg:h-auto">
          <SidePanel room={room} />
        </div>
      </div>
    </div>
  )
}
