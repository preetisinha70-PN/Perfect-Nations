# Perfect Nations: live data

This repository holds the live data that the Perfect Nations blueprints on perfectnations.com read each time a visitor opens a page.

- `data/<nation>.json`: each nation blueprint (barbados, kenya, ...). Kept current by its Nation Steward in the Nations Newswire Stewards rotation; Barbados (Nia Carrington) at least once a day.
- `data/state-of-nations.json`: the State of Nations page (the wire of instruments and the Solutions, called dispatches until 7 November 2026). Kept current at 6:37 am and 6:37 pm New York time (the 7 am and 7 pm editions) by the Correspondent, Steward of the Wire.
- `data/solutions-by-nation.json`: Solutions for every nation on the State of Nations page, built from the nation files by `tools/build_state_of_nations.py --data` (see The State of Nations page).
- `archive/`: older Newswire items and dispatches, moved out of the nation files and never deleted (see The archive).
- `data/pipeline-rules.json`: the rules of the PN Pipeline (/pipeline/, built by `tools/build_pn_pipeline.py`). Since v1.5 (Preeti Sinha, Founder, 3 December 2026: "I only want deals that have a development finance aspects. ESG products. Not the general bond or treasury issuance of governments. Remove those." and "And other financings equity, impact funds, and more linked to development and esg") the Pipeline holds development finance and ESG alone: GSS+ bonds and their frameworks, sustainable loans and debt-for-nature swaps always; bonds and loans only with a development bank, guarantee agency or export credit agency (`development`); equity, impact funds, blended finance and project finance with such an institution or for a purpose in `esg_purpose`; never `not_esg`. General government bonds and funding plans, buybacks and restructurings and plain commercial loans are read only to be left out. Then ("I want as many development financing structures as possible") sixteen structures in `pipeline`, among them guarantees and risk-sharing, results-based finance, disaster risk finance, climate and nature funds, carbon finance, credit lines and SME finance, development bank loans, grants, development programmes (a project or programme of a development bank or donor whose instrument the source does not name) and IMF facilities, from US$5 million (`min_usd_m`). Observers see five lines of each list.
- `data/search-index.json`: the site search (the header and perfectnations.com/search/). Built by `tools/build_search_index.py` from the live data files only, never from WordPress, and rebuilt by the `search-index` workflow after every push to main that changes the data. Only the Pipeline lines an Observer sees on /pipeline/ (five of each list, read from pages/pipeline.html) are indexed; the whole Pipeline record is sealed. Every deal in the capital instruments registers is a locked line (from 3 December 2026): its name, nation and date only, opening the Deal Maker Portal; its amount, terms, status and parties are never in the index. Do not edit by hand.
- `figures/perfect-capita.json`: the live figures on the Perfect Capita page (perfectnations.com/perfect-capita/). Kept by the Perfect Capita Steward (see The Perfect Capita page). It is not a nation file, which is why it sits outside `data/`.

Each page reads its file from
`https://raw.githubusercontent.com/preetisinha70-PN/perfect-nations/main/data/<nation>.json`
and, if that fails, from the jsDelivr mirror. If neither can be read, the page shows the version last pasted into WordPress.

## The Barbados file

| Field | What it drives on the page |
|---|---|
| `updated` | The Perfect Nations Intelligence card: "Last updated D Month YYYY" (YYYY-MM-DD) |
| `coverage.score` | The centre of the wheel, the heading and the first of the three numbers |
| `coverage.gap`, `coverage.gap_text` | The Gap card |
| `coverage.perfect_capita` | The Perfect Capita card: the yearly cost per person, for example "$6,204" ("To set" until it is costed with the nation) |
| `coverage.price`, `coverage.price_note` | Optional. The price of Perfect [Nation]: Perfect Capita times population, for example "$1.75bn", and one sentence on how it was set (page v11.8 and later) |
| `guarantees` | The seven basic living standards. The field keeps its name so older pages still read it. Exactly seven, in this order: Food, Water, Shelter, Energy, Education, Health, Livelihoods (the name stays "Livelihoods"; pages show "Livelihood"). `value` is 0 to 100 and fills the wheel; `display`, `note`, `source` and `url` fill the tiles. The lowest value is marked as the standard that sets Coverage. |
| `dispatches` | Shown on the blueprint as Solutions (from page v10.0), newest first, together with the State of Nations Solutions about the nation (see The national blueprint pages). Each has `no`, `date` (YYYY-MM-DD), `label` (for example "2 Nov 2026"), `author` (`preeti`, or `nia` on Barbados and `steward` on every other nation), `title` and `summary`. Either a `url` to a published post, or `body` (a list of paragraphs) and `sources` (a list of `label` and `url`), which the page opens in place. |
| `newswire` | The Barbados Newswire, newest first. The file keeps the newest eight, which the page shows; older items move to `archive/newswire/barbados.json` and open under All news. `highlight` is an optional part of the title shown in gold. Every `url` must start with https://. | A Newswire item may also carry `dn` (the number of its Deal Note), `dn_title` (the Deal Note headline, exactly) and `dn_figure` (its figure, exactly): the blueprint (v15.4 and later) then shows the Perfect Nations headline, "Deal Note No. NN" and a link to the Deal Note on State of Nations, and the article as External article. An item without them shows its own headline, marked External article. The Correspondent sets the three fields (30 Nov 2026). **A headline in another language (Preeti Sinha, Founder, 3 Dec 2026: "Should we have English translation, at least of the headlines")** keeps `title` exactly as the publisher wrote it and adds `title_en` (the English, translated faithfully: every figure, name and date as in the original, the decimal comma written as a point, "milliards" and "mil millones" as billion, "billones" as trillion), `lang` (its ISO 639-1 code: fr, es, pt, ca ...) and, when `highlight` is set, `highlight_en` (the same sum as it is written in `title_en`). The blueprint (v16.15) shows the English, with the original in small type under it, named by its language; site search finds both. The Steward who adds a non-English item writes the three fields in the same commit; an item in English carries none of them.

Every nation file, Barbados included since 6 November 2026, carries `checked`: the date and time (YYYY-MM-DDTHH:MMZ, UTC) the rotation last checked it. The rotation uses it to choose which nations to check next; it does not show on the page.

## Words we use (Steward-General, 1 November 2026)

- **The seven basic living standards**, in running text "the seven standards": food, water, shelter, energy, education, health and livelihood.
- **Perfect Capita**: the yearly cost, per person, of lifting everyone above the Living Line in all seven basic living standards.
- **The price of Perfect [Nation]**: Perfect Capita times population, the national bill ("The price of Perfect Barbados: $1.75 billion a year"). It is also the denominator of the Perfect Nations Ratio.
- **Coverage** shows how close a nation is, out of 100, set by its weakest standard. **The Gap** counts who is still below.
- **The Living Line** names the threshold only: "The poverty line measures income. The Living Line measures a life: food, water, shelter, energy, education, health and livelihood." Use it on the Perfect Capita page and in Coverage explanations (for example a `gap_text`); keep it out of headlines and most dispatches.
- Never "Human Guarantees". "Guarantee" is a verb only in the mission line ("Every nation can guarantee seven basic living standards to every citizen."), because on the wire a guarantee is a financial instrument.
- Field names in these files (`guarantees`, `Livelihoods`) are unchanged, so nothing breaks.

Rules: every figure must have a primary source; no contractions; plain ASCII where possible. A file that breaks these rules (wrong nation, not seven standards, a value outside 0 to 100) is ignored by the page, which then keeps its pasted version.

## Her title: President and CEO (Preeti Sinha, 16 December 2026)

"Yes change everywhere to President and CEO on website and app." Everywhere on the site and in the app she is **Preeti Sinha, President and CEO** ("President and CEO, Perfect Nations" under a signature or a byline; "Meet the President and CEO", "led by the President and CEO" and "The President’s Vision" on the pages). It replaces Founder (2 December 2026) and Founder and Chief Designer (6 December 2026). `tools/check_page.py` refuses a page whose copy, alt text or scripts call her Founder; the comments keep the history of her decisions and are left alone. Her past role at FFD Financing for Development (Geneva) keeps its own title in the record on the About page.

## Now possible with AI: AI after the finance (Preeti Sinha, Founder, 24 November 2026)

"I would like to bring SI back into Perfect Nations ... I believe SI can make the solutions to development challenges possible which were not feasible before."

- **The words.** Innovative financing for development (FfD) is always named first: it finances the Solution. AI comes second: it makes the Solution possible and proves it. The Solutions and the pages say **AI**, what exists today; the vision says **super intelligence**, written in full, where it is heading ("Built for the age of super intelligence"). The abbreviation SI stays off the copy.
- **Where AI shows.** Each designed Solution carries `ai` (Now possible with AI): one line, at most 200 characters, beginning "AI ", with no figure, no "pay" and no contraction, written in `tools/ai/solutions_ai.py` (`python3 tools/ai/solutions_ai.py` writes them in; `--check` lists any Solution without one). State of Nations, the homepage and every blueprint show it after What Perfect Nations advises. The playbook shows each standard's `ai`, written from its internal `si` note. Each Capital Architecture family carries `ai` (With AI). The homepage has a slim band, Now possible (`pages/home-now-possible.html`), before the Solutions; Governance first reads 01 Good governance, 02 Great local leadership, 03 Innovative financing for development, 04 AI that proves every result, and the Perfect Nations Cup's second test is "Tracked by AI to every beneficiary". Perfect Capita says AI keeps Coverage and the Gap current.
- **The checks.** `tools/check_page.py` and `tools/no_si.py --check` allow the words super intelligence only inside an element with the class `pn-vision`, and never the abbreviation SI. `advises` stays the finance alone. Everything else in the rule below still holds.

## Nothing on the site names super intelligence or a Steward (Preeti Sinha, Founder, 16 November 2026; AI after the finance from 24 November 2026, above)

"remove all reference to Super intelligence and SI from perfectnations.com. in the about section - just profile me. keep the stewards internally for processing at claude but remove the profiles of all stewards from all visible pages of perfectnations.com. I am going to single-handedly run perfect nations."

