<?php
/**
 * Plugin Name:       Perfect Nations Live Pages
 * Description:       Serves each Perfect Nations page from the Perfect Nations GitHub repository, so a page updates without copying and pasting its code. Pages stay in Elementor; if GitHub cannot be reached, the page shows the code pasted in its widget.
 * Version:           1.21.1
 * Requires at least: 6.0
 * Requires PHP:      7.4
 * Author:            Perfect Nations
 * License:           GPL-2.0-or-later
 * Text Domain:       pn-live
 *
 * How it works
 * 1. pages/manifest.json in the repository lists each live page by the id of its root element
 *    (for example "pn-bp-barbados") and the file that holds its code (pages/blueprint-barbados.html).
 * 2. When WordPress renders an Elementor Custom HTML widget (or a Custom HTML block) whose code
 *    contains one of those ids, the plugin serves the repository file in its place.
 * 3. v1.2 (speed): visitors are always served the stored copy, so no page view waits for GitHub.
 *    The stored copies are brought up to date in the background: GitHub calls the site after every
 *    change to main (POST /wp-json/pn-live/v1/refresh, at most once a minute), and the site also
 *    checks by itself every ten minutes. A check reads main's latest commit from github.com; only
 *    when it moved are the listed files read again, at that exact commit, each with its ETag (an
 *    unchanged file costs a 304). When any file changed, the page cache is cleared once.
 *    Pages therefore stay in the LiteSpeed page cache for a week, or until their code changes,
 *    instead of the ten minutes of 1.1. If nothing has ever been fetched, the pasted code is shown.
 * 4. Settings > Perfect Nations Live: what is live, Refresh now, and Export page code.
 * 6. v1.3: when the manifest names {"additional_css": {"file": "pages/additional.css"}}, that file is served
 *    as the sitewide Additional CSS, in place of the copy kept in Appearance > Customize > Additional CSS
 *    (which stays untouched, as the fallback). If that WordPress copy is edited after the switch, the
 *    WordPress copy wins, until Settings > Perfect Nations Live > Use the GitHub copy again is pressed.
 * 5. v1.1: a manifest key may name one post, "pn-disp@post-slug", so posts that share a root id
 *    (dispatches, a duplicate widget) can each be served on their own; and the manifest may list
 *    same-site redirects, {"redirects": {"/old-path/": "/new-path/"}}, answered with a 301.
 * 7. v1.4: an address listed under "redirects" is left out of the Rank Math XML sitemap, so Google
 *    is not asked to index a page that only leads elsewhere ("Page with redirect" in Search Console).
 * 8. v1.5: letters from the Contact page are sent straight from the site (POST /wp-json/pn-live/v1/letter),
 *    by WordPress's own mail, to contact@perfectnations.com (gallery@perfectnations.com for Art of Nations),
 *    with Reply-To set to the writer. Nothing is kept: no database row, no log of the letter. A hidden field
 *    turns away robots; a letter sent within three seconds of opening the page, or past the limits (ten an
 *    hour from one connection, two hundred a day for the site), is not mailed from here. In those cases, and
 *    whenever the site cannot send, the page opens the visitor's own email with the same letter, as before.
 *    Settings > Perfect Nations Live > Send a test letter checks that mail leaves the site.
 * 9. v1.5.1: the Reply-To name is no longer wrapped in quotation marks of its own (WordPress quotes it when
 *    needed; the double quoting gave a malformed-looking header, "\"Name\"", on letters that landed in
 *    Spam), and a filled robot trap no longer pretends the letter was sent: the page opens the writer's own
 *    email instead, so a letter can never be dropped silently (for example if a browser's autofill fills the
 *    hidden field).
 * 10. v1.6 (2 Dec 2026, Preeti Sinha, Founder: "each page gives a hint of the pipeline and the other data
 *    that goes under the deal maker portal ... locked until the subscription is opened"; "real lock"): members-only
 *    data. The full data sets (the PN Pipeline first) are no longer published in the repository in plain form. The
 *    build seals each one for this site alone: a fresh AES-256-GCM key encrypts the gzipped data, and the site's own
 *    RSA public key wraps that key (RSA-OAEP). The private key is made here, on the server, the first time
 *    Settings > Perfect Nations Live is opened, and never leaves the site; the public key shown there is copied into
 *    the repository as data/vault/site-public-key.pem. The manifest lists the sealed sets under "members", for
 *    example {"pipeline": {"file": "data/vault/pn-pipeline.sealed.json", "levels": [2, 3, 5], "download": [2, 5]}}.
 *    The refresh reads the sealed files like any page; admin-ajax.php?action=pn_members_data&set=pipeline then
 *    answers: {"ok":false,"why":"signin"} to a visitor, {"ok":false,"why":"join"} to a signed-in member without one
 *    of the levels (Paid Memberships Pro), and {"ok":true,"download":true|false,"data":{...}} to a member with one
 *    of the levels and to administrators. Answers are never cached. * 11. v1.7 (3 Dec 2026, Preeti Sinha, Founder: "Signing up to observer and deal maker portals should automatically
 *    subscribe the person to the newsletter"): when a person joins the Observer Portal (level 1), the Deal Maker
 *    Portal (levels 2 and 3) or receives Government Access (level 5), their email is subscribed to State of Nations,
 *    the Jetpack newsletter of this site, once. Jetpack sends its own confirmation email, and every newsletter keeps
 *    its unsubscribe link. Each person is subscribed only once (the user meta pn_live_newsletter records when), so
 *    a renewal or a change of plan sends nothing new. Settings > Perfect Nations Live shows whether Jetpack's
 *    newsletter can be reached and how many members have been subscribed.
 * 12. v1.8 (6 Dec 2026, Preeti Sinha, Founder: a Data Room for every nation by 31 December 2026, each at its own
 *    address, /blueprints/<nation>/data-room/, with no WordPress page to create): a manifest page may be "virtual".
 *    When a page key carries "virtual": true and a same-site "url", and WordPress has no page at that address (it
 *    would answer 404), the plugin answers it itself, early in template_redirect (before WordPress guesses a
 *    redirect): status 200, the site's own header and footer, and the page's live code in between, with the title
 *    taken from the manifest ("The Albania Data Room"). A real WordPress page at the same address always wins, so the
 *    Barbados Data Room keeps its page. Only addresses under /blueprints/ may be virtual.
 * 13. v1.9 (6 Dec 2026, Preeti Sinha, Founder and Chief Designer: "remove the fees ... create a second category called
 *    co-designer, in which they can become a participant in the Perfect Nations Design Studio, and all the data
 *    mentioned is available to them. They have to sign in and become a member of the community. To become a member
 *    of the community, they must be invited by an existing member."): the Perfect Nations Design Studio, on
 *    BuddyPress (profiles, the Studio feed, a Design Studio for each nation as a BuddyPress group, private messages,
 *    member invitations). The manifest names the Co-Designer level of Paid Memberships Pro under
 *    {"community": {"level": 6}}. A person who accepts a Co-Designer's invitation (BuddyPress member invitations,
 *    with public registration closed) receives that level at once, and with it every members-only set that lists it.
 *    Only Co-Designers and administrators may send invitations, open the Design Studio's pages, post, join a nation's
 *    studio, send or receive messages or appear among the Co-Designers; everyone else is shown the way in (sign in,
 *    or /membership/). Each profile shows who invited the Co-Designer. Settings > Perfect Nations Live > Set up the
 *    Design Studio adds the profile fields and one Design Studio for each published blueprint ("Perfect Barbados
 *    Design Studio", /<groups>/perfect-barbados/). /design-studio/?go=studio|messages|invite|profile|nations, and
 *    ?go=nation&n=<slug>, open the signed-in Co-Designer's own page, whatever the BuddyPress addresses are.
 * 14. v1.9.1 (6 Dec 2026): the theme shows no page title on the Design Studio's pages, so each one opens with its own
 *    band: The Perfect Nations Design Studio, the page's title (the nation's studio, the Co-Designer, The Studio) and
 *    the Studio's own menu (The Studio, Nation Studios, Co-Designers, Messages, Invite, Your profile). The invitation
 *    sign-up opens with Join the Perfect Nations Design Studio. The newsletter line on the settings page sits with the
 *    newsletter again.
 * 15. v1.10 (6 Dec 2026, Preeti Sinha, Founder and Chief Designer: "Yes make approving faster"): a request for an
 *    invitation sent from the Contact page (An invitation to the Design Studio, or An invitation for governments)
 *    arrives with an Approve and invite link. One click, by an administrator signed in to the site, sends the person
 *    a Design Studio invitation from that administrator (or, if the person already has an account, makes them a
 *    Co-Designer at once and sends a short welcome). The link carries the person's name and email signed with the
 *    site's own secret (HMAC-SHA256), is good for 30 days, and does nothing for anyone who is not an administrator,
 *    so a mail scanner that opens it changes nothing. The result shows on a short page with the next step.
 * 16. v1.11 (6 Dec 2026, Preeti Sinha, Founder and Chief Designer: "like the design of the design studio to be very
 *    attractive, colorful, and with imagery. You can use some of the nation's portraits or elements of those. And can
 *    you make the member page more attractive as well?"): the Design Studio in colour. The Nation Portraits in the
 *    Media Library (pn-portrait-<slug> and pn-portrait-flag-<slug>, found by file name, so every new painting joins
 *    by itself) make a slowly drifting wall in the band of The Studio, Nation Studios, Co-Designers and the sign-up.
 *    Each nation's studio shows its portrait as its picture, in the directory and at the head of its page, with its
 *    flag edition as the cover; a nation not yet painted has a tile in the portraits' colours. Each Co-Designer's
 *    page opens with a cover of Nation Portraits (the nation named under Based in first), the name, the role, Based
 *    in, Invited by and Co-Designer since, and what the Co-Designer brings to the Studio. Also: a member who accepts
 *    an invitation appears among the Co-Designers at once (BuddyPress lists a member only after a first visit), and
 *    the sign-up and welcome pages are never kept in the page cache (their form carries a code that expires).
 *    An invitation opened in a browser where someone else is signed in no longer lands on the homepage without a
 *    word: a short page says whom it is for, with Sign out and accept the invitation (Preeti Sinha, 6 Dec 2026:
 *    "When Bill clicks on the link to Join it just opens on homepage?"); one opened by its own invitee is accepted.
 * 17. v1.12 (6 Dec 2026, Preeti Sinha, Founder and Chief Designer: "The name is not visible and I need more attractive
 *    design"): a Co-Designer's page carries the name on the cover of Nation Portraits, under Co-Designer since; a row
 *    of numbers (Nation Studios, Co-Designers invited, Connections); the nations the Co-Designer is designing, as a
 *    strip of Nation Portraits; and, on one's own page while it is incomplete, a prompt to complete the profile.
 *    A new profile field, Nations on my cover (Set up the Design Studio adds it), lets each Co-Designer choose the
 *    nations behind them (Preeti Sinha: "Which nations did u pick behind me in my profile?").
 * 18. v1.12.1 (6 Dec 2026, Preeti Sinha: "I don't like these multi colors.. use different shades of gold"): the tiles of
 *    nations not yet painted, and their studios' covers, are Earthrise teal with a sun, a frond and dots in shades of
 *    gold; a new profile field (Nations on my cover) is created once by itself, without pressing Set up.
 * 19. v1.13 (7 Dec 2026, Preeti Sinha, Founder and Chief Designer: "Let's fix this page to just note if one is signed in
 *    at observer level or co-designer level"): the Membership Account page says, in one card, the level one is signed
 *    in at (Administrator, Co-Designer, Observer, or the level's own name), in place of Paid Memberships Pro's
 *    My Memberships and Order History, which read "You do not have an active membership" to an administrator.
 * 20. v1.14 (14 Dec 2026, Preeti Sinha, Founder and Chief Designer, asked what would make the Design Studio feel like
 *    Mighty Networks or Discourse, and answered "Yes" to forums in the Nation Studios and email digests): with bbPress
 *    active, every Nation Studio gets its own forum (one topic for each question, with threaded replies), created by
 *    itself, forty studios at a time, the next times an administrator opens the dashboard, and by Set up the Design
 *    Studio. The forums stay with the Co-Designers like the rest of the Studio: every bbPress page, feed and request
 *    (bbp-ajax) is for Co-Designers alone; forums, topics, replies and topic tags are taken out of the REST API, the
 *    site search and every sitemap (WordPress, Rank Math, Jetpack). With BuddyPress Group Email Subscription active,
 *    a Nation Studio with no default of its own sends its members a daily digest, not an email for every post.
 * 21. v1.15 (14 Dec 2026, Preeti Sinha, Founder and Chief Designer: "Add all the features that you can to buddypress",
 *    then "Live chat then badges and points then events"): the Studio's add-ons stay with the Co-Designers. Live chat
 *    (Better Messages): its REST API (/better-messages/) answers Co-Designers alone. Badges and points (GamiPress and
 *    its BuddyPress integration): every GamiPress post type (points, achievement and rank types, each achievement and
 *    rank type the site creates, and their requirements) and its user earnings and logs are out of the REST API, the
 *    search and the sitemaps, their pages and AJAX are for Co-Designers. Events (Events Manager, with its BuddyPress
 *    group events): events, locations, recurring events and their categories and tags, the events pages, the
 *    calendar feeds (events.ics, ?ical=1) and Events Manager's AJAX are for Co-Designers, checked at init, before
 *    Events Manager answers. Each rule waits for its plugin and does nothing without it.
 * 22. v1.16 (15 Dec 2026, Preeti Sinha, Founder and Chief Designer, said "Yes please" to the community's default
 *    settings, set with one click): set once, then left to the Founder to change.
 *    - Live chat (Better Messages): a group chat in every Nation Studio; new private chats between friends; the
 *      conversation refreshes every 5 seconds and the rest of the site every 20 (gentle on shared hosting); an email
 *      for messages unread after 15 minutes.
 *    - Badges and points (GamiPress, with its bbPress and BuddyPress integrations): the points type Design Points
 *      (5 for a forum topic, 2 for a reply and 1 for an update, each with a daily cap) and the badges First Topic,
 *      First Reply, Connector (a first friend), Studio Member (joined a Nation Studio) and Founding Co-Designer (given
 *      by an administrator). The BuddyPress parts wait for the GamiPress - BuddyPress integration.
 *    - Events (Events Manager): free RSVPs, confirmed at once, for signed-in Co-Designers only (no guest bookings, so
 *      no account is ever opened by a booking), on New York time; every Nation Studio has its Events tab.
 *    - Events Manager's own requests (searches, bookings, event and location forms, through admin-ajax.php or any
 *      address) are refused at init to anyone who is not a Co-Designer.
 * 23. v1.17 (15 Dec 2026, Preeti Sinha, Founder and Chief Designer: "Hiw can I make the design studio more like
 *    Facebook", then "Yes please"): the Studio home (/studio/) in the manner of a social network, for Co-Designers.
 *    - On a laptop, three columns: on the left, your photo and name with your Design Points, the Studio menu with
 *      icons and unread counts, and your Nation Studios; in the middle, the post box ("What are you designing
 *      today?") and the feed; on the right, upcoming events, People you may know, new Co-Designers and the leaders
 *      in Design Points.
 *    - On a phone, one column: People you may know as a swipeable strip above the feed, and a bar fixed at the foot
 *      of every Studio page (Feed, Studios, Messages, Events, You).
 *    - Likes: BuddyPress's Favorite becomes a Like heart with its count on every post ("My Favorites" reads Liked).
 *    - People you may know: Co-Designers who share the most Nation Studios with you and are not yet your friends,
 *      then the newest Co-Designers, each with Add friend.
 * 24. v1.18 (15 Dec 2026, Preeti Sinha, Founder and Chief Designer: "Yes make installable perfect nations web app",
 *    then "I would like to see all on perfect nations on the app"): Perfect Nations as an installable web app, the
 *    whole site in it.
 *    - The app's manifest (/pn-app.webmanifest): Perfect Nations, opening on the homepage, the whole site in scope,
 *      the gold logo on Earthrise as its icon (assets/app/), and shortcuts to Blueprints, State of Nations and the
 *      Design Studio. Its service worker (/pn-sw.js) shows a Perfect Nations page when there is no connection and
 *      keeps no copy of any page (the Studio is private).
 *    - Inside the app only (display-mode standalone), a tab bar at the foot of every page: Home, Blueprints,
 *      Solutions (State of Nations), Studio and More (Op-Eds, the other pages, Messages and Events, your profile).
 *      In the app it takes the place of the Studio's phone bar. The website in a browser is unchanged.
 *    - On a phone browser, from the second page of a visit, a small card offers the app: Install on Android, and on
 *      an iPhone the two taps (Share, then Add to Home Screen). Closed, it stays away for 30 days.
 * 25. v1.19 (15 Dec 2026, Preeti Sinha, Founder and Chief Designer: "Add these: Notifications ... My nations ... Offline
 *    blueprints"): the app opens on My nations (/my-nations/, answered by the plugin): the nations a reader follows,
 *    each with its Solution, its standard furthest from reach and its latest deals on the wire, a picker of every
 *    nation, the notification choices and the blueprints saved for offline reading. Every blueprint has Follow and
 *    Save for offline (the service worker keeps only the blueprints a reader saves, never a Studio page).
 *    Notifications by Web Push, sent by the site itself (RFC 8291 and 8292, PHP's OpenSSL, the key made on the
 *    server): a new message (at most one in two minutes) or reply, mention, friend request or forum reply in the
 *    Design Studio; the morning State of Nations issue from 7:30 am New York; and a new Solution for a followed
 *    nation, read from data/solutions-by-nation.json at most hourly. The app's clock is /?rest_route=/pn-app/v1/tick,
 *    called by the pages at most hourly from each phone. Activating the plugin refreshes the pages and runs Set up
 *    the Design Studio, so both can be done without the dashboard. The plugin header now carries its version.
 *    - The manifest is linked at /?rest_route=/pn-app/v1/manifest (the old /pn-app.webmanifest still answers): the
 *      coming-soon rule lets that address through, so Google's server, which builds the Android app without the
 *      visitor's cookies, can read it (Preeti Sinha, 15 Dec 2026: "I saw install clicked it but still no app on phone").
 * 26. v1.20 (15 Dec 2026, Preeti Sinha, Founder and Chief Designer, on the installed app: "the solutions goes to state of
 *     nations... maybe change name in bottom bar to Wire ? Shld it show all these pages ?"):
 *    - The bottom bar's third tab reads Wire (State of Nations, the Perfect Nations Wire), and so does its shortcut.
 *    - More is shorter and grouped: You (Messages, Events and Your profile for a Co-Designer; Sign in for a visitor),
 *      The platform (League Tables, Funder Profiles, Innovator Profiles, Op-Eds, Capital Architecture, Sovereign
 *      Assets, Perfect Capita, Art of Nations), then one row of small links (Home, Search, About, Contact). The Store
 *      leaves More while the Art of Nations store is offline.
 * 27. v1.21 (22 Dec 2026, Preeti Sinha, President and CEO: "I would like the file to be saved as a PDF on the device or in
 *     a folder of their choosing, like Google Drive"): on every blueprint, Save as PDF takes the place of Save for offline.
 *     The PDF is made in the reader's browser by assets/app/blueprint-pdf.js, read from the repository on the first tap.
 *     Blueprints saved for offline reading before v1.21 still open offline and are still listed on My nations.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

final class PN_Live_Pages {

	const VERSION  = '1.21.1';
	const NEWS_LEVELS = array( 1, 2, 3, 5 );  // v1.7: Observer, Deal Maker Annual, Deal Maker Monthly, Government Access; v1.9 adds the Co-Designer level (community.level)
	const REPO     = 'preetisinha70-PN/perfect-nations';
	const BRANCH   = 'main';
	const MANIFEST = 'pages/manifest.json';
	const TTL      = 600;      // seconds between the site's own background checks of GitHub
	const PAGE_TTL = 604800;   // seconds a served page may stay in the page cache (a week); a code change clears it sooner
	const PING_GAP = 60;       // GitHub may ask for a check at most once a minute
	const RETRY    = 120;      // seconds to wait after a failed fetch before trying again
	const MAX      = 2500000;  // largest file accepted, in bytes
	const OPT      = 'pn_live_';
	const LETTER_MAIN = 'contact@perfectnations.com';  // every letter, except
	const LETTER_ART  = 'gallery@perfectnations.com';  // letters about Art of Nations
	const LETTER_HOUR = 10;    // letters one connection may send in an hour
	const LETTER_DAY  = 200;   // letters the whole site may send in a day
	const LETTER_MIN  = 3000;  // milliseconds a person needs, at least, between opening the page and sending

	/** @var PN_Live_Pages|null */
	private static $instance = null;

	/** @var array|null */
	private $manifest = null;

	/** @var array */
	private $served = array();

	/** @var bool */
	private $refreshing = false;

	public static function instance() {
		if ( null === self::$instance ) {
			self::$instance = new self();
		}
		return self::$instance;
	}

	private function __construct() {
		add_filter( 'elementor/widget/render_content', array( $this, 'filter_widget' ), 20, 2 );
		add_filter( 'render_block', array( $this, 'filter_block' ), 20, 2 );
		add_filter( 'elementor/element/is_dynamic_content', array( $this, 'not_cached' ), 20, 2 );
		add_shortcode( 'pn_live', array( $this, 'shortcode' ) );
		add_action( 'template_redirect', array( $this, 'redirects' ), 1 );
		add_action( 'template_redirect', array( $this, 'virtual_page' ), 2 );  // v1.8, before redirect_canonical (10)
		add_filter( 'rank_math/sitemap/entry', array( $this, 'sitemap_entry' ), 20, 3 );
		add_action( 'admin_menu', array( $this, 'admin_menu' ) );
		add_action( 'admin_post_pn_live_refresh', array( $this, 'handle_refresh' ) );
		add_action( 'admin_post_pn_live_export', array( $this, 'handle_export' ) );
		add_action( 'admin_post_pn_live_toggle', array( $this, 'handle_toggle' ) );
		add_action( 'admin_post_pn_live_test_letter', array( $this, 'handle_test_letter' ) );
		add_filter( 'plugin_action_links_' . plugin_basename( __FILE__ ), array( $this, 'action_links' ) );
		// v1.2: background refresh, from GitHub's call and from WordPress's own schedule.
		add_action( 'rest_api_init', array( $this, 'rest_routes' ) );
		add_filter( 'cron_schedules', array( $this, 'cron_schedules' ) );
		add_action( 'init', array( $this, 'ensure_schedule' ) );
		add_action( 'pn_live_refresh_event', array( $this, 'cron_refresh' ) );
		// v1.3: the sitewide Additional CSS from GitHub.
		add_filter( 'wp_get_custom_css', array( $this, 'filter_custom_css' ), 20, 2 );
		add_action( 'admin_post_pn_live_css_reset', array( $this, 'handle_css_reset' ) );
		// v1.6: members-only data.
		add_action( 'wp_ajax_pn_members_data', array( $this, 'members_data' ) );
		add_action( 'wp_ajax_nopriv_pn_members_data', array( $this, 'members_data' ) );
		// v1.7: a new Observer or Deal Maker is subscribed to the State of Nations newsletter.
		add_action( 'pmpro_after_change_membership_level', array( $this, 'newsletter_on_level' ), 20, 2 );
		// v1.13: the Membership Account page names the level one is signed in at, and nothing more.
		add_filter( 'do_shortcode_tag', array( $this, 'account_shortcode' ), 20, 2 );
		add_filter( 'render_block', array( $this, 'account_block' ), 20, 2 );
	}

	/** @var bool v1.13: the level card is printed once a page. */
	private $account_done = false;

	/**
	 * v1.13: the level the current user is signed in at, as a person reads it: Administrator, Co-Designer, Observer,
	 * or the Paid Memberships Pro level's own name; '' when signed in with no level.
	 */
	public function account_level_name( $uid = 0 ) {
		$uid = $uid ? (int) $uid : get_current_user_id();
		if ( $uid <= 0 ) {
			return '';
		}
		if ( user_can( $uid, 'manage_options' ) ) {
			return 'Administrator';
		}
		if ( function_exists( 'pmpro_hasMembershipLevel' ) && pmpro_hasMembershipLevel( $this->co_level(), $uid ) ) {
			return 'Co-Designer';
		}
		if ( function_exists( 'pmpro_hasMembershipLevel' ) && pmpro_hasMembershipLevel( 1, $uid ) ) {
			return 'Observer';
		}
		if ( function_exists( 'pmpro_getMembershipLevelForUser' ) ) {
			$lv = pmpro_getMembershipLevelForUser( $uid );
			if ( is_object( $lv ) && ! empty( $lv->name ) ) {
				return (string) $lv->name;
			}
		}
		return '';
	}

	/** v1.13: the one card that takes the place of My Memberships and Order History. */
	public function account_level_html() {
		$name = $this->account_level_name();
		$says = array(
			'Administrator' => 'Every page of Perfect Nations is open to you, every Data Room in full included.',
			'Co-Designer'   => 'Every Data Room and the Perfect Nations Design Studio are open to you.',
			'Observer'      => 'State of Nations, the blueprints and the first lines of every Data Room are open to you.',
		);
		if ( '' === $name ) {
			$line = '<p>You are signed in, with no membership level yet.</p>';
			if ( function_exists( 'pmpro_url' ) ) {
				$line .= '<p><a href="' . esc_url( pmpro_url( 'levels' ) ) . '">Become an Observer, free</a></p>';
			}
		} else {
			$an   = preg_match( '/^[AEIOU]/', $name ) ? 'an' : 'a';
			$line = '<p>You are signed in as ' . ( 'Administrator' === $name ? 'an' : $an ) . ' <strong>' . esc_html( $name ) . '</strong>.</p>';
			if ( isset( $says[ $name ] ) ) {
				$line .= '<p>' . esc_html( $says[ $name ] ) . '</p>';
			}
		}
		return '<style>#pmpro_account-membership,#pmpro_account-orders,#pmpro_account-invoices,.pmpro_account-membership,.pmpro_account-invoices{display:none!important}</style>'
			. '<section id="pn-account-level" class="pmpro_section"><h2 class="pmpro_section_title">My Membership</h2>'
			. '<div class="pmpro_card"><div class="pmpro_card_content">' . $line . '</div></div></section>';
	}

	/** v1.13: [pmpro_account]: the level card after My Account; My Memberships and Order History are hidden. */
	public function account_shortcode( $output, $tag ) {
		if ( 'pmpro_account' !== $tag || $this->account_done || ! is_user_logged_in() ) {
			return $output;
		}
		$this->account_done = true;
		$card = $this->account_level_html();
		if ( preg_match( '#(<section[^>]*id="pmpro_account-profile"[^>]*>.*?</section>)#s', $output ) ) {
			return preg_replace_callback( '#<section[^>]*id="pmpro_account-profile"[^>]*>.*?</section>#s', function ( $m ) use ( $card ) { return $m[0] . $card; }, $output, 1 );
		}
		return $card . $output;
	}

	/** v1.13: the same for the Paid Memberships Pro account blocks. */
	public function account_block( $content, $block ) {
		$name = isset( $block['blockName'] ) ? (string) $block['blockName'] : '';
		if ( 0 !== strpos( $name, 'pmpro/account' ) || ! is_user_logged_in() ) {
			return $content;
		}
		if ( in_array( $name, array( 'pmpro/account-invoices-section', 'pmpro/account-orders-section' ), true ) ) {
			return '';
		}
		if ( 'pmpro/account-membership-section' === $name ) {
			if ( $this->account_done ) {
				return '';
			}
			$this->account_done = true;
			return $this->account_level_html();
		}
		if ( 'pmpro/account-page' === $name && ! $this->account_done ) {
			return $this->account_shortcode( $content, 'pmpro_account' );
		}
		return $content;
	}

	/** v1.9: the Co-Designer level of Paid Memberships Pro, from the manifest (community.level, 6 by default). */
	public function co_level() {
		$m = $this->manifest();
		return isset( $m['community']['level'] ) ? (int) $m['community']['level'] : 6;
	}

	/** v1.9: the published blueprints, as slug => nation name, from the manifest. */
	public function blueprint_nations() {
		$m   = $this->manifest();
		$out = array();
		foreach ( $m['pages'] as $key => $row ) {
			if ( false !== strpos( $key, '@' ) || empty( $row['file'] ) || ! preg_match( '#^pages/blueprint-([a-z0-9-]+)\.html$#', $row['file'], $mm ) ) {
				continue;
			}
			$name = isset( $row['title'] ) ? trim( preg_replace( '/\s*blueprint\b.*$/i', '', (string) $row['title'] ) ) : '';
			if ( '' !== $name ) {
				$out[ $mm[1] ] = $name;
			}
		}
		return $out;
	}

	/** v1.11: the address of a live page, by its root id in the manifest (for example pn-dr-barbados), or ''. */
	public function page_url( $root ) {
		$m = $this->manifest();
		return ( isset( $m['pages'][ $root ]['url'] ) && is_string( $m['pages'][ $root ]['url'] ) ) ? $m['pages'][ $root ]['url'] : '';
	}

	/* ------------------------------------------------------------------ */
	/* v1.7: joining a portal subscribes the member to the newsletter      */
	/* ------------------------------------------------------------------ */

	/** Jetpack's own subscribe call, when Jetpack and its newsletter module are active. */
	private function newsletter_ready() {
		return class_exists( 'Jetpack_Subscriptions' ) && is_callable( array( 'Jetpack_Subscriptions', 'subscribe' ) );
	}

	/**
	 * Paid Memberships Pro calls this after every change of level (checkout, renewal, a level set by hand).
	 * A level of the portals subscribes the member's email to State of Nations, once.
	 */
	public function newsletter_on_level( $level_id, $user_id ) {
		$level_id = (int) $level_id;
		$user_id  = (int) $user_id;
		if ( $user_id <= 0 || ! ( in_array( $level_id, self::NEWS_LEVELS, true ) || $level_id === $this->co_level() ) ) {
			return;
		}
		if ( get_user_meta( $user_id, self::OPT . 'newsletter', true ) ) {
			return;  // subscribed before: never again
		}
		$user = get_userdata( $user_id );
		if ( ! $user || ! is_email( $user->user_email ) ) {
			return;
		}
		if ( ! $this->newsletter_ready() ) {
			update_option( self::OPT . 'news_missed', (int) get_option( self::OPT . 'news_missed', 0 ) + 1, false );
			return;  // Jetpack's newsletter is off: nothing is recorded on the member, so a later change of level tries again
		}
		try {
			$r = Jetpack_Subscriptions::subscribe( $user->user_email, 0, true, array( 'source' => 'perfect-nations-membership' ) );
		} catch ( \Throwable $e ) {
			$r = false;
		}
		if ( is_wp_error( $r ) || false === $r ) {
			update_option( self::OPT . 'news_missed', (int) get_option( self::OPT . 'news_missed', 0 ) + 1, false );
			return;
		}
		update_user_meta( $user_id, self::OPT . 'newsletter', gmdate( 'Y-m-d H:i' ) . ' UTC, level ' . $level_id );
		update_option( self::OPT . 'news_count', (int) get_option( self::OPT . 'news_count', 0 ) + 1, false );
	}

	/* ------------------------------------------------------------------ */
	/* Rendering                                                           */
	/* ------------------------------------------------------------------ */

	private function enabled() {
		if ( '0' === (string) get_option( self::OPT . 'enabled', '1' ) ) {
			return false;
		}
		if ( is_admin() || wp_doing_ajax() || ( defined( 'REST_REQUEST' ) && REST_REQUEST ) ) {
			return false;
		}
		// Keep the pasted code inside the Elementor editor and its preview.
		if ( isset( $_GET['elementor-preview'] ) ) { // phpcs:ignore WordPress.Security.NonceVerification
			return false;
		}
		// An administrator can view the pasted version with ?pn-live=off.
		if ( isset( $_GET['pn-live'] ) && 'off' === $_GET['pn-live'] && current_user_can( 'manage_options' ) ) { // phpcs:ignore WordPress.Security.NonceVerification
			return false;
		}
		return true;
	}

	/**
	 * Elementor: swap the content of a Custom HTML widget.
	 *
	 * @param string $content Rendered widget content.
	 * @param object $widget  Elementor widget.
	 * @return string
	 */
	public function filter_widget( $content, $widget ) {
		if ( ! is_object( $widget ) || ! method_exists( $widget, 'get_name' ) || 'html' !== $widget->get_name() ) {
			return $content;
		}
		return $this->swap( $content );
	}

	/**
	 * Elementor element caching would keep an old copy of a live widget for hours; mark live widgets as dynamic.
	 *
	 * @param bool  $dynamic  Elementor's decision.
	 * @param array $raw_data Element data.
	 * @return bool
	 */
	public function not_cached( $dynamic, $raw_data = array() ) {
		if ( is_array( $raw_data ) && isset( $raw_data['widgetType'] ) && 'html' === $raw_data['widgetType'] && isset( $raw_data['settings']['html'] ) && is_string( $raw_data['settings']['html'] ) && false !== strpos( $raw_data['settings']['html'], 'id="pn-' ) ) {
			return true;
		}
		return $dynamic;
	}

	/**
	 * Block editor: swap the content of a Custom HTML block.
	 *
	 * @param string $html  Rendered block.
	 * @param array  $block Block data.
	 * @return string
	 */
	public function filter_block( $html, $block ) {
		if ( ! is_array( $block ) || empty( $block['blockName'] ) || 'core/html' !== $block['blockName'] ) {
			return $html;
		}
		return $this->swap( $html );
	}

	/**
	 * [pn_live id="pn-bp-kenya"] places a live page anywhere shortcodes run.
	 *
	 * @param array $atts Attributes.
	 * @return string
	 */
	public function shortcode( $atts ) {
		$atts = shortcode_atts( array( 'id' => '' ), $atts, 'pn_live' );
		$id   = $this->clean_key( $atts['id'] );
		if ( '' === $id || ! $this->enabled() ) {
			return '';
		}
		$live = $this->live_code( $id );
		return null === $live ? '' : $live;
	}

	/**
	 * Replace pasted code with the live code when its root id is listed in the manifest.
	 *
	 * @param string $content Pasted code.
	 * @return string
	 */
	private function swap( $content ) {
		if ( ! is_string( $content ) || false === strpos( $content, 'pn-' ) || ! $this->enabled() ) {
			return $content;
		}
		if ( ! preg_match_all( '/\bid\s*=\s*["\'](pn-[a-z0-9-]{1,60})["\']/i', $content, $m ) ) {
			return $content;
		}
		$manifest = $this->manifest();
		if ( empty( $manifest['pages'] ) ) {
			return $content;
		}
		$slug = $this->current_slug();
		foreach ( array_unique( $m[1] ) as $id ) {
			$id   = strtolower( $id );
			$keys = '' !== $slug ? array( $id . '@' . $slug, $id ) : array( $id );
			foreach ( $keys as $key ) {
				if ( isset( $manifest['pages'][ $key ] ) ) {
					$live = $this->live_code( $key );
					return null !== $live ? $live : $content;
				}
			}
		}
		return $content;
	}

	/**
	 * The live code for one root id, or null.
	 *
	 * @param string $id Root id.
	 * @return string|null
	 */
	private function live_code( $id ) {
		$manifest = $this->manifest();
		if ( empty( $manifest['pages'][ $id ]['file'] ) ) {
			return null;
		}
		$file = (string) $manifest['pages'][ $id ]['file'];
		if ( ! preg_match( '#^pages/[a-z0-9][a-z0-9-]{0,80}\.html$#', $file ) ) {
			return null;
		}
		$root = strtok( $id, '@' );
		$code = $this->get_file( $file, function ( $body ) use ( $root ) {
			return false !== stripos( $body, 'id="' . $root . '"' ) && false === strpos( $body, '<?php' );
		} );
		if ( null === $code ) {
			return null;
		}
		$version = isset( $manifest['pages'][ $id ]['version'] ) ? preg_replace( '/[^0-9A-Za-z.\-]/', '', (string) $manifest['pages'][ $id ]['version'] ) : '';
		$this->served[ $id ] = true;
		// v1.2: the page cache keeps a served page for a week; refresh() clears it as soon as its code changes.
		$is_404    = function_exists( 'is_404' ) && is_404();
		$is_search = function_exists( 'is_search' ) && is_search();
		if ( ! $is_404 && ! $is_search ) {
			do_action( 'litespeed_control_set_ttl', self::PAGE_TTL );
		}
		return "\n<!-- pn-live: " . esc_html( $id ) . ( $version ? ' v' . esc_html( $version ) : '' ) . " -->\n" . $code;
	}

	/* ------------------------------------------------------------------ */
	/* Fetching                                                            */
	/* ------------------------------------------------------------------ */

	private function repo() {
		return defined( 'PN_LIVE_REPO' ) ? PN_LIVE_REPO : self::REPO;
	}

	private function branch() {
		return defined( 'PN_LIVE_BRANCH' ) ? PN_LIVE_BRANCH : self::BRANCH;
	}

	/**
	 * Where a file is read from: a branch name, or (v1.2) one exact commit, which no cache can hold back.
	 *
	 * @param string      $path Path in the repository.
	 * @param string|null $ref  Commit or branch; the branch when empty.
	 * @return array
	 */
	private function sources( $path, $ref = null ) {
		$repo = $this->repo();
		$ref  = ( is_string( $ref ) && preg_match( '/^[0-9a-f]{40}$|^[A-Za-z0-9._\/-]{1,100}$/', $ref ) ) ? $ref : $this->branch();
		return array(
			'https://raw.githubusercontent.com/' . $repo . '/' . $ref . '/' . $path,
			'https://cdn.jsdelivr.net/gh/' . $repo . '@' . $ref . '/' . $path,
		);
	}

	private function manifest() {
		if ( null !== $this->manifest ) {
			return $this->manifest;
		}
		$raw  = $this->get_file( self::MANIFEST, function ( $body ) {
			$d = json_decode( $body, true );
			return is_array( $d ) && isset( $d['pages'] ) && is_array( $d['pages'] );
		} );
		$data = null === $raw ? null : json_decode( $raw, true );
		$out  = array( 'pages' => array() );
		if ( is_array( $data ) && ! empty( $data['pages'] ) && is_array( $data['pages'] ) ) {
			foreach ( $data['pages'] as $id => $row ) {
				$cid = $this->clean_key( $id );
				if ( '' !== $cid && is_array( $row ) && ! empty( $row['file'] ) ) {
					$out['pages'][ $cid ] = $row;
				}
			}
			$out['redirects'] = array();
			if ( ! empty( $data['redirects'] ) && is_array( $data['redirects'] ) ) {
				foreach ( $data['redirects'] as $from => $to ) {
					$from = $this->clean_path( $from );
					$to   = $this->clean_path( $to );
					if ( '' !== $from && '' !== $to && $from !== $to ) {
						$out['redirects'][ $from ] = $to;
					}
				}
			}
			// v1.8: virtual pages, by their address
			$out['virtual'] = array();
			$home = strtolower( (string) wp_parse_url( home_url( '/' ), PHP_URL_HOST ) );
			foreach ( $out['pages'] as $cid => $row ) {
				if ( empty( $row['virtual'] ) || empty( $row['url'] ) || ! is_string( $row['url'] ) || false !== strpos( $cid, '@' ) ) {
					continue;
				}
				$host = strtolower( (string) wp_parse_url( $row['url'], PHP_URL_HOST ) );
				$path = $this->clean_path( '/' . trim( (string) wp_parse_url( $row['url'], PHP_URL_PATH ), '/' ) . '/' );
				if ( '' !== $path && 0 === strpos( $path, '/blueprints/' ) && ( '' === $host || $host === $home || 'www.' . $host === $home || $host === 'www.' . $home ) ) {
					$out['virtual'][ $path ] = $cid;
				}
			}
			$out['updated'] = isset( $data['updated'] ) ? (string) $data['updated'] : '';
			$out['members'] = array();
			if ( ! empty( $data['members'] ) && is_array( $data['members'] ) ) {
				foreach ( $data['members'] as $set => $row ) {
					$set = sanitize_key( $set );
					if ( '' === $set || ! is_array( $row ) || empty( $row['file'] ) || ! is_string( $row['file'] ) ) {
						continue;
					}
					if ( ! preg_match( '#^data/vault/[a-z0-9][a-z0-9-]{0,80}\.sealed\.json$#', $row['file'] ) ) {
						continue;
					}
					$out['members'][ $set ] = array(
						'file'     => $row['file'],
						'levels'   => $this->level_ids( isset( $row['levels'] ) ? $row['levels'] : array() ),
						'download' => $this->level_ids( isset( $row['download'] ) ? $row['download'] : array() ),
					);
				}
			}
			// v1.9: the Design Studio. The Co-Designer level of Paid Memberships Pro.
			$out['community'] = array( 'level' => 6 );
			if ( ! empty( $data['community'] ) && is_array( $data['community'] ) && isset( $data['community']['level'] ) ) {
				$lv = (int) $data['community']['level'];
				if ( $lv > 0 ) {
					$out['community']['level'] = $lv;
				}
			}
			$out['css']     = '';
			if ( ! empty( $data['additional_css']['file'] ) && is_string( $data['additional_css']['file'] ) && preg_match( '#^pages/[a-z0-9][a-z0-9-]{0,80}\.css$#', $data['additional_css']['file'] ) ) {
				$out['css']         = $data['additional_css']['file'];
				$out['css_version'] = isset( $data['additional_css']['version'] ) ? preg_replace( '/[^0-9A-Za-z.\-]/', '', (string) $data['additional_css']['version'] ) : '';
			}
		}
		$this->manifest = $out;
		return $out;
	}

	/**
	 * A repository file. v1.2: the stored copy is served at once, so a visitor never waits for GitHub;
	 * refresh() keeps it current in the background. Only a file never fetched before is read now.
	 *
	 * @param string   $path  Path in the repository.
	 * @param callable $valid Check on the body.
	 * @return string|null
	 */
	private function get_file( $path, $valid ) {
		$key  = substr( md5( $path ), 0, 16 );
		$last = get_option( self::OPT . 'l_' . $key, null );
		if ( is_string( $last ) && '' !== $last ) {
			return call_user_func( $valid, $last ) ? $last : null;
		}
		if ( get_transient( self::OPT . 'x_' . $key ) ) {
			return null;
		}
		if ( 'failed' === $this->fetch_into( $path, null, $valid ) ) {
			set_transient( self::OPT . 'x_' . $key, 1, self::RETRY );
			return null;
		}
		$body = get_option( self::OPT . 'l_' . $key, null );
		return ( is_string( $body ) && '' !== $body ) ? $body : null;
	}

	/**
	 * Read one file from GitHub into its stored copy.
	 *
	 * @param string      $path  Path in the repository.
	 * @param string|null $ref   Commit or branch.
	 * @param callable    $valid Check on the body.
	 * @return string 'changed', 'same' or 'failed'.
	 */
	private function fetch_into( $path, $ref, $valid ) {
		$key   = substr( md5( $path ), 0, 16 );
		$have  = get_option( self::OPT . 'l_' . $key, null );
		$have  = ( is_string( $have ) && '' !== $have ) ? $have : null;
		$meta  = get_option( self::OPT . 'meta', array() );
		$meta  = is_array( $meta ) ? $meta : array();
		$files = ( isset( $meta['files'] ) && is_array( $meta['files'] ) ) ? $meta['files'] : array();
		$etag  = ( null !== $have && isset( $files[ $path ]['etag'] ) ) ? (string) $files[ $path ]['etag'] : '';
		foreach ( $this->sources( $path, $ref ) as $url ) {
			$headers = array( 'Accept' => 'text/plain, text/html, application/json' );
			if ( '' !== $etag ) {
				$headers['If-None-Match'] = $etag;
			}
			$res = wp_remote_get( $url, array(
				'timeout'     => 8,
				'redirection' => 2,
				'headers'     => $headers,
			) );
			if ( is_wp_error( $res ) ) {
				continue;
			}
			$code = (int) wp_remote_retrieve_response_code( $res );
			if ( 304 === $code && null !== $have ) {
				return 'same';
			}
			if ( 200 !== $code ) {
				continue;
			}
			$body = (string) wp_remote_retrieve_body( $res );
			if ( '' === $body || strlen( $body ) > self::MAX || ! call_user_func( $valid, $body ) ) {
				continue;
			}
			$host = (string) wp_parse_url( $url, PHP_URL_HOST );
			$files[ $path ] = array(
				'etag'  => 0 === strpos( $host, 'raw.' ) ? (string) wp_remote_retrieve_header( $res, 'etag' ) : '',
				'md5'   => md5( $body ),
				'time'  => time(),
				'bytes' => strlen( $body ),
			);
			$meta['files'] = $files;
			update_option( self::OPT . 'meta', $meta, false );
			$log          = get_option( self::OPT . 'log', array() );
			$log          = is_array( $log ) ? $log : array();
			$log[ $path ] = array( 'time' => time(), 'from' => $host, 'bytes' => strlen( $body ) );
			update_option( self::OPT . 'log', $log, false );
			if ( null !== $have && md5( $have ) === md5( $body ) ) {
				return 'same';
			}
			update_option( self::OPT . 'l_' . $key, $body, false );
			return 'changed';
		}
		return 'failed';
	}

	/**
	 * main's latest commit, read from github.com itself (never from a cache), or null.
	 *
	 * @return string|null
	 */
	private function main_sha() {
		$res = wp_remote_get( 'https://github.com/' . $this->repo() . '.git/info/refs?service=git-upload-pack', array(
			'timeout'     => 8,
			'redirection' => 3,
		) );
		if ( is_wp_error( $res ) || 200 !== (int) wp_remote_retrieve_response_code( $res ) ) {
			return null;
		}
		$body = (string) wp_remote_retrieve_body( $res );
		if ( preg_match( '#([0-9a-f]{40}) refs/heads/' . preg_quote( $this->branch(), '#' ) . '(?:\x00|\n|$)#', $body, $m ) ) {
			return $m[1];
		}
		return null;
	}

	/**
	 * Bring every stored copy up to date with GitHub; clear the page cache once if any file changed.
	 *
	 * @param bool $force Read every file even when main has not moved.
	 * @param bool $light Only note that main moved (the hourly safety net decides when to read the files).
	 * @return array
	 */
	public function refresh( $force = false, $light = false ) {
		if ( ! $force && get_transient( self::OPT . 'lock' ) ) {
			return array( 'status' => 'busy' );
		}
		set_transient( self::OPT . 'lock', 1, 300 );
		$this->refreshing = true;
		if ( function_exists( 'set_time_limit' ) ) {
			@set_time_limit( 300 ); // phpcs:ignore WordPress.PHP.NoSilencedErrors
		}
		$sha  = $this->main_sha();
		$meta = get_option( self::OPT . 'meta', array() );
		$meta = is_array( $meta ) ? $meta : array();
		if ( ! $force && null !== $sha && isset( $meta['sha'] ) && $meta['sha'] === $sha ) {
			$meta['checked'] = time();
			update_option( self::OPT . 'meta', $meta, false );
			delete_transient( self::OPT . 'lock' );
			$this->refreshing = false;
			return array( 'status' => 'unchanged', 'sha' => $sha );
		}
		if ( $light && ! $force ) {
			$meta['checked'] = time();
			update_option( self::OPT . 'meta', $meta, false );
			delete_transient( self::OPT . 'lock' );
			$this->refreshing = false;
			return array( 'status' => 'deferred', 'sha' => $sha );
		}
		$changed = array();
		$failed  = array();
		$r = $this->fetch_into( self::MANIFEST, $sha, function ( $body ) {
			$d = json_decode( $body, true );
			return is_array( $d ) && isset( $d['pages'] ) && is_array( $d['pages'] );
		} );
		if ( 'changed' === $r ) {
			$changed[] = self::MANIFEST;
		} elseif ( 'failed' === $r ) {
			$failed[] = self::MANIFEST;
		}
		$this->manifest = null;
		$manifest       = $this->manifest();
		$roots          = array();
		foreach ( ( isset( $manifest['pages'] ) ? $manifest['pages'] : array() ) as $id => $row ) {
			$file = isset( $row['file'] ) ? (string) $row['file'] : '';
			if ( preg_match( '#^pages/[a-z0-9][a-z0-9-]{0,80}\.html$#', $file ) ) {
				$roots[ $file ][] = strtok( $id, '@' );
			}
		}
		foreach ( $roots as $file => $ids ) {
			$ids = array_values( array_unique( $ids ) );
			$r   = $this->fetch_into( $file, $sha, function ( $body ) use ( $ids ) {
				if ( false !== strpos( $body, '<?php' ) ) {
					return false;
				}
				foreach ( $ids as $root ) {
					if ( false !== stripos( $body, 'id="' . $root . '"' ) ) {
						return true;
					}
				}
				return false;
			} );
			if ( 'changed' === $r ) {
				$changed[] = $file;
			} elseif ( 'failed' === $r ) {
				$failed[] = $file;
			}
		}
		if ( ! empty( $manifest['css'] ) ) {
			$r = $this->fetch_into( $manifest['css'], $sha, array( $this, 'valid_css' ) );
			if ( 'changed' === $r ) {
				$changed[] = $manifest['css'];
			} elseif ( 'failed' === $r ) {
				$failed[] = $manifest['css'];
			}
		}
		foreach ( ( isset( $manifest['members'] ) ? $manifest['members'] : array() ) as $set => $row ) {
			$r = $this->fetch_into( $row['file'], $sha, array( $this, 'valid_sealed' ) );
			if ( 'changed' === $r ) {
				$changed[] = $row['file'];
			} elseif ( 'failed' === $r ) {
				$failed[] = $row['file'];
			}
		}
		$meta            = get_option( self::OPT . 'meta', array() );
		$meta            = is_array( $meta ) ? $meta : array();
		$meta['checked'] = time();
		$meta['full']    = time();
		if ( null !== $sha && empty( $failed ) ) {
			$meta['sha'] = $sha;
		}
		if ( ! empty( $changed ) ) {
			$meta['changed'] = time();
		}
		update_option( self::OPT . 'meta', $meta, false );
		if ( ! empty( $changed ) ) {
			do_action( 'litespeed_purge_all' );
		}
		delete_transient( self::OPT . 'lock' );
		$this->refreshing = false;
		return array(
			'status'  => empty( $changed ) ? 'unchanged' : 'updated',
			'sha'     => $sha,
			'changed' => $changed,
			'failed'  => $failed,
		);
	}

	/**
	 * v1.3: serve pages/additional.css in place of Appearance > Customize > Additional CSS.
	 *
	 * @param string $css        The Additional CSS kept in WordPress.
	 * @param string $stylesheet Theme.
	 * @return string
	 */
	public function filter_custom_css( $css, $stylesheet = '' ) {
		if ( ! $this->enabled() || ( function_exists( 'is_customize_preview' ) && is_customize_preview() ) ) {
			return $css;
		}
		$manifest = $this->manifest();
		if ( empty( $manifest['css'] ) ) {
			return $css;
		}
		$now  = md5( (string) $css );
		$base = (string) get_option( self::OPT . 'css_base', '' );
		if ( '' === $base ) {
			update_option( self::OPT . 'css_base', $now, false );
			$base = $now;
		}
		if ( $base !== $now ) {
			return $css; // edited in WordPress after the switch: the edit wins
		}
		$live = $this->get_file( $manifest['css'], array( $this, 'valid_css' ) );
		return ( is_string( $live ) && '' !== $live ) ? $live : $css;
	}

	/** A sitewide stylesheet from the repository: marked as ours, no markup, a sane size. */
	public function valid_css( $body ) {
		$body = (string) $body;
		return 0 === strpos( ltrim( $body ), '/* Perfect Nations' ) && false === strpos( $body, '<' ) && strlen( $body ) < 400000;
	}

	public function handle_css_reset() {
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_die( 'Not allowed.' );
		}
		check_admin_referer( 'pn_live_css_reset' );
		delete_option( self::OPT . 'css_base' );
		do_action( 'litespeed_purge_all' );
		wp_safe_redirect( admin_url( 'options-general.php?page=pn-live&pn-done=css' ) );
		exit;
	}

	/* WordPress's own schedule: a check every ten minutes, whenever the site runs. */
	public function cron_schedules( $schedules ) {
		$schedules['pn_live_ten'] = array(
			'interval' => self::TTL,
			'display'  => 'Every ten minutes (Perfect Nations Live)',
		);
		return $schedules;
	}

	public function ensure_schedule() {
		if ( function_exists( 'wp_next_scheduled' ) && ! wp_next_scheduled( 'pn_live_refresh_event' ) ) {
			wp_schedule_event( time() + 60, 'pn_live_ten', 'pn_live_refresh_event' );
		}
	}

	/* The schedule is the safety net: GitHub's call does the prompt work, so the schedule reads the files at most once an hour. */
	public function cron_refresh() {
		if ( '0' === (string) get_option( self::OPT . 'enabled', '1' ) ) {
			return;
		}
		$meta = get_option( self::OPT . 'meta', array() );
		$full = ( is_array( $meta ) && isset( $meta['full'] ) ) ? (int) $meta['full'] : 0;
		$this->refresh( false, ( time() - $full ) < 3600 );
	}

	/* GitHub's call after a change to main. Open to anyone, but it can only start a check, at most once a minute. */
	/* ------------------------------------------------------------------ */
	/* v1.6: members-only data                                             */
	/* ------------------------------------------------------------------ */

	/**
	 * Level ids from a manifest list.
	 *
	 * @param mixed $list Levels.
	 * @return int[]
	 */
	private function level_ids( $list ) {
		$out = array();
		foreach ( (array) $list as $id ) {
			$id = (int) $id;
			if ( $id > 0 ) {
				$out[] = $id;
			}
		}
		return array_values( array_unique( $out ) );
	}

	/**
	 * A sealed file: JSON with the fields the build writes.
	 *
	 * @param string $body File.
	 * @return bool
	 */
	public function valid_sealed( $body ) {
		$d = json_decode( $body, true );
		return is_array( $d ) && isset( $d['v'], $d['k'], $d['iv'], $d['t'], $d['c'] ) && 1 === (int) $d['v'];
	}

	/**
	 * The site's key pair, made here the first time it is needed (by an administrator). The private key never
	 * leaves the site.
	 *
	 * @param bool $make Make the pair when there is none.
	 * @return array|null array( 'private' => PEM, 'public' => PEM, 'kid' => hex ) or null.
	 */
	private function vault_keys( $make = false ) {
		$priv = (string) get_option( self::OPT . 'vault_priv', '' );
		$pub  = (string) get_option( self::OPT . 'vault_pub', '' );
		if ( ( '' === $priv || '' === $pub ) && $make && function_exists( 'openssl_pkey_new' ) ) {
			$key = openssl_pkey_new( array( 'private_key_bits' => 3072, 'private_key_type' => OPENSSL_KEYTYPE_RSA ) );
			if ( $key && openssl_pkey_export( $key, $out ) ) {
				$det = openssl_pkey_get_details( $key );
				if ( is_array( $det ) && ! empty( $det['key'] ) ) {
					$priv = (string) $out;
					$pub  = (string) $det['key'];
					update_option( self::OPT . 'vault_priv', $priv, false );
					update_option( self::OPT . 'vault_pub', $pub, false );
				}
			}
		}
		if ( '' === $priv || '' === $pub ) {
			return null;
		}
		return array( 'private' => $priv, 'public' => $pub, 'kid' => $this->kid( $pub ) );
	}

	/**
	 * The key id the build writes: the first 16 hex characters of the SHA-256 of the public key (DER).
	 *
	 * @param string $pem Public key.
	 * @return string
	 */
	private function kid( $pem ) {
		$b64 = preg_replace( '/-----[^-]+-----|\s+/', '', (string) $pem );
		return substr( hash( 'sha256', (string) base64_decode( $b64 ) ), 0, 16 );
	}

	/**
	 * Opens one sealed set and returns its JSON text, or null. The opened text is kept for an hour, keyed by the
	 * sealed file, so a new seal is opened once.
	 *
	 * @param string $file Sealed file in the repository.
	 * @return string|null
	 */
	private function vault_open( $file ) {
		$body = $this->get_file( $file, array( $this, 'valid_sealed' ) );
		if ( null === $body ) {
			return null;
		}
		$cache = self::OPT . 'vo_' . substr( md5( $body ), 0, 20 );
		$kept  = get_transient( $cache );
		if ( is_string( $kept ) && '' !== $kept ) {
			return $kept;
		}
		$keys = $this->vault_keys( false );
		if ( null === $keys || ! function_exists( 'openssl_private_decrypt' ) ) {
			return null;
		}
		$d = json_decode( $body, true );
		if ( ! empty( $d['kid'] ) && $d['kid'] !== $keys['kid'] ) {
			return null;
		}
		$aes = '';
		if ( ! openssl_private_decrypt( (string) base64_decode( $d['k'] ), $aes, $keys['private'], OPENSSL_PKCS1_OAEP_PADDING ) || 32 !== strlen( $aes ) ) {
			return null;
		}
		$plain = openssl_decrypt( (string) base64_decode( $d['c'] ), 'aes-256-gcm', $aes, OPENSSL_RAW_DATA, (string) base64_decode( $d['iv'] ), (string) base64_decode( $d['t'] ) );
		if ( false === $plain ) {
			return null;
		}
		if ( ! empty( $d['gz'] ) ) {
			$plain = function_exists( 'gzdecode' ) ? gzdecode( $plain ) : false;
			if ( false === $plain ) {
				return null;
			}
		}
		if ( ! is_array( json_decode( $plain, true ) ) ) {
			return null;
		}
		set_transient( $cache, $plain, HOUR_IN_SECONDS );
		return $plain;
	}

	/**
	 * admin-ajax.php?action=pn_members_data&set=<set>: the whole set for a member with one of its levels (and for
	 * administrators); otherwise only why not. Never cached.
	 */
	public function members_data() {
		nocache_headers();
		header( 'X-LiteSpeed-Cache-Control: no-cache' );
		header( 'Content-Type: application/json; charset=utf-8' );
		$set      = isset( $_GET['set'] ) ? sanitize_key( wp_unslash( $_GET['set'] ) ) : ''; // phpcs:ignore WordPress.Security.NonceVerification
		$manifest = $this->manifest();
		$sets     = isset( $manifest['members'] ) ? $manifest['members'] : array();
		if ( '' === $set || ! isset( $sets[ $set ] ) ) {
			status_header( 404 );
			echo '{"ok":false,"why":"unknown"}';
			exit;
		}
		if ( ! is_user_logged_in() ) {
			echo '{"ok":false,"why":"signin"}';
			exit;
		}
		$row   = $sets[ $set ];
		$uid   = get_current_user_id();
		$admin = current_user_can( 'manage_options' );
		$has   = function ( $levels ) use ( $uid ) {
			return ! empty( $levels ) && function_exists( 'pmpro_hasMembershipLevel' ) && pmpro_hasMembershipLevel( $levels, $uid );
		};
		if ( ! $admin && ! $has( $row['levels'] ) ) {
			echo '{"ok":false,"why":"join"}';
			exit;
		}
		$plain = $this->vault_open( $row['file'] );
		if ( null === $plain ) {
			status_header( 503 );
			echo '{"ok":false,"why":"later"}';
			exit;
		}
		$download = $admin || $has( $row['download'] );
		echo '{"ok":true,"download":' . ( $download ? 'true' : 'false' ) . ',"data":' . $plain . '}'; // phpcs:ignore WordPress.Security.EscapeOutput
		exit;
	}

	public function rest_routes() {
		register_rest_route( 'pn-live/v1', '/refresh', array(
			'methods'             => 'POST',
			'permission_callback' => '__return_true',
			'callback'            => array( $this, 'rest_refresh' ),
		) );
		/* v1.5: the Contact page's letters. Open to anyone, like any contact form; see rest_letter for the limits. */
		register_rest_route( 'pn-live/v1', '/letter', array(
			'methods'             => 'POST',
			'permission_callback' => '__return_true',
			'callback'            => array( $this, 'rest_letter' ),
		) );
	}

	/**
	 * v1.5: sends one letter from the Contact page. The page writes the letter (subject and body,
	 * exactly as the visitor's own email would have carried it); the site only checks it and mails it.
	 * The address it goes to is chosen here, never by the page. Nothing is stored.
	 */
	public function rest_letter( $request ) {
		$p = $request->get_json_params();
		if ( ! is_array( $p ) ) {
			$p = $request->get_body_params();
		}
		$p = is_array( $p ) ? $p : array();

		// A filled hidden field (a robot, or a browser's autofill): nothing is mailed from here, and the page
		// opens the writer's own email instead, so a real letter is never lost (v1.5.1).
		$trap = isset( $p['extra'] ) ? trim( (string) $p['extra'] ) : '';
		if ( '' !== $trap ) {
			return new WP_REST_Response( array( 'status' => 'check' ), 400 );
		}
		// A letter sent within seconds of opening the page is not mailed from here; the page then opens
		// the writer's own email, so a real person (a fast one, with autofill) still reaches Perfect Nations.
		$took = isset( $p['t'] ) ? (int) $p['t'] : 0;
		if ( $took < self::LETTER_MIN ) {
			return new WP_REST_Response( array( 'status' => 'too-fast' ), 400 );
		}

		$name    = isset( $p['name'] ) ? sanitize_text_field( (string) $p['name'] ) : '';
		$email   = isset( $p['email'] ) ? sanitize_email( (string) $p['email'] ) : '';
		$subject = isset( $p['subject'] ) ? sanitize_text_field( (string) $p['subject'] ) : '';
		$body    = isset( $p['body'] ) ? sanitize_textarea_field( (string) $p['body'] ) : '';
		$to      = ( isset( $p['to'] ) && 'art' === $p['to'] ) ? self::LETTER_ART : self::LETTER_MAIN;

		if ( '' === $name || $this->len( $name ) > 120 ) {
			return new WP_REST_Response( array( 'status' => 'invalid', 'field' => 'name' ), 400 );
		}
		if ( '' === $email || ! is_email( $email ) ) {
			return new WP_REST_Response( array( 'status' => 'invalid', 'field' => 'email' ), 400 );
		}
		if ( $this->len( $body ) < 5 || $this->len( $body ) > 12000 ) {
			return new WP_REST_Response( array( 'status' => 'invalid', 'field' => 'message' ), 400 );
		}
		if ( '' === $subject ) {
			$subject = 'A letter from the Contact page';
		}
		if ( $this->len( $subject ) > 250 ) {
			$subject = function_exists( 'mb_substr' ) ? mb_substr( $subject, 0, 250 ) : substr( $subject, 0, 250 );
		}

		// Limits: per connection (kept only as a one-way hash, for an hour) and for the whole site (per day).
		$ip   = isset( $_SERVER['REMOTE_ADDR'] ) ? (string) $_SERVER['REMOTE_ADDR'] : '';
		$hour = self::OPT . 'lh_' . substr( md5( $ip . wp_salt( 'nonce' ) ), 0, 20 );
		$day  = self::OPT . 'ld_' . gmdate( 'Ymd' );
		$sent_hour = (int) get_transient( $hour );
		$sent_day  = (int) get_transient( $day );
		if ( $sent_hour >= self::LETTER_HOUR || $sent_day >= self::LETTER_DAY ) {
			return new WP_REST_Response( array( 'status' => 'busy' ), 429 );
		}

		// v1.10: a request for an invitation carries an Approve and invite link for the administrator.
		$kind = isset( $p['kind'] ) ? sanitize_key( (string) $p['kind'] ) : '';
		if ( in_array( $kind, array( 'codesigner', 'nations' ), true ) && class_exists( 'PN_Design_Studio' ) ) {
			$nation = isset( $p['nation'] ) ? sanitize_text_field( (string) $p['nation'] ) : '';
			$body  .= PN_Design_Studio::instance()->approve_note( $name, $email, $nation );
		}

		$who     = trim( preg_replace( '/[^\p{L}\p{M}\p{N} .\'\-]/u', '', $name ) );
		$headers = array(
			'Content-Type: text/plain; charset=UTF-8',
			'Reply-To: ' . ( '' !== $who ? $who . ' ' : '' ) . '<' . $email . '>',
		);
		$ok = $this->mail( $to, $subject, $body, $headers );
		if ( ! $ok ) {
			return new WP_REST_Response( array( 'status' => 'failed' ), 502 );
		}
		set_transient( $hour, $sent_hour + 1, HOUR_IN_SECONDS );
		set_transient( $day, $sent_day + 1, DAY_IN_SECONDS );
		update_option( self::OPT . 'letters', array( 'last' => time(), 'today' => $sent_day + 1, 'day' => gmdate( 'Y-m-d' ) ), false );
		return new WP_REST_Response( array( 'status' => 'sent' ), 200 );
	}

	/* WordPress's own mail, signed "Perfect Nations website" (the From address stays the site's, or the mail plugin's). */
	private function mail( $to, $subject, $body, $headers ) {
		$from = function () {
			return 'Perfect Nations website';
		};
		add_filter( 'wp_mail_from_name', $from, 99 );
		$ok = wp_mail( $to, $subject, $body, $headers );
		remove_filter( 'wp_mail_from_name', $from, 99 );
		return (bool) $ok;
	}

	private function len( $text ) {
		return function_exists( 'mb_strlen' ) ? mb_strlen( $text ) : strlen( $text );
	}

	/* Settings > Perfect Nations Live > Send a test letter: shows whether mail leaves the site. */
	public function handle_test_letter() {
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_die( 'Not allowed.' );
		}
		check_admin_referer( 'pn_live_test_letter' );
		$user = wp_get_current_user();
		$body = "Dear Perfect Nations,\n\nThis is a test letter, sent from Settings > Perfect Nations Live. If it reached this inbox, letters from the Contact page arrive here too.\n\nWith best regards,\nPerfect Nations website\n\n\u{2014}\nSent from perfectnations.com/wp-admin/ on " . gmdate( 'j F Y, H:i' ) . ' UTC';
		$headers = array( 'Content-Type: text/plain; charset=UTF-8' );
		if ( $user && is_email( $user->user_email ) ) {
			$headers[] = 'Reply-To: <' . $user->user_email . '>';
		}
		$ok = $this->mail( self::LETTER_MAIN, 'Test letter from the Contact page', $body, $headers );
		wp_safe_redirect( admin_url( 'options-general.php?page=pn-live&pn-done=' . ( $ok ? 'letter-sent' : 'letter-failed' ) ) );
		exit;
	}

	public function rest_refresh() {
		if ( '0' === (string) get_option( self::OPT . 'enabled', '1' ) ) {
			return new WP_REST_Response( array( 'status' => 'off' ), 200 );
		}
		if ( get_transient( self::OPT . 'ping' ) ) {
			return new WP_REST_Response( array( 'status' => 'wait' ), 429 );
		}
		set_transient( self::OPT . 'ping', 1, self::PING_GAP );
		return new WP_REST_Response( $this->refresh( false ), 200 );
	}

	private function clean_id( $id ) {
		$id = strtolower( trim( (string) $id ) );
		return preg_match( '/^pn-[a-z0-9-]{1,60}$/', $id ) ? $id : '';
	}

	/** A manifest key: a root id, or a root id and one post slug ("pn-disp@post-slug"). */
	private function clean_key( $key ) {
		$key = strtolower( trim( (string) $key ) );
		return preg_match( '/^pn-[a-z0-9-]{1,60}(@[a-z0-9_-]{1,190})?$/', $key ) ? $key : '';
	}

	/** A same-site path such as "/dear-zimbabwe/". */
	private function clean_path( $path ) {
		$path = strtolower( trim( (string) $path ) );
		return preg_match( '#^/[a-z0-9/_-]{0,200}$#', $path ) ? $path : '';
	}

	/** The slug of the post being shown, if any. */
	private function current_slug() {
		$post = function_exists( 'get_post' ) ? get_post() : null;
		if ( ! $post && function_exists( 'get_queried_object' ) ) {
			$post = get_queried_object();
		}
		return ( is_object( $post ) && ! empty( $post->post_name ) ) ? strtolower( (string) $post->post_name ) : '';
	}

	/** Same-site 301 redirects listed in the manifest (for example a duplicate post). */
	public function redirects() {
		if ( is_admin() || '0' === (string) get_option( self::OPT . 'enabled', '1' ) ) {
			return;
		}
		$manifest = $this->manifest();
		if ( empty( $manifest['redirects'] ) ) {
			return;
		}
		$path = isset( $_SERVER['REQUEST_URI'] ) ? strtolower( (string) wp_parse_url( wp_unslash( $_SERVER['REQUEST_URI'] ), PHP_URL_PATH ) ) : ''; // phpcs:ignore
		$path = '/' . trim( $path, '/' ) . '/';
		if ( isset( $manifest['redirects'][ $path ] ) ) {
			wp_safe_redirect( home_url( $manifest['redirects'][ $path ] ), 301 );
			exit;
		}
	}

	/**
	 * v1.8: answer a virtual page (a manifest page with "virtual": true) at its own address, when WordPress has none.
	 */
	public function virtual_page() {
		if ( ! $this->enabled() || ! function_exists( 'is_404' ) || ! is_404() ) {
			return;
		}
		$manifest = $this->manifest();
		if ( empty( $manifest['virtual'] ) ) {
			return;
		}
		$path = isset( $_SERVER['REQUEST_URI'] ) ? strtolower( (string) wp_parse_url( wp_unslash( $_SERVER['REQUEST_URI'] ), PHP_URL_PATH ) ) : ''; // phpcs:ignore
		$path = '/' . trim( $path, '/' ) . '/';
		if ( ! isset( $manifest['virtual'][ $path ] ) ) {
			return;
		}
		$id = $manifest['virtual'][ $path ];
		global $wp_query;
		if ( $wp_query instanceof WP_Query ) {
			$wp_query->is_404 = false;
		}
		$code = $this->live_code( $id );
		if ( null === $code ) {
			if ( $wp_query instanceof WP_Query ) {
				$wp_query->is_404 = true;
			}
			return;
		}
		status_header( 200 );
		$row   = $manifest['pages'][ $id ];
		$title = trim( (string) preg_replace( '/\s*\(root .*$/s', '', isset( $row['title'] ) ? (string) $row['title'] : '' ) );
		$title = '' !== $title ? $title : (string) get_bloginfo( 'name' );
		add_filter( 'pre_get_document_title', function () use ( $title ) {
			return esc_html( $title ) . ' &#8211; ' . esc_html( get_bloginfo( 'name' ) );
		}, 99 );
		add_filter( 'body_class', function ( $classes ) {
			$classes   = array_values( array_diff( (array) $classes, array( 'error404' ) ) );
			$classes[] = 'pn-virtual';
			return $classes;
		} );
		get_header();
		echo '<main id="pn-virtual-page" class="pn-virtual">' . $code . '</main>'; // phpcs:ignore WordPress.Security.EscapeOutput -- the repository's own page code, checked by live_code().
		get_footer();
		exit;
	}

	/** v1.4: leave a redirected address out of the Rank Math sitemap. */
	public function sitemap_entry( $url, $type = '', $object = null ) {
		if ( ! is_array( $url ) || empty( $url['loc'] ) || '0' === (string) get_option( self::OPT . 'enabled', '1' ) ) {
			return $url;
		}
		$manifest = $this->manifest();
		if ( empty( $manifest['redirects'] ) ) {
			return $url;
		}
		$path = strtolower( (string) wp_parse_url( (string) $url['loc'], PHP_URL_PATH ) );
		$path = '/' . trim( $path, '/' ) . '/';
		return isset( $manifest['redirects'][ $path ] ) ? false : $url;
	}

	private function forget_all() {
		global $wpdb;
		// Fresh copies and failure markers only; the last good copies stay as the safety net.
		$like1 = $wpdb->esc_like( '_transient_' . self::OPT . 'f_' ) . '%';
		$like2 = $wpdb->esc_like( '_transient_' . self::OPT . 'x_' ) . '%';
		$names = $wpdb->get_col( $wpdb->prepare( "SELECT option_name FROM {$wpdb->options} WHERE option_name LIKE %s OR option_name LIKE %s", $like1, $like2 ) ); // phpcs:ignore WordPress.DB.DirectDatabaseQuery
		foreach ( (array) $names as $name ) {
			delete_transient( substr( $name, strlen( '_transient_' ) ) );
		}
		$this->manifest = null;
	}

	/* ------------------------------------------------------------------ */
	/* Admin                                                               */
	/* ------------------------------------------------------------------ */

	public function action_links( $links ) {
		array_unshift( $links, '<a href="' . esc_url( admin_url( 'options-general.php?page=pn-live' ) ) . '">' . esc_html__( 'Settings', 'pn-live' ) . '</a>' );
		return $links;
	}

	public function admin_menu() {
		add_options_page( 'Perfect Nations Live', 'Perfect Nations Live', 'manage_options', 'pn-live', array( $this, 'admin_page' ) );
	}

	public function admin_page() {
		if ( ! current_user_can( 'manage_options' ) ) {
			return;
		}
		$manifest = $this->manifest();
		$log      = get_option( self::OPT . 'log', array() );
		$on       = '0' !== (string) get_option( self::OPT . 'enabled', '1' );
		$notice   = isset( $_GET['pn-done'] ) ? sanitize_key( wp_unslash( $_GET['pn-done'] ) ) : ''; // phpcs:ignore WordPress.Security.NonceVerification
		echo '<div class="wrap"><h1>Perfect Nations Live Pages</h1>';
		if ( 'refreshed' === $notice ) {
			echo '<div class="notice notice-success"><p>Refreshed. Every live page has been fetched again from GitHub and the page cache has been cleared.</p></div>';
		} elseif ( 'css' === $notice ) {
			echo '<div class="notice notice-success"><p>The Additional CSS from GitHub is served again.</p></div>';
		} elseif ( 'toggled' === $notice ) {
			echo '<div class="notice notice-success"><p>Saved.</p></div>';
		} elseif ( 'letter-sent' === $notice ) {
			echo '<div class="notice notice-success"><p>The test letter left the site, addressed to ' . esc_html( self::LETTER_MAIN ) . '. If it is not in that inbox within a few minutes, look in Spam; if it is there, or missing, install a mail plugin such as WP Mail SMTP and connect it to the mailbox of perfectnations.com.</p></div>';
		} elseif ( 'letter-failed' === $notice ) {
			echo '<div class="notice notice-error"><p>WordPress could not send the test letter. Until mail works, the Contact page opens each visitor&rsquo;s own email instead, so no letter is lost. A mail plugin such as WP Mail SMTP, connected to the mailbox of perfectnations.com, fixes this.</p></div>';
		}
		echo '<p>Pages listed below are served from the GitHub repository <code>' . esc_html( self::REPO ) . '</code> (branch <code>' . esc_html( self::BRANCH ) . '</code>), in place of the code pasted in their Elementor widget. A change merged into GitHub reaches the site within about a minute (GitHub tells the site; the site also checks by itself every ten minutes), or at once with Refresh now. Pages stay in the page cache until their code changes, so visitors never wait for GitHub.</p>';
		$meta = get_option( self::OPT . 'meta', array() );
		if ( is_array( $meta ) && ! empty( $meta['checked'] ) ) {
			echo '<p><strong>Last check:</strong> ' . esc_html( human_time_diff( (int) $meta['checked'] ) ) . ' ago' . ( ! empty( $meta['sha'] ) ? ', at commit <code>' . esc_html( substr( (string) $meta['sha'], 0, 7 ) ) . '</code>' : '' ) . ( ! empty( $meta['changed'] ) ? '. Last change: ' . esc_html( human_time_diff( (int) $meta['changed'] ) ) . ' ago.' : '.' ) . '</p>';
		}

		echo '<p><strong>Status:</strong> ' . ( $on ? 'Live pages are on.' : 'Live pages are off: every page shows its pasted code.' ) . '</p>';
		if ( ! empty( $manifest['css'] ) ) {
			$wp_css = function_exists( 'wp_get_custom_css_post' ) ? wp_get_custom_css_post() : null;
			$wp_raw = ( is_object( $wp_css ) && isset( $wp_css->post_content ) ) ? (string) $wp_css->post_content : '';
			$base   = (string) get_option( self::OPT . 'css_base', '' );
			$paused = '' !== $base && md5( $wp_raw ) !== $base;
			$copy   = get_option( self::OPT . 'l_' . substr( md5( $manifest['css'] ), 0, 16 ), '' );
			echo '<p><strong>Additional CSS:</strong> ' . ( $paused
				? 'paused. The Additional CSS in Appearance &gt; Customize was edited after the switch, so the WordPress copy is served.'
				: 'served from GitHub (<code>' . esc_html( $manifest['css'] ) . '</code>' . ( ! empty( $manifest['css_version'] ) ? ' v' . esc_html( $manifest['css_version'] ) : '' ) . ', ' . esc_html( (string) round( strlen( (string) $copy ) / 1024 ) ) . ' KB) in place of the ' . esc_html( (string) round( strlen( $wp_raw ) / 1024 ) ) . ' KB kept in Appearance &gt; Customize, which stays as the fallback.' ) . '</p>';
			if ( $paused ) {
				echo '<form method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '" style="margin:0 0 16px 0">';
				wp_nonce_field( 'pn_live_css_reset' );
				echo '<input type="hidden" name="action" value="pn_live_css_reset"><button class="button">Use the GitHub copy again</button></form>';
			}
		}

		echo '<form method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '" style="display:inline-block;margin:0 8px 16px 0">';
		wp_nonce_field( 'pn_live_refresh' );
		echo '<input type="hidden" name="action" value="pn_live_refresh"><button class="button button-primary">Refresh now</button></form>';

		echo '<form method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '" style="display:inline-block;margin:0 8px 16px 0">';
		wp_nonce_field( 'pn_live_export' );
		echo '<input type="hidden" name="action" value="pn_live_export"><button class="button">Export page code</button></form>';

		echo '<form method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '" style="display:inline-block;margin:0 0 16px 0">';
		wp_nonce_field( 'pn_live_toggle' );
		echo '<input type="hidden" name="action" value="pn_live_toggle"><button class="button">' . ( $on ? 'Turn live pages off' : 'Turn live pages on' ) . '</button></form>';

		echo '<h2>Letters from the Contact page</h2><p>Letters are sent straight from the site to <code>' . esc_html( self::LETTER_MAIN ) . '</code> (Art of Nations: <code>' . esc_html( self::LETTER_ART ) . '</code>), with Reply-To set to the writer, so pressing Reply answers them. Nothing is kept on the site. If the site cannot send, the page opens the visitor&rsquo;s own email instead.</p>';
		$letters = get_option( self::OPT . 'letters', array() );
		if ( is_array( $letters ) && ! empty( $letters['last'] ) ) {
			echo '<p><strong>Last letter sent:</strong> ' . esc_html( human_time_diff( (int) $letters['last'] ) ) . ' ago.</p>';
		}
		echo '<form method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '" style="margin:0 0 16px 0">';
		wp_nonce_field( 'pn_live_test_letter' );
		echo '<input type="hidden" name="action" value="pn_live_test_letter"><button class="button">Send a test letter</button></form>';

		echo '<h2>Newsletter for new members</h2>';
		echo '<p>Whoever joins the Observer Portal or becomes a Co-Designer is subscribed once to State of Nations, the Jetpack newsletter. Jetpack sends its own confirmation email; every newsletter keeps its unsubscribe link.</p>';
		echo '<p>Jetpack newsletter: <strong>' . ( $this->newsletter_ready() ? 'reachable' : 'not reachable (turn on Jetpack &gt; Settings &gt; Newsletter)' ) . '</strong>. Members subscribed so far: <strong>' . (int) get_option( self::OPT . 'news_count', 0 ) . '</strong>. Not subscribed (Jetpack unreachable at the time): <strong>' . (int) get_option( self::OPT . 'news_missed', 0 ) . '</strong>.</p>';
		PN_Design_Studio::instance()->admin_section();

		echo '<h2>Members-only data</h2>';
		$keys = $this->vault_keys( true );
		if ( null === $keys ) {
			echo '<p>This server could not make its key pair (the PHP OpenSSL extension is needed). Members-only data stays locked for everyone until it can.</p>';
		} else {
			echo '<p>The full data sets are sealed for this site alone. The build seals them with the public key below (copy it into the repository as <code>data/vault/site-public-key.pem</code>); only this site can open them, and it shows them only to members with the listed Paid Memberships Pro levels and to administrators. The private key never leaves the site. Key id: <code>' . esc_html( $keys['kid'] ) . '</code>.</p>';
			echo '<textarea readonly rows="6" style="width:100%;max-width:760px;font-family:monospace;font-size:12px">' . esc_textarea( $keys['public'] ) . '</textarea>';
			$sets = isset( $manifest['members'] ) ? $manifest['members'] : array();
			if ( empty( $sets ) ) {
				echo '<p>No members-only set is listed in the manifest yet.</p>';
			} else {
				echo '<table class="widefat striped" style="max-width:980px;margin-top:12px"><thead><tr><th>Set</th><th>File</th><th>Levels</th><th>Download</th><th>Opens on this site</th></tr></thead><tbody>';
				foreach ( $sets as $set => $row ) {
					$open = null !== $this->vault_open( $row['file'] );
					echo '<tr><td><code>' . esc_html( $set ) . '</code></td><td><code>' . esc_html( $row['file'] ) . '</code></td><td>' . esc_html( implode( ', ', $row['levels'] ) ) . '</td><td>' . esc_html( implode( ', ', $row['download'] ) ) . '</td><td>' . ( $open ? 'Yes' : 'Not yet (sealed with another key, or not fetched yet)' ) . '</td></tr>';
				}
				echo '</tbody></table>';
			}
		}

		echo '<h2>Live pages</h2>';
		if ( empty( $manifest['pages'] ) ) {
			echo '<p>The page list could not be read from GitHub yet. Press Refresh now; if it stays empty, the site may not be able to reach raw.githubusercontent.com.</p>';
		} else {
			echo '<table class="widefat striped" style="max-width:980px"><thead><tr><th>Root id</th><th>Page</th><th>Version</th><th>File</th><th>Last fetched</th></tr></thead><tbody>';
			foreach ( $manifest['pages'] as $id => $row ) {
				$file = isset( $row['file'] ) ? (string) $row['file'] : '';
				$when = ( is_array( $log ) && isset( $log[ $file ]['time'] ) ) ? human_time_diff( (int) $log[ $file ]['time'] ) . ' ago' : 'Not yet (fetched at the next check)';
				echo '<tr><td><code>' . esc_html( $id ) . '</code></td><td>' . esc_html( isset( $row['title'] ) ? $row['title'] : '' ) . '</td><td>' . esc_html( isset( $row['version'] ) ? $row['version'] : '' ) . '</td><td><code>' . esc_html( $file ) . '</code></td><td>' . esc_html( $when ) . '</td></tr>';
			}
			echo '</tbody></table>';
			if ( ! empty( $manifest['redirects'] ) ) {
				echo '<h2>Redirects</h2><ul>';
				foreach ( $manifest['redirects'] as $from => $to ) {
					echo '<li><code>' . esc_html( $from ) . '</code> &rarr; <code>' . esc_html( $to ) . '</code></li>';
				}
				echo '</ul>';
			}
			if ( ! empty( $manifest['updated'] ) ) {
				echo '<p>Page list updated ' . esc_html( $manifest['updated'] ) . '.</p>';
			}
		}
		echo '<h2>Export page code</h2><p>Downloads one file with the code pasted in every Perfect Nations widget on the site (every Custom HTML widget whose code has a root id beginning <code>pn-</code>). Upload that file in the Claude conversation, and every page can be updated in GitHub at once.</p>';
		echo '<h2>To see the pasted version</h2><p>While signed in as an administrator, add <code>?pn-live=off</code> to any page address.</p>';
		echo '</div>';
	}

	public function handle_refresh() {
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_die( 'Not allowed.' );
		}
		check_admin_referer( 'pn_live_refresh' );
		$this->forget_all();
		$this->refresh( true );
		do_action( 'litespeed_purge_all' );
		if ( class_exists( '\\Elementor\\Plugin' ) && isset( \Elementor\Plugin::$instance->files_manager ) ) {
			\Elementor\Plugin::$instance->files_manager->clear_cache();
		}
		if ( function_exists( 'rocket_clean_domain' ) ) {
			rocket_clean_domain();
		}
		wp_safe_redirect( admin_url( 'options-general.php?page=pn-live&pn-done=refreshed' ) );
		exit;
	}

	public function handle_toggle() {
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_die( 'Not allowed.' );
		}
		check_admin_referer( 'pn_live_toggle' );
		$on = '0' !== (string) get_option( self::OPT . 'enabled', '1' );
		update_option( self::OPT . 'enabled', $on ? '0' : '1', true );
		do_action( 'litespeed_purge_all' );
		wp_safe_redirect( admin_url( 'options-general.php?page=pn-live&pn-done=toggled' ) );
		exit;
	}

	public function handle_export() {
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_die( 'Not allowed.' );
		}
		check_admin_referer( 'pn_live_export' );
		$out   = array();
		$posts = get_posts( array(
			'post_type'      => array( 'page', 'post', 'elementor_library' ),
			'post_status'    => array( 'publish', 'draft', 'private', 'pending', 'future' ),
			'posts_per_page' => -1,
			'fields'         => 'ids',
			'no_found_rows'  => true,
		) );
		foreach ( $posts as $pid ) {
			$codes = array();
			$raw   = get_post_meta( $pid, '_elementor_data', true );
			if ( is_string( $raw ) && '' !== $raw ) {
				$tree = json_decode( $raw, true );
				$this->collect( $tree, $codes );
			} elseif ( is_array( $raw ) ) {
				$this->collect( $raw, $codes );
			}
			$content = (string) get_post_field( 'post_content', $pid );
			if ( empty( $codes ) && false !== strpos( $content, 'id="pn-' ) ) {
				$codes[] = $content;
			}
			foreach ( $codes as $code ) {
				if ( ! preg_match( '/\bid\s*=\s*["\'](pn-[a-z0-9-]{1,60})["\']/i', $code, $m ) ) {
					continue;
				}
				$out[] = array(
					'post_id'   => (int) $pid,
					'post_type' => get_post_type( $pid ),
					'status'    => get_post_status( $pid ),
					'title'     => get_the_title( $pid ),
					'slug'      => get_post_field( 'post_name', $pid ),
					'url'       => get_permalink( $pid ),
					'modified'  => get_post_modified_time( 'c', true, $pid ),
					'root'      => strtolower( $m[1] ),
					'header'    => substr( trim( strtok( $code, "\n" ) ), 0, 300 ),
					'bytes'     => strlen( $code ),
					'code'      => $code,
				);
			}
		}
		$body = wp_json_encode( array(
			'site'     => home_url( '/' ),
			'exported' => gmdate( 'c' ),
			'plugin'   => self::VERSION,
			'count'    => count( $out ),
			'widgets'  => $out,
		), JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES );
		nocache_headers();
		header( 'Content-Type: application/json; charset=utf-8' );
		header( 'Content-Disposition: attachment; filename="pn-pages-export-' . gmdate( 'Y-m-d' ) . '.json"' );
		echo $body; // phpcs:ignore WordPress.Security.EscapeOutput
		exit;
	}

	/**
	 * Every Custom HTML widget's code in an Elementor element tree.
	 *
	 * @param mixed $elements Elements.
	 * @param array $codes    Collected code.
	 */
	private function collect( $elements, &$codes ) {
		if ( ! is_array( $elements ) ) {
			return;
		}
		foreach ( $elements as $el ) {
			if ( ! is_array( $el ) ) {
				continue;
			}
			if ( isset( $el['elType'], $el['widgetType'] ) && 'widget' === $el['elType'] && 'html' === $el['widgetType'] && ! empty( $el['settings']['html'] ) && is_string( $el['settings']['html'] ) ) {
				$codes[] = $el['settings']['html'];
			}
			if ( ! empty( $el['elements'] ) ) {
				$this->collect( $el['elements'], $codes );
			}
		}
	}
}

