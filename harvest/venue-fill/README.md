# Draft venues: filled-in data for review

Prepared 15 December 2026 from `harvest/venues-todo.md` (16 November). I could not reach the database or the live site, so this assumes all 31 venues are still open. Nothing has been imported, pushed or written to live data.

## What is here

- `venues/` has 26 venue files in the import's format (`harvest/out/venues/<slug>.json`). All 26 pass the import's own check (`validateVenue`).
- 5 venues have no file. They need a decision from you (see "Not filled" below).
- The 7 venues short of photos have candidate photo links below.

## How to use it

1. Copy `venues/*.json` into `harvest/out/venues/` on the Mac.
2. Run `npm --prefix web run harvest:check`.
3. Run `npm --prefix web run harvest:import -- --dry-run`.
4. In the dry run, every venue should be under **"Resorts & clubs: gaps filled in"** ("placeholder filled in"). If one appears under **"New resorts & clubs to review"**, its file name didn't match the draft's slug. I worked out the slugs from the names in the todo list, but I couldn't check them against the database. Rename that file to the draft's slug (shown in `/admin` → Venues) and run the dry run again.
5. Run the real import. The venues stay as hidden drafts. Look at each one in admin before publishing.

A few rules I followed: facts come from the venue's own page where it had them. Where it didn't, I used the trip operator's page, then a council or booking page. Anything else is flagged below. Courts with no number on any page are entered with no count. I couldn't look at any of the photos, so check every cover before you publish. Every file has `needs_review: true`.

## Per venue: source and what to check

