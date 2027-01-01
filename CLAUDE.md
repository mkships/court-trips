# Court Trips: decisions and working notes

Claude Code reads this at the start of every session. The README explains how things work; this file
records what was decided and why, so later sessions don't re-open settled questions. Add to it when a
decision changes, and date the change.

## What Court Trips is

- A **directory** of adult tennis, pickleball and padel trips (camps, clinics, getaways) and the places
  that host them. It lists and links out; it never takes a booking or a payment. The player pays the
  operator. Live at https://www.courttrips.com (repo `mkships/court-trips`).
- **"Directory" is our internal word only** (owner, Jan 2027): it reads as a software-maker's term, and our
  visitors are sports lovers and travellers. On the pages themselves, give Court Trips no label; say what
  it does: "Court Trips helps you find coached tennis, pickleball and padel trips, and book direct with the
  people who run them." "An independent **guide** to coached tennis, pickleball and padel trips" is only for
  text that search engines and AI assistants read (meta descriptions, structured data, llms.txt), which
  need a plain noun.
- Even with affiliate commissions later it stays a directory, as Kayak stays metasearch: the booking
  happens on the other side.

## Words we use (settled Nov 2026)

| Term | Meaning | Examples |
|---|---|---|
| Operator | Runs the trip: sets dates, hires coaches, responsible on the day. Sells on its own site. | Active Away, Mouratoglou, Tyson McGuffin, a resort running its own weeks |
| Marketplace | Lists other people's trips and takes the booking or payment, usually for a commission | BookRetreats, Weebora; The Padel Circle behaves as one (its own enquiry form, hides the organiser) |
| Directory | Lists and links out, no booking | Court Trips, TennisTraveller, Pickleball Resort Guide |
| Booking software | Takes payment on the operator's behalf, behind the operator's own page | WeTravel, a Shopify or Squarespace checkout |
| Lead | An operator we know of but haven't listed yet | /admin/operators → Leads |
| Trip dates | A trip's dated sessions. Say "trip dates" on landing pages and "dates" elsewhere; "departures" was retired (Nov 2026) because it read like an airport board | |

The test: where does the player pay? The operator → operator. The site in the middle → marketplace.
Signs of a marketplace: trips from many different organisers (names, ratings, "hosted by"), "List your
camp" / "Become a host", a deposit taken by the site or a lowest-price promise. "List your camp" alone
isn't proof (Court Trips has one; some operators have host-a-camp forms).

In the database, marketplaces and link-out directories share `organizations.kind = 'marketplace'`;
the admin tab is "Marketplaces & directories".

## Listing policy

- **Adults only.** Skip junior-only camps; family programs that include adults are fine.
- **Skip:** single lessons, memberships, open play, weekly club clinics, trips whose every date has
  passed, and one-off trips that are completely sold out.
- **Seasonal and one-off events are a feature**, not a gap: list them with `schedule_notes`
  ("Held each November; 2027 dates to be announced").
- **Marketplaces are never listed, featured or given a page.** A trip found on one is listed only when
  we know who runs it: the operator goes in `organizer`, and the link goes to the operator's own
  booking page. If the operator only books through the marketplace, the listing says "sold through"
  (`sold_through_id`). If the marketplace hides the organiser, the trip stays a lead.
- **No "featured camps by Weebora / The Padel Circle" collections.** They'd send our traffic to
  competitors for nothing. Revisit only with a commission or data-feed deal. Operator pages
  (/operators) are the collections we do.
- **Accuracy beats coverage:** only what the operator's page says; unknown stays empty. Listing
  descriptions are 1 to 3 plain sentences in British English, no marketing adjectives.
- **Photos:** courts, play, the venue, rooms. No logos, headshots or graphics with text on them, no
  junior group shots on adult listings, and no Getty or other stock images, because photos are
  re-hosted in our Blob storage.
- **Bot checks:** never work around one. Record the page as unread; the Mac refresh retries it with
  Claude's web tool, or someone adds the listing by hand.

## SEO decisions (Jan 2027)