PN_Live_Pages::instance();

/**
 * v1.9: the Perfect Nations Design Studio, the community of Co-Designers (BuddyPress).
 * Everything here waits for BuddyPress and Paid Memberships Pro; without them it does nothing.
 */
final class PN_Design_Studio {

	const AJAX_PREFIXES = array( 'activity_', 'get_single_activity_content', 'delete_activity', 'new_activity_comment', 'post_update', 'bp_', 'blogs_filter', 'groups_', 'friends_', 'messages_', 'members_', 'notifications_', 'xprofile_', 'gamipress_', 'em_', 'better_messages_' );  // v1.15: GamiPress, Events Manager, Better Messages
	const FIELDS        = array(
		array( 'Role and organisation', 'textbox', 'Your role, and the organisation you serve.' ),
		array( 'Based in', 'textbox', 'The city and nation you work from.' ),
		array( 'What I bring to the Design Studio', 'textarea', 'The nations you would co-design, and what you bring to them.' ),
		array( 'Nations on my cover', 'textbox', 'Up to six nations for the cover of your page, separated by commas, for example: India, Barbados, Kenya.' ),  // v1.12
	);

	/** @var PN_Design_Studio|null */
	private static $instance = null;

	/** @var array|null */
	private $ids = null;

	public static function instance() {
		if ( null === self::$instance ) {
			self::$instance = new self();
		}
		return self::$instance;
	}