- **No super intelligence, no SI.** No page, data text or Solution says "super intelligence", "SI" or "SI Researcher". A Solution's `advises` is the finance Perfect Nations advises, with no sentence about technology. The Mission: "Perfect Nations co-designs, with every nation, the innovative financing for development (FfD) that secures seven basic standards of living for all." The internal `si` notes of a deal or a playbook standard stay in the data and are never shown.
- **No Steward on any page (30 November 2026).** The Stewards keep working behind the site (the data files, the Newswires, the reviews), but the site names none. Preeti Sinha, Founder, 30 Nov 2026: replace the Nation Stewards with the seal of the logo and "Perfect Nations Intelligence". Each blueprint (v15.4, formal v16.4) shows, above the Newswire, the seal of the logo with "Perfect Nations Intelligence", "Every figure sourced and audited", How we research (the About page, `#ab-intelligence`) and the date; no portrait, no name and no "character created by" line. The Contact page says every letter is read in full by Perfect Nations. `tools/check_page.py` now refuses any Steward in the copy, with no exception. A dispatch with `author` "steward" or "nia", and every Deal Note from State of Nations, is signed **Perfect Nations Intelligence** on the page; one with `author` "preeti" is signed by Preeti Sinha, Founder. The short Deal Notes (kind "note") show on the Newswire, not among the Solutions. The `steward` field of each nation file and `steward_photo` in `tools/nation/<slug>.json` stay, unused on the page, for the rotation only.
- **Three guards.** `python3 tools/no_si.py --check` lists any mention left in the data and the pages (`--fix` removes such sentences from the data and the content sources); `tools/check_page.py` refuses a page whose copy names super intelligence, SI or a Steward; and the blueprint, State of Nations and homepage Solutions scripts drop any such sentence a data file carries before it is shown.

## Who may publish a dispatch

- `author: "nia"`: written by the Barbados Steward, audited, and committed straight to main; shown signed Perfect Nations.
- `author: "steward"`: written by the Steward of that nation, audited, and committed straight to main; shown signed Perfect Nations.
- `author: "preeti"`: signed by Preeti Sinha, Founder. Proposed only as a pull request; it goes live when she merges it. Never committed to main directly.

## The one deal database (from 17 December 2026)

Preeti Sinha, President and CEO, 17 December 2026: "Go ahead with all your recommendations". Every deal lives in the
deal database of the Perfect Nations app (Supabase): the blueprint registers (synced from `data/<nation>.json`), IFC,
DFC and INDIGO. The website reads its numbers from there, never from a copy in this repository.

- **The snapshot.** Every 15 minutes `.github/workflows/site-snapshot.yml` asks the database for `public.site_snapshot()`
  (counts only, never a deal line) and `tools/site_snapshot.py` writes `site/counts.json`, `site/league.json` and
  `site/nations.json` to the branch **site-data**, never to main. A snapshot is refused if the total falls by more than
  2 percent; the last one stays.
- **The pages.** The homepage platform band, the deal tape, the About page, the League Tables, the Funder Profiles, the
  BASE pages, the Enablers, the Capital Architecture record and each blueprint's Design Studio ("N more deals for ...")
  are built with the snapshot (`tools/site_data.py`, `load()`) and read it again after they load (`LOADER_JS`). If it
  cannot be read, the numbers built into the page stay. Visitors never ask the database.
- **One way of counting.** A deal is counted once: an IFC record of a deal already on a register (the line cites the
  IFC project) is kept apart and not counted; a regional deal listed under several nations counts once in totals.
  Amounts are never added or converted. BASE standards follow one rule for every source: the deal's words first, then
  the sector its source gives; a loan to a bank or fund is Livelihood only when it is for small businesses,
  microfinance, farmers, women or housing, else an Enabler (trade and business finance).
- **Standard fields.** Every deal carries `instrument_std`, `capital_std`, `date_std` (year-month) and `source_ref`
  (IFC 51362, World Bank P512345, GCF FP061 ..., or PN-<key>), filled in the database every 15 minutes.
- **Verified.** A deal checked against its primary source carries `verified_on`, `verified_by` and `verified_note`
  (kept in `private.deal_verifications`); the mark lapses by itself when the line changes.
- **Members only.** The full list of deals is open to members in the app; the website shows counts, rankings and the
  deals already public on the blueprints.
- **Retired.** `data/deals.json` (a copy of the registers, last built 29 November 2026) is gone;
  `tools/deals_index.py` stays as the library that reads the registers.
