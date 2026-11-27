'use client'

import { useState } from 'react'
import type { RideBooking } from '@/types/fldr'
import AddressAutocomplete from '@/components/AddressAutocomplete'
import {
  CopyAction,
  DateTimeField,
  DirectionsLinks,
  EditButton,
  Field,
  RemoveButton,
  SectionCard,
  TextAction,
  useEditMode,
} from './parts'
import { dayKey, fmtDateTime } from '@/lib/jobFormat'
import { rideName, ridesInOrder } from '@/lib/rides'

/** A place already on the job (the hotel, the venue, an airport), one tap to use as either end of a ride */
export interface RidePlace {
  label: string
  address: string
}

interface RidesCardProps {
  rides: RideBooking[]
  /** Who's on the job, offered as riders */
  staffNames: string[]
  places: RidePlace[]
  /** The day a new ride's date picker starts on */
  defaultDay: string | null
  open: boolean
  onToggle: () => void
  onPatch: (id: string, patch: Partial<RideBooking>) => void
  onAddRide: () => void
  onRemoveRide: (id: string) => void
  onDone: () => void
}

const SERVICES: Array<{ value: 'uber' | 'lyft'; label: string }> = [
  { value: 'uber', label: 'Uber' },
  { value: 'lyft', label: 'Lyft' },
]

function rideHasData(ride: RideBooking): boolean {
  return !!(ride.service || ride.pickup_time || ride.pickup_location || ride.dropoff_location || ride.riders?.length || ride.notes)
}

function ridesCopyText(rides: RideBooking[]): string {
  return rides
    .filter(rideHasData)
    .map(ride =>
      [
        rideName(ride),
        ride.pickup_time ? fmtDateTime(ride.pickup_time) : '',
        ride.pickup_location ? `Pickup: ${ride.pickup_location}` : '',
        ride.dropoff_location ? `Dropoff: ${ride.dropoff_location}` : '',
        ride.riders?.length ? `Riders: ${ride.riders.join(', ')}` : '',
        ride.notes ? `Notes: ${ride.notes}` : '',
      ]
        .filter(Boolean)
        .join('\n')
    )
    .join('\n\n---\n\n')
}

function ridesSummary(rides: RideBooking[]): string {
  const filled = ridesInOrder(rides.filter(rideHasData))
  if (filled.length === 0) return 'No rides yet'
  const next = filled[0]
  return [`${filled.length} ${filled.length === 1 ? 'ride' : 'rides'}`, next.pickup_time ? fmtDateTime(next.pickup_time) : '']
    .filter(Boolean)
    .join(' · ')
}