	private function __construct() {
		add_filter( 'body_class', array( $this, 'body_class' ) );
		add_action( 'template_redirect', array( $this, 'go' ), 2 );
		add_action( 'template_redirect', array( $this, 'gate' ), 3 );
		add_action( 'admin_init', array( $this, 'ajax_gate' ), 1 );
		add_filter( 'rest_pre_dispatch', array( $this, 'rest_gate' ), 10, 3 );
		add_action( 'bp_invitations_accepted_invite', array( $this, 'invitation_accepted' ), 20 );
		add_filter( 'bp_user_can', array( $this, 'user_can' ), 20, 5 );
		add_filter( 'bp_after_has_members_parse_args', array( $this, 'directory_args' ) );
		add_filter( 'bp_members_suggestions_query_args', array( $this, 'suggestion_args' ) );
		add_action( 'messages_message_before_save', array( $this, 'message_before_save' ) );
		add_action( 'bp_before_member_header_meta', array( $this, 'member_head' ) );  // v1.11 (was invited_by)
		add_action( 'bp_before_group_header_meta', array( $this, 'group_head' ) );  // v1.11
		add_action( 'bp_directory_members_item', array( $this, 'member_card' ) );  // v1.11
		add_filter( 'bp_core_fetch_avatar_no_grav', array( $this, 'group_no_grav' ), 10, 2 );  // v1.11
		add_filter( 'bp_core_default_avatar_group', array( $this, 'group_avatar' ), 10, 2 );  // v1.11
		add_filter( 'bp_nouveau_feedback_messages', array( $this, 'feedback' ) );  // v1.11
		add_action( 'bp_init', array( $this, 'fields_once' ), 99 );  // v1.12.1
		add_action( 'add_attachment', array( $this, 'portraits_reset' ) );  // v1.11
		add_action( 'delete_attachment', array( $this, 'portraits_reset' ) );
		add_action( 'admin_post_pn_live_studio_setup', array( $this, 'handle_setup' ) );
		// v1.14: the forums of the Nation Studios (bbPress) and the email digests (BuddyPress Group Email Subscription)
		add_action( 'template_redirect', array( $this, 'forum_gate' ), 3 );
		add_action( 'init', array( $this, 'early_gate' ), 0 );  // v1.15: Events Manager answers its feeds and AJAX at init
		add_filter( 'register_post_type_args', array( $this, 'forum_type_args' ), 20, 2 );
		add_filter( 'register_taxonomy_args', array( $this, 'forum_taxonomy_args' ), 20, 2 );
		add_filter( 'wp_sitemaps_post_types', array( $this, 'sitemap_types' ) );
		add_filter( 'wp_sitemaps_taxonomies', array( $this, 'sitemap_taxonomies' ) );
		add_filter( 'jetpack_sitemap_post_types', array( $this, 'jetpack_sitemap_types' ) );
		add_filter( 'rank_math/sitemap/exclude_post_type', array( $this, 'rank_math_exclude_type' ), 10, 2 );
		add_filter( 'rank_math/sitemap/exclude_taxonomy', array( $this, 'rank_math_exclude_taxonomy' ), 10, 2 );
		add_filter( 'ass_default_subscription_level', array( $this, 'digest_default' ), 10, 2 );
		add_action( 'admin_init', array( $this, 'forums_once' ), 20 );
		add_action( 'admin_init', array( $this, 'defaults_once' ), 25 );  // v1.16: the community's default settings
		add_action( 'shutdown', array( $this, 'forums_more' ), 100 );       // v1.19: forums made after activation, 25 a visit
		// v1.17: the Studio home, likes and the phone bar
		add_filter( 'bp_nouveau_get_activity_entry_buttons', array( $this, 'like_button' ), 20, 2 );
		add_filter( 'gettext', array( $this, 'studio_words' ), 20, 3 );
		add_action( 'wp_footer', array( $this, 'studio_js' ), 30 );
		add_filter( 'bp_replace_the_content', array( $this, 'studio_head' ), 99 );  // v1.9.1
		add_action( 'template_redirect', array( $this, 'approve' ), 1 );  // v1.10
	}

	/* ---- v1.10: Approve and invite, from the request email -------------------------------------------- */

	/** The lines added under a request for an invitation, with its one-click link. */
	public function approve_note( $name, $email, $nation = '' ) {
		$url  = add_query_arg( 'pn-approve', $this->approve_token( $email, $name, $nation ), home_url( '/design-studio/' ) );
		$who  = '' !== $name ? $name : $email;
		return "\n\n\u{2014}\nApprove and invite " . $who . ' (' . $email . ') to the Perfect Nations Design Studio, in one click:' . "\n" . $url . "\n\n"
			. 'The link sends ' . $who . ' a Design Studio invitation from you. ' . $who . ' then chooses a name and password and becomes a Co-Designer at once. '
			. 'If ' . $who . ' already has an account on the site, the same link makes them a Co-Designer. The link works only when you are signed in to perfectnations.com as an administrator, for 30 days.' . "\n";
	}

	private function approve_key() {
		return wp_salt( 'auth' ) . '|pn-approve';
	}

	private function approve_token( $email, $name, $nation ) {
		$json = wp_json_encode( array( 'e' => (string) $email, 'n' => (string) $name, 'c' => (string) $nation, 'x' => time() + 30 * DAY_IN_SECONDS ) );
		$body = rtrim( strtr( base64_encode( (string) $json ), '+/', '-_' ), '=' );
		return $body . '.' . substr( hash_hmac( 'sha256', $body, $this->approve_key() ), 0, 40 );
	}

	/** @return array|null The signed request (e, n, c), or null if the link is altered or past its 30 days. */
	private function approve_read( $token ) {
		$parts = explode( '.', (string) $token );
		if ( 2 !== count( $parts ) || '' === $parts[0] ) {
			return null;
		}
		$want = substr( hash_hmac( 'sha256', $parts[0], $this->approve_key() ), 0, 40 );
		if ( ! hash_equals( $want, $parts[1] ) ) {
			return null;
		}
		$raw = base64_decode( strtr( $parts[0], '-_', '+/' ), true );
		$d   = false === $raw ? null : json_decode( $raw, true );
		if ( ! is_array( $d ) || empty( $d['e'] ) || ! is_email( $d['e'] ) || empty( $d['x'] ) || (int) $d['x'] < time() ) {
			return null;
		}
		return array( 'e' => (string) $d['e'], 'n' => isset( $d['n'] ) ? (string) $d['n'] : '', 'c' => isset( $d['c'] ) ? (string) $d['c'] : '' );
	}

	/** The short page that says what the link did. */
	private function approve_done( $title, $text, $links = array() ) {
		$html = '<p style="margin:0 0 6px;font-size:12px;letter-spacing:.24em;text-transform:uppercase;color:#7E5A0C">The Perfect Nations Design Studio</p>'
			. '<h1 style="margin:0 0 12px;font-size:26px;line-height:1.15;color:#0B3D45">' . esc_html( $title ) . '</h1>'
			. '<p style="font-size:16px;line-height:1.5">' . esc_html( $text ) . '</p>';
		foreach ( $links as $label => $href ) {
			$html .= '<p><a href="' . esc_url( $href ) . '">' . esc_html( $label ) . '</a></p>';
		}
		wp_die( $html, esc_html( $title ), array( 'response' => 200 ) ); // phpcs:ignore WordPress.Security.EscapeOutput
	}

