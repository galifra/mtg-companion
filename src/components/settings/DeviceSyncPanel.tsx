import { useRef, useState } from 'react'
import { generatePairingCode, hostSync, joinSync, type SyncSession, type SyncStatus } from '../../lib/peerSync'

const STATUS_COLOR: Record<SyncStatus, string> = {
  idle: 'text-white/40',
  waiting: 'text-amber-300',
  connecting: 'text-amber-300',
  exchanging: 'text-amber-300',
  done: 'text-emerald-400',
  error: 'text-red-400',
}

export function DeviceSyncPanel() {
  const [status, setStatus] = useState<SyncStatus>('idle')
  const [message, setMessage] = useState('')
  const [myCode, setMyCode] = useState<string | null>(null)
  const [joinCode, setJoinCode] = useState('')
  const sessionRef = useRef<SyncSession | null>(null)

  function updateStatus(s: SyncStatus, msg: string) {
    setStatus(s)
    setMessage(msg)
  }

  function cleanup() {
    sessionRef.current?.destroy()
    sessionRef.current = null
  }

  function startHost() {
    cleanup()
    const code = generatePairingCode()
    setMyCode(code)
    sessionRef.current = hostSync(code, updateStatus)
  }

  function startJoin() {
    if (!joinCode.trim()) return
    cleanup()
    setMyCode(null)
    sessionRef.current = joinSync(joinCode.trim(), updateStatus)
  }

  function reset() {
    cleanup()
    setStatus('idle')
    setMessage('')
    setMyCode(null)
    setJoinCode('')
  }

  return (
    <div className="rounded-lg border border-white/10 bg-[#16141c] p-4">
      <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-white/60">Sync with another device</h2>
      <p className="mb-4 text-xs text-white/50">
        Pairs two devices directly over a peer-to-peer connection — no account, no cloud storage. Both devices need
        to be online with this page open at the same time.
      </p>

      {status === 'idle' && (
        <div className="flex flex-wrap items-center gap-4">
          <button
            onClick={startHost}
            className="rounded-md bg-amber-500 px-4 py-2 text-sm font-medium text-black hover:bg-amber-400"
          >
            Show a pairing code
          </button>
          <span className="text-xs text-white/30">or</span>
          <div className="flex items-center gap-2">
            <input
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              placeholder="Enter code"
              maxLength={6}
              className="w-28 rounded-md border border-white/15 bg-[#1a1822] px-2 py-2 text-sm uppercase tracking-widest text-white placeholder:text-white/30 placeholder:tracking-normal"
            />
            <button
              onClick={startJoin}
              disabled={!joinCode.trim()}
              className="rounded-md border border-white/15 px-4 py-2 text-sm text-white/80 hover:border-amber-400/50 disabled:opacity-40"
            >
              Connect
            </button>
          </div>
        </div>
      )}

      {status !== 'idle' && (
        <div className="space-y-2">
          {myCode && (
            <p className="text-2xl font-bold tracking-[0.3em] text-amber-300">{myCode}</p>
          )}
          <p className={`text-sm ${STATUS_COLOR[status]}`}>{message}</p>
          <button onClick={reset} className="text-xs text-white/40 hover:text-white/70">
            {status === 'done' || status === 'error' ? 'Close' : 'Cancel'}
          </button>
        </div>
      )}
    </div>
  )
}
