=== Perfect Nations Live Pages ===
Version: 1.21.1
Requires PHP: 7.4

Serves each Perfect Nations page from the Perfect Nations GitHub repository, so a page updates
without copying and pasting its code.

== Install (once) ==
1. WordPress admin > Plugins > Add New Plugin > Upload Plugin. Choose perfect-nations-live.zip,
   press Install Now, then Activate.
2. Settings > Perfect Nations Live: press Refresh now. The table lists every live page.
3. Open the Perfect Capita page, the homepage, State of Nations and the Barbados blueprint: each
   now shows the version in GitHub. Nothing in Elementor changes.

== Every day after ==
Nothing. A page change merged into GitHub appears within about a minute: GitHub tells the site
(the workflow .github/workflows/site-refresh.yml in the repository), and the site also checks by
itself. Refresh now does it at once.

== Export page code ==
Settings > Perfect Nations Live > Export page code downloads one file with the code of every
Perfect Nations widget on the site. Upload it in the Claude conversation so every blueprint can be
moved into GitHub and updated at once.

== Safety ==
- If GitHub cannot be reached, the last good copy is shown; if there is none, the pasted code.
- Only the repository preetisinha70-PN/perfect-nations is read, and only files listed in
  pages/manifest.json whose code contains the expected root id.
- To see the pasted version while signed in as an administrator, add ?pn-live=off to a page address.
- Turn live pages off: Settings > Perfect Nations Live > Turn live pages off (or deactivate the plugin).
- If Elementor > Settings > Performance > Element Caching is active and a page does not update,
  press Refresh now, or set Element Caching to Inactive.

== Update from 1.0 ==
Plugins > Add New Plugin > Upload Plugin, choose the new perfect-nations-live.zip, press Install Now,
then "Replace current with uploaded". Settings stay as they are.

== Letters from the Contact page (1.5) ==
Send on perfectnations.com/contact/ delivers the letter from the site, by WordPress's own mail, to
contact@perfectnations.com (Art of Nations: gallery@perfectnations.com). Reply-To is the writer, so
Reply answers them. Nothing is kept on the site. If the site cannot send, the page opens the
visitor's own email with the same letter, so no letter is lost.
After installing: Settings > Perfect Nations Live > Send a test letter, then look in that inbox (and
in Spam). If the test is missing or in Spam, install WP Mail SMTP (free) and connect it to the
mailbox of perfectnations.com; the plugin then sends through it with no other change.

== Members-only data (1.6) ==
The full PN Pipeline is no longer public. The build seals it with this site's public key
(data/vault/pn-pipeline.sealed.json); only this site can open it, and it hands it only to signed-in
members on Deal Maker Annual (level 2), Deal Maker Monthly (level 3) or Government Access (level 5),
and to administrators. Annual, Government Access and administrators may also download it.
The site makes its own key pair on first use; the private key never leaves the site.
After installing: Settings > Perfect Nations Live > Members-only data shows the public key and,
for each sealed set, whether it opens on this site.

== The Perfect Nations Design Studio (1.9) ==
The community of Co-Designers runs on BuddyPress (profiles, the Studio feed, a Design Studio for each
nation, private messages, member invitations). A Co-Designer holds the free Paid Memberships Pro level
named in pages/manifest.json under "community" (level 6). Nobody buys it: a person who accepts a
Co-Designer's invitation receives it at once, and with it every members-only set that lists it.
- Only Co-Designers and administrators open the Design Studio's pages, post, join a nation's studio,
  send or receive messages, send invitations or appear among the Co-Designers. Everyone else is sent to
  sign in, or to /membership/.
- Each profile shows who invited the Co-Designer.
- Settings > Perfect Nations Live > Set up the Design Studio adds the profile fields and one Design
  Studio for each published blueprint (for example "Perfect Barbados Design Studio"). Safe to press again.
- /design-studio/?go=studio, messages, invite, profile, nations, or ?go=nation&n=<slug>, opens the
  signed-in Co-Designer's own page.
- Settings: BuddyPress > Options > "Allow registered members to invite people to join this network" on;
  Settings > General > Membership "Anyone can register" off, so invitations are the only way in.

