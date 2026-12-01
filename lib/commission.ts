import type { Booking } from '@/lib/types'

type CommissionFields = Pick<Booking, 'commission_amount' | 'commission_split_pct'>

/** The agent's take-home: the booking's commission times their share. Null when no commission is entered. */
export function agentCommission(b: CommissionFields): number | null {
  if (b.commission_amount == null) return null
  const pct = b.commission_split_pct ?? 100
  return Math.round(b.commission_amount * pct) / 100
}

/** The commission as a percentage of the booking total, for a sanity check ("about 12% of the fare"). */
export function commissionRateOfTotal(b: Pick<Booking, 'commission_amount' | 'total_price'>): number | null {
  if (b.commission_amount == null || !b.total_price) return null
  return Math.round((b.commission_amount / b.total_price) * 1000) / 10
}

export type CommissionSummary = {
  /** Not received yet. */
  pending: number
  pendingCount: number
  /** Not received and the expected date has passed. */
  overdue: number
  overdueCount: number
  /** Received during the current calendar year. */
  receivedThisYear: number
  year: string
  /** Earliest upcoming expected payment that hasn't arrived. */
  next: { date: string; amount: number } | null
}

type SummaryFields = CommissionFields & Pick<Booking,
  'status' | 'commission_received' | 'commission_expected_date' | 'commission_received_on'>

export function summarizeCommission(bookings: SummaryFields[], today: string): CommissionSummary {
  const year = today.slice(0, 4)
  const s: CommissionSummary = {
    pending: 0, pendingCount: 0, overdue: 0, overdueCount: 0, receivedThisYear: 0, year, next: null,
  }
  for (const b of bookings) {
    if (b.status === 'cancelled') continue
    const amount = agentCommission(b)
    if (amount == null) continue
    if (b.commission_received) {
      if (b.commission_received_on?.startsWith(year)) s.receivedThisYear += amount
      continue
    }
    s.pending += amount
    s.pendingCount++
    const due = b.commission_expected_date
    if (due && due < today) { s.overdue += amount; s.overdueCount++ }
    if (due && due >= today && (!s.next || due < s.next.date)) s.next = { date: due, amount }
  }
  const r = (n: number) => Math.round(n * 100) / 100
  s.pending = r(s.pending); s.overdue = r(s.overdue); s.receivedThisYear = r(s.receivedThisYear)
  return s
}
