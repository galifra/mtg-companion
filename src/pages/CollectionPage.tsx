import { useEffect, useState } from 'react'
import { useCollectionStore, selectTotalValueUsd } from '../store/collectionStore'
import { AddCardPanel } from '../components/collection/AddCardPanel'
import { CollectionTable } from '../components/collection/CollectionTable'
import { CsvImportModal } from '../components/collection/CsvImportModal'

export function CollectionPage() {
  const init = useCollectionStore((s) => s.init)
  const entries = useCollectionStore((s) => s.entries)
  const totalValue = useCollectionStore(selectTotalValueUsd)
  const [showImport, setShowImport] = useState(false)

  useEffect(() => {
    init()
  }, [init])

  const totalCards = entries.reduce((sum, e) => sum + e.quantity, 0)

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-white">Collection</h1>
          <p className="text-sm text-white/50">
            {totalCards} card{totalCards === 1 ? '' : 's'} · {entries.length} unique · estimated value{' '}
            <span className="font-medium text-emerald-400">${totalValue.toFixed(2)}</span>
          </p>
        </div>
        <button
          onClick={() => setShowImport(true)}
          className="rounded-md border border-white/15 px-3 py-1.5 text-sm text-white/80 hover:border-amber-400/50 hover:text-amber-300"
        >
          Bulk import CSV
        </button>
      </div>

      <AddCardPanel />
      <CollectionTable />

      {showImport && <CsvImportModal onClose={() => setShowImport(false)} />}
    </div>
  )
}
