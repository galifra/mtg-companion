import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useDeckStore } from '../store/deckStore'
import { computeDeckStats, computeManaCurve, validateDeck, type ResolvedDeckCard } from '../lib/legality'
import { DeckFilterPanel } from '../components/deck/DeckFilterPanel'
import { DeckCardList } from '../components/deck/DeckCardList'
import { ManaCurveChart } from '../components/deck/ManaCurveChart'
import { DeckStatsPanel } from '../components/deck/DeckStatsPanel'
import { LegalityPanel } from '../components/deck/LegalityPanel'
import { PlaytestPanel } from '../components/deck/PlaytestPanel'
import { TRACKED_FORMATS, type Format } from '../types/card'

type Tab = 'build' | 'stats' | 'playtest'

export function DeckEditorPage() {
  const { deckId } = useParams<{ deckId: string }>()
  const navigate = useNavigate()
  const decks = useDeckStore((s) => s.decks)
  const initDecks = useDeckStore((s) => s.initDecks)
  const loadDeck = useDeckStore((s) => s.loadDeck)
  const deckCards = useDeckStore((s) => s.deckCards)
  const cardsById = useDeckStore((s) => s.cardsById)
  const renameDeck = useDeckStore((s) => s.renameDeck)
  const setFormat = useDeckStore((s) => s.setFormat)
  const loading = useDeckStore((s) => s.loading)
  const [tab, setTab] = useState<Tab>('build')

  useEffect(() => {
    if (decks.length === 0) initDecks()
  }, [decks.length, initDecks])

  useEffect(() => {
    if (deckId) loadDeck(deckId)
  }, [deckId, loadDeck])

  const deck = decks.find((d) => d.id === deckId)

  const resolved: ResolvedDeckCard[] = useMemo(
    () =>
      deckCards
        .map((dc) => ({ ...dc, card: cardsById[dc.cardId] }))
        .filter((dc): dc is ResolvedDeckCard => Boolean(dc.card)),
    [deckCards, cardsById],
  )

  const isCommanderFormat = deck?.format === 'commander' || deck?.format === 'brawl'
  const commander = resolved.find((c) => c.board === 'commander')
  const commanderIdentity = commander?.card.color_identity

  const issues = useMemo(() => (deck ? validateDeck(deck, resolved) : []), [deck, resolved])
  const curve = useMemo(() => computeManaCurve(resolved), [resolved])
  const stats = useMemo(() => computeDeckStats(resolved), [resolved])

  if (!deckId) return null
  if (!deck && !loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-6">
        <p className="text-sm text-white/50">Deck not found.</p>
        <button onClick={() => navigate('/decks')} className="mt-2 text-sm text-amber-400 hover:underline">
          ← Back to decks
        </button>
      </div>
    )
  }
  if (!deck) return <div className="px-4 py-6 text-sm text-white/40">Loading…</div>

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <button onClick={() => navigate('/decks')} className="mb-2 text-xs text-white/40 hover:text-amber-400">
        ← All decks
      </button>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <input
          value={deck.name}
          onChange={(e) => renameDeck(deck.id, e.target.value)}
          className="rounded-md border border-transparent bg-transparent px-1 text-xl font-semibold text-white hover:border-white/15 focus:border-amber-400/60 focus:outline-none"
        />
        <select
          value={deck.format}
          onChange={(e) => setFormat(deck.id, e.target.value as Format)}
          className="rounded-md border border-white/15 bg-[#1a1822] px-2 py-1 text-xs capitalize text-white"
        >
          {TRACKED_FORMATS.map((f) => (
            <option key={f} value={f}>{f}</option>
          ))}
        </select>
        <span className="text-xs text-white/40">
          {stats.totalCards} cards · ${stats.totalValueUsd.toFixed(2)}
        </span>
      </div>

      <div className="mb-4 flex gap-1 border-b border-white/10">
        {(['build', 'stats', 'playtest'] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-3 py-2 text-sm capitalize ${
              tab === t ? 'border-b-2 border-amber-400 text-white' : 'text-white/50 hover:text-white/80'
            }`}
          >
            {t === 'build' ? 'Build' : t === 'stats' ? 'Stats & Legality' : 'Playtest'}
          </button>
        ))}
      </div>

      {tab === 'build' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <DeckFilterPanel format={deck.format} isCommanderFormat={Boolean(isCommanderFormat)} commanderIdentity={commanderIdentity} />
          <div className="rounded-lg border border-white/10 bg-[#16141c] p-4">
            <DeckCardList isCommanderFormat={Boolean(isCommanderFormat)} />
          </div>
        </div>
      )}

      {tab === 'stats' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="space-y-4">
            <div className="rounded-lg border border-white/10 bg-[#16141c] p-4">
              <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-white/60">Mana curve</h2>
              <ManaCurveChart data={curve} />
            </div>
            <div className="rounded-lg border border-white/10 bg-[#16141c] p-4">
              <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-white/60">Deck stats</h2>
              <DeckStatsPanel stats={stats} />
            </div>
          </div>
          <div className="rounded-lg border border-white/10 bg-[#16141c] p-4">
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-white/60">Legality — {deck.format}</h2>
            <LegalityPanel issues={issues} />
          </div>
        </div>
      )}

      {tab === 'playtest' && (
        <div className="rounded-lg border border-white/10 bg-[#16141c] p-4">
          <PlaytestPanel mainCards={resolved} />
        </div>
      )}
    </div>
  )
}
