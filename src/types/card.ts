export type ManaColor = 'W' | 'U' | 'B' | 'R' | 'G'

export type LegalityStatus = 'legal' | 'not_legal' | 'banned' | 'restricted'

export const TRACKED_FORMATS = [
  'standard',
  'pioneer',
  'modern',
  'legacy',
  'vintage',
  'pauper',
  'commander',
  'brawl',
] as const

export type Format = (typeof TRACKED_FORMATS)[number]

export interface CardFace {
  name: string
  mana_cost?: string
  type_line?: string
  oracle_text?: string
  power?: string
  toughness?: string
  loyalty?: string
  colors?: ManaColor[]
  image_uris?: {
    small: string
    normal: string
    large: string
    art_crop: string
  }
}

/** Subset of the Scryfall card object we actually use. */
export interface ScryfallCard {
  id: string
  oracle_id: string
  name: string
  lang: string
  mana_cost?: string
  cmc: number
  type_line: string
  oracle_text?: string
  power?: string
  toughness?: string
  loyalty?: string
  colors?: ManaColor[]
  color_identity: ManaColor[]
  keywords: string[]
  legalities: Record<Format | string, LegalityStatus>
  rarity: 'common' | 'uncommon' | 'rare' | 'special' | 'mythic' | 'bonus'
  set: string
  set_name: string
  collector_number: string
  layout: string
  image_uris?: {
    small: string
    normal: string
    large: string
    art_crop: string
  }
  card_faces?: CardFace[]
  prices: {
    usd: string | null
    usd_foil: string | null
    eur: string | null
    tix: string | null
  }
  scryfall_uri: string
  released_at: string
}

export function cardImage(card: ScryfallCard, size: 'small' | 'normal' | 'large' | 'art_crop' = 'normal'): string | undefined {
  if (card.image_uris) return card.image_uris[size]
  if (card.card_faces?.[0]?.image_uris) return card.card_faces[0].image_uris[size]
  return undefined
}

export function cardUsdPrice(card: ScryfallCard, foil = false): number | null {
  const raw = foil ? card.prices.usd_foil : card.prices.usd
  if (!raw) return null
  const n = Number(raw)
  return Number.isFinite(n) ? n : null
}

export function isLand(card: ScryfallCard): boolean {
  return card.type_line.includes('Land')
}

export function isBasicLand(card: ScryfallCard): boolean {
  return card.type_line.includes('Basic Land')
}
