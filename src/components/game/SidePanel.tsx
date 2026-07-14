import { useState } from 'react'
import type { GameRoom } from '../../types/game'
import { useGameStore } from '../../store/gameStore'

const DICE = [4, 6, 8, 10, 12, 20, 100]

export function SidePanel({ room }: { room: GameRoom }) {
  const rollDice = useGameStore((s) => s.rollDice)
  const sendChat = useGameStore((s) => s.sendChat)
  const addToStack = useGameStore((s) => s.addToStack)
  const removeFromStack = useGameStore((s) => s.removeFromStack)
  const myUid = useGameStore((s) => s.myUid)
  const [text, setText] = useState('')
  const [stackInput, setStackInput] = useState('')

  const messages = Object.values(room.chat ?? {}).sort((a, b) => a.at.localeCompare(b.at))
  const stack = Object.values(room.stack ?? {}).sort((a, b) => b.createdAt.localeCompare(a.createdAt))

  function handleSend() {
    if (!text.trim()) return
    sendChat(text)
    setText('')
  }

  function handleAddStack() {
    if (!stackInput.trim()) return
    addToStack(stackInput)
    setStackInput('')
  }

  return (
    <div className="flex h-full flex-col rounded-lg border border-white/10 bg-[#16141c] p-3">
      <div className="mb-2 flex flex-wrap gap-1">
        {DICE.map((d) => (
          <button
            key={d}
            onClick={() => rollDice(d)}
            className="rounded border border-white/15 px-2 py-1 text-xs text-white/70 hover:border-amber-400/50 hover:text-amber-300"
          >
            d{d}
          </button>
        ))}
      </div>

      <div className="mb-2 border-b border-white/10 pb-2">
        <div className="mb-1 flex items-center gap-1">
          <input
            value={stackInput}
            onChange={(e) => setStackInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAddStack()}
            placeholder="Add spell/ability to stack…"
            className="flex-1 rounded border border-white/15 bg-[#1a1822] px-2 py-1 text-xs text-white placeholder:text-white/40"
          />
          <button onClick={handleAddStack} className="rounded border border-white/15 px-2 py-1 text-xs text-white/70 hover:border-amber-400/50">
            Add
          </button>
        </div>
        {stack.length > 0 && (
          <ul className="space-y-0.5">
            {stack.map((item, i) => (
              <li key={item.id} className="flex items-center justify-between rounded bg-white/5 px-2 py-1 text-xs text-white/80">
                <span>{stack.length - i}. {item.label} — {room.players[item.controllerUid]?.displayName ?? '?'}</span>
                <button onClick={() => removeFromStack(item.id)} className="text-white/40 hover:text-red-400">✕</button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mb-2 flex-1 space-y-1 overflow-y-auto text-xs">
        {messages.length === 0 && <p className="text-white/30">No messages yet.</p>}
        {messages.map((m) => (
          <p key={m.id} className={m.kind === 'system' ? 'text-white/30 italic' : m.kind === 'dice' ? 'text-amber-300' : 'text-white/80'}>
            {m.kind === 'chat' && <span className={m.uid === myUid ? 'text-amber-300' : 'text-white/50'}>{m.displayName}: </span>}
            {m.kind === 'dice' && <span className="text-white/50">{m.displayName} </span>}
            {m.text}
          </p>
        ))}
      </div>

      <div className="flex gap-1">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          placeholder="Say something…"
          className="flex-1 rounded border border-white/15 bg-[#1a1822] px-2 py-1.5 text-xs text-white placeholder:text-white/40"
        />
        <button onClick={handleSend} className="rounded bg-amber-500 px-2 py-1.5 text-xs font-medium text-black hover:bg-amber-400">
          Send
        </button>
      </div>
    </div>
  )
}
