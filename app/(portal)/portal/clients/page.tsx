import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import ClientsManager from '@/components/portal/ClientsManager'
import AgentPlusGate from '@/components/portal/AgentPlusGate'
import { saveClient, deleteClient, linkHousehold, unlinkFromHousehold, saveWish, deleteWish } from '@/app/actions/clients'
import { extractClientProfile } from '@/app/actions/clientExtract'
import { todayISO } from '@/lib/dates'
import type { Client, ClientWish } from '@/lib/types'

export const metadata: Metadata = { title: 'Clients — Agent Portal' }

export default async function ClientsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const agentRes = await (supabase as any).from('agents').select('id, tier').eq('user_id', user.id).single()
  const agent = agentRes.data as { id: string; tier: string } | null
  if (!agent) redirect('/login')

  if (agent.tier !== 'agent_plus') return <AgentPlusGate feature="Clients" />

  const today = todayISO()
  const [clientsRes, wishesRes, tripsRes] = await Promise.all([
    (supabase as any)
      .from('clients')
      .select('*')
      .eq('agent_id', agent.id)
      .order('full_name', { ascending: true }),
    (supabase as any)
      .from('client_wishes')
      .select('*')
      .eq('agent_id', agent.id)
      .order('created_at', { ascending: true }),
    (supabase as any)
      .from('bookings')
      .select('client_id, traveler_ids, depart_date')
      .eq('agent_id', agent.id)
      .in('status', ['hold', 'booked', 'paid_in_full'])
      .gte('depart_date', today)
      .order('depart_date', { ascending: true }),
  ])

  const clients = (clientsRes.data ?? []) as Client[]
  const wishes = (wishesRes.data ?? []) as ClientWish[]

  // Earliest upcoming departure for everyone travelling, lead or guest.
  const nextTrips: Record<string, string> = {}
  for (const b of (tripsRes.data ?? []) as { client_id: string | null; traveler_ids: string[]; depart_date: string }[]) {
    for (const cid of [b.client_id, ...(b.traveler_ids ?? [])]) {
      if (cid && !nextTrips[cid]) nextTrips[cid] = b.depart_date
    }
  }

  return (
    <div className="p-8 max-w-3xl">
      <ClientsManager
        clients={clients}
        wishes={wishes}
        onSave={saveClient}
        onDelete={deleteClient}
        onLinkHousehold={linkHousehold}
        onUnlinkHousehold={unlinkFromHousehold}
        onSaveWish={saveWish}
        onDeleteWish={deleteWish}
        onExtract={extractClientProfile}
        nextTrips={nextTrips}
      />
    </div>
  )
}
