import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useGameStore } from '../store/gameStore'

const LIFE_PRESETS = [
  { label: '20 (Standard/Modern/etc.)', value: 20 },
  { label: '40 (Commander)', value: 40 },
  { label: '30 (Two-Headed Giant-ish)', value: 30 },
]

const NAME_KEY = 'the-stack-display-name'

export function LobbyPage() {
  const navigate = useNavigate()
  const createRoom = useGameStore((s) => s.createRoom)
  const joinRoom = useGameStore((s) => s.joinRoom)
  const mode = useGameStore((s) => s.mode)
  const connecting = useGameStore((s) => s.connecting)
  const error = useGameStore((s) => s.error)

  const [name, setName] = useState(() => localStorage.getItem(NAME_KEY) ?? '')
  const [startingLife, setStartingLife] = useState(40)
  const [joinCode, setJoinCode] = useState('')
  const [asSpectator, setAsSpectator] = useState(false)

  function saveName(n: string) {
    setName(n)
    localStorage.setItem(NAME_KEY, n)
  }

  async function handleCreate() {
    if (!name.trim()) return
    const code = await createRoom(name.trim(), startingLife)
    if (code) navigate(`/play/${code}`)
  }

  async function handleJoin() {
    if (!name.trim() || !joinCode.trim()) return
    await joinRoom(joinCode, name.trim(), asSpectator)
    if (useGameStore.getState().room) navigate(`/play/${joinCode.trim().toUpperCase()}`)
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-6">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-semibold text-white">Play</h1>
        <span
          className={`rounded-full px-2 py-0.5 text-xs ${mode === 'online' ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/15 text-amber-300'}`}
        >
          {mode === 'online' ? 'Online (Firebase)' : 'Local mode — this browser only'}
        </span>
      </div>

      {mode === 'local' && (
        <p className="mb-4 rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
          No cloud backend is configured yet, so games only sync between tabs/windows open in this browser on this
          device. Open a room in a second tab to test with two "players," or configure Firebase to play across the
          network.
        </p>
      )}

      <label className="mb-4 block">
        <span className="mb-1 block text-xs text-white/60">Your name</span>
        <input
          value={name}
          onChange={(e) => saveName(e.target.value)}
          placeholder="Enter a display name"
          className="w-full rounded-md border border-white/15 bg-[#1a1822] px-3 py-2 text-sm text-white placeholder:text-white/40"
        />
      </label>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-lg border border-white/10 bg-[#16141c] p-4">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-white/60">Host a game</h2>
          <label className="mb-3 block">
            <span className="mb-1 block text-xs text-white/60">Starting life</span>
            <select
              value={startingLife}
              onChange={(e) => setStartingLife(Number(e.target.value))}
              className="w-full rounded-md border border-white/15 bg-[#1a1822] px-2 py-2 text-sm text-white"
            >
              {LIFE_PRESETS.map((p) => (
                <option key={p.value} value={p.value}>{p.label}</option>
              ))}
            </select>
          </label>
          <button
            onClick={handleCreate}
            disabled={!name.trim() || connecting}
            className="w-full rounded-md bg-amber-500 py-2 text-sm font-medium text-black hover:bg-amber-400 disabled:opacity-40"
          >
            Create room
          </button>
        </div>

        <div className="rounded-lg border border-white/10 bg-[#16141c] p-4">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-white/60">Join a game</h2>
          <label className="mb-3 block">
            <span className="mb-1 block text-xs text-white/60">Room code</span>
            <input
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              maxLength={5}
              placeholder="ABCDE"
              className="w-full rounded-md border border-white/15 bg-[#1a1822] px-3 py-2 text-sm uppercase tracking-widest text-white placeholder:text-white/30 placeholder:tracking-normal"
            />
          </label>
          <label className="mb-3 flex items-center gap-2 text-xs text-white/60">
            <input type="checkbox" checked={asSpectator} onChange={(e) => setAsSpectator(e.target.checked)} />
            Join as spectator
          </label>
          <button
            onClick={handleJoin}
            disabled={!name.trim() || !joinCode.trim() || connecting}
            className="w-full rounded-md border border-white/15 py-2 text-sm text-white/80 hover:border-amber-400/50 disabled:opacity-40"
          >
            Join room
          </button>
        </div>
      </div>
      {error && <p className="mt-3 text-sm text-red-400">{error}</p>}
    </div>
  )
}