== Changes ==
1.21.1 (23 December 2026) - colours editions only
- The walls, covers and pictures of the Design Studio use the colours edition of each Nation Portrait.
- To install: Plugins > Add New Plugin > Upload Plugin, choose perfect-nations-live.zip, and press
  Replace current with uploaded. Nothing else changes.

1.21.0 (22 December 2026) - Save a blueprint as a PDF
- On every blueprint, Save as PDF takes the place of Save for offline. The reader saves the file to
  the device, a folder, Google Drive or another app. The PDF holds only what the page shows.
- It is made in the reader's browser by assets/app/blueprint-pdf.js in the repository.
- Blueprints saved for offline reading earlier still open offline, and My nations still lists them.

1.20.0 (15 December 2026) - The app's Wire tab and a shorter More
- The third tab of the app's bottom bar reads Wire (State of Nations, the Perfect Nations Wire).
- More is grouped: You (Messages, Events, Your profile; Sign in for a visitor), The platform (League
  Tables, Funder Profiles, Innovator Profiles, Op-Eds, Capital Architecture, Sovereign Assets, Perfect
  Capita, Art of Nations) and a row of small links (Home, Search, About, Contact). The Store leaves More
  while the Art of Nations store is offline.

1.19.0 (15 December 2026) - My nations, offline blueprints and notifications
- The app opens on My nations (/my-nations/, answered by the plugin, no WordPress page): a card for
  each nation followed (its Solution, its standard furthest from reach, its three latest deals on the
  Perfect Nations Wire, its blueprint), a picker of every nation, the notification choices, and the
  blueprints saved for offline reading. A signed-in reader's nations are kept with the account; a
  visitor's on the phone.
- Every blueprint has Follow and Save for offline. The service worker keeps only the blueprints a
  reader saves (the page and what it loaded), and opens them with no connection. It never keeps a
  Studio page.
