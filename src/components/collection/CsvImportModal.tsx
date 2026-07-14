import { useState } from 'react'
import { parseCsv } from '../../lib/csv'
import { useCollectionStore } from '../../store/collectionStore'
import type { CardIdentifier } from '../../lib/scryfall'

interface CsvImportModalProps {
  onClose: () => void
}

const NAME_KEYS = ['name', 'card name', 'card']
const SET_KEYS = ['set', 'edition', 'set code']
const NUM_KEYS = ['collector number', 'number', 'collector_number']
const QTY_KEYS = ['quantity', 'qty', 'count']

function pick(record: Record<string, string>, keys: string[]): string | undefined {
  for (const k of keys) {
    if (record[k]) return record[k]
  }
  return undefined
}

export function CsvImportModal({ onClose }: CsvImportModalProps) {
  const importCsv = useCollectionStore((s) => s.importCsv)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<{ imported: number; notFound: CardIdentifier[] } | null>(null)
  const [parseError, setParseError] = useState<string | null>(null)

  async function handleImport() {
    setBusy(true)
    setParseError(null)
    try {
      const records = parseCsv(text)
      if (records.length === 0) {
        setParseError('No rows found. Expecting a header row with a "Name" column.')
        setBusy(false)
        return
      }
      const identifiers: CardIdentifier[] = []
      const quantities: number[] = []
      for (const r of records) {
        const name = pick(r, NAME_KEYS)
        if (!name) continue
        const set = pick(r, SET_KEYS)
        const number = pick(r, NUM_KEYS)
        const qty = Number(pick(r, QTY_KEYS) ?? '1') || 1
        identifiers.push(set && number ? { set: set.toLowerCase(), collector_number: number } : { name })
        quantities.push(qty)
      }
      const res = await importCsv(identifiers, quantities)
      setResult(res)
    } catch {
      setParseError('Failed to import. Check the file format and try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-lg rounded-lg border border-white/10 bg-[#16141c] p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-white/60">Bulk import (CSV)</h2>
          <button onClick={onClose} className="text-white/50 hover:text-white">✕</button>
        </div>
        <p className="mb-2 text-xs text-white/50">
          Paste CSV with a header row. Recognized columns: Name, Set, Collector Number, Quantity.
        </p>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={8}
          placeholder={'Name,Set,Collector Number,Quantity\nLightning Bolt,lea,161,1\nBrainstorm,,,4'}
          className="w-full rounded-md border border-white/15 bg-[#1a1822] p-2 font-mono text-xs text-white placeholder:text-white/30 focus:border-amber-400/60 focus:outline-none"
        />
        {parseError && <p className="mt-2 text-xs text-red-400">{parseError}</p>}
        {result && (
          <p className="mt-2 text-xs text-emerald-400">
            Imported {result.imported} card{result.imported === 1 ? '' : 's'}.
            {result.notFound.length > 0 && ` ${result.notFound.length} not found.`}
          </p>
        )}
        <div className="mt-3 flex justify-end gap-2">
          <button onClick={onClose} className="rounded-md px-3 py-1.5 text-sm text-white/60 hover:text-white">
            Close
          </button>
          <button
            onClick={handleImport}
            disabled={busy || !text.trim()}
            className="rounded-md bg-amber-500 px-3 py-1.5 text-sm font-medium text-black hover:bg-amber-400 disabled:opacity-40"
          >
            {busy ? 'Importing…' : 'Import'}
          </button>
        </div>
      </div>
    </div>
  )
}
