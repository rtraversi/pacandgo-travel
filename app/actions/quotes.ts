'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import type { QuoteAIData, QuoteStatus } from '@/lib/types'

export type QuoteFormData = {
  customer_name: string | null
  customer_email: string | null
  client_info: import('@/lib/types').ClientInfo | null
  client_id: string | null
  additional_guest_ids: string[]
  line: string
  ship: string
  start_date: string | null
  nights: number | null
  room_category: string | null
  price: number | null
  guests: number
  notes: string | null
  ai_data: QuoteAIData
}

const QUOTE_STATUSES: QuoteStatus[] = ['draft', 'sent', 'booked', 'lost']

function revalidateQuotePaths() {
  revalidatePath('/portal/quotes')
  revalidatePath('/portal/clients', 'layout')
}

async function getAgentId(supabase: Awaited<ReturnType<typeof createClient>>) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')
  const res = await (supabase as any).from('agents').select('id').eq('user_id', user.id).single()
  if (!res.data) throw new Error('Agent not found')
  return res.data.id as string
}

export async function saveQuote(data: QuoteFormData, id?: string): Promise<{ id: string }> {
  const supabase = await createClient()
  const agentId = await getAgentId(supabase)

  if (data.client_id) {
    const clientRes = await (supabase as any).from('clients').select('id').eq('id', data.client_id).eq('agent_id', agentId).single()
    if (!clientRes.data) throw new Error('Client not found')
  }

  if (id) {
    const res = await (supabase as any).from('quotes').update(data).eq('id', id).eq('agent_id', agentId)
    if (res.error) throw new Error(res.error.message)
    revalidateQuotePaths()
    return { id }
  } else {
    const res = await (supabase as any)
      .from('quotes')
      .insert({ ...data, agent_id: agentId })
      .select('id')
      .single()
    if (res.error) throw new Error(res.error.message)
    revalidateQuotePaths()
    return { id: res.data.id }
  }
}

export async function deleteQuote(id: string) {
  const supabase = await createClient()
  const agentId = await getAgentId(supabase)
  const { error } = await (supabase as any).from('quotes').delete().eq('id', id).eq('agent_id', agentId)
  if (error) throw new Error(error.message)
  revalidateQuotePaths()
}

export async function setQuoteStatus(id: string, status: QuoteStatus) {
  if (!QUOTE_STATUSES.includes(status)) throw new Error('Unknown status')
  const supabase = await createClient()
  const agentId = await getAgentId(supabase)
  const { error } = await (supabase as any).from('quotes').update({ status }).eq('id', id).eq('agent_id', agentId)
  if (error) {
    if (/status/.test(error.message)) throw new Error('Quote status needs the quote_status database update first.')
    throw new Error(error.message)
  }
  revalidateQuotePaths()
}
