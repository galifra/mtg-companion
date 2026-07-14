import type { ScryfallCard } from '../types/card'
import { getCachedCard, putCachedCards } from './db'

const BASE = 'https://api.scryfall.com'
const MIN_INTERVAL_MS = 100 // Scryfall asks for ~50-100ms between requests

let lastRequestAt = 0
let queue: Promise<unknown> = Promise.resolve()

/** Serializes all Scryfall requests and enforces a minimum gap between them. */
function throttled<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const wait = Math.max(0, lastRequestAt + MIN_INTERVAL_MS - Date.now())
    if (wait > 0) await new Promise((r) => setTimeout(r, wait))
    lastRequestAt = Date.now()
    return fn()
  })
  // Keep the queue alive even if this call rejects.
  queue = run.catch(() => undefined)
  return run
}

async function request<T>(path: string, params?: Record<string, string | undefined>): Promise<T> {
  const url = new URL(BASE + path)
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined) url.searchParams.set(k, v)
    }
  }
  return throttled(async () => {
    const res = await fetch(url.toString(), {
      headers: { Accept: 'application/json' },
    })
    if (!res.ok) {
      if (res.status === 404) {
        const body = await res.json().catch(() => null)
        throw new ScryfallError(body?.details ?? 'Not found', 404)
      }
      throw new ScryfallError(`Scryfall request failed: ${res.status}`, res.status)
    }
    return res.json() as Promise<T>
  })
}

export class ScryfallError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

interface SearchResponse {
  data: ScryfallCard[]
  has_more: boolean
  next_page?: string
  total_cards?: number
}

export interface SearchOptions {
  page?: number
  order?: 'name' | 'set' | 'released' | 'rarity' | 'cmc' | 'usd' | 'edhrec'
  dir?: 'asc' | 'desc'
  unique?: 'cards' | 'art' | 'prints'
}

export async function searchCards(query: string, opts: SearchOptions = {}): Promise<SearchResponse> {
  const data = await request<SearchResponse>('/cards/search', {
    q: query,
    page: opts.page ? String(opts.page) : undefined,
    order: opts.order,
    dir: opts.dir,
    unique: opts.unique ?? 'cards',
  })
  putCachedCards(data.data).catch(() => undefined)
  return data
}

export async function autocomplete(query: string): Promise<string[]> {
  if (!query.trim()) return []
  const data = await request<{ data: string[] }>('/cards/autocomplete', { q: query })
  return data.data
}

export async function getCardById(id: string): Promise<ScryfallCard> {
  const cached = await getCachedCard(id)
  if (cached) return cached
  const card = await request<ScryfallCard>(`/cards/${id}`)
  putCachedCards([card]).catch(() => undefined)
  return card
}

export async function getCardByExactName(name: string): Promise<ScryfallCard> {
  const card = await request<ScryfallCard>('/cards/named', { exact: name })
  putCachedCards([card]).catch(() => undefined)
  return card
}

export interface CardIdentifier {
  name?: string
  set?: string
  collector_number?: string
  id?: string
}

/** Batch lookup — up to 75 identifiers per call. Used by CSV import. */
export async function getCardsCollection(
  identifiers: CardIdentifier[],
): Promise<{ found: ScryfallCard[]; notFound: CardIdentifier[] }> {
  const chunks: CardIdentifier[][] = []
  for (let i = 0; i < identifiers.length; i += 75) chunks.push(identifiers.slice(i, i + 75))

  const found: ScryfallCard[] = []
  const notFound: CardIdentifier[] = []

  for (const chunk of chunks) {
    const res = await throttled(async () => {
      const r = await fetch(BASE + '/cards/collection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ identifiers: chunk }),
      })
      if (!r.ok) throw new ScryfallError(`Scryfall collection request failed: ${r.status}`, r.status)
      return r.json() as Promise<{ data: ScryfallCard[]; not_found: CardIdentifier[] }>
    })
    found.push(...res.data)
    notFound.push(...res.not_found)
  }

  putCachedCards(found).catch(() => undefined)
  return { found, notFound }
}
