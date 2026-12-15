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
