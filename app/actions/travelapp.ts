'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { todayISO } from '@/lib/dates'
import { toListing, type TravelTrip } from '@/lib/travelappListing'

/*
 * "Check Things to Book" on Rob's Trips page. Things to Book (travelapp,
 * trips.iurisos.com) is his main record of trips; this copies across any cruise
 * trip that isn't in his Trips yet.
 *
 * - Only Rob's account can run it (the button is only shown to him too).
 * - Travelapp's export only hands over public-safe details (name, line, ship,
 *   dates, ports), never cabins, booking numbers or money.
 * - New listings arrive hidden (active = false): Trips are public on the agent
 *   page, so Rob switches on the ones he wants to advertise.
 * - Only new trips are added. Listings already copied (or made by hand for the
 *   same ship and sail date, which get linked) are left exactly as they are.
 */

const ADMIN_USER_ID = '552d2159-35e8-440f-b1f5-cd649ff16885'

export type TravelappSyncResult = {
  added: string[]
  linked: string[]
  alreadyHere: number
  skippedPast: number
  skippedUndated: string[]
}

export async function syncTravelappTrips(): Promise<TravelappSyncResult> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user || user.id !== ADMIN_USER_ID) throw new Error('Not available on this account.')
  const agentRes = await (supabase as any).from('agents').select('id').eq('user_id', user.id).single()
  const agentId = agentRes.data?.id as string | undefined
  if (!agentId) throw new Error('Agent not found')

  const token = process.env.TRAVELAPP_EXPORT_TOKEN
  if (!token) throw new Error('Things to Book isn’t connected yet (TRAVELAPP_EXPORT_TOKEN is not set).')
  const base = (process.env.TRAVELAPP_URL || 'https://trips.iurisos.com').replace(/\/$/, '')

  let trips: TravelTrip[]
  try {
    const res = await fetch(`${base}/api/export/cruise-trips`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
      signal: AbortSignal.timeout(15_000),
    })
    if (res.status === 401) throw new Error('Things to Book refused the connection (the token doesn’t match).')
    if (!res.ok) throw new Error(`Things to Book answered with an error (${res.status}).`)
    const json = await res.json()
    trips = Array.isArray(json?.trips) ? json.trips : []
  } catch (e) {
    if (e instanceof Error && e.message.startsWith('Things to Book')) throw e
    throw new Error('Couldn’t reach Things to Book. Try again in a minute.')
  }

  const existingRes = await (supabase as any)
    .from('trips').select('id, ship, date_from, travelapp_trip_id').eq('agent_id', agentId)
  if (existingRes.error) {
    if (/travelapp_trip_id/.test(existingRes.error.message)) {
      throw new Error('Run sql/trips_travelapp.sql in Supabase first.')
    }
    throw new Error(existingRes.error.message)
  }
  const existing = (existingRes.data ?? []) as { id: string; ship: string | null; date_from: string | null; travelapp_trip_id: number | null }[]
  const linkedIds = new Set(existing.map(r => r.travelapp_trip_id).filter((x): x is number => x != null))

  const today = todayISO()
  const result: TravelappSyncResult = { added: [], linked: [], alreadyHere: 0, skippedPast: 0, skippedUndated: [] }

  for (const t of trips) {
    if (!Number.isInteger(t?.id) || !Array.isArray(t.sailings) || t.sailings.length === 0) continue
    if (linkedIds.has(t.id)) { result.alreadyHere++; continue }

    const { firstShip, ...row } = toListing(t)
    if (!row.title) continue
    if (!row.date_from) { result.skippedUndated.push(row.title); continue }
    if ((row.date_to ?? row.date_from) < today) { result.skippedPast++; continue }

    // A listing made by hand for the same ship and sail date: link it, don't duplicate it.
    const manual = existing.find(r =>
      r.travelapp_trip_id == null && r.date_from === row.date_from &&
      !!firstShip && !!r.ship && r.ship.toLowerCase().includes(firstShip.toLowerCase()))
    if (manual) {
      const up = await (supabase as any).from('trips').update({ travelapp_trip_id: t.id })
        .eq('id', manual.id).eq('agent_id', agentId)
      if (up.error) throw new Error(up.error.message)
      manual.travelapp_trip_id = t.id
      result.linked.push(row.title)
      continue
    }

    const ins = await (supabase as any).from('trips').insert({ ...row, agent_id: agentId })
    if (ins.error) throw new Error(ins.error.message)
    result.added.push(row.title)
  }

  revalidatePath('/portal/trips')
  return result
}
