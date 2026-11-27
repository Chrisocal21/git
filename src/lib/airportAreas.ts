// Airports that serve the same area. Landing at one and leaving from another is a normal
// trip by ground (in to SJC, home from OAK), and coming home through any airport in the
// area you left from counts as getting home. A new area or airport goes in this list.

const AREAS: Array<{ name: string; codes: string[] }> = [
  { name: 'San Diego area', codes: ['SAN', 'CLD'] },
  { name: 'Bay Area', codes: ['SFO', 'OAK', 'SJC'] },
  { name: 'Los Angeles area', codes: ['LAX', 'BUR', 'LGB', 'SNA', 'ONT'] },
  { name: 'Seattle area', codes: ['SEA', 'PAE', 'BFI'] },
  { name: 'Phoenix area', codes: ['PHX', 'AZA'] },
  { name: 'Dallas area', codes: ['DFW', 'DAL'] },
  { name: 'Houston area', codes: ['IAH', 'HOU'] },
  { name: 'Chicago area', codes: ['ORD', 'MDW'] },
  { name: 'New York area', codes: ['JFK', 'LGA', 'EWR', 'HPN', 'ISP'] },
  { name: 'Washington DC area', codes: ['DCA', 'IAD', 'BWI'] },
  { name: 'Boston area', codes: ['BOS', 'PVD', 'MHT'] },
  { name: 'South Florida', codes: ['MIA', 'FLL', 'PBI'] },
  { name: 'Orlando area', codes: ['MCO', 'SFB'] },
  { name: 'Tampa Bay area', codes: ['TPA', 'PIE'] },
]

const areaOf = (code: string) => AREAS.find(area => area.codes.includes(code.trim().toUpperCase())) || null

/** The area two different airports share, or null when they aren't near each other */
export function sharedArea(a: string, b: string): string | null {
  const area = areaOf(a)
  return area && areaOf(b) === area ? area.name : null
}

/** The same airport, or another one serving the same area */
export function sameAreaAirport(a: string, b: string): boolean {
  return a === b || sharedArea(a, b) !== null
}
