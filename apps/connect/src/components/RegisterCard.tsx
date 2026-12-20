// One deal of a nation's capital instruments register: the nation, when, its status, the deal, the amount in gold,
// who financed it and the BASE standards it serves. Tap to open the summary, the detail and the source; Comment opens
// the comments under the deal (20 Dec 2026). A deal read against its source carries "Verified by Perfect Nations Auditor" (18 Dec 2026).
// 19 Dec 2026: More opens the deal's term sheet; the source is linked only when it is trusted (a news report is held on
// file, and the Auditor's check shows in its place).
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import { C, F, stdColor, tint } from '../lib/theme';
import { scopeLabel } from '../lib/data';
import type { RegDeal } from '../lib/data';
import { locale, useLang, useNationName, useT } from '../lib/lang';
import { Chip, Flag, StdChip } from './ui';
import { useAuth } from '../lib/auth';
import { needSignIn } from '../lib/actions';

const when = (d: RegDeal, loc: string) => {
  if (d.year && d.month) return new Date(Date.UTC(d.year, d.month - 1, 15)).toLocaleDateString(loc, { month: 'short', year: 'numeric' });
  return d.year ? String(d.year) : '';
};

export function RegisterCard({ d, iso2, tag, startOpen = false, noWrite = false }: { d: RegDeal; iso2?: string; tag?: string; startOpen?: boolean; noWrite?: boolean }) {
  const { session } = useAuth();
  const t = useT();
  const nn = useNationName();
  const { lang } = useLang();
  const [open, setOpen] = useState(startOpen);
  const std = d.standards?.[0];
  const col = stdColor(std, C.lagoon);
  const funders = (d.funders?.length ? d.funders : d.named_parties) ?? [];
  return (
    <Pressable onPress={() => setOpen(!open)} style={({ pressed }) => [st.card, pressed && { opacity: 0.94 }]}>
      <View style={[st.band, { backgroundColor: col }]} />
      <View style={[st.head, { backgroundColor: tint(col, 0.06) }]}>
        <View style={st.top}>
          {d.nation_slug ? (
            <Pressable onPress={() => router.push(`/nation/${d.nation_slug}`)} style={st.nation} hitSlop={6}>
              <Flag iso2={iso2} size={18} />
              <Text style={st.nationT} numberOfLines={1}>{nn(d.nation ?? d.nation_slug, iso2)}</Text>
            </Pressable>
          ) : (
            <View style={st.nation}>
              <Ionicons name="globe-outline" size={17} color={C.lagoon} />
              <Text style={st.nationT} numberOfLines={1}>{t(d.nation || scopeLabel(d.scope, d.region) || 'Global')}</Text>
            </View>
          )}
          {tag ? <Text style={st.tag}>{t(tag)}</Text> : null}
          <Text style={st.date}>{when(d, locale(lang))}</Text>
        </View>
        <Text style={st.title}>{d.deal}</Text>
        <View style={st.amountRow}>
          {d.amount ? <Text style={st.amount}>{d.amount}</Text> : null}
          {d.status ? <Text style={st.status}>{d.status}</Text> : null}
        </View>
        {d.verified_by ? (
          <View style={st.verified} accessibilityLabel={t('Verified by Perfect Nations Auditor')}>
            <Ionicons name="shield-checkmark" size={15} color={C.goldDeep} />
            <Text style={st.verifiedT}>{t('Verified by Perfect Nations Auditor')}</Text>
          </View>
        ) : null}
      </View>
      {funders.length ? <Text style={st.by} numberOfLines={open ? undefined : 1}>{funders.join(' · ')}</Text> : null}
      {d.standards?.length || d.enabler ? (
        <View style={st.chips}>
          {(d.standards ?? []).map((s) => <StdChip key={s} s={s} small />)}
          {d.enabler && d.enabler !== 'other' ? <Chip label={t(d.enabler[0].toUpperCase() + d.enabler.slice(1))} /> : null}
        </View>
      ) : null}
      {d.summary ? <Text style={st.sum} numberOfLines={open ? undefined : 2}>{d.summary}</Text> : null}
      {open ? (
        <View style={st.more}>
          {d.detail ? <Text style={st.detail}>{d.detail}</Text> : null}
          {d.note ? <Text style={st.note}>{d.note}</Text> : null}
          {d.sheet?.terms?.length ? (
            <View style={[st.ts, { borderColor: tint(col, 0.35) }]}>
              <Text style={[st.tsK, { color: col }]}>{t('The term sheet')}</Text>
              {d.sheet.terms.map(([k, v], i) => (
                <View key={i} style={[st.tsRow, i % 2 === 1 && { backgroundColor: tint(col, 0.05) }]}>
                  <Text style={[st.tsL, { color: col }]}>{t(k)}</Text>
                  <Text style={st.tsV}>{k === 'BASE standard' || k === 'BASE standards' || k === 'Status' ? v.split(', ').map((x) => t(x)).join(', ') : v}</Text>
                </View>
              ))}
              {d.sheet.unstated?.length ? <Text style={st.tsN}>{t('Not yet stated: {x}.', { x: d.sheet.unstated.map((u) => t(u)).join(', ') })}</Text> : null}
              <Text style={st.tsN}>
                {d.sheet.official ? t('From the institution’s own project record.') + ' ' : ''}
                {!d.url && d.url_held ? t('Reported in the news. Perfect Nations holds the report on file, and the Perfect Nations Auditor checks the deal against it.') + ' ' : ''}
                {t('Not an offer or investment advice.')}
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}
      <View style={st.bar}>
        <View style={st.act}>
          <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={C.earth} />
          <Text style={st.actT}>{t(open ? 'Less' : 'More')}</Text>
        </View>
        {noWrite ? null : (
          <Pressable style={[st.act, { marginLeft: 18 }]} hitSlop={8} onPress={() => { if (needSignIn(!!session)) return; router.push(`/reg/${encodeURIComponent(d.id)}?c=write`); }}>
            <Ionicons name="chatbubble-outline" size={18} color={C.earth} />
            <Text style={st.actT}>{t('Comment')}</Text>
          </Pressable>
        )}
        {d.url ? (
          <Pressable style={[st.act, { marginLeft: 'auto' }]} onPress={() => WebBrowser.openBrowserAsync(d.url!)} hitSlop={8}>
            <Ionicons name="open-outline" size={18} color={C.earth} />
            <Text style={st.actT}>{t('Source')}</Text>
          </Pressable>
        ) : null}
      </View>
    </Pressable>
  );
}

const st = StyleSheet.create({
  card: { backgroundColor: C.paper, borderRadius: 16, marginHorizontal: 12, marginTop: 10, overflow: 'hidden', borderWidth: 1, borderColor: C.line },
  band: { height: 4 },
  head: { paddingHorizontal: 14, paddingTop: 10, paddingBottom: 8 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  nation: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 },
  nationT: { fontFamily: F.head, fontSize: 14, letterSpacing: 0.8, textTransform: 'uppercase', color: C.terracotta, flexShrink: 1 },
  tag: { fontFamily: F.bodySemi, fontSize: 12, color: C.lagoon, backgroundColor: 'rgba(15,76,92,0.08)', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
  date: { marginLeft: 'auto', fontFamily: F.bodyMed, fontSize: 13.5, color: C.muted },
  title: { fontFamily: F.head, fontSize: 20, lineHeight: 23, color: C.earth, marginTop: 4 },
  amountRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4, flexWrap: 'wrap' },
  amount: { fontFamily: F.head, fontSize: 22, color: C.goldDeep },
  status: { fontFamily: F.bodySemi, fontSize: 13, color: C.earth, borderWidth: 1, borderColor: C.line, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 1 },
  verified: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 6 },
  verifiedT: { fontFamily: F.bodySemi, fontSize: 13.5, color: C.goldDeep, flexShrink: 1 },
  by: { fontFamily: F.bodyMed, fontSize: 14, color: C.muted, paddingHorizontal: 14, paddingTop: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingHorizontal: 14, paddingTop: 8 },
  sum: { fontFamily: F.body, fontSize: 15, lineHeight: 21, color: C.ink, paddingHorizontal: 14, paddingTop: 8 },
  more: { paddingHorizontal: 14, paddingTop: 6, gap: 6 },
  detail: { fontFamily: F.body, fontSize: 14, lineHeight: 19, color: C.muted },
  note: { fontFamily: F.body, fontSize: 14, lineHeight: 19, color: C.ink, fontStyle: 'italic' },
  bar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10, marginTop: 6, borderTopWidth: 1, borderColor: C.line },
  act: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  actT: { fontFamily: F.bodySemi, fontSize: 14.5, color: C.earth },
  ts: { marginTop: 6, borderWidth: 1, borderRadius: 12, overflow: 'hidden', backgroundColor: C.ivory },
  tsK: { fontFamily: F.head, fontSize: 12.5, letterSpacing: 1.4, textTransform: 'uppercase', paddingHorizontal: 10, paddingTop: 8, paddingBottom: 4 },
  tsRow: { flexDirection: 'row', gap: 10, paddingHorizontal: 10, paddingVertical: 6, borderTopWidth: 1, borderColor: C.line },
  tsL: { width: 108, fontFamily: F.head, fontSize: 12, letterSpacing: 1, textTransform: 'uppercase', paddingTop: 2 },
  tsV: { flex: 1, fontFamily: F.bodyMed, fontSize: 14.5, lineHeight: 19, color: C.ink },
  tsN: { fontFamily: F.body, fontStyle: 'italic', fontSize: 13, lineHeight: 17, color: C.muted, paddingHorizontal: 10, paddingVertical: 6, borderTopWidth: 1, borderColor: C.line },
});