	/** /design-studio/?pn-approve=<token>: send the invitation, for an administrator only. */
	public function approve() {
		if ( is_admin() || empty( $_GET['pn-approve'] ) ) { // phpcs:ignore WordPress.Security.NonceVerification
			return;
		}
		nocache_headers();
		header( 'X-LiteSpeed-Cache-Control: no-cache' );
		do_action( 'litespeed_control_set_nocache', 'Perfect Nations Live: Approve and invite' );
		if ( ! is_user_logged_in() ) {
			wp_safe_redirect( wp_login_url( $this->current_url() ) );
			exit;
		}
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_safe_redirect( home_url( '/design-studio/' ) );
			exit;
		}
		$studio = home_url( '/design-studio/' );
		$r      = $this->approve_read( sanitize_text_field( wp_unslash( $_GET['pn-approve'] ) ) ); // phpcs:ignore WordPress.Security.NonceVerification
		if ( null === $r ) {
			$this->approve_done( 'This link has expired', 'Approval links work for 30 days and only as they were sent. Invite the person from the Design Studio instead.', array( 'Invite a Co-Designer' => add_query_arg( 'go', 'invite', $studio ) ) );
		}
		if ( ! $this->ready() || ! function_exists( 'bp_members_invitations_invite_user' ) ) {
			$this->approve_done( 'The Design Studio is not ready', 'BuddyPress, its member invitations and Paid Memberships Pro must all be active. Nothing was sent.', array( 'Settings > Perfect Nations Live' => admin_url( 'options-general.php?page=pn-live' ) ) );
		}
		$email = $r['e'];
		$who   = '' !== $r['n'] ? $r['n'] : $email;
		$me    = get_current_user_id();
		$user  = get_user_by( 'email', $email );
		if ( $user ) {
			if ( $this->is_co_designer( $user->ID ) ) {
				$this->approve_done( $who . ' is already a Co-Designer', 'Nothing more is needed.', array( 'Open their profile' => bp_members_get_user_url( $user->ID ), 'Back to the Design Studio' => $studio ) );
			}
			pmpro_changeMembershipLevel( $this->level(), $user->ID );
			update_user_meta( $user->ID, 'pn_invited_by', $me );
			update_user_meta( $user->ID, 'pn_co_designer_since', gmdate( 'Y-m-d' ) );
			$this->ids = null;
			$this->seen( $user->ID );
			wp_mail(
				$email,
				'You are now a Co-Designer of the Perfect Nations Design Studio',
				'Dear ' . $who . ",\n\nWelcome to the Perfect Nations Design Studio. Every nation is now open to you in full, with the community of Co-Designers: your profile, a Design Studio for each nation and private messages.\n\nSign in and enter the Studio: " . add_query_arg( 'go', 'studio', $studio ) . "\n\nWith best regards,\n" . wp_get_current_user()->display_name . "\nPerfect Nations\n",
				array( 'Content-Type: text/plain; charset=UTF-8' )
			);
			$this->approve_done( $who . ' is now a Co-Designer', $who . ' already had an account on the site, so the Co-Designer membership was given at once, and a welcome email went to ' . $email . '.', array( 'Open their profile' => bp_members_get_user_url( $user->ID ), 'Back to the Design Studio' => $studio ) );
		}
		if ( function_exists( 'bp_user_has_opted_out' ) && bp_user_has_opted_out( $email ) ) {
			$this->approve_done( 'No invitation was sent', $email . ' has asked this site not to send invitations.', array( 'Back to the Design Studio' => $studio ) );
		}
		$note = 'Dear ' . $who . ",\n\nThank you for writing to Perfect Nations. I would be glad to welcome you as a Co-Designer in the Perfect Nations Design Studio, where we design and finance basic standards of living for everyone, nation by nation"
			. ( '' !== $r['c'] && 'Several nations' !== $r['c'] ? ', with Perfect ' . $r['c'] . ' among them' : '' ) . ".\n\n" . wp_get_current_user()->display_name;
		$id = bp_members_invitations_invite_user( array( 'invitee_email' => $email, 'inviter_id' => $me, 'content' => $note, 'send_invite' => 1 ) );
		$list = function_exists( 'bp_get_members_invitations_list_invites_permalink' ) ? bp_get_members_invitations_list_invites_permalink( $me ) : $studio;
		if ( ! $id ) {
			$this->approve_done( 'The invitation could not be sent', 'BuddyPress did not send an invitation to ' . $email . '. Member invitations may be off (Settings > BuddyPress > Options), or the site could not send mail.', array( 'Your invitations' => $list, 'Back to the Design Studio' => $studio ) );
		}
		$this->approve_done( 'Invitation sent to ' . $who, 'An invitation from you is on its way to ' . $email . '. When ' . $who . ' accepts, they choose a name and password and become a Co-Designer at once.', array( 'Your invitations' => $list, 'Back to the Design Studio' => $studio ) );
	}

	/* ---- v1.11: the Design Studio in colour, with the Nation Portraits --------------------------------- */

	/** v1.12.1 (Preeti Sinha: "use different shades of gold"): the Studio's shades of gold, from champagne to deep gold. */
	const PALETTE = array( '#E3C258', '#C9A13F', '#F0D68F', '#B48A2C', '#8E6A14', '#EDD27C', '#D4AF37', '#A67C1E' );

	/** The four Nation Portraits painted before the series took the name pn-portrait-<slug> (their 768 px copies). */
	const OWN_PORTRAITS = array(
		'afghanistan' => '2026/07/afghanistan-hindu-kush-in-bloom.png-768x768.png',
		'barbados'    => '2026/07/barbado-trident-in-bloom-768x768.png',
		'kenya'       => '2026/10/vibrant-floral-artwork-mountain-768x960.png',
		'rwanda'      => '2026/08/Thousand-Hills-in-Bloom-Rwanda-1-768x1020.png',
	);

	/** @var array|null */
	private $portraits = null;

	/**
	 * Every Nation Portrait in the Media Library, as slug => array( 'p' => the colours edition (768 px), 'p3' => the
	 * same at 300 px, 'f' => the flag edition (1024 px), 'f3' => the same at 300 px ). Found by file name
	 * (pn-portrait-<slug>, pn-portrait-flag-<slug>), so each new painting joins by itself; kept for twelve hours,
	 * and forgotten whenever a file is added to or deleted from the Media Library.
	 */
	public function portraits() {
		if ( null !== $this->portraits ) {
			return $this->portraits;
		}
		$got = get_transient( 'pn_live_portraits_2' );
		if ( is_array( $got ) ) {
			$this->portraits = $got;
			return $got;
		}
		global $wpdb;
		$rows    = $wpdb->get_results( "SELECT p.ID AS id, m.meta_value AS file FROM {$wpdb->posts} p INNER JOIN {$wpdb->postmeta} m ON m.post_id = p.ID AND m.meta_key = '_wp_attached_file' WHERE p.post_type = 'attachment' AND m.meta_value LIKE '%pn-portrait-%' ORDER BY p.ID ASC" ); // phpcs:ignore WordPress.DB
		$nations = PN_Live_Pages::instance()->blueprint_nations();
		$out     = array();
		foreach ( (array) $rows as $r ) {
			$base = strtolower( (string) pathinfo( (string) $r->file, PATHINFO_FILENAME ) );
			if ( ! preg_match( '/^pn-portrait-(flag-)?([a-z0-9-]+?)(?:-scaled)?(?:-\d+)?$/', $base, $m ) ) {
				continue;
			}
			$slug = $m[2];
			// v1.21.1: the walls and covers cannot carry the flag editions' note, so they show colours editions only
			if ( $m[1] ) {
				continue;
			}
			if ( $nations && ! isset( $nations[ $slug ] ) ) {
				continue;
			}
			$id    = (int) $r->id;
			$small = wp_get_attachment_image_url( $id, 'medium' );
			$big   = wp_get_attachment_image_url( $id, $m[1] ? 'large' : 'medium_large' );
			$big   = $big ? $big : wp_get_attachment_url( $id );
			if ( ! $big ) {
				continue;
			}
			$k                        = $m[1] ? 'f' : 'p';
			$out[ $slug ][ $k ]       = $big;
			$out[ $slug ][ $k . '3' ] = $small ? $small : $big;
		}
		$up = wp_get_upload_dir();
		foreach ( self::OWN_PORTRAITS as $slug => $file ) {
			if ( empty( $out[ $slug ]['p'] ) && ! empty( $up['baseurl'] ) && ( ! $nations || isset( $nations[ $slug ] ) ) ) {
				$out[ $slug ]['p']  = trailingslashit( $up['baseurl'] ) . $file;
				$out[ $slug ]['p3'] = $out[ $slug ]['p'];
			}
		}
		set_transient( 'pn_live_portraits_2', $out, 12 * HOUR_IN_SECONDS );
		$this->portraits = $out;
		return $out;
	}

	/** A file added to or deleted from the Media Library may be a new Nation Portrait. */
	public function portraits_reset() {
		delete_transient( 'pn_live_portraits_2' );
		$this->portraits = null;
	}

	/**
	 * Up to $n portraits at 300 px, colours and flag editions mixed, at most one for each nation, in an order that
	 * changes with $seed (the day, or the Co-Designer). $first, a nation's slug (v1.12: or a list of them, each
	 * "<slug>" or "<slug>+flag"), leads when it has a portrait.
	 */
	private function tiles( $n, $seed, $first = '' ) {
		$pics = array();
		foreach ( $this->portraits() as $slug => $p ) {
			if ( ! empty( $p['p3'] ) ) {
				$pics[ $slug ] = $p['p3'];
			}
			if ( ! empty( $p['f3'] ) ) {
				$pics[ $slug . '+flag' ] = $p['f3'];
			}
		}
		$keys = array_keys( $pics );
		usort(
			$keys,
			function ( $a, $b ) use ( $seed ) {
				return crc32( $a . '|' . $seed ) <=> crc32( $b . '|' . $seed );
			}
		);
		$lead = array();
		foreach ( array_reverse( array_filter( (array) $first ) ) as $f ) {
			$f = (string) $f;
			// v1.12: a nation chosen with "+flag" leads with its flag edition; otherwise its colours edition, then the flag
			$lead = array_merge( '+flag' === substr( $f, -5 ) ? array( $f, substr( $f, 0, -5 ) ) : array( $f, $f . '+flag' ), $lead );
		}
		$keys = array_merge( $lead, $keys );
		$out  = array();
		$used = array();
		foreach ( $keys as $k ) {
			$slug = str_replace( '+flag', '', $k );
			if ( count( $out ) >= $n || isset( $used[ $slug ] ) || ! isset( $pics[ $k ] ) ) {
				continue;
			}
			$out[ $k ]     = $pics[ $k ];
			$used[ $slug ] = true;
		}
		return $out;
	}

	/** The wall of Nation Portraits in the band: three rows that drift, a new mix each day. */
	private function wall() {
		$pics = array_values( $this->tiles( 21, gmdate( 'Y-m-d' ) ) );
		if ( count( $pics ) < 9 ) {
			return '';
		}
		$html = '';
		foreach ( array_chunk( $pics, (int) ceil( count( $pics ) / 3 ) ) as $i => $row ) {
			$imgs = '';
			foreach ( $row as $src ) {
				$imgs .= '<img src="' . esc_url( $src ) . '" alt="" width="300" height="300" decoding="async">';
			}
			$html .= '<div class="pn-ds-wall__row pn-ds-wall__row--' . ( $i + 1 ) . '"><div class="pn-ds-wall__run">' . $imgs . $imgs . '</div></div>';
		}
		return '<div class="pn-ds-wall" aria-hidden="true"><div class="pn-ds-wall__tilt">' . $html . '</div></div>';
	}

	/** The line under the title of The Studio, Nation Studios and Co-Designers. */
	private function lead() {
		if ( function_exists( 'bp_is_activity_directory' ) && bp_is_activity_directory() ) {
			return "Every Co-Designer\u{2019}s news, from every nation, in one place.";
		}
		if ( function_exists( 'bp_is_groups_directory' ) && bp_is_groups_directory() ) {
			$n = count( PN_Live_Pages::instance()->blueprint_nations() );
			return $n > 0 ? sprintf( 'A Design Studio for each of the %d nations. Join the ones you will help design.', $n ) : 'A Design Studio for every nation. Join the ones you will help design.';
		}
		if ( function_exists( 'bp_is_members_directory' ) && bp_is_members_directory() ) {
			return 'The people designing Perfect Nations, each one invited by a member.';
		}
		return '';
	}

	/**
	 * v1.9.1: the band that opens every page of the Design Studio: its name, the page's title and the Studio's menu.
	 * v1.11: in colour. The Studio, Nation Studios, Co-Designers and the sign-up carry the wall of Nation Portraits
	 * and a line of their own. A Co-Designer's page and a nation's studio keep the band slim (their own head carries
	 * the name), and a nation's studio takes its flag edition as its cover.
	 */
	public function studio_head( $content ) {
		if ( ! $this->ready() || ! function_exists( 'is_buddypress' ) || ! is_buddypress() ) {
			return $content;
		}
		$join  = ( function_exists( 'bp_is_register_page' ) && bp_is_register_page() ) || ( function_exists( 'bp_is_activation_page' ) && bp_is_activation_page() );
		$item  = ! $join && ( ( function_exists( 'bp_is_user' ) && bp_is_user() ) || ( function_exists( 'bp_is_group' ) && bp_is_group() ) );
		$title = $join ? 'Join the Perfect Nations Design Studio' : wp_strip_all_tags( (string) get_the_title() );
		$nav   = '';
		if ( ! $join && $this->is_co_designer() ) {
			$uid   = get_current_user_id();
			$links = array();
			if ( bp_is_active( 'activity' ) ) {
				$links[] = array( 'The Studio', bp_get_activity_directory_permalink() );
			}
			if ( bp_is_active( 'groups' ) ) {
				$links[] = array( 'Nation Studios', bp_get_groups_directory_url() );
			}
			$links[] = array( 'Co-Designers', bp_get_members_directory_permalink() );
			if ( bp_is_active( 'messages' ) ) {
				$links[] = array( 'Messages', bp_members_get_user_url( $uid, bp_members_get_path_chunks( array( bp_get_messages_slug() ) ) ) );
			}
			if ( function_exists( 'bp_get_members_invitations_send_invites_permalink' ) && bp_get_members_invitations_allowed() ) {
				$links[] = array( 'Invite', bp_get_members_invitations_send_invites_permalink( $uid ) );
			}
			$links[] = array( 'Your profile', bp_members_get_user_url( $uid ) );
			$here    = $this->current_url();
			$best    = '';
			foreach ( $links as $l ) {
				if ( 0 === strpos( $here, untrailingslashit( $l[1] ) ) && strlen( $l[1] ) > strlen( $best ) ) {
					$best = $l[1];
				}
			}
			foreach ( $links as $l ) {
				$nav .= '<a href="' . esc_url( $l[1] ) . '"' . ( $l[1] === $best ? ' class="is-on" aria-current="page"' : '' ) . '>' . esc_html( $l[0] ) . '</a>';
			}
			$nav = '<nav class="pn-ds-nav" aria-label="The Design Studio">' . $nav . '</nav>';
		}
		$line = $join ? 'A Co-Designer invited you. Choose your name and password, and every nation opens to you in full.' : ( $item ? '' : $this->lead() );
		$wall = $item ? '' : $this->wall();
		$head = $item ? '' : '<h1 class="pn-ds-title">' . esc_html( $title ) . '</h1>' . ( '' !== $line ? '<p class="pn-ds-line">' . esc_html( $line ) . '</p>' : '' );
		$home = ! $join && ! $item && $this->is_studio_home();  // v1.17
		$cls  = 'pn-ds-head' . ( $item ? ' pn-ds-head--item' : '' ) . ( '' !== $wall ? ' pn-ds-head--wall' : '' ) . ( $home ? ' pn-ds-head--home' : '' );
		if ( $home ) {
			$content = '<div class="pn-fb">' . $this->home_left() . '<div class="pn-fb-main">' . $this->people_block( 'strip' ) . $content . '</div>' . $this->home_right() . '</div>';
		}
		$bar = ( ! $join && $this->is_co_designer() ) ? $this->phone_bar() : '';
		return ( $item ? $this->cover_style() : '' )
			. '<header class="' . $cls . '">' . $wall . '<div class="pn-ds-head__in"><p class="pn-ds-eb"><a href="' . esc_url( home_url( '/design-studio/' ) ) . '">The Perfect Nations Design Studio</a></p>'
			. $head . $nav . '</div><span class="pn-ds-spectrum" aria-hidden="true"></span></header>' . $content . $bar;
	}

	/* ===== v1.17: the Studio home, in the manner of a social network ===== */

	/** Small line icons for the Studio menu (24 x 24, stroked in currentColor). */
	const ICONS = array(
		'feed'    => '<path d="M4 5h16M4 12h16M4 19h10"/>',
		'studios' => '<path d="M3 21V9l9-6 9 6v12"/><path d="M9 21v-7h6v7"/>',
		'people'  => '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17.5" cy="9" r="2.5"/><path d="M16 14.2c2.9.3 5 2.7 5 5.8"/>',
		'chat'    => '<path d="M4 5h16v11H9l-5 4z"/>',
		'bell'    => '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
		'events'  => '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
		'invite'  => '<circle cx="10" cy="8" r="3.4"/><path d="M3 20c0-3.6 3.1-6.4 7-6.4"/><path d="M18 13v7M14.5 16.5h7"/>',
		'me'      => '<circle cx="12" cy="8" r="3.6"/><path d="M4.5 20.5c.8-3.6 3.9-6 7.5-6s6.7 2.4 7.5 6"/>',
	);

	private function icon( $k ) {
		return '<svg class="pn-fb-ico" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' . ( isset( self::ICONS[ $k ] ) ? self::ICONS[ $k ] : '' ) . '</svg>';
	}

	/** The Studio home is the activity directory (/studio/), opened by a Co-Designer. */
	private function is_studio_home() {
		return function_exists( 'bp_is_activity_directory' ) && bp_is_activity_directory() && $this->is_co_designer();
	}

	/** A user's page within the Studio, with optional path chunks. */
	private function user_url( $uid, $chunks = array() ) {
		if ( function_exists( 'bp_members_get_user_url' ) ) {
			return $chunks && function_exists( 'bp_members_get_path_chunks' ) ? bp_members_get_user_url( $uid, bp_members_get_path_chunks( $chunks ) ) : bp_members_get_user_url( $uid );
		}
		return home_url( '/' );
	}

	/** The events page of Events Manager, or ''. */
	private function events_url() {
		$id = defined( 'EM_POST_TYPE_EVENT' ) ? (int) get_option( 'dbem_events_page' ) : 0;
		return $id > 0 ? (string) get_permalink( $id ) : '';
	}

	/** The Studio menu: label, url, icon, unread count. */
	private function home_links( $uid ) {
		$l = array();
		if ( bp_is_active( 'activity' ) ) {
			$l[] = array( 'Feed', bp_get_activity_directory_permalink(), 'feed', 0 );
		}
		if ( bp_is_active( 'groups' ) ) {
			$l[] = array( 'Nation Studios', bp_get_groups_directory_url(), 'studios', 0 );
		}
		$l[] = array( 'Co-Designers', bp_get_members_directory_permalink(), 'people', 0 );
		if ( bp_is_active( 'messages' ) ) {
			$n   = function_exists( 'messages_get_unread_count' ) ? (int) messages_get_unread_count( $uid ) : 0;
			$l[] = array( 'Messages', $this->user_url( $uid, array( bp_get_messages_slug() ) ), 'chat', $n );
		}
		if ( bp_is_active( 'notifications' ) && function_exists( 'bp_get_notifications_slug' ) ) {
			$n   = function_exists( 'bp_notifications_get_unread_notification_count' ) ? (int) bp_notifications_get_unread_notification_count( $uid ) : 0;
			$l[] = array( 'Notifications', $this->user_url( $uid, array( bp_get_notifications_slug() ) ), 'bell', $n );
		}
		if ( '' !== $this->events_url() ) {
			$l[] = array( 'Events', $this->events_url(), 'events', 0 );
		}
		if ( function_exists( 'bp_get_members_invitations_send_invites_permalink' ) && function_exists( 'bp_get_members_invitations_allowed' ) && bp_get_members_invitations_allowed() ) {
			$l[] = array( 'Invite a Co-Designer', bp_get_members_invitations_send_invites_permalink( $uid ), 'invite', 0 );
		}
		return $l;
	}

	private function count_pill( $n ) {
		return $n > 0 ? '<span class="pn-fb-n" aria-label="' . (int) $n . ' unread">' . ( $n > 99 ? '99+' : (int) $n ) . '</span>' : '';
	}

	/** A user's Design Points, or null when the points type is not there. */
	private function design_points( $uid ) {
		if ( ! function_exists( 'gamipress_get_user_points' ) || ! function_exists( 'gamipress_get_points_types' ) ) {
			return null;
		}
		$types = gamipress_get_points_types();
		return isset( $types[ self::POINTS_SLUG ] ) ? (int) gamipress_get_user_points( $uid, self::POINTS_SLUG ) : null;
	}

	/** The left column: you, the Studio menu and your Nation Studios. */
	private function home_left() {
		$uid  = get_current_user_id();
		$name = function_exists( 'bp_core_get_user_displayname' ) ? bp_core_get_user_displayname( $uid ) : wp_get_current_user()->display_name;
		$pic  = function_exists( 'bp_core_fetch_avatar' ) ? bp_core_fetch_avatar( array( 'item_id' => $uid, 'object' => 'user', 'type' => 'thumb', 'width' => 52, 'height' => 52, 'html' => true, 'alt' => '' ) ) : '';
		$pts  = $this->design_points( $uid );
		$o    = '<aside class="pn-fb-left" aria-label="Your Studio"><a class="pn-fb-me" href="' . esc_url( $this->user_url( $uid ) ) . '">' . $pic . '<span><b>' . esc_html( $name ) . '</b>'
			. ( null !== $pts ? '<em>' . number_format( $pts ) . ' Design Points</em>' : '<em>Your profile</em>' ) . '</span></a><nav class="pn-fb-menu" aria-label="The Design Studio">';
		foreach ( $this->home_links( $uid ) as $k ) {
			$on = ( 'Feed' === $k[0] );
			$o .= '<a href="' . esc_url( $k[1] ) . '"' . ( $on ? ' class="is-on" aria-current="page"' : '' ) . '>' . $this->icon( $k[2] ) . '<span>' . esc_html( $k[0] ) . '</span>' . $this->count_pill( $k[3] ) . '</a>';
		}
		$o .= '</nav>';
		if ( bp_is_active( 'groups' ) && function_exists( 'groups_get_groups' ) ) {
			$g = groups_get_groups( array( 'user_id' => $uid, 'per_page' => 6, 'type' => 'active', 'show_hidden' => true, 'update_meta_cache' => false ) );
			if ( ! empty( $g['groups'] ) ) {
				$o .= '<h2 class="pn-fb-h">Your Nation Studios</h2><ul class="pn-fb-studios">';
				foreach ( $g['groups'] as $gr ) {
					$url = function_exists( 'bp_get_group_url' ) ? bp_get_group_url( $gr ) : bp_get_group_permalink( $gr );
					$av  = bp_core_fetch_avatar( array( 'item_id' => $gr->id, 'object' => 'group', 'type' => 'thumb', 'width' => 36, 'height' => 36, 'html' => true, 'alt' => '' ) );
					$o  .= '<li><a href="' . esc_url( $url ) . '">' . $av . '<span>' . esc_html( preg_replace( '/ Design Studio$/', '', (string) $gr->name ) ) . '</span></a></li>';
				}
				$o .= '</ul><a class="pn-fb-more" href="' . esc_url( bp_get_groups_directory_url() ) . '">See every Nation Studio</a>';
			}
		}
		return $o . '</aside>';
	}

	/**
	 * People you may know: Co-Designers who share the most Nation Studios with you and are not yet your friends (nor
	 * waiting on a request), then the newest Co-Designers. user id => studios in common.
	 */
	private $pymk = null;

	private function people_you_may_know( $n = 5 ) {
		if ( null === $this->pymk ) {
			$this->pymk = $this->find_people( 8 );
		}
		return array_slice( $this->pymk, 0, $n, true );
	}

	private function find_people( $n ) {
		global $wpdb;
		$uid = get_current_user_id();
		$co  = array_flip( $this->co_designer_ids() );
		unset( $co[ $uid ] );
		if ( ! $co ) {
			return array();
		}
		$cands = array();
		if ( bp_is_active( 'groups' ) && class_exists( 'BP_Groups_Member' ) ) {
			$mine = BP_Groups_Member::get_group_ids( $uid, 60 );
			$gids = array_filter( array_map( 'intval', isset( $mine['groups'] ) ? (array) $mine['groups'] : array() ) );
			if ( $gids ) {
				$table = buddypress()->groups->table_name_members;
				$rows  = $wpdb->get_results( $wpdb->prepare( "SELECT user_id, COUNT(*) AS n FROM {$table} WHERE group_id IN (" . implode( ',', $gids ) . ') AND is_confirmed = 1 AND is_banned = 0 AND user_id <> %d GROUP BY user_id ORDER BY n DESC LIMIT 80', $uid ) ); // phpcs:ignore WordPress.DB
				foreach ( (array) $rows as $r ) {
					$cands[ (int) $r->user_id ] = (int) $r->n;
				}
			}
		}
		$newest = get_users( array( 'include' => array_keys( $co ), 'orderby' => 'registered', 'order' => 'DESC', 'number' => 40, 'fields' => 'ID' ) );
		foreach ( $newest as $id ) {
			if ( ! isset( $cands[ (int) $id ] ) ) {
				$cands[ (int) $id ] = 0;
			}
		}
		$out = array();
		foreach ( $cands as $id => $shared ) {
			if ( ! isset( $co[ $id ] ) ) {
				continue;
			}
			if ( bp_is_active( 'friends' ) && function_exists( 'friends_check_friendship_status' ) && 'not_friends' !== friends_check_friendship_status( $uid, $id ) ) {
				continue;
			}
			$out[ $id ] = $shared;
			if ( count( $out ) >= $n ) {
				break;
			}
		}
		return $out;
	}

	/** The link that sends a friendship request, as BuddyPress's own Add Friend button does, then comes back. */
	private function add_friend_url( $id ) {
		$me = get_current_user_id();
		return wp_nonce_url( $this->user_url( $me, array( bp_get_friends_slug(), 'add-friend', array( (int) $id ) ) ), 'friends_add_friend' );
	}

	/** People you may know, as a card list (laptop) or a swipeable strip (phone). */
	private function people_block( $mode ) {
		$p = $this->people_you_may_know( 'strip' === $mode ? 8 : 5 );
		if ( ! $p ) {
			return '';
		}
		$o = '<section class="pn-fb-card pn-fb-people pn-fb-people--' . esc_attr( $mode ) . '" aria-label="People you may know"><h2 class="pn-fb-h">People you may know</h2><ul>';
		foreach ( $p as $id => $shared ) {
			$name = bp_core_get_user_displayname( $id );
			$pic  = bp_core_fetch_avatar( array( 'item_id' => $id, 'object' => 'user', 'type' => 'full', 'width' => 'strip' === $mode ? 84 : 44, 'height' => 'strip' === $mode ? 84 : 44, 'html' => true, 'alt' => '' ) );
			$why  = $shared > 0 ? ( 1 === $shared ? '1 Nation Studio in common' : $shared . ' Nation Studios in common' ) : 'New Co-Designer';
			$add  = bp_is_active( 'friends' ) ? '<a class="pn-fb-add" href="' . esc_url( $this->add_friend_url( $id ) ) . '">Add friend</a>' : '';
			$o   .= '<li><a class="pn-fb-who" href="' . esc_url( $this->user_url( $id ) ) . '">' . $pic . '<span><b>' . esc_html( $name ) . '</b><em>' . esc_html( $why ) . '</em></span></a>' . $add . '</li>';
		}
		return $o . '</ul></section>';
	}

	/** The right column: upcoming events, People you may know, new Co-Designers, the leaders in Design Points. */
	private function home_right() {
		$o = '<aside class="pn-fb-right" aria-label="Around the Studio">';
		if ( class_exists( 'EM_Events' ) ) {
			$evs = EM_Events::get( array( 'scope' => 'future', 'limit' => 3, 'orderby' => 'event_start_date,event_start_time' ) );
			$o  .= '<section class="pn-fb-card"><h2 class="pn-fb-h">Upcoming events</h2>';
			if ( $evs ) {
				$o .= '<ul class="pn-fb-events">';
				foreach ( $evs as $e ) {
					$t  = strtotime( trim( $e->event_start_date . ' ' . $e->event_start_time ) );
					$o .= '<li><span class="pn-fb-date"><i>' . esc_html( wp_date( 'M', $t ) ) . '</i><b>' . esc_html( wp_date( 'j', $t ) ) . '</b></span><a href="' . esc_url( $e->get_permalink() ) . '">' . esc_html( $e->event_name ) . '<em>' . esc_html( wp_date( 'l, g:i a', $t ) ) . '</em></a></li>';
				}
				$o .= '</ul>';
			} else {
				$o .= '<p class="pn-fb-empty">No events yet. A Nation Studio&rsquo;s administrators can add one from its Events tab.</p>';
			}
			$url = $this->events_url();
			$o  .= ( '' !== $url ? '<a class="pn-fb-more" href="' . esc_url( $url ) . '">See every event</a>' : '' ) . '</section>';
		}
		$o  .= $this->people_block( 'card' );
		$uid = get_current_user_id();
		$ids = array_values( array_diff( $this->co_designer_ids(), array( $uid ) ) );
		if ( $ids ) {
			$new = get_users( array( 'include' => $ids, 'orderby' => 'registered', 'order' => 'DESC', 'number' => 4 ) );
			$o  .= '<section class="pn-fb-card"><h2 class="pn-fb-h">New Co-Designers</h2><ul class="pn-fb-faces">';
			foreach ( $new as $u ) {
				$o .= '<li><a href="' . esc_url( $this->user_url( $u->ID ) ) . '" title="' . esc_attr( bp_core_get_user_displayname( $u->ID ) ) . '">' . bp_core_fetch_avatar( array( 'item_id' => $u->ID, 'object' => 'user', 'type' => 'thumb', 'width' => 44, 'height' => 44, 'html' => true, 'alt' => bp_core_get_user_displayname( $u->ID ) ) ) . '<span>' . esc_html( bp_core_get_user_displayname( $u->ID ) ) . '</span></a></li>';
			}
			$o .= '</ul><a class="pn-fb-more" href="' . esc_url( bp_get_members_directory_permalink() ) . '">See every Co-Designer</a></section>';
		}
		if ( null !== $this->design_points( $uid ) ) {
			$top = get_users( array( 'include' => $this->co_designer_ids(), 'meta_key' => '_gamipress_' . self::POINTS_SLUG . '_points', 'orderby' => 'meta_value_num', 'order' => 'DESC', 'number' => 5 ) );
			$rows = '';
			$i    = 0;
			foreach ( $top as $u ) {
				$pts = (int) get_user_meta( $u->ID, '_gamipress_' . self::POINTS_SLUG . '_points', true );
				if ( $pts <= 0 ) {
					continue;
				}
				++$i;
				$rows .= '<li><span class="pn-fb-rank">' . $i . '</span><a href="' . esc_url( $this->user_url( $u->ID ) ) . '">' . esc_html( bp_core_get_user_displayname( $u->ID ) ) . '</a><b>' . number_format( $pts ) . '</b></li>';
			}
			$o .= '<section class="pn-fb-card"><h2 class="pn-fb-h">Design Points leaders</h2>' . ( '' !== $rows ? '<ol class="pn-fb-leaders">' . $rows . '</ol>' : '<p class="pn-fb-empty">Start a topic in a Nation Studio forum to earn the first Design Points and the First Topic badge.</p>' ) . '</section>';
		}
		return $o . '</aside>';
	}

	/** The bar fixed at the foot of every Studio page on a phone. */
	private function phone_bar() {
		$uid   = get_current_user_id();
		$items = array();
		if ( bp_is_active( 'activity' ) ) {
			$items[] = array( 'Feed', bp_get_activity_directory_permalink(), 'feed', 0 );
		}
		if ( bp_is_active( 'groups' ) ) {
			$items[] = array( 'Studios', bp_get_groups_directory_url(), 'studios', 0 );
		}
		if ( bp_is_active( 'messages' ) ) {
			$items[] = array( 'Messages', $this->user_url( $uid, array( bp_get_messages_slug() ) ), 'chat', function_exists( 'messages_get_unread_count' ) ? (int) messages_get_unread_count( $uid ) : 0 );
		}
		if ( '' !== $this->events_url() ) {
			$items[] = array( 'Events', $this->events_url(), 'events', 0 );
		}
		$items[] = array( 'You', $this->user_url( $uid ), 'me', ( bp_is_active( 'notifications' ) && function_exists( 'bp_notifications_get_unread_notification_count' ) ) ? (int) bp_notifications_get_unread_notification_count( $uid ) : 0 );
		$here = $this->current_url();
		$best = '';
		foreach ( $items as $it ) {
			if ( 0 === strpos( $here, untrailingslashit( $it[1] ) ) && strlen( $it[1] ) > strlen( $best ) ) {
				$best = $it[1];
			}
		}
		$o = '<nav class="pn-fb-bar" aria-label="The Design Studio">';
		foreach ( $items as $it ) {
			$o .= '<a href="' . esc_url( $it[1] ) . '"' . ( $it[1] === $best ? ' class="is-on" aria-current="page"' : '' ) . '>' . $this->icon( $it[2] ) . $this->count_pill( $it[3] ) . '<span>' . esc_html( $it[0] ) . '</span></a>';
		}
		return $o . '</nav>';
	}

	/** Likes: BuddyPress's Favorite button shows a heart and the post's count of likes. */
	public function like_button( $buttons, $activity_id = 0 ) {
		if ( ! is_array( $buttons ) || empty( $buttons['activity_favorite'] ) || ! $this->ready() ) {
			return $buttons;
		}
		$b     = $buttons['activity_favorite'];
		$liked = isset( $b['button_attr']['class'] ) && false !== strpos( (string) $b['button_attr']['class'], 'unfav' );
		$n     = function_exists( 'bp_activity_get_meta' ) ? (int) bp_activity_get_meta( (int) $activity_id, 'favorite_count', true ) : 0;
		$buttons['activity_favorite']['link_text'] = '<span class="pn-like-n">' . ( $n > 0 ? $n : '' ) . '</span><span class="bp-screen-reader-text">' . ( $liked ? 'Unlike' : 'Like' ) . '</span>';
		$buttons['activity_favorite']['button_attr']['data-bp-tooltip'] = $liked ? 'Unlike' : 'Like';
		$buttons['activity_favorite']['button_attr']['class']           = trim( (string) ( isset( $b['button_attr']['class'] ) ? $b['button_attr']['class'] : '' ) . ' pn-like' );
		return $buttons;
	}

	/** BuddyPress's words in the Studio: Like for Favorite, and the post box's question. */
	const WORDS = array(
		'Mark as Favorite'  => 'Like',
		'Remove Favorite'   => 'Unlike',
		'My Favorites'      => 'Liked',
		"What's new, %s?"   => 'What are you designing today, %s?',
	);

	public function studio_words( $translated, $text, $domain ) {
		if ( 'buddypress' === $domain && isset( self::WORDS[ $text ] ) ) {
			return self::WORDS[ $text ];
		}
		return $translated;
	}

	/** On Studio pages: keep each Like count right when a heart is pressed (BuddyPress swaps fav and unfav). */
	public function studio_js() {
		if ( ! function_exists( 'is_buddypress' ) || ! is_buddypress() || ! $this->is_co_designer() ) {
			return;
		}
		echo "<script id=\"pn-studio-likes\">(function(){var d=document;d.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('.pn-like,.fav,.unfav');if(!b||!b.closest('.activity-meta'))return;var was=b.classList.contains('unfav'),t=0,iv=setInterval(function(){t++;var now=b.classList.contains('unfav');if(now!==was||t>40){clearInterval(iv);if(now===was)return;var s=b.querySelector('.pn-like-n');if(!s){s=d.createElement('span');s.className='pn-like-n';b.insertBefore(s,b.firstChild);}var n=parseInt(s.textContent,10)||0;n=Math.max(0,n+(now?1:-1));s.textContent=n>0?String(n):'';b.classList.add('pn-like');b.setAttribute('data-bp-tooltip',now?'Unlike':'Like');var r=b.querySelector('.bp-screen-reader-text');if(r)r.textContent=now?'Unlike':'Like';}},150);},true);})();</script>\n";
	}

	/** A nation's studio (perfect-<slug>), as the nation's blueprint slug, or '' for any other group. */
	private function group_nation( $group ) {
		if ( empty( $group->slug ) ) {
			return '';
		}
		$slug    = preg_replace( '/^perfect-/', '', (string) $group->slug );
		$nations = PN_Live_Pages::instance()->blueprint_nations();
		return isset( $nations[ $slug ] ) ? $slug : '';
	}

	/** Three colours of the Nation Portraits, the same each time for the same key. */
	private function colours( $key ) {
		$h = crc32( 'pn|' . $key );
		$c = self::PALETTE;
		$n = count( $c );
		$a = $h % $n;
		$b = ( $a + 1 + ( $h >> 4 ) % ( $n - 1 ) ) % $n;
		$d = ( $b + 1 + ( $h >> 8 ) % ( $n - 1 ) ) % $n;
		if ( $d === $a ) {
			$d = ( $d + 1 ) % $n;
		}
		return array( $c[ $a ], $c[ $b ], $c[ $d ] );
	}

	/** A URL made safe inside a CSS url(""). */
	private function css_url( $u ) {
		return str_replace( array( '"', "'", '(', ')', '\\', ' ' ), '', esc_url_raw( (string) $u ) );
	}

	/** v1.11: a nation's studio takes its flag edition (else its portrait, else its colours) as its cover, unless one was uploaded. */
	private function cover_style() {
		if ( ! function_exists( 'bp_is_group' ) || ! bp_is_group() || ! function_exists( 'groups_get_current_group' ) ) {
			return '';
		}
		$g = groups_get_current_group();
		if ( empty( $g->id ) || ( function_exists( 'bp_attachments_get_group_has_cover_image' ) && bp_attachments_get_group_has_cover_image( $g->id ) ) ) {
			return '';
		}
		$slug = $this->group_nation( $g );
		$p    = $this->portraits();
		$img  = '';
		if ( '' !== $slug && ! empty( $p[ $slug ]['f'] ) ) {
			$img = $p[ $slug ]['f'];
		} elseif ( '' !== $slug && ! empty( $p[ $slug ]['p'] ) ) {
			$img = $p[ $slug ]['p'];
		}
		$c  = $this->colours( '' !== $slug ? $slug : (string) $g->slug );
		$bg = ( '' !== $img ? 'url("' . $this->css_url( $img ) . '") center 42%/cover no-repeat,' : '' )
			. 'radial-gradient(60% 120% at 85% 20%,' . $c[0] . ' 0,transparent 62%),radial-gradient(50% 90% at 10% 100%,' . $c[1] . ' 0,transparent 60%),linear-gradient(120deg,#0B3D45,#0F4C5C)';
		return '<style id="pn-ds-cover">body.buddypress #buddypress #header-cover-image{background:' . $bg . ' !important}</style>';
	}

	/** A Co-Designer's profile field, as plain text, when the viewer may see it. */
	private function field( $name, $uid ) {
		if ( ! function_exists( 'xprofile_get_field_data' ) || ! function_exists( 'xprofile_get_field_id_from_name' ) ) {
			return '';
		}
		$fid = (int) xprofile_get_field_id_from_name( $name );
		if ( $fid <= 0 ) {
			return '';
		}
		if ( function_exists( 'bp_xprofile_get_hidden_fields_for_user' ) && in_array( $fid, array_map( 'intval', (array) bp_xprofile_get_hidden_fields_for_user( $uid, bp_loggedin_user_id() ) ), true ) ) {
			return '';
		}
		$v = xprofile_get_field_data( $fid, $uid, 'comma' );
		$v = is_array( $v ) ? implode( ', ', $v ) : (string) $v;
		return trim( html_entity_decode( wp_strip_all_tags( $v ), ENT_QUOTES, 'UTF-8' ) );
	}

	/** Words made comparable: no accents, no capitals, words between single spaces. */
	private function plain_words( $text ) {
		$text = strtolower( remove_accents( html_entity_decode( (string) $text, ENT_QUOTES, 'UTF-8' ) ) );
		return ' ' . trim( preg_replace( '/[^a-z0-9]+/', ' ', $text ) ) . ' ';
	}

	/** v1.11: the nation named in a line of text (Based in), as its blueprint slug, or ''. The longest name wins. */
	private function nation_in( $text ) {
		$text = $this->plain_words( $text );
		if ( '  ' === $text ) {
			return '';
		}
		$names = PN_Live_Pages::instance()->blueprint_nations();
		$also  = array(
			'usa'           => 'united-states',
			'u s a'         => 'united-states',
			'us'            => 'united-states',
			'ny'            => 'united-states',
			'new york'      => 'united-states',
			'uk'            => 'united-kingdom',
			'england'       => 'united-kingdom',
			'scotland'      => 'united-kingdom',
			'wales'         => 'united-kingdom',
			'great britain' => 'united-kingdom',
			'uae'           => 'united-arab-emirates',
			'drc'           => 'dr-congo',
			'turkey'        => 'turkiye',
			'ivory coast'   => 'cote-divoire',
		);
		$best = '';
		$len  = 0;
		foreach ( $names as $slug => $name ) {
			$n = preg_replace( '/^ the /', ' ', $this->plain_words( $name ) );
			if ( strlen( $n ) > $len && false !== strpos( $text, $n ) ) {
				$best = $slug;
				$len  = strlen( $n );
			}
		}
		foreach ( $also as $a => $slug ) {
			$a = ' ' . $a . ' ';
			if ( strlen( $a ) > $len && isset( $names[ $slug ] ) && false !== strpos( $text, $a ) ) {
				$best = $slug;
				$len  = strlen( $a );
			}
		}
		return $best;
	}

	/** The address of a nation's studio. */
	private function studio_url( $slug ) {
		$dir = function_exists( 'bp_get_groups_directory_url' ) ? bp_get_groups_directory_url() : home_url( '/nation-studios/' );
		return trailingslashit( $dir ) . 'perfect-' . $slug . '/';
	}

	/**
	 * v1.11: the head of a Co-Designer's page: a cover of Nation Portraits (the nation named under Based in first),
	 * the name, the role, the chips (Co-Designer since, Based in, Invited by) and what the Co-Designer brings.
	 * It replaces the Invited by line of v1.9.
	 * v1.12 (Preeti Sinha, 6 Dec 2026: "I need more attractive design"): the name stands on the cover, with Co-Designer
	 * since over it; a row of numbers (Nation Studios, Co-Designers invited, Connections); the nations the Co-Designer
	 * is designing, as a strip of Nation Portraits; and, on one's own page while it is incomplete, a prompt to add the
	 * role, Based in and What I bring.
	 */
	public function member_head() {
		if ( ! function_exists( 'bp_displayed_user_id' ) || ! bp_displayed_user_id() ) {
			return;
		}
		$uid   = (int) bp_displayed_user_id();
		$role  = $this->field( 'Role and organisation', $uid );
		$based = $this->field( 'Based in', $uid );
		$bring = $this->field( 'What I bring to the Design Studio', $uid );
		$home  = $this->nation_in( $based );
		$mine  = function_exists( 'bp_is_my_profile' ) && bp_is_my_profile();
		$cover = '';
		if ( ! ( function_exists( 'bp_attachments_get_user_has_cover_image' ) && bp_attachments_get_user_has_cover_image( $uid ) ) ) {
			$imgs = '';
			// v1.12: the nations a Co-Designer chose for the cover (the field Nations on my cover, then the user meta
			// pn_cover_nations, "india, barbados+flag, kenya"), then the nation named under Based in
			$chosen = array();
			foreach ( preg_split( '/[,;\n]+/', $this->field( 'Nations on my cover', $uid ) ) as $part ) {
				$slug = $this->nation_in( $part );
				if ( '' !== $slug ) {
					$chosen[] = $slug;
				}
			}
			$chosen = array_merge( $chosen, array_filter( array_map( 'trim', explode( ',', strtolower( (string) get_user_meta( $uid, 'pn_cover_nations', true ) ) ) ) ) );
			foreach ( $this->tiles( 6, 'u' . $uid, array_merge( $chosen, array( $home ) ) ) as $src ) {
				$imgs .= '<img src="' . esc_url( $src ) . '" alt="" width="300" height="300" decoding="async">';
			}
			$cover = '' !== $imgs ? '<div class="pn-mh__cover" aria-hidden="true">' . $imgs . '</div>' : '';
		}
		$since = (string) get_user_meta( $uid, 'pn_co_designer_since', true );
		$eb    = preg_match( '/^\d{4}-\d{2}-\d{2}$/', $since ) ? 'Co-Designer since ' . date_i18n( 'F Y', strtotime( $since . ' 12:00:00' ) ) : 'Co-Designer';
		$chips = '';
		if ( '' !== $based ) {
			$chips .= '<li class="pn-chip pn-chip--home">' . ( '' !== $home ? '<a href="' . esc_url( $this->studio_url( $home ) ) . '">Based in ' . esc_html( $based ) . '</a>' : 'Based in ' . esc_html( $based ) ) . '</li>';
		}
		$by = (int) get_user_meta( $uid, 'pn_invited_by', true );
		if ( $by > 0 && get_userdata( $by ) ) {
			$chips .= '<li class="pn-chip pn-chip--by">Invited by <a href="' . esc_url( bp_members_get_user_url( $by ) ) . '">' . esc_html( bp_core_get_user_displayname( $by ) ) . '</a></li>';
		}
		$nations = $this->member_nations( $uid );
		$stats   = '<li class="pn-stat pn-stat--a"><strong>' . esc_html( number_format_i18n( count( $nations ) ) ) . '</strong><span>' . ( 1 === count( $nations ) ? 'Nation Studio' : 'Nation Studios' ) . '</span></li>';
		$asked   = count( get_users( array( 'meta_key' => 'pn_invited_by', 'meta_value' => $uid, 'fields' => 'ID', 'number' => 500 ) ) ); // phpcs:ignore WordPress.DB.SlowDBQuery
		if ( $asked > 0 ) {
			$stats .= '<li class="pn-stat pn-stat--b"><strong>' . esc_html( number_format_i18n( $asked ) ) . '</strong><span>' . ( 1 === $asked ? 'Co-Designer invited' : 'Co-Designers invited' ) . '</span></li>';
		}
		$friends = ( function_exists( 'bp_is_active' ) && bp_is_active( 'friends' ) && function_exists( 'friends_get_total_friend_count' ) ) ? (int) friends_get_total_friend_count( $uid ) : 0;
		if ( $friends > 0 ) {
			$stats .= '<li class="pn-stat pn-stat--c"><strong>' . esc_html( number_format_i18n( $friends ) ) . '</strong><span>' . ( 1 === $friends ? 'Connection' : 'Connections' ) . '</span></li>';
		}
		echo $cover . '<div class="pn-mh"><div class="pn-mh__plate"><p class="pn-mh__eb">' . esc_html( $eb ) . '</p><h1 class="pn-mh__name">' . esc_html( bp_core_get_user_displayname( $uid ) ) . '</h1></div>' // phpcs:ignore WordPress.Security.EscapeOutput
			. ( '' !== $role ? '<p class="pn-mh__role">' . esc_html( $role ) . '</p>' : '' )
			. ( '' !== $chips ? '<ul class="pn-mh__chips">' . $chips . '</ul>' : '' )
			. '<ul class="pn-mh__stats">' . $stats . '</ul></div>';

		$more = '';
		if ( $mine && ( '' === $role || '' === $based || '' === $bring ) ) {
			$edit  = function_exists( 'bp_get_profile_slug' ) ? bp_members_get_user_url( $uid, bp_members_get_path_chunks( array( bp_get_profile_slug(), 'edit' ) ) ) : bp_members_get_user_url( $uid );
			$more .= '<div class="pn-mh__ask"><p><strong>Tell the Co-Designers who you are.</strong> Add your role, where you are based and what you bring to the Design Studio. Co-Designers find each other by it, and your own nation leads your cover.</p><a class="pn-mh__btn" href="' . esc_url( $edit ) . '">Complete your profile</a></div>';
		}
		if ( '' !== $bring ) {
			$more .= '<blockquote class="pn-mh__bring"><p class="pn-mh__q">What I bring to the Design Studio</p>' . wpautop( esc_html( $bring ) ) . '</blockquote>';
		}
		if ( $nations ) {
			$p     = $this->portraits();
			$names = PN_Live_Pages::instance()->blueprint_nations();
			$slugs = array_keys( $nations );
			usort(
				$slugs,
				function ( $a, $b ) use ( $p, $uid, $home ) {
					$ka = ( $a === $home ? 0 : ( ! empty( $p[ $a ] ) ? 1 : 2 ) ) . sprintf( '%010u', crc32( $a . '|' . $uid ) );
					$kb = ( $b === $home ? 0 : ( ! empty( $p[ $b ] ) ? 1 : 2 ) ) . sprintf( '%010u', crc32( $b . '|' . $uid ) );
					return strcmp( $ka, $kb );
				}
			);
			$cards = '';
			foreach ( array_slice( $slugs, 0, 12 ) as $slug ) {
				$src    = ! empty( $p[ $slug ]['p3'] ) ? esc_url( $p[ $slug ]['p3'] ) : ( ! empty( $p[ $slug ]['f3'] ) ? esc_url( $p[ $slug ]['f3'] ) : $this->tile( $slug ) );
				$cards .= '<a class="pn-mh__nation" href="' . esc_url( $this->studio_url( $slug ) ) . '"><img src="' . $src . '" alt="" width="300" height="300" loading="lazy" decoding="async"><span>Perfect ' . esc_html( isset( $names[ $slug ] ) ? $names[ $slug ] : $slug ) . '</span></a>';
			}
			$all   = function_exists( 'bp_get_groups_slug' ) ? bp_members_get_user_url( $uid, bp_members_get_path_chunks( array( bp_get_groups_slug() ) ) ) : '';
			$n     = count( $nations );
			$more .= '<section class="pn-mh__nations" aria-label="The nations ' . esc_attr( bp_core_get_user_displayname( $uid ) ) . ' is designing"><div class="pn-mh__nh"><h2 class="pn-mh__h2">Designing <span>' . esc_html( number_format_i18n( $n ) ) . ' ' . ( 1 === $n ? 'nation' : 'nations' ) . '</span></h2>'
				. ( '' !== $all && $n > 12 ? '<a class="pn-mh__all" href="' . esc_url( $all ) . '">See all ' . esc_html( number_format_i18n( $n ) ) . '</a>' : '' ) . '</div><div class="pn-mh__row">' . $cards . '</div></section>';
		} elseif ( $mine ) {
			$more .= '<div class="pn-mh__ask pn-mh__ask--nations"><p><strong>Choose the nations you will design.</strong> Join their Design Studios, and their portraits gather here.</p><a class="pn-mh__btn" href="' . esc_url( function_exists( 'bp_get_groups_directory_url' ) ? bp_get_groups_directory_url() : home_url( '/nation-studios/' ) ) . '">Open Nation Studios</a></div>';
		}
		if ( '' !== $more ) {
			echo '<div class="pn-mh-more">' . $more . '</div>'; // phpcs:ignore WordPress.Security.EscapeOutput
		}
	}

	/** v1.12: the nations' studios a Co-Designer has joined, as slug => group id (one query for all of them). */
	private function member_nations( $uid ) {
		if ( ! function_exists( 'groups_get_user_groups' ) || ! function_exists( 'buddypress' ) || empty( buddypress()->groups->table_name ) ) {
			return array();
		}
		$mine = groups_get_user_groups( $uid );
		$ids  = isset( $mine['groups'] ) ? array_filter( array_map( 'intval', (array) $mine['groups'] ) ) : array();
		if ( ! $ids ) {
			return array();
		}
		global $wpdb;
		$table   = buddypress()->groups->table_name;
		$rows    = $wpdb->get_results( "SELECT id, slug FROM {$table} WHERE id IN (" . implode( ',', $ids ) . ')' ); // phpcs:ignore WordPress.DB
		$nations = PN_Live_Pages::instance()->blueprint_nations();
		$out     = array();
		foreach ( (array) $rows as $r ) {
			$slug = preg_replace( '/^perfect-/', '', (string) $r->slug );
			if ( isset( $nations[ $slug ] ) ) {
				$out[ $slug ] = (int) $r->id;
			}
		}
		return $out;
	}

	/** v1.11: an empty feed invites the first post, in place of BuddyPress's "Sorry, there was no activity found". */
	public function feedback( $messages ) {
		if ( is_array( $messages ) && isset( $messages['activity-loop-none'] ) && is_array( $messages['activity-loop-none'] ) ) {
			$messages['activity-loop-none']['message'] = 'Nothing here yet. Post the first update: a nation you are designing, a question for the Co-Designers, or a find worth sharing.';
		}
		return $messages;
	}

	/** v1.9: the Co-Designer who sent the invitation (kept for other themes; v1.11 shows it in member_head). */
	public function invited_by() {
		if ( ! function_exists( 'bp_displayed_user_id' ) ) {
			return;
		}
		$by = (int) get_user_meta( bp_displayed_user_id(), 'pn_invited_by', true );
		if ( $by <= 0 || ! get_userdata( $by ) ) {
			return;
		}
		echo '<p class="pn-invited-by">Invited by <a href="' . esc_url( bp_members_get_user_url( $by ) ) . '">' . esc_html( bp_core_get_user_displayname( $by ) ) . '</a></p>';
	}

	/** v1.11: each card among the Co-Designers: a Nation Portrait (their own nation first), the role and Based in. */
	public function member_card() {
		if ( ! function_exists( 'bp_get_member_user_id' ) ) {
			return;
		}
		$uid = (int) bp_get_member_user_id();
		if ( $uid <= 0 ) {
			return;
		}
		$role  = $this->field( 'Role and organisation', $uid );
		$based = $this->field( 'Based in', $uid );
		$pics  = $this->tiles( 1, 'u' . $uid, $this->nation_in( $based ) );
		$src   = $pics ? reset( $pics ) : '';
		echo ( '' !== $src ? '<span class="pn-mc__art" aria-hidden="true"><img src="' . esc_url( $src ) . '" alt="" width="300" height="300" loading="lazy" decoding="async"></span>' : '' ) // phpcs:ignore WordPress.Security.EscapeOutput
			. ( '' !== $role ? '<span class="pn-mc__role">' . esc_html( $role ) . '</span>' : '' )
			. ( '' !== $based ? '<span class="pn-mc__home">' . esc_html( $based ) . '</span>' : '' );
	}

	/** v1.11: the head of a nation's studio: Design Perfect <Nation>, together; Perfect <Nation> Design Studio; the way to its blueprint. */
	public function group_head() {
		if ( ! function_exists( 'groups_get_current_group' ) ) {
			return;
		}
		$g = groups_get_current_group();
		if ( empty( $g->id ) ) {
			return;
		}
		$slug = $this->group_nation( $g );
		if ( '' === $slug ) {
			echo '<div class="pn-gh"><h1 class="pn-gh__name">' . esc_html( $g->name ) . '</h1></div>';
			return;
		}
		$names = PN_Live_Pages::instance()->blueprint_nations();
		$name  = $names[ $slug ];
		$room  = PN_Live_Pages::instance()->page_url( 'pn-dr-' . $slug );
		echo '<div class="pn-gh"><p class="pn-gh__eb">Design Perfect ' . esc_html( $name ) . ', together</p>'
			. '<h1 class="pn-gh__name">Perfect ' . esc_html( $name ) . ' Design Studio</h1>'
			. '<p class="pn-gh__go"><a class="pn-gh__link" href="' . esc_url( home_url( '/blueprints/' . $slug . '/' ) ) . '">Open the blueprint</a>'
			. ( '' !== $room ? '<a class="pn-gh__link" href="' . esc_url( $room ) . '">Enter Perfect ' . esc_html( $name ) . '</a>' : '' )
			. '</p></div>';
	}

	/** v1.11: a group without a picture of its own never asks Gravatar for one, so a nation's studio shows its Nation Portrait. */
	public function group_no_grav( $no_grav, $params = array() ) {
		return ( is_array( $params ) && isset( $params['object'] ) && 'group' === $params['object'] ) ? true : $no_grav;
	}

	/** v1.11: a nation's studio shows its Nation Portrait as its picture; a nation not yet painted, a tile in their colours. */
	public function group_avatar( $default, $params = array() ) {
		$gid = isset( $params['item_id'] ) ? (int) $params['item_id'] : 0;
		if ( $gid <= 0 || ! function_exists( 'groups_get_group' ) ) {
			return $default;
		}
		$slug = $this->group_nation( groups_get_group( $gid ) );
		if ( '' === $slug ) {
			return $default;
		}
		$p     = $this->portraits();
		$small = empty( $params['width'] ) || (int) $params['width'] <= 320;
		foreach ( array( 'p', 'f' ) as $k ) {
			if ( ! empty( $p[ $slug ][ $k ] ) ) {
				return esc_url( $small ? $p[ $slug ][ $k . '3' ] : $p[ $slug ][ $k ] );
			}
		}
		return $this->tile( $slug );
	}

	/** A nation not yet painted: a frond, a sun and dots in the colours of the Nation Portraits, the same each time. */
	private function tile( $slug ) {
		$h   = crc32( 'tile|' . $slug );
		$c   = $this->colours( $slug );
		$sx  = 80 + ( $h >> 3 ) % 140;
		$sy  = 70 + ( $h >> 9 ) % 120;
		$sr  = 52 + ( $h >> 15 ) % 30;
		$rot = ( $h >> 5 ) % 360;
		$lf  = '';
		for ( $i = 1; $i <= 6; $i++ ) {
			$t   = $i / 7;
			$x   = round( 40 + 220 * $t, 1 );
			$y   = round( 260 - 220 * $t, 1 );
			$len = 34 + 10 * ( $i % 3 );
			$lf .= '<path transform="translate(' . $x . ' ' . $y . ') rotate(-100)" d="M0 0C' . round( $len * 0.3 ) . ' -15 ' . round( $len * 0.7 ) . ' -15 ' . $len . ' 0C' . round( $len * 0.7 ) . ' 15 ' . round( $len * 0.3 ) . ' 15 0 0Z"/>'
				. '<path transform="translate(' . $x . ' ' . $y . ') rotate(10)" d="M0 0C' . round( $len * 0.3 ) . ' -15 ' . round( $len * 0.7 ) . ' -15 ' . $len . ' 0C' . round( $len * 0.7 ) . ' 15 ' . round( $len * 0.3 ) . ' 15 0 0Z"/>';
		}
		$dots = '';
		for ( $i = 0; $i < 4; $i++ ) {
			for ( $j = 0; $j < 3; $j++ ) {
				$dots .= '<circle cx="' . ( 214 + 16 * $i ) . '" cy="' . ( 226 + 16 * $j ) . '" r="3.4"/>';
			}
		}
		// v1.12.1: the Earthrise teal of the site, with a sun, a frond and dots in shades of gold
		$svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" width="300" height="300">'
			. '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0F4C5C"/><stop offset="1" stop-color="#082A30"/></linearGradient></defs>'
			. '<rect width="300" height="300" fill="url(#g)"/>'
			. '<circle cx="' . $sx . '" cy="' . $sy . '" r="' . $sr . '" fill="' . $c[0] . '" fill-opacity=".9"/>'
			. '<circle cx="' . $sx . '" cy="' . $sy . '" r="' . ( $sr + 14 ) . '" fill="none" stroke="#FBE7A6" stroke-opacity=".75" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/>'
			. '<g transform="rotate(' . $rot . ' 150 150)">'
			. '<path d="M40 260C110 196 190 124 262 38" fill="none" stroke="#FBE7A6" stroke-opacity=".8" stroke-width="5" stroke-linecap="round"/>'
			. '<g fill="' . $c[1] . '" stroke="#082A30" stroke-opacity=".6" stroke-width="2.5">' . $lf . '</g></g>'
			. '<g fill="#E3C258" fill-opacity=".85">' . $dots . '</g>'
			. '</svg>';
		return 'data:image/svg+xml;base64,' . base64_encode( $svg );
	}

	private function ready() {
		return function_exists( 'buddypress' ) && function_exists( 'pmpro_hasMembershipLevel' );
	}

	private function level() {
		return PN_Live_Pages::instance()->co_level();
	}

	/** A Co-Designer: an administrator, or a member with the Co-Designer level. */
	public function is_co_designer( $user_id = 0 ) {
		$user_id = $user_id ? (int) $user_id : get_current_user_id();
		if ( $user_id <= 0 ) {
			return false;
		}
		if ( user_can( $user_id, 'manage_options' ) ) {
			return true;
		}
		return function_exists( 'pmpro_hasMembershipLevel' ) && pmpro_hasMembershipLevel( $this->level(), $user_id );
	}

	/** Every Co-Designer's user id: the active Co-Designer level, and the administrators. */
	public function co_designer_ids() {
		if ( null !== $this->ids ) {
			return $this->ids;
		}
		global $wpdb;
		$ids   = array();
		$table = $wpdb->prefix . 'pmpro_memberships_users';
		if ( $wpdb->get_var( $wpdb->prepare( 'SHOW TABLES LIKE %s', $table ) ) === $table ) { // phpcs:ignore WordPress.DB.DirectDatabaseQuery
			$ids = array_map( 'intval', (array) $wpdb->get_col( $wpdb->prepare( "SELECT DISTINCT user_id FROM {$table} WHERE membership_id = %d AND status = 'active'", $this->level() ) ) ); // phpcs:ignore WordPress.DB
		}
		foreach ( get_users( array( 'role__in' => array( 'administrator' ), 'fields' => 'ID' ) ) as $id ) {
			$ids[] = (int) $id;
		}
		$this->ids = array_values( array_unique( array_filter( $ids ) ) );
		return $this->ids;
	}

	/** body.pn-co-designer lets every page show Co-Designers their own way in (CSS only, nothing cached for them). */
	public function body_class( $classes ) {
		if ( $this->ready() && $this->is_co_designer() ) {
			$classes[] = 'pn-co-designer';
		}
		return $classes;
	}

	/** Where a non-Co-Designer is sent: sign in first, then the Co-Designer on /membership/. */
	private function way_in( $back = '' ) {
		if ( ! is_user_logged_in() ) {
			return wp_login_url( $back ? $back : home_url( '/design-studio/' ) );
		}
		return home_url( '/membership/#pnms-co' );
	}

	private function current_url() {
		$uri = isset( $_SERVER['REQUEST_URI'] ) ? wp_unslash( $_SERVER['REQUEST_URI'] ) : '/'; // phpcs:ignore
		return home_url( (string) $uri );
	}

	/** /design-studio/?go=studio|messages|invite|profile|nations, or ?go=nation&n=<slug>: the Co-Designer's own page. */
	public function go() {
		if ( is_admin() || empty( $_GET['go'] ) || ! $this->ready() ) { // phpcs:ignore WordPress.Security.NonceVerification
			return;
		}
		$go = sanitize_key( wp_unslash( $_GET['go'] ) ); // phpcs:ignore WordPress.Security.NonceVerification
		if ( ! in_array( $go, array( 'studio', 'messages', 'invite', 'profile', 'nations', 'nation', 'members' ), true ) ) {
			return;
		}
		nocache_headers();
		if ( ! $this->is_co_designer() ) {
			wp_safe_redirect( $this->way_in( $this->current_url() ) );
			exit;
		}
		$uid = get_current_user_id();
		$me  = function_exists( 'bp_members_get_user_url' ) ? bp_members_get_user_url( $uid ) : home_url( '/' );
		$to  = home_url( '/design-studio/' );
		if ( 'studio' === $go && function_exists( 'bp_get_activity_directory_permalink' ) && bp_is_active( 'activity' ) ) {
			$to = bp_get_activity_directory_permalink();
		} elseif ( 'messages' === $go && bp_is_active( 'messages' ) ) {
			$to = function_exists( 'bp_members_get_path_chunks' ) ? bp_members_get_user_url( $uid, bp_members_get_path_chunks( array( bp_get_messages_slug() ) ) ) : trailingslashit( $me ) . 'messages/';
		} elseif ( 'invite' === $go && function_exists( 'bp_get_members_invitations_send_invites_permalink' ) ) {
			$to = bp_get_members_invitations_send_invites_permalink( $uid );
		} elseif ( 'profile' === $go ) {
			$to = $me;
		} elseif ( 'members' === $go && function_exists( 'bp_get_members_directory_permalink' ) ) {
			$to = bp_get_members_directory_permalink();
		} elseif ( ( 'nations' === $go || 'nation' === $go ) && bp_is_active( 'groups' ) ) {
			$to = function_exists( 'bp_get_groups_directory_url' ) ? bp_get_groups_directory_url() : home_url( '/' );
			$n  = isset( $_GET['n'] ) ? sanitize_title( wp_unslash( $_GET['n'] ) ) : ''; // phpcs:ignore WordPress.Security.NonceVerification
			if ( 'nation' === $go && '' !== $n ) {
				$gid = groups_get_id( 'perfect-' . $n );
				if ( $gid ) {
					$to = bp_get_group_url( groups_get_group( $gid ) );
				}
			}
		}
		wp_safe_redirect( $to );
		exit;
	}

	/** The Design Studio's pages open to Co-Designers alone; the invitation sign-up and activation stay open. */
	public function gate() {
		if ( is_admin() || ! $this->ready() || ! function_exists( 'is_buddypress' ) || ! is_buddypress() ) {
			return;
		}
		if ( ( function_exists( 'bp_is_register_page' ) && bp_is_register_page() ) || ( function_exists( 'bp_is_activation_page' ) && bp_is_activation_page() ) ) {
			// v1.11: the sign-up form carries a security code that expires within a day, so the page is never cached
			nocache_headers();
			header( 'X-LiteSpeed-Cache-Control: no-cache' );
			do_action( 'litespeed_control_set_nocache', 'Perfect Nations Live: the Design Studio sign-up' );
			if ( is_user_logged_in() && function_exists( 'bp_is_register_page' ) && bp_is_register_page() ) {
				$this->invite_signed_in();
			}
			return;
		}
		nocache_headers();
		if ( ! $this->is_co_designer() ) {
			wp_safe_redirect( $this->way_in( $this->current_url() ) );
			exit;
		}
		// Only Co-Designers have a profile in the Design Studio.
		if ( function_exists( 'bp_is_user' ) && bp_is_user() && ! $this->is_co_designer( bp_displayed_user_id() ) ) {
			wp_safe_redirect( function_exists( 'bp_get_members_directory_permalink' ) ? bp_get_members_directory_permalink() : home_url( '/design-studio/' ) );
			exit;
		}
	}

	/** The Design Studio's actions through admin-ajax.php (posting, joining, messages): Co-Designers alone. */
	public function ajax_gate() {
		if ( ! wp_doing_ajax() || ! $this->ready() || empty( $_REQUEST['action'] ) ) { // phpcs:ignore WordPress.Security.NonceVerification
			return;
		}
		$action = sanitize_key( wp_unslash( $_REQUEST['action'] ) ); // phpcs:ignore WordPress.Security.NonceVerification
		$hit    = false;
		foreach ( self::AJAX_PREFIXES as $prefix ) {
			if ( 0 === strpos( $action, $prefix ) ) {
				$hit = true;
				break;
			}
		}
		if ( $hit && ! $this->is_co_designer() ) {
			wp_send_json_error( array( 'feedback' => 'The Design Studio is open to Co-Designers.' ), 403 );
		}
	}

	/** BuddyPress's REST routes, and since v1.15 those of the live chat, the badges and the events: Co-Designers alone. */
	public function rest_gate( $result, $server, $request ) {
		if ( null !== $result || ! $this->ready() || ! is_object( $request ) || ! method_exists( $request, 'get_route' ) ) {
			return $result;
		}
		$route  = (string) $request->get_route();
		$studio = 0 === strpos( $route, '/buddypress/' )
			|| 0 === strpos( $route, '/better-messages/' )          // v1.15: live chat
			|| false !== strpos( $route, 'gamipress' )               // v1.15: badges and points, user earnings and logs
			|| false !== strpos( $route, 'events-manager' );         // v1.15: events
		if ( $studio && ! $this->is_co_designer() ) {
			return new WP_Error( 'pn_co_designers', 'The Design Studio is open to Co-Designers.', array( 'status' => is_user_logged_in() ? 403 : 401 ) );
		}
		return $result;
	}

	/** A Co-Designer's invitation accepted: the new member becomes a Co-Designer, and the profile remembers who invited them. */
	public function invitation_accepted( $r ) {
		if ( ! $this->ready() || ! is_array( $r ) || empty( $r['class'] ) || 'BP_Members_Invitation_Manager' !== $r['class'] || empty( $r['id'] ) ) {
			return;
		}
		$invite = class_exists( 'BP_Invitation' ) ? new BP_Invitation( (int) $r['id'] ) : null;
		if ( ! $invite || empty( $invite->invitee_email ) ) {
			return;
		}
		$user = get_user_by( 'email', $invite->invitee_email );
		if ( ! $user ) {
			return;
		}
		$inviter = isset( $invite->inviter_id ) ? (int) $invite->inviter_id : 0;
		if ( $inviter && ! $this->is_co_designer( $inviter ) ) {
			return;  // only a Co-Designer's invitation makes a Co-Designer
		}
		if ( $inviter ) {
			update_user_meta( $user->ID, 'pn_invited_by', $inviter );
		}
		update_user_meta( $user->ID, 'pn_co_designer_since', gmdate( 'Y-m-d' ) );
		if ( function_exists( 'pmpro_changeMembershipLevel' ) && ! pmpro_hasMembershipLevel( $this->level(), $user->ID ) ) {
			pmpro_changeMembershipLevel( $this->level(), $user->ID );
		}
		$this->ids = null;
		$this->seen( $user->ID );
	}

	/**
	 * v1.11 (Preeti Sinha, 6 Dec 2026: "When Bill clicks on the link to Join it just opens on homepage?"): BuddyPress
	 * sends anyone signed in away from the sign-up page, to the homepage, without a word, so an invitation opened in a
	 * browser where someone else is signed in seems broken. When the address carries a valid invitation, say what is
	 * happening instead: sign out (the link brings the invitation straight back) or open it in a private window. If the
	 * invitation is for the account that is signed in, it is accepted here and the Studio opens.
	 */
	private function invite_signed_in() {
		if ( empty( $_GET['inv'] ) || empty( $_GET['ih'] ) || ! function_exists( 'bp_get_members_invitation_from_request' ) ) { // phpcs:ignore WordPress.Security.NonceVerification
			return;
		}
		$invite = bp_get_members_invitation_from_request();
		if ( empty( $invite->id ) || empty( $invite->invitee_email ) ) {
			return;
		}
		$me     = wp_get_current_user();
		$studio = home_url( '/design-studio/' );
		if ( 0 === strcasecmp( (string) $me->user_email, (string) $invite->invitee_email ) ) {
			if ( empty( $invite->accepted ) && class_exists( 'BP_Members_Invitation_Manager' ) ) {
				$manager = new BP_Members_Invitation_Manager();
				$manager->accept_invitation( array( 'id' => (int) $invite->id ) );
			}
			wp_safe_redirect( add_query_arg( 'go', 'studio', $studio ) );
			exit;
		}
		if ( ! empty( $invite->accepted ) ) {
			$this->approve_done( 'This invitation has been accepted', 'The account it opened signs in at perfectnations.com/login/. This browser is signed in as ' . $me->display_name . '.', array( 'Back to the Design Studio' => $studio ) );
		}
		$this->approve_done(
			'This invitation is for ' . $invite->invitee_email,
			'This browser is signed in to Perfect Nations as ' . $me->display_name . ', so the sign-up form cannot open here. Sign out, and the invitation opens straight away; or open the invitation link in a private window, or on the invitee' . "\u{2019}" . 's own computer or phone.',
			array( 'Sign out and accept the invitation' => wp_logout_url( $this->current_url() ), 'Back to the Design Studio' => $studio )
		);
	}

	/** v1.11: BuddyPress lists a member only once they have a last activity; a new Co-Designer is listed at once. */
	private function seen( $user_id ) {
		if ( function_exists( 'bp_update_user_last_activity' ) && function_exists( 'bp_get_user_last_activity' ) && '' === (string) bp_get_user_last_activity( $user_id ) ) {
			bp_update_user_last_activity( $user_id );
		}
	}

	/** Only Co-Designers send invitations. */
	public function user_can( $retval, $user_id, $capability, $site_id = 0, $args = array() ) {
		if ( in_array( $capability, array( 'bp_members_send_invitation', 'bp_members_invitations_view_send_screen', 'bp_members_invitations_view_screens' ), true ) && ! $this->is_co_designer( $user_id ) ) {
			return false;
		}
		return $retval;
	}

	/** The Co-Designers' directory lists Co-Designers alone. */
	public function directory_args( $r ) {
		if ( $this->ready() && is_array( $r ) && empty( $r['include'] ) ) {
			$ids          = $this->co_designer_ids();
			$r['include'] = $ids ? $ids : array( 0 );
		}
		return $r;
	}

	/** Mentions and message recipients are suggested from the Co-Designers alone. */
	public function suggestion_args( $args ) {
		if ( $this->ready() && is_array( $args ) ) {
			$ids             = $this->co_designer_ids();
			$args['include'] = $ids ? $ids : array( 0 );
		}
		return $args;
	}

	/** Messages go from a Co-Designer to Co-Designers. */
	public function message_before_save( $message ) {
		if ( ! $this->ready() || ! is_object( $message ) ) {
			return;
		}
		if ( ! $this->is_co_designer( (int) $message->sender_id ) ) {
			$message->recipients = array();
			return;
		}
		$keep = array();
		foreach ( (array) $message->recipients as $k => $rec ) {
			$uid = is_object( $rec ) && isset( $rec->user_id ) ? (int) $rec->user_id : (int) $rec;
			if ( $this->is_co_designer( $uid ) ) {
				$keep[ $k ] = $rec;
			}
		}
		$message->recipients = $keep;
	}


	/** Settings > Perfect Nations Live > Set up the Design Studio: the profile fields and one studio for each blueprint. */
	public function handle_setup() {
		if ( ! current_user_can( 'manage_options' ) ) {
			wp_die( 'Not allowed.' );
		}
		check_admin_referer( 'pn_live_studio_setup' );
		$made = array( 'fields' => 0, 'groups' => 0, 'forums' => 0 );
		if ( $this->ready() ) {
			$made = $this->setup();
		}
		wp_safe_redirect( add_query_arg( array( 'page' => 'pn-live', 'pn-studio' => $made['fields'] . '-' . $made['groups'] . '-' . ( isset( $made['forums'] ) ? (int) $made['forums'] : 0 ) ), admin_url( 'options-general.php' ) ) );
		exit;
	}

	/** @return array{fields:int,groups:int} */
	/** v1.12.1: a profile field added in a new version (Nations on my cover) is created once, without pressing Set up. */
	public function fields_once() {
		$want = md5( wp_json_encode( wp_list_pluck( self::FIELDS, 0 ) ) );
		if ( get_option( 'pn_live_studio_fields' ) === $want || ! function_exists( 'bp_is_active' ) || ! bp_is_active( 'xprofile' ) || ! function_exists( 'xprofile_insert_field' ) ) {
			return;
		}
		update_option( 'pn_live_studio_fields', $want, true );
		$this->setup_fields();
	}

	/** The profile fields of the Design Studio, in the base group; each one added only if missing. */
	private function setup_fields() {
		$made = 0;
		$have = array();
		foreach ( (array) bp_xprofile_get_groups( array( 'profile_group_id' => 1, 'fetch_fields' => true ) ) as $g ) {
			foreach ( (array) $g->fields as $f ) {
				$have[ strtolower( $f->name ) ] = true;
			}
		}
		foreach ( self::FIELDS as $i => $f ) {
			if ( isset( $have[ strtolower( $f[0] ) ] ) ) {
				continue;
			}
			if ( xprofile_insert_field( array( 'field_group_id' => 1, 'type' => $f[1], 'name' => $f[0], 'description' => $f[2], 'field_order' => 10 + $i, 'can_delete' => true ) ) ) {
				++$made;
			}
		}
		return $made;
	}

	public function setup() {
		$made = array( 'fields' => 0, 'groups' => 0 );
		if ( bp_is_active( 'xprofile' ) && function_exists( 'xprofile_insert_field' ) ) {
			$made['fields'] = $this->setup_fields();
		}
		if ( bp_is_active( 'groups' ) && function_exists( 'groups_create_group' ) ) {
			$creator = get_current_user_id();
			foreach ( PN_Live_Pages::instance()->blueprint_nations() as $slug => $name ) {
				if ( groups_get_id( 'perfect-' . $slug ) ) {
					continue;
				}
				$gid = groups_create_group( array(
					'creator_id'  => $creator,
					'name'        => 'Perfect ' . $name . ' Design Studio',
					'slug'        => 'perfect-' . $slug,
					'description' => 'The Design Studio of Perfect ' . $name . ': the Co-Designers who design and finance basic standards of living for everyone in ' . $name . '. The blueprint: ' . home_url( '/blueprints/' . $slug . '/' ),
					'status'      => 'public',
				) );
				if ( $gid ) {
					groups_update_groupmeta( $gid, 'total_member_count', 1 );
					groups_update_groupmeta( $gid, 'last_activity', bp_core_current_time() );
					++$made['groups'];
				}
			}
		}
		$made['forums'] = $this->setup_forums( 0 )['made'];  // v1.14
		$this->community_defaults();                           // v1.16
		return $made;
	}

	/* ===== v1.14: the forums of the Nation Studios (bbPress), for Co-Designers alone ===== */

	const FORUM_TYPES    = array( 'forum', 'topic', 'reply' );
	const FORUM_TAXONOMY = 'topic-tag';

	/** bbPress is active, with its BuddyPress group forums, and the Design Studio is ready. */
	private function forums_ready() {
		return $this->ready() && function_exists( 'bbpress' ) && function_exists( 'bbp_insert_forum' ) && function_exists( 'bbp_get_group_forum_ids' ) && function_exists( 'bbp_add_forum_id_to_group' );
	}

	/**
	 * The post types of the Studio's add-ons, each only while its plugin is active: the forums (bbPress), the badges and
	 * points (GamiPress, with every achievement and rank type the site creates) and the events (Events Manager).
	 */
	public function studio_types() {
		$t = array();
		if ( function_exists( 'bbpress' ) ) {
			$t = array_merge( $t, self::FORUM_TYPES );
		}
		if ( function_exists( 'GamiPress' ) ) {
			$t = array_merge( $t, array( 'points-type', 'achievement-type', 'rank-type', 'points-award', 'points-deduct', 'step', 'rank-requirement' ) );
			$g = GamiPress();
			foreach ( array( 'achievement_types', 'rank_types' ) as $k ) {
				if ( is_object( $g ) && isset( $g->$k ) && is_array( $g->$k ) ) {
					$t = array_merge( $t, array_keys( $g->$k ) );
				}
			}
		}
		if ( defined( 'EM_POST_TYPE_EVENT' ) ) {
			$t = array_merge( $t, array( EM_POST_TYPE_EVENT, 'event-recurring', defined( 'EM_POST_TYPE_LOCATION' ) ? EM_POST_TYPE_LOCATION : 'location' ) );
		}
		return array_values( array_unique( array_filter( array_map( 'strval', $t ) ) ) );
	}

	/** Their taxonomies: topic tags (bbPress), event categories and tags (Events Manager). */
	public function studio_taxonomies() {
		$t = array();
		if ( function_exists( 'bbpress' ) ) {
			$t[] = self::FORUM_TAXONOMY;
		}
		if ( defined( 'EM_POST_TYPE_EVENT' ) ) {
			$t[] = defined( 'EM_TAXONOMY_CATEGORY' ) ? EM_TAXONOMY_CATEGORY : 'event-categories';
			$t[] = defined( 'EM_TAXONOMY_TAG' ) ? EM_TAXONOMY_TAG : 'event-tags';
		}
		return $t;
	}

	/** v1.15: the pages Events Manager answers on (events, locations, categories, tags, bookings), by their ids. */
	private function events_pages() {
		if ( ! defined( 'EM_POST_TYPE_EVENT' ) ) {
			return array();
		}
		$ids = array();
		foreach ( array( 'dbem_events_page', 'dbem_locations_page', 'dbem_categories_page', 'dbem_tags_page', 'dbem_my_bookings_page', 'dbem_edit_events_page', 'dbem_edit_locations_page', 'dbem_edit_bookings_page' ) as $o ) {
			$id = (int) get_option( $o );
			if ( $id > 0 ) {
				$ids[] = $id;
			}
		}
		return $ids;
	}

	/**
	 * v1.15: Events Manager answers its calendar feeds (/events.ics, ?ical=1) and its AJAX (em_ajax, em_ajax_action)
	 * at init, before any page is chosen, and answers every address under its events and locations slugs; so they are
	 * checked here, first thing at init. Co-Designers pass; anyone else is sent to sign in, or answered 403.
	 */
	/**
	 * v1.16: the actions Events Manager answers by name, through admin-ajax.php (some of them to visitors) or on any
	 * address at init: its searches, its bookings and its event and location forms (Events Manager 7.10, em-actions.php).
	 */
	const EM_ACTIONS = array( 'search_events', 'search_events_grouped', 'search_locations', 'search_tags', 'search_cats', 'geocoding_search', 'search_states', 'search_towns', 'search_regions', 'locations_search', 'booking_add', 'booking_add_one', 'booking_cancel', 'booking_save', 'booking_set_status', 'booking_resend_email', 'booking_modify_person', 'bookings_add_note', 'booking_form', 'booking_form_summary', 'booking_form_nonces', 'booking_recurrences', 'booking_recurrence_dates', 'booking_rsvp_change', 'booking_set_rsvp_status', 'booking_checkout_card', 'booking_checkout_confirmation', 'event_save', 'event_duplicate', 'event_delete', 'event_detach', 'event_attach', 'location_save', 'location_delete', 'location_duplicate', 'convert_to_recurrence' );

	public function early_gate() {
		if ( ! defined( 'EM_POST_TYPE_EVENT' ) || ! $this->ready() || ( is_admin() && ! wp_doing_ajax() ) ) {
			return;
		}
		$uri  = isset( $_SERVER['REQUEST_URI'] ) ? (string) wp_unslash( $_SERVER['REQUEST_URI'] ) : ''; // phpcs:ignore
		$path = '/' . ltrim( (string) wp_parse_url( $uri, PHP_URL_PATH ), '/' );
		// Events Manager reads em_ajax and em_ajax_action on every request, admin-ajax.php included, whatever the action
		$action = isset( $_REQUEST['action'] ) ? sanitize_key( wp_unslash( $_REQUEST['action'] ) ) : ''; // phpcs:ignore WordPress.Security.NonceVerification
		$ajax   = ! empty( $_REQUEST['em_ajax'] ) || ! empty( $_REQUEST['em_ajax_action'] ) || ! empty( $_REQUEST['ical'] ) // phpcs:ignore WordPress.Security.NonceVerification
			|| ( wp_doing_ajax() && 0 === strpos( $action, 'em_' ) )
			|| in_array( $action, self::EM_ACTIONS, true );  // v1.16: Events Manager's searches, bookings and forms
		$under = false;
		foreach ( array( 'EM_POST_TYPE_EVENT_SLUG', 'EM_POST_TYPE_LOCATION_SLUG' ) as $c ) {
			$slug = defined( $c ) ? trim( (string) constant( $c ), '/' ) : '';
			if ( '' !== $slug && ( $path === '/' . $slug || 0 === strpos( $path, '/' . $slug . '/' ) ) ) {
				$under = true;
			}
		}
		$feed = (bool) preg_match( '#events\.ics$#', $path );
		if ( ! $ajax && ! $under && ! $feed ) {
			return;
		}
		nocache_headers();
		if ( $this->is_co_designer() ) {
			return;
		}
		if ( $ajax || $feed ) {
			status_header( is_user_logged_in() ? 403 : 401 );
			header( 'Content-Type: text/plain; charset=utf-8' );
			echo 'The Design Studio is open to Co-Designers.';
			exit;
		}
		wp_safe_redirect( $this->way_in( $this->current_url() ) );
		exit;
	}

	/** Every page, feed and request of the forums, badges and events opens to Co-Designers alone, as the Studio does. */
	public function forum_gate() {
		if ( is_admin() || ! $this->ready() ) {
			return;
		}
		$types = $this->studio_types();
		$taxes = $this->studio_taxonomies();
		if ( ! $types && ! $taxes ) {
			return;
		}
		$ajax  = ! empty( $_REQUEST['bbp-ajax'] ); // phpcs:ignore WordPress.Security.NonceVerification
		$pages = $this->events_pages();
		$hit   = $ajax
			|| ( function_exists( 'is_bbpress' ) && is_bbpress() )
			|| ( $types && ( is_singular( $types ) || is_post_type_archive( $types ) ) )
			|| ( $taxes && is_tax( $taxes ) )
			|| ( $pages && is_page( $pages ) )
			|| '' !== (string) get_query_var( 'ical' )
			|| ( is_feed() && array_intersect( (array) get_query_var( 'post_type' ), $types ) );
		if ( ! $hit ) {
			return;
		}
		nocache_headers();
		if ( $this->is_co_designer() ) {
			return;
		}
		if ( $ajax ) {
			wp_send_json_error( array( 'feedback' => 'The Design Studio is open to Co-Designers.' ), 403 );
		}
		wp_safe_redirect( $this->way_in( $this->current_url() ) );
		exit;
	}

	/** The add-ons' post types (forums, badges, events) stay out of the REST API and the site search. */
	public function forum_type_args( $args, $type ) {
		if ( is_array( $args ) && in_array( (string) $type, $this->studio_types(), true ) ) {
			$args['show_in_rest']        = false;
			$args['exclude_from_search'] = true;
		}
		return $args;
	}

	/** Their taxonomies (topic tags, event categories and tags) stay out of the REST API. */
	public function forum_taxonomy_args( $args, $taxonomy ) {
		if ( is_array( $args ) && in_array( (string) $taxonomy, $this->studio_taxonomies(), true ) ) {
			$args['show_in_rest'] = false;
		}
		return $args;
	}

	/** None of them in WordPress's sitemaps. */
	public function sitemap_types( $types ) {
		foreach ( $this->studio_types() as $t ) {
			unset( $types[ $t ] );
		}
		return $types;
	}

	public function sitemap_taxonomies( $taxonomies ) {
		foreach ( $this->studio_taxonomies() as $t ) {
			unset( $taxonomies[ $t ] );
		}
		return $taxonomies;
	}

	/** Nor in Jetpack's. */
	public function jetpack_sitemap_types( $types ) {
		return array_values( array_diff( (array) $types, $this->studio_types() ) );
	}

	/** Nor in Rank Math's. */
	public function rank_math_exclude_type( $exclude, $type ) {
		return in_array( (string) $type, $this->studio_types(), true ) ? true : $exclude;
	}

	public function rank_math_exclude_taxonomy( $exclude, $taxonomy ) {
		return in_array( (string) $taxonomy, $this->studio_taxonomies(), true ) ? true : $exclude;
	}

	/** BuddyPress Group Email Subscription: a Nation Studio with no default of its own sends a daily digest. */
	public function digest_default( $level, $group_id = 0 ) {
		return ( $this->ready() && is_string( $level ) && in_array( $level, array( '', 'supersub' ), true ) ) ? 'dig' : $level;
	}

	/** The forums are made by themselves: forty Nation Studios each time an administrator opens the dashboard. */
	public function forums_once() {
		if ( wp_doing_ajax() || ! current_user_can( 'manage_options' ) || ! $this->forums_ready() || ! bp_is_active( 'groups' ) ) {
			return;
		}
		$want = self::VERSION_FORUMS . ':' . count( PN_Live_Pages::instance()->blueprint_nations() );
		if ( get_option( 'pn_live_studio_forums' ) === $want ) {
			return;
		}
		$r = $this->setup_forums( 40 );
		if ( 0 === $r['left'] ) {
			update_option( 'pn_live_studio_forums', $want, false );
		}
	}

	const VERSION_FORUMS = '1.14';

	/**
	 * v1.19: Set up the Design Studio when the plugin is activated (as the WordPress.com connector can do), so it needs
	 * no dashboard: the profile fields, the default settings, and the forums, forty now and the rest 25 a visit after.
	 */
	public function activate_setup() {
		if ( ! $this->ready() ) {
			return;
		}
		if ( function_exists( 'bp_is_active' ) && bp_is_active( 'xprofile' ) && function_exists( 'xprofile_insert_field' ) ) {
			$this->setup_fields();
		}
		$this->community_defaults();
		$r = $this->setup_forums( 40 );
		if ( $r['left'] > 0 ) {
			update_option( 'pn_live_forums_more', 1, false );
		}
	}

	/** After a page has gone to its reader: the next 25 forums, until every Nation Studio has one. */
	public function forums_more() {
		if ( ! get_option( 'pn_live_forums_more' ) || wp_doing_ajax() || get_transient( 'pn_live_forums_lock' ) || ! $this->forums_ready() || ! bp_is_active( 'groups' ) ) {
			return;
		}
		set_transient( 'pn_live_forums_lock', 1, 120 );
		if ( function_exists( 'fastcgi_finish_request' ) ) {
			fastcgi_finish_request();
		} elseif ( function_exists( 'litespeed_finish_request' ) ) {
			litespeed_finish_request();
		}
		$r = $this->setup_forums( 25 );
		if ( 0 === $r['left'] ) {
			delete_option( 'pn_live_forums_more' );
			update_option( 'pn_live_studio_forums', self::VERSION_FORUMS . ':' . count( PN_Live_Pages::instance()->blueprint_nations() ), false );
		}
		delete_transient( 'pn_live_forums_lock' );
	}

	/** How many Nation Studios have their forum, for the settings page. */
	private function forum_count() {
		if ( ! $this->forums_ready() || ! function_exists( 'groups_get_id' ) ) {
			return '';
		}
		$n   = 0;
		$all = 0;
		foreach ( PN_Live_Pages::instance()->blueprint_nations() as $slug => $name ) {
			$gid = (int) groups_get_id( 'perfect-' . $slug );
			if ( $gid <= 0 ) {
				continue;
			}
			++$all;
			if ( ! empty( bbp_get_group_forum_ids( $gid ) ) ) {
				++$n;
			}
		}
		return $n . ' of ' . $all . ' Nation Studios';
	}

	/**
	 * A forum for each Nation Studio that has none, as bbPress makes one when a group is created with a forum: under the
	 * group forums' root, public for a public studio, joined to its group, and the group's forum switched on.
	 *
	 * @return array{made:int,left:int}
	 */
	private function setup_forums( $limit = 0 ) {
		$out = array( 'made' => 0, 'left' => 0 );
		if ( ! $this->forums_ready() || ! bp_is_active( 'groups' ) || ! function_exists( 'groups_get_id' ) ) {
			return $out;
		}
		foreach ( PN_Live_Pages::instance()->blueprint_nations() as $slug => $name ) {
			$gid = (int) groups_get_id( 'perfect-' . $slug );
			if ( $gid <= 0 || ! empty( bbp_get_group_forum_ids( $gid ) ) ) {
				continue;
			}
			if ( $limit && $out['made'] >= $limit ) {
				++$out['left'];
				continue;
			}
			$group = groups_get_group( $gid );
			if ( empty( $group->id ) ) {
				continue;
			}
			if ( 'hidden' === $group->status ) {
				$status = bbp_get_hidden_status_id();
			} elseif ( 'private' === $group->status ) {
				$status = bbp_get_private_status_id();
			} else {
				$status = bbp_get_public_status_id();
			}
			$fid = bbp_insert_forum(
				array(
					'post_parent'  => function_exists( 'bbp_get_group_forums_root_id' ) ? bbp_get_group_forums_root_id() : 0,
					'post_title'   => $group->name,
					'post_content' => 'The forum of the Perfect ' . $name . ' Design Studio: one topic for each question, idea or design for ' . $name . ', with its replies.',
					'post_status'  => $status,
					'post_author'  => (int) $group->creator_id,
				)
			);
			if ( empty( $fid ) || is_wp_error( $fid ) ) {
				continue;
			}
			bbp_add_forum_id_to_group( $gid, $fid );
			bbp_add_group_id_to_forum( $fid, $gid );
			groups_update_groupmeta( $gid, '_bbp_forum_enabled_' . $fid, true );
			$group->enable_forum = 1;
			$group->save();
			++$out['made'];
		}
		if ( $out['made'] && function_exists( 'bbp_repair_forum_visibility' ) ) {
			bbp_repair_forum_visibility();
		}
		return $out;
	}

	/* ===== v1.16: the community's default settings (live chat, badges and points, events), each set once ===== */

	const DEFAULTS_OPTION = 'pn_live_community_defaults';
	const POINTS_SLUG     = 'design-points';
	const BADGE_SLUG      = 'badge';

	/**
	 * The badges: slug => title, description, points on earning, how it is earned (triggers or admin), steps.
	 * A step is: trigger, label, optional. Optional steps make an either-or badge (Connector).
	 * 'bp' marks a badge that waits for the GamiPress - BuddyPress integration.
	 */
	const BADGES = array(
		'first-topic'           => array( 'First Topic', 'Started a first topic in a Nation Studio forum.', 10, 'triggers', array( array( 'gamipress_bbp_new_topic', 'Start a topic in a forum', false ) ), false ),
		'first-reply'           => array( 'First Reply', 'Replied for the first time in a Nation Studio forum.', 5, 'triggers', array( array( 'gamipress_bbp_new_reply', 'Reply to a topic', false ) ), false ),
		'connector'             => array( 'Connector', 'Made a first friend in the Design Studio.', 5, 'triggers', array( array( 'gamipress_bp_friendship_accepted', 'Accept a friendship request', true ), array( 'gamipress_bp_get_friendship_accepted', 'Have a friendship request accepted', true ) ), true ),
		'studio-member'         => array( 'Studio Member', 'Joined a Nation Studio.', 5, 'triggers', array( array( 'gamipress_bp_join_group', 'Join a Nation Studio', false ) ), true ),
		'founding-co-designer'  => array( 'Founding Co-Designer', 'One of the first Co-Designers of the Perfect Nations Design Studio, named by the Founder.', 25, 'admin', array(), false ),
	);

	/** The ways to earn Design Points: trigger, label, points, daily cap, needs the BuddyPress integration. */
	const POINTS_AWARDS = array(
		array( 'gamipress_bbp_new_topic', 'Start a topic in a forum', 5, 5, false ),
		array( 'gamipress_bbp_new_reply', 'Reply to a topic', 2, 20, false ),
		array( 'gamipress_bp_publish_activity', 'Post an update', 1, 10, true ),
	);

	private function defaults_done() {
		$d = get_option( self::DEFAULTS_OPTION, array() );
		return is_array( $d ) ? $d : array();
	}

	/** Set when an administrator opens the dashboard, each part once its plugin is active. */
	public function defaults_once() {
		if ( wp_doing_ajax() || ! current_user_can( 'manage_options' ) || ! $this->ready() ) {
			return;
		}
		$this->community_defaults();
	}

	/** The GamiPress - BuddyPress integration is loaded (its triggers exist). */
	private function gamipress_bp_ready() {
		return function_exists( 'GamiPress' ) && function_exists( 'gamipress_bp_activity_triggers' );
	}

	/** The GamiPress - bbPress integration is loaded. */
	private function gamipress_bbp_ready() {
		return function_exists( 'GamiPress' ) && function_exists( 'gamipress_bbp_activity_triggers' );
	}

	/**
	 * Sets every part not yet set whose plugin is active, and records it, so a setting the Founder changes later is
	 * never set back. Returns the parts set now.
	 *
	 * @return string[]
	 */
	public function community_defaults() {
		$done = $this->defaults_done();
		$now  = array();
		if ( empty( $done['chat'] ) && function_exists( 'Better_Messages' ) ) {
			$set = get_option( 'bp-better-chat-settings', array() );
			$set = is_array( $set ) ? $set : array();
			$set['enableGroups']          = '1';   // a group chat in every Nation Studio
			$set['friendsMode']           = '1';   // new private chats between friends
			$set['thread_interval']       = 5;     // seconds, in an open conversation
			$set['site_interval']         = 20;    // seconds, elsewhere on the site
			$set['notificationsInterval'] = 15;    // minutes before an email for an unread message
			update_option( 'bp-better-chat-settings', $set );
			$done['chat'] = gmdate( 'Y-m-d' );
			$now[]        = 'chat';
		}
		if ( empty( $done['events'] ) && defined( 'EM_POST_TYPE_EVENT' ) && get_option( 'dbem_version' ) ) {
			update_option( 'dbem_rsvp_enabled', 1 );                       // RSVPs on
			update_option( 'dbem_bookings_approval', 0 );                  // confirmed at once
			update_option( 'dbem_bookings_anonymous', 0 );                 // signed-in Co-Designers only
			update_option( 'dbem_bookings_registration_disable', 1 );      // a booking never opens an account
			update_option( 'dbem_timezone_default', 'America/New_York' );  // New York time
			$done['events'] = gmdate( 'Y-m-d' );
			$now[]          = 'events';
		}
		// GamiPress: only when an integration is loaded whose part is not yet set, so a dashboard visit costs one option read
		$gp_bbp = $this->gamipress_bbp_ready() && ( empty( $done['points'] ) || empty( $done['badges'] ) );
		$gp_bp  = $this->gamipress_bp_ready() && ( empty( $done['points_bp'] ) || empty( $done['badges_bp'] ) );
		if ( $gp_bbp || $gp_bp ) {
			$made = $this->gamipress_defaults( $done );
			$now  = array_merge( $now, $made );
		}
		if ( $now ) {
			update_option( self::DEFAULTS_OPTION, $done, false );
		}
		return $now;
	}

	/** A published GamiPress post of this type and slug, or 0. */
	private function gp_find( $type, $slug, $parent = -1 ) {
		global $wpdb;
		$sql = $wpdb->prepare( "SELECT ID FROM {$wpdb->posts} WHERE post_type = %s AND post_name = %s AND post_status = 'publish'", $type, $slug );
		if ( $parent >= 0 ) {
			$sql .= $wpdb->prepare( ' AND post_parent = %d', $parent );
		}
		return (int) $wpdb->get_var( $sql . ' LIMIT 1' ); // phpcs:ignore WordPress.DB.PreparedSQL.NotPrepared
	}

	/** A requirement (points award or step) under $parent with this trigger, or 0. */
	private function gp_requirement( $type, $parent, $trigger ) {
		global $wpdb;
		return (int) $wpdb->get_var( $wpdb->prepare( "SELECT p.ID FROM {$wpdb->posts} p JOIN {$wpdb->postmeta} m ON ( m.post_id = p.ID AND m.meta_key = '_gamipress_trigger_type' ) WHERE p.post_type = %s AND p.post_parent = %d AND m.meta_value = %s AND p.post_status = 'publish' LIMIT 1", $type, $parent, $trigger ) );
	}

	private function gp_insert( $args, $meta ) {
		$id = wp_insert_post( array_merge( array( 'post_status' => 'publish', 'post_author' => get_current_user_id() ? get_current_user_id() : 1, 'comment_status' => 'closed', 'ping_status' => 'closed' ), $args ), true );
		if ( is_wp_error( $id ) || ! $id ) {
			return 0;
		}
		foreach ( $meta as $k => $v ) {
			update_post_meta( $id, $k, $v );
		}
		return (int) $id;
	}

	/** A requirement (points award or step) with GamiPress's own fields. */
	private function gp_add_requirement( $type, $parent, $order, $trigger, $label, $extra ) {
		if ( $this->gp_requirement( $type, $parent, $trigger ) ) {
			return 0;
		}
		return $this->gp_insert(
			array( 'post_type' => $type, 'post_parent' => $parent, 'post_title' => $label, 'menu_order' => $order ),
			array_merge( array( '_gamipress_trigger_type' => $trigger, '_gamipress_count' => 1, '_gamipress_limit' => 1, '_gamipress_limit_type' => 'unlimited' ), $extra )
		);
	}

	/**
	 * Design Points and the badges. The forum parts wait for the GamiPress - bbPress integration and the BuddyPress
	 * parts for the GamiPress - BuddyPress integration; nothing is made twice.
	 *
	 * @return string[] the parts set now
	 */
	private function gamipress_defaults( &$done ) {
		$now = array();
		$bbp = $this->gamipress_bbp_ready();
		$bp  = $this->gamipress_bp_ready();
		// The points type: Design Point(s)
		$pt = $this->gp_find( 'points-type', self::POINTS_SLUG );
		if ( ! $pt ) {
			$pt = $this->gp_insert(
				array( 'post_type' => 'points-type', 'post_title' => 'Design Point', 'post_name' => self::POINTS_SLUG, 'post_content' => 'Design Points: earned for starting and joining the conversations of the Nation Studios.' ),
				array( '_gamipress_plural_name' => 'Design Points' )
			);
			if ( $pt && function_exists( 'gamipress_register_points_type' ) ) {
				gamipress_register_points_type( $pt, 'Design Point', 'Design Points', self::POINTS_SLUG );
			}
		}
		if ( ! $pt ) {
			return $now;
		}
		foreach ( self::POINTS_AWARDS as $i => $a ) {
			if ( ( $a[4] && ! $bp ) || ( ! $a[4] && ! $bbp ) ) {
				continue;
			}
			$this->gp_add_requirement( 'points-award', $pt, $i, $a[0], $a[1], array(
				'_gamipress_points'           => $a[2],
				'_gamipress_points_type'      => self::POINTS_SLUG,
				'_gamipress_limit'            => $a[3],
				'_gamipress_limit_type'       => 'daily',
				'_gamipress_maximum_earnings' => 0,
			) );
		}
		// The achievement type: Badge(s)
		$bt = $this->gp_find( 'achievement-type', self::BADGE_SLUG );
		if ( ! $bt ) {
			$bt = $this->gp_insert(
				array( 'post_type' => 'achievement-type', 'post_title' => 'Badge', 'post_name' => self::BADGE_SLUG ),
				array( '_gamipress_plural_name' => 'Badges' )
			);
			if ( $bt && function_exists( 'gamipress_register_achievement_type' ) ) {
				gamipress_register_achievement_type( $bt, 'Badge', 'Badges', self::BADGE_SLUG );
			}
		}
		if ( ! $bt ) {
			return $now;
		}
		$order = 0;
		foreach ( self::BADGES as $slug => $b ) {
			++$order;
			if ( $b[5] && ! $bp ) {
				continue;
			}
			$needs_bbp = false;
			foreach ( $b[4] as $st ) {
				$needs_bbp = $needs_bbp || 0 === strpos( $st[0], 'gamipress_bbp_' );
			}
			if ( $needs_bbp && ! $bbp ) {
				continue;
			}
			$id = $this->gp_find( self::BADGE_SLUG, $slug );
			if ( ! $id ) {
				$id = $this->gp_insert(
					array( 'post_type' => self::BADGE_SLUG, 'post_title' => $b[0], 'post_name' => $slug, 'post_content' => $b[1], 'menu_order' => $order ),
					array(
						'_gamipress_earned_by'                => $b[3],
						'_gamipress_points'                   => $b[2],
						'_gamipress_points_type'              => self::POINTS_SLUG,
						'_gamipress_maximum_earnings'         => 1,
						'_gamipress_global_maximum_earnings'  => 0,
						'_gamipress_hidden'                   => 'show',
						'_gamipress_congratulations_text'     => 'Congratulations: you have earned the ' . $b[0] . ' badge.',
					)
				);
			}
			if ( ! $id ) {
				continue;
			}
			foreach ( $b[4] as $k => $st ) {
				$this->gp_add_requirement( 'step', $id, $k, $st[0], $st[1], $st[2] ? array( '_gamipress_optional' => 'on' ) : array() );
			}
		}
		// What is now complete
		if ( $bbp ) {
			if ( empty( $done['points'] ) ) {
				$done['points'] = gmdate( 'Y-m-d' );
				$now[]          = 'points';
			}
			if ( empty( $done['badges'] ) ) {
				$done['badges'] = gmdate( 'Y-m-d' );
				$now[]          = 'badges';
			}
		}
		if ( $bp ) {
			if ( empty( $done['points_bp'] ) ) {
				$done['points_bp'] = gmdate( 'Y-m-d' );
				$now[]             = 'points_bp';
			}
			if ( empty( $done['badges_bp'] ) ) {
				$done['badges_bp'] = gmdate( 'Y-m-d' );
				$now[]             = 'badges_bp';
			}
		}
		if ( $now && function_exists( 'gamipress_flush_cache' ) ) {
			gamipress_flush_cache();  // GamiPress caches which requirements listen to each trigger
		}
		return $now;
	}

	/** For the settings page: what the defaults have set, in words. */
	private function defaults_status( $part ) {
		$done = $this->defaults_done();
		switch ( $part ) {
			case 'chat':
				return empty( $done['chat'] ) ? '' : ' Defaults set ' . esc_html( $done['chat'] ) . ': a group chat in every Nation Studio, new private chats between friends, refresh every 5 seconds in a conversation and 20 elsewhere, an email for messages unread after 15 minutes.';
			case 'events':
				return empty( $done['events'] ) ? '' : ' Defaults set ' . esc_html( $done['events'] ) . ': free RSVPs confirmed at once, for signed-in Co-Designers only (no guest bookings), New York time; an Events tab in every Nation Studio.';
			case 'gamipress':
				$out = array();
				if ( ! empty( $done['badges'] ) ) {
					$out[] = 'Design Points (5 for a topic, 2 for a reply) and the badges First Topic, First Reply and Founding Co-Designer, set ' . esc_html( $done['badges'] );
				} elseif ( ! $this->gamipress_bbp_ready() ) {
					$out[] = 'the forum points and badges wait for GamiPress - bbPress integration';
				}
				if ( ! empty( $done['badges_bp'] ) ) {
					$out[] = '1 point for an update and the badges Connector and Studio Member, set ' . esc_html( $done['badges_bp'] );
				} elseif ( ! $this->gamipress_bp_ready() ) {
					$out[] = 'the update points and the badges Connector and Studio Member wait for GamiPress - BuddyPress integration (Plugins &gt; Activate)';
				}
				return $out ? ' ' . ucfirst( implode( '; ', $out ) ) . '.' : '';
		}
		return '';
	}

	/** The Design Studio, on Settings > Perfect Nations Live. */
	public function admin_section() {
		echo '<h2>The Perfect Nations Design Studio (Co-Designers)</h2>';
		$done = isset( $_GET['pn-studio'] ) ? sanitize_text_field( wp_unslash( $_GET['pn-studio'] ) ) : ''; // phpcs:ignore WordPress.Security.NonceVerification
		if ( '' !== $done ) {
			$p = array_map( 'intval', explode( '-', $done ) );
			echo '<div class="notice notice-success"><p>Set up: ' . (int) $p[0] . ' profile fields, ' . (int) ( isset( $p[1] ) ? $p[1] : 0 ) . ' nation Design Studios and ' . (int) ( isset( $p[2] ) ? $p[2] : 0 ) . ' Nation Studio forums added (those already there were left as they are).</p></div>';
		}
		$bp    = function_exists( 'buddypress' );
		$pm    = function_exists( 'pmpro_hasMembershipLevel' );
		$level = $this->level();
		$lobj  = ( $pm && function_exists( 'pmpro_getLevel' ) ) ? pmpro_getLevel( $level ) : null;
		echo '<p>Co-Designers join by invitation from a Co-Designer and receive the Paid Memberships Pro level named in the manifest (<code>community.level</code> = <strong>' . (int) $level . '</strong>' . ( $lobj ? ', &ldquo;' . esc_html( $lobj->name ) . '&rdquo;' : ', <strong>not found: create a free level with new sign-ups off, then set its id in the manifest</strong>' ) . '). Only Co-Designers and administrators open the Design Studio&rsquo;s pages, post, message or invite.</p>';
		$rows = array(
			'BuddyPress'                        => $bp ? 'active' : 'not active (Plugins &gt; Add New &gt; BuddyPress)',
			'Member invitations'                => ( $bp && function_exists( 'bp_get_members_invitations_allowed' ) ) ? ( bp_get_members_invitations_allowed() ? 'on' : 'off (Settings &gt; BuddyPress &gt; Options)' ) : '&mdash;',
			'Public registration'               => get_option( 'users_can_register' ) ? 'open (turn off: Settings &gt; General &gt; Membership), so that invitations are the only way in' : 'closed: invitations are the only way in',
			'Components'                        => $bp ? implode( ', ', array_keys( (array) bp_get_option( 'bp-active-components', array() ) ) ) : '&mdash;',
			'Co-Designers (with administrators)' => $pm ? (string) count( $this->co_designer_ids() ) : '&mdash;',
			'Forums (bbPress, v1.14)'           => function_exists( 'bbpress' ) ? 'active: every Nation Studio has its own forum, for Co-Designers alone (' . esc_html( $this->forum_count() ) . ')' : 'not active (Plugins &gt; Add New &gt; bbPress)',
			'Email digests (v1.14)'             => function_exists( 'ass_get_default_subscription' ) ? 'active: a Nation Studio with no default of its own sends a daily digest' : 'not active (Plugins &gt; Add New &gt; BuddyPress Group Email Subscription)',
			'Live chat (v1.15)'                 => function_exists( 'Better_Messages' ) ? 'active (Better Messages): its REST API answers Co-Designers alone.' . $this->defaults_status( 'chat' ) : 'not active (Plugins &gt; Add New &gt; Better Messages)',
			'Badges and points (v1.15)'         => function_exists( 'GamiPress' ) ? 'active (GamiPress): its pages, REST API and AJAX are for Co-Designers alone.' . $this->defaults_status( 'gamipress' ) : 'not active (Plugins &gt; Add New &gt; GamiPress, and GamiPress - BuddyPress integration)',
			'The app (v1.18 to v1.20)'          => 'tabs My nations, Blueprints, Wire, Studio and More; installable from any page (the manifest at /?rest_route=/pn-app/v1/manifest, readable through the coming-soon page, and /pn-sw.js); it opens on My nations (/my-nations/). Notifications ' . esc_html( PN_App::instance()->status() ),
			'Events (v1.15)'                    => defined( 'EM_POST_TYPE_EVENT' ) ? 'active (Events Manager): its pages, calendar feeds, searches, bookings and AJAX are for Co-Designers alone.' . $this->defaults_status( 'events' ) : 'not active (Plugins &gt; Add New &gt; Events Manager)',
		);
		echo '<table class="widefat striped" style="max-width:980px"><tbody>';
		foreach ( $rows as $k => $v ) {
			echo '<tr><th style="width:280px">' . esc_html( $k ) . '</th><td>' . wp_kses_post( $v ) . '</td></tr>';
		}
		echo '</tbody></table>';
		if ( $bp ) {
			echo '<form method="post" action="' . esc_url( admin_url( 'admin-post.php' ) ) . '" style="margin:12px 0 16px 0">';
			wp_nonce_field( 'pn_live_studio_setup' );
			echo '<input type="hidden" name="action" value="pn_live_studio_setup"><button class="button button-primary">Set up the Design Studio</button> <span class="description">Adds the profile fields (Role and organisation, Based in, What I bring to the Design Studio), one Design Studio for each published blueprint with its forum, and the default settings of the live chat, badges and points, and events (each set once). Safe to press again.</span></form>';
		}
	}
}

