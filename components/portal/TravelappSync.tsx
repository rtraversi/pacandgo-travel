'use client'

import { useState, useTransition } from 'react'
import { RefreshCw } from 'lucide-react'
import type { TravelappSyncResult } from '@/app/actions/travelapp'

/** Rob's "Check Things to Book" button on the Trips page. */
export default function TravelappSync({ onSync }: { onSync: () => Promise<TravelappSyncResult> }) {
  const [isPending, startTransition] = useTransition()
  const [result, setResult] = useState<TravelappSyncResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  function run() {
    setError(null); setResult(null)
    startTransition(async () => {
      try { setResult(await onSync()) }
      catch (e) { setError(e instanceof Error ? e.message : 'Something went wrong.') }
    })
  }

  const n = result?.added.length ?? 0
  return (
    <div className="bg-white/5 border border-white/10 rounded-xl px-5 py-4 mb-6">
      <div className="flex items-center gap-4">
        <div className="flex-1 min-w-0">
          <p className="text-white text-sm font-medium">Things to Book</p>
          <p className="text-white/40 text-xs mt-0.5">
            Copies any cruise trip from Things to Book that isn&apos;t here yet. New trips come in hidden.
          </p>
        </div>
        <button onClick={run} disabled={isPending}
          className="shrink-0 flex items-center gap-2 bg-gold text-navy font-semibold text-xs px-4 py-2 rounded-lg hover:bg-gold-hover transition disabled:opacity-50">
          <RefreshCw size={13} className={isPending ? 'animate-spin' : ''} />
          {isPending ? 'Checking…' : 'Check Things to Book'}
        </button>
      </div>

      {error && <p className="text-red-400 text-sm mt-3">{error}</p>}
      {result && (
        <div className="text-sm mt-3 space-y-1">
          {n > 0 ? (
            <p className="text-emerald-400">
              Added {n} trip{n === 1 ? '' : 's'}: {result.added.join(', ')}. They&apos;re hidden: switch on the ones to show on your page.
            </p>
          ) : (
            <p className="text-white/70">No new trips.</p>
          )}
          {result.linked.length > 0 && (
            <p className="text-white/50 text-xs">Linked to listings you&apos;d already made: {result.linked.join(', ')}.</p>
          )}
          <p className="text-white/40 text-xs">
            {[
              result.alreadyHere ? `${result.alreadyHere} already here` : null,
              result.skippedPast ? `${result.skippedPast} past trip${result.skippedPast === 1 ? '' : 's'} skipped` : null,
              result.skippedUndated.length ? `no dates yet: ${result.skippedUndated.join(', ')}` : null,
            ].filter(Boolean).join(' · ')}
          </p>
        </div>
      )}
    </div>
  )
}