/** A pickup or dropoff box, with the job's own places offered while it's empty */
function PlaceField({
  label,
  value,
  places,
  onChange,
}: {
  label: string
  value: string | null
  places: RidePlace[]
  onChange: (value: string | null) => void
}) {
  return (
    <div className="min-w-0">
      <Field label={label}>
        <AddressAutocomplete value={value || ''} onChange={next => onChange(next || null)} className="input" placeholder="Start typing the address" />
      </Field>
      {!value && places.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label={`${label}: places on this job`}>
          {places.map(place => (
            <button
              key={place.label}
              type="button"
              onClick={() => onChange(place.address)}
              className="inline-flex min-h-[2.5rem] items-center rounded-full border border-dashed border-line-strong px-3.5 text-[15px] font-medium text-white/60 transition-colors hover:border-brand/60 hover:text-white"
            >
              + {place.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function RideForm({
  ride,
  number,
  staffNames,
  places,
  defaultDay,
  onPatch,
  onRemove,
}: {
  ride: RideBooking
  number: number
  staffNames: string[]
  places: RidePlace[]
  defaultDay: string | null
  onPatch: (patch: Partial<RideBooking>) => void
  onRemove: () => void
}) {
  const [draft, setDraft] = useState('')
  const riders = ride.riders || []
  const riding = new Set(riders.map(name => name.trim().toLowerCase()))
  const notRiding = staffNames.filter(name => !riding.has(name.toLowerCase()))

  const addRider = (name: string) => {
    const trimmed = name.trim()
    if (!trimmed || riding.has(trimmed.toLowerCase())) return
    onPatch({ riders: [...riders, trimmed] })
  }

  const commitDraft = () => {
    if (!draft.trim()) return
    addRider(draft)
    setDraft('')
  }

  return (
    <div className="space-y-3 rounded-xl border border-line bg-white/5 p-3.5">
      <div className="flex items-center justify-between gap-2">
        <span className="section-title">Ride {number}</span>
        <TextAction onClick={onRemove} tone="danger">
          Remove
        </TextAction>
      </div>

      <div role="group" aria-label={`Ride ${number} service`} className="flex gap-2">
        {SERVICES.map(option => {
          const picked = ride.service === option.value
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onPatch({ service: picked ? null : option.value })}
              aria-pressed={picked}
              className={`inline-flex min-h-[2.75rem] flex-1 items-center justify-center rounded-xl border px-4 text-[15px] font-semibold transition-colors ${
                picked ? 'border-brand bg-brand text-white' : 'border-line-strong text-white/70 hover:border-white/30 hover:text-white'
              }`}
            >
              {option.label}
            </button>
          )
        })}
      </div>

      <DateTimeField label="Pickup Time" value={ride.pickup_time} defaultDay={defaultDay} onChange={value => onPatch({ pickup_time: value })} />
      <PlaceField label="Pickup From" value={ride.pickup_location} places={places} onChange={value => onPatch({ pickup_location: value })} />
      <PlaceField label="Going To" value={ride.dropoff_location} places={places} onChange={value => onPatch({ dropoff_location: value })} />

      <div>
        <label className="label">Who&apos;s riding</label>
        <div className="flex flex-wrap items-center gap-2">
          {riders.map(rider => (
            <span key={rider} className="inline-flex min-h-[2.5rem] items-center rounded-full border border-brand/30 bg-brand/15 pl-3.5 pr-0.5 text-[15px] text-brand-light">
              {rider}
              <RemoveButton
                label={`Remove ${rider}`}
                onClick={() => {
                  const left = riders.filter(name => name !== rider)
                  onPatch({ riders: left.length > 0 ? left : null })
                }}
              />
            </span>
          ))}
          {notRiding.map(name => (
            <button
              key={name}
              type="button"
              onClick={() => addRider(name)}
              className="inline-flex min-h-[2.5rem] items-center rounded-full border border-dashed border-line-strong px-3.5 text-[15px] font-medium text-white/60 transition-colors hover:border-brand/60 hover:text-white"
            >
              + {name}
            </button>
          ))}
        </div>
        <input
          type="text"
          value={draft}
          onChange={e => setDraft(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter' || e.key === ',') {
              e.preventDefault()
              commitDraft()
            }
          }}
          onBlur={commitDraft}
          aria-label={`Add someone else to ride ${number}`}
          placeholder={staffNames.length > 0 ? 'Someone else? Type a name' : 'Type a name'}
          className="input mt-2"
        />
      </div>

      <Field label="Ride Notes">
        <textarea
          value={ride.notes || ''}
          onChange={e => onPatch({ notes: e.target.value || null })}
          className="input resize-none"
          rows={2}
          placeholder="e.g. Scheduled in the app, XL for the cases"
        />
      </Field>
    </div>
  )
}

/** One saved ride, as read: when, from where, to where, and a way to see the route */
function RideSummary({ ride }: { ride: RideBooking }) {
  return (
    <div className="rounded-xl border border-line bg-canvas/40 p-3.5">
      <div className="flex items-center justify-between gap-3">
        <span className="section-title">{rideName(ride)}</span>
        {ride.riders && ride.riders.length > 0 && <span className="min-w-0 truncate text-sm text-brand-light">{ride.riders.join(', ')}</span>}
      </div>
      <div className="mt-1.5 text-lg font-semibold tabular text-white">
        {ride.pickup_time ? fmtDateTime(ride.pickup_time) : <span className="text-[15px] font-normal text-white/35">No pickup time yet</span>}
      </div>
      {[
        { label: 'Pickup From', address: ride.pickup_location },
        { label: 'Going To', address: ride.dropoff_location },
      ].map(
        end =>
          end.address && (
            <div key={end.label} className="mt-1.5 flex items-center gap-2">
              <div className="min-w-0 flex-1">
                <div className="text-[13px] text-white/45">{end.label}</div>
                <div className="break-words text-base leading-snug text-white/90">{end.address}</div>
              </div>
              <div className="-mr-2.5 flex flex-shrink-0">
                <CopyAction text={end.address} label="Copy address" />
              </div>
            </div>
          )
      )}
      {ride.dropoff_location && <DirectionsLinks to={ride.dropoff_location} from={[{ label: 'From pickup', address: ride.pickup_location }]} />}
      {ride.notes && <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-white/50">{ride.notes}</p>}
    </div>
  )
}

export default function RidesCard({
  rides,
  staffNames,
  places,
  defaultDay,
  open,
  onToggle,
  onPatch,
  onAddRide,
  onRemoveRide,
  onDone,
}: RidesCardProps) {
  const hasData = rides.some(rideHasData)
  const { editing, toggle, startEditing } = useEditMode(hasData, open, onDone)

  return (
    <SectionCard
      id="rides"
      title="Uber / Lyft"
      open={open}
      onToggle={onToggle}
      summary={ridesSummary(rides)}
      actions={
        <>
          {!editing && hasData && <CopyAction text={ridesCopyText(ridesInOrder(rides))} label="Copy all rides" />}
          <EditButton editing={editing} onClick={toggle} />
        </>
      }
    >
      <div className="space-y-4">
        {/* Typed order while filling in, so a ride doesn't jump as its time changes; pickup order when reading */}
        {editing
          ? rides.map((ride, index) => (
              <RideForm
                key={ride.id}
                ride={ride}
                number={index + 1}
                staffNames={staffNames}
                places={places}
                // Rides tend to be booked in order, so the one before is the best guess at the day
                defaultDay={dayKey(rides[index - 1]?.pickup_time) || defaultDay}
                onPatch={patch => onPatch(ride.id, patch)}
                onRemove={() => onRemoveRide(ride.id)}
              />
            ))
          : ridesInOrder(rides.filter(rideHasData)).map(ride => <RideSummary key={ride.id} ride={ride} />)}
        <TextAction
          onClick={() => {
            onAddRide()
            startEditing()
          }}
        >
          + Add Ride
        </TextAction>
      </div>
    </SectionCard>
  )
}