PN_Design_Studio::instance();


/* ===== v1.19: Web Push ===== */
/** v1.19: Web Push (RFC 8291, aes128gcm, with RFC 8292 VAPID), by PHP's OpenSSL alone: no outside service, no library. */
final class PN_Push {
	const P256_SPKI = '3059301306072a8648ce3d020106082a8648ce3d030107034200';

	public static function b64u( $s ) { return rtrim( strtr( base64_encode( $s ), '+/', '-_' ), '=' ); }
	public static function unb64u( $s ) { $s = strtr( (string) $s, '-_', '+/' ); $p = strlen( $s ) % 4; if ( $p ) { $s .= str_repeat( '=', 4 - $p ); } $r = base64_decode( $s, true ); return false === $r ? '' : $r; }

	/** A new P-256 key: array( pem, raw65 ) or null. */
	public static function new_key() {
		if ( ! function_exists( 'openssl_pkey_new' ) ) { return null; }
		$k = @openssl_pkey_new( array( 'curve_name' => 'prime256v1', 'private_key_type' => OPENSSL_KEYTYPE_EC ) ); // phpcs:ignore
		if ( ! $k ) { return null; }
		$pem = '';
		if ( ! openssl_pkey_export( $k, $pem ) ) { return null; }
		return array( $pem, self::raw_public( $k ) );
	}

