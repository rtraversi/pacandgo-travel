import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import ClientsManager from '@/components/portal/ClientsManager'
import ClientTrips from '@/components/portal/ClientTrips'
import AgentPlusGate from '@/components/portal/AgentPlusGate'
import { saveClient, deleteClient, linkHousehold, unlinkFromHousehold, saveWish, deleteWish } from '@/app/actions/clients'
import { extractClientProfile } from '@/app/actions/clientExtract'
import { setQuoteStatus } from '@/app/actions/quotes'
import { daysBetween, formatISODate, todayISO } from '@/lib/dates'
import type { Booking, Client, ClientWish, Quote } from '@/lib/types'

export const metadata: Metadata = { title: 'Client — Agent Portal' }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

type Tab = 'profile' | 'trips'

export default async function ClientPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ tab?: string }>
}) {
  const { id } = await params
  const { tab: tabParam } = await searchParams
  if (!UUID.test(id)) notFound()
  const tab: Tab = tabParam === 'trips' ? 'trips' : 'profile'

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const agentRes = await (supabase as any).from('agents').select('id, tier').eq('user_id', user.id).single()
  const agent = agentRes.data as { id: string; tier: string } | null
  if (!agent) redirect('/login')
  if (agent.tier !== 'agent_plus') return <AgentPlusGate feature="Clients" />

  const [clientsRes, wishesRes, quotesRes, bookingsRes] = await Promise.all([
    (supabase as any).from('clients').select('*').eq('agent_id', agent.id).order('full_name', { ascending: true }),
    (supabase as any).from('client_wishes').select('*').eq('agent_id', agent.id).eq('client_id', id)
      .order('created_at', { ascending: true }),
    // This client's quotes, as the lead or as a guest.
    (supabase as any).from('quotes').select('*').eq('agent_id', agent.id)
      .or(`client_id.eq.${id},additional_guest_ids.cs.{${id}}`)
      .order('created_at', { ascending: false }),
    (supabase as any).from('bookings').select('*').eq('agent_id', agent.id)
      .or(`client_id.eq.${id},traveler_ids.cs.{${id}}`)
      .order('depart_date', { ascending: true }),
  ])

  const clients = (clientsRes.data ?? []) as Client[]
  const client = clients.find(c => c.id === id)
  // Deleted (or not this agent's): back to the list rather than a 404.
  if (!client) redirect('/portal/clients')

  const wishes = (wishesRes.data ?? []) as ClientWish[]
  const quotes = (quotesRes.data ?? []) as Quote[]
  const bookings = (bookingsRes.data ?? []) as Booking[]
  const today = todayISO()

  const household = client.household_id
    ? clients.filter(c => c.household_id === client.household_id && c.id !== client.id)
    : []
  const bookedQuoteIds = new Set(bookings.map(b => b.quote_id))
  const openQuotes = quotes.filter(q => !bookedQuoteIds.has(q.id) && (q.status ?? 'draft') !== 'lost' && q.status !== 'booked').length
  const upcoming = bookings.filter(b =>
    b.status !== 'cancelled' && b.status !== 'completed' && (b.return_date ?? b.depart_date ?? today) >= today)
  const nextTrip = upcoming.find(b => b.depart_date && b.depart_date >= today)

  let passport: { label: string; red: boolean } | null = null
  if (client.passport_expiry) {
    const days = daysBetween(today, client.passport_expiry)
    if (days < 0) passport = { label: 'Passport expired', red: true }
    else if (days < 183) passport = { label: `Passport expires ${formatISODate(client.passport_expiry)}`, red: false }
  }

  const base = `/portal/clients/${id}`
  const tabCls = (t: Tab) => `px-4 py-2 text-sm border-b-2 -mb-px transition ${
    tab === t ? 'border-gold text-gold font-medium' : 'border-transparent text-white/50 hover:text-white'
  }`

  return (
    <div className="p-8 max-w-3xl">
      <Link href="/portal/clients" className="text-white/40 hover:text-white transition text-sm">← Clients</Link>

      {/* Header */}
      <div className="mt-4 mb-6">
        <h1 className="text-3xl font-display text-white">
          {client.full_name}
          {client.preferred_name && <span className="text-white/40 text-xl"> ({client.preferred_name})</span>}
        </h1>
        <p className="text-white/45 text-sm mt-1">
          {[client.email, client.phone].filter(Boolean).join(' · ') || 'No contact details yet'}
        </p>
        {household.length > 0 && (
          <p className="text-white/45 text-sm mt-1">
            Family:{' '}
            {household.map((m, i) => (
              <span key={m.id}>
                {i > 0 && ', '}
                <Link href={`/portal/clients/${m.id}`} className="text-white/70 hover:text-gold">{m.full_name}</Link>
              </span>
            ))}
          </p>
        )}
        <div className="flex flex-wrap gap-2 mt-3">
          {passport && (
            <span className={`text-xs rounded-full px-2.5 py-1 ${passport.red ? 'bg-red-500/15 text-red-300' : 'bg-amber-400/15 text-amber-200'}`}>
              {passport.label}
            </span>
          )}
          {openQuotes > 0 && (
            <span className="text-xs rounded-full px-2.5 py-1 bg-white/10 text-white/70">
              {openQuotes} open quote{openQuotes > 1 ? 's' : ''}
            </span>
          )}
          {nextTrip?.depart_date && (
            <span className="text-xs rounded-full px-2.5 py-1 bg-sky-400/15 text-sky-200">
              Next trip {formatISODate(nextTrip.depart_date)}
            </span>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-white/10 mb-6">
        <Link href={base} className={tabCls('profile')} scroll={false}>Profile</Link>
        <Link href={`${base}?tab=trips`} className={tabCls('trips')} scroll={false}>
          Quotes &amp; Trips
          {(quotes.length + bookings.length) > 0 && (
            <span className="ml-1.5 text-[0.65rem] text-white/40">({quotes.length + bookings.length})</span>
          )}
        </Link>
      </div>

      {tab === 'profile' ? (
        <ClientsManager
          singleClientId={client.id}
          clients={clients}
          wishes={wishes}
          onSave={saveClient}
          onDelete={deleteClient}
          onLinkHousehold={linkHousehold}
          onUnlinkHousehold={unlinkFromHousehold}
          onSaveWish={saveWish}
          onDeleteWish={deleteWish}
          onExtract={extractClientProfile}
        />
      ) : (
        <ClientTrips
          clientId={client.id}
          quotes={quotes}
          bookings={bookings}
          today={today}
          onSetQuoteStatus={setQuoteStatus}
        />
      )}
    </div>
  )
}
