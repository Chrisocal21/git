'use client'

import { useMemo, useState } from 'react'
import { FlightSegment } from '@/types/fldr'
import { sameAreaAirport, sharedArea } from '@/lib/airportAreas'

// Per-traveler connection graph: orders segments by departure time and checks
// that each flight starts where the previous one landed, or at another airport in that area.

const UNASSIGNED = 'Unassigned'

type Issue = 'gap' | 'tight' | 'long' | 'overlap' | 'missing'

interface Link {
  from: FlightSegment
  to: FlightSegment
  issue: Issue | null
  layoverMin: number | null
  note: string | null
  /** Leaves from a different airport in the same area, so there's a leg by ground */
  byGround: boolean
}

/** Less than this between landing and leaving from the airport across town is cutting it close */
const GROUND_TIGHT_MIN = 3 * 60

const code = (c: string | null | undefined) => (c || '').trim().toUpperCase()
const ms = (t: string | null | undefined) => {
  if (!t) return null
  const v = new Date(t).getTime()
  return Number.isNaN(v) ? null : v
}

function fmtDur(min: number) {
  const h = Math.floor(Math.abs(min) / 60)
  const m = Math.abs(min) % 60
  return h ? `${h}h${m ? ` ${m}m` : ''}` : `${m}m`
}

function fmtTime(t: string | null) {
  if (!t) return ''
  const d = new Date(t)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true })
}

// Order segments by following the route (each flight departs where the last one
// landed), using time only as a tiebreaker. Sorting by time alone breaks when a
// date is wrong (e.g. a return in January stamped with the current year).
function orderSegments(segments: FlightSegment[]): FlightSegment[] {
  const byTime = segments
    .map((s, i) => ({ s, i }))
    .sort((a, b) => {
      const ta = ms(a.s.departure_time)
      const tb = ms(b.s.departure_time)
      if (ta === null && tb === null) return a.i - b.i
      if (ta === null) return 1
      if (tb === null) return -1
      return ta - tb
    })
    .map(x => x.s)

  const remaining = [...byTime]
  const result: FlightSegment[] = []

  while (remaining.length > 0) {
    // Start of a chain: prefer a segment whose origin nothing else lands at.
    // In a closed round trip every origin is also a destination, so fall back
    // to an "outbound" segment, then the earliest one.
    const landsAt = (c: string) => remaining.some(r => !!code(r.arrival_code) && sameAreaAirport(code(r.arrival_code), c))
    const starts = remaining.filter(s => !code(s.departure_code) || !landsAt(code(s.departure_code)))
    const start =
      starts[0] ||
      remaining.find(s => s.segment_type === 'outbound') ||
      remaining[0]

    let cur: FlightSegment | undefined = start
    while (cur) {
      remaining.splice(remaining.indexOf(cur), 1)
      result.push(cur)
      const at = code(cur.arrival_code)
      // The same airport first; failing that, another one in the area
      cur = at
        ? remaining.find(s => code(s.departure_code) === at) || remaining.find(s => !!sharedArea(at, code(s.departure_code)))
        : undefined
    }
  }
  return result
}

function analyze(segments: FlightSegment[]) {
  const sorted = orderSegments(segments)

  const links: Link[] = []
  for (let i = 0; i < sorted.length - 1; i++) {
    const from = sorted[i]
    const to = sorted[i + 1]
    const arr = code(from.arrival_code)
    const dep = code(to.departure_code)
    const arrT = ms(from.arrival_time)
    const depT = ms(to.departure_time)
    const layoverMin = arrT !== null && depT !== null ? Math.round((depT - arrT) / 60000) : null

    let issue: Issue | null = null
    let note: string | null = null
    const area = arr && dep && arr !== dep ? sharedArea(arr, dep) : null
    if (!arr || !dep) {
      issue = 'missing'
      note = 'Missing airport code'
    } else if (area && layoverMin !== null && layoverMin < 0) {
      issue = 'overlap'
      note = 'Next flight departs before this one lands'
    } else if (area && layoverMin !== null && layoverMin < GROUND_TIGHT_MIN) {
      issue = 'tight'
      note = `Not much time to get from ${arr} to ${dep}`
    } else if (area) {
      note = `Different airport, same ${area.endsWith('area') ? 'area' : 'region'}`
    } else if (arr !== dep) {
      issue = 'gap'
      note = `Lands ${arr}, next flight leaves ${dep}`
    } else if (layoverMin !== null && layoverMin < 0) {
      issue = 'overlap'
      note = 'Next flight departs before this one lands'
    } else if (layoverMin !== null && layoverMin < 45) {
      issue = 'tight'
      note = 'Tight connection'
    } else if (layoverMin !== null && layoverMin > 24 * 60) {
      note = 'Overnight or longer stay' // a stay between trips, not a problem
    } else if (layoverMin !== null && layoverMin > 8 * 60) {
      issue = 'long'
      note = 'Long layover'
    }
    links.push({ from, to, issue, layoverMin, note, byGround: !!area })
  }
  return { sorted, links }
}