- **The wire is in the same database (step 2, 17 December 2026).** Preeti Sinha: "I want only one database from which
  even the state of nations pulls ... a category called regional or global in addition to the nations". The
  Correspondent still writes the wire in `data/state-of-nations.json`, as the Nation Stewards write the registers, and
  `private.sync_wire()` (run on every change to main) marks each entry on the deal the database already holds: the same
  address, a match checked by hand (`private.wire_same`), or the same nation and month with a closely similar
  description. An entry with no match becomes a deal of its own (source `wire`); a second entry for the same deal stays
  on the wire and is counted once. `public.capital_wire` (the app's wire) is rebuilt from the marked deals, and
  `public.site_wire()` gives the website its copy: `site/wire.json` on the branch site-data, read by State of Nations.
- **Regional and Global.** A deal belongs to one nation (`scope` nation), to one region with no single nation
  (`scope` regional, `region` africa, americas, asia, europe, middle-east or oceania) or to no single region (`scope`
  global), such as a fund that invests across emerging markets. They count once in the totals, appear in the app as
  "Regional · Africa" or "Global", and are found with the Regional and Global filters ('scope:regional',
  'scope:global'). Deals that Perfect Nations research adds directly to the database carry source `research`.

## Pages (the code of each page)

`pages/` holds the full code of each page that is served live, and `pages/manifest.json` lists them by the id of their root element (for example `pn-bp-barbados`). The **Perfect Nations Live Pages** WordPress plugin reads the manifest and serves each file in place of the Custom HTML widget pasted in Elementor, so a page changes without copying and pasting. The plugin keeps each file for ten minutes and keeps the last good copy if GitHub cannot be reached; with nothing fetched, the pasted code shows.

- Merging into main publishes a page within about ten minutes (or at once with Settings > Perfect Nations Live > Refresh now).
- Every change to `pages/` goes through a pull request titled "For approval: [page] vX.Y, [what changed]"; the Steward-General approves by merging. Stewards never commit to `pages/` on main.
- Each file must keep its root id, stay plain ASCII, keep its CSS scoped to its root id, and pass `node --check` on every script block.
- To add a page: put its file in `pages/`, add its root id to the manifest, and paste the same code once into the page's Custom HTML widget (the paste is the fallback).
- Check any page file with `python3 tools/check_page.py pages/<file>.html` (ASCII, CSS, scripts, tags, ids, copy).

## The Blueprints page (from 6 November 2026)

perfectnations.com/blueprints/ is one file, `pages/blueprints.html` (root `pn-blueprints`), kept by the Blueprints Steward.

- **Built, never edited by hand.** `python3 tools/build_blueprints.py` joins `pages/nations-menu.html`, `pages/home-rule.html` (the gold line) and `pages/blueprints-atlas.html` (the page itself: style, markup and script). It draws the golden map from the world outlines in `pages/home-hero.html`, so the homepage planet and the map share one source.
- **A new blueprint needs no new build.** On every visit the page reads `pages/manifest.json`: a blueprint merged there (its `pn-bp-<slug>` key) turns gold on the map, joins the tiles, the counts, the region tabs and the atlas at once. If it is not yet in `data/blueprints.json`, the page reads `data/<slug>.json` for its tile.
- **`data/blueprints.json`** is the live index of open blueprints: for each, `slug`, `name`, `region`, `url`, `steward` (from `steward.name`) and `figure` (the first sourced monetary figure of the hero, else its first figure: `value`, `label`, `money`). It mirrors the nation files and adds no fact of its own. Rebuild it with `python3 tools/build_blueprints.py --index`; it is data, so it may go straight to main.
- **Page changes** (design, words, a rebuilt fallback) go through a pull request "For approval: Blueprints page vX.Y, ...", with the `pn-blueprints` version raised in the manifest.

## The 50 States page (from 10 November 2026)

perfectnations.com/50-states/ is one file, `pages/us-states.html` (root `pn-us`): the section for the 50 states of the United States, where state blueprints will open. It is in the header (Where we work, after Blueprints of Nations), in the footer and in the header search (each state by name).

- **Built, never edited by hand.** `python3 tools/build_us_states.py` builds the page from `data/us-states.json` (the figures), `tools/us/template.html`, `tools/us/style.css` and `tools/us/script.js` (the design and words), the gold line in `pages/home-rule.html` and the cup, laurels and stars of the logo kit. The map is drawn at build time from `tools/us/states-albers-10m.json` (us-atlas 3, ISC licence: Census Bureau cartographic boundaries, Albers USA with Alaska and Hawaii inset), so the page loads no map file and no library.
- **`data/us-states.json`**: for each state `slug`, `name`, `abbr`, `fips`, `region` (Census region), `population` (Census Bureau, Vintage 2025, 1 July 2025), `gdp_musd` (BEA, current-dollar GDP 2025, millions) and `poverty` (ACS 2025 1-year, table B17001: `below`, `moe`, `universe`, `share`); the United States totals; the three sources. Rebuilt with `python3 tools/build_us_states.py --data` from the official downloads in `data/us/raw/` (see its README); it adds no figure of its own.
- **A state blueprint needs no new build of this page.** On every visit the page reads `pages/manifest.json`: a key `pn-us-<slug>` (for example `pn-us-texas`) with a perfectnations.com `url` turns that state bright gold on the map and in the list, and its card and row link to that url. The header search does the same.
- **Addresses:** `/50-states/?state=<slug>` (or `#<slug>`) opens the page with that state's card on the map. "Ask for it" goes to `/contact/?about=blueprint&country=<State>`.
- **Checks and previews:** `python3 tools/check_page.py pages/us-states.html`, then `python3 tools/preview_page.py pages/us-states.html --out <folder> --fonts <folder holding node_modules/@fontsource>`.
- **Every change** goes through a pull request "For approval: The 50 States vX.Y, ...", with `pn-us` raised in the manifest. A yearly refresh of the figures (new Census and BEA releases) is a page change: download, `--data`, build, pull request.

## State blueprints (from 10 November 2026; first: New York)

Each state blueprint is one file, `pages/us-<slug>.html` (root `pn-us-<slug>`), at perfectnations.com/50-states/<slug>/. The first is New York (`pages/us-new-york.html`).

- **Built, never edited by hand:** `python3 tools/build_us_state.py <slug>` from `data/us/states/<slug>.json` (words, the figures found on official pages with their source ids, the sources), `data/us-states.json` (population, GDP, poverty), the official downloads in `data/us/raw/<slug>/` (ACS health insurance B27001, ACS county poverty B17001 with county names, NAEP 2024 reading, USDA ERR-358 table 4), and the design in `tools/us/state/` (style.css and script.js, scoped to `#ROOT`, which becomes the page root). The state and its counties are drawn at build time from `tools/us/counties-albers-10m.json` (us-atlas 3, ISC).
- **Figures written `computed:<name>`** in the blueprint file are filled from those official files (for example `computed:reading` from the NAEP Data Service). Nothing is estimated; a standard with no primary state figure is shown as "Not yet measured".
- **Bands:** the gold state (Earthrise); 01 Assets (ivory); 02 the seven standards and the county poverty map (paper); 03 Solutions in order: the challenge and what Perfect Nations advises (ivory); 04 Capital already committed (paper); the gold line; Work with us and Sources (ivory).
- **Going live:** the manifest key `pn-us-<slug>` with its `url` turns the state bright gold on /50-states/ and in the header search, with "Open the blueprint". Its WordPress page (a child of /50-states/, page 17760) holds one Custom HTML block with `<div id="pn-us-<slug>">` and a fallback line, and must be published when the pull request is merged.
- **A new state:** download its files into `data/us/raw/<slug>/`, write `data/us/states/<slug>.json`, build, check, preview, pull request.

## The Capital Architecture page (from 7 November 2026)

perfectnations.com/capital-architecture/ is one file, `pages/capital-architecture.html` (root `pn-arch`, page 8549), kept by the Capital Architecture Steward.

- **Built, never edited by hand.** `python3 tools/build_capital.py` builds the page from `data/capital-architecture.json` (the words and figures), `tools/capital/style.css` and `tools/capital/script.js` (the design), the gold line in `pages/home-rule.html` and the laurels of the logo in `pages/home-logo-kit.html`. Previews: `python3 tools/preview_capital.py`.
- **`data/capital-architecture.json`**: `hero` (words may carry `{n}`, all instruments, and `{n_used}`, those already in use); `five` (the five instruments we lead with, also read by the homepage and About: `name`, `headline`, `where`, `year`, `figure`, `label`, `source`, `url`, `nation`, `image`, `alt`); `index.families` (13 families since v6.0, from sovereign bonds to grants, each with `name`, `short`, `line` and `items`: `name`, `headline` (one line, at most about ten words), `how` (one sentence), `where`, `year`, `figure` (shown in gold, sourced money or a sourced result only), `label`, `source`, `url` (the primary source, https), `nation` (the slug of an open blueprint, or empty)); `record`; `close`.
- **The record is live.** `record` counts every line of `capital.register` across the open blueprints (counts, never sums) and lists each nation with its count and first register line. The build recounts it; `python3 tools/build_capital.py --record` refreshes only the record, which is data and may go straight to main. The page reads it on every visit.
- **Page changes** (an instrument added or reworded, a new landmark, design) go through a pull request "For approval: Capital Architecture vX.Y, ...", with the `pn-arch` version raised in the manifest.
- **Who finances the Living Line** (`funders`, v6.4 from 24 November 2026): fifteen sources of capital in three `families` (public development capital; private and institutional capital; catalytic and community capital). Each item: `id`, `family`, `name` (the kind of capital), `kind` (who holds it), optional `names`, `figure`, `label`, `short` (a few words shown beside the figure in the For Funders marquee), `source`, `url` (primary, https). Named for reference only; the figures measure different things and are never added together. The For Funders page reads the same list, so a change here changes both pages.

## The For Funders page and the deal pipeline (from 21 November 2026; v2.0 from 24 November 2026)

perfectnations.com/for-funders/ is one file, `pages/for-funders.html` (root `pn-fund`), kept by the Capital Architecture Steward.

- **Built, never edited by hand.** `python3 tools/build_funders.py` builds it from `data/for-funders.json` (the words and the Matches), `data/deal-pipeline.json`, `data/capital-architecture.json` (the figures and the fifteen sources), `data/ticker.json` (the Capital Wire tape) and `tools/funders/` (style and script).
- **The deal pipeline is stored in `data/deal-pipeline.json`.** `python3 tools/build_pipeline.py` writes it from every Solution of State of Nations (`dispatches`, kind "design"), each blueprint's lead Solution (`data/solutions-by-nation.json`) and the three more Solutions of every blueprint (`data/more-solutions.json`). One line per Solution: `id`, `kind` (solution, lead or more), `nation`, `slug`, `region`, `standard`, `finance` (Development banks, Private investors, Corporate partners, or none for a lead Solution), `title`, `challenge`, `advises`, `instrument`, `proof`, `source`, `url`; `count` holds the totals and the standard-by-funder matrix. It adds no fact. Every line is at the stage "Designed": it becomes a mandate only when the nation asks. Rebuild it whenever the Solutions change, then rebuild the page. The page loads the file live (raw.githubusercontent.com, then jsDelivr) on the first tap, so new Solutions appear without a page change once the file is rebuilt.
- **Match of the week is announced on this page**, in `data/for-funders.json` `match.items`: `no`, `week` (the Monday, YYYY-MM-DD), `solution` (a Solution number of State of Nations), `funder` (the kind of funder that fits), `networks` (ids from the fifteen sources) and `why` (one or two sentences, no new figures). The page shows the Match whose week has begun, newest first, with every earlier Match a tap away. A new Match goes through a pull request "For approval: Match of the week No. NN", and the same Match leads the State of Nations newsletter of that week.
- **Page changes** go through a pull request "For approval: For Funders vX.Y, ...", with the `pn-fund` version raised in the manifest.

## The Art of Nations page (from 7 November 2026)

perfectnations.com/art-of-nations/ (page 16839; the old address /perfect-nations-gallery/ leads to it) is one file, `pages/art-of-nations.html` (root `pn-art`), kept by the Art of Nations Steward. Its Elementor widget already contains `pn-art`, so the plugin serves the file in its place; nothing is pasted. The old two-part widget (v3.0, roots `pn-art` and `pn-gal`) is archived at `archive/elementor/gallery-16839-before-one-file-2026-11-07.json`.

- **Built, never edited by hand.** `python3 tools/build_art.py` reads `art/catalogue.json` (the paintings and books: words, nation colours, images, enquiry links) and `art/art-of-nations.template.html` (style, markup, script) and writes the page. The build refuses straight apostrophes, contractions, image URLs outside the Media Library, copies wider than 768 px in `images`, and any non-ASCII character.
- **A new painting** is one new entry in `paintings` (newest last): the hero, the wall, the count ("5 of 195 nations painted"), the 195 dots and the viewer all follow.
- **The artist.** Every work names its artist (`artist`, today Preeti Sinha on every work): on the card, in the hero caption and in the viewer.
- **Origins** (`origins`) are the artist’s founding works, shown whole before the nation portraits and not counted among the 195. The first is *Botanical Origins* by Preeti Sinha (acrylic on canvas, 12 × 16 in, 2026, not for sale), the garden painting the series grew from (Media Library 17752). Nation portraits (`portraits`, from 11 Nov 2026) are the colours edition `pn-portrait-<slug>` in the Media Library: each needs `slug`, `nation`, `alt`, `images` (300, 600, 768), `zoom` (1024) and `blueprint`; they are not for sale and show no Enquire. The credit reads Perfect Nations, with the artist in small print. A work whose `status` is "Not for sale" or "Sold" shows that status and no Enquire.
- **Images** are the copies WordPress makes (300, 600 and 768 px under `images`; `zoom` is the copy the viewer opens). Check each one exists in the Media Library first.
- **A philosophy page, with no price (v7.0, 17 Nov 2026, the Steward-General).** The page sets out the philosophy of Art of Nations, in the manner of the art programmes of the great financial houses: Our philosophy (four tenets), The collection (shown without price or Buy), the books, and Our commitment. Every work is acquired in the Art of Nations Gallery (`shop`, gallery.perfectnations.com): a work with a `buy_url` opens its gallery page from the viewer ("Acquire in the gallery"). Every conversation goes to the Contact page (artists `?about=artist`, nations and institutions `?about=portrait`, books Reserve a copy). Prices live only in the gallery: the build refuses a price field in the catalogue and any amount of money on the page. **The books are out for now (v7.1, 24 Nov 2026, the Steward-General):** with `show_books` false in the catalogue, the build leaves out the books band (between the `<!-- BOOKS -->` markers in the template) and the Contact page hides its book topic; set `show_books` to true to bring them back.
- **Checks and previews:** `python3 tools/check_page.py pages/art-of-nations.html art/art-of-nations.template.html`, then `python3 tools/preview_art.py` (laptop 1440 x 900, phone 390 x 844; screenshots in /tmp/pn-preview).
- **Every change** goes through a pull request "For approval: Art of Nations vX.Y, ...", with `pn-art` raised in the manifest.

## The About page (from 7 November 2026)

perfectnations.com/about/ is one file, `pages/about.html` (root `pn-about`), kept by the About Steward.

- **Edited by hand, except the GENERATED blocks.** `python3 tools/build_about.py` refreshes them: the homepage parts with the gold line's style (`pages/home-rule.html`). Run it whenever a homepage part changes. It refuses a page whose copy names a Steward or super intelligence.
- **The bands, in order (v13.1, 21 Nov 2026: the page profiles Preeti Sinha alone; the detailed Assets, Capital and Solutions sections removed):** the logo, "Perfect Nations is a new-age sovereign advisory firm, founded and led by Preeti Sinha.", the Vision and the Mission (in the body type); the gold line; the Founder's Vision; the Founder with the record and Education in one band; the gold line; Governance first and the Perfect Nations Cup; What we do (without its closing seal row, as on the homepage; its three tiles open the Sovereign Assets, Capital Architecture and Perfect Capita pages) (homepage parts, written in by `tools/build_about.py`, at the page's own title size and section spacing); the gold line; the close (`pages/home-pledge.html`). There is no Council of Stewards. The build wraps a part's script in `<!-- //-->` when the WordPress formatter could change it.
- **Checks and previews:** `python3 tools/check_page.py pages/about.html`, then `python3 tools/preview_page.py pages/about.html --out <folder> --fonts <node_modules/@fontsource>`.
- **Every change** goes through a pull request "For approval: About vX.Y, ...", with `pn-about` raised in the manifest.

