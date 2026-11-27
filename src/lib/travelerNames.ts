// Navan has people under their full legal names ("Christopher Oconnell"); the team's
// profiles go by what they're called ("Chris"). This finds the profile behind a Navan name.

/** First names and what people with them tend to go by. A new short name goes in here. */
const SHORT_NAMES: Record<string, string[]> = {
  alexander: ['alex'],
  alexandra: ['alex'],
  andrew: ['andy', 'drew'],
  anthony: ['tony'],
  benjamin: ['ben'],
  christina: ['chris', 'tina'],
  christine: ['chris'],
  christopher: ['chris'],
  daniel: ['dan', 'danny'],
  david: ['dave'],
  elizabeth: ['liz', 'beth'],
  gregory: ['greg'],
  jacqueline: ['jackie'],
  jaclyn: ['jackie'],
  james: ['jim', 'jimmy', 'jamie'],
  jeffrey: ['jeff'],
  jennifer: ['jen', 'jenny'],
  jessica: ['jess'],
  jonathan: ['jon'],
  joseph: ['joe', 'joey'],
  joshua: ['josh'],
  katherine: ['kate', 'kathy', 'katie'],
  matthew: ['matt'],
  michael: ['mike'],
  nicholas: ['nick'],
  patricia: ['pat', 'trish'],
  patrick: ['pat'],
  rebecca: ['becca', 'becky'],
  richard: ['rich', 'rick'],
  robert: ['rob', 'bob', 'bobby'],
  samantha: ['sam'],
  samuel: ['sam'],
  stephanie: ['steph'],
  steven: ['steve'],
  stephen: ['steve'],
  thomas: ['tom', 'tommy'],
  timothy: ['tim'],
  william: ['will', 'bill', 'billy'],
  zachary: ['zach', 'zack'],
}

const words = (name: string) => name.trim().toLowerCase().split(/\s+/).filter(Boolean)

/**
 * The profile or staff name for someone in Navan, or null when there isn't one clear answer.
 * `known` is every name Burrow already has for people.
 */
export function profileNameFor(navanName: string, known: string[]): string | null {
  const parts = words(navanName)
  if (parts.length === 0) return null
  const first = parts[0]
  const last = parts.length > 1 ? parts[parts.length - 1] : ''
  const short = SHORT_NAMES[first] || []

  // One entry per name, however it's capitalized
  const people = new Map<string, string>()
  for (const name of known) {
    const key = words(name).join(' ')
    if (key && !people.has(key)) people.set(key, name.trim())
  }
  const only = (matches: string[]) => (matches.length === 1 ? people.get(matches[0]) || null : null)
  const keys = Array.from(people.keys())

  // What they go by comes first, so "Chris" wins even if the full name has also been typed somewhere
  const goesBy = keys.filter(key => short.includes(key))
  if (goesBy.length > 0) return only(goesBy)
  if (people.has(first)) return people.get(first) || null

  // Profiles saved with a last name or its initial: "Chris O", "Sam Rivera"
  return only(
    keys.filter(key => {
      const [theirFirst, ...rest] = key.split(' ')
      const theirLast = (rest[rest.length - 1] || '').replace(/\.$/, '')
      if (!theirLast || !last) return false
      return (theirFirst === first || short.includes(theirFirst)) && (theirLast === last || (theirLast.length === 1 && last.startsWith(theirLast)))
    })
  )
}

/**
 * What to call each traveler on a trip. Anyone without a clear profile keeps their Navan
 * name, and so do two travelers who'd both come out as the same person.
 */
export function travelerNames(navanNames: string[], known: string[]): Map<string, string> {
  const unique = Array.from(new Set(navanNames))
  const matches = unique.map(name => profileNameFor(name, known))
  return new Map(
    unique.map((name, i) => {
      const match = matches[i]
      const shared = !!match && matches.filter(other => other === match).length > 1
      return [name, match && !shared ? match : name]
    })
  )
}
