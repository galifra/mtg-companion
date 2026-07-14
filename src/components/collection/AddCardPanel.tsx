import { useState } from 'react'
import { CardSearchBox } from '../shared/CardSearchBox'
import { cardImage } from '../../types/card'
import type { ScryfallCard } from '../../types/card'
import type { CardCondition } from '../../types/collection'
import { useCollectionStore } from '../../store/collectionStore'

const CONDITIONS: CardCondition[] = ['NM', 'LP', 'MP', 'HP', 'DMG']

export function AddCardPanel() {
  const addCard = useCollectionStore((s) => s.addCard)
  const [selected, setSelected] = useState<ScryfallCard | null>(null)
  const [quantity, setQuantity] = useState(1)
  const [foil, setFoil] = useState(false)
  const [condition, setCondition] = useState<CardCondition>('NM')
  const [price, setPrice] = useState('')
  const [justAdded, setJustAdded] = useState<string | null>(null)

  async function handleAdd() {
    if (!selected) return
    await addCard(selected, {
      quantity,
      foil,
      condition,
      language: 'en',
      purchasePriceUsd: price ? Number(price) : undefined,
    })
    setJustAdded(selected.name)
    setSelected(null)
    setQuantity(1)
    setFoil(false)
    setPrice('')
    setTimeout(() => setJustAdded(null), 2500)
  }

  return (
    <div className="rounded-lg border border-white/10 bg-[#16141c] p-4">
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-white/60">Add to collection</h2>
      <CardSearchBox onSelect={setSelected} />

      {selected && (
        <div className="mt-4 flex gap-4">
          <img src={cardImage(selected, 'small')} alt={selected.name} className="h-32 rounded-md border border-white/10" />
          <div className="flex-1 space-y-2">
            <p className="text-sm font-medium text-white">{selected.name}</p>
            <p className="text-xs text-white/50">{selected.set_name} · {selected.rarity}</p>
            <div className="flex flex-wrap items-center gap-2">
              <label className="text-xs text-white/60">
                Qty
                <input
                  type="number"
                  min={1}
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                  className="ml-1 w-16 rounded border border-white/15 bg-[#1a1822] px-2 py-1 text-sm text-white"
                />
              </label>
              <label className="text-xs text-white/60">
                Condition
                <select
                  value={condition}
                  onChange={(e) => setCondition(e.target.value as CardCondition)}
                  className="ml-1 rounded border border-white/15 bg-[#1a1822] px-2 py-1 text-sm text-white"
                >
                  {CONDITIONS.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-1 text-xs text-white/60">
                <input type="checkbox" checked={foil} onChange={(e) => setFoil(e.target.checked)} />
                Foil
              </label>
              <label className="text-xs text-white/60">
                Paid ($)
                <input
                  type="number"
                  step="0.01"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="ml-1 w-20 rounded border border-white/15 bg-[#1a1822] px-2 py-1 text-sm text-white"
                />
              </label>
            </div>
            <button
              type="button"
              onClick={handleAdd}
              className="rounded-md bg-amber-500 px-3 py-1.5 text-sm font-medium text-black hover:bg-amber-400"
            >
              Add to collection
            </button>
          </div>
        </div>
      )}
      {justAdded && <p className="mt-2 text-xs text-emerald-400">Added {justAdded}.</p>}
    </div>
  )
}