**Facts from the venue's own page**
- **Rafa Nadal Academy**: 45 tennis courts (23 hard with 4 of them indoor, and 22 clay with 7 of them semi-indoor, entered as outdoor). Padel is inconsistent on the page: one section says 6 outdoor + 3 panoramic + 10 indoor, and the adult section says 6 outdoor + 3 indoor. I entered 9 outdoor + 10 indoor. Pickleball is offered, but the page gives no count.
- **Rafa Nadal Tennis Centre Costa Mujeres**: 8 clay courts and "1 paddle court" (probably padel). Serves TRS Coral and Grand Palladium Costa Mujeres. The website is the academy's camps page, because Palladium's page has no facts.
- **IMG Academy**: the pages disagree. The adult camps article says 55 (34 hard, 17 clay, 4 indoor), which is what I used. The boarding page says 57 (29 hard, 20 green clay, 4 red clay, 4 indoor, 2 stadium), and the venue page says 5 indoor. Worth a look.
- **John Newcombe Tennis Ranch**: no court numbers on its site, only that there are covered courts. A Cliff Drysdale page says "11 lighted hard courts, 8 pickleball" for a "John Newcombe club", but it may be a different place, so I left it out. No usable photos.
- **Emilio Sánchez Academy**: 27 tennis courts (clay and hard, no split given) and 8 padel. Has a gym, an outdoor pool and on-campus rooms. No photos on the page.
- **PicklePlex**: 24 courts in Punta Gorda, Florida, on the Florida SouthWestern State College campus. The page implies they're outdoor but doesn't say so.
- **The Picklr Rancho Santa Margarita**: 9 indoor courts (one image's alt text says 10). The one photo may be a stock image used for the whole chain.
- **The Courts McKinney**: from the city's page. 22 lit outdoor tennis courts, 5 indoor tennis/pickleball courts, and 4 outdoor + 4 indoor pickleball courts.
- **Rancho Santana**: tennis and pickleball, no counts. No court photos.
- **Ikos Kissamos**: Ikos's page says 4 tennis courts and outdoor padel. The surface, floodlights, 3 padel courts, 8 pools and 6 restaurants come from Active Away. Artificial clay is entered as Clay.
- **FERGUS Club Font de Sa Cala Beach**: the new address works. 4-star, 11 courts. Clay comes from Active Away, because Fergus doesn't give a surface. Avenida Canyamel 48, Capdepera.
- **Grand Palladium Palace**: tennis and padel with no counts, 8 pickleball courts, 5 pools. The two photos are named for the sister Grand Palladium Punta Cana (it's the same complex), so check them.
- **Sandals St. Lucia La Toc** (renamed from Regency La Toc), **Sandals Royal Bahamian**, **Sandals Curaçao** (renamed from Royal Curaçao, new address `/sandals-curacao/`), **Sandals South Coast**, **Beaches Turks and Caicos**: their pages could be read this time. None give court numbers. Royal Bahamian, South Coast and Beaches list "day & night tennis" and pickleball. La Toc and Curaçao list only pickleball. I haven't checked whether Engage Pickleball's Royal Bahamian trip still runs.
- **Club Med Magna Marbella**: 6 padel courts and a padel school (Club Med's French padel page). Tennis courts with no count.

**Facts from a council, booking or tourism page (operator page not readable)**
- **Hove Beach Park**: entered as "Game4Padel Hove Beach Park". From the council page and Game4Padel's Matchi page: 4 outdoor padel (artificial grass), 6 hard tennis, 4 pickleball. The website is the Matchi booking page, because Game4Padel's own venue page couldn't be read.
- **Great Western Golf**: entered as "Game4Padel Great Western Golf". 3 indoor artificial-grass padel courts at 2700 Great Western Road (Matchi).
- **Paradise Pickleball**: 21 lit outdoor courts and 1 tennis court, from the Palm Springs tourism page and local news. The site paradisepickleball.com was named in the news but not read. It closed for some months in 2025 and reopened that October.
- **Invictus**: its real name is **Invictus Pickleball Club** (Invictus Retreats, pickleballvacationscostarica.com). Pickleheads says 4 covered, lit hard courts. Amenities from the Taylored trip page.
- **Arrillaga Tennis Center, Stanford**: Stanford's athletics news page says it opened in April 2026 with 12 outdoor courts. The Taube Pavilion is the covered courts across the street, with no number given. The website is that news page, because there is no venue page.

**Thin or unconfirmed: these files have the least in them**
- **Nana Golden Beach**: its own site still won't load. Active Away says 6 outdoor padel courts; the Discover Greece listing says 3 padel and 13 tennis (2 covered). I entered padel and tennis with no counts.
- **Tomaz Pickleball Club**: its own site still won't load. It's in Subang Jaya, Malaysia. Pickleball Pro Retreats says 20 air-conditioned courts; Pickleheads says 12 indoor. I entered no count.
- **TTC Palms**: ttcpalms.com is still almost empty (Shadow Mountain, Palm Desert, "Est. 1946", Bollettieri Pool). A half-built copy at ttc-palms.netlify.app says 12 tennis, 12 pickleball and 3 padel, but it still has placeholder text and says "Est. 1948", so I didn't use it.

## Not filled: your call (5)

- **Montreat Conference Center**: probably archive, like the hotels below. Road Scholar says the pickleball is played on indoor courts at Creekside Sports Club, and Montreat is the lodging (Assembly Inn).
- **Tennis Club Alba**: the only match is Tennis Club Alba at Via Gaiole Rinaldi 1, Ricca (Diano d'Alba), Italy. Playtomic says 7 clay courts (covered in winter) and a restaurant, but I couldn't confirm that this is where the Pickleball Pro Retreats trip plays.
- **Tilajari Hotel Resort**: there is still no trustworthy official site, only booking sites. Leave it, or fill it in from the trip page by hand.
- **AC Hotel Victoria Suites**: archive, as the todo list suggests. Club Esportiu Laietà is at Pintor Ribalta 2-8, Les Corts (laieta.cat), but the city guide doesn't count its padel courts.
- **Palmas de Cortez**: archive, and link its trips to Palmas Pickleball Resort, as the todo list suggests.

## Photos for the 7 short ones (candidate links; none checked by eye)

- **Aphrodite Hills**: https://www.aphroditehills.com/wp-content/uploads/2026/09/Aphrodite_2026_23719-1-800x533.jpg. The page also confirms 9 tennis courts (5 hard with 1 covered, 4 red clay) and 3 padel.
- **Horseshoe Bay Resort**: https://www.hsbresort.com/content/uploads/2026/06/PICKLEBALL-COURTS-HORSESHOE-BAY-RESORT.jpg and https://www.hsbresort.com/content/uploads/2024/10/MTC-PICKLEBALL.jpg. The page says 14 lit pickleball courts.
- **Mouratoglou Academy**: drone view https://www.mouratoglou.com/wp-content/uploads/2025/05/2f1da82e-5697-4ad4-9c6d-bac7945b258f-MouratoglouAcademy-Droneview2-1920x0-c-default.webp. The infrastructure page says "33 courts, 8 covered" and 4 padel, so the 25 outdoor + 8 covered entry matches it.
- **Rancho La Puerta**: https://rancholapuerta.com/wp-content/uploads/Pickleball-scaled.png and https://rancholapuerta.com/wp-content/uploads/RLP-racket-_0000_PickleBall-800x800-1.jpg. The page says six lighted pickleball courts, so the missing count can be filled in.
- **M3 Padel Academy**: https://res.cloudinary.com/playtomic/image/upload/c_scale,w_3840,q_80,f_auto/pro/tenants/a825fd61-4909-4954-8030-e5efd37e013a/m3_0001. Playtomic lists the M3 Padel Center in Leganés (Madrid) with 20 indoor courts.
- **St George's Hill** and **Iberostar Rose Hall**: no usable photos found from here.

## Still open from the todo list

- "The Hub" for `empowher-womens-camp-orange-park`: not looked at.
- Daryl Collins (8 or 10 pickleball courts): not looked at.