- A sport in a country gets its own page from **two** trips; formats and country hubs still need three.
- Trips without dates are described as a TouristTrip, not an Event (Google needs a start date). Unknown
  prices are left out of structured data. Google and Tripadvisor ratings stay out of it too.
- A date whose price is on request has no `offers`. A venue's or operator's `url` is its Court Trips page; its own
  site goes in `sameAs`.
- A trip page shows "checked on" only when nothing the harvest found is waiting for review, so some have no date.
- Titles stay within 60 characters and say a place once; the "| Court Trips" is dropped before the town.
- Photo alt text names the trip or venue, not what's in the frame, because nobody has captioned the photos.
- Landing and operator pages share a real trip photo in link previews; the illustration is the fallback.
- `web/src/app/icon1.png` (192px, rendered from the kit's `favicon-light.svg`) is there for Google, which wants an icon
  over 48px and doesn't list SVG as supported.

## Operator profiles (Jan 2027)

- Bios, bases, contact details, review links and logos live in `web/data/operators.json`, each with the page it was
  read on. They come only from the operator's own website; what isn't there stays out, and the page shows initials
  and no bio. A website or description saved in admin wins over the file's.
- No "Verified" or "Claimed" badges. A review link is listed only when the operator links to it from its own site.
- `npm run operators:logos` (on the Mac: the cloud can't reach operators' sites) downloads new logos and makes their
  white copies; `-- --marks` gets the square icons; `-- --check` looks for each fact on its source page.
- **Logos** (owner, 1 Jan 2027): cards show the logo on its own colour with no photo behind it, because the two
  fight. In a line of text or a pill use `OperatorMark`, the square icon, never a shrunken wordmark. The moving row of
  white logos sits in the footer, above the line over the small print. Active Away's two logos are files the owner
  sent (`web/scripts/operators/supplied`).
- An action is a labelled pill, not an underlined link (owner, 1 Jan 2027: underlined links look too basic); a link
  inside a sentence stays underlined. Every pill carries the one cue that fits it (owner, same day): an arrow when it
  opens another page ("Show all 12", "List them free"), an icon when it starts something else (search, filter, email,
  photos, adding a date to the form), the sport's court or the country's flag when it names one, a dot for a state such as availability. Use `PillLink`.
  Trip counts on cards sit top left.
- An operator's meta description still comes from admin only, so the sourced bios changed no search listing.

## Page layout (Jan 2027)

- One container for everything on a public page: `PAGE` in `web/src/lib/ui.ts`, 1320px of content, 1464px with its side padding (owner, 1 Jan 2027).
  Don't give a page or section a narrower one of its own. The exceptions are the newsletter's two confirmation pages and
  "List your program": a form is one centred 880px column, top to bottom, with each section's name above its fields.
  Names beside the fields were tried and dropped for the empty space they left (owner, 1 Jan 2027).
- Page headers use `web/src/components/PageHeader.tsx`: heading and introduction on the left (60%), a photo, facts
  or the sport pills on the right (40%), one stack below 1024px. Headings get no `max-w-[..ch]` cap; introductions stop at 70ch.
  One pill under the introduction goes in `action`.
  Trip pages are the exception: the name runs the full width, with one row under it, facts on the left and Save and
  Compare on the right. In two columns the facts wrapped and sat above the name (owner, 1 Jan 2027).
- Every section starts with `SECTION` (56px above it on phones, 72px from laptops up) and uses `H2` for its heading, both in
  `ui.ts`; sections inside a column (trip and venue details) use `SUBSECTION`, 48px and 64px. The gaps had drifted to 40, 48, 56 and 64px (owner, 1 Jan 2027).
- Trip cards carry as few labels as they can: the format only where the list mixes formats (`showFormat`), and the level
  only when it isn't "All levels" (owner, 1 Jan 2027).
- Trip and venue facts are plain lines with an icon (`program/FactList.tsx`, `lib/trip-facts.ts`), and only what the page
  doesn't say elsewhere. The coloured court box they used to sit in is gone: don't bring it back (owner, 1 Jan 2027). The
  booking card may repeat the dates and length. When no date has a price, "Price on request" is said once above the dates.
- Fact bars run the full width from 1024px up. Country and format pills are as wide as their labels and wrap at the
  full width; even-width columns were tried and dropped (owner, 1 Jan 2027).

## Saving and comparing (Jan 2027)

- Hearts save the **trip**, not a date, and need no account: both lists are in the visitor's browser only.
- `/compare` says "Not stated" where a listing has no data, never a guess, and holds up to four trips.
- A shared comparison doesn't replace the visitor's own pick unless they choose to add to it.

## Harvest

- Mechanics are in the README (fetch → `/harvest` in Claude Code → check → import) and the rules for
  writing listings in `.claude/commands/harvest.md`.
- **No Anthropic API key**: the AI step runs in Claude Code on the owner's Mac, not through the API.
  The refresh is a local launchd job every 3 days (`harvest/install-mac.sh`), planned once the first
  harvest was imported; check with the owner whether it's installed.
- `HARVEST_DATABASE_URL` is production's database; `DATABASE_URL` stays on the Neon dev branch.
  Always dry-run an import first.
- **Regions:** Europe, North America, SE Asia, Maldives & Caribbean.
- **Balance:** North American pickleball was capped at about 35 programs for the first harvest
  (counting the US, Canada and Mexico; Caribbean and Central American trips count under their own
  region). Pickleball is huge in the US. Padel is skipped in North America (it's mostly a European
  sport) and is a strength in Europe and Bali.
- **First harvest, Nov 2026:** about 90 new drafts. Europe 21, North America 46, SE Asia 13,
  Maldives & Caribbean 9. The Maldives has no listings yet (only leads, e.g. COMO Maalifushi).
- `harvest/venues-todo.md` lists draft venues still to fill in and those short of photos.
- **Leads** live in the database (`organizations.status = 'lead'`) with a note on what to check. The
  import saves the report's leads and turns a lead active when a listing names it.
- **Ideas noted, not done:** Active Away's 2027 calendar PDF as a better source (the fetch can't read
  PDFs); Casa de Campo as a venue on /resorts ("Resorts & clubs"); researching which marketplaces offer affiliate
  programmes; a map view.