	public static function raw_public( $k ) {
		$d = openssl_pkey_get_details( $k );
		if ( empty( $d['ec']['x'] ) || empty( $d['ec']['y'] ) ) { return ''; }
		return "\x04" . str_pad( $d['ec']['x'], 32, "\0", STR_PAD_LEFT ) . str_pad( $d['ec']['y'], 32, "\0", STR_PAD_LEFT );
	}

	public static function public_pem( $raw65 ) {
		return "-----BEGIN PUBLIC KEY-----\n" . chunk_split( base64_encode( hex2bin( self::P256_SPKI ) . $raw65 ), 64, "\n" ) . "-----END PUBLIC KEY-----\n";
	}

	/** The encrypted body for one subscription (RFC 8291), or null. */
	public static function encrypt( $payload, $p256dh_b64u, $auth_b64u ) {
		$ua   = self::unb64u( $p256dh_b64u );
		$auth = self::unb64u( $auth_b64u );
		if ( 65 !== strlen( $ua ) || "\x04" !== $ua[0] || 16 !== strlen( $auth ) || ! function_exists( 'openssl_pkey_derive' ) ) { return null; }
		$eph = @openssl_pkey_new( array( 'curve_name' => 'prime256v1', 'private_key_type' => OPENSSL_KEYTYPE_EC ) ); // phpcs:ignore
		$peer = openssl_pkey_get_public( self::public_pem( $ua ) );
		if ( ! $eph || ! $peer ) { return null; }
		$as     = self::raw_public( $eph );
		$shared = openssl_pkey_derive( $peer, $eph, 32 );
		if ( ! $shared || 65 !== strlen( $as ) ) { return null; }
		$ikm   = hash_hkdf( 'sha256', $shared, 32, "WebPush: info\0" . $ua . $as, $auth );
		$salt  = random_bytes( 16 );
		$cek   = hash_hkdf( 'sha256', $ikm, 16, "Content-Encoding: aes128gcm\0", $salt );
		$nonce = hash_hkdf( 'sha256', $ikm, 12, "Content-Encoding: nonce\0", $salt );
		$tag   = '';
		$ct    = openssl_encrypt( $payload . "\x02", 'aes-128-gcm', $cek, OPENSSL_RAW_DATA, $nonce, $tag, '', 16 );
		if ( false === $ct ) { return null; }
		return $salt . pack( 'N', 4096 ) . chr( 65 ) . $as . $ct . $tag;
	}

