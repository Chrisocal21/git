// Server only. Reads bookings from Navan (the key can only read) and turns the ones that
// belong to a job into plain trip details. Raw bookings carry passport and payment
// information, so they're never logged or passed on: only the fields named here are.

import type { NavanTrip, NavanFlight, NavanHotel } from '@/lib/navanTypes'

const TOKEN_URL = 'https://app.navan.com/ta-auth/oauth/token'
const BOOKINGS_URL = 'https://api.navan.com/v1/bookings'
const PAGE_SIZE = 50
const MAX_PAGES = 40
/** How far either side of the job's dates a booking can start and still be this trip */
const DAYS_AROUND = 14

/* eslint-disable @typescript-eslint/no-explicit-any */
type Booking = Record<string, any>

export function navanConfigured(): boolean {
  return !!(process.env.NAVAN_CLIENT_ID && process.env.NAVAN_CLIENT_SECRET)
}

async function getToken(): Promise<string> {
  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: process.env.NAVAN_CLIENT_ID as string,
      client_secret: process.env.NAVAN_CLIENT_SECRET as string,
    }),
    cache: 'no-store',
  })
  const body = await response.json().catch(() => null)
  if (!response.ok || !body?.access_token) throw new Error(`Navan sign-in failed (${response.status})`)
  return body.access_token
}

/** Every booking made in the past year */
export async function fetchBookings(now: number = Date.now()): Promise<Booking[]> {
  const token = await getToken()
  // Navan takes these as seconds
  const to = Math.floor(now / 1000)
  const from = to - 365 * 86400
  const all: Booking[] = []
  for (let page = 0; page < MAX_PAGES; page++) {
    const response = await fetch(`${BOOKINGS_URL}?page=${page}&size=${PAGE_SIZE}&createdFrom=${from}&createdTo=${to}`, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      cache: 'no-store',
    })
    if (!response.ok) throw new Error(`Navan bookings failed (${response.status})`)
    const body = await response.json()
    const data: Booking[] = Array.isArray(body?.data) ? body.data : []
    all.push(...data)
    if (data.length === 0 || page + 1 >= (body?.page?.totalPages ?? 1)) return all
  }
  throw new Error('Navan has more bookings than Burrow reads at once')
}

const text = (value: unknown): string => (typeof value === 'string' ? value.trim() : '')

/** Capitals and stray spaces don't make a different name */
const nameKey = (value: unknown): string => text(value).toLowerCase().replace(/\s+/g, ' ')

function tripNames(booking: Booking): string[] {
  const field = (booking.customFields || []).find((f: Booking) => f?.label === 'Trip Name')?.value
  return [text(booking.tripName), text(field)].filter(Boolean)
}

const isCanceled = (booking: Booking): boolean => /CANCEL|VOID|REJECT|DECLIN|FAIL/i.test(text(booking.bookingStatus))

const travelerNames = (booking: Booking): string[] =>
  (booking.passengers || []).map((p: Booking) => text(p?.person?.name)).filter(Boolean)

/** "2026-12-02T09:28:00" as the app stores times, with no timezone */
const wallClock = (value: unknown): string => text(value).slice(0, 16)

