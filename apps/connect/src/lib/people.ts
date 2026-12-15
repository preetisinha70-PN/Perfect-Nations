// Connections between members.
import { supabase } from './supabase';
import { MEMBER_LITE } from './data';
import type { MemberLite } from './types';

export type Conn = { requester: string; addressee: string; status: 'pending' | 'accepted'; created_at: string; other: MemberLite };

export async function myConnections(meId: string): Promise<Conn[]> {
  const { data } = await supabase.from('connections')
    .select(`requester, addressee, status, created_at, r:members!connections_requester_fkey(${MEMBER_LITE}), a:members!connections_addressee_fkey(${MEMBER_LITE})`)
    .or(`requester.eq.${meId},addressee.eq.${meId}`)
    .order('created_at', { ascending: false });
  type Row = { requester: string; addressee: string; status: 'pending' | 'accepted'; created_at: string; r: MemberLite; a: MemberLite };
  return ((data as unknown as Row[]) ?? []).map((x) => ({ requester: x.requester, addressee: x.addressee, status: x.status, created_at: x.created_at, other: x.requester === meId ? x.a : x.r }))
    .filter((c) => !!c.other);
}