- Notifications by Web Push, sent by the site itself: no outside service. The key is made on the
  server and its private half never leaves it (RFC 8291 and 8292, PHP's OpenSSL). They tell of:
  a new message (at most one in two minutes), reply, mention, friend request or forum reply in the
  Design Studio (Co-Designers only, in plain words, never the message itself); the morning State of
  Nations issue, from 7:30 am New York; a new Solution for a followed nation (read hourly at most).
  Only the push services of Google, Mozilla, Apple and Microsoft are accepted.
- The app's clock is /?rest_route=/pn-app/v1/tick, called by the pages at most hourly from each phone.
- Activating the plugin refreshes the pages from GitHub and runs Set up the Design Studio (forty
  forums at once, then 25 after each visit), so neither needs the dashboard.
- The plugin header carries its version again (it read 1.15.0 since 1.16).
- Needs Additional CSS v1.13 (section 29).
- The app's manifest is linked at /?rest_route=/pn-app/v1/manifest, an address the coming-soon page
  lets through, so Google can build the Android app; /pn-app.webmanifest still answers.

1.18.0 (15 December 2026) - Perfect Nations as an installable app
- The app's manifest is answered at /pn-app.webmanifest: Perfect Nations, opening on the homepage, the
  whole site in scope, the gold logo on Earthrise as its icon (assets/app/ in the repository), and
  shortcuts to Blueprints, State of Nations and the Design Studio.
- Its service worker is answered at /pn-sw.js: every page comes from the network as before; with no
  connection, a Perfect Nations page says so and offers Try again. No page is ever stored, so nothing
  private from the Design Studio stays on a phone.
- Inside the installed app only, a tab bar at the foot of every page: Home, Blueprints, Solutions
  (State of Nations), Studio and More (Messages, Events, Op-Eds, the other pages, your profile, or
  Sign in). In the app it takes the place of the Studio's phone bar. The website in a browser is
  unchanged.
- On a phone browser, from the second page of a visit, a small card offers the app: Install on
  Android; on an iPhone, Share then Add to Home Screen. Closed, it stays away for 30 days.
- Needs Additional CSS v1.12 (section 28).

1.17.0 (15 December 2026) - The Studio home, in the manner of a social network
- The Studio home (/studio/), for Co-Designers, in three columns on a laptop: on the left, your photo,
  name and Design Points, the Studio menu with icons and unread counts (Messages, Notifications), and
  your Nation Studios; in the middle, the post box ("What are you designing today?") and the feed; on
  the right, upcoming events, People you may know, new Co-Designers and the Design Points leaders.
- On narrower laptops, two columns, with People you may know as a strip above the feed. On a phone,
  one column, the strip, and a bar fixed at the foot of every Studio page: Feed, Studios, Messages,
  Events and You, with unread counts.
- Likes: BuddyPress's Favorite becomes a Like heart with the post's count of likes; "My Favorites"
  reads Liked. The count follows each press of the heart.
- People you may know: Co-Designers who share the most Nation Studios with you and are not yet your
  friends (nor waiting on a request), then the newest Co-Designers, each with Add friend.
- Needs Additional CSS v1.11 (section 27), served by this plugin from the repository.

1.16.0 (15 December 2026) - The community's default settings, and Events Manager's requests closed
- The default settings of the Design Studio's add-ons are set by themselves when an administrator
  opens the dashboard (and by Set up the Design Studio), each once: a setting changed later in its
  own plugin is never set back.
- Live chat (Better Messages): a group chat in every Nation Studio; new private chats between
  friends; a refresh every 5 seconds in an open conversation and every 20 elsewhere; an email for a
  message unread after 15 minutes.
- Badges and points (GamiPress): the points type Design Points, earned 5 for a forum topic (5 a day),
  2 for a reply (20 a day) and 1 for an update (10 a day); the badges First Topic, First Reply,
  Connector (a first friend, either side), Studio Member (joined a Nation Studio) and Founding
  Co-Designer (given by an administrator). The forum parts need GamiPress - bbPress integration and
  the update, Connector and Studio Member need GamiPress - BuddyPress integration; each part is set
  when its integration is active.
- Events (Events Manager): free RSVPs, confirmed at once, for signed-in Co-Designers only (no guest
  bookings, so a booking never opens an account), on New York time. Every Nation Studio has its
  Events tab.
- Events Manager's own requests are refused at init to anyone who is not a Co-Designer: its event,
  location, tag and category searches (some of them open to visitors through admin-ajax.php), its
  bookings and its event and location forms.
- Settings > Perfect Nations Live shows the defaults set, and what still waits for an integration.

1.15.0 (14 December 2026) - Live chat, badges and points, and events, for Co-Designers alone
- Live chat (Better Messages): its REST API (/better-messages/) answers Co-Designers alone, so only
  Co-Designers open, read or send chats.
- Badges and points (GamiPress, with GamiPress - BuddyPress integration): every GamiPress post type,
  each achievement and rank type the site creates, the user earnings and the logs are out of the REST
  API, the site search and the sitemaps; their pages and AJAX are for Co-Designers.
- Events (Events Manager, with its BuddyPress group events): events, locations and recurring events,
  their categories and tags, the events pages, the calendar feeds (events.ics, ?ical=1) and Events
  Manager's AJAX are for Co-Designers, checked first thing at init, before Events Manager answers.
- Settings > Perfect Nations Live shows whether each add-on is on.

1.14.0 (14 December 2026) - Forums in every Nation Studio, and email digests
- With bbPress active, every Nation Studio gets its own forum: one topic for each question, idea or
  design, with threaded replies. The forums are made by themselves, forty studios each time an
  administrator opens the dashboard, and by Set up the Design Studio. Safe to run again.
- The forums are for Co-Designers alone, like the rest of the Studio: every forum page, feed and
  request sends anyone else to sign in. Forums, topics, replies and topic tags are kept out of the
  REST API (/wp-json/), the site search and every sitemap (WordPress, Rank Math and Jetpack).
- With BuddyPress Group Email Subscription active, a Nation Studio with no default of its own sends
  its members a daily digest, not an email for every post. Each member can still choose.
- Settings > Perfect Nations Live shows whether the forums and the digests are on, and how many
  Nation Studios have their forum.

1.13.0 (7 December 2026) - The Membership Account page names your level
- The Membership Account page says, in one card under My Account, the level you are signed in at:
  Administrator, Co-Designer, Observer, or the level's own name, with one line on what is open to you.
- Paid Memberships Pro's My Memberships and Order History no longer show there (they read "You do not
  have an active membership" to an administrator, who holds no level).
- Works with the [pmpro_account] shortcode and with the Paid Memberships Pro account blocks.

1.12.1 (6 December 2026) - Shades of gold
- The tiles of nations not yet painted, and their studios' covers, are Earthrise teal with a sun, a
  frond and dots in shades of gold, in place of the many colours.
- The profile field Nations on my cover is created once by itself, without pressing Set up.

1.12.0 (6 December 2026) - A Co-Designer's page, more striking
- The name stands on the cover of Nation Portraits, under Co-Designer since; a row of numbers (Nation
  Studios, Co-Designers invited, Connections); the nations the Co-Designer is designing, as a strip of
  Nation Portraits with See all; on one's own page while it is incomplete, Complete your profile.
- A new profile field, Nations on my cover (Settings > Perfect Nations Live > Set up the Design Studio
  adds it), lets each Co-Designer choose the nations behind them.

1.11.0 (6 December 2026) - The Design Studio in colour
- The band of The Studio, Nation Studios, Co-Designers and the sign-up carries a slowly drifting wall
  of Nation Portraits, a new mix each day. The portraits are found in the Media Library by file name
  (pn-portrait-<slug>, pn-portrait-flag-<slug>), so each new painting joins by itself.
- Each nation's studio shows its Nation Portrait as its picture, in Nation Studios and at the head of
  its page, with its flag edition as the cover; a nation not yet painted has a tile in the portraits'
  colours. Its head reads Design Perfect <Nation>, together; Perfect <Nation> Design Studio; Open the
  blueprint (and Enter Perfect <Nation> where its Data Room is live).
- Each Co-Designer's page opens with a cover of Nation Portraits (the nation named under Based in
  first), the name, the role, Co-Designer since, Based in, Invited by, and what they bring.