	/** A VAPID JWT (ES256) for the push service's origin. */
	public static function vapid_jwt( $audience, $subject, $private_pem, $ttl = 43200 ) {
		$h = self::b64u( '{"typ":"JWT","alg":"ES256"}' );
		$p = self::b64u( json_encode( array( 'aud' => $audience, 'exp' => time() + $ttl, 'sub' => $subject ), JSON_UNESCAPED_SLASHES ) );
		$sig = '';
		if ( ! openssl_sign( $h . '.' . $p, $sig, $private_pem, OPENSSL_ALGO_SHA256 ) ) { return null; }
		$raw = self::der_to_raw( $sig );
		return null === $raw ? null : $h . '.' . $p . '.' . self::b64u( $raw );
	}

	/** An ECDSA DER signature as r||s, 32 bytes each. */
	public static function der_to_raw( $der ) {
		$i = 0;
		if ( "\x30" !== ( $der[ $i++ ] ?? '' ) ) { return null; }
		$len = ord( $der[ $i++ ] );
		if ( $len & 0x80 ) { $i += $len & 0x7f; }
		$out = '';
		for ( $n = 0; $n < 2; $n++ ) {
			if ( "\x02" !== ( $der[ $i++ ] ?? '' ) ) { return null; }
			$l = ord( $der[ $i++ ] );
			$v = ltrim( substr( $der, $i, $l ), "\0" );
			$i += $l;
			if ( strlen( $v ) > 32 ) { return null; }
			$out .= str_pad( $v, 32, "\0", STR_PAD_LEFT );
		}
		return $out;
	}
}

/**
 * v1.18: Perfect Nations as an installable web app, the whole site in it.
 * v1.19: My nations (follow nations; the app opens on their news), blueprints saved to read offline, and notifications
 * (a new message or reply in the Design Studio, the morning State of Nations issue, a new Solution for a followed nation).
 */
final class PN_App {

	const THEME   = '#0B3D45';
	const CDN     = 'https://cdn.jsdelivr.net/gh/preetisinha70-PN/perfect-nations@main/assets/app/';
	const SW      = 'pn-app-1.19';
	const TABLE   = 'pn_app_push';
	const DB_VER  = '1';
	const SUBJECT = 'mailto:contact@perfectnations.com';
	const DAILY_AT = '07:30';   // New York time, after the newsletter of 7:11 am
	const HOSTS   = array( 'fcm.googleapis.com', 'updates.push.services.mozilla.com', 'push.services.mozilla.com', 'web.push.apple.com', 'notify.windows.com', 'push.apple.com' );

	private static $instance = null;
	private $queue = array();

	public static function instance() {
		if ( null === self::$instance ) {
			self::$instance = new self();
		}
		return self::$instance;
	}

	private function __construct() {
		add_action( 'init', array( $this, 'serve' ), 0 );
		add_action( 'wp_head', array( $this, 'head' ), 2 );
		add_action( 'wp_footer', array( $this, 'footer' ), 40 );
		add_action( 'template_redirect', array( $this, 'my_nations_page' ), 2 );  // v1.19
		add_action( 'rest_api_init', array( $this, 'routes' ) );                  // v1.19
		add_action( 'bp_notification_after_save', array( $this, 'on_notification' ) );
		add_action( 'better_messages_message_sent', array( $this, 'on_message' ) );
		add_action( 'shutdown', array( $this, 'flush' ), 99 );
	}

	private function path() {
		$uri = isset( $_SERVER['REQUEST_URI'] ) ? (string) wp_unslash( $_SERVER['REQUEST_URI'] ) : ''; // phpcs:ignore
		return '/' . ltrim( (string) wp_parse_url( $uri, PHP_URL_PATH ), '/' );
	}

	/** The manifest and the service worker, answered first thing, before WordPress chooses a page. */
	public function serve() {
		$path = $this->path();
		// The manifest also answers at /?rest_route=/pn-app/v1/manifest, an address the coming-soon rule lets through,
		// so that Google's server, which builds the Android app without the visitor's cookies, can read it (15 Dec 2026).
		$rr = isset( $_GET['rest_route'] ) ? (string) wp_unslash( $_GET['rest_route'] ) : ''; // phpcs:ignore WordPress.Security.NonceVerification
		if ( '/pn-app.webmanifest' === $path || ( '/' === $path && '/pn-app/v1/manifest' === $rr ) ) {
			$this->send( 'application/manifest+json', wp_json_encode( $this->manifest(), JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT ) );
		}
		if ( '/pn-sw.js' === $path ) {
			$this->send( 'application/javascript', $this->worker() );
		}
	}

	private function send( $type, $body ) {
		status_header( 200 );
		header( 'Content-Type: ' . $type . '; charset=utf-8' );
		header( 'Cache-Control: no-cache, max-age=0' );
		header( 'X-LiteSpeed-Cache-Control: no-cache' );
		header( 'X-Content-Type-Options: nosniff' );
		echo $body; // phpcs:ignore WordPress.Security.EscapeOutput
		exit;
	}

	public function manifest() {
		$i  = self::CDN;
		$ic = array( array( 'src' => $i . 'icon-192.png', 'sizes' => '192x192' ) );
		return array(
			'id'               => '/?app=perfect-nations',
			'name'             => 'Perfect Nations',
			'short_name'       => 'Perfect Nations',
			'description'      => 'Designing the prosperity of nations: a blueprint for every nation, the Solutions that finance basic standards of living for all, and the Design Studio of Co-Designers.',
			'lang'             => 'en',
			'dir'              => 'ltr',
			'start_url'        => '/my-nations/?source=app',
			'scope'            => '/',
			'display'          => 'standalone',
			'background_color' => self::THEME,
			'theme_color'      => self::THEME,
			'categories'       => array( 'news', 'finance', 'social' ),
			'icons'            => array(
				array( 'src' => $i . 'icon-192.png', 'sizes' => '192x192', 'type' => 'image/png', 'purpose' => 'any' ),
				array( 'src' => $i . 'icon-512.png', 'sizes' => '512x512', 'type' => 'image/png', 'purpose' => 'any' ),
				array( 'src' => $i . 'maskable-192.png', 'sizes' => '192x192', 'type' => 'image/png', 'purpose' => 'maskable' ),
				array( 'src' => $i . 'maskable-512.png', 'sizes' => '512x512', 'type' => 'image/png', 'purpose' => 'maskable' ),
			),
			'shortcuts'        => array(
				array( 'name' => 'My nations', 'short_name' => 'My nations', 'url' => '/my-nations/?source=app', 'icons' => $ic ),
				array( 'name' => 'Blueprints', 'short_name' => 'Blueprints', 'url' => '/blueprints/?source=app', 'icons' => $ic ),
				array( 'name' => 'State of Nations, the Perfect Nations Wire', 'short_name' => 'Wire', 'url' => '/state-of-nations/?source=app', 'icons' => $ic ),
				array( 'name' => 'The Design Studio', 'short_name' => 'Studio', 'url' => '/studio/?source=app', 'icons' => $ic ),
			),
		);
	}

