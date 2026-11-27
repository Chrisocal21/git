// What adding a Navan trip to a job would change. It only fills what's empty and adds
// what's missing: nothing already typed on the job is ever replaced.

import type { Fldr, FlightSegment, HotelInfo } from '@/types/fldr'
import type { NavanFlight, NavanHotel, NavanTrip } from '@/lib/navanTypes'
import { dayKey, fmtDateTime, parseLocal } from '@/lib/jobFormat'
import { travelerNames } from '@/lib/travelerNames'

export interface Airport {
  code: string
  name: string
  address: string
}

export interface NavanPlan {
  /** Empty when the job already has everything */
  updates: { flight_info?: FlightSegment[]; hotel_info?: HotelInfo }
  /** What tapping Add would do, one line each */
  changes: string[]
  /** Things to check by hand: they differ, were canceled, or don't fit on the job */
  warnings: string[]
}

const clean = (value: string | null | undefined) => (value || '').trim().toLowerCase().replace(/\s+/g, ' ')

/** "AA 0610" and "aa610" are the same flight */
const flightKey = (value: string | null | undefined) => (value || '').replace(/\D/g, '').replace(/^0+/, '')

type Ticket = { name: string; confirmation: string }

/** One confirmation when everyone shares it; otherwise each next to its traveler */
function confirmationText(tickets: Ticket[]): string {
  const codes = Array.from(new Set(tickets.map(t => t.confirmation).filter(Boolean)))
  if (codes.length <= 1) return codes[0] || ''
  return tickets.filter(t => t.confirmation).map(t => `${t.name} ${t.confirmation}`).join(' · ')
}

function isBlank(segment: FlightSegment): boolean {
  return !(
    segment.departure_airport ||
    segment.departure_code ||
    segment.arrival_airport ||
    segment.arrival_code ||
    segment.departure_time ||
    segment.arrival_time ||
    segment.airline ||
    segment.flight_number ||
    segment.confirmation ||
    segment.notes ||
    segment.travelers?.length
  )
}

function sameFlight(segment: FlightSegment, flight: NavanFlight): boolean {
  if (dayKey(segment.departure_time) !== dayKey(flight.departure_time)) return false
  if (flightKey(segment.flight_number)) return flightKey(segment.flight_number) === flightKey(flight.flight_number)
  return clean(segment.departure_code) === clean(flight.departure_code) && clean(segment.arrival_code) === clean(flight.arrival_code)
}

const route = (flight: NavanFlight) => `${flight.departure_code} → ${flight.arrival_code}, ${fmtDateTime(flight.departure_time)}`

/** Outbound first; a quick onward hop is a connection; the last one after that is the way home */
function segmentType(all: FlightSegment[], index: number): FlightSegment['segment_type'] {
  if (index === 0) return 'outbound'
  const before = all[index - 1]
  const landed = parseLocal(before.arrival_time)
  const leaves = parseLocal(all[index].departure_time)
  const hours = landed && leaves ? (leaves.getTime() - landed.getTime()) / 3600000 : null
  if (hours !== null && hours >= 0 && hours <= 8 && before.arrival_code === all[index].departure_code) return 'connection'
  return index === all.length - 1 ? 'return' : 'other'
}

