# Perfect Nations, the app (apps/connect)

A native app for Android and iPhone, separate from the website, built with Expo (SDK 58) and Expo Router, on the
Perfect Nations database in Supabase (project `perfect-nations`, ref `jaehxbsqmodbbanaulbl`).

Decided by Preeti Sinha, Founder and Chief Designer, on 15 December 2026:
- **Deals first, nations as pages.** Home is the Capital Wire, every new development finance issuance, newest first.
  Each nation is a page people follow.
- **Anyone who signs up** may post, comment, like, join deal rooms, connect and message (messages need a connection).
- **A native app with its own database**: live deal rooms and chats, one build for Google Play and the App Store.
- **First version**: feed with posts, likes and comments; a live deal room for every deal; profiles and connections;
  one-to-one and group messages.
- **The filter** (her words: "any unreadable comments, gibberish, harmful content will be blocked and user, observer,
  co-designer will be blocked"): every post, comment, deal-room message and chat message is screened by the database
  before it appears (`private.text_problem`), then read within about a minute by the AI reviewer (`pn-ai-review`).
  Each refused or hidden item is a strike; three in 30 days pause posting for 30 days; one threat or hateful item
  pauses posting until an admin lifts it. Admins see open reports under You > Moderation.
- **Translation**: every post, comment and message is shown in English with "See original"; each nation page opens in
  the nation's language (`public.nation_languages`, from Unicode CLDR) with an English switch (`pn-translate`).

## What is where

| Path | What it is |
|---|---|
| `src/app/(tabs)/` | The bottom bar: Deals (home feed), Nations, Post, Messages, You |
| `src/app/deal/[id].tsx` | A deal room: the deal, then the live discussion |
| `src/app/nation/[slug].tsx` | A nation page in its language: deals, news, community |
| `src/app/post`, `chat`, `member` | A post with comments, a conversation, a member's profile |
| `src/components/` | Deal and post cards, the live room, the translated text, small parts |
| `src/lib/` | The database connection, sign-in, data and actions, the design system |
| `supabase/migrations/` | The SQL of the social tables, the filter and strikes, the languages (applied 15 Dec 2026) |
| `supabase/functions/` | `pn-ai-review` (AI reviewer and English translation) and `pn-translate` (nation languages) |

## Run and build

```bash
npm install
npx expo start            # open on a phone with a development build
npx tsc --noEmit          # type check
npx expo export -p web    # web build, for previews
npx eas-cli@latest build -p android --profile preview      # an installable APK for testing
npx eas-cli@latest build -p android --profile production   # the bundle for Google Play
```

Builds run in Expo's cloud from this folder; they need an Expo account (free) signed in with `npx eas-cli login`.

### The Android test build (no account needed)

`.github/workflows/app-android.yml` builds the app on GitHub's machines whenever `apps/connect` changes on `main`
(or on the app branch), and publishes the APK, always at the same address:
https://github.com/preetisinha70-PN/Perfect-Nations/releases/download/android-test/perfect-nations-test.apk

It is signed with the standard React Native test key, so each build installs over the last one. That key is for
testing only: the Google Play version is signed with its own upload key, made when the Play account exists.

## Switches the owner sets (never in this repository)

- **AI reviewer and translator**: Supabase > Edge Functions > Secrets > `ANTHROPIC_API_KEY`. Without it the database
  filter still runs and posts show in their original language.
- **Sign-up emails**: Supabase > Authentication > Emails > SMTP settings (for example contact@perfectnations.com on
  Hostinger). Supabase's own sender only writes to members of the Supabase team.
- **Admin**: after Preeti signs up in the app, set `members.is_admin = true` for her account.
- **Google Play and the App Store**: the organization developer accounts (D-U-N-S Number needed).

## Google Play and the App Store (18 Dec 2026)

- **Identity:** com.perfectnations.app on both stores, version 1.0.0, seller Perfect Nations LLC (D-U-N-S 144788223).
- **Order decided by Preeti Sinha, 18 Dec 2026:** Google Play first, on the private internal testing track, while the
  Coming Soon page stays up; Apple after the NY DOL and SEAP approval, because Apple requires the organization's
  website to be public and working.
- **Builds:** `.github/workflows/app-stores.yml` (Actions > app-stores > Run workflow) builds in Expo's cloud, which
  keeps the signing keys. Secrets the owner adds: `EXPO_TOKEN`; later `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON`; for iOS
  `ASC_API_KEY_P8`, `ASC_KEY_ID`, `ASC_ISSUER_ID`, `APPLE_TEAM_ID`. Each Android bundle is attached to the release
  `play-bundle`. The first Google Play upload is made by hand in Play Console (Google requires it).
- **Legal pages the stores require**, in `public/` so every web export keeps them: `/privacy/`, `/terms/`,
  `/delete-account/` on app.perfectnations.com. **Any publish of the web app must keep these three addresses.**
- **Inside the app:** Privacy Policy and Terms of Use on the profile screen and the sign-up form; Delete my account removes
  the member's photo files first (`removeMyFiles`), then every row (migration 20261218_17).
- **Android permissions:** only INTERNET and VIBRATE; camera, microphone, storage and media permissions are blocked
  (the system photo picker needs none).
- **Courses in the store apps (19 Dec 2026, Preeti Sinha: "I would like options 1 2 and 3"):** the store apps never
  show web prices, Request a place or Ask for a live course (`STORE_APP` in `src/lib/store.ts` / `store.native.ts`).
  1. One email after a member finishes a course's free lesson (`course_offer`, emailed only, never shown in the app;
     trigger `private.offer_course_place`, migration 20261219_21). 2. Places for institutions, as before. 3. Buying in
     the app with Google Play Billing (expo-iap, pinned to Play): each course's product is `courses.store_product_id`
     (`course_` + id with underscores); the course page shows "Unlock this course" with the store price only once that
     product exists in Play Console; `pn-store-purchase` checks the purchase with Google (secret
     `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON`), records it in `store_purchases` and opens the course; the phone finishes the
     purchase only after that. Apple in-app purchase: set `STORE_SALES_IOS` and add the App Store check later.
- **Icons:** `tools/app_icons.py` draws the 1024 icon, the adaptive icon, the 512 Play icon and the feature graphic
  from the logo kit. Store screenshots: `.github/workflows/app-screenshots.yml`. Listing texts: `store/listing.md`.
