import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import BookingsManager, { type BookingClient, type BookingQuote } from '@/components/portal/BookingsManager'
import AgentPlusGate from '@/components/portal/AgentPlusGate'
import { saveBooking, deleteBooking } from '@/app/actions/bookings'
import { todayISO } from '@/lib/dates'
import type { Booking } from '@/lib/types'

export const metadata: Metadata = { title: 'Booking — Agent Portal' }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * A booking, opened from a client's page:
 *   /portal/clients/[id]/booking              new booking for this client
 *   /portal/clients/[id]/booking?quote=<id>   "Mark as booked" from a quote
 *   /portal/clients/[id]/booking?id=<id>      edit a booking
 */
export default async function ClientBookingPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ id?: string; quote?: string }>
}) {
  const { id: clientId } = await params
  const sp = await searchParams
  if (!UUID.test(clientId)) notFound()
  const bookingId = sp.id && UUID.test(sp.id) ? sp.id : undefined
  const quoteId = sp.quote && UUID.test(sp.quote) ? sp.quote : undefined

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const agentRes = await (supabase as any).from('agents').select('id, tier').eq('user_id', user.id).single()
  const agent = agentRes.data as { id: string; tier: string } | null
  if (!agent) redirect('/login')
  if (agent.tier !== 'agent_plus') return <AgentPlusGate feature="Bookings" />

  const [bookingRes, clientsRes, quotesRes, latestRes] = await Promise.all([
    bookingId
      ? (supabase as any).from('bookings').select('*').eq('agent_id', agent.id).eq('id', bookingId)
      : Promise.resolve({ data: [] }),
    (supabase as any).from('clients').select('id, full_name, email, household_id').eq('agent_id', agent.id),
    (supabase as any)
      .from('quotes')
      .select('id, customer_name, client_id, additional_guest_ids, line, ship, start_date, nights, price, guests')
      .eq('agent_id', agent.id)
      .or(`client_id.eq.${clientId},additional_guest_ids.cs.{${clientId}}`)
      .order('created_at', { ascending: false }),
    // New bookings start with the share % the agent used most recently.
    (supabase as any).from('bookings').select('commission_split_pct').eq('agent_id', agent.id)
      .order('created_at', { ascending: false }).limit(1),
  ])

  const bookings = (bookingRes.data ?? []) as Booking[]
  const clients = (clientsRes.data ?? []) as BookingClient[]
  if (!clients.some(c => c.id === clientId)) redirect('/portal/clients')
  // Just deleted, or not this agent's.
  if (bookingId && bookings.length === 0) redirect(`/portal/clients/${clientId}?tab=trips`)

  return (
    <div className="p-8 max-w-3xl">
      <BookingsManager
        bookings={bookings}
        clients={clients}
        quotes={(quotesRes.data ?? []) as BookingQuote[]}
        today={todayISO()}
        onSave={saveBooking}
        onDelete={deleteBooking}
        backHref={`/portal/clients/${clientId}?tab=trips`}
        startBookingId={bookingId}
        startQuoteId={quoteId}
        startClientId={clientId}
        defaultSplitPct={latestRes.data?.[0]?.commission_split_pct ?? 100}
      />
    </div>
  )
}
