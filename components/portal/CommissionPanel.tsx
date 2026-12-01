import Link from 'next/link'
import type { CommissionSummary } from '@/lib/commission'
import { formatISODate } from '@/lib/dates'

function usd(n: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n)
}

/** Dashboard totals of the agent's own share of commission (after their split). */
export default function CommissionPanel({ summary }: { summary: CommissionSummary }) {
  const { pending, pendingCount, overdue, overdueCount, receivedThisYear, year, next } = summary
  const nothingYet = pendingCount === 0 && receivedThisYear === 0

  return (
    <div className="bg-white/5 border border-white/10 rounded-xl p-6 mb-8">
      <div className="flex items-center justify-between mb-4">
        <p className="text-xs font-bold tracking-widest uppercase text-white/40">Your Commission</p>
        <Link href="/portal/bookings" className="text-gold text-xs hover:underline">All bookings →</Link>
      </div>

      {nothingYet ? (
        <p className="text-white/40 text-sm">
          Add the commission and your share to a booking and your totals show up here.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <p className="text-3xl font-display text-white">{usd(pending)}</p>
              <p className="text-white/45 text-xs mt-1">
                Expected · {pendingCount} booking{pendingCount === 1 ? '' : 's'}
              </p>
            </div>
            <div>
              <p className={`text-3xl font-display ${overdueCount > 0 ? 'text-amber-300' : 'text-white/40'}`}>{usd(overdue)}</p>
              <p className="text-white/45 text-xs mt-1">
                {overdueCount > 0 ? `Overdue · ${overdueCount} booking${overdueCount === 1 ? '' : 's'}` : 'Nothing overdue'}
              </p>
            </div>
            <div>
              <p className="text-3xl font-display text-emerald-300">{usd(receivedThisYear)}</p>
              <p className="text-white/45 text-xs mt-1">Received in {year}</p>
            </div>
          </div>
          {next && (
            <p className="text-white/45 text-xs mt-4">
              Next payment: {usd(next.amount)} expected {formatISODate(next.date)}.
            </p>
          )}
        </>
      )}
    </div>
  )
}
