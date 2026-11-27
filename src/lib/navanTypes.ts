// The trip details Burrow takes from Navan. This is the whole list: the server builds
// these field by field, so nothing else about a booking ever reaches the app.

export interface NavanFlight {
  key: string
  departure_code: string
  departure_city: string
  departure_address: string | null
  departure_time: string // local wall clock, "2026-12-02T09:28"
  arrival_code: string
  arrival_city: string
  arrival_address: string | null
  arrival_time: string
  airline: string
  flight_number: string
  /** One per ticket: each traveler has their own confirmation */
  travelers: Array<{ name: string; confirmation: string }>
}

export interface NavanHotel {
  key: string
  name: string
  address: string | null
  check_in: string
  check_out: string
  confirmations: string[]
  travelers: string[]
}

export interface NavanCanceled {
  label: string
  confirmation: string
}

export interface NavanTrip {
  flights: NavanFlight[]
  hotels: NavanHotel[]
  canceled: NavanCanceled[]
  /** Booked, but a kind Burrow can't add yet (a rental car, a train) */
  other: string[]
  /** Bookings with this name that fall well outside the job's dates */
  otherDates: number
  /** Trip names Navan has around the job's dates, to spot a spelling that doesn't match */
  nearbyNames: string[]
}
