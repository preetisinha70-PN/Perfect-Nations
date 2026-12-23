// Events (19 Dec 2026): Perfect Nations Roundtables, Nation Weeks, Co-Designer Circles and briefings, convened online
// from New York. Preeti Sinha, President and CEO, 19 Dec 2026: "Start building events feature in app and also on
// website". Members take a place free; the video link opens only to members with a place (public.event_links);
// reminders come a day and an hour before; the report and recording follow. Admins save events with public.save_event,
// typing the date and time in New York time.
import { Linking, Platform, Share } from 'react-native';
import { supabase } from './supabase';
import { MEMBER_LITE } from './data';
import type { MemberLite } from './types';

export const APP = 'https://app.perfectnations.com';
export const NY = 'America/New_York';

export type EventKind = 'roundtable' | 'nation_week' | 'circle' | 'briefing';
export type EventFormat = 'video' | 'written' | 'in_person';
export type EventAudience = 'members' | 'co_designers' | 'invited';
export type EventStatus = 'draft' | 'published' | 'cancelled';
export type PlaceStatus = 'registered' | 'waitlist' | 'requested' | 'declined' | 'cancelled' | 'attended';
export type SpeakerRole = 'co_chair' | 'moderator' | 'speaker' | 'guest';
export type Speaker = { name: string; title?: string; organisation?: string; role?: SpeakerRole; member_id?: string };

export type PNEvent = {
  id: string; kind: EventKind; format: EventFormat; audience: EventAudience; status: EventStatus;
  title: string; subtitle: string | null; summary: string | null; starts_at: string; ends_at: string; minutes: number;
  nation_slug: string | null; wire_id: string | null; post_id: string | null; co_host: string | null; sponsor: string | null;
  place: string | null; capacity: number | null; speakers: Speaker[]; announce: boolean; report: string | null;
  report_at: string | null; published_at: string | null;
};
export type Seats = { event_id: string; registered: number; waitlist: number; requested: number };
export type EventCardData = PNEvent & { mine: PlaceStatus | null; seats: Seats | null };
export type Links = { join_url: string | null; join_note: string | null; recording_url: string | null };

export const KINDS: { id: EventKind; name: string; line: string; icon: string }[] = [
  { id: 'roundtable', name: 'Perfect Nations Roundtable', line: 'One nation, one deal and the people who made it, in one hour on video.', icon: 'people-circle' },
  { id: 'nation_week', name: 'Nation Week', line: 'A written conversation in the Design Studio, with a featured guest, over about two days.', icon: 'chatbubbles' },
  { id: 'circle', name: 'Co-Designer Circle', line: 'A small private meeting of Co-Designers, on video.', icon: 'ribbon' },
  { id: 'briefing', name: 'Perfect Nations Briefing', line: 'A briefing on a new instrument or a new deal.', icon: 'mic' },
];
export const kindName = (k: EventKind) => KINDS.find((x) => x.id === k)?.name ?? 'Perfect Nations Event';
export const kindIcon = (k: EventKind) => KINDS.find((x) => x.id === k)?.icon ?? 'calendar';
export const FORMAT_WORDS: Record<EventFormat, string> = { video: 'Online, on video', written: 'Written, in the Design Studio', in_person: 'In person' };
export const AUDIENCE_WORDS: Record<EventAudience, string> = { members: 'Free for Co-Designers', co_designers: 'For Co-Designers', invited: 'By invitation' };
export const ROLE_WORDS: Record<SpeakerRole, string> = { co_chair: 'Co-chair', moderator: 'Moderator', speaker: 'Speaker', guest: 'Featured guest' };

// ---------- time ----------
// Times are shown in New York time (where Perfect Nations convenes), and in the member's own time when it differs.
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
type Parts = { dow: string; day: number; mon: string; monN: number; year: number; h: number; m: number };

// New York's offset from UTC, in hours, if the phone cannot name time zones: -4 from the second Sunday of March at
// 2 am to the first Sunday of November at 2 am (US daylight saving time), -5 otherwise.
function nyOffset(d: Date) {
  const y = d.getUTCFullYear();
  const nthSunday = (month: number, n: number) => {
    const first = new Date(Date.UTC(y, month, 1)).getUTCDay();
    return 1 + ((7 - first) % 7) + (n - 1) * 7;
  };
  const start = Date.UTC(y, 2, nthSunday(2, 2), 7); // 2 am EST = 7 am UTC
  const end = Date.UTC(y, 10, nthSunday(10, 1), 6); // 2 am EDT = 6 am UTC
  const t = d.getTime();
  return t >= start && t < end ? -4 : -5;
}

