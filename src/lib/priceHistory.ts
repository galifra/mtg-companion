import { db } from './db'
import type { PriceSnapshot } from '../types/collection'

export async function getPriceHistory(cardId: string, foil = false): Promise<{ day: string; price: number }[]> {
  const snapshots = await db.priceHistory.where('cardId').equals(cardId).sortBy('day')
  return snapshots
    .map((s: PriceSnapshot) => ({ day: s.day, price: (foil ? s.usdFoil : s.usd) ?? NaN }))
    .filter((p) => Number.isFinite(p.price))
}

export function priceTrend(points: { day: string; price: number }[]): 'up' | 'down' | 'flat' | null {
  if (points.length < 2) return null
  const diff = points[points.length - 1].price - points[0].price
  if (Math.abs(diff) < 0.01) return 'flat'
  return diff > 0 ? 'up' : 'down'
}
