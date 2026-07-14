import { useRef, useState } from 'react'
import { downloadBackup, exportBackup, importBackup } from '../lib/backup'
import { DeviceSyncPanel } from '../components/settings/DeviceSyncPanel'

export function SettingsPage() {
  const [status, setStatus] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  async function handleExport() {
    const backup = await exportBackup()
    downloadBackup(backup)
    setStatus('Backup downloaded.')
    setError(null)
  }

  async function handleImportFile(file: File) {
    setError(null)
    setStatus(null)
    try {
      const { restored } = await importBackup(file)
      setStatus(`Restored ${restored} records. Reload the app to see everything.`)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to import backup.')
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-6">
      <h1 className="mb-4 text-xl font-semibold text-white">Settings</h1>

      <div className="rounded-lg border border-white/10 bg-[#16141c] p-4">
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-white/60">Backup &amp; transfer</h2>
        <p className="mb-4 text-xs text-white/50">
          Everything in The Stack is stored only on this device. Export a backup file to move your collection, decks,
          wishlist, and trade data to another device, or to keep a safety copy.
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleExport}
            className="rounded-md bg-amber-500 px-4 py-2 text-sm font-medium text-black hover:bg-amber-400"
          >
            Export backup (.json)
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="rounded-md border border-white/15 px-4 py-2 text-sm text-white/80 hover:border-amber-400/50"
          >
            Import backup
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) handleImportFile(file)
              e.target.value = ''
            }}
          />
        </div>
        {status && <p className="mt-3 text-xs text-emerald-400">{status}</p>}
        {error && <p className="mt-3 text-xs text-red-400">{error}</p>}
      </div>

      <div className="mt-4">
        <DeviceSyncPanel />
      </div>
    </div>
  )
}
