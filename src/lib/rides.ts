import type { RideBooking } from '@/types/fldr'

export function rideName(ride: RideBooking): string {
  return ride.service === 'uber' ? 'Uber' : ride.service === 'lyft' ? 'Lyft' : 'Ride'
}

/** Earliest pickup first; rides without a time go last */
export function ridesInOrder(rides: RideBooking[]): RideBooking[] {
  return [...rides].sort((a, b) => (a.pickup_time || '9999').localeCompare(b.pickup_time || '9999'))
}