function shiftDay(day: string, by: number): string {
  const date = new Date(`${day}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + by)
  return date.toISOString().slice(0, 10)
}

function address(place: Booking | undefined, withStreetOnly = false): string | null {
  const street = text(place?.address)
  if (withStreetOnly && !street) return null
  const stateZip = [text(place?.state), text(place?.postalCode)].filter(Boolean).join(' ')
  return [street, text(place?.city), stateZip].filter(Boolean).join(', ') || null
}

function flightsFrom(bookings: Booking[]): NavanFlight[] {
  const flights = new Map<string, NavanFlight>()
  for (const booking of bookings) {
    for (const segment of booking.segments || []) {
      const departure = segment.departure || {}
      const arrival = segment.arrival || {}
      const departure_time = wallClock(segment.startLocalDateTime)
      const flight_number = [text(segment.providerCode), text(segment.flightNumber)].filter(Boolean).join(' ')
      // Everyone on the same plane is one flight
      const key = [flight_number, departure_time, departure.airportCode, arrival.airportCode].join('|')
      let flight = flights.get(key)
      if (!flight) {
        flight = {
          key,
          departure_code: text(departure.airportCode),
          departure_city: text(departure.city),
          departure_address: address(departure, true),
          departure_time,
          arrival_code: text(arrival.airportCode),
          arrival_city: text(arrival.city),
          arrival_address: address(arrival, true),
          arrival_time: wallClock(segment.endLocalDateTime),
          airline: text(segment.providerName) || text(booking.vendor),
          flight_number,
          travelers: [],
        }
        flights.set(key, flight)
      }
      for (const name of travelerNames(booking)) {
        if (!flight.travelers.some(t => t.name === name)) flight.travelers.push({ name, confirmation: text(booking.confirmationNumber) })
      }
    }
  }
  return Array.from(flights.values()).sort((a, b) => a.departure_time.localeCompare(b.departure_time))
}

function hotelsFrom(bookings: Booking[]): NavanHotel[] {
  const hotels = new Map<string, NavanHotel>()
  for (const booking of bookings) {
    const segment = booking.segments?.[0] || {}
    const name = text(booking.vendor) || text(segment.providerName)
    const check_in = wallClock(segment.startLocalDateTime)
    const check_out = wallClock(segment.endLocalDateTime)
    const key = [name, check_in, check_out].join('|')
    let hotel = hotels.get(key)
    if (!hotel) {
      // Navan puts the hotel's address on the "departure" end of the stay
      hotel = { key, name, address: address(segment.departure, true), check_in, check_out, confirmations: [], travelers: [] }
      hotels.set(key, hotel)
    }
    const confirmation = text(booking.confirmationNumber)
    if (confirmation && !hotel.confirmations.includes(confirmation)) hotel.confirmations.push(confirmation)
    for (const traveler of travelerNames(booking)) if (!hotel.travelers.includes(traveler)) hotel.travelers.push(traveler)
  }
  return Array.from(hotels.values()).sort((a, b) => a.check_in.localeCompare(b.check_in))
}

/**
 * The bookings for a job: those under its trip name, plus the rest of the same Navan trips
 * (a hotel booked under another name for the same travelers), all within the job's dates.
 */
export function matchTrip(bookings: Booking[], name: string, start: string, end: string): NavanTrip {
  const wanted = nameKey(name)
  const from = shiftDay(start, -DAYS_AROUND)
  const to = shiftDay(end || start, DAYS_AROUND)
  const inDates = (b: Booking) => text(b.startDate) >= from && text(b.startDate) <= to
  const named = (b: Booking) => tripNames(b).some(n => nameKey(n) === wanted)

  const nearby = bookings.filter(inDates)
  const trips = new Set<string>(nearby.filter(named).flatMap(b => b.tripUuids || []))
  const matched = nearby.filter(b => named(b) || (b.tripUuids || []).some((id: string) => trips.has(id)))
  const active = matched.filter(b => !isCanceled(b))
  const ofType = (type: string) => active.filter(b => b.bookingType === type)

  return {
    flights: flightsFrom(ofType('FLIGHT')),
    hotels: hotelsFrom(ofType('HOTEL')),
    canceled: matched
      .filter(isCanceled)
      .map(b => ({ label: text(b.tripDescription) || text(b.vendor), confirmation: text(b.confirmationNumber) })),
    other: active
      .filter(b => b.bookingType !== 'FLIGHT' && b.bookingType !== 'HOTEL')
      .map(b => text(b.tripDescription) || text(b.vendor)),
    otherDates: bookings.filter(b => !inDates(b) && named(b) && !isCanceled(b)).length,
    nearbyNames: matched.length > 0 ? [] : Array.from(new Set(nearby.filter(b => !isCanceled(b)).flatMap(tripNames))).slice(0, 12),
  }
}