## Owner preferences and how to work here

- On the site, Court Trips speaks as a team, "we" (owner, Jan 2027), never as one person ("someone reads every trip").
  Don't invent team members or a team size.
- The owner reviews on a phone or in a browser, often from the Claude app. Give commands as
  copy-paste blocks, one per command, and say what output to expect.
- Copy should be concise and on-brand, and UI should feel considered rather than generic. The owner
  gives detailed UI feedback from screenshots; fix what's asked and keep hover, focus and disabled
  states consistent (the shared rules in `web/src/lib/ui.ts`). The logo, colours and illustration
  come from the First Light kit in `brand/first-light/`.
- **No rows of underlined links** (owner, Jan 2027: "super basic"). Something you pick or open, like a date, an operator
  or an action, is a pill or a button, with its status as a tinted label inside. Keep underlines for links inside a sentence.
- **Open a PR only when asked; merge only when told.** Branch per piece of work. Full PR links, never
  a bare `#8`.
- Commits and PRs carry no model names (confirmed by the owner, Dec 2026). Never ask for secrets in chat: they go in Vercel or
  `web/.env.local`.
- Admin sign-in is GitHub OAuth for one account. It works on production and on `*.vercel.app` preview
  links (updated Dec 2026: GitHub accepts any subdomain of the callback's host). Locally, "Continue
  without GitHub" on the sign-in page (`/admin/auth/dev`) signs in during development only.
- Deploys run the database migrations (`web/scripts/migrate.mjs` in the build); each preview gets
  its own Neon branch. Import pending harvest files before merging a migration that backfills them.

## Gotchas learned

- Drizzle leaves the table name off columns in a single-table select, so a `sql` subquery that
  refers to the outer row must name the table itself: `${organizations}.id`, not
  `${organizations.id}` (that read as the inner table's `id` and matched nothing).
- `unstable_cache` keeps a wrong result for an hour (and on disk in dev, under
  `.next/cache/fetch-cache`): clear it after fixing a query.
- Node's `fetch` can fail where `curl` works (connection resets through the proxy); `harvest:page
  --browser` handles pages that load their dates after opening.