- A member who accepts an invitation appears among the Co-Designers at once (BuddyPress lists a member
  only after a first visit); the sign-up and welcome pages are never kept in the page cache, since
  their form carries a security code that expires; an empty feed invites the first post.
- An invitation link opened in a browser where someone else is signed in (BuddyPress sends them to the
  homepage) shows a short page instead: whom the invitation is for, and Sign out and accept the
  invitation. Opened by the invitee's own signed-in account, the invitation is accepted at once.

1.10.0 (6 December 2026) - Approve and invite, in one click
- A request for an invitation from the Contact page (An invitation to the Design Studio, or An
  invitation for governments) arrives at contact@perfectnations.com with an Approve and invite link.
  One click by an administrator signed in to the site sends the person a Design Studio invitation
  from that administrator; a person who already has an account becomes a Co-Designer at once and
  gets a short welcome. The link is signed with the site's own secret, works for 30 days, and does
  nothing for anyone who is not an administrator.

1.9.1 (6 December 2026) - the Design Studio band
- Every page of the Design Studio opens with its own band: The Perfect Nations Design Studio, the
  page title and the Studio menu (The Studio, Nation Studios, Co-Designers, Messages, Invite, Your
  profile), since the theme shows no page title there. The invitation sign-up reads Join the Perfect
  Nations Design Studio.

1.9.0 (6 December 2026) - the Perfect Nations Design Studio
- New: the Co-Designer level (manifest "community"), given on accepting a Co-Designer's invitation;
  the Design Studio's pages, actions, REST routes and messages open to Co-Designers alone; the
  Co-Designers' directory and suggestions list Co-Designers alone; Invited by on each profile;
  Set up the Design Studio; ?go= links; body.pn-co-designer on every page for a Co-Designer.
- A new Co-Designer is subscribed to State of Nations once, like the Observer Portal.
- To install: Plugins > Add New Plugin > Upload Plugin, choose perfect-nations-live.zip, and press
  Replace current with uploaded. Nothing else changes until BuddyPress is active.

1.8.0 (6 December 2026) - a Data Room for every nation, with no page to create
- A page listed in the manifest with "virtual": true is answered at its own address
  (/blueprints/<nation>/data-room/) when WordPress has no page there: the site's header and
  footer, the page's live code in between, status 200, and the title from the manifest.