## The Contact page (from 7 November 2026)

perfectnations.com/contact/ (page 12711) is one file, `pages/contact.html` (root `pn-contact`), kept by the Contact Steward. Its Elementor Custom HTML widget (v5.1) already contains `pn-contact`, so the plugin serves the file in its place; the paste stays as the fallback.

- **Edited by hand**, except two blocks that `python3 tools/build_contact.py` writes: the gold line's style (from `pages/home-rule.html`; the line sits under the letterhead), and a JSON block with the open blueprints (from `pages/manifest.json`), the paintings and books (from `art/catalogue.json`) and, since v6.2 (10 Nov 2026), every published Solution (the "design" entries of `data/state-of-nations.json`) for "Discuss a Solution". Run the build whenever a blueprint or a Solution is published, or a painting or book is added.
- **Every button on the site lands here with its intent**: `?about=studio` or `briefing` (The Nation Briefing), `lab` (The Blueprint Lab), `commission` or `sovereign` (The Sovereign Mandate), `original-<nation>` (a painting), `perfect-<nation>-book` (a book), `solution-<number>` or `?solution=<number>` (Discuss a Solution, that Solution), `gallery`, `speaking`; `?topic=nominate-self`, `guest`, `nominate`, `story`, `enterprise`, `codesigner`; `?nation=<slug>` (an open blueprint opens "Share a vision or story", any other nation "Ask for a blueprint"); `?country=<Name>`.
- **Sending** opens the visitor's own email to contact@perfectnations.com, with Gmail, Outlook and Copy as fallbacks. Nothing is stored on the site.
- **Checks and previews:** `python3 tools/check_page.py pages/contact.html`, then `python3 tools/preview_page.py pages/contact.html --out <folder> --fonts <folder holding node_modules/@fontsource>`.
- **Every change** goes through a pull request "For approval: Contact vX.Y, ...", with `pn-contact` raised in the manifest.

## The State of Nations page (from 7 November 2026; v8.0 from 9 November 2026)

perfectnations.com/state-of-nations/ (page 15051) is one file, `pages/state-of-nations.html` (root `pn-son`), kept by the State of Nations Steward. From v11.1 (30 Nov 2026) its Solutions are Perfect Nations Concepts (above); the description below of the Solutions band is history. The page's one Elementor Custom HTML widget already contains `pn-son`, so the plugin serves the file in its place.

The page is about the Solutions Perfect Nations designs: one for each open blueprint nation, to end extreme poverty and secure the seven basic standards of living, through innovative finance. Bands: the hero (Earthrise); the Solutions (ivory), with a search by nation and filters by standard; the gold line; the Deal Notes, the wire and the close (Earthrise Depth).

- **Built, never edited by hand.** Edit `src/state-of-nations.html` (style, markup, script), then run `python3 tools/build_state_of_nations.py`. It fills the slots from `data/state-of-nations.json`, `data/solutions-by-nation.json` and the gold line in `pages/home-rule.html`, and refuses any non-ASCII character. Check with `python3 tools/check_page.py pages/state-of-nations.html`; previews with `python3 tools/preview_page.py pages/state-of-nations.html`.
- **A Solution opens on the page** (link `/state-of-nations/#solution-NN`): the idea, The challenge with its source, What Perfect Nations advises, How it works (01 Assets, 02 Capital, 03 Solutions), the deal that proves it, the first move, where the nation stands on the seven standards (from `data/solutions-by-nation.json`) and the instrument already at work. A Deal Note opens at `#deal-NN`; old `#dispatch-NN` links open the Deal Note of that number.
- **The playbook** (for each of the seven standards: the instrument, the deal that proved it and what Perfect Nations advises) lives in `PLAYBOOK` in the build script and is published in `data/solutions-by-nation.json`; a blueprint shows it only for a nation without a designed Solution. Five proofs are read from `data/capital-architecture.json` by instrument id; Food and Health carry their own primary source. Changing it is a page change.
- **`data/solutions-by-nation.json`** mirrors the nation files and adds no fact: for each open blueprint, the standard furthest from reach (`coverage.set_by`), the gap and its sentence with the source of that standard, the seven standards as published on the blueprint, the instrument already at work on that standard, the nation's designed Solution (`solutions`, `design`: no, title, idea, advice, url). Rebuild it with `python3 tools/build_state_of_nations.py --data`; it is data, so it may go straight to main. The Correspondent rebuilds it after every watch.
- **It updates itself.** On every visit the page reads both files; a Solution, Deal Note or wire item merged into `data/state-of-nations.json` shows at once. If a file cannot be read, the copy built into the page shows.
- **Page changes** go through a pull request "For approval: State of Nations vX.Y, ...", with `pn-son` raised in the manifest.

## Perfect Nations Concepts (from 30 November 2026)

Preeti Sinha, Founder, 30 Nov 2026: "solutions are deal ideas proposed by Perfect Nations. For them to have any merit someone will have to implement them." The designed Solutions leave the Data Room. The ones she approves are published, free to everyone, as **Perfect Nations Concepts**: ideas Perfect Nations proposes, not yet in place.

- **The label** on each is "A Perfect Nations Concept", and the line under it reads "Open to any nation or financier to take forward. Not investment advice." Each has five parts: The challenge (with its source), What Perfect Nations proposes, Who could take it forward, The first step and The deal that shows it can work.
- **Where it stands:** Concept, then Taken up, then In place. "Taken up" and "In place" need `step` (date, text, source, url): what a nation or financier did, from a primary source. Once a Concept is in place, it becomes a proven Solution on its BASE page.
- **The data.** A Concept is a designed Solution in `data/state-of-nations.json` ("dispatches", kind "design") with a `concept` block: `no` (its own series), `approved` (YYYY-MM-DD), `status`, `step`, and its own words (`standfirst`, `challenge`, `proposes`, `who`, `first`, `figure`, `caption`, `proof`, `sources`); a word left out is read from the Solution. `python3 tools/concepts.py` lists and checks them; every build stops on a broken one.
- **Approval.** A Concept is added only through a pull request "For approval: Concept No. NN"; it goes live when Preeti Sinha merges it. Every other designed Solution, and every card in `data/more-solutions.json`, stays a draft and is not shown on State of Nations or the formal blueprints. This repository is public, so the drafts can still be read on GitHub.
- **Where Concepts show:** the Concepts column of State of Nations (v11.1; `#concept-NN` opens one, `#concepts-<standard>` filters, an old `#solution-NN` opens its Concept), Concepts for <Nation> on the formal blueprints (v16.3; no band when the nation has none), one line under the proven Solutions of each BASE page (v1.3), and the Observer Portal on Membership (v1.5). The Data Room keeps three rooms: capital already committed, the Living Line and the asset ledger.
- **One a week:** a new Concept every Monday, in the State of Nations newsletter.
- **Still to change:** the 194 blueprints on the v15 design still show their designed Solutions until they move to the formal design.

## The three mandates for a nation (from 24 November 2026; first: Barbados)

What a nation receives from the ReDesign Studio, one page each, as an illustration (Preeti Sinha, Founder, 24 Nov 2026: "What is the specific product a Nation Briefing, A Blueprint Lab and A Sovereign Mandate would look like. Do all three for Barbados and publish them."):

- **The Nation Briefing** (Mandate I, three hours): the answer first, then 01 Assets, 02 Perfect Capita (the seven standards, the cost a person a year and the Gap by standard), 03 Capital architecture (four instruments, each proved by a deal the nation has done, each with what AI makes possible), 04 Launch (the path to market for the lead Solution), the session and what the nation receives. You leave with the Gap, named and sized.
- **The Blueprint Lab** (Mandate II, three days): before the Lab (the data room, read first by AI); Day 1, the asset ledger tested against the ministries' own data; Day 2, each standard costed in national prices, settling the open questions of the Measurer's audit; Day 3, one structure drawn (the lead Solution as a flow, with AI checking every step); the draft term sheet; the partners to approach, in order. You leave with the structure, drawn.
- **The Sovereign Mandate** (Mandate III, end to end, led by the Founder): the four workstreams, the phases (each closing on a decision by Government), the structure, the indicative term sheet, the five jobs AI does, governance (the two tests of the Perfect Nations Cup and the disclosure rule on fees) and what the nation receives. You leave with a structure ready for market.
- **Rules.** Each page says it was not commissioned by the nation's government and that no terms have been agreed. No prices: "Scope and fees are agreed in writing before any work begins." No size or price of a deal is assumed. Every figure is from the nation's blueprint, its Living Line pricing (`floors/`) or a primary source linked beside it. Innovative finance first, then AI; super intelligence only in the vision line (`pn-vision`).
- **Built, never edited by hand.** `python3 tools/build_mandates.py <slug>` writes `pages/mandate-briefing-<slug>.html`, `-lab-` and `-sovereign-` (roots `pn-md-<kind>-<slug>`) from `tools/mandates/style.css` and the nation's words in `tools/mandates/<slug>-briefing.html`, `-lab.html` and `-sovereign.html`. `--standalone DIR` also writes whole pages for sharing outside the site.
- **On the site:** perfectnations.com/blueprints/<slug>/nation-briefing/, /blueprint-lab/ and /sovereign-mandate/, each a WordPress page with one Custom HTML widget holding its root id (the plugin serves the file).
- **Kenya** (v2.3, 25 November 2026): the three pages for Kenya, built from `tools/mandates/kenya-*.html` with the figures of `floors/kenya.md` (priced and audited 25 November 2026: Perfect Capita $722 a person a year; the Gap up to $29 billion a year, 21.3% of GDP; education, at 21, sets the line). Locked like Barbados. Addresses: perfectnations.com/blueprints/kenya/nation-briefing/, /blueprint-lab/ and /sovereign-mandate/.
- **Shared on request** (v2.2, Preeti Sinha, Founder, 24 November 2026: "I'm not ready to share these for free yet"): for a nation in `LOCKED` in `tools/build_mandates.py` (Barbados), each site page shows only its hero, then what is inside (the name of each band, locked) and Request access, which opens a dialog that writes to contact@perfectnations.com from the visitor's own email (mail app, Gmail, Outlook or Copy). The rest of the mandate is not in the site file. `--standalone DIR` still writes the full pages, to send privately once a request is agreed; `--open` builds the site pages in full when you are ready to publish. This repository is public, so the words in `tools/mandates/` can still be read on GitHub.

