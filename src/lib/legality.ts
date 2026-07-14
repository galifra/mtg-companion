import type { Format, ManaColor, ScryfallCard } from '../types/card'
import { isBasicLand } from '../types/card'
import type { Deck, DeckCard } from '../types/deck'

export interface LegalityIssue {
  severity: 'error' | 'warning'
  message: string
}

export interface ResolvedDeckCard extends DeckCard {
  card: ScryfallCard
}

const MIN_DECK_SIZE: Partial<Record<Format, number>> = {
  standard: 60,
  pioneer: 60,
  modern: 60,
  legacy: 60,
  vintage: 60,
  pauper: 60,
  commander: 100,
  brawl: 60,
}

const SINGLETON_FORMATS: Format[] = ['commander', 'brawl']

function anyNumberAllowed(card: ScryfallCard): boolean {
  return /a deck can have any number of cards named/i.test(card.oracle_text ?? '')
}

export function isCommanderEligible(card: ScryfallCard): boolean {
  if (card.type_line.includes('Legendary') && card.type_line.includes('Creature')) return true
  return /can be your commander/i.test(card.oracle_text ?? '')
}

export function colorIdentitySubset(cardIdentity: ManaColor[], commanderIdentity: ManaColor[]): boolean {
  return cardIdentity.every((c) => commanderIdentity.includes(c))
}

export function validateDeck(deck: Deck, cards: ResolvedDeckCard[]): LegalityIssue[] {
  const issues: LegalityIssue[] = []
  const main = cards.filter((c) => c.board === 'main')
  const commanderEntries = cards.filter((c) => c.board === 'commander')
  const mainCount = main.reduce((sum, c) => sum + c.quantity, 0)
  const minSize = MIN_DECK_SIZE[deck.format] ?? 60

  const isCommanderFormat = deck.format === 'commander' || deck.format === 'brawl'

  if (isCommanderFormat) {
    const totalWithCommander = mainCount + commanderEntries.reduce((s, c) => s + c.quantity, 0)
    const expected = deck.format === 'commander' ? 100 : 60
    if (totalWithCommander !== expected) {
      issues.push({
        severity: 'error',
        message: `${deck.format === 'commander' ? 'Commander' : 'Brawl'} decks must have exactly ${expected} cards (including commander) — currently ${totalWithCommander}.`,
      })
    }
    if (commanderEntries.length === 0) {
      issues.push({ severity: 'error', message: 'No commander assigned.' })
    } else {
      for (const c of commanderEntries) {
        if (!isCommanderEligible(c.card)) {
          issues.push({ severity: 'error', message: `${c.card.name} is not eligible to be a commander.` })
        }
      }
    }
  } else if (mainCount < minSize) {
    issues.push({
      severity: 'error',
      message: `Deck has ${mainCount} cards; minimum for ${deck.format} is ${minSize}.`,
    })
  }

  // Commander color identity
  if (isCommanderFormat && commanderEntries.length > 0) {
    const identity = new Set<ManaColor>()
    for (const c of commanderEntries) c.card.color_identity.forEach((col) => identity.add(col))
    const identityArr = Array.from(identity)
    for (const c of main) {
      if (!colorIdentitySubset(c.card.color_identity, identityArr)) {
        issues.push({
          severity: 'error',
          message: `${c.card.name} is outside the commander's color identity (${identityArr.join('') || 'colorless'}).`,
        })
      }
    }
  }

  // Copy limits
  const singleton = SINGLETON_FORMATS.includes(deck.format)
  const nameCounts = new Map<string, number>()
  for (const c of [...main, ...commanderEntries]) {
    nameCounts.set(c.card.name, (nameCounts.get(c.card.name) ?? 0) + c.quantity)
  }
  for (const c of main) {
    if (isBasicLand(c.card) || anyNumberAllowed(c.card)) continue
    const count = nameCounts.get(c.card.name) ?? c.quantity
    const limit = singleton ? 1 : 4
    if (count > limit) {
      issues.push({
        severity: 'error',
        message: `${c.card.name}: ${count} copies exceeds the ${singleton ? 'singleton' : '4-copy'} limit.`,
      })
    }
  }

  // Per-card format legality
  const seenBanned = new Set<string>()
  for (const c of [...main, ...commanderEntries]) {
    const status = c.card.legalities[deck.format]
    if ((status === 'banned' || status === 'not_legal') && !seenBanned.has(c.card.name)) {
      seenBanned.add(c.card.name)
      issues.push({
        severity: 'error',
        message: `${c.card.name} is ${status === 'banned' ? 'banned' : 'not legal'} in ${deck.format}.`,
      })
    }
    if (status === 'restricted' && !seenBanned.has(c.card.name)) {
      const count = nameCounts.get(c.card.name) ?? c.quantity
      if (count > 1) {
        seenBanned.add(c.card.name)
        issues.push({ severity: 'error', message: `${c.card.name} is restricted to 1 copy in ${deck.format}.` })
      }
    }
  }

  if (deck.format === 'pauper') {
    for (const c of main) {
      if (c.card.rarity !== 'common') {
        issues.push({
          severity: 'warning',
          message: `${c.card.name} is not printed at common in this printing — verify pauper eligibility.`,
        })
      }
    }
  }

  return issues
}

export interface ManaCurveBucket {
  label: string
  count: number
}

export function computeManaCurve(cards: ResolvedDeckCard[]): ManaCurveBucket[] {
  const buckets = new Map<number, number>()
  for (const c of cards) {
    if (c.board !== 'main') continue
    if (c.card.type_line.includes('Land')) continue
    const cmc = Math.min(7, Math.floor(c.card.cmc))
    buckets.set(cmc, (buckets.get(cmc) ?? 0) + c.quantity)
  }
  return Array.from({ length: 8 }, (_, i) => ({
    label: i === 7 ? '7+' : String(i),
    count: buckets.get(i) ?? 0,
  }))
}

export interface DeckStats {
  totalCards: number
  uniqueCards: number
  avgCmc: number
  totalValueUsd: number
  colorCounts: Record<ManaColor, number>
  typeCounts: Record<string, number>
}

const PRIMARY_TYPES = ['Creature', 'Instant', 'Sorcery', 'Artifact', 'Enchantment', 'Planeswalker', 'Land', 'Battle']

export function computeDeckStats(cards: ResolvedDeckCard[]): DeckStats {
  const main = cards.filter((c) => c.board === 'main' || c.board === 'commander')
  let totalCards = 0
  let cmcSum = 0
  let cmcCards = 0
  let totalValueUsd = 0
  const colorCounts: Record<ManaColor, number> = { W: 0, U: 0, B: 0, R: 0, G: 0 }
  const typeCounts: Record<string, number> = {}

  for (const c of main) {
    totalCards += c.quantity
    const price = c.card.prices.usd ? Number(c.card.prices.usd) : 0
    totalValueUsd += (Number.isFinite(price) ? price : 0) * c.quantity

    if (!c.card.type_line.includes('Land')) {
      cmcSum += c.card.cmc * c.quantity
      cmcCards += c.quantity
    }
    for (const color of c.card.colors ?? []) {
      colorCounts[color] += c.quantity
    }
    const primaryType = PRIMARY_TYPES.find((t) => c.card.type_line.includes(t)) ?? 'Other'
    typeCounts[primaryType] = (typeCounts[primaryType] ?? 0) + c.quantity
  }

  return {
    totalCards,
    uniqueCards: main.length,
    avgCmc: cmcCards > 0 ? cmcSum / cmcCards : 0,
    totalValueUsd,
    colorCounts,
    typeCounts,
  }
}
