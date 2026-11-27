// The itinerary as a message to paste into Slack. It comes in two versions that go on the
// clipboard together: a formatted one (real bold headings) and plain text for anywhere
// that doesn't take formatting. Neither uses *asterisks*, which can paste through as-is.

export interface MessageEvent {
  dateTime: Date
  title: string
  details: string[]
}

type Line = Array<{ text: string; bold?: boolean }>

function itineraryLines(heading: string, subheading: string, days: MessageEvent[][]): Line[] {
  const lines: Line[] = [[{ text: heading, bold: true }]]
  if (subheading) lines.push([{ text: subheading }])
  for (const events of days) {
    if (events.length === 0) continue
    lines.push([])
    lines.push([{ text: events[0].dateTime.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' }), bold: true }])
    for (const event of events) {
      const time = event.dateTime.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
      lines.push([{ text: '• ' }, { text: time, bold: true }, { text: `  ${event.title}` }])
      // The job's own name is already the heading, so it isn't repeated under every time
      const details = event.details.filter(detail => detail.trim().toLowerCase() !== heading.trim().toLowerCase())
      if (details.length > 0) lines.push([{ text: `      ${details.join('  ·  ')}` }])
    }
  }
  return lines
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

export function slackItinerary(heading: string, subheading: string, days: MessageEvent[][]): { text: string; html: string } {
  const lines = itineraryLines(heading, subheading, days)
  return {
    text: lines.map(line => line.map(part => part.text).join('')).join('\n'),
    html: lines
      .map(line =>
        line
          .map(part => {
            // HTML folds repeated spaces into one, so the indents are written as non-breaking
            const safe = escapeHtml(part.text).replace(/ {2}/g, '  ')
            return part.bold ? `<b>${safe}</b>` : safe
          })
          .join('')
      )
      .join('<br>'),
  }
}

/** Puts both versions on the clipboard; falls back to plain text where a browser only takes that */
export async function copyFormatted({ text, html }: { text: string; html: string }): Promise<void> {
  if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
    try {
      await navigator.clipboard.write([
        new ClipboardItem({
          'text/plain': new Blob([text], { type: 'text/plain' }),
          'text/html': new Blob([html], { type: 'text/html' }),
        }),
      ])
      return
    } catch (error) {
      console.error('Formatted copy failed, copying plain text:', error)
    }
  }
  await navigator.clipboard.writeText(text)
}
