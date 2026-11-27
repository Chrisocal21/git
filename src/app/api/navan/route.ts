import { NextRequest, NextResponse } from 'next/server'
import { fetchBookings, matchTrip, navanConfigured } from '@/lib/navan'

// Behind the team PIN like every /api route (see src/middleware.ts)
export const dynamic = 'force-dynamic'

const DAY = /^\d{4}-\d{2}-\d{2}$/

/** The Navan bookings that go with a job: ?name=<trip name>&start=YYYY-MM-DD&end=YYYY-MM-DD */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams
  const name = params.get('name')?.trim() || ''
  const start = params.get('start') || ''
  const end = params.get('end') || start
  if (!name || !DAY.test(start) || !DAY.test(end)) {
    return NextResponse.json({ error: 'A trip name and the job dates are needed.' }, { status: 400 })
  }
  if (!navanConfigured()) {
    return NextResponse.json({ error: "Navan isn't connected on this site yet." }, { status: 503 })
  }

  try {
    const trip = matchTrip(await fetchBookings(), name, start, end)
    return NextResponse.json(trip, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    // The message only: a raw booking must never end up in the logs
    console.error('[Navan]', error instanceof Error ? error.message : 'request failed')
    return NextResponse.json({ error: "Couldn't get bookings from Navan. Try again in a moment." }, { status: 502 })
  }
}
