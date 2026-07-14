import type { DeckStats } from '../../lib/legality'

export function DeckStatsPanel({ stats }: { stats: DeckStats }) {
  const maxType = Math.max(1, ...Object.values(stats.typeCounts))
  const maxColor = Math.max(1, ...Object.values(stats.colorCounts))

  return (
    <div className="grid grid-cols-2 gap-4 text-sm">
      <div>
        <p className="text-white/50">Total cards</p>
        <p className="text-lg font-semibold text-white">{stats.totalCards}</p>
      </div>
      <div>
        <p className="text-white/50">Avg. mana value</p>
        <p className="text-lg font-semibold text-white">{stats.avgCmc.toFixed(2)}</p>
      </div>
      <div>
        <p className="text-white/50">Unique cards</p>
        <p className="text-lg font-semibold text-white">{stats.uniqueCards}</p>
      </div>
      <div>
        <p className="text-white/50">Estimated value</p>
        <p className="text-lg font-semibold text-emerald-400">${stats.totalValueUsd.toFixed(2)}</p>
      </div>

      <div className="col-span-2">
        <p className="mb-1 text-white/50">Color balance (pips)</p>
        <div className="space-y-1">
          {(Object.keys(stats.colorCounts) as (keyof typeof stats.colorCounts)[]).map((c) => (
            <div key={c} className="flex items-center gap-2">
              <span className={`w-5 text-xs mana-${c}`}>{c}</span>
              <div className="h-2 flex-1 rounded bg-white/5">
                <div
                  className={`h-2 rounded bg-current mana-${c}`}
                  style={{ width: `${(stats.colorCounts[c] / maxColor) * 100}%` }}
                />
              </div>
              <span className="w-6 text-right text-xs text-white/40">{stats.colorCounts[c]}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="col-span-2">
        <p className="mb-1 text-white/50">Card types</p>
        <div className="space-y-1">
          {Object.entries(stats.typeCounts)
            .sort((a, b) => b[1] - a[1])
            .map(([type, count]) => (
              <div key={type} className="flex items-center gap-2">
                <span className="w-20 truncate text-xs text-white/60">{type}</span>
                <div className="h-2 flex-1 rounded bg-white/5">
                  <div className="h-2 rounded bg-amber-400" style={{ width: `${(count / maxType) * 100}%` }} />
                </div>
                <span className="w-6 text-right text-xs text-white/40">{count}</span>
              </div>
            ))}
        </div>
      </div>
    </div>
  )
}