## Nations

Each live blueprint reads its own file: `data/<nation>.json` (barbados, kenya, ...). A Steward edits only the file for its own nation.

- Each nation has its own Nation Steward (named in `steward.name`), which reviews its whole blueprint once a week in the Nation Stewards rotation: the hero figures, the register, the record in figures, the Sovereign Assets, the enterprises, the seven standards and the Dispatches. Everything it changes is in the data file and is published automatically after the Auditor; changes to the design or the page code still go through a pull request.
- The Nations Newswire Stewards rotation runs three times a day and keeps every nation's Newswire current, the five nations checked longest ago at each run, with Barbados at least once a day. It also writes the landmark dispatches. A new nation file joins both rotations automatically.
- `checked` records the last Newswire check and `reviewed` the last weekly review (both YYYY-MM-DDTHH:MMZ, UTC). When the Newswire Stewards report a landmark instrument for a nation, they set its `reviewed` to "" so that its Nation Steward reviews the whole page at the next run.
- `stewards/<nation>.md`: each Nation Steward's notes, public like the rest of this repository: the primary source of every figure on the page that has no link of its own (the hero and asset figures), the watch items and the open gaps.
- No limit on the number of Newswire items or dispatches (Steward-General, 6 November 2026). A Newswire item names an instrument, approval, debt operation or investment, with an issuer and terms, verified on the article page, one item per announcement. A dispatch is written only for a landmark: an instrument approved, priced, signed or closed, or a watched item resolved.
- The Correspondent (6:37 am and 6:37 pm) also adds every instrument it verifies for a nation to that nation's `newswire`, and sets that file's `updated`. It never edits `barbados.json` and changes nothing else in a nation file.
- Deal Notes (the `dispatches` in a nation file and `deals` in `data/state-of-nations.json`) share one numbered series across every file in `data/` and `archive/` and every open pull request. The Solutions Perfect Nations designs (`dispatches` in `data/state-of-nations.json`, kind "design") have their own series.
- **Perfect Nations Analysis (State of Nations v12.0, Preeti Sinha, Founder, 3 December 2026: "Yes make the 3 changes").** A long Deal Note (`deals`, kind "deal": the five headings, 400 to 600 words) is a Perfect Nations Analysis and carries `an`, its number in its own series (Analysis No. 1, 2, 3 ...; No. 13 on 30 Nov 2026), beside its Deal Note number `no`. One Analysis a week, on the week's landmark deal, which also leads the Monday newsletter; it may upgrade that deal's short note (kind "note") in place, keeping `no` and `wire`. Only entries with `an` show in the Analysis column; `/state-of-nations/#analysis-N` opens one, and `#deal-NN` still works. "Deal Note" on the site means the short term-sheet notes; their one-line view reads The Perfect Nations view. A Newswire item in a nation file that opens an Analysis carries `dn_an` beside `dn`, so the blueprints say "Analysis No. N".

## The whole blueprint page (from 6 November 2026)

Every nation file also drives the rest of its page. Each part is optional: when it is missing or malformed, the page shows its own code instead. Every `url` is https (an enterprise may also use `mailto:`), and URLs may not contain quotes, brackets or spaces. `money: true` shows the value in gold; use it only for sourced monetary values.

| Field | What it drives on the page |
|---|---|
| `hero.lead` | The sentence under the nation's name |
| `hero.stats` | The three figures in the hero: `value` and `label`. A stat labelled "Instruments and investments on record" always shows the number of register lines |
| `capital.heading` | The heading of the Capital Architecture section |
| `capital.record` | The record in figures: `value`, `money`, `text`, `source` (the link text, for example "IMF, 2024") and `url` |
| `capital.register` | The register, in the order shown; the page shows the first eight and a Show all button for the rest, and builds the filters and counts. Each line: `cat` (govt, humanitarian, multi, regional, bilat, private or impact), `status` (the label shown, for example "Active", "Approved", "Pipeline"), `tone` (the badge style: active, completed, pipeline, advocacy, annual, appeal or granted), `name`, `detail` (the small line under the name), `amount`, `money`, `note`, `text`, `by` (a list of the institutions) and `url` (the primary source) |
| `assets.heading`, `assets.items` | The Sovereign Assets cards: `name`, `figure`, `money`, `label` (the small line under the figure), `text`, `alt` (a description of the picture), `images` (one or more https picture URLs, the first that loads is shown) and `tint` (two colours, for example ["#E07A3A", "#6A2410"], behind the picture) |
| `enterprises.heading`, `enterprises.items` | The enterprise cards: `standard` (one of the seven, or "In preparation"), `name`, `text`, `source` (the link text) and `url`. At least five, with no upper limit: the formal blueprints show them in a rotating carousel. Never remove an enterprise once found (Preeti Sinha, Founder, 3 Dec 2026: "I don't want to archive anyone we've already found in the past"); one that cannot be re-confirmed stays, and is flagged in the Stewards' report. |
| `capital.landmarks` | Formal flagship only (v16.5, Barbados): the nation's record, oldest first, one card each: `year`, `figure` (may be empty), `money` (gold only for money), `title`, `text`, `source` (the link text) and `url` (the primary source). The newest card is the Earthrise one. |
| `symbols` | Formal blueprints (v16.0): the national symbols strip: `kicker`, `title`, `img` (https; Barbados keeps its engravings in `assets/symbols/`, served by jsDelivr), `alt`, `flag` (true for the flag) or `mark` (a short text, for a date). |

## The Data Rooms, every nation (from 6 December 2026)

Preeti Sinha, Founder, 5 and 6 December 2026: every nation has its Data Room by 31 December 2026, priced by one method.

- **Built by** `python3 tools/build_data_room.py <slug> --manifest` from `data/<slug>.json` (capital, coverage, ratings), the PN Pipeline rules and the nation's private input in `.local-dr/<slug>.json`, which git never sees (`.gitignore`). It writes `pages/data-room-<slug>.html` (root `pn-dr-<slug>`), the sealed room `data/vault/dr-<slug>.sealed.json` (members set `dr-<slug>`, opened only by perfectnations.com) and, with `--manifest`, both manifest entries. The private input is never committed in plain form.
- **The Living Line, one method** (`python3 tools/living_line.py <slug> --wb <file>`): the World Bank poverty line for the nation's income group (US$3.00, $4.20 or $8.30 a day, 2021 PPP) in local currency (PPP 2021, carried by the consumer price index, at the official rate), plus public spending per person on education and health. The Gap uses the coverage the blueprint publishes. Barbados and Kenya keep their full national pricing. The figures come from `data/world-bank/indicators.json` (`--repo`), which the workflow `world-bank-data` refreshes from api.worldbank.org/v2 for every nation (by hand, every Monday, and when `tools/fetch_world_bank.py` or `tools/living_line.py` changes).
- **The asset ledger**: the World Bank lines that `tools/living_line.py` adds (land, water, ocean, energy, forest, reserves, people), then the nation's own sources for minerals, energy capacity, the coast and ports, and its institutions.
- **The address**: a new Data Room's manifest key carries `"virtual": true`; the Live Pages plugin 1.8 answers `/blueprints/<slug>/data-room/` itself, with no WordPress page. Barbados keeps its WordPress page. Install plugin 1.8 before merging the first virtual Data Room.
- **The blueprint** shows "Enter the <Nation> Data Room" once `pn-dr-<slug>` is in the manifest: rebuild the nation's blueprint in the same pull request.

## The national blueprint pages (from 7 November 2026)

Every blueprint (perfectnations.com/blueprints/<nation>/, root `pn-bp-<slug>`) is built from one design, so a change is made once and reaches all 195. Page v15.2.

