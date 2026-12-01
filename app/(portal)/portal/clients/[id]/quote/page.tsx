import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import QuoteBuilder from '@/components/portal/QuoteBuilder'
import AgentPlusGate from '@/components/portal/AgentPlusGate'
import type { Agent, AgentProfile, Quote, Client } from '@/lib/types'

export const metadata: Metadata = { title: 'Quote — Agent Portal' }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** The Quote Builder, opened from a client's page: /portal/clients/[id]/quote(?id=quoteId) */
export default async function ClientQuotePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ id?: string }>
}) {
  const { id: clientId } = await params
  const { id: quoteParam } = await searchParams
  if (!UUID.test(clientId)) notFound()
  const quoteId = quoteParam && UUID.test(quoteParam) ? quoteParam : undefined

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const agentRes = await (supabase as any).from('agents').select('*, agent_profiles(*)').eq('user_id', user.id).single()
  const row = agentRes.data as (Agent & { agent_profiles: AgentProfile | null }) | null
  if (!row) redirect('/login')
  if (row.tier !== 'agent_plus') return <AgentPlusGate feature="Quote Builder" />

  const agent: Agent = {
    id: row.id, user_id: row.user_id, slug: row.slug, full_name: row.full_name,
    email: row.email, tier: row.tier, created_at: row.created_at,
  }

  const [quotesRes, clientsRes] = await Promise.all([
    quoteId
      ? (supabase as any).from('quotes').select('*').eq('agent_id', agent.id).eq('id', quoteId)
      : Promise.resolve({ data: [] }),
    (supabase as any).from('clients').select('*').eq('agent_id', agent.id).order('full_name', { ascending: true }),
  ])
  const quotes = (quotesRes.data ?? []) as Quote[]
  const clients = (clientsRes.data ?? []) as Client[]
  if (!clients.some(c => c.id === clientId)) redirect('/portal/clients')
  // Just deleted, or not this agent's.
  if (quoteId && quotes.length === 0) redirect(`/portal/clients/${clientId}?tab=trips`)

  return (
    <QuoteBuilder
      quotes={quotes}
      agent={agent}
      profile={row.agent_profiles ?? null}
      clients={clients}
      backHref={`/portal/clients/${clientId}?tab=trips`}
      startClientId={clientId}
      startQuoteId={quoteId}
    />
  )
}
