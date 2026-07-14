import type { Format, ManaColor } from '../types/card'

export interface DeckSearchFilters {
  text: string
  colors: ManaColor[]
  colorExact: boolean
  types: string
  rarities: string[]
  cmcMin: string
  cmcMax: string
  priceMin: string
  priceMax: string
  keywords: string
}

export const EMPTY_FILTERS: DeckSearchFilters = {
  text: '',
  colors: [],
  colorExact: false,
  types: '',
  rarities: [],
  cmcMin: '',
  cmcMax: '',
  priceMin: '',
  priceMax: '',
  keywords: '',
}

export function buildScryfallQuery(
  filters: DeckSearchFilters,
  format?: Format,
  colorIdentityLimit?: ManaColor[],
): string {
  const terms: string[] = []

  if (filters.text.trim()) terms.push(filters.text.trim())
  if (filters.colors.length > 0) {
    terms.push(`c${filters.colorExact ? '=' : '>='}${filters.colors.join('')}`)
  }
  if (filters.types.trim()) {
    for (const t of filters.types.split(',').map((s) => s.trim()).filter(Boolean)) {
      terms.push(`t:${t}`)
    }
  }
  if (filters.rarities.length > 0) {
    terms.push('(' + filters.rarities.map((r) => `r:${r}`).join(' or ') + ')')
  }
  if (filters.cmcMin) terms.push(`cmc>=${filters.cmcMin}`)
  if (filters.cmcMax) terms.push(`cmc<=${filters.cmcMax}`)
  if (filters.priceMin) terms.push(`usd>=${filters.priceMin}`)
  if (filters.priceMax) terms.push(`usd<=${filters.priceMax}`)
  if (filters.keywords.trim()) {
    for (const k of filters.keywords.split(',').map((s) => s.trim()).filter(Boolean)) {
      terms.push(`keyword:${k}`)
    }
  }
  if (format) terms.push(`f:${format}`)
  if (colorIdentityLimit !== undefined) {
    terms.push(`id<=${colorIdentityLimit.join('') || 'c'}`)
  }

  return terms.length > 0 ? terms.join(' ') : 'game:paper'
}
