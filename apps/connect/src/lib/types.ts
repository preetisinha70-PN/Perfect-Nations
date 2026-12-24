export type Member = {
  id: string;
  handle: string;
  display_name: string;
  headline: string | null;
  institution: string | null;
  role_kind: string | null;
  city?: string | null;
  country: string | null;
  bio: string | null;
  avatar_path: string | null;
  language: string;
  is_principal: boolean;
  is_chief?: boolean;
  is_founding?: boolean;
  is_verified_official?: boolean;
  co_designer_since?: string | null;
  is_admin: boolean;
  posting_blocked_until: string | null;
  accepted_rules_at: string | null;
  email_notes?: string;
  created_at: string;
};
export type MemberLite = Pick<Member, 'id' | 'handle' | 'display_name' | 'headline' | 'institution' | 'avatar_path' | 'is_principal' | 'is_chief' | 'is_founding' | 'is_verified_official'>;

// A deal on the Perfect Nations Wire, as public.wire_cards gives it (19 Dec 2026: trusted sources only, and a term
// sheet for every deal). A news report is held on file for checking: its address, publisher and writers are never sent.
export type Wire = {
  id: string;
  published_on: string;
  source: string | null; // named only when the source is trusted
  deal_type: string;
  title: string;
  url: string | null; // a trusted source's address, else null
  parties: string[] | null;
  agency: string | null;
  place: string | null;
  nations: string[] | null;
  region: string | null;
  capital: string | null;
  standard: string | null;
  arrangers: string[] | null;
  arrangers_source: string | null;
  sovereign: boolean | null;
  position: number;
  terms?: [string, string][] | null; // the automatic term sheet (public.auto_terms)
  unstated?: string[] | null;
  figure?: string | null;
  verified?: { on: string; by: string } | null; // the Perfect Nations Auditor's check against the source
};
export type WireActivity = { wire_id: string; likes: number; room_messages: number; posts: number }; // posts: the comments under the deal
// A comment under a deal, as the deal card shows it (the newest two, in English when written in another language).
export type DealTalk = { id: string; name: string; body: string };

export type Post = {
  id: string;
  author_id: string;
  body: string;
  image_path: string | null;
  wire_id: string | null;
  deal_id?: string | null;
  audience?: 'all' | 'co_designers';
  deal_title?: string | null;
  nation_slug: string | null;
  lang: string | null;
  body_en: string | null;
  ai_status: string;
  is_hidden: boolean;
  hidden_reason: string | null;
  created_at: string;
  author: MemberLite | null;
  likes: { count: number }[];
  comments: { count: number }[];
  photos?: Photo[];
  repost_of?: string | null;
  // 17 Dec 2026: a post, a question or a poll; the nations, #hashtags and @mentions read from its words; the
  // Question of the Day.
  kind?: 'post' | 'question' | 'poll';
  poll_style?: PollStyle | null;
  nations?: string[];
  hashtags?: string[];
  mentions?: string[];
  featured?: string | null;
  featured_on?: string | null;
  // Pictures of a nation's assets on a Question of the Day (22 Dec 2026), from the nation's blueprint.
  pictures?: AssetPicture[] | null;
  // Added by withExtras: reaction counts, the reader's own reaction, the post it reposts, and how often it was reposted.
  reactions?: Record<string, number>;
  my_reaction?: string | null;
  original?: Post | null;
  repost_count?: number;
  // Added by withExtras: the totals of a poll, and whether the reader saved the post.
  poll?: PollResult | null;
  quiz?: QuizResult | null;
  saved?: boolean;
};

// Polls: multiple choice, hot or cold (0 cold to 100 hot), percentage (0 to 100). Only totals are shown.
export type PollStyle = 'choice' | 'hotcold' | 'percent' | 'quiz';
export type PollOption = { id: string; label: string; position: number; votes: number };
export type PollResult = {
  post_id: string; style: PollStyle; total: number; options: PollOption[]; average: number | null; bands: number[] | null;
  my_option: string | null; my_value: number | null;
};

// Tell me about my nation's asset (22 Dec 2026): three choices, one right. The votes, the right choice, the fact and its
// source come only once the reader has answered.
export type QuizResult = { post_id: string; total: number; options: PollOption[]; my_option: string | null; right_option: string | null; fact: string | null; source_url: string | null };

export type Story = { id: string; author_id: string; path: string; width: number | null; height: number | null; caption: string; ai_status: string; is_hidden: boolean; created_at: string; expires_at: string; author: MemberLite | null };

// A photo in a post. Shown to others only once the AI check has passed (ai_status 'ok').
export type Photo = { id: string; post_id?: string; path: string; width: number | null; height: number | null; position: number; ai_status: string; is_hidden: boolean; caption?: string; alt?: string };
// One of a nation's assets, pictured on its blueprint: the asset's name, the nation, and what the picture shows.
export type AssetPicture = { url: string; name: string; nation: string; alt: string };

export type Nation = {
  slug: string;
  name: string;
  region: string | null;
  url: string | null;
  weakest_standard: string | null;
  gap: string | null;
  gap_text: string | null;
  population: number | null;
};
export type NationLanguage = { nation_slug: string; iso2: string; lang: string; lang_en: string; lang_native: string;
  // 24 Dec 2026: the name shown when it differs (Flemish for Belgium), and the nation's other national languages.
  label_en?: string | null; label_native?: string | null; more_langs?: { lang: string; en: string; native: string; label?: string }[] | null };

export type Said = {
  id: string | number;
  author_id: string;
  body: string;
  lang: string | null;
  body_en: string | null;
  is_hidden: boolean;
  hidden_reason: string | null;
  created_at: string;
  author?: MemberLite | null;
};

// A Perfect Nations term sheet (Deal Note) for a deal on the wire.
export type NoteLite = { no: number; wire_id: string; title: string; figure: string | null; caption: string | null; kicker: string | null; terms?: [string, string][] | null; unstated?: string[] | null; standards?: string[] | null };
export type DealNote = NoteLite & {
  kind: string;
  published_on: string | null;
  nation: string | null;
  standards: string[];
  standfirst: string | null;
  terms: [string, string][];
  unstated: string[];
  view: string | null;
  sources: { url?: string; label?: string; text?: string }[]; // trusted sources only (public.deal_notes_cards)
  sources_held?: number; // news reports Perfect Nations holds on file
  held?: string[] | null; // their publishers, whose names are kept out of the text
  view_locked?: boolean; // 19 Dec 2026: the full Perfect Nations view and advice are for Co-Designers
  challenge: string | null;
  advises: string | null;
  body: string[] | string | null;
  figures: [string, string][] | null;
  kick: string | null;
};
