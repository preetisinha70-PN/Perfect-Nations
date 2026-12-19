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
export type Place = { course_id: string; member_id: string; status: PlaceStatus; requested_at: string; note: string | null; amount_usd: number | null };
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

export async function requestPlace(courseId: string, note?: string) {
  const { data, error } = await supabase.rpc('request_course_place', { c: courseId, note: note ?? null });
  if (error) throw error;
  return data as PlaceStatus;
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
export type PlaceRow = Place & { member: MemberLite | null; course: { title: string; price_usd: number } | null };
export async function fetchPlaces(): Promise<PlaceRow[]> {
  const { data, error } = await supabase.from('course_enrolments')
    .select(`*, member:members!course_enrolments_member_id_fkey(${MEMBER_LITE}), course:courses(title, price_usd)`)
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