- A real WordPress page at the same address always wins (the Barbados Data Room keeps its page).
- Only addresses under /blueprints/ may be virtual.
1.7.0 (3 December 2026) - the newsletter for new members
- Whoever joins the Observer Portal (level 1) or the Deal Maker Portal (levels 2 and 3), or receives
  Government Access (level 5), is subscribed to State of Nations, the Jetpack newsletter, once.
  Jetpack sends its own confirmation email; every newsletter keeps its unsubscribe link.
- A renewal or a change of plan sends nothing new (the user meta pn_live_newsletter records the date).
- Settings > Perfect Nations Live > Newsletter for new members shows whether Jetpack's newsletter can
  be reached and how many members have been subscribed.
- To install: Plugins > Add New Plugin > Upload Plugin, choose perfect-nations-live.zip, and press
  Replace current with uploaded. Nothing else changes.

1.6.0 (2 December 2026) - members-only data
- New: sealed members-only data sets (pages/manifest.json "members"), opened on the site and served
  at admin-ajax.php?action=pn_members_data&set=<name> to the Paid Memberships Pro levels listed.
- New: Settings section Members-only data (public key, key id, and whether each set opens).

1.5.1 (21 November 2026) - cleaner letters
- The Reply-To line of a letter is written plainly (Cape Verde <name@example.org>), without the
  extra quotation marks of 1.5.0, which showed as "\"Cape Verde\"" on letters that landed in Spam.
- A filled robot trap no longer pretends the letter was sent: the page opens the writer's own email
  instead, so no real letter can be dropped (for example if a browser's autofill fills the field).

1.5.0 (21 November 2026) - letters sent from the site
- New: POST /wp-json/pn-live/v1/letter, used by the Contact page (v7.3). The page writes the letter;
  the site checks it (name, a real email address, 5 to 12,000 characters) and mails it. The address
  it goes to is chosen by the site, never by the page.
- Robots: a hidden field turns them away. A letter sent within three seconds of opening the page,
  or past the limits (ten an hour from one connection, two hundred a day for the site), is not
  mailed from here; the page then opens the writer's own email instead.
- Settings > Perfect Nations Live: "Send a test letter", and when the last letter was sent.
- Nothing else changes.

1.4.0 (19 November 2026) - sitemap
- An address listed under "redirects" in pages/manifest.json is left out of the Rank Math XML
  sitemap, so Google is no longer asked to index a page that only leads elsewhere (Search Console:
  "Page with redirect"). Nothing else changes. After installing, open Rank Math > Sitemap Settings
  and press Save Changes once, so the stored sitemap is built again.

1.3.0 (7 November 2026) - sitewide CSS
- When pages/manifest.json names {"additional_css": {"file": "pages/additional.css"}}, that file is
  served as the sitewide Additional CSS in place of the copy in Appearance > Customize > Additional CSS.
  The WordPress copy stays untouched as the fallback; if it is edited there after the switch, the
  edited WordPress copy is served until Settings > Perfect Nations Live > Use the GitHub copy again.
- The Customizer preview always shows the WordPress copy. The file is checked with the pages and must
  begin with "/* Perfect Nations" and hold no markup.

1.2.0 (7 November 2026) - speed
- Pages stay in the LiteSpeed page cache for a week, or until their code changes (1.1 told
  LiteSpeed to drop every page after ten minutes, so most visitors waited for a fresh build).
- Visitors are always served the stored copy; no page view waits for GitHub any more.
- The stored copies are refreshed in the background: GitHub calls POST /wp-json/pn-live/v1/refresh
  after each change to pages/ (at most once a minute), and WordPress checks every ten minutes as a
  safety net. A check reads main's commit from github.com; files are read at that exact commit, each
  with its ETag, and the page cache is cleared once only when a file really changed.
- A 404 or search page is not kept for a week.

1.1.0
- A manifest entry can name one post ("pn-disp@post-slug"). Posts that share a root id, such as
  dispatches, can each be served on their own, and a stray widget on one page can be replaced.
- The manifest can list same-site redirects ("redirects"), answered with a 301. Only paths on
  perfectnations.org are accepted.
1.0.0
- First version.
