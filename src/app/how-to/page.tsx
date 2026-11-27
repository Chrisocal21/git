'use client'

import { BurrowLogo } from '@/components/BurrowLogo'
import PageHeader from '@/components/PageHeader'

// The pictures live in public/how-to. They're phone screenshots of a made-up job, taken at
// twice phone size, so width and height here are the real image sizes (they keep the space
// while each one loads).

// Icon values are SVG path data (24px outline set)
const QUICK_FEATURES = [
  {
    title: 'Auto-Sync',
    body: 'All changes sync to cloud automatically. Access from any device.',
    icon: 'M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z',
  },
  {
    title: 'Offline Mode',
    body: 'Works without internet. Changes sync when you reconnect.',
    icon: 'M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z',
  },
  {
    title: 'Weather',
    body: 'Auto weather forecast for every job location on event day.',
    icon: 'M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z',
  },
  {
    title: 'Map View',
    body: 'See all jobs on a map. Plan routes. Check distances.',
    icon: 'M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7',
  },
  {
    title: 'Homebase Time',
    body: 'Menu shows San Diego time. Always know homebase hours.',
    icon: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z',
  },
  {
    title: 'Team Sharing',
    body: 'Share jobs with team. Everyone sees updates in real-time.',
    icon: 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z',
  },
]

// The topics, in page order, for the jump list at the top
const TOPICS = [
  { id: 'start', label: 'Getting Started' },
  { id: 'jobs', label: 'Jobs List' },
  { id: 'new', label: 'New Job' },
  { id: 'job', label: 'Inside a Job' },
  { id: 'overview', label: 'Overview' },
  { id: 'event', label: 'Event' },
  { id: 'logistics', label: 'Logistics' },
  { id: 'travel', label: 'Travel' },
  { id: 'navan', label: 'Navan' },
  { id: 'team', label: 'Team & More' },
  { id: 'calendar', label: 'Calendar' },
  { id: 'inventory', label: 'Inventory' },
  { id: 'menu', label: 'Menu' },
  { id: 'tips', label: 'Pro Tips' },
]

/** A screenshot with a line under it saying what to look at */
function Shot({ src, alt, w, h, caption, small }: { src: string; alt: string; w: number; h: number; caption?: string; small?: boolean }) {
  return (
    <figure className={`mx-auto w-full ${small ? 'max-w-[16rem]' : 'max-w-[19rem]'}`}>
      <img
        src={`/how-to/${src}`}
        alt={alt}
        width={w}
        height={h}
        loading="lazy"
        decoding="async"
        className="h-auto w-full rounded-2xl border border-line-strong bg-canvas shadow-card"
      />
      {caption && <figcaption className="mt-2 text-center text-[13px] leading-snug text-white/50">{caption}</figcaption>}
    </figure>
  )
}

/** One topic: what it's for, how to use it, and what it looks like */
function Guide({ id, title, intro, shots, children }: { id: string; title: string; intro?: string; shots?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-20">
      <h2 className="eyebrow text-gold mb-3">{title}</h2>
      <div className="card p-5 md:grid md:grid-cols-[1fr_17rem] md:gap-7">
        <div className="min-w-0">
          {intro && <p className="text-white/80 leading-relaxed mb-4">{intro}</p>}
          <ul className="space-y-3 text-sm">{children}</ul>
        </div>
        {shots && <div className="mt-6 space-y-6 md:mt-0">{shots}</div>}
      </div>
    </section>
  )
}

function Tip({ lead, children }: { lead: string; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-3">
      <span className="text-gold leading-5" aria-hidden="true">→</span>
      <span className="text-white/75 leading-relaxed"><strong className="text-white font-semibold">{lead}</strong>{children}</span>
    </li>
  )
}

