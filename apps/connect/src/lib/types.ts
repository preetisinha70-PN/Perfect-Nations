export type Member = {
  id: string;
  handle: string;
  display_name: string;
  headline: string | null;
  institution: string | null;
  role_kind: string | null;
  country: string | null;
  bio: string | null;
  avatar_path: string | null;
  language: string;
  is_co_designer: boolean;
  is_admin: boolean;
  posting_blocked_until: string | null;
  accepted_rules_at: string | null;
  created_at: string;
};
export type MemberLite = Pick<Member, 'id' | 'handle' | 'display_name' | 'headline' | 'institution' | 'avatar_path' | 'is_co_designer'>;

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
export type WireActivity = { wire_id: string; likes: number; room_messages: number; posts: number };

export type Post = {
  id: string;
  author_id: string;
  body: string;
  image_path: string | null;
  wire_id: string | null;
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
};

// A photo in a post. Shown to others only once the AI check has passed (ai_status 'ok').
export type Photo = { id: string; post_id?: string; path: string; width: number | null; height: number | null; position: number; ai_status: string; is_hidden: boolean };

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
export type NationLanguage = { nation_slug: string; iso2: string; lang: string; lang_en: string; lang_native: string };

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
export type NoteLite = { no: number; wire_id: string; title: string; figure: string | null; caption: string | null; kicker: string | null; terms?: [string, string][] | null; unstated?: string[] | null };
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
  challenge: string | null;
  advises: string | null;
  body: string[] | string | null;
  figures: [string, string][] | null;
  kick: string | null;
};
