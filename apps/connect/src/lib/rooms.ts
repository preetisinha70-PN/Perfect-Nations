// Private rooms (Preeti Sinha, 22 Dec 2026): any member opens one and invites their connections, who accept or decline.
// A room is unlisted: only its members, and the people invited to it, know that it exists. Every rule is in the database.
import { supabase } from './supabase';
import { MEMBER_LITE } from './data';
import type { MemberLite } from './types';

export type RoomInvite = { conversation_id: string; title: string; purpose: string | null; nation_slug: string | null; invited_by: string | null; inviter: string | null; members: number; created_at: string };
export type PendingInvite = { member_id: string; status: string; member: MemberLite | null };

// The name of a conversation the member has just tapped, so its header is right from the first moment.
export const chatNames = new Map<string, string>();

export async function myRoomInvites(): Promise<RoomInvite[]> {
  const { data } = await supabase.rpc('my_room_invites');
  return (data as RoomInvite[] | null) ?? [];
}
export async function pendingInvites(room: string): Promise<PendingInvite[]> {
  const { data } = await supabase.from('room_invites')
    .select(`member_id, status, member:members!room_invites_member_id_fkey(${MEMBER_LITE})`)
    .eq('conversation_id', room).eq('status', 'pending').order('created_at');
  return (data as unknown as PendingInvite[]) ?? [];
}
export const createRoom = (name: string, ids: string[], purpose: string, nation: string | null) =>
  supabase.rpc('create_private_room', { room_name: name, member_ids: ids, room_purpose: purpose || null, nation });
export const inviteToRoom = (room: string, ids: string[]) => supabase.rpc('invite_to_room', { room, member_ids: ids });
export const answerInvite = (room: string, accept: boolean) => supabase.rpc('answer_room_invite', { room, accept });
export const removeFromRoom = (room: string, member: string) => supabase.rpc('remove_from_room', { room, member });

// Opening a conversation marks it, and its alert, as read.
export async function markConversationRead(room: string, meId: string) {
  const now = new Date().toISOString();
  await Promise.all([
    supabase.from('conversation_members').update({ last_read_at: now }).eq('conversation_id', room).eq('member_id', meId),
    supabase.from('notifications').update({ read_at: now }).eq('member_id', meId).eq('kind', 'message').eq('conversation_id', room).is('read_at', null),
  ]);
}