export default function HowToPage() {
  return (
    <div className="min-h-page text-white">
      <PageHeader title="About & How to Use" subtitle="Burrow · Version 1.0.0" width="max-w-3xl" />

      {/* Content */}
      <div className="px-4 py-8 max-w-3xl mx-auto space-y-10">

        {/* Why Burrow? */}
        <section>
          <div className="flex items-center gap-3 mb-4">
            <BurrowLogo className="w-10 h-10 flex-shrink-0" />
            <h2 className="text-2xl font-semibold text-white">Why Burrow?</h2>
          </div>
          <div className="card shadow-card p-6 space-y-4">
            <p className="text-white text-lg leading-relaxed">
              Because a badger needs its burrow to collect its stuff.
            </p>
            <p className="text-white/75 leading-relaxed">
              When you're traveling for work, you've got flights, hotels, venues, client info, addresses, checklists—everything scattered everywhere. Emails. Texts. Calendar. Notes app. Screenshots.
            </p>
            <p className="text-white/75 leading-relaxed">
              Burrow is one place to keep it all. Everything for a job, organized and ready when you need it. Works offline. Syncs when you're back online.
            </p>
            <p className="text-white/75 leading-relaxed">
              Simple. Organized. Like a badger's burrow.
            </p>
          </div>
        </section>

        {/* Jump list */}
        <nav aria-label="Topics on this page">
          <h2 className="eyebrow mb-3">Jump To</h2>
          <div className="flex flex-wrap gap-2">
            {TOPICS.map(topic => (
              <a
                key={topic.id}
                href={`#${topic.id}`}
                className="inline-flex min-h-[2.75rem] items-center rounded-full border border-line-strong bg-surface px-4 text-sm font-medium text-white/85 transition-colors hover:bg-surface-raised hover:text-white"
              >
                {topic.label}
              </a>
            ))}
          </div>
        </nav>

        <Guide
          id="start"
          title="Getting Started"
          shots={
            <>
              <Shot src="dock.jpg" w={700} h={200} small alt="The badger opened up: Jobs, Calendar, Map and New" caption="Tap the badger to get around. Tap the X to tuck it away." />
              <Shot src="menu.jpg" w={600} h={1399} small alt="The menu: homebase time, profile, and the rest of the app" caption="The menu, top right on the Jobs page." />
            </>
          }
        >
          <Tip lead="Install to Home Screen.">{' Tap your browser\'s share button → "Add to Home Screen". One tap access. Works like a native app.'}</Tip>
          <Tip lead="Sign in once.">{' Enter the team PIN. Each phone asks for it the first time.'}</Tip>
          <Tip lead="Pick your profile.">{' Menu → Profile. My Jobs then shows the jobs you\'re on.'}</Tip>
          <Tip lead="Navigation.">{' Tap the badger at the bottom: Jobs | Calendar | Map | New. Gold marks where you are.'}</Tip>
          <Tip lead="Menu.">{' Top right on the Jobs page: homebase time and weather, your profile, Team Calendar, Inventory, Weather, Prompt Creator, Tools, Flight Map, Quick Notes and Sign Out.'}</Tip>
          <Tip lead="Getting back.">{' Every page has a back arrow, top left. The header stays put while you scroll.'}</Tip>
        </Guide>

        <Guide
          id="jobs"
          title="Jobs List"
          intro="Every job is a card that shows where it stands, so most days you don't need to open it."
          shots={<Shot src="jobs-list.jpg" w={780} h={1360} alt="The Jobs page: counts at the top, All and My Jobs, and a job card" caption="Each card: the countdown, weather, Logistics progress, what's booked and who's going." />}
        >
          <Tip lead="The countdown">{' counts to the day you leave, not the job day. On the day it says Travel Day, then Job Day.'}</Tip>
          <Tip lead="Logistics">{' shows how many of the six steps are done and what\'s next.'}</Tip>
          <Tip lead="Flights, Hotel, Venue">{' get a check once they\'re filled in.'}</Tip>
          <Tip lead="All / My Jobs.">{' All is the whole team. My Jobs is the ones you\'re on.'}</Tip>
          <Tip lead="Completed Archive">{' keeps finished jobs out of the way until you open it.'}</Tip>
          <Tip lead="Awaiting return of items.">{' Jobs with jigs still out sit at the bottom under this heading.'}</Tip>
          <Tip lead="Pull down">{' on the list to refresh it.'}</Tip>
        </Guide>

        <Guide
          id="new"
          title="New Job"
          intro="Just the basics to start. Everything else goes in on the job page."
          shots={
            <>
              <Shot src="new-sheet.jpg" w={780} h={660} alt="What are you creating? New Job or Time Off" caption="Badger → New." />
              <Shot src="new-job.jpg" w={780} h={1520} alt="The New Job form: name, dates, city and Navan Trip Name" caption="Fill in what you know, then Create Job." />
            </>
          }
        >
          <Tip lead="Create a Job.">{' Badger → New → New Job → name, dates, city → Create Job.'}</Tip>
          <Tip lead="Navan Trip Name.">{' The name you\'ll use when you book the travel in Navan. Type the same name in both places and Burrow finds the bookings by itself. If the event repeats, add the month and year.'}</Tip>
          <Tip lead="Time Off.">{' Badger → New → Time Off, or tap a day on the calendar. It shows on the calendar only, never in the jobs list.'}</Tip>
        </Guide>

        <Guide
          id="job"
          title="Inside a Job"
          intro="One section at a time. Tap a tab under the job's name to switch."
          shots={
            <>
              <Shot src="job-top.jpg" w={780} h={1040} alt="The top of a job: name, dates, countdown, Job Status and the tabs" caption="Overview, Event, Logistics, Travel, Team, More." />
              <Shot src="job-menu.jpg" w={632} h={876} small alt="The job's ••• menu" caption="The ••• button, top right." />
            </>
          }
        >
          <Tip lead="Auto-saves.">{' Make changes and the button at the top reads Saved once it has. Tap it any time to save right away. Not sent means it\'s waiting for a signal.'}</Tip>
          <Tip lead="Job Status.">{' Pending, Confirmed, In Progress, Waiting on return, Complete. Complete waits until every jig is back.'}</Tip>
          <Tip lead="Cards.">{' Tap a card to open it, Edit to change it, the copy button to copy what\'s in it.'}</Tip>
          <Tip lead="The ••• menu:">{' Edit Name and Dates, Refresh, Duplicate Job, Text Overview, Quick PDF, Full Trip Brief, Archive and Delete.'}</Tip>
          <Tip lead="Read the colors.">{' Gold = the main action. Teal = tabs, toggles, and links. Status pills: yellow pending, green confirmed, blue in progress.'}</Tip>
        </Guide>

        <Guide
          id="overview"
          title="Overview"
          intro="The trip at a glance: what's next, the weather and every time on the job."
          shots={
            <>
              <Shot src="overview.jpg" w={716} h={1280} alt="Overview: Directions, Map, and the Job Summary" caption="Job Summary: what's coming up, Logistics, and the contact." />
              <Shot src="itinerary.jpg" w={716} h={1120} alt="The Itinerary, with the Copy for Slack button" caption="Itinerary, with Copy for Slack at the top." />
            </>
          }
        >
          <Tip lead="Directions to Venue.">{' Pick Apple Maps, Google Maps or Waze.'}</Tip>
          <Tip lead="Map & Nearby Places">{' shows the hotel, venue and airport, and what\'s around them.'}</Tip>
          <Tip lead="Job Summary">{' lists what\'s coming up. Next is marked in gold. Tap Show the whole trip to see it all.'}</Tip>
          <Tip lead="Weather">{' for the job\'s city, five days out.'}</Tip>
          <Tip lead="Itinerary">{' puts every flight, ride, check-in and job time in order, day by day.'}</Tip>
          <Tip lead="Copy for Slack.">{' Tap it, then paste in Slack. Days and times come out in bold, with the confirmation numbers. No more screenshots.'}</Tip>
        </Guide>

        <Guide
          id="event"
          title="Event"
          intro="Who it's for, where and when, and what's being made."
          shots={<Shot src="event.jpg" w={716} h={1210} alt="The Client & Event card" caption="Client & Event. Tap the phone or mail icon to call or email." />}
        >
          <Tip lead="Client & Event:">{' client, contact, job type, gifts and quantity. Add Work Attire, the Event Builder QR code, Pre-engrave Details, Key Dates or Event Details when a job needs them.'}</Tip>
          <Tip lead="Event Builder QR.">{' Upload the PNG and it\'s on the job, ready to show onsite.'}</Tip>
          <Tip lead="Venue & Time:">{' venue, address, venue contact, show up time and the event schedule. Use one schedule for every day, or set times for the job.'}</Tip>
          <Tip lead="Products">{' list what\'s going out, with the jigs each one needs. Reserve, check out and check in jigs right there.'}</Tip>
        </Guide>

        <Guide
          id="logistics"
          title="Logistics"
          intro="The few things that have to be true before the trip."
          shots={<Shot src="logistics.jpg" w={716} h={1012} alt="The Logistics list with four of six done" caption="Gold is the one up next." />}
        >
          <Tip lead="Six steps:">{' PO Signed, Art Approved, Product Picked, Product Shipped, Travel Booked, Input Form / Event Builder Ready.'}</Tip>
          <Tip lead="Tap a circle">{' when one is done. It keeps the date.'}</Tip>
          <Tip lead="Tap the row">{' to add a note, change the date, or mark it Not Needed.'}</Tip>
          <Tip lead="Product Shipped">{' holds the arrival window, which shows up in the Job Summary.'}</Tip>
        </Guide>

        <Guide
          id="travel"
          title="Travel"
          intro="Flights, hotel, rental car, rides and the stops you'll need."
          shots={
            <>
              <Shot src="travel.jpg" w={716} h={1400} alt="The Travel tab: Travel Dates, Navan Trip Name, From Navan, Flights, Hotel and Uber / Lyft" caption="Each card shows a one-line summary until you tap it." />
              <Shot src="flights.jpg" w={716} h={1240} alt="Flights with the Connection Check showing all connected" caption="Connection Check: in to SJC, home from OAK, still connected." />
              <Shot src="rides.jpg" w={716} h={660} alt="An Uber ride: pickup time, from, to and who's riding" caption="Uber / Lyft: when, from where, to where, and who." />
            </>
          }
        >
          <Tip lead="Travel Dates">{' are the days you\'re away. Tap Travel Booked once it\'s all booked.'}</Tip>
          <Tip lead="Fill from Email.">{' Paste the confirmation email into Flights, Hotel or Rental Car and Burrow fills in the details.'}</Tip>
          <Tip lead="Flights.">{' Each flight has its travelers and each person\'s confirmation number.'}</Tip>
          <Tip lead="Connection Check">{' makes sure each person\'s flights join up. Landing at one airport and flying out of another nearby (SJC, then OAK) shows as by ground. Coming home to another airport in your area (CLD instead of SAN) counts as home. It warns you when there\'s under 3 hours to get across town, or when the flights really don\'t meet.'}</Tip>
          <Tip lead="Uber / Lyft.">{' Tap + Uber / Lyft, then the pickup time, from and to. Directions opens your map app. From pickup gives the route from the pickup spot.'}</Tip>
          <Tip lead="Saved Places.">{' Save a stop like a Target or a gas station. Copy the address or tap Go.'}</Tip>
        </Guide>

        <Guide
          id="navan"
          title="Navan"
          intro="Book in Navan under the job's Navan Trip Name, and Burrow finds the bookings for you."
          shots={<Shot src="navan.jpg" w={716} h={558} alt="From Navan: two flights and a hotel ready to add, and the Add to Job button" caption="Read the list, then tap Add to Job." />}
        >
          <Tip lead="Same name in both places.">{' Put the Navan Trip Name on the job (New Job or the Travel tab) and use it as the Trip Name when you book in Navan. Capitals and spaces don\'t matter.'}</Tip>
          <Tip lead="It looks by itself.">{' Open the Travel tab and From Navan lists the flights and hotel it found. Tap Check Again after booking something new.'}</Tip>
          <Tip lead="Nothing saves until you tap Add to Job.">{' It only fills in what\'s empty and adds what\'s missing. Anything already typed on the job stays.'}</Tip>
          <Tip lead="Names match your profiles.">{' Christopher in Navan goes on the job as Chris. No new profiles get made.'}</Tip>
          <Tip lead="Yellow lines">{' are for you to check by hand: a time that\'s different, a canceled booking still on the job, or a second hotel (a job holds one).'}</Tip>
        </Guide>

        <Guide
          id="team"
          title="Team & More"
          shots={
            <>
              <Shot src="team.jpg" w={716} h={390} alt="The Staff card with two people" caption="Team: who's going. Tap the phone to call." />
              <Shot src="more.jpg" w={716} h={833} alt="The More tab: Notes, Links, Checklist, Prompts" caption="More: the rest of the job." />
            </>
          }
        >
          <Tip lead="Staff.">{' Name, role and phone for everyone on the job. Anyone added here shows on the calendar and in My Jobs.'}</Tip>
          <Tip lead="Notes">{' for anything else: client preferences, venue details, anything you need to remember.'}</Tip>
          <Tip lead="Links">{' for Asana and anything else worth a link.'}</Tip>
          <Tip lead="Checklist">{' for equipment, materials or setup steps. Check off as you go.'}</Tip>
          <Tip lead="Prompts.">{' The two prompts for the job. Open Prompt Creator to write them, then save them back here.'}</Tip>
          <Tip lead="Photos.">{' Tap + Photos to add pictures from the job.'}</Tip>
        </Guide>

        <Guide
          id="calendar"
          title="Calendar"
          intro="Who's away and when, for the whole team."
          shots={<Shot src="calendar.jpg" w={780} h={1140} alt="The Team Calendar for December with planes and briefcases" caption="Planes are travel days. Briefcases are job days." />}
        >
          <Tip lead="Each person has a color.">{' The key is above the days.'}</Tip>
          <Tip lead="Tap a day">{' to see who\'s out and where, or to add time off.'}</Tip>
          <Tip lead="Jobs this month and Out this month">{' list everything under the calendar.'}</Tip>
        </Guide>

        <Guide
          id="inventory"
          title="Inventory"
          intro="Every jig, how many are free, and where the rest are."
          shots={<Shot src="inventory.jpg" w={780} h={1240} alt="Inventory: the tumbler jigs, with one out on a job" caption="Tap a jig to see each one: in the shop or out, with who and which job." />}
        >
          <Tip lead="Menu → Inventory.">{' The number on the right is how many are free right now.'}</Tip>
          <Tip lead="By count.">{' Jigs that are all the same, like luggage tag jigs, are just counted. The rest are tracked one by one, like Tumbler jig #2.'}</Tip>
          <Tip lead="No more available">{' means they\'re all taken for those dates. Burrow shows which jobs have them.'}</Tip>
          <Tip lead="History">{' shows every time a jig went out and came back.'}</Tip>
          <Tip lead="Back from a trip?">{' Check the jigs in on the job. A job waiting on jigs completes itself once everything is back.'}</Tip>
        </Guide>

        <Guide id="menu" title="More in the Menu">
          <Tip lead="Quick Notes.">{' Zip codes, PINs, lock combos. Everyone on the team sees them, and each stays hidden until you tap the eye.'}</Tip>
          <Tip lead="Weather.">{' The weather at every job\'s city.'}</Tip>
          <Tip lead="Prompt Creator.">{' Write prompts and save them to a job.'}</Tip>
          <Tip lead="Tools.">{' The Tip Calculator, for splitting the bill fast.'}</Tip>
          <Tip lead="Flight Map.">{' Everyone\'s trips on a map.'}</Tip>
          <Tip lead="Share App (QR Code).">{' Someone scans it to open Burrow on their phone.'}</Tip>
        </Guide>

        {/* Quick Features */}
        <section>
          <h2 className="eyebrow text-gold mb-3">Quick Features</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {QUICK_FEATURES.map(feature => (
              <div key={feature.title} className="card p-4 flex items-start gap-3.5">
                <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-gold/10 text-gold">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={feature.icon} />
                  </svg>
                </div>
                <div className="min-w-0">
                  <h3 className="text-white font-semibold mb-1 text-sm">{feature.title}</h3>
                  <p className="text-white/60 text-xs leading-relaxed">{feature.body}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Pro Tips */}
        <section id="tips" className="scroll-mt-20">
          <h2 className="eyebrow text-gold mb-3">Pro Tips</h2>
          <div className="card p-5">
            <ul className="space-y-3 text-sm">
              <Tip lead="Put the Navan Trip Name on the job first,"> then book in Navan under that same name</Tip>
              <Tip lead="Use address autocomplete"> on the venue and hotel for accurate locations and one-tap directions</Tip>
              <Tip lead="Paste the confirmation email"> into Flights, Hotel or Rental Car and Burrow fills in the details</Tip>
              <Tip lead="Copy for Slack"> from the Itinerary instead of sending screenshots</Tip>
              <Tip lead="Add checklists"> for equipment, materials, or setup steps—check off as you go</Tip>
              <Tip lead="Use notes freely">—client preferences, venue details, anything you need to remember</Tip>
              <Tip lead="Check Map view"> when planning travel—see where all your jobs are in relation to each other</Tip>
            </ul>
          </div>
        </section>

        {/* That's It */}
        <section>
          <div className="rounded-2xl border border-brand/40 bg-brand/10 p-6 text-center">
            <p className="font-display text-xl text-white font-semibold mb-2">
              Built for a badger.
            </p>
            <p className="text-white/65 text-sm">
              Everything organized. Everything ready. If you get lost, come back here.
            </p>
          </div>
        </section>

      </div>
    </div>
  )
}
