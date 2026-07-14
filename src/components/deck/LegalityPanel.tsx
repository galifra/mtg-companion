import type { LegalityIssue } from '../../lib/legality'

export function LegalityPanel({ issues }: { issues: LegalityIssue[] }) {
  const errors = issues.filter((i) => i.severity === 'error')
  const warnings = issues.filter((i) => i.severity === 'warning')

  if (issues.length === 0) {
    return (
      <div className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-300">
        ✓ Deck is legal — no issues found.
      </div>
    )
  }

  return (
    <div className="space-y-2">
      {errors.length > 0 && (
        <div className="rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2">
          <p className="mb-1 text-xs font-semibold uppercase text-red-300">{errors.length} issue{errors.length === 1 ? '' : 's'}</p>
          <ul className="space-y-0.5 text-sm text-red-200">
            {errors.map((e, i) => (
              <li key={i}>• {e.message}</li>
            ))}
          </ul>
        </div>
      )}
      {warnings.length > 0 && (
        <div className="rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2">
          <p className="mb-1 text-xs font-semibold uppercase text-amber-300">Warnings</p>
          <ul className="space-y-0.5 text-sm text-amber-200">
            {warnings.map((w, i) => (
              <li key={i}>• {w.message}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
