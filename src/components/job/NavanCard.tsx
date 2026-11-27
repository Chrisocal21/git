'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { NavanTrip } from '@/lib/navanTypes'
import type { NavanPlan } from '@/lib/navanImport'
import { TextAction } from './parts'

interface NavanCardProps {
  name: string
  start: string
  end: string | null
  /** Whether the Travel tab is on screen: Navan is only asked once someone is looking */
  visible: boolean
  plan: (trip: NavanTrip) => NavanPlan
  onAdd: (trip: NavanTrip) => void
}

type Result = { query: string; trip: NavanTrip } | { query: string; error: string }

/** What Navan has for this job, found by its trip name. Nothing is saved until Add to Job. */
export default function NavanCard({ name, start, end, visible, plan, onAdd }: NavanCardProps) {
  const query = new URLSearchParams({ name: name.trim(), start: start.slice(0, 10), end: (end || start).slice(0, 10) }).toString()
  const [result, setResult] = useState<Result | null>(null)
  const [searching, setSearching] = useState(false)
  // Only the latest search gets to answer
  const latest = useRef(0)

  const search = useCallback(async () => {
    const ticket = ++latest.current
    setSearching(true)
    let next: Result
    try {
      const response = await fetch(`/api/navan?${query}`, { cache: 'no-store' })
      const body = await response.json()
      next =
        response.ok && Array.isArray(body?.flights)
          ? { query, trip: body as NavanTrip }
          : { query, error: body?.error || "Couldn't get bookings from Navan." }
    } catch {
      next = { query, error: "Couldn't reach Navan. Check your connection and try again." }
    }
    if (ticket !== latest.current) return
    setResult(next)
    setSearching(false)
  }, [query])

  const answered = result?.query === query
  useEffect(() => {
    if (!visible || answered) return
    // A moment's pause, so a name that's still being typed isn't searched letter by letter
    const timer = setTimeout(search, 1200)
    return () => clearTimeout(timer)
  }, [visible, answered, search])

  const trip = answered && result && 'trip' in result ? result.trip : null
  const found = trip ? plan(trip) : null
  const nothing = trip && trip.flights.length === 0 && trip.hotels.length === 0 && trip.canceled.length === 0 && trip.other.length === 0

  return (
    <div className="card shadow-card px-4 py-3" aria-live="polite">
      <div className="flex items-center justify-between gap-3">
        <span className="font-display text-lg font-semibold">From Navan</span>
        <TextAction onClick={search} disabled={searching}>
          {searching ? 'Checking...' : 'Check Again'}
        </TextAction>
      </div>

      {!answered && <p className="text-[15px] text-white/55">Looking for bookings under this trip name...</p>}
      {answered && result && 'error' in result && <p className="text-[15px] leading-relaxed text-amber-200/80">{result.error}</p>}

      {trip && nothing && (
        <div className="space-y-1.5 text-[15px] leading-relaxed text-white/55">
          <p>No bookings under &ldquo;{name.trim()}&rdquo; around this job&apos;s dates yet.</p>
          {trip.otherDates > 0 && (
            <p>
              Navan has {trip.otherDates} under this name on other dates. Check the job&apos;s dates.
            </p>
          )}
          {trip.nearbyNames.length > 0 && <p>Trip names in Navan around these dates: {trip.nearbyNames.join(', ')}</p>}
        </div>
      )}

      {found && !nothing && (
        <div className="space-y-3">
          {found.changes.length > 0 ? (
            <>
              <ul className="divide-y divide-line">
                {found.changes.map(change => (
                  <li key={change} className="py-2 text-[15px] leading-snug text-white/90">
                    {change}
                  </li>
                ))}
              </ul>
              <button type="button" onClick={() => trip && onAdd(trip)} className="btn-brand min-h-[2.75rem] w-full">
                Add to Job
              </button>
            </>
          ) : (
            <p className="text-[15px] text-white/55">Nothing new to add from Navan.</p>
          )}
          {found.warnings.length > 0 && (
            <ul className="space-y-1.5 border-t border-line pt-2.5">
              {found.warnings.map(warning => (
                <li key={warning} className="text-sm leading-relaxed text-amber-200/80">
                  {warning}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
