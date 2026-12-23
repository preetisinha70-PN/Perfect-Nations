// One membership (Preeti Sinha, 22 and 23 Dec 2026): everyone who joins is a Co-Designer with the same Design Studio.
// The Chief Designer names Principal Designers and the 100 Founding Co-Designers; Verified official is a badge. Downloads: 2,000 deals a day.
import { Platform } from 'react-native';
import { supabase } from './supabase';
import type { RegParams } from './data';
import { regFilters } from './data';

export const setTitle = (member: string, title: 'principal' | 'founding', award: boolean) => supabase.rpc('set_designer_title', { member, title, award });
export const setVerifiedOfficial = (member: string, verified: boolean) => supabase.rpc('set_verified_official', { member, verified });

// Download the deals of a search in Every deal as a spreadsheet (CSV).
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