export function planNavanImport(
  fldr: Pick<Fldr, 'flight_info' | 'hotel_info'>,
  trip: NavanTrip,
  /** Every name Burrow has for people: staff on the job and team profiles */
  known: string[],
  airports: Airport[],
  newId: () => string
): NavanPlan {
  const changes: string[] = []
  const warnings: string[] = []
  const updates: NavanPlan['updates'] = {}

  // ── Flights ──
  const existing = Array.isArray(fldr.flight_info) ? fldr.flight_info : []
  const segments = existing.filter(segment => !isBlank(segment)).map(segment => ({ ...segment }))
  const added = new Set<string>()
  let flightsChanged = false
  const names = travelerNames(
    trip.flights.flatMap(f => f.travelers.map(t => t.name)),
    known
  )
  const unmatched = Array.from(names).filter(([navanName, used]) => navanName === used && !known.some(name => clean(name) === clean(navanName)))
  for (const [navanName] of unmatched) {
    warnings.push(`No profile matched ${navanName}, so the full name is used.`)
  }

  for (const flight of trip.flights) {
    const tickets: Ticket[] = flight.travelers.map(t => ({ name: names.get(t.name) || t.name, confirmation: t.confirmation }))
    const from = airports.find(a => a.code === flight.departure_code)
    const to = airports.find(a => a.code === flight.arrival_code)
    const incoming = {
      departure_code: flight.departure_code,
      departure_airport: from?.name || flight.departure_city,
      departure_address: from?.address || flight.departure_address,
      departure_time: flight.departure_time,
      arrival_code: flight.arrival_code,
      arrival_airport: to?.name || flight.arrival_city,
      arrival_address: to?.address || flight.arrival_address,
      arrival_time: flight.arrival_time,
      airline: flight.airline,
      flight_number: flight.flight_number,
    }
    const match = segments.find(segment => !added.has(segment.id) && sameFlight(segment, flight))

    if (!match) {
      const segment: FlightSegment = {
        id: newId(),
        ...incoming,
        confirmation: confirmationText(tickets) || null,
        notes: null,
        segment_type: null,
        travelers: tickets.length > 0 ? tickets.map(t => t.name) : null,
      }
      segments.push(segment)
      added.add(segment.id)
      flightsChanged = true
      changes.push(`Add flight ${route(flight)}${tickets.length > 0 ? ` (${tickets.map(t => t.name).join(', ')})` : ''}`)
      continue
    }

    const filled: string[] = []
    for (const field of Object.keys(incoming) as Array<keyof typeof incoming>) {
      if (!match[field] && incoming[field]) {
        match[field] = incoming[field] as string
        filled.push(field)
      }
    }

    // Someone already on the flight under their full Navan name goes back to their profile name
    const renamed: string[] = []
    let onIt = match.travelers || []
    for (const traveler of flight.travelers) {
      const used = names.get(traveler.name) || traveler.name
      if (clean(used) === clean(traveler.name) || !onIt.some(name => clean(name) === clean(traveler.name))) continue
      onIt = onIt
        .map(name => (clean(name) === clean(traveler.name) ? used : name))
        .filter((name, i, all) => all.findIndex(other => clean(other) === clean(name)) === i)
      match.travelers = onIt
      if (match.confirmation) match.confirmation = match.confirmation.split(`${traveler.name} `).join(`${used} `)
      renamed.push(`${traveler.name} to ${used}`)
    }
    const joining = tickets.filter(t => !onIt.some(name => clean(name) === clean(t.name)))
    if (joining.length > 0) match.travelers = [...onIt, ...joining.map(t => t.name)]

    // A confirmation box that already holds some of these numbers gets the rest added on
    const saved = match.confirmation || ''
    const missing = tickets.filter(t => t.confirmation && !saved.includes(t.confirmation))
    if (missing.length > 0) {
      if (!saved) {
        match.confirmation = confirmationText(tickets)
        filled.push('confirmation')
      } else if (missing.length < tickets.filter(t => t.confirmation).length) {
        match.confirmation = `${saved} · ${missing.map(t => `${t.name} ${t.confirmation}`).join(' · ')}`
        filled.push('confirmation')
      } else {
        warnings.push(`${route(flight)}: Navan's confirmation is ${confirmationText(tickets)}. The job's was kept.`)
      }
    }

    let labeled = false
    const parts = (match.confirmation || '').split(' · ')
    if (parts.length > 1) {
      const next = parts
        .map(part => {
          const ticket = tickets.find(t => t.confirmation === part.trim())
          return ticket ? `${ticket.name} ${ticket.confirmation}` : part
        })
        .join(' · ')
      if (next !== match.confirmation) {
        match.confirmation = next
        labeled = true
      }
    }

    for (const [label, mine, theirs] of [
      ['departs', match.departure_time, flight.departure_time],
      ['arrives', match.arrival_time, flight.arrival_time],
    ] as const) {
      if (mine && theirs && mine.slice(0, 16) !== theirs) {
        warnings.push(`${flight.departure_code} → ${flight.arrival_code} ${label} ${fmtDateTime(theirs)} in Navan. The job's ${fmtDateTime(mine)} was kept.`)
      }
    }

    // Only worth its own line when nothing else about the flight is changing
    if (labeled) {
      flightsChanged = true
      if (filled.length === 0 && joining.length === 0 && renamed.length === 0) {
        changes.push(`Put names beside the confirmation numbers on flight ${route(flight)}`)
      }
    }
    if (renamed.length > 0) {
      flightsChanged = true
      changes.push(`Change ${renamed.join(', ')} on flight ${route(flight)}`)
    }
    if (filled.length > 0 || joining.length > 0) {
      flightsChanged = true
      changes.push(
        joining.length > 0
          ? `Add ${joining.map(t => t.name).join(', ')} to flight ${route(flight)}`
          : `Fill in missing details on flight ${route(flight)}`
      )
    }
  }

  if (flightsChanged) {
    segments.sort((a, b) => (a.departure_time || '9999').localeCompare(b.departure_time || '9999'))
    segments.forEach((segment, index) => {
      if (added.has(segment.id)) segment.segment_type = segmentType(segments, index)
    })
    updates.flight_info = segments
  }

  // ── Hotel (a job holds one) ──
  const hotel = fldr.hotel_info
  const hotelEmpty = !(hotel?.name || hotel?.address || hotel?.confirmation)
  const isSaved = (candidate: NavanHotel) =>
    clean(hotel?.name) === clean(candidate.name) || candidate.confirmations.some(code => (hotel?.confirmation || '').includes(code))
  const pick = hotelEmpty ? trip.hotels[0] : trip.hotels.find(isSaved)

  if (pick) {
    const incoming: Partial<HotelInfo> = {
      name: pick.name,
      address: pick.address,
      confirmation: pick.confirmations.join(' · ') || null,
      check_in: pick.check_in || null,
      check_out: pick.check_out || null,
    }
    const next: HotelInfo = {
      name: null,
      address: null,
      phone: null,
      confirmation: null,
      check_in: null,
      check_out: null,
      notes: null,
      ...(hotel || {}),
    }
    let filled = false
    for (const field of Object.keys(incoming) as Array<keyof HotelInfo>) {
      if (!next[field] && incoming[field]) {
        next[field] = incoming[field] as string
        filled = true
      }
    }
    if (filled) {
      updates.hotel_info = next
      changes.push(hotelEmpty ? `Add hotel ${pick.name}` : `Fill in missing details for ${pick.name}`)
    }
    for (const [label, mine, theirs] of [
      ['check-in', hotel?.check_in, pick.check_in],
      ['check-out', hotel?.check_out, pick.check_out],
    ] as const) {
      if (mine && theirs && mine.slice(0, 16) !== theirs) {
        warnings.push(`Hotel ${label} is ${fmtDateTime(theirs)} in Navan. The job's ${fmtDateTime(mine)} was kept.`)
      }
    }
  }
  for (const other of trip.hotels) {
    if (other !== pick) {
      warnings.push(`Not added: ${other.name}. A job holds one hotel (confirmation ${other.confirmations.join(', ') || 'none'}).`)
    }
  }

  // ── Canceled in Navan but still on the job ──
  const onJob = [hotel?.confirmation, ...existing.map(segment => segment.confirmation)].filter(Boolean).join(' ')
  const stillBooked = new Set([
    ...trip.hotels.flatMap(h => h.confirmations),
    ...trip.flights.flatMap(f => f.travelers.map(t => t.confirmation)),
  ])
  for (const canceled of trip.canceled) {
    if (canceled.confirmation && !stillBooked.has(canceled.confirmation) && onJob.includes(canceled.confirmation)) {
      warnings.push(`Canceled in Navan but still on this job: ${canceled.label} (${canceled.confirmation})`)
    }
  }

  for (const item of trip.other) warnings.push(`Booked in Navan, add by hand: ${item}`)

  return { updates, changes, warnings }
}