- **Built, never edited by hand.** `python3 tools/build_nations.py` (all open blueprints, or name some) writes `pages/blueprint-<slug>.html` from `tools/nation/style.css`, `tools/nation/script.js`, `tools/nation/globe.js`, the nation's page words in `tools/nation/<slug>.json` (the Letter, the portrait, the people of the nation, the mandates, how Perfect Capita is measured, the sources, the Nation Steward photo, the outline), today's `data/<slug>.json`, and, when present, `data/solutions-by-nation.json` and `data/state-of-nations.json`. `tools/nation/media.json` lists the smaller copies that exist in the Media Library for each picture (used for srcset). Add `--manifest` to raise every built `pn-bp-<slug>` in the manifest.
- **Bands:** the hero (Earthrise: the nation, three figures, the globe); the ReDesign Studio and its three mandates (ivory), straight under the hero; the Letter, Solutions and Writings (Lagoon); a gold line; the Sovereign Assets (Earthrise); Perfect Capita (ivory); Capital Architecture and the Newswire (Lagoon); a gold line; Enterprises and Voices (Earthrise); the close and the sources (Earthrise Depth). On phones the mandates, the Solutions and the assets are swipe rails; the page never scrolls sideways.
- **The three mandates** (v15.2, Preeti Sinha, Founder, 24 November 2026; Project doc `claude/three-mandates.md`): "See the gap. Build one solution. Close every gap." Each mandate has its own outcome, and each prepares the next. The seven stars of the logo replace the depth dots: The Nation Briefing outlines all seven; The Blueprint Lab lights its one standard (the one the page marks furthest from reach, never one already at 100); The Sovereign Mandate lights all seven and lists every standard below 100%. Figures come only from an audited Floor, copied into `mandates.floor` of `tools/nation/<slug>.json` from `floors/<slug>.md` (Barbados today: six standards below 100%, the Gap up to $346 million a year, 4.3% of GDP, and the Gap by standard). Without a Floor nothing is estimated: the Briefing carries no figure and the Sovereign Mandate shows the nation's own published figure for each standard, furthest first, kept current from `data/<slug>.json`. `mandates.audience` says who the mandates are for; `mandates.where` (Bridgetown) names the city of the Lab, otherwise "in-country"; `mandates.counterpart` replaces "government" (Afghanistan: development partners). FfD is named before Perfect Nations Intelligence (our AI); the abbreviation SI stays off the page. Buttons: `contact/?about=briefing`, `lab` and `commission`, each with `&country=`.
- **The globe** is drawn by the page itself (`tools/nation/globe.js`, WebGL, about 9 KB): NASA Blue Marble from the Media Library (`pn-globe-earth-day`, 1536 px on laptops, 1024 px on phones, preloaded) with the nation painted in gold from its outline. No globe.gl or three.js. It pauses off screen, survives a graphics reset, and draws a still Earth without WebGL.
- **Solutions** (the Dispatches before 7 November 2026): near the band the page reads `data/solutions-by-nation.json` (the Solution for the nation: its challenge, the deal and what Perfect Nations advises, the field `advises`; since 9 November 2026 a Solution shows The challenge and What Perfect Nations advises) and `data/state-of-nations.json` (every Solution whose `nation` is this nation, or whose number the nation lists), with the nation file's `dispatches` added; newest first, three on laptops with Show all.
- **Live data** as before: `data/<slug>.json` on load (hero, the seven standards, register, record, assets, enterprises, Newswire). A standard whose `value` is null shows as not scored instead of stopping the update.
- **Checks and previews:** `python3 tools/check_page.py pages/blueprint-*.html`, then `python3 tools/preview_nations.py kenya barbados --libs <folder with globe.gl and three-globe> --fonts <@fontsource folder>` (laptop and phone shots, height, where the ReDesign Studio starts, whether the globe drew, requests and bytes).
- **Every page change** goes through a pull request "For approval: 44 blueprints vX.Y, ...". The Nation Stewards keep changing only `data/<slug>.json`.
- **A new blueprint:** write `tools/nation/<slug>.json` (copy one and change every line), check its pictures in the Media Library and add them to `tools/nation/media.json`, make sure `data/<slug>.json` exists, run the build, add `pn-bp-<slug>` to the manifest.
- **New blueprints in waves (first editions, from 10 November 2026):** the remaining 151 nations arrive in waves of about 20, region by region. Each wave lives in `tools/waves/waveN/`: `wb_raw.txt` (World Bank indicators for the wave, read from the World Bank API), `notes.md` (the research, with every source), `spec_*.py` (each nation's words, record, register, Newswire and assets) and `make_waveN.py`, which writes `data/<slug>.json`, `tools/nation/<slug>.json` and `stewards/<slug>.md` with the seven standards on the strict measures. Then run `python3 tools/build_nations.py <slugs> --manifest` (a new nation joins the manifest), `python3 tools/build_blueprints.py --index` and `python3 tools/build_state_of_nations.py --data`. Use the slug the homepage already uses (`pages/home-hero.html`, for example `gambia`). A first edition has no Nation Portrait, Steward photo or Letter page yet: the Letter stands alone, the Steward shows initials, and each appears once its file exists. Outlines come from Natural Earth 110m (`ne_110m_admin_0_countries.geojson` in the three-globe package); a nation too small for that map gets the gold marker.
- **Full blueprints in waves (from 25 November 2026):** the 151 first editions become full editions, wave by wave, as the 44 are (brief: Project doc `claude/full-blueprints-151.md`). Each wave lives in `tools/waves/fullN/`: `notes.md` (the research, with every source), `spec.py` (the new lines for the record, Capital already committed and the enterprises, amounts filled in on existing lines, and the Open gaps) and `apply.py`, which writes them into `data/<slug>.json` and adds a section to `stewards/<slug>.md`. The full Letters are built, not written by hand: `python3 tools/build_letters.py --manifest` writes `pages/letter-dear-<slug>.html` (root `#pn-letter-<code>`, the design of the 44 hand letters) from the opening and quotation in `tools/nation/<slug>.json`, the paragraph in `tools/letters/words.json` and the standards and assets in `data/<slug>.json`, adds `pn-letter-<code>` to the manifest and sets `letter.url`, so the blueprint shows Read the full letter. The WordPress post (slug `dear-<slug>`, category Letter To The Nations, one Custom HTML block, no email to subscribers) is published after the pull request is merged. A nation keeps `"edition": "first"` in `tools/nation/<slug>.json` until its interim Nation Portrait is in the Media Library and `portrait` is set.

- **The flagship formal blueprint (v16.5, Preeti Sinha, Founder, 3 December 2026; Barbados first).** "Take out the co-designers ... and the redesign studio mandate options ... leave all the attractive elements in there and make it ... extremely attractive to the government of Barbados ... as well as all the funders and investors." A nation in `FLAGSHIP` in `tools/build_nations.py` (also in `FORMAL`) is built in this order: the hero (its figure is the first line of `capital.record`); the leader and National Day band, with the nation's milestone in the middle (`milestone` in `tools/nation/<slug>.json`: `k`, `text`, `source`, `url`, for example "Barbados at 60"); the Newswire; the nation's record (`capital.landmarks`, on one gold line; a swipe rail on phones); the assets; the symbols; the seven stars, with one line that leads with the standards met and almost met, then the one furthest from reach (the price, the method and the Gap stay in the Data Room); Concepts for the nation (v16.6: the challenge and the deal in view, the rest behind Read the full Concept); Already working in the nation; the Data Room with a fourth room, the PN Pipeline (counted by the rules of `tools/build_pn_pipeline.py`), and Government Access (`contact/?about=nations-access`); the <Nation> Blueprint band ("Financing Basic Standards of Living for All.", the Accord until v16.6), which names the gap it convenes on; the Letter with the Nation Portrait; the close. No ReDesign Studio, mandates, Co-designers, What we do or public capital lines.

## The archive

Nothing published is deleted. When a list grows past what its page shows, the oldest entries move, unchanged, to the top of an archive file (a JSON list, newest first), created when first needed:

- `archive/newswire/<nation>.json`: Newswire items beyond the newest eight. Each blueprint (from 6 November 2026) reads it when its Newswire is full and shows an All news button that opens the full list in place.
- `archive/dispatches/<nation>.json`: dispatches beyond the newest six. Their numbers still count in the shared series.

Entries keep the fields they had in the nation file. A URL already in a nation file or its archive is never added again.

## The Sovereign Assets file (from 6 November 2026)

`data/sovereign-assets.json` drives the Sovereign Assets page (perfectnations.com/sovereign-assets/, root id `pn-sov`, page v6.0 and later). Kept by the Sovereign Assets Steward (skill `steward-sovereign-assets`).

| Field | What it drives on the page |
|---|---|
| `ledger` | The three figures in the hero (assets recorded, nations, asset classes) and the count in the full ledger. Counted by `python3 tools/build_sovereign_assets.py --data` from every nation file's `assets.items`; never edited by hand |
| `nations` | The golden planet (one gold light per recorded asset, placed at `lat`, `lon`; a tap or click opens the nation's card with its lead asset, `top`, the first card of its blueprint) and the list of nations, each linking to its blueprint. Counted with the ledger |
| `updated`, `stamp` | "Updated D Month YYYY" in the hero: the day the ledger or the five assets last changed (`stamp` is a short fingerprint of what the last build saw); set by the build |
| `featured` | The five assets, in order. Each: `cls` (one of the eight classes), `figure`, `unit`, `line` (the words under the figure), `name`, `nation`, `flags` (two-letter codes), `text`, `source` (the link text), `url` (the source), `link` (the nation's five assets on its blueprint, `.../#bp-assets`), `image` (the 1536 px copy, or the largest copy there is, with its width in `image_w`) and `image_small` (768 px copy) from the Media Library, and `alt`. Each should be one of the five assets on the nation's blueprint, in step with its Nation Steward |

The page itself is built, never edited by hand: `pages/sovereign-assets-src.html` (the design) and this file make `pages/sovereign-assets.html` through `python3 tools/build_sovereign_assets.py`, which also runs the validation suite. The page reads this file on every visit, so a new nation file or a refreshed figure shows without a pull request; a change to the design goes through a pull request. If the file is missing or malformed, the page shows the figures built into it. Previews: `python3 tools/preview_sovereign_assets.py --all`.

## The Capital Wire file (homepage ticker)

`data/ticker.json` drives the Capital Wire, the moving deal tape under the homepage hero (Section 01b v2.0 and later, root id `pn-tick`). It is a short extract of the wire, about 5 KB, so the homepage never downloads the full State of Nations file. Kept by the Correspondent: rebuilt on every run that changes the wire, and on the first run of each day so items older than 14 days leave the tape. If the file is missing or malformed, the tape shows the deals built into the widget.

From homepage v16.0 (2 Dec 2026, Preeti Sinha, Founder: one count on the homepage, the platform's) the tape and the State of Nations section on the homepage show the deal index count (2,938 deals in 195 nations on 2 Dec 2026), which `tools/build_home.py` writes into `data-count` on `#pn-tick` and `#pn-newswire`. The `count` in this file still drives the tape wherever `data-count` is empty. The live deals of this file also light the homepage planet (`window.pnCwDeals`, the `pncw:deals` event): keep each item's `slug` right so its nation is lit. The homepage's State of Nations section (v16.2) opens each deal's Deal Note: a note is matched when its `wire` in `data/state-of-nations.json` is exactly the ticker item's `url`, so keep the two the same.

```
{
 "page": "ticker",                      // must be exactly this
 "updated": "YYYY-MM-DD",               // the run that last changed the wire
 "edition": "7 am",                     // "7 am" or "7 pm" (New York): the edition of the run
 "count": { "deals": 64, "nations": 44 },  // wire entries in state-of-nations.json; distinct names in their nations lists
 "items": [ ... ]                       // 8 to 12, in the order shown
}
```

**Item**

| field | rule |
|---|---|
| `date`, `type`, `title`, `source`, `url` | copied unchanged from the item's entry in `data/state-of-nations.json`; the url must be on the wire |
| `nation` | the label shown, from the wire entry's `where` |
| `slug` | the nation's slug on the homepage planet (lowercase, hyphens, no "The": `bahamas`, `cote-divoire`, `dr-congo`, `united-states`); "" for a regional item. A slug the planet does not know simply hides "Find on the planet" |
| `figure` | the headline amount as the source states it, compact: `US$5.2bn`, `EUR 4.5bn`, `US$175m`, `FCFA 143bn`, `MAD 1bn`. Never converted, never estimated; an item without a sourced amount does not go on the tape |
| `line` | what it is, 2 to 7 words, sentence case, no figure, no contractions ("External bond", "IDB guarantee turns debt savings into health") |
| `signal` | one of `Record`, `First`, `Oversubscribed`, `Innovative`, or "" (see below) |

**Signals**: `Record` only when the source calls it a record (largest, lowest cost, record demand); `First` only when the source calls it a first (first issue, first in a currency, first of its kind); `Oversubscribed` only when the source reports demand or proceeds above the amount offered or targeted; `Innovative` for debt swaps, guarantees and credit enhancement, catastrophe bonds and parametric cover, forest and nature funds, results-based and outcome finance, carbon and Article 6, and tokenisation.

**Order** (the Steward-General, 23 November 2026: chronological, latest deal first): the newest wire items with a sourced amount, newest first by date; on the same date, largest amount first (rank by the US dollar size the source gives or implies; the figure shown stays in the source's currency). Only items from the last 14 days (30 if fewer than eight qualify). At most 12. A signal labels a deal but no longer sets its place on the tape.

## The State of Nations file

Read on every visit by https://perfectnations.com/state-of-nations/ (page v6.1 and later). Kept by the Correspondent, Steward of the Wire. If the file is missing or malformed, the page shows the copy built into it.

Outline (the comments are notes, not part of the file):

```
{
 "page": "state-of-nations",          // must be exactly this
 "updated": "YYYY-MM-DD",
 "wire": [ ... ],                     // newest first
 "dispatches": [ ... ],               // the Solutions Perfect Nations designs, highest number first
 "deals": [ ... ]                     // the Deal Notes, newest first
}
```

**Wire entry**

| field | rule |
|---|---|
| `date` | YYYY-MM-DD, the date on the article page |
| `source` | publication, as on the source chip after "Via" (for example "Artemis", "Government of Slovenia") |
| `type` | instrument type in sentence case, reusing an existing one where it fits ("Eurobond", "Catastrophe bond") |
| `title` | headline exactly as published, plain text with curly apostrophes, no HTML |
| `url` | canonical https URL, nothing after a `?` |
| `by` | list of writers; empty list for a press release |
| `agency` | wire agency when the story is carried by another outlet (for example "Reuters"), else "" |
| `where` | label shown on the item: the nation, or the region for a regional item ("West Africa") |
| `nations` | list of nations counted on the page; empty for a regional item |
| `region` | one of: Africa, Americas, Asia-Pacific, Europe, Middle East |
| `sovereign` | `true` only for a Nation-led deal for development (Preeti Sinha, 30 Nov 2026): a government, its treasury or its debt office raised or committed the money itself, and the money is earmarked for development: a green, social, sustainability or transition bond, a debt conversion for health, nature or resilience, a named programme or project, a disaster-risk instrument, or a pledge to a development fund. Routine treasury auctions and budget bonds are left out, and so is any deal announced by a development bank, the IMF, a company, a city or a state-owned company. The wire marks each as Nation-led. Since v11.2 the lead story of State of Nations is the latest deal on the wire of any kind; on a day with several deals, a Nation-led deal leads |

**Solution entry** (`dispatches`; the list keeps its name so the homepage and the blueprints keep reading it). From 9 November 2026 each entry is a Solution that Perfect Nations designs, `kind` "design", one for each open blueprint nation.

| field | rule |
|---|---|
| `no` | Solution number, unique among the Solutions; the next is the highest number plus one |
| `kind` | "design" |
| `slug`, `nation`, `blueprint` | the nation exactly as its blueprint names it ("Côte d’Ivoire") and the blueprint url |
| `title`, `kicker`, `date` | the name of the Solution (at most 60 characters), "Perfect Nations Solution", the date it was designed |
| `standfirst` | the idea in one line (at most 160 characters) |
| `standards` | the standards it moves. The first is the standard it is designed for, the one its challenge names (usually the nation's standard furthest from reach): it decides the Solution's filter on State of Nations and shows as a filled chip. The rest follow in the order Food, Water, Shelter, Energy, Education, Health, Livelihood |
| `challenge` | the challenge in one or two sentences (at most 360 characters), with the nation's own sourced figure |
| `advises` | What Perfect Nations advises (at most 520 characters): the finance move, built on what the nation owns; never a sentence about super intelligence (16 Nov 2026). No new figures, no results claimed, and the word "Finance" in place of "pay" |
| `ai` | Now possible with AI (from 24 Nov 2026): what AI makes possible for this Solution, one line of at most 200 characters beginning "AI ", with no figure, no "pay" and no contraction. Written in `tools/ai/solutions_ai.py` and shown after the advice |
| `how` | three lines: 01 Assets (what the nation owns that carries it), 02 Capital (the instrument), 03 Solutions (what changes for citizens) |
| `proof` | the deal that proves it: name, where, year, figure, label, source, url, from `data/capital-architecture.json` or the nation's own record; `own` true for an instrument Perfect Nations designed (Standard Tokens, pending compliance review) |
| `first` | the first move, one sentence |
| `figure`, `caption`, `gap_seen` | the card figure (at most 18 characters, with a digit), its caption (at most 120), and the nation's gap when the Solution was written (a changed gap means the challenge needs a fresh look) |
| `sources` | list of {"label", "url"}, every url https: the source of the challenge, then the proof |
| `more` | superseded on 15 November 2026 by `data/more-solutions.json` (below); still read as a fallback for a nation that file does not cover. Each: `standard`, `title`, `challenge`, `source` {"label", "url"}, `advises` |

**Deal Note entry** (`deals`): a landmark market deal read by Perfect Nations (these were the Solutions before 9 November 2026, and keep their numbers). Fields as before: `no`, `kind` "deal", `slug`, `title`, `kicker`, `date`, `nation`, `standards`, `standfirst`, `challenge`, `advises`, `figure`, `caption`, `url` (the WordPress post) or `body` (paragraphs; a line starting "## " is a heading), `figures`, `kick`, `sources`. A Deal Note opens at `/state-of-nations/#deal-NN`. A new Deal Note takes the next number in `deals`, never a number in `dispatches`.

**Every deal has a Deal Note (v11.3, Preeti Sinha, Founder, 30 Nov 2026: "I would like all of them to be deal notes, with term sheets").** Two kinds share the series in `deals`:
- kind `"note"`: the Deal Note of one wire item. Fields: `no`, `kind` "note", `slug`, `title` (the Perfect Nations headline, in its own words), `kicker` ("Instrument · City"), `date` (the date of the wire item), `nation`, `standards` (may be empty), `standfirst` (the deal in one or two sentences), `figure` and `caption` (the headline amount exactly as the source states it), `terms`, `unstated`, `view` (the Perfect Nations Analysis: two or three sentences on why it matters and where it could work next; no forecast stated as fact, no investment advice), `wire` (the `url` of the wire item it reads, exactly), `sources` (label and https url; the external articles and any primary release).
- kind `"deal"`: the full analysis (the fields above, plus `challenge`, `advises`, `figures`, `body`, `kick`). These fill the **Perfect Nations Analysis** column; `advises` shows under the label "Perfect Nations Analysis". A full Deal Note may also carry `terms`, `unstated` and `wire`.
- `terms`: the term sheet, a list of `[label, value]` pairs, in the order a banker reads them: issuer or borrower, instrument, amount, lenders or guarantor, tranches, tenor and maturity, pricing (coupon, yield, spread), order book, credit support, use of proceeds, reach, dates. Every value is what the sources report, in their own terms; never an estimate, a conversion or a sum. `unstated`: the usual terms the sources do not give (for example "Tenor", "Pricing"); the reader shows them as "Not stated in the sources".
- The page matches a Deal Note to its wire item by `wire`. That wire item then shows the Perfect Nations headline and opens the Deal Note (`#deal-NN`), and its article shows as **External article**: written and owned by its publisher. A wire item without a Deal Note links straight to the article, marked External. The lead story is the Deal Note of the latest deal when it has one.
- The reader shows the term sheet with the line "Terms as reported by the sources below. Not an offer or investment advice. Perfect Nations is not a party to this deal."


Wire items are committed straight to main. Short Deal Notes (kind "note") are also committed straight to main by the Correspondent once the Auditor has checked every term against its source (Preeti Sinha, Founder, 30 Nov 2026: "publish on their own once the auditor checks them"). A new Solution or full Deal Note (kind "deal") is proposed only as a pull request titled "For approval: Solution No. NN" or "For approval: Deal Note No. NN" and goes live when Preeti Sinha, Founder, merges it.

## The three more Solutions for every nation (from 15 November 2026)

Every blueprint shows its lead Solution and, beside it, a deck of up to three more Solutions for the nation, each with its standard, the source of its finance, the name, The challenge (with its source), What Perfect Nations advises and Discuss this Solution. The deck is read from `data/more-solutions.json`, built by `python3 tools/build_more_solutions.py` and kept by the State of Nations Steward.

- **Which standards:** the next gaps after the lead: the lead standard is left out, then the standards are sorted by coverage, lowest first, skipping any not yet measured, any at 98 per cent or more and any without an https source. Up to three; a nation with fewer gaps gets fewer cards (the Holy See has none).
- **Which finance:** every three-card nation has one Solution from each source: `D` development banks (named: the World Bank, the regional development banks, the Council of Europe Development Bank, a national development bank), `P` private investors (impact investors, pension funds, the diaspora, bond buyers) and `C` corporate partners (named by sector only, never a company). The card shows it after the standard, for example "Shelter · Development banks".
- **The challenge** is written by the build from the nation's `guarantees`, with the figure exactly as the blueprint publishes it (`CHALLENGE_OVERRIDE` in the build holds the few that need their own sentence). Its source is the guarantee's source.
- **The words** live in `tools/more/content_NN.py`, one batch of nations each: `CONTENT = {slug: [(finance, title, advises), ...]}` in the order the build chooses the standards (print it with `python3 tools/build_more_solutions.py --brief [slugs]`). Title at most 60 characters, never used twice; `advises` at most 520 characters, the finance move, never naming super intelligence (16 Nov 2026); no figures, never "pay", never "FFD", no contractions, never beginning "Perfect Nations advises". The build refuses anything else.
- **To change one:** edit its batch, run `python3 tools/build_more_solutions.py`, then `python3 tools/build_nations.py <slug> --manifest`, and send both through a pull request "For approval: ...". When a nation's gaps change, run the build with `--brief <slug>` and rewrite the cards it no longer matches.

## The cautious register: authoritarian and Hotspot nations (Preeti Sinha, President and CEO, 19 December 2026)

"Review all the nations that are currently run by dictators or authoritarian regimes ... the language on these blueprints and deals should not be overly complimentary. There should be a cautious tone to these blueprints and the deals." The tone guide and its six decisions were approved the same evening ("Approved"). Project doc: `claude/cautious-tone-guide.md`; the rules are in the Stewards' rulebook (steward-standard, Cautious tone).

- **Which nations.** `data/caution.json` lists 71: any nation the EIU Democracy Index 2025 rates authoritarian, Freedom House (Freedom in the World 2026) rates Not Free, or the Hotspots page lists. Register `governance` (68): the rulers are not freely elected or not accountable. Register `crisis` (Colombia, Nigeria, Ukraine): an elected government in war or emergency; caution about conditions only. `us_sanctions: comprehensive` (Cuba, Iran, North Korea): no advisory offer at all. Refresh it each spring when the two indexes publish, and each month with `data/hotspots.json`.
- **What the build does (blueprint v16.26), for governance nations.** The National Day band shows the date only: no ruler, no photograph, no greeting. The Letter opens "Dear people of <Nation>". The Design Studio panel invites the development partners and investors working in the nation, never its government (no panel under comprehensive sanctions; a `gov_access` line she chose, as for Afghanistan, stays). The Blueprint band has no "I represent the Government" button. Sovereign Assets reads "Perfect Nations records every sovereign asset of <Nation> as it stands today". Voices and Co-designers offer a pen name; no government is said to confirm the estimate.
- **What the Stewards write.** The hero names the Freedom House status and score (or, for a crisis nation, the conflict or emergency); the brief credits the channel that delivers (World Bank, UNICEF, UN-Habitat), never "<Nation> draws grants"; the Blueprint sentence is conditional on independent, monitored channels and on sanctions; no praise of the state, party or leader; no forecast of reform; no blame beyond the sources.
- **The check.** `python3 tools/check_caution.py [slug ...] [--strict]` lists, for each listed nation, what still breaks the rules. The Auditor runs it before any listed nation's page, Deal Note or term sheet goes out.
- **Done so far.** Iran, North Korea and Eritrea (19 Dec 2026). The other 68 follow region by region.

## The head of state and the National Day (on every blueprint from 15 November 2026)

Every blueprint carries a slim band under its hero with one person only, the head of state, with their title, and the nation's National Day. It shows a live count of the days to the National Day, gold from 15 days out and on the day itself. The name and the date link to their primary sources. The band is built by `protocol_band()` in `tools/build_nations.py` from `data/nation-protocol.json`, kept by the Blueprints Steward.

- **`data/nation-protocol.json`:** `nations[slug]` holds:
  - `head_of_state`: `title`, `name`, `portrait` and `source`.
  - `national_day`: `month`, `day`, `name` (the local name), `name_en`, `lang`, `greeting`, `honour` (how the card names the nation, for example "the French Republic") and `source`.
  - `recipients`: the five offices that receive the National Day letters. Each has a `role`, `salutation`, `name`, `title`, `address` lines, `send_by` and `source`, plus `gap` where a source is secondary. The roles are the head of state, the minister of finance, the ambassador in the United States, the consul general (or high commissioner) in New York and the permanent representative to the United Nations.
  - `watch` and `checked`.
- **Every nation (v13.5):** `python3 tools/protocol/all_nations.py` writes the `head_of_state` and `national_day` of the other 194 nations from one table, keeping France and every other field. Heads of state come from the UN Protocol and Liaison Service list (13 November 2026), with English titles and names written without honorifics or ranks; National Days come from the Copenhagen Diplomatic List (26 October 2026), and, where a nation is missing there, from the National Days lists of Sweden, New Zealand, Australia and the Philippines or the nation's own source. `steward_note` records what the Steward watches for each nation (it is never shown). To change a nation, edit its row and rerun the script, then rebuild.
- **Two records for every nation (v13.9):** data/nation-protocol.json keeps `head_of_state` and `head_of_government` for all 195 nations (the Steward-General, 15 November 2026). Where one person holds both offices, `head_of_government` is `{"same_as_head_of_state": true}`. `band` says which office the band on the blueprint shows: `head_of_government` in the 82 nations of `LEADERS` (a monarch or a ceremonial president as head of state), `head_of_state` elsewhere (presidents who lead, rulers who are not elected, one-party states). Both records come from the UN Protocol list and are checked each month, whichever the band shows. To change the office a nation's band shows, move its row between `LEADERS` and `OTHER_HOG` in `tools/protocol/all_nations.py` and rerun it.
- **Special cases:** joint heads of state (Andorra, Nicaragua) list both names in `names` and share one medallion, one pair of initials each. San Marino shows "The Captains Regent" until the Reggenza publishes the names of the pair installed on 1 October. Where no single head of state can be named from a primary source (Afghanistan, Myanmar), `head_of_state.name` is empty and the band shows the National Day alone. Days that move each year (the United Kingdom, Israel) carry `movable: true`, and the Steward sets the next date each year.
- **Portraits:** official portraits only, uploaded to the Media Library by the Steward-General with their credit and licence in the caption, named `pn-hos-<slug>` for the head of state and `pn-hog-<slug>` for the head of government. `PORTRAITS` and `PORTRAITS_HOG` in `tools/protocol/all_nations.py` list those whose credit and licence are known; the band shows the portrait of the office it shows, with the credit under the name ("Photo: …", with the licence linked). The band uses the WordPress "medium" size (about 300 px tall), shown at 88 px on laptops and 72 px on phones and cropped to a circle (`portrait_focus`, for example "50% 15%", moves the crop). Until a portrait is listed the band shows the initials. The Steward never takes photographs of leaders from the web.
- **The head of state changes:** the Steward checks every head of state once a month (on the 1st), and each nation again 15 days before its National Day. On a change, it updates the file and rebuilds that blueprint, opens a pull request "For approval: head of state of [nation]" and notifies the Steward-General.
- **The National Day calendar:**
  - 15 days before: the Steward notifies the Steward-General and checks the five recipients again.
  - 14 days before: it saves the five letters as Gmail drafts for the Steward-General to sign and send.
  - On the day: it notifies her and prepares the posts and the share cards, made with `python3 tools/national_day_card.py <slug> --fonts <folder>`. Each post links to the blueprint.
- **Never automatic:** nothing is sent or posted without the Steward-General.

## The Perfect Capita page

The page is one file, `pages/perfect-capita.html` (root `pn-pcap`), served by the Live Pages plugin. It is kept by the **Perfect Capita Steward**, which owns the page and nothing else.

Since v11.0 (Preeti Sinha, Founder, 3 December 2026) Perfect Capita and BASE are one page: the header (06) and the footer carry Perfect Capita alone, and its BASE section (`#pq-base`) opens each standard's own page (/food/ to /livelihood/) and the Enablers. The word BASE at the start of the strip on those pages leads back to `#pq-base`.

- **Page code** goes through a pull request. Edit `src/perfect-capita.html`, never the built file, then run `python3 tools/build_perfect_capita.py`: it adds the gold line's style (shared with the homepage, `pages/home-rule.html`), writes `pages/perfect-capita.html` and runs the validation suite (`tools/check_page.py`). Raise the version in the source banner and in `pages/manifest.json`, render previews with `python3 tools/preview_page.py pages/perfect-capita.html`, and open "For approval: Perfect Capita vX.Y, [what changed]".
- **Figures** live in `figures/perfect-capita.json`. The page reads it on every visit (raw.githubusercontent.com, then jsDelivr) and fills every element marked `data-pc="path"` with the text at that path, and every `data-pc-href` link with an https url. After the Auditor the Steward commits this file straight to main, like a nation file. If the file is unreadable, is for another page, or breaks the rules below, the page keeps the figures written into it.

| Field | What it drives on the page |
|---|---|
| `page` | Must be `"perfect-capita"` |
| `updated`, `checked` | The last change (YYYY-MM-DD) and the last check (YYYY-MM-DDTHH:MMZ, UTC); not shown |
| `world` | BASE, one tile per standard (The world today until v11.0): exactly seven, in the order Food, Water, Shelter, Energy, Education, Health, Livelihood. Each: `standard`, `value` (for example "2.1"), `unit` ("bn", "m", " in 10"), `text` (one line, starting with the people it counts), `source` (the link text: publisher, year, and the data year) and `url` (the primary source) |
| `nations` | It has been done: exactly five, in the order Thailand, Vietnam, Singapore, Brazil, Rwanda (to change a nation, change the page by pull request). Each: `nation`, `standard`, `figure`, `what`, `source`, `url` |
| `first` | The first nation priced (Barbados), copied from `data/barbados.json` `coverage` and the Measurer's floor: `perfect_capita`, `price`, `coverage`, `set_by`, `gap` and `lead` (two sentences). Never changed here before the Measurer changes them |

Every text is plain, without contractions, under 400 characters; every url https with no quotes, brackets or spaces. The seven world figures overlap and are never added together.