function partsIn(d: Date, tz?: string): Parts {
  try {
    const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'short', day: 'numeric', month: 'numeric', year: 'numeric', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' });
    const p = Object.fromEntries(f.formatToParts(d).map((x) => [x.type, x.value]));
    const monN = Number(p.month) - 1;
    return { dow: String(p.weekday).slice(0, 3), day: Number(p.day), mon: MON[monN], monN, year: Number(p.year), h: Number(p.hour) % 24, m: Number(p.minute) };
  } catch {
    const off = tz === NY ? nyOffset(d) : -d.getTimezoneOffset() / 60;
    const s = new Date(d.getTime() + off * 3600e3);
    return { dow: DOW[s.getUTCDay()], day: s.getUTCDate(), mon: MON[s.getUTCMonth()], monN: s.getUTCMonth(), year: s.getUTCFullYear(), h: s.getUTCHours(), m: s.getUTCMinutes() };
  }
}
const clock = (p: Parts) => `${p.h % 12 || 12}.${String(p.m).padStart(2, '0')} ${p.h < 12 ? 'am' : 'pm'}`;
const dayLine = (p: Parts, year = true) => `${p.dow} ${p.day} ${p.mon}${year ? ` ${p.year}` : ''}`;

export function myZone() {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || null; } catch { return null; }
}

// "Thu 14 Jan 2027", "11.00 am to 12.00 pm New York time", and the member's own time when it is different.
export function when(e: Pick<PNEvent, 'starts_at' | 'ends_at' | 'minutes'>) {
  const s = new Date(e.starts_at);
  const en = new Date(e.ends_at);
  const a = partsIn(s, NY);
  const b = partsIn(en, NY);
  const sameDay = a.day === b.day && a.monN === b.monN && a.year === b.year;
  const date = dayLine(a);
  const time = sameDay ? `${clock(a)} to ${clock(b)} New York time` : `${clock(a)} New York time, to ${dayLine(b, false)} ${clock(b)}`;
  let mine: string | null = null;
  const z = myZone();
  if (z && z !== NY) {
    const m = partsIn(s, z);
    if (m.h !== a.h || m.m !== a.m || m.day !== a.day) {
      const city = z.split('/').pop()?.replace(/_/g, ' ') ?? 'your time';
      mine = `${dayLine(m, false)}, ${clock(m)} in ${city}`;
    }
  }
  return { date, time, mine, day: a.day, mon: a.mon.toUpperCase(), dow: a.dow.toUpperCase(), year: a.year, short: `${dayLine(a, false)} · ${clock(a)} NY` };
}

// The New York date and time an admin types, from a moment: "2027-01-14 11:00".
export function nyLocal(iso: string | null | undefined) {
  if (!iso) return '';
  const p = partsIn(new Date(iso), NY);
  return `${p.year}-${String(p.monN + 1).padStart(2, '0')}-${String(p.day).padStart(2, '0')} ${String(p.h).padStart(2, '0')}:${String(p.m).padStart(2, '0')}`;
}

export function phase(e: Pick<PNEvent, 'starts_at' | 'ends_at' | 'status'>, now = Date.now()): 'draft' | 'cancelled' | 'live' | 'soon' | 'upcoming' | 'past' {
  if (e.status === 'draft') return 'draft';
  if (e.status === 'cancelled') return 'cancelled';
  const s = new Date(e.starts_at).getTime();
  const en = new Date(e.ends_at).getTime();
  if (now >= en) return 'past';
  if (now >= s) return 'live';
  if (s - now <= 15 * 60e3) return 'soon';
  return 'upcoming';
}

export function durationWords(minutes: number) {
  if (minutes % 1440 === 0) return `${minutes / 1440} ${minutes === 1440 ? 'day' : 'days'}`;
  if (minutes >= 120 && minutes % 60 === 0) return `${minutes / 60} hours`;
  if (minutes === 60) return '1 hour';
  if (minutes > 60) return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
  return `${minutes} minutes`;
}

// ---------- data ----------
const EVENT_COLS = 'id, kind, format, audience, status, title, subtitle, summary, starts_at, ends_at, minutes, nation_slug, wire_id, post_id, co_host, sponsor, place, capacity, speakers, announce, report, report_at, published_at';

async function seatsFor(ids: string[]): Promise<Map<string, Seats>> {
  if (!ids.length) return new Map();
  const { data } = await supabase.rpc('event_seats', { ids });
  return new Map(((data ?? []) as Seats[]).map((s) => [s.event_id, s]));
}

