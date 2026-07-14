import { useState } from 'react'
import { useGameStore } from '../../store/gameStore'

const PRESETS = [
  { label: 'Treasure', power: '', toughness: '' },
  { label: 'Clue', power: '', toughness: '' },
  { label: 'Food', power: '', toughness: '' },
  { label: 'Zombie', power: '2', toughness: '2' },
  { label: 'Soldier', power: '1', toughness: '1' },
  { label: 'Spirit', power: '1', toughness: '1' },
]

export function TokenCreatorModal({ onClose }: { onClose: () => void }) {
  const createToken = useGameStore((s) => s.createToken)
  const [label, setLabel] = useState('')
  const [power, setPower] = useState('')
  const [toughness, setToughness] = useState('')

  function handleCreate(l: string, p: string, t: string) {
    if (!l.trim()) return
    createToken(l.trim(), p, t)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <div className="w-full max-w-sm rounded-lg border border-white/10 bg-[#16141c] p-4" onClick={(e) => e.stopPropagation()}>
        <h3 className="mb-3 text-sm font-semibold text-white">Create token</h3>

        <div className="mb-3 grid grid-cols-3 gap-1">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              onClick={() => handleCreate(p.label, p.power, p.toughness)}
              className="rounded border border-white/15 px-2 py-1 text-xs text-white/80 hover:border-amber-400/50"
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Custom name"
            className="flex-1 rounded border border-white/15 bg-[#1a1822] px-2 py-1.5 text-sm text-white placeholder:text-white/40"
          />
          <input
            value={power}
            onChange={(e) => setPower(e.target.value)}
            placeholder="P"
            className="w-10 rounded border border-white/15 bg-[#1a1822] px-1 py-1.5 text-center text-sm text-white placeholder:text-white/40"
          />
          <input
            value={toughness}
            onChange={(e) => setToughness(e.target.value)}
            placeholder="T"
            className="w-10 rounded border border-white/15 bg-[#1a1822] px-1 py-1.5 text-center text-sm text-white placeholder:text-white/40"
          />
        </div>
        <div className="mt-3 flex justify-end gap-2">
          <button onClick={onClose} className="text-xs text-white/40 hover:text-white/70">Cancel</button>
          <button
            onClick={() => handleCreate(label, power, toughness)}
            className="rounded bg-amber-500 px-3 py-1.5 text-xs font-medium text-black hover:bg-amber-400"
          >
            Create
          </button>
        </div>
      </div>
    </div>
  )
}
