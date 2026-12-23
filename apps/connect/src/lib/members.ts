// Members: the directory of the Community (search by name, institution or country; filter by field) and where each
// member stands with you (connected, asked, asking you).
import { supabase } from './supabase';
import { myConnections } from './people';

export type MemberRow = {
  id: string; handle: string; display_name: string; headline: string | null; institution: string | null;
  role_kind: string | null; city: string | null; country: string | null; avatar_path: string | null; is_principal: boolean; created_at: string;
};
export const FIELDS: [string, string[] | null][] = [
  ['All Co-Designers', null],
  ['Government', ['government']],
  ['Development banks', ['development bank']],
  ['Banks and investors', ['bank', 'investor']],
  ['Companies', ['company']],
  ['Foundations and civil society', ['foundation', 'civil society']],
  ['Students and universities', ['student', 'academia']],
  ['Media', ['media']],
];
const COLS = 'id, handle, display_name, headline, institution, role_kind, city, country, avatar_path, is_principal, created_at';

export async function listMembers(meId: string, q: string, roles: string[] | null, off: number, lim = 30) {
  let qb = supabase.from('members').select(COLS, { count: 'exact' }).neq('id', meId)
    .order('created_at', { ascending: false }).range(off, off + lim - 1);
  const s = q.replace(/[,()*%\\"]/g, ' ').replace(/\s+/g, ' ').trim();
  if (s) qb = qb.or(['display_name', 'headline', 'institution', 'city', 'country', 'handle'].map((c) => `${c}.ilike."*${s}*"`).join(','));
  if (roles) qb = qb.in('role_kind', roles);
  const { data, count } = await qb;
  return { rows: (data as MemberRow[] | null) ?? [], total: count ?? 0 };
}

export type ConnState = 'accepted' | 'sent' | 'in';
export async function connStates(meId: string): Promise<Map<string, ConnState>> {
  const m = new Map<string, ConnState>();
  for (const c of await myConnections(meId)) m.set(c.other.id, c.status === 'accepted' ? 'accepted' : c.requester === meId ? 'sent' : 'in');
  return m;
}
export async function askToConnect(meId: string, id: string) {
  return supabase.from('connections').insert({ requester: meId, addressee: id });
}
export async function acceptFrom(meId: string, id: string) {
  return supabase.from('connections').update({ status: 'accepted', responded_at: new Date().toISOString() }).eq('requester', id).eq('addressee', meId);
}
export const isNew = (iso: string) => Date.now() - new Date(iso).getTime() < 14 * 864e5;