export async function fetchEvents(memberId?: string, opts: { nation?: string; limit?: number } = {}): Promise<EventCardData[]> {
  let q = supabase.from('events').select(EVENT_COLS).order('starts_at', { ascending: true }).limit(opts.limit ?? 120);
  if (opts.nation) q = q.eq('nation_slug', opts.nation);
  const { data, error } = await q;
  if (error) throw error;
  const rows = (data ?? []) as PNEvent[];
  const ids = rows.map((r) => r.id);
  const [seats, mine] = await Promise.all([
    seatsFor(ids),
    memberId && ids.length ? supabase.from('event_registrations').select('event_id, status').eq('member_id', memberId).in('event_id', ids) : Promise.resolve({ data: [] }),
  ]);
  const my = new Map(((mine.data ?? []) as { event_id: string; status: PlaceStatus }[]).map((r) => [r.event_id, r.status]));
  return rows.map((r) => ({ ...r, speakers: Array.isArray(r.speakers) ? r.speakers : [], mine: my.get(r.id) ?? null, seats: seats.get(r.id) ?? null }));
}

// The next event a member could take a place at (for the Community tab).
export async function fetchNextEvent(memberId?: string): Promise<EventCardData | null> {
  const { data } = await supabase.from('events').select(EVENT_COLS).eq('status', 'published').gt('ends_at', new Date().toISOString())
    .order('starts_at', { ascending: true }).limit(1);
  const r = ((data ?? []) as PNEvent[])[0];
  if (!r) return null;
  let mine: PlaceStatus | null = null;
  if (memberId) {
    const { data: m } = await supabase.from('event_registrations').select('status').eq('event_id', r.id).eq('member_id', memberId).maybeSingle();
    mine = ((m as { status: PlaceStatus } | null)?.status) ?? null;
  }
  return { ...r, speakers: Array.isArray(r.speakers) ? r.speakers : [], mine, seats: null };
}

export async function fetchEvent(id: string, memberId?: string) {
  const { data, error } = await supabase.from('events').select(EVENT_COLS).eq('id', id).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const e = data as PNEvent;
  const [seats, reg, links] = await Promise.all([
    seatsFor([id]),
    memberId ? supabase.from('event_registrations').select('status, question').eq('event_id', id).eq('member_id', memberId).maybeSingle() : Promise.resolve({ data: null }),
    memberId ? supabase.rpc('event_links', { e: id }) : Promise.resolve({ data: [] }),
  ]);
  const r = reg.data as { status: PlaceStatus; question: string | null } | null;
  const l = ((links.data ?? []) as Links[])[0] ?? { join_url: null, join_note: null, recording_url: null };
  return { event: { ...e, speakers: Array.isArray(e.speakers) ? e.speakers : [], mine: r?.status ?? null, seats: seats.get(id) ?? null } as EventCardData, question: r?.question ?? null, links: l };
}

export async function takePlace(id: string, question?: string) {
  const { data, error } = await supabase.rpc('register_for_event', { e: id, question: question?.trim() || null });
  if (error) throw error;
  return data as PlaceStatus;
}

export async function givePlaceUp(id: string) {
  const { error } = await supabase.rpc('cancel_event_registration', { e: id });
  if (error) throw error;
}

// ---------- admin ----------
export type Registration = { event_id: string; member_id: string; status: PlaceStatus; question: string | null; created_at: string; member: MemberLite | null };
export async function fetchRegistrations(id: string): Promise<Registration[]> {
  const { data, error } = await supabase.from('event_registrations')
    .select(`event_id, member_id, status, question, created_at, member:members!event_registrations_member_id_fkey(${MEMBER_LITE})`)
    .eq('event_id', id).order('created_at', { ascending: true }).limit(1000);
  if (error) throw error;
  return (data ?? []) as unknown as Registration[];
}

export async function decidePlace(id: string, memberId: string, approve: boolean) {
  const { error } = await supabase.rpc('decide_event_place', { e: id, member: memberId, approve });
  if (error) throw error;
}

export type EventDraft = {
  id?: string; kind: EventKind; format: EventFormat; audience: EventAudience; status: EventStatus; title: string;
  subtitle: string; summary: string; starts_local: string; minutes: number; nation_slug: string; wire_id: string;
  post_id: string; co_host: string; sponsor: string; place: string; capacity: string; speakers: Speaker[];
  announce: boolean; report: string; join_url: string; join_note: string; recording_url: string;
};

