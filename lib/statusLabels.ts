import type { BookingStatus, QuoteStatus } from '@/lib/types'

export const BOOKING_STATUS_LABEL: Record<BookingStatus, string> = {
  hold: 'Courtesy hold', booked: 'Booked', paid_in_full: 'Paid in full', completed: 'Completed', cancelled: 'Cancelled',
}
export const BOOKING_STATUS_TONE: Record<BookingStatus, string> = {
  hold: 'bg-amber-400/15 text-amber-200',
  booked: 'bg-sky-400/15 text-sky-200',
  paid_in_full: 'bg-emerald-400/15 text-emerald-200',
  completed: 'bg-white/10 text-white/50',
  cancelled: 'bg-red-500/10 text-red-300/70',
}

export const QUOTE_STATUS_LABEL: Record<QuoteStatus, string> = {
  draft: 'Draft', sent: 'Sent to client', booked: 'Booked', lost: 'Didn’t book',
}
export const QUOTE_STATUS_TONE: Record<QuoteStatus, string> = {
  draft: 'bg-white/10 text-white/60',
  sent: 'bg-sky-400/15 text-sky-200',
  booked: 'bg-emerald-400/15 text-emerald-200',
  lost: 'bg-red-500/10 text-red-300/70',
}
