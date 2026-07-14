import { useEffect, useState } from 'react'
import { getPriceHistory, priceTrend } from '../../lib/priceHistory'

const TREND_COLOR: Record<string, string> = { up: '#4ade80', down: '#f87171', flat: '#9c96ad' }
const TREND_ICON: Record<string, string> = { up: '▲', down: '▼', flat: '▬' }

export function PriceSparkline({ cardId, foil = false }: { cardId: string; foil?: boolean }) {
  const [points, setPoints] = useState<{ day: string; price: number }[] | null>(null)

  useEffect(() => {
    let cancelled = false
    getPriceHistory(cardId, foil).then((p) => {
      if (!cancelled) setPoints(p)
    })
    return () => {
      cancelled = true
    }
  }, [cardId, foil])

  if (!points || points.length < 2) return null

  const trend = priceTrend(points)
  const min = Math.min(...points.map((p) => p.price))
  const max = Math.max(...points.map((p) => p.price))
  const range = max - min || 1
  const w = 60
  const h = 20
  const path = points
    .map((p, i) => {
      const x = (i / (points.length - 1)) * w
      const y = h - ((p.price - min) / range) * h
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')

  return (
    <span className="inline-flex items-center gap-1" title={`${points.length} price points tracked locally`}>
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
        <path d={path} fill="none" stroke={trend ? TREND_COLOR[trend] : '#9c96ad'} strokeWidth={1.5} />
      </svg>
      {trend && <span style={{ color: TREND_COLOR[trend] }} className="text-[10px]">{TREND_ICON[trend]}</span>}
    </span>
  )
}