const issueStyle: Record<Issue, string> = {
  gap: 'text-red-400 border-red-500/40 bg-red-500/10',
  overlap: 'text-red-400 border-red-500/40 bg-red-500/10',
  missing: 'text-yellow-400 border-yellow-500/40 bg-yellow-500/10',
  tight: 'text-yellow-400 border-yellow-500/40 bg-yellow-500/10',
  long: 'text-yellow-400 border-yellow-500/40 bg-yellow-500/10',
}

export default function FlightConnections({ segments }: { segments: FlightSegment[] }) {
  // Group segments by traveler (a segment with several travelers appears in each group)
  const groups = useMemo(() => {
    const map = new Map<string, FlightSegment[]>()
    for (const seg of segments) {
      const names = seg.travelers && seg.travelers.length > 0 ? seg.travelers : [UNASSIGNED]
      for (const n of names) {
        if (!map.has(n)) map.set(n, [])
        map.get(n)!.push(seg)
      }
    }
    return Array.from(map.entries())
  }, [segments])

  const [selected, setSelected] = useState<string | null>(null)
  // The route drawing is folded away until it's asked for; anything wrong is always listed
  const [showRoute, setShowRoute] = useState(false)

  if (segments.length === 0) return null

  const active = groups.find(([n]) => n === selected) ? selected! : groups[0][0]
  const activeSegs = groups.find(([n]) => n === active)![1]
  const { sorted, links } = analyze(activeSegs)

  // Trip-level checks: does the itinerary end where it started?
  const first = code(sorted[0]?.departure_code)
  const last = code(sorted[sorted.length - 1]?.arrival_code)
  // Home through another airport in the area counts as home
  const openEnded = sorted.length > 0 && first && last && !sameAreaAirport(first, last)
  // Legs that are fine but worth knowing about: someone needs a ride, or the car is at the other airport
  const homeElsewhere = sorted.length > 1 && first && last && first !== last && !openEnded
  const groundNotes = [
    ...links
      .filter(l => l.byGround && !l.issue)
      .map(l => `Land at ${code(l.from.arrival_code)}, fly out of ${code(l.to.departure_code)}. Plan the ride between them.`),
    ...(homeElsewhere ? [`Leave from ${first}, come home to ${last}.`] : []),
  ]
  const issues = links.filter(l => l.issue && l.issue !== 'long').length + (openEnded ? 1 : 0)
  const missingTimes = sorted.some(s => !ms(s.departure_time) || !ms(s.arrival_time))

  return (
    <div className="rounded-xl border border-line bg-canvas/50">
      <button
        type="button"
        onClick={() => setShowRoute(!showRoute)}
        aria-expanded={showRoute}
        className="flex min-h-[2.75rem] w-full items-center justify-between gap-2 px-3 text-left"
      >
        <span className="text-[15px] font-semibold text-brand-light">Connection Check</span>
        <span className="flex items-center gap-2">
          <span className={`rounded-full border px-2.5 py-1 text-[13px] ${issues === 0 ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300' : 'border-red-500/30 bg-red-500/10 text-red-300'}`}>
            {issues === 0 ? 'All connected' : `${issues} to check`}
          </span>
          <svg className={`h-4 w-4 text-white/35 transition-transform ${showRoute ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </span>
      </button>

      {showRoute && (
        <div className="space-y-3 px-3 pb-3">
          {groups.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {groups.map(([name, segs]) => {
                const a = analyze(segs)
                const bad = a.links.some(l => l.issue && l.issue !== 'long')
                return (
                  <button
                    key={name}
                    type="button"
                    onClick={() => setSelected(name)}
                    aria-pressed={name === active}
                    className={`inline-flex min-h-[2.5rem] items-center gap-1.5 rounded-full border px-3.5 text-[15px] transition-colors ${
                      name === active
                        ? 'border-brand bg-brand/25 text-white'
                        : 'border-line text-white/55 hover:text-white'
                    }`}
                  >
                    {name}
                    {bad && <span className="h-1.5 w-1.5 rounded-full bg-red-400" aria-label="has something to check" />}
                  </button>
                )
              })}
            </div>
          )}

          {/* Graph: airports as nodes, flights as edges, layovers between flights */}
          <div className="overflow-x-auto pb-1">
            <div className="flex min-w-max items-start gap-0">
              {sorted.map((seg, i) => {
                const link = links[i] // link from this segment to the next
                const prevLink = links[i - 1]
                const dep = code(seg.departure_code) || '???'
                const arr = code(seg.arrival_code) || '???'
                // The departure node is only drawn for the first segment; later ones
                // reuse the arrival node of the previous flight unless there's a gap.
                const showDepNode = i === 0 || (prevLink && (prevLink.issue === 'gap' || prevLink.byGround))
                return (
                  <div key={seg.id} className="flex items-start">
                    {showDepNode && (
                      <>
                        {i > 0 && prevLink?.issue === 'gap' && (
                          <div className="flex flex-col items-center px-1 pt-5">
                            <svg className="h-3.5 w-3.5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-label="not connected">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </div>
                        )}
                        <Node label={dep} bad={prevLink?.issue === 'gap'} />
                      </>
                    )}
                    <Edge seg={seg} />
                    <Node label={arr} bad={link?.issue === 'gap' || link?.issue === 'missing'} />
                    {link && (
                      <LayoverBadge link={link} />
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* Anything to check is listed whether or not the route is showing */}
      {(links.some(l => l.issue) || openEnded || missingTimes || groundNotes.length > 0 || (showRoute && active === UNASSIGNED)) && (
        <ul className="space-y-1.5 px-3 pb-3">
          {links.filter(l => l.issue).map((l, i) => (
            <li key={i} className={`rounded-lg border px-3 py-2 text-sm ${issueStyle[l.issue!]}`}>
              {code(l.from.arrival_code) || '???'} → {code(l.to.departure_code) || '???'}: {l.note}
              {l.layoverMin !== null && l.layoverMin >= 0 && l.issue !== 'gap' ? ` (${fmtDur(l.layoverMin)})` : ''}
            </li>
          ))}
          {openEnded && (
            <li className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
              The trip starts at {first} and ends at {last}. There&apos;s no flight back to {first} yet.
            </li>
          )}
          {groundNotes.map(note => (
            <li key={note} className="rounded-lg border border-line px-3 py-2 text-sm text-white/60">
              {note}
            </li>
          ))}
          {missingTimes && (
            <li className="rounded-lg border border-yellow-500/30 bg-yellow-500/10 px-3 py-2 text-sm text-yellow-300">
              Some flights are missing times, so the order and layovers are a best guess.
            </li>
          )}
          {showRoute && active === UNASSIGNED && (
            <li className="text-sm text-white/45">Add who&apos;s on each flight to see each person&apos;s trip.</li>
          )}
        </ul>
      )}
    </div>
  )
}

function Node({ label, bad }: { label: string; bad?: boolean }) {
  return (
    <div className="flex flex-col items-center">
      <div
        className={`flex h-14 w-14 items-center justify-center rounded-full border-2 font-mono text-[15px] font-bold ${
          bad ? 'border-red-500/60 bg-red-500/10 text-red-300' : 'border-brand bg-brand/15 text-white'
        }`}
      >
        {label}
      </div>
    </div>
  )
}

function Edge({ seg }: { seg: FlightSegment }) {
  return (
    <div className="flex w-28 flex-col items-center pt-1">
      <div className="text-center text-xs leading-tight text-white/55">
        {[seg.airline, seg.flight_number].filter(Boolean).join(' ') || 'Flight'}
      </div>
      <div className="my-1 flex w-full items-center">
        <div className="h-px flex-1 bg-brand" />
        <svg className="h-2.5 w-2.5 text-brand-light" viewBox="0 0 10 10" fill="currentColor" aria-hidden="true">
          <path d="M1 0l8 5-8 5z" />
        </svg>
      </div>
      <div className="text-center text-xs leading-tight text-white/45">{fmtTime(seg.departure_time)}</div>
    </div>
  )
}

function LayoverBadge({ link }: { link: Link }) {
  const color = link.issue === 'gap' || link.issue === 'overlap'
    ? 'text-red-400'
    : link.issue
    ? 'text-yellow-400'
    : 'text-white/45'
  return (
    <div className="flex w-20 flex-col items-center pt-3">
      <div className={`h-px w-full border-t border-dashed ${link.issue === 'gap' ? 'border-red-500/60' : 'border-line-strong'}`} />
      <div className={`mt-1 text-center text-xs leading-tight ${color}`}>
        {link.issue === 'gap'
          ? 'not connected'
          : link.byGround
          ? 'by ground'
          : link.layoverMin !== null && link.layoverMin >= 0
          ? fmtDur(link.layoverMin)
          : '—'}
      </div>
    </div>
  )
}
