// The three tiers of Perfect Nations (the Steward-General, 16 Dec 2026: "Choose Option B and number 2"): visitors,
// members (anyone who joins, free) and Co-Designers (by invitation or by asking, each approved by the Steward-General).
import { Platform } from 'react-native';
import { supabase } from './supabase';
import type { RegParams } from './data';
import { regFilters } from './data';

export const TIERS: [string, string, string][] = [
  ['eye-outline', 'Visitors', 'Visitors read the news, the term sheets and sample deals, with no sign-in.'],
  ['person-add-outline', 'Members', 'Members join free to see every deal, search, get alerts, follow nations, post and connect.'],
  ['ribbon-outline', 'Co-Designers', 'Co-Designers, by invitation or approval, carry the gold badge, meet officials in each nation’s private room and download the data.'],
];

export type CoRequest = {
  id: number; member_id: string; invited_by: string | null; note: string | null; status: string; created_at: string;
  member?: { id: string; display_name: string; headline: string | null; institution: string | null; avatar_path: string | null; is_co_designer: boolean } | null;
  inviter?: { display_name: string } | null;
};

export async function myRequest(meId: string): Promise<CoRequest | null> {
  const { data } = await supabase.from('co_designer_requests').select('*').eq('member_id', meId).order('created_at', { ascending: false }).limit(1);
  return ((data as CoRequest[] | null) ?? [])[0] ?? null;
}
export async function pendingRequests(): Promise<CoRequest[]> {
  const { data } = await supabase.from('co_designer_requests')
    .select('*, member:members!co_designer_requests_member_id_fkey(id, display_name, headline, institution, avatar_path, is_co_designer), inviter:members!co_designer_requests_invited_by_fkey(display_name)')
    .eq('status', 'pending').order('created_at');
  return (data as unknown as CoRequest[]) ?? [];
}
export const requestCoDesigner = (note: string) => supabase.rpc('request_co_designer', { note });
export const inviteCoDesigner = (member: string) => supabase.rpc('invite_co_designer', { member, note: null });
export const decideCoDesigner = (request: number, approve: boolean) => supabase.rpc('decide_co_designer', { request, approve });
export const setVerifiedOfficial = (member: string, verified: boolean) => supabase.rpc('set_verified_official', { member, verified });

export type NationCoDesigner = { id: string; display_name: string; handle: string; headline: string | null; institution: string | null; avatar_path: string | null; is_founding: boolean; is_verified_official: boolean };
export async function nationCoDesigners(nation: string): Promise<NationCoDesigner[]> {
  const { data } = await supabase.rpc('nation_co_designers', { nation, lim: 24 });
  return (data as NationCoDesigner[]) ?? [];
}

// Download the deals of a search in Every deal as a spreadsheet (CSV), for Co-Designers.
const cell = (v: unknown) => {
  const s = v == null ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
export async function downloadRegister(p: RegParams): Promise<{ n: number; error?: string }> {
  const { data, error } = await supabase.rpc('export_register', { q: p.q.trim(), standards: p.standards, regions: regFilters(p), nation: p.nation });
  if (error) return { n: 0, error: error.message };
  const rows = (data as Record<string, unknown>[]) ?? [];
  const head = ['Nation', 'Deal', 'Amount', 'Status', 'Date', 'Funders', 'BASE standards', 'Detail', 'Source'];
  const keys = ['nation_name', 'deal', 'amount', 'status', 'date_text', 'funders', 'standards_list', 'detail', 'url'];
  const csv = [head.join(','), ...rows.map((r) => keys.map((k) => cell(r[k])).join(','))].join('\n');
  if (Platform.OS === 'web') {
    const g = globalThis as unknown as { document: Document; URL: typeof URL; Blob: typeof Blob };
    const url = g.URL.createObjectURL(new g.Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
    const a = g.document.createElement('a');
    a.href = url; a.download = `perfect-nations-deals-${new Date().toISOString().slice(0, 10)}.csv`;
    g.document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => g.URL.revokeObjectURL(url), 2000);
    return { n: rows.length };
  }
  return { n: rows.length, error: 'web' };
}