export async function fetchDraft(id: string): Promise<EventDraft | null> {
  const [{ data: e }, { data: a }] = await Promise.all([
    supabase.from('events').select(EVENT_COLS).eq('id', id).maybeSingle(),
    supabase.from('event_access').select('join_url, join_note, recording_url').eq('event_id', id).maybeSingle(),
  ]);
  if (!e) return null;
  const x = e as PNEvent;
  const l = (a as Links | null) ?? { join_url: null, join_note: null, recording_url: null };
  return {
    id: x.id, kind: x.kind, format: x.format, audience: x.audience, status: x.status, title: x.title, subtitle: x.subtitle ?? '',
    summary: x.summary ?? '', starts_local: nyLocal(x.starts_at), minutes: x.minutes, nation_slug: x.nation_slug ?? '',
    wire_id: x.wire_id ?? '', post_id: x.post_id ?? '', co_host: x.co_host ?? '', sponsor: x.sponsor ?? '', place: x.place ?? '',
    capacity: x.capacity ? String(x.capacity) : '', speakers: Array.isArray(x.speakers) ? x.speakers : [], announce: x.announce,
    report: x.report ?? '', join_url: l.join_url ?? '', join_note: l.join_note ?? '', recording_url: l.recording_url ?? '',
  };
}

export async function saveEvent(d: EventDraft) {
  // A post or deal may be pasted as a full app address: keep its id.
  const postId = (d.post_id.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i) ?? [''])[0];
  const wireId = d.wire_id.replace(/^.*\/deal\//, '').replace(/[?#].*$/, '').trim();
  const { data, error } = await supabase.rpc('save_event', {
    ev: { ...d, post_id: postId, wire_id: wireId, capacity: d.capacity.replace(/\D/g, ''), speakers: d.speakers.filter((s) => s.name.trim().length >= 2) },
  });
  if (error) throw error;
  return data as string;
}

export async function deleteEvent(id: string) {
  const { error } = await supabase.from('events').delete().eq('id', id);
  if (error) throw error;
}

// ---------- calendar and sharing ----------
const z = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const eventUrl = (id: string) => `${APP}/event/${id}`;
const calText = (e: PNEvent) => `${e.subtitle ? e.subtitle + '\n\n' : ''}${kindName(e.kind)}, Perfect Nations.\nThe event page: ${eventUrl(e.id)}`;

export function googleCalendarUrl(e: PNEvent) {
  const q = new URLSearchParams({ action: 'TEMPLATE', text: e.title, dates: `${z(e.starts_at)}/${z(e.ends_at)}`, details: calText(e), location: e.place || eventUrl(e.id) });
  return `https://calendar.google.com/calendar/render?${q.toString()}`;
}

export function outlookCalendarUrl(e: PNEvent, office = false) {
  const q = new URLSearchParams({ path: '/calendar/action/compose', rru: 'addevent', subject: e.title, startdt: new Date(e.starts_at).toISOString(), enddt: new Date(e.ends_at).toISOString(), body: calText(e), location: e.place || eventUrl(e.id) });
  return `https://${office ? 'outlook.office.com' : 'outlook.live.com'}/calendar/0/deeplink/compose?${q.toString()}`;
}

export function icsText(e: PNEvent) {
  const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Perfect Nations//Events//EN', 'BEGIN:VEVENT', `UID:${e.id}@perfectnations.com`,
    `DTSTAMP:${z(new Date().toISOString())}`, `DTSTART:${z(e.starts_at)}`, `DTEND:${z(e.ends_at)}`, `SUMMARY:${esc(e.title)}`,
    `DESCRIPTION:${esc(calText(e))}`, `LOCATION:${esc(e.place || eventUrl(e.id))}`, `URL:${eventUrl(e.id)}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
}

// Apple Calendar and any other: a calendar file (on the web; phones use the Google or Outlook link).
export function downloadIcs(e: PNEvent) {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return false;
  const blob = new Blob([icsText(e)], { type: 'text/calendar' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${e.title.replace(/[^A-Za-z0-9 _-]+/g, '').trim().replace(/\s+/g, '-').slice(0, 60) || 'perfect-nations-event'}.ics`;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  return true;
}

export async function shareEvent(e: PNEvent) {
  const url = eventUrl(e.id);
  const w = when(e);
  try {
    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && !(navigator as any).share) {
      await (navigator as any).clipboard?.writeText(url);
      return 'copied';
    }
    await Share.share({ message: `${e.title}, ${w.date}, ${w.time}. ${url}`, url });
  } catch { /* the member closed the share sheet */ }
  return 'shared';
}

export const openUrl = (u: string) => Linking.openURL(u);
