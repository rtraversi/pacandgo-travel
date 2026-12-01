'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import type { Booking, Quote, QuoteStatus } from '@/lib/types'
import { TRIP_TYPE_CONFIG, tripTypeOf } from '@/lib/tripTypes'
import { formatISODate } from '@/lib/dates'
import { balanceDue, bookingLabel } from '@/lib/attention'
import {
  BOOKING_STATUS_LABEL as STATUS_LABEL, BOOKING_STATUS_TONE as STATUS_TONE, QUOTE_STATUS_LABEL, QUOTE_STATUS_TONE,
} from '@/lib/statusLabels'

interface Props {
  clientId: string
  quotes: Quote[]
  bookings: Booking[]
  today: string
  onSetQuoteStatus: (id: string, status: QuoteStatus) => Promise<void>
}

const sectionTitleCls = 'text-[0.65rem] font-bold tracking-[0.18em] uppercase text-white/45 mb-3'

function usd(n: number | null): string {
  if (n == null) return ''
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n)
}

function isPast(b: Booking, today: string): boolean {
  return b.status === 'completed'
    || (!!b.return_date && b.return_date < today)
    || (!b.return_date && !!b.depart_date && b.depart_date < today)
}

export default function ClientTrips({ clientId, quotes, bookings, today, onSetQuoteStatus }: Props) {
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const base = `/portal/clients/${clientId}`

  const bookedQuoteIds = new Set(bookings.map(b => b.quote_id).filter(Boolean))
  const status = (q: Quote): QuoteStatus => q.status ?? 'draft'
  // A quote that became a booking is shown by its booking, not twice.
  const openQuotes = quotes.filter(q => !bookedQuoteIds.has(q.id) && status(q) !== 'lost')
  const lostQuotes = quotes.filter(q => !bookedQuoteIds.has(q.id) && status(q) === 'lost')

  const upcoming = bookings
    .filter(b => b.status !== 'cancelled' && !isPast(b, today))
    .sort((a, b) => (a.depart_date ?? '9999').localeCompare(b.depart_date ?? '9999'))
  const past = bookings
    .filter(b => b.status === 'cancelled' || isPast(b, today))
    .sort((a, b) => (b.depart_date ?? '').localeCompare(a.depart_date ?? ''))

  function changeStatus(id: string, next: QuoteStatus) {
    setError(null)
    startTransition(async () => {
      try { await onSetQuoteStatus(id, next) }
      catch (e) { setError(e instanceof Error ? e.message : 'Could not change the status.') }
    })
  }

  const empty = quotes.length === 0 && bookings.length === 0

  return (
    <div className="space-y-8 max-w-2xl">
      <div className="flex flex-wrap gap-2">
        <Link href={`${base}/quote`}
          className="bg-gold text-navy font-semibold px-4 py-2 rounded-lg hover:bg-gold-hover transition text-sm">
          + New quote
        </Link>
        <Link href={`${base}/booking`}
          className="border border-gold/40 text-gold font-semibold px-4 py-2 rounded-lg hover:bg-gold/10 transition text-sm">
          + Add booking
        </Link>
      </div>

      {error && <p className="text-red-400 text-sm">{error}</p>}

      {empty && (
        <div className="border border-dashed border-white/15 rounded-xl py-12 text-center">
          <p className="text-white/35 text-sm">No quotes or trips yet.</p>
          <p className="text-white/25 text-xs mt-1">Build a quote, then mark it booked when they say yes.</p>
        </div>
      )}

      {openQuotes.length > 0 && (
        <section>
          <h3 className={sectionTitleCls}>Quoted ({openQuotes.length})</h3>
          <div className="space-y-2">
            {openQuotes.map(q => (
              <div key={q.id} className="bg-white/5 border border-white/10 rounded-xl px-5 py-4">
                <div className="flex items-start gap-4">
                  <Link href={`${base}/quote?id=${q.id}`} className="flex-1 min-w-0 group">
                    <p className="text-white text-sm font-medium group-hover:text-gold transition truncate">{q.line} · {q.ship}</p>
                    <p className="text-white/40 text-xs mt-0.5">
                      {[
                        q.start_date ? formatISODate(q.start_date) : 'No date yet',
                        q.nights ? `${q.nights} nights` : null,
                        q.room_category,
                        q.price ? `${usd(q.price * (q.guests || 1))} est.` : null,
                      ].filter(Boolean).join(' · ')}
                    </p>
                  </Link>
                  <select value={status(q)} disabled={isPending}
                    onChange={e => changeStatus(q.id, e.target.value as QuoteStatus)}
                    className={`text-xs rounded-full px-2 py-1 border-0 shrink-0 ${QUOTE_STATUS_TONE[status(q)]}`}>
                    <option value="draft" className="bg-navy text-white">{QUOTE_STATUS_LABEL.draft}</option>
                    <option value="sent" className="bg-navy text-white">{QUOTE_STATUS_LABEL.sent}</option>
                    <option value="booked" className="bg-navy text-white" disabled={status(q) !== 'booked'}>{QUOTE_STATUS_LABEL.booked}</option>
                    <option value="lost" className="bg-navy text-white">{QUOTE_STATUS_LABEL.lost}</option>
                  </select>
                </div>
                <div className="flex gap-4 mt-3 text-xs">
                  <Link href={`${base}/quote?id=${q.id}`} className="text-white/50 hover:text-white">Open quote</Link>
                  <Link href={`${base}/booking?quote=${q.id}`} className="text-gold hover:underline">Mark as booked →</Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {upcoming.length > 0 && (
        <section>
          <h3 className={sectionTitleCls}>Booked ({upcoming.length})</h3>
          <div className="space-y-2">{upcoming.map(b => <BookingRow key={b.id} b={b} base={base} clientId={clientId} />)}</div>
        </section>
      )}

      {(past.length > 0 || lostQuotes.length > 0) && (
        <section>
          <h3 className={sectionTitleCls}>Travelled &amp; closed</h3>
          <div className="space-y-2">
            {past.map(b => <BookingRow key={b.id} b={b} base={base} clientId={clientId} />)}
            {lostQuotes.map(q => (
              <div key={q.id} className="flex items-center gap-4 bg-white/[0.03] border border-white/10 rounded-xl px-5 py-3 opacity-70">
                <Link href={`${base}/quote?id=${q.id}`} className="flex-1 min-w-0 text-sm text-white/70 hover:text-white truncate">
                  Quote: {q.line} · {q.ship}{q.start_date ? ` · ${formatISODate(q.start_date)}` : ''}
                </Link>
                <button onClick={() => changeStatus(q.id, 'draft')} disabled={isPending}
                  className="text-xs text-white/40 hover:text-white shrink-0">Reopen</button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

function BookingRow({ b, base, clientId }: { b: Booking; base: string; clientId: string }) {
  const balance = balanceDue(b)
  const type = tripTypeOf(b)
  const travellingWith = b.client_id !== clientId ? 'Travelling as a guest' : null
  return (
    <Link href={`${base}/booking?id=${b.id}`}
      className="flex items-center gap-4 bg-white/5 border border-white/10 rounded-xl px-5 py-4 hover:bg-white/[0.08] transition">
      <div className="flex-1 min-w-0">
        <p className="text-white text-sm font-medium truncate">
          {[type !== 'cruise' ? TRIP_TYPE_CONFIG[type].label : null, bookingLabel(b)].filter(Boolean).join(' · ')}
        </p>
        <p className="text-white/40 text-xs mt-0.5">
          {[
            b.depart_date ? `${formatISODate(b.depart_date)}${b.return_date ? ` to ${formatISODate(b.return_date)}` : ''}` : 'No dates yet',
            b.confirmation_number ? `Conf. ${b.confirmation_number}` : null,
            b.final_payment_due && b.status !== 'paid_in_full' && balance !== 0 ? `Final payment ${formatISODate(b.final_payment_due)}` : null,
            travellingWith,
          ].filter(Boolean).join(' · ')}
        </p>
      </div>
      <div className="flex flex-col items-end gap-1.5 shrink-0">
        <span className={`text-[0.65rem] rounded-full px-2 py-0.5 ${STATUS_TONE[b.status]}`}>{STATUS_LABEL[b.status]}</span>
        {balance != null && balance > 0 && b.status !== 'cancelled' && (
          <span className="text-white/60 text-xs">{usd(balance)} due</span>
        )}
      </div>
    </Link>
  )
}
