// Courses, "Making Capital Do Good": the catalogue, places, lessons, progress and requests to teach live.
// The outline of every course is open to all. A lesson's video, transcript, materials and quiz come back from the
// database only to members with a place in the course (and to everyone for each course's first lesson, the preview).
import { supabase } from './supabase';
import { MEMBER_LITE } from './data';
import type { MemberLite } from './types';

export const PROGRAMME = 'Making Capital Do Good';
export const TEACHER = {
  name: 'Preeti Sinha',
  title: 'President and CEO, Perfect Nations',
  photo: 'https://perfectnations.com/wp-content/uploads/2026/02/Preeti-BW.jpeg',
  bio: 'Preeti Sinha is a development banker and the President and CEO of Perfect Nations. She has been Executive Secretary and Head of Agency of the UN Capital Development Fund (UNCDF) in New York, President and CEO of FFD Financing for Development in Geneva, and Chief Resource Mobilization Officer of the African Development Bank, after several years in investment banks and multilateral development banks: J.P. Morgan, Lehman Brothers, Rabobank and the World Bank.',
};
export const TRACKS: { id: Track; name: string; line: string }[] = [
  { id: 'foundations', name: 'Foundations', line: 'For universities, students and anyone new to the field.' },
  { id: 'instruments', name: 'The instruments, in depth', line: 'One instrument per course, with real term sheets.' },
  { id: 'institutions', name: 'For institutions', line: 'For foundations moving into impact investing, and for banks launching new instruments.' },
];
export const AI_NOTE = 'Preeti Sinha teaches each lesson through an AI-generated video likeness of herself, from scripts she has approved.';

// What the courses are, and are not (her request, 19 Dec 2026): educational and professional development courses that
// promise no job, certificate or qualification, and give no investment advice. Shown on the Courses tab and under the
// button that requests or buys a place on every course page.
export const COURSE_TERMS = 'Educational and professional development courses. They do not lead to a job, a certificate or a qualification. For education only, not investment advice.';

export type Track = 'foundations' | 'instruments' | 'institutions';
export type Course = {
  id: string; position: number; track: Track; title: string; subtitle: string | null; level: string | null;
  price_usd: number; status: 'open' | 'preparing' | 'hidden'; summary: string | null; audience: string[]; outcomes: string[];
  store_product_id?: string | null;
};
export type Lesson = { id: string; course_id: string; position: number; title: string; summary: string | null; minutes: number | null; is_preview: boolean };
export type QuizItem = { q: string; options: string[]; answer: number; why?: string };
export type Figure = { value: string; label: string; source?: string };
export type Reading = { title: string; url: string };
export type Material = { title: string; path: string };
export type LessonContent = {
  lesson_id: string; transcript: string | null; takeaways: string[]; figures: Figure[]; readings: Reading[];
  materials: Material[]; quiz: QuizItem[]; video_path: string | null; video_url: string | null; captions_path: string | null;
};
export type PlaceStatus = 'requested' | 'active' | 'declined' | 'cancelled';
export type Place = {
  course_id: string; member_id: string; status: PlaceStatus; requested_at: string; note: string | null; amount_usd: number | null;
  source?: string; code?: string | null; list_price_usd?: number | null; institution_id?: string | null;
};
export type CourseCard = Course & { lessons: number; minutes: number; place: PlaceStatus | null; done: number };

export const usd = (n: number) => `US$ ${n.toLocaleString('en-US')}`;

export async function fetchCatalogue(memberId?: string): Promise<CourseCard[]> {
  const [cs, ls, ps, pr] = await Promise.all([
    supabase.from('courses').select('*').neq('status', 'hidden').order('position'),
    supabase.from('course_lessons').select('id, course_id, minutes'),
    memberId ? supabase.from('course_enrolments').select('course_id, status').eq('member_id', memberId) : Promise.resolve({ data: [] as { course_id: string; status: PlaceStatus }[] }),
    memberId ? supabase.from('course_progress').select('lesson_id').eq('member_id', memberId) : Promise.resolve({ data: [] as { lesson_id: string }[] }),
  ]);
  if (cs.error) throw cs.error;
  const lessons = (ls.data ?? []) as { id: string; course_id: string; minutes: number | null }[];
  const done = new Set(((pr.data ?? []) as { lesson_id: string }[]).map((r) => r.lesson_id));
  const place = new Map(((ps.data ?? []) as { course_id: string; status: PlaceStatus }[]).map((r) => [r.course_id, r.status]));
  return ((cs.data ?? []) as Course[]).map((c) => {
    const mine = lessons.filter((l) => l.course_id === c.id);
    return {
      ...c,
      lessons: mine.length,
      minutes: mine.reduce((a, l) => a + (l.minutes ?? 0), 0),
      place: place.get(c.id) ?? null,
      done: mine.filter((l) => done.has(l.id)).length,
    };
  });
}

