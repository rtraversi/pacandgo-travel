import { formatISODate } from './dates'

/*
 * Turns a cruise trip from Things to Book (travelapp's /api/export/cruise-trips)
 * into a row for the public Trips listing. Pure, so it can be tested on its own.
 * Used by app/actions/travelapp.ts.
 */

export type Sailing = {
  line: string | null
  ship: string | null
  start_date: string | null
  end_date: string | null
  from_place: string | null
  to_place: string | null
  nights: number | null
  ports: string[]
}
export type TravelTrip = { id: number; title: string; sailings: Sailing[] }

const ISO = /^\d{4}-\d{2}-\d{2}$/
const iso = (v: unknown) => (typeof v === 'string' && ISO.test(v) ? v : null)
const str = (v: unknown, max = 200) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null)

/** "Cozumel, Mexico" → "Cozumel"; "Fort Lauderdale (FLL)" → "Fort Lauderdale". */
function city(place: string): string {
  return place.split(',')[0].replace(/\s*\([^)]*\)\s*$/, '').trim()
}

/** Compare place names ignoring case and accents, so "Colon" and "Colón" are one port. */
const fold = (v: string) => v.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

function uniq(list: (string | null)[]): string[] {
  const out: string[] = []
  for (const v of list) if (v && !out.some(o => fold(o) === fold(v))) out.push(v)
  return out
}

function range(a: string | null, b: string | null): string {
  if (!a) return ''
  if (!b || b === a) return formatISODate(a, false)
  const sameMonth = a.slice(0, 7) === b.slice(0, 7)
  return `${formatISODate(a, false)}–${sameMonth ? Number(b.slice(8)) : formatISODate(b, false)}`
}

/** Turn one travelapp trip (one or more sailings) into a Trips row. */
export function toListing(t: TravelTrip) {
  const sailings = t.sailings
    .map(s => ({ ...s, start_date: iso(s.start_date), end_date: iso(s.end_date) }))
    .sort((a, b) => (a.start_date ?? '9999').localeCompare(b.start_date ?? '9999'))
  const first = sailings[0]
  const last = sailings[sailings.length - 1]
  const start = first?.start_date ?? null
  const end = sailings.reduce<string | null>((m, s) => {
    const e = s.end_date ?? s.start_date
    return e && (!m || e > m) ? e : m
  }, null)

  const from = first?.from_place ? city(first.from_place) : null
  const to = last?.to_place ? city(last.to_place) : null
  const calls = sailings.flatMap(s => (Array.isArray(s.ports) ? s.ports : []).map(p => city(String(p))))
  const ports = uniq([from, ...calls, to]).join(', ').slice(0, 500) || null

  let description: string
  if (sailings.length > 1) {
    const legs = sailings.map(s => range(s.start_date, s.end_date)).filter(Boolean).join(', ')
    description = `Back-to-back: ${sailings.length} sailings (${legs})${from ? ` from ${from}` : ''}.`
  } else {
    const nights = first?.nights ? `${first.nights} nights` : null
    const route = from && to && fold(to) !== fold(from)
      ? `from ${from} to ${to}`
      : from ? `round trip from ${from}` : null
    description = [nights, route].filter(Boolean).join(', ')
    description = description ? description[0].toUpperCase() + description.slice(1) + '.' : ''
  }

  return {
    trip_type: 'cruise' as const,
    title: str(t.title),
    description: description || null,
    line: uniq(sailings.map(s => str(s.line, 100))).join(' / ') || null,
    ship: uniq(sailings.map(s => str(s.ship, 100))).join(' / ') || null,
    date_from: start,
    date_to: end,
    ports,
    price: null,
    spots: null,
    active: false,
    travelapp_trip_id: t.id,
    firstShip: str(first?.ship, 100),
  }
}