	/**
	 * The service worker. Pages come from the network; with no connection, a blueprint saved for offline reading opens
	 * from the phone, and any other page shows the offline page. Only blueprints the reader saves are kept (never a
	 * Studio page). It shows the notifications the site sends, and opens their page when tapped.
	 */
	public function worker() {
		$off = '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Perfect Nations</title>'
			. '<style>html,body{margin:0;height:100%;background:#0B3D45;color:#F4ECD8;font-family:Arial,sans-serif}main{min-height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:32px;box-sizing:border-box;text-align:center}'
			. 'img{width:112px;height:112px;border-radius:24px}h1{margin:0;font-size:1.6rem;font-weight:600}p{margin:0;max-width:32ch;line-height:1.45;color:rgba(244,236,216,.82)}a{color:#E3C258}'
			. 'button{min-height:44px;padding:0 22px;border-radius:999px;border:1px solid #7E5A0C;background:#E3C258;color:#14110C;font-weight:700;letter-spacing:.12em;text-transform:uppercase}</style></head>'
			. '<body><main><img src="' . self::CDN . 'icon-192.png" alt="The Perfect Nations logo"><h1>You are offline</h1><p>Perfect Nations opens again as soon as your phone is back online. Blueprints you saved for offline reading open now from <a href="/my-nations/">My nations</a>.</p><button onclick="location.reload()">Try again</button></main></body></html>';
		$js = <<<'JS'
const SAVED = 'pn-saved', OFF = '/pn-offline/';
self.addEventListener('install', function (e) { e.waitUntil(caches.open(V).then(function (c) { return c.put(OFF, new Response(PAGE, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== V && k.indexOf('pn-app') === 0; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET' || (r.cache === 'only-if-cached' && r.mode !== 'same-origin')) { return; }
  var u = new URL(r.url);
  if (u.origin === self.location.origin && /^\/(wp-admin|wp-login|wp-json)/.test(u.pathname)) { return; }
  if (r.mode === 'navigate') {
    if (u.origin !== self.location.origin) { return; }
    e.respondWith(fetch(r).catch(function () { return caches.open(SAVED).then(function (c) { return c.match(u.origin + u.pathname, { ignoreSearch: true }); }).then(function (x) { return x || caches.match(OFF); }); }));
    return;
  }
  e.respondWith(fetch(r).catch(function () { return caches.open(SAVED).then(function (c) { return c.match(r, { ignoreVary: true }); }).then(function (x) { return x || Response.error(); }); }));
});
function keep(c, url) {
  var same = url.indexOf(self.location.origin) === 0;
  return fetch(url, same ? { credentials: 'same-origin' } : { mode: 'cors', credentials: 'omit' })
    .catch(function () { return same ? null : fetch(url, { mode: 'no-cors' }); })
    .then(function (res) { if (res && (res.ok || res.type === 'opaque')) { return c.put(url, res); } })
    .catch(function () {});
}
self.addEventListener('message', function (e) {
  var d = e.data || {};
  if (d.type === 'save' && /^\/blueprints\/[a-z0-9-]+\/$/.test(new URL(d.url, self.location.origin).pathname)) {
    var page = new URL(d.url, self.location.origin); page = page.origin + page.pathname;
    e.waitUntil(caches.open(SAVED).then(function (c) {
      var list = [page].concat((d.assets || []).slice(0, 150));
      return Promise.all(list.map(function (x) { return keep(c, x); }));
    }).then(function () { if (e.source) { e.source.postMessage({ type: 'saved', url: page }); } }));
  }
  if (d.type === 'unsave') {
    var p = new URL(d.url, self.location.origin); p = p.origin + p.pathname;
    e.waitUntil(caches.open(SAVED).then(function (c) { return c.delete(p); }));
  }
});
self.addEventListener('push', function (e) {
  var m = {}; try { m = e.data ? e.data.json() : {}; } catch (x) { m = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(m.title || 'Perfect Nations', { body: m.body || '', icon: ICON, badge: ICON, tag: m.tag || 'pn', renotify: !!m.tag, data: { url: m.url || '/my-nations/' } }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var url = new URL((e.notification.data && e.notification.data.url) || '/my-nations/', self.location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (cs) {
    for (var i = 0; i < cs.length; i++) { if (cs[i].url.indexOf(self.location.origin) === 0 && 'navigate' in cs[i]) { return cs[i].navigate(url).then(function (c) { return c && c.focus(); }); } }
    return self.clients.openWindow(url);
  }));
});
JS;
		return "/* Perfect Nations app - service worker - Live Pages " . PN_Live_Pages::VERSION . " */\n"
			. "const V = '" . self::SW . "';\n"
			. 'const PAGE = ' . wp_json_encode( $off, JSON_UNESCAPED_SLASHES ) . ";\n"
			. "const ICON = '" . self::CDN . "icon-192.png';\n"
			. $js;
	}

	public function head() {
		$i = self::CDN;
		echo "\n<!-- Perfect Nations app (Live Pages " . esc_html( PN_Live_Pages::VERSION ) . ") -->\n"
			. '<link rel="manifest" href="' . esc_url( home_url( '/?rest_route=/pn-app/v1/manifest' ) ) . '" crossorigin="use-credentials">' . "\n"
			. '<meta name="theme-color" content="' . esc_attr( self::THEME ) . '">' . "\n"
			. '<meta name="mobile-web-app-capable" content="yes">' . "\n"
			. '<meta name="apple-mobile-web-app-capable" content="yes">' . "\n"
			. '<meta name="apple-mobile-web-app-title" content="Perfect Nations">' . "\n"
			. '<meta name="apple-mobile-web-app-status-bar-style" content="black">' . "\n"
			. '<link rel="apple-touch-icon" href="' . esc_url( $i . 'apple-touch-icon.png' ) . '">' . "\n";
	}

	private function co_designer() {
		return is_user_logged_in() && class_exists( 'PN_Design_Studio' ) && PN_Design_Studio::instance()->is_co_designer();
	}

	/** The pages of the app's tabs and of More. */
	private function tabs() {
		$studio = $this->co_designer() && function_exists( 'bp_get_activity_directory_permalink' ) ? bp_get_activity_directory_permalink() : home_url( '/design-studio/' );
		return array(
			array( 'My nations', home_url( '/my-nations/' ), '<path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/>' ),
			array( 'Blueprints', home_url( '/blueprints/' ), '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 2.4 3.9 5.2 3.9 8.5s-1.3 6.1-3.9 8.5c-2.6-2.4-3.9-5.2-3.9-8.5s1.3-6.1 3.9-8.5z"/>' ),
			array( 'Wire', home_url( '/state-of-nations/' ), '<path d="M4 19V9M10 19V5M16 19v-7M21 19H3"/>' ),
			array( 'Studio', $studio, '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17.5" cy="9" r="2.5"/><path d="M16 14.2c2.9.3 5 2.7 5 5.8"/>' ),
		);
	}

	/**
	 * More, in groups (v1.20): You, The platform, then one row of small links.
	 *
	 * @return array<int,array{h:string,small:bool,l:array}>
	 */
	private function more() {
		$you = array();
		$uid = get_current_user_id();
		if ( $uid && function_exists( 'bp_members_get_user_url' ) && $this->co_designer() ) {
			if ( function_exists( 'bp_is_active' ) && bp_is_active( 'messages' ) && function_exists( 'bp_members_get_path_chunks' ) ) {
				$you[] = array( 'Messages', bp_members_get_user_url( $uid, bp_members_get_path_chunks( array( bp_get_messages_slug() ) ) ) );
			}
			$ev = defined( 'EM_POST_TYPE_EVENT' ) ? (int) get_option( 'dbem_events_page' ) : 0;
			if ( $ev > 0 ) {
				$you[] = array( 'Events', (string) get_permalink( $ev ) );
			}
			$you[] = array( 'Your profile', bp_members_get_user_url( $uid ) );
		} elseif ( ! $uid ) {
			$you[] = array( 'Sign in', home_url( '/login/' ) );
		}
		$out = array();
		if ( $you ) {
			$out[] = array( 'h' => 'You', 'small' => false, 'l' => $you );
		}
		$out[] = array( 'h' => 'The platform', 'small' => false, 'l' => array(
			array( 'League Tables', home_url( '/league-tables/' ) ),
			array( 'Funder Profiles', home_url( '/funders/' ) ),
			array( 'Innovator Profiles', home_url( '/innovators/' ) ),
			array( 'Op-Eds', home_url( '/op-eds/' ) ),
			array( 'Capital Architecture', home_url( '/capital-architecture/' ) ),
			array( 'Sovereign Assets', home_url( '/sovereign-assets/' ) ),
			array( 'Perfect Capita', home_url( '/perfect-capita/' ) ),
			array( 'Art of Nations', home_url( '/art-of-nations/' ) ),
		) );
		$out[] = array( 'h' => '', 'small' => true, 'l' => array(
			array( 'Home', home_url( '/' ) ),
			array( 'Search', home_url( '/search/' ) ),
			array( 'About', home_url( '/about/' ) ),
			array( 'Contact', home_url( '/contact/' ) ),
		) );
		return $out;
	}

	/** Every nation with a blueprint: slug => name. */
	private function nations() {
		$n = PN_Live_Pages::instance()->blueprint_nations();
		asort( $n );
		return $n;
	}

	/** The nations a signed-in reader follows. */
	private function follows( $uid = 0 ) {
		$uid = $uid ? $uid : get_current_user_id();
		$f   = $uid ? get_user_meta( $uid, 'pn_follow', true ) : array();
		return is_array( $f ) ? array_values( array_filter( array_map( 'strval', $f ) ) ) : array();
	}

	private function clean_nations( $list ) {
		$all = $this->nations();
		$out = array();
		foreach ( (array) $list as $s ) {
			$s = sanitize_key( (string) $s );
			if ( isset( $all[ $s ] ) && ! in_array( $s, $out, true ) ) {
				$out[] = $s;
			}
		}
		return array_slice( $out, 0, 40 );
	}

	/** The blueprint shown on this address, or ''. */
	private function blueprint_slug() {
		return preg_match( '#^/blueprints/([a-z0-9-]+)/?$#', strtolower( $this->path() ), $m ) && isset( $this->nations()[ $m[1] ] ) ? $m[1] : '';
	}

	/* ---- My nations: the page the app opens on ---- */

	public function my_nations_page() {
		if ( '/my-nations/' !== trailingslashit( strtolower( $this->path() ) ) || ! function_exists( 'is_404' ) || ! is_404() ) {
			return;
		}
		global $wp_query;
		if ( $wp_query instanceof WP_Query ) {
			$wp_query->is_404 = false;
		}
		status_header( 200 );
		nocache_headers();
		add_filter( 'pre_get_document_title', function () {
			return 'My nations &#8211; ' . esc_html( get_bloginfo( 'name' ) );
		}, 99 );
		add_filter( 'body_class', function ( $c ) {
			$c   = array_values( array_diff( (array) $c, array( 'error404' ) ) );
			$c[] = 'pn-my-nations';
			return $c;
		} );
		get_header();
		echo '<main id="pn-my" class="pn-my"><header class="pn-my-head"><p class="pn-my-eb">Perfect Nations</p><h1>My nations</h1>'
			. '<p class="pn-my-line">The nations you follow: their Solution, their latest deals and their blueprint, in one place.</p></header>'
			. '<div class="pn-my-body" aria-live="polite"><p class="pn-my-wait">Opening your nations&hellip;</p></div></main>';
		get_footer();
		exit;
	}

	/* ---- The site's own endpoints for the app (?rest_route=/pn-app/v1/...) ---- */

	public function routes() {
		register_rest_route( 'pn-app/v1', '/follow', array(
			'methods'             => 'POST',
			'permission_callback' => function () { return is_user_logged_in(); },
			'callback'            => array( $this, 'rest_follow' ),
		) );
		register_rest_route( 'pn-app/v1', '/subscribe', array(
			'methods'             => 'POST',
			'permission_callback' => '__return_true',
			'callback'            => array( $this, 'rest_subscribe' ),
		) );
		register_rest_route( 'pn-app/v1', '/unsubscribe', array(
			'methods'             => 'POST',
			'permission_callback' => '__return_true',
			'callback'            => array( $this, 'rest_unsubscribe' ),
		) );
		register_rest_route( 'pn-app/v1', '/tick', array(
			'methods'             => array( 'GET', 'POST' ),
			'permission_callback' => '__return_true',
			'callback'            => array( $this, 'rest_tick' ),
		) );
	}

	public function rest_follow( $req ) {
		$p    = (array) $req->get_json_params();
		$list = $this->clean_nations( isset( $p['nations'] ) ? $p['nations'] : array() );
		$uid  = get_current_user_id();
		update_user_meta( $uid, 'pn_follow', $list );
		global $wpdb;
		$t = $this->table();
		if ( $t ) {
			$wpdb->update( $t, array( 'nations' => implode( ',', $list ) ), array( 'user_id' => $uid ) ); // phpcs:ignore WordPress.DB
		}
		return new WP_REST_Response( array( 'nations' => $list ), 200 );
	}

	/** A push subscription from this browser: only the known push services, keys of the right length. */
	public function rest_subscribe( $req ) {
		$p    = (array) $req->get_json_params();
		$end  = isset( $p['endpoint'] ) ? esc_url_raw( (string) $p['endpoint'] ) : '';
		$host = strtolower( (string) wp_parse_url( $end, PHP_URL_HOST ) );
		$ok   = 0 === strpos( $end, 'https://' ) && strlen( $end ) < 1000;
		$known = false;
		foreach ( self::HOSTS as $h ) {
			$known = $known || $host === $h || substr( $host, - strlen( '.' . $h ) ) === '.' . $h;
		}
		$key  = isset( $p['keys']['p256dh'] ) ? (string) $p['keys']['p256dh'] : '';
		$auth = isset( $p['keys']['auth'] ) ? (string) $p['keys']['auth'] : '';
		if ( ! $ok || ! $known || 65 !== strlen( PN_Push::unb64u( $key ) ) || 16 !== strlen( PN_Push::unb64u( $auth ) ) ) {
			return new WP_REST_Response( array( 'ok' => false, 'why' => 'This browser cannot receive notifications from Perfect Nations.' ), 400 );
		}
		$t = $this->table();
		if ( ! $t || ! $this->vapid() ) {
			return new WP_REST_Response( array( 'ok' => false, 'why' => 'Notifications are not ready on the site yet.' ), 503 );
		}
		global $wpdb;
		$uid  = get_current_user_id();
		$nat  = $uid ? $this->follows( $uid ) : $this->clean_nations( isset( $p['nations'] ) ? $p['nations'] : array() );
		$row  = array(
			'hash'      => hash( 'sha256', $end ),
			'endpoint'  => $end,
			'p256dh'    => $key,
			'auth'      => $auth,
			'user_id'   => $uid,
			'daily'     => empty( $p['daily'] ) ? 0 : 1,
			'solutions' => empty( $p['solutions'] ) ? 0 : 1,
			'studio'    => ( ! empty( $p['studio'] ) && $this->co_designer() ) ? 1 : 0,
			'nations'   => implode( ',', $nat ),
			'created'   => current_time( 'mysql', true ),
			'fails'     => 0,
		);
		if ( (int) $wpdb->get_var( "SELECT COUNT(*) FROM {$t}" ) > 20000 ) { // phpcs:ignore WordPress.DB
			return new WP_REST_Response( array( 'ok' => false, 'why' => 'Notifications are full for now.' ), 503 );
		}
		$wpdb->replace( $t, $row ); // phpcs:ignore WordPress.DB
		return new WP_REST_Response( array( 'ok' => true, 'daily' => $row['daily'], 'solutions' => $row['solutions'], 'studio' => $row['studio'] ), 200 );
	}

	public function rest_unsubscribe( $req ) {
		$p   = (array) $req->get_json_params();
		$end = isset( $p['endpoint'] ) ? (string) $p['endpoint'] : '';
		$t   = $this->table();
		if ( $t && '' !== $end ) {
			global $wpdb;
			$wpdb->delete( $t, array( 'hash' => hash( 'sha256', $end ) ) ); // phpcs:ignore WordPress.DB
		}
		return new WP_REST_Response( array( 'ok' => true ), 200 );
	}

	/** The app's clock: the morning issue and new Solutions. Called by the pages, and safe to call by anyone. */
	public function rest_tick() {
		return new WP_REST_Response( $this->tick(), 200 );
	}

	/* ---- Storage: the push table and the site's own VAPID key ---- */

	private function table() {
		global $wpdb;
		$t = $wpdb->prefix . self::TABLE;
		if ( get_option( 'pn_app_db' ) === self::DB_VER ) {
			return $t;
		}
		require_once ABSPATH . 'wp-admin/includes/upgrade.php';
		$c = $wpdb->get_charset_collate();
		dbDelta( "CREATE TABLE {$t} (
			id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
			hash char(64) NOT NULL,
			endpoint text NOT NULL,
			p256dh varchar(255) NOT NULL,
			auth varchar(64) NOT NULL,
			user_id bigint(20) unsigned NOT NULL DEFAULT 0,
			daily tinyint(1) NOT NULL DEFAULT 0,
			solutions tinyint(1) NOT NULL DEFAULT 0,
			studio tinyint(1) NOT NULL DEFAULT 0,
			nations text NULL,
			created datetime NOT NULL,
			fails int(11) NOT NULL DEFAULT 0,
			PRIMARY KEY  (id),
			UNIQUE KEY hash (hash),
			KEY user_id (user_id)
		) {$c};" );
		if ( $wpdb->get_var( $wpdb->prepare( 'SHOW TABLES LIKE %s', $t ) ) !== $t ) { // phpcs:ignore WordPress.DB
			return '';
		}
		update_option( 'pn_app_db', self::DB_VER, false );
		return $t;
	}

	/** The site's VAPID key, made once on the server; the private half never leaves it. array( pem, public b64url ) or null. */
	private function vapid() {
		$v = get_option( 'pn_app_vapid' );
		if ( is_array( $v ) && ! empty( $v['pem'] ) && ! empty( $v['pub'] ) ) {
			return $v;
		}
		$k = PN_Push::new_key();
		if ( ! $k ) {
			return null;
		}
		$v = array( 'pem' => $k[0], 'pub' => PN_Push::b64u( $k[1] ) );
		add_option( 'pn_app_vapid', $v, '', 'no' );
		$v = get_option( 'pn_app_vapid' );   // if two requests raced, both use the one stored first
		return is_array( $v ) ? $v : null;
	}

	/* ---- What sends a notification ---- */

	/** The Studio's own notifications (replies, mentions, friends, Nation Studios, forum replies), in a few plain words. */
	public function on_notification( $n ) {
		if ( ! is_object( $n ) || empty( $n->user_id ) || empty( $n->is_new ) ) {
			return;
		}
		$c = (string) $n->component_name;
		$a = (string) $n->component_action;
		if ( 'messages' === $c ) {
			return;   // a message is sent by on_message, at once
		}
		if ( false !== strpos( $a, 'mention' ) ) {
			$body = 'Someone mentioned you in the Design Studio.';
		} elseif ( 'friends' === $c ) {
			$body = false !== strpos( $a, 'accepted' ) ? 'Your friend request was accepted.' : 'You have a new friend request in the Design Studio.';
		} elseif ( 'forums' === $c || false !== strpos( $a, 'bbp' ) ) {
			$body = 'A new reply in a Nation Studio forum.';
		} elseif ( 'activity' === $c ) {
			$body = 'Someone replied to you in the Design Studio.';
		} elseif ( 'groups' === $c ) {
			$body = 'News from your Nation Studios.';
		} else {
			$body = 'Something new for you in the Design Studio.';
		}
		$url = function_exists( 'bp_members_get_user_url' ) && function_exists( 'bp_get_notifications_slug' ) ? bp_members_get_user_url( (int) $n->user_id, bp_members_get_path_chunks( array( bp_get_notifications_slug() ) ) ) : home_url( '/studio/' );
		$this->to_user( (int) $n->user_id, array( 'title' => 'Perfect Nations', 'body' => $body, 'url' => $url, 'tag' => 'pn-studio' ) );
	}

	/** A new message in the live chat: each other member of the conversation, at most once in two minutes. */
	public function on_message( $m ) {
		if ( ! is_object( $m ) || empty( $m->thread_id ) || ( isset( $m->send_push ) && ! $m->send_push ) || ! function_exists( 'Better_Messages' ) ) {
			return;
		}
		$ids = method_exists( Better_Messages()->functions, 'get_recipients_ids' ) ? (array) Better_Messages()->functions->get_recipients_ids( (int) $m->thread_id ) : array();
		foreach ( $ids as $uid ) {
			$uid = (int) $uid;
			if ( $uid <= 0 || $uid === (int) $m->sender_id || get_transient( 'pn_app_msg_' . $uid ) ) {
				continue;
			}
			set_transient( 'pn_app_msg_' . $uid, 1, 120 );
			$url = function_exists( 'bp_members_get_user_url' ) && function_exists( 'bp_get_messages_slug' ) ? bp_members_get_user_url( $uid, bp_members_get_path_chunks( array( bp_get_messages_slug() ) ) ) : home_url( '/studio/' );
			$this->to_user( $uid, array( 'title' => 'Perfect Nations', 'body' => 'You have a new message in the Design Studio.', 'url' => $url, 'tag' => 'pn-message' ) );
		}
	}

	private function to_user( $uid, $msg ) {
		$t = $this->table();
		if ( ! $t ) {
			return;
		}
		global $wpdb;
		$rows = $wpdb->get_results( $wpdb->prepare( "SELECT * FROM {$t} WHERE user_id = %d AND studio = 1", $uid ) ); // phpcs:ignore WordPress.DB
		foreach ( (array) $rows as $r ) {
			$this->queue[] = array( $r, $msg );
		}
	}

	/** Once a day after 7:30 am New York: the morning issue. At most hourly: a new Solution for each nation, to its followers. */
	public function tick() {
		$out = array( 'daily' => 'not due', 'solutions' => 'not due' );
		$t   = $this->table();
		if ( ! $t || ! $this->vapid() ) {
			return array( 'ready' => false );
		}
		global $wpdb;
		$now   = new DateTime( 'now', new DateTimeZone( 'America/New_York' ) );
		$today = $now->format( 'Y-m-d' );
		if ( $now->format( 'H:i' ) >= self::DAILY_AT && get_option( 'pn_app_daily' ) !== $today && add_option( 'pn_app_daily_lock_' . $today, 1, '', 'no' ) ) {
			update_option( 'pn_app_daily', $today, false );
			delete_option( 'pn_app_daily_lock_' . $now->modify( '-2 days' )->format( 'Y-m-d' ) );
			$msg = array( 'title' => 'State of Nations', 'body' => 'Today&rsquo;s issue is out: the newest deals and Solutions for every nation.', 'url' => home_url( '/state-of-nations/?source=push' ), 'tag' => 'pn-daily' );
			$msg['body'] = html_entity_decode( $msg['body'], ENT_QUOTES, 'UTF-8' );
			foreach ( (array) $wpdb->get_results( "SELECT * FROM {$t} WHERE daily = 1" ) as $r ) { // phpcs:ignore WordPress.DB
				$this->queue[] = array( $r, $msg );
			}
			$out['daily'] = 'sent to ' . count( $this->queue );
		}
		$last = (int) get_option( 'pn_app_sol_at', 0 );
		if ( time() - $last > HOUR_IN_SECONDS ) {
			update_option( 'pn_app_sol_at', time(), false );
			$out['solutions'] = $this->new_solutions( $t );
		}
		return $out;
	}

	/** Reads the Solutions of every nation from the repository; a nation whose Solution number changed tells its followers. */
	private function new_solutions( $t ) {
		$body = '';
		foreach ( array( 'https://raw.githubusercontent.com/' . PN_Live_Pages::REPO . '/' . PN_Live_Pages::BRANCH . '/data/solutions-by-nation.json', 'https://cdn.jsdelivr.net/gh/' . PN_Live_Pages::REPO . '@' . PN_Live_Pages::BRANCH . '/data/solutions-by-nation.json' ) as $u ) {
			$r = wp_remote_get( $u, array( 'timeout' => 15 ) );
			if ( ! is_wp_error( $r ) && 200 === (int) wp_remote_retrieve_response_code( $r ) ) {
				$body = (string) wp_remote_retrieve_body( $r );
				break;
			}
		}
		$d = json_decode( $body, true );
		if ( empty( $d['nations'] ) || ! is_array( $d['nations'] ) ) {
			return 'could not read';
		}
		$seen  = get_option( 'pn_app_sol_seen', null );
		$first = ! is_array( $seen );
		$seen  = $first ? array() : $seen;
		$news  = 0;
		global $wpdb;
		foreach ( $d['nations'] as $n ) {
			if ( empty( $n['slug'] ) || empty( $n['design']['no'] ) ) {
				continue;
			}
			$slug = sanitize_key( $n['slug'] );
			$no   = (string) $n['design']['no'];
			if ( ! $first && ( ! isset( $seen[ $slug ] ) || $seen[ $slug ] !== $no ) ) {
				$msg = array(
					'title' => 'A new Solution for ' . $n['name'],
					'body'  => isset( $n['design']['title'] ) ? wp_strip_all_tags( (string) $n['design']['title'] ) : 'Perfect Nations has designed a new Solution.',
					'url'   => home_url( '/state-of-nations/?source=push#solution-' . $no ),
					'tag'   => 'pn-sol-' . $slug,
				);
				foreach ( (array) $wpdb->get_results( $wpdb->prepare( "SELECT * FROM {$t} WHERE solutions = 1 AND FIND_IN_SET(%s, nations)", $slug ) ) as $r ) { // phpcs:ignore WordPress.DB
					$this->queue[] = array( $r, $msg );
				}
				++$news;
			}
			$seen[ $slug ] = $no;
		}
		update_option( 'pn_app_sol_seen', $seen, false );
		return $first ? 'first reading kept' : $news . ' new';
	}

	/** Sends what this request queued, after the page has gone to the reader. */
	public function flush() {
		if ( ! $this->queue ) {
			return;
		}
		if ( function_exists( 'fastcgi_finish_request' ) ) {
			fastcgi_finish_request();
		} elseif ( function_exists( 'litespeed_finish_request' ) ) {
			litespeed_finish_request();
		}
		$v = $this->vapid();
		$t = $this->table();
		if ( ! $v || ! $t ) {
			return;
		}
		global $wpdb;
		$jwts = array();
		$done = array();
		foreach ( array_slice( $this->queue, 0, 2000 ) as $q ) {
			list( $r, $msg ) = $q;
			if ( isset( $done[ $r->id . '|' . $msg['tag'] ] ) ) {
				continue;
			}
			$done[ $r->id . '|' . $msg['tag'] ] = 1;
			$parts = wp_parse_url( $r->endpoint );
			$aud   = $parts['scheme'] . '://' . $parts['host'];
			if ( ! isset( $jwts[ $aud ] ) ) {
				$jwts[ $aud ] = PN_Push::vapid_jwt( $aud, self::SUBJECT, $v['pem'] );
			}
			$body = PN_Push::encrypt( wp_json_encode( $msg, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE ), $r->p256dh, $r->auth );
			if ( null === $body || ! $jwts[ $aud ] ) {
				continue;
			}
			$res  = wp_remote_post( $r->endpoint, array(
				'timeout' => 8,
				'headers' => array(
					'Content-Type'     => 'application/octet-stream',
					'Content-Encoding' => 'aes128gcm',
					'TTL'              => '86400',
					'Urgency'          => 'normal',
					'Authorization'    => 'vapid t=' . $jwts[ $aud ] . ', k=' . $v['pub'],
				),
				'body'    => $body,
			) );
			$code = is_wp_error( $res ) ? 0 : (int) wp_remote_retrieve_response_code( $res );
			if ( 404 === $code || 410 === $code ) {
				$wpdb->delete( $t, array( 'id' => (int) $r->id ) ); // phpcs:ignore WordPress.DB
			} elseif ( $code < 200 || $code >= 300 ) {
				$wpdb->query( $wpdb->prepare( "UPDATE {$t} SET fails = fails + 1 WHERE id = %d", (int) $r->id ) ); // phpcs:ignore WordPress.DB
				$wpdb->query( "DELETE FROM {$t} WHERE fails > 20" ); // phpcs:ignore WordPress.DB
			} elseif ( (int) $r->fails > 0 ) {
				$wpdb->update( $t, array( 'fails' => 0 ), array( 'id' => (int) $r->id ) ); // phpcs:ignore WordPress.DB
			}
		}
		$this->queue = array();
	}

	/** For the settings page: how many browsers receive notifications. */
	public function status() {
		$t = $this->table();
		if ( ! $t ) {
			return 'the notifications table could not be made';
		}
		if ( ! $this->vapid() ) {
			return 'this server cannot make the key notifications need (OpenSSL with P-256)';
		}
		global $wpdb;
		$n = (int) $wpdb->get_var( "SELECT COUNT(*) FROM {$t}" ); // phpcs:ignore WordPress.DB
		return 'on: ' . $n . ' phone' . ( 1 === $n ? '' : 's' ) . ' or browser' . ( 1 === $n ? '' : 's' ) . ' receive them; the morning issue goes out from ' . self::DAILY_AT . ' New York time (last: ' . esc_html( (string) get_option( 'pn_app_daily', 'not yet' ) ) . ')';
	}

	/* ---- The footer: the tab bar, More, the offer card, Follow and Save on a blueprint, and the app's script ---- */

	public function footer() {
		if ( is_admin() ) {
			return;
		}
		$here = trailingslashit( strtok( home_url( $this->path() ), '?' ) );
		$tabs = $this->tabs();
		$best = '';
		foreach ( $tabs as $t ) {
			$u = trailingslashit( strtok( $t[1], '?' ) );
			if ( 0 === strpos( $here, $u ) && strlen( $u ) > strlen( $best ) ) {
				$best = $u;
			}
		}
		$o = '<nav class="pn-app-bar" aria-label="Perfect Nations">';
		foreach ( $tabs as $t ) {
			$on = trailingslashit( strtok( $t[1], '?' ) ) === $best;
			$o .= '<a href="' . esc_url( $t[1] ) . '"' . ( $on ? ' class="is-on" aria-current="page"' : '' ) . '><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' . $t[2] . '</svg><span>' . esc_html( $t[0] ) . '</span></a>';
		}
		$o .= '<button type="button" class="pn-app-more" aria-expanded="false" aria-controls="pn-app-sheet"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M4 7h16M4 12h16M4 17h16"/></svg><span>More</span></button></nav>';
		$o .= '<div class="pn-app-sheet" id="pn-app-sheet" hidden><div class="pn-app-sheet__in" role="dialog" aria-label="More of Perfect Nations">';
		foreach ( $this->more() as $g ) {
			$o .= ( '' !== $g['h'] ? '<p class="pn-app-sheet__h">' . esc_html( $g['h'] ) . '</p>' : '' ) . '<ul' . ( $g['small'] ? ' class="is-small"' : ( 3 === count( $g['l'] ) ? ' class="is-three"' : '' ) ) . '>';
			foreach ( $g['l'] as $m ) {
				$o .= '<li><a href="' . esc_url( $m[1] ) . '">' . esc_html( $m[0] ) . '</a></li>';
			}
			$o .= '</ul>';
		}
		$o .= '<button type="button" class="pn-app-sheet__close">Close</button></div></div>';
		$o .= '<aside class="pn-app-get" hidden aria-label="The Perfect Nations app"><img src="' . esc_url( self::CDN . 'icon-192.png' ) . '" alt="" width="48" height="48"><div><b>The Perfect Nations app</b>'
			. '<span class="pn-app-get__ios">Tap <b>Share</b>, then <b>Add to Home Screen</b>.</span><span class="pn-app-get__and">Every nation, every Solution and the Design Studio, one tap away.</span></div>'
			. '<button type="button" class="pn-app-get__go">Install</button><button type="button" class="pn-app-get__x" aria-label="Not now">&times;</button></aside>';
		$slug = $this->blueprint_slug();
		$my   = '/my-nations/' === trailingslashit( strtolower( $this->path() ) );
		if ( '' !== $slug ) {
			$name = $this->nations()[ $slug ];
			$o   .= '<div class="pn-bp-actions" data-slug="' . esc_attr( $slug ) . '" data-name="' . esc_attr( $name ) . '"><button type="button" class="pn-bp-follow" aria-pressed="false"><span class="pn-bp-star" aria-hidden="true">&#9734;</span><span class="pn-bp-label">Follow ' . esc_html( $name ) . '</span></button>'
				. '<button type="button" class="pn-bp-save"><span aria-hidden="true">&#8595;</span><span class="pn-bp-label">Save as PDF</span></button></div>';
		}
		$v   = ( $my || '' !== $slug ) ? $this->vapid() : null;
		$cfg = array(
			'rest'      => home_url( '/?rest_route=/pn-app/v1/' ),
			'nonce'     => is_user_logged_in() ? wp_create_nonce( 'wp_rest' ) : '',
			'signedIn'  => is_user_logged_in(),
			'studio'    => $this->co_designer(),
			'follows'   => is_user_logged_in() ? $this->follows() : null,
			'vapid'     => $v ? $v['pub'] : '',
			'data'      => array( 'https://raw.githubusercontent.com/' . PN_Live_Pages::REPO . '/' . PN_Live_Pages::BRANCH . '/data/', 'https://cdn.jsdelivr.net/gh/' . PN_Live_Pages::REPO . '@' . PN_Live_Pages::BRANCH . '/data/' ),
			'nations'   => ( $my || '' !== $slug ) ? $this->nations() : null,
			'home'      => home_url( '/' ),
			'pdf'       => self::CDN . 'blueprint-pdf.js',
		);
		$o .= '<script id="pn-app-cfg" type="application/json">' . wp_json_encode( $cfg, JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP ) . '</script>';
		$o .= '<script id="pn-app">' . $this->script() . ( $my ? $this->my_script() : '' ) . '</script>';
		echo $o; // phpcs:ignore WordPress.Security.EscapeOutput
	}

	private function script() {
		return <<<'JS'
(function(){var d=document,w=window,ls=null;try{ls=w.localStorage;}catch(e){}
var C={};try{C=JSON.parse(d.getElementById('pn-app-cfg').textContent);}catch(e){}w.PNApp=C;var SF=C.follows;
function get(k,def){try{var v=ls&&ls.getItem(k);return v?JSON.parse(v):def;}catch(e){return def;}}
function put(k,v){try{ls&&ls.setItem(k,JSON.stringify(v));}catch(e){}}
C.get=get;C.put=put;
C.post=function(path,body){return fetch(C.rest+path,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-WP-Nonce':C.nonce||''},body:JSON.stringify(body||{})}).then(function(r){return r.json();});};
/* the nations followed: the site's list when signed in, else this phone's */
C.follows=function(){return Array.isArray(C.follows_)?C.follows_:get('pn-follow',[]);};
(function(){var local=get('pn-follow',[]);if(Array.isArray(SF)){var all=SF.slice();local.forEach(function(s){if(all.indexOf(s)<0)all.push(s);});C.follows_=all;if(all.length!==SF.length){C.post('follow',{nations:all});}put('pn-follow',all);}else{C.follows_=local;}})();
C.setFollows=function(list){C.follows_=list;put('pn-follow',list);if(C.signedIn){C.post('follow',{nations:list});}else if(C.sub){C.subscribe(C.prefs());}};
C.prefs=function(){return get('pn-notify',{daily:true,solutions:true,studio:true});};
C.saved=function(){return get('pn-saved',[]);};
if('serviceWorker' in navigator){w.addEventListener('load',function(){navigator.serviceWorker.register('/pn-sw.js',{scope:'/'}).catch(function(){});});}
/* notifications */
function key(s){s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';var b=atob(s),a=new Uint8Array(b.length);for(var i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a;}
C.canPush=function(){return !!(C.vapid&&'serviceWorker' in navigator&&'PushManager' in w&&'Notification' in w);};
C.subscribe=function(prefs){if(!C.canPush())return Promise.reject(new Error('push'));return Notification.requestPermission().then(function(p){if(p!=='granted')throw new Error('denied');return navigator.serviceWorker.ready;}).then(function(reg){return reg.pushManager.getSubscription().then(function(s){return s||reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key(C.vapid)});});}).then(function(s){var j=s.toJSON();put('pn-notify',prefs);C.sub=true;return C.post('subscribe',{endpoint:j.endpoint,keys:j.keys,daily:prefs.daily,solutions:prefs.solutions,studio:prefs.studio,nations:C.follows()});});};
C.unsubscribe=function(){if(!('serviceWorker' in navigator))return Promise.resolve();return navigator.serviceWorker.ready.then(function(reg){return reg.pushManager.getSubscription();}).then(function(s){if(!s)return;var e=s.endpoint;return s.unsubscribe().then(function(){C.sub=false;return C.post('unsubscribe',{endpoint:e});});});};
/* the app's clock: at most once an hour from this phone */
(function(){var t=get('pn-tick',0);if(Date.now()-t>36e5){put('pn-tick',Date.now());setTimeout(function(){fetch(C.rest+'tick',{credentials:'omit'}).catch(function(){});},4000);}})();
var app=(w.matchMedia&&w.matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true;if(app){d.documentElement.classList.add('pn-in-app');}
/* More */
var mb=d.querySelector('.pn-app-more'),sh=d.getElementById('pn-app-sheet');function tog(o){if(!sh)return;sh.hidden=!o;if(mb)mb.setAttribute('aria-expanded',o?'true':'false');}
if(mb)mb.addEventListener('click',function(){tog(sh.hidden);});if(sh){sh.addEventListener('click',function(e){if(e.target===sh||e.target.classList.contains('pn-app-sheet__close'))tog(false);});}
d.addEventListener('keydown',function(e){if(e.key==='Escape')tog(false);});
/* Follow and Save as PDF on a blueprint */
var ba=d.querySelector('.pn-bp-actions');
if(ba){var slug=ba.getAttribute('data-slug'),name=ba.getAttribute('data-name'),fb=ba.querySelector('.pn-bp-follow'),sb=ba.querySelector('.pn-bp-save');
 function paint(){var on=C.follows().indexOf(slug)>=0;fb.setAttribute('aria-pressed',on?'true':'false');fb.querySelector('.pn-bp-star').innerHTML=on?'&#9733;':'&#9734;';fb.querySelector('.pn-bp-label').textContent=on?'Following '+name:'Follow '+name;}
 fb.addEventListener('click',function(){var l=C.follows().slice(),i=l.indexOf(slug);if(i>=0)l.splice(i,1);else l.push(slug);C.setFollows(l);paint();});
 var sl=sb.querySelector('.pn-bp-label');
 sb.addEventListener('click',function(){if(sb.disabled)return;
  function go(){sb.disabled=false;sl.textContent='Save as PDF';w.PNBlueprintPDF.open({slug:slug,name:name});}
  if(w.PNBlueprintPDF){go();return;}sb.disabled=true;sl.textContent='Opening\u2026';
  var j=d.createElement('script');j.src=C.pdf;j.onload=go;j.onerror=function(){j.remove();sb.disabled=false;sl.textContent='No connection. Try again';};d.head.appendChild(j);});
 paint();}
/* the offer of the app, on a phone browser, from the second page of a visit */
if(app)return;var g=d.querySelector('.pn-app-get');if(!g||!w.matchMedia||!w.matchMedia('(max-width: 820px)').matches)return;
var now=Date.now(),off=get('pn-app-off',0);if(now-off<2592e6)return;
var n=0;try{n=(parseInt(sessionStorage.getItem('pn-app-n')||'0',10)||0)+1;sessionStorage.setItem('pn-app-n',String(n));}catch(e){n=2;}if(n<2)return;
var ios=/iphone|ipad|ipod/i.test(navigator.userAgent),ev=null;function show(){g.hidden=false;g.classList.add(ios?'is-ios':'is-and');}
g.querySelector('.pn-app-get__x').addEventListener('click',function(){g.hidden=true;put('pn-app-off',Date.now());});
g.querySelector('.pn-app-get__go').addEventListener('click',function(){if(!ev)return;ev.prompt();ev.userChoice.then(function(){g.hidden=true;ev=null;});});
if(ios){show();}else{w.addEventListener('beforeinstallprompt',function(e){e.preventDefault();ev=e;show();});}
w.addEventListener('appinstalled',function(){g.hidden=true;});})();
JS;
	}

	/** My nations: drawn in the reader's browser from the repository's own files (the same as State of Nations reads). */
	private function my_script() {
		return <<<'JS'
(function(){var d=document,C=window.PNApp||{},box=d.querySelector('#pn-my .pn-my-body');if(!box)return;
var N=C.nations||{},S=null,W=null;
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function load(f){var u=C.data||[];function at(i){if(i>=u.length)return Promise.reject(new Error(f));return fetch(u[i]+f,{cache:'no-cache'}).then(function(r){if(!r.ok)throw 0;return r.json();}).catch(function(){return at(i+1);});}return at(0);}
function day(s){try{return new Date(s+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});}catch(e){return s;}}
function nationCard(slug){var name=N[slug]||slug,sol=null,wire=[];
 (S&&S.nations||[]).forEach(function(n){if(n.slug===slug)sol=n;});
 (W&&W.wire||[]).forEach(function(x){if((x.nations||[]).indexOf(name)>=0||x.where===name)wire.push(x);});
 wire.sort(function(a,b){return a.date<b.date?1:-1;});wire=wire.slice(0,3);
 var saved=C.saved().some(function(x){return x.slug===slug;});
 var h='<article class="pn-my-card"><header><h2><a href="/blueprints/'+esc(slug)+'/">'+esc(name)+'</a></h2>'+(saved?'<span class="pn-my-chip">Saved for offline</span>':'')+'<button type="button" class="pn-my-x" data-slug="'+esc(slug)+'" aria-label="Unfollow '+esc(name)+'">Unfollow</button></header>';
 if(sol&&sol.design){var ds=sol.design;h+='<div class="pn-my-sol"><p class="pn-my-k">Solution No. '+esc(ds.no)+'</p><h3><a href="/state-of-nations/#solution-'+esc(ds.no)+'">'+esc(ds.title)+'</a></h3><p>'+esc(ds.idea||ds.standfirst||'')+'</p></div>';}
 if(sol&&sol.gap_text){h+='<p class="pn-my-gap"><b>'+esc(sol.standard)+':</b> '+esc(sol.gap_text)+'</p>';}
 if(wire.length){h+='<p class="pn-my-k">Latest on the Perfect Nations&reg; Wire</p><ul class="pn-my-wire">';wire.forEach(function(x){h+='<li><a href="'+esc(x.url)+'" target="_blank" rel="noopener">'+esc(x.title)+'</a><span>'+esc(x.source)+' &middot; '+esc(day(x.date))+'</span></li>';});h+='</ul>';}
 else{h+='<p class="pn-my-none">No new deal for '+esc(name)+' on the wire yet.</p>';}
 return h+'<a class="pn-my-open" href="/blueprints/'+esc(slug)+'/">Open the '+esc(name)+' blueprint</a></article>';}
function picker(){var keys=Object.keys(N);
 var h='<section class="pn-my-pick"><h2>'+(C.follows().length?'Follow more nations':'Choose the nations you follow')+'</h2><input type="search" class="pn-my-q" placeholder="Find a nation" aria-label="Find a nation"><ul class="pn-my-all">';
 keys.forEach(function(s){var on=C.follows().indexOf(s)>=0;h+='<li><button type="button" data-slug="'+esc(s)+'" aria-pressed="'+(on?'true':'false')+'">'+(on?'&#9733; ':'&#9734; ')+esc(N[s])+'</button></li>';});
 return h+'</ul></section>';}
function notes(){var p=C.prefs(),can=C.canPush(),ios=/iphone|ipad|ipod/i.test(navigator.userAgent),app=document.documentElement.classList.contains('pn-in-app');
 var h='<section class="pn-my-notes"><h2>Notifications</h2>';
 if(!can){h+='<p>'+(ios&&!app?'On an iPhone, add Perfect Nations to your Home Screen first (Share, then Add to Home Screen), then open it from there to turn on notifications.':'This browser cannot receive notifications.')+'</p></section>';return h;}
 h+='<label><input type="checkbox" name="daily"'+(p.daily?' checked':'')+'> The morning State of Nations issue</label><label><input type="checkbox" name="solutions"'+(p.solutions?' checked':'')+'> A new Solution for a nation I follow</label>';
 if(C.studio){h+='<label><input type="checkbox" name="studio"'+(p.studio?' checked':'')+'> A new message or reply in the Design Studio</label>';}
 var st=(typeof Notification!=='undefined'&&Notification.permission==='granted'&&C.sub)?'on':'';
 return h+'<div class="pn-my-nbtn"><button type="button" class="pn-my-on">'+(st?'Save my choices':'Turn on notifications')+'</button>'+(st?'<button type="button" class="pn-my-off">Turn off</button>':'')+'</div><p class="pn-my-ns" role="status"></p></section>';}
function savedList(){var l=C.saved();if(!l.length)return '';var h='<section class="pn-my-saved"><h2>Saved for offline</h2><ul>';l.forEach(function(x){h+='<li><a href="'+esc(x.url)+'">'+esc(x.name)+'</a><button type="button" data-unsave="'+esc(x.slug)+'" data-url="'+esc(x.url)+'">Remove</button></li>';});return h+'</ul></section>';}
function draw(){var f=C.follows(),h='';
 if(f.length){h+='<div class="pn-my-cards">';f.forEach(function(s){if(N[s])h+=nationCard(s);});h+='</div>';}
 else{h+='<p class="pn-my-intro">Follow a few nations: their Solution, their latest deals and their blueprint will open here each time you open Perfect Nations.</p>';}
 h+=picker()+notes()+savedList()+'<p class="pn-my-home"><a href="'+esc(C.home)+'">Go to the Perfect Nations homepage</a></p>';
 box.innerHTML=h;}
box.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;
 if(b.dataset.slug&&b.closest('.pn-my-all')){var l=C.follows().slice(),i=l.indexOf(b.dataset.slug);if(i>=0)l.splice(i,1);else l.push(b.dataset.slug);C.setFollows(l);draw();}
 else if(b.classList.contains('pn-my-x')){C.setFollows(C.follows().filter(function(s){return s!==b.dataset.slug;}));draw();}
 else if(b.dataset.unsave){C.put('pn-saved',C.saved().filter(function(x){return x.slug!==b.dataset.unsave;}));if(navigator.serviceWorker&&navigator.serviceWorker.controller)navigator.serviceWorker.controller.postMessage({type:'unsave',url:b.dataset.url});draw();}
 else if(b.classList.contains('pn-my-on')){var sec=b.closest('.pn-my-notes'),p={};['daily','solutions','studio'].forEach(function(k){var i=sec.querySelector('input[name="'+k+'"]');p[k]=i?i.checked:false;});var out=sec.querySelector('.pn-my-ns');out.textContent='Turning on\u2026';
  C.subscribe(p).then(function(r){out.textContent=r&&r.ok?'Notifications are on.':((r&&r.why)||'Notifications could not be turned on.');draw();}).catch(function(err){out.textContent=err&&err.message==='denied'?'Notifications are blocked for this site in your phone\u2019s settings.':'Notifications could not be turned on.';});}
 else if(b.classList.contains('pn-my-off')){C.unsubscribe().then(draw);}});
box.addEventListener('input',function(e){if(!e.target.classList.contains('pn-my-q'))return;var q=e.target.value.trim().toLowerCase();box.querySelectorAll('.pn-my-all li').forEach(function(li){li.hidden=q&&li.textContent.toLowerCase().indexOf(q)<0;});});
if('serviceWorker' in navigator&&'PushManager' in window){navigator.serviceWorker.ready.then(function(r){return r.pushManager.getSubscription();}).then(function(s){C.sub=!!s;draw();}).catch(function(){});}
draw();
Promise.all([load('solutions-by-nation.json').catch(function(){return null;}),load('state-of-nations.json').catch(function(){return null;})]).then(function(r){S=r[0];W=r[1];draw();});
})();
JS;
	}
}

PN_App::instance();

register_deactivation_hook( __FILE__, function () {
	wp_clear_scheduled_hook( 'pn_live_refresh_event' );
} );

/* v1.19: activating the plugin refreshes the pages from GitHub and sets up the Design Studio, with no dashboard needed. */
register_activation_hook( __FILE__, function () {
	PN_Live_Pages::instance()->refresh( false );
	PN_Design_Studio::instance()->activate_setup();
} );