export async function fetchCourse(id: string, memberId?: string) {
  const [c, ls, p] = await Promise.all([
    supabase.from('courses').select('*').eq('id', id).maybeSingle(),
    supabase.from('course_lessons').select('*').eq('course_id', id).order('position'),
    memberId ? supabase.from('course_enrolments').select('*').eq('course_id', id).eq('member_id', memberId).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  const lessons = (ls.data ?? []) as Lesson[];
  let done = new Set<string>();
  if (memberId && lessons.length) {
    const { data } = await supabase.from('course_progress').select('lesson_id').eq('member_id', memberId).in('lesson_id', lessons.map((l) => l.id));
    done = new Set(((data ?? []) as { lesson_id: string }[]).map((r) => r.lesson_id));
  }
  return { course: (c.data as Course | null) ?? null, lessons, place: (p.data as Place | null) ?? null, done };
}

export async function fetchLesson(lessonId: string) {
  const { data: l } = await supabase.from('course_lessons').select('*').eq('id', lessonId).maybeSingle();
  if (!l) return null;
  const lesson = l as Lesson;
  const [{ data: course }, { data: all }, { data: content }] = await Promise.all([
    supabase.from('courses').select('*').eq('id', lesson.course_id).maybeSingle(),
    supabase.from('course_lessons').select('id, position, title').eq('course_id', lesson.course_id).order('position'),
    supabase.from('course_lesson_content').select('*').eq('lesson_id', lessonId).maybeSingle(),
  ]);
  const c = (content as LessonContent | null) ?? null;
  let video: string | null = null;
  if (c?.video_path) {
    const { data: s } = await supabase.storage.from('course-media').createSignedUrl(c.video_path, 60 * 60 * 4);
    video = s?.signedUrl ?? null;
  } else if (c?.video_url) video = c.video_url;
  return { lesson, course: course as Course, siblings: (all ?? []) as Pick<Lesson, 'id' | 'position' | 'title'>[], content: c, video };
}

export async function openMaterial(path: string) {
  const { data } = await supabase.storage.from('course-media').createSignedUrl(path, 60 * 30);
  return data?.signedUrl ?? null;
}

// 'active' when a 100% code opened the course at once; 'invalid_code' when the code does not work (nothing saved).
export async function requestPlace(courseId: string, note?: string, code?: string) {
  const { data, error } = await supabase.rpc('request_course_place', { c: courseId, note: note ?? null, promo: code?.trim() || null });
  if (error) throw error;
  return data as PlaceStatus | 'invalid_code';
}

// Discount codes (19 Dec 2026). Typed on the web app only: the store apps sell at the store's price.
export type CodeCheck = { ok: true; code: string; list: number; price: number; percent_off: number | null; amount_off_usd: number | null } | { ok: false; message: string };
export async function checkCode(courseId: string, code: string): Promise<CodeCheck> {
  const { data, error } = await supabase.rpc('check_course_code', { c: courseId, promo: code });
  if (error) return { ok: false, message: error.message };
  return data as CodeCheck;
}
export const offLabel = (k: { percent_off: number | null; amount_off_usd: number | null }) =>
  k.percent_off === 100 ? 'Free place' : k.percent_off ? `${k.percent_off}% off` : `${usd(k.amount_off_usd ?? 0)} off`;

// Places given by an institution open as soon as the invited person signs in with the invited address.
export async function claimInvites(): Promise<number> {
  const { data, error } = await supabase.rpc('claim_course_invites');
  return error ? 0 : (data as number) ?? 0;
}
export async function myInstitution(courseId: string): Promise<string | null> {
  const { data } = await supabase.rpc('my_course_institution', { c: courseId });
  return (data as string | null) ?? null;
}

export async function cancelPlaceRequest(courseId: string) {
  const { error } = await supabase.rpc('cancel_course_request', { c: courseId });
  if (error) throw error;
}

export async function completeLesson(lessonId: string, memberId: string, score?: number, total?: number) {
  const { error } = await supabase.from('course_progress').upsert(
    { lesson_id: lessonId, member_id: memberId, completed_at: new Date().toISOString(), quiz_score: score ?? null, quiz_total: total ?? null },
    { onConflict: 'lesson_id,member_id' },
  );
  if (error) throw error;
}

export type LiveRequest = {
  id: string; member_id: string; course_id: string | null; kind: 'live' | 'custom'; organisation: string; role: string | null;
  format: 'online' | 'on_site' | 'either'; group_size: number | null; timing: string | null; message: string | null;
  status: 'new' | 'replied' | 'closed'; created_at: string; member?: MemberLite | null; course?: { title: string } | null;
};

export async function askToTeachLive(r: Pick<LiveRequest, 'course_id' | 'kind' | 'organisation' | 'role' | 'format' | 'group_size' | 'timing' | 'message'>) {
  const { error } = await supabase.from('course_requests').insert(r);
  if (error) throw error;
}

// Admin: places waiting for a decision, everyone with a place, and requests to teach live.
export type PlaceRow = Place & { member: MemberLite | null; course: { title: string; price_usd: number } | null; institution?: { name: string } | null };
export async function fetchPlaces(): Promise<PlaceRow[]> {
  const { data, error } = await supabase.from('course_enrolments')
    .select(`*, member:members!course_enrolments_member_id_fkey(${MEMBER_LITE}), course:courses(title, price_usd), institution:course_institutions(name)`)
    .in('status', ['requested', 'active']).order('requested_at', { ascending: false }).limit(300);
  if (error) throw error;
  return (data ?? []) as unknown as PlaceRow[];
}

export async function decidePlace(courseId: string, memberId: string, approve: boolean, amount?: number) {
  const { error } = await supabase.rpc('decide_course_place', { c: courseId, member: memberId, approve, amount: amount ?? null });
  if (error) throw error;
}

export async function fetchLiveRequests(): Promise<LiveRequest[]> {
  const { data, error } = await supabase.from('course_requests')
    .select(`*, member:members!course_requests_member_id_fkey(${MEMBER_LITE}), course:courses(title)`)
    .order('created_at', { ascending: false }).limit(200);
  if (error) throw error;
  return (data ?? []) as unknown as LiveRequest[];
}

export async function setLiveRequestStatus(id: string, status: LiveRequest['status']) {
  const { error } = await supabase.from('course_requests').update({ status }).eq('id', id);
  if (error) throw error;
}

// Admin: put a lesson's video (an MP4 made with HeyGen or Higgsfield) into the private bucket.
export async function uploadLessonVideo(lesson: Lesson, file: Blob | ArrayBuffer, name: string, type: string) {
  const safe = name.replace(/[^A-Za-z0-9._-]+/g, '-').slice(-80) || 'lesson.mp4';
  const path = `${lesson.course_id}/${lesson.id}/${Date.now()}-${safe}`;
  const up = await supabase.storage.from('course-media').upload(path, file, { contentType: type, upsert: false });
  if (up.error) throw up.error;
  const { error } = await supabase.from('course_lesson_content').upsert({ lesson_id: lesson.id, video_path: path, updated_at: new Date().toISOString() }, { onConflict: 'lesson_id' });
  if (error) throw error;
  return path;
}

export async function setLessonVideoLink(lessonId: string, url: string | null) {
  const { error } = await supabase.from('course_lesson_content').upsert({ lesson_id: lessonId, video_url: url, video_path: null, updated_at: new Date().toISOString() }, { onConflict: 'lesson_id' });
  if (error) throw error;
}

// Admin: discount codes.
export type DiscountCode = {
  code: string; percent_off: number | null; amount_off_usd: number | null; course_id: string | null; max_uses: number | null;
  for_email: string | null; expires_on: string | null; active: boolean; note: string | null; created_at: string; uses: number;
};
export async function fetchCodes(): Promise<DiscountCode[]> {
  const { data, error } = await supabase.rpc('course_codes_with_uses');
  if (error) throw error;
  return (data ?? []) as DiscountCode[];
}
export async function saveCode(k: Omit<DiscountCode, 'created_at' | 'uses' | 'active'>) {
  const { error } = await supabase.from('course_codes').insert(k);
  if (error) throw new Error(error.code === '23505' ? `The code ${k.code} already exists. Choose another.` : error.message);
}
export async function setCodeActive(code: string, active: boolean) {
  const { error } = await supabase.from('course_codes').update({ active }).eq('code', code);
  if (error) throw error;
}
export async function deleteCode(code: string) {
  const { error } = await supabase.from('course_codes').delete().eq('code', code);
  if (error) throw error;
}
// The price after a code, as the database works it out (whole dollars).
export function priceAfter(list: number, k: { percent_off: number | null; amount_off_usd: number | null } | null) {
  if (!k) return list;
  return Math.max(0, k.percent_off != null ? Math.round((list * (100 - k.percent_off)) / 100) : list - (k.amount_off_usd ?? 0));
}

// Admin: places bought by institutions.
export type InviteRow = { id: string; email: string; status: 'invited' | 'joined' | 'removed'; member_id: string | null; invited_at: string; emailed_at: string | null; joined_at: string | null };
export type Institution = {
  id: string; name: string; course_id: string; places: number; price_usd: number | null; code: string | null;
  lead_name: string | null; lead_email: string | null; invoice: 'not_sent' | 'sent' | 'paid'; join_by: string | null; note: string | null;
  report_requested_at: string | null; report_sent_at: string | null; created_at: string;
  course: { title: string; price_usd: number } | null; invites: InviteRow[];
};
export async function fetchInstitutions(): Promise<Institution[]> {
  const { data, error } = await supabase.from('course_institutions')
    .select('*, course:courses(title, price_usd), invites:course_institution_invites(id, email, status, member_id, invited_at, emailed_at, joined_at)')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as unknown as Institution[];
}
export type InstitutionDraft = Pick<Institution, 'name' | 'course_id' | 'places' | 'price_usd' | 'code' | 'lead_name' | 'lead_email' | 'join_by' | 'note' | 'invoice'>;
export async function saveInstitution(d: InstitutionDraft, id?: string) {
  const q = id ? supabase.from('course_institutions').update(d).eq('id', id) : supabase.from('course_institutions').insert(d);
  const { error } = await q;
  if (error) throw error;
}
export async function setInstitution(id: string, patch: Partial<Pick<Institution, 'invoice' | 'report_requested_at' | 'places'>>) {
  const { error } = await supabase.from('course_institutions').update(patch).eq('id', id);
  if (error) throw error;
}
export async function deleteInstitution(id: string) {
  const { error } = await supabase.from('course_institutions').delete().eq('id', id);
  if (error) throw error;
}
export type InviteResult = { added: number; already: number; full: number; opened: number; bad: string[] };
export async function inviteToInstitution(id: string, emails: string[]): Promise<InviteResult> {
  const { data, error } = await supabase.rpc('invite_to_course_institution', { inst: id, emails });
  if (error) throw error;
  return data as InviteResult;
}
export async function removeInvite(id: string) {
  const { error } = await supabase.rpc('remove_course_invite', { invite: id });
  if (error) throw error;
}
export type ReportLine = { email: string; name: string | null; status: string; joined_at: string | null; done: number; total: number; score: number | null; out_of: number | null; last_at: string | null };
export async function institutionReport(id: string): Promise<ReportLine[]> {
  const { data, error } = await supabase.rpc('course_institution_report', { inst: id });
  if (error) throw error;
  return (data ?? []) as ReportLine[];
}
// Addresses pasted in any form: one per line, or separated by commas, semicolons or spaces.
export const splitEmails = (t: string) => [...new Set(t.split(/[\s,;]+/).map((x) => x.trim().toLowerCase()).filter(Boolean))];
