// The full deal: the Perfect Nations term sheet when there is one, the facts from the wire, Write a post, the nation's
// blueprint and follow buttons, and more deals in the same nation. Every figure carries the source it came from.
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import { C, F, stdColor, tint } from '../lib/theme';
import type { DealNote, Nation, NationLanguage, Wire } from '../lib/types';
import type { DealText } from '../lib/data';
import { locale, useDealType, useLang, useNationName, useT } from '../lib/lang';
import { Btn, Chip, Flag, Kicker, StdChip } from './ui';
import { NATION_NAMES } from '../lib/nationNames';
import { useAuth } from '../lib/auth';
import { goCoDesigner } from './TierRings';

// The view analyses this deal alone (Preeti Sinha, 16 Dec 2026: "don't mention another nation where it could be done.
// It would confuse the reader. Just analyze the current deal"): a sentence that names another nation where the deal
// could be repeated is left out, in English, French or Spanish. A section headed "Could it work elsewhere" too.
const CUE = /\b(could|would|might|may)\s+(also\s+)?(serve|work|suit|help|apply|be (used|repeated|copied|replicated))|\bsame (way|pairing|model|structure|approach|design)\b|\bnext\b|\bas well\b|pourrai(en)?t (servir|s.appliquer|convenir|aider)|m[eê]me (montage|mod[eè]le|fa[cç]on|mani[eè]re|sch[eé]ma)|podr[ií]a(n)? (servir|aplicarse|ayudar)|mism[oa] (modelo|esquema|forma|manera)/i;
const ELSEWHERE = /elsewhere|ailleurs|otros? lugar|otra parte/i;
const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Takes the citations of held sources out of a text: inside brackets, a part naming one goes; an empty bracket goes.
function scrub(text: unknown, names: string[]): any {
  if (typeof text !== 'string' || !names.length || text.indexOf('(') < 0) return text;
  return text.replace(/\s*\(([^()]*)\)/g, (_m, inner: string) => {
    const keep = inner.split(';').filter((x) => !names.some((n) => x.includes(n) && x.trim().length <= n.length + 24));
    return keep.length && keep.join('').trim() ? ` (${keep.join(';').trim()})` : '';
  });
}
export function scrubNote(n: Partial<DealNote> | null, names: string[] | null): Partial<DealNote> | null {
  if (!n || !names?.length) return n;
  const o: any = { ...n };
  for (const k of ['standfirst', 'caption', 'figure', 'view', 'advises', 'challenge', 'kick', 'title']) o[k] = scrub(o[k], names);
  for (const k of ['terms', 'figures']) if (Array.isArray(o[k])) o[k] = o[k].map((x: any) => (Array.isArray(x) && x.length > 1 ? [x[0], scrub(x[1], names), ...x.slice(2)] : x));
  if (Array.isArray(o.body)) o.body = o.body.map((x: any) => scrub(x, names));
  return o;
}

export function thisDealOnly(text: string | null | undefined, own: string[], all: string[]): string | null {
  if (!text) return null;
  const others = all.filter((n) => !own.includes(n)).sort((a, b) => b.length - a.length);
  const kept = text.split(/(?<=[.!?])\s+/).filter((sentence) => {
    let rest = sentence;
    for (const o of own) rest = rest.replace(new RegExp(`(^|[^\\p{L}])${esc(o)}(?=$|[^\\p{L}])`, 'gu'), '$1');
    const named = others.some((o) => new RegExp(`(^|[^\\p{L}])${esc(o)}(?=$|[^\\p{L}])`, 'u').test(rest));
    return !(named && CUE.test(sentence));
  });
  return kept.join(' ').trim() || text;
}

export const longDate = (iso?: string | null, loc = 'en-GB') =>
  iso ? new Date(iso + 'T12:00:00Z').toLocaleDateString(loc, { day: 'numeric', month: 'long', year: 'numeric' }) : '';

function Row({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <View style={st.row}>
      <Text style={st.rowK}>{k}</Text>
      <View style={{ flex: 1 }}>{typeof children === 'string' ? <Text style={st.rowV}>{children}</Text> : children}</View>
    </View>
  );
}

function SourceLink({ label, url }: { label: string; url?: string }) {
  return (
    <Pressable onPress={url ? () => WebBrowser.openBrowserAsync(url) : undefined} disabled={!url} style={st.srcRow} hitSlop={4}>
      <Ionicons name="link-outline" size={15} color={C.lagoon} style={{ marginTop: 2 }} />
      <Text style={[st.srcT, url ? { textDecorationLine: 'underline' } : null]}>{label}</Text>
    </Pressable>
  );
}

type Props = {
  w: Wire;
  note: DealNote | null;
  noteChecked: boolean;
  byName?: Map<string, Nation>;
  lang?: Map<string, NationLanguage>;
  moreDeals?: React.ReactNode;
  post?: React.ReactNode;
  text?: DealText;
};

export function DealSheet({ w, note: base, noteChecked, byName, lang, moreDeals, post, text }: Props) {
  const t = useT();
  const dt = useDealType();
  const nn = useNationName();
  const { lang: L } = useLang();
  const { session } = useAuth();
  // In French or Spanish, the term sheet's words come translated; figures and sources stay as published.
  // 19 Dec 2026: the names of held (untrusted) sources stay out of the translated words too.
  const tn = scrubNote((text?.note ?? null) as Partial<DealNote> | null, base?.held ?? null);
  const note: DealNote | null = base && tn ? { ...base, ...Object.fromEntries(Object.entries(tn).filter(([, v]) => v !== null && v !== undefined)) } as DealNote : base;
  const col = stdColor(w.standard ?? note?.standards?.[0], C.gold);
  // The nation this deal belongs to: the first with an open blueprint, or else the first listed.
  const known = (w.nations ?? []).map((n) => byName?.get(n)).filter((n): n is Nation => !!n);
  const home = known.find((n) => n.url) ?? known[0] ?? null;
  // Every nation's name in the three languages, and this deal's own nations.
  const allNames = [...(byName ? [...byName.keys()] : []), ...Object.values(NATION_NAMES).flat()];
  const ownNames = (w.nations ?? []).flatMap((n) => {
    const iso = byName?.get(n) ? lang?.get(byName.get(n)!.slug)?.iso2 : undefined;
    return [n, ...(iso && NATION_NAMES[iso.toUpperCase()] ? NATION_NAMES[iso.toUpperCase()] : [])];
  });
  const view = thisDealOnly(note?.view, ownNames, allNames);
  const advises = thisDealOnly(note?.advises, ownNames, allNames);
  const rawBody = Array.isArray(note?.body) ? note!.body : note?.body ? String(note.body).split(/\n\n+/) : [];
  let skip = false;
  const body = rawBody.filter((para) => {
    if (para.startsWith('## ')) skip = ELSEWHERE.test(para);
    return !skip;
  });
  return (
    <View>
      {note ? (
        <View style={[st.box, { borderColor: tint(col, 0.45) }]}>
          <View style={[st.boxBand, { backgroundColor: col }]} />
          <View style={st.pad}>
            <Kicker style={{ color: col === C.gold ? C.goldDeep : col }}>{t('The term sheet')}{note.kicker ? ` · ${note.kicker}` : ''}</Kicker>
            {/* The headline and the headline figure are in the deal card above, so the term sheet opens on its summary. */}
            {note.standfirst ? <Text style={st.lead}>{note.standfirst}</Text> : null}
          </View>

          {note.terms?.length ? (
            <View style={st.terms}>
              {note.terms.map(([k, v], i) => (
                <View key={i} style={[st.term, i % 2 === 1 && { backgroundColor: tint(col, 0.05) }]}>
                  <Text style={[st.termK, { color: col === C.gold ? C.goldDeep : col }]}>{k}</Text>
                  <Text style={st.termV}>{v}</Text>
                </View>
              ))}
            </View>
          ) : null}

          {note.figures?.length ? (
            <View style={st.figs}>
              {note.figures.map(([v, l], i) => (
                <View key={i} style={st.figBox}>
                  <Text style={st.figsV}>{v}</Text>
                  <Text style={st.figsL}>{l}</Text>
                </View>
              ))}
            </View>
          ) : null}

          {note.challenge ? (
            <View style={st.pad}><Kicker>{t('The challenge')}</Kicker><Text style={st.p}>{note.challenge}</Text></View>
          ) : null}

          {body.length ? (
            <View style={st.pad}>
              {body.map((para, i) =>
                para.startsWith('## ') ? <Text key={i} style={st.sub}>{para.slice(3)}</Text> : <Text key={i} style={st.p}>{para}</Text>,
              )}
            </View>
          ) : null}

          {note.unstated?.length ? (
            <View style={st.pad}>
              <Kicker>{t('Not stated in the sources')}</Kicker>
              <View style={st.chips}>{note.unstated.map((u) => <Chip key={u} label={u} />)}</View>
            </View>
          ) : null}

          {view || advises ? (
            <View style={st.view}>
              <Text style={st.viewK}>{t(advises ? 'What Perfect Nations advises' : 'The Perfect Nations view')}</Text>
              <Text style={st.viewT}>{advises ?? view}</Text>
              {advises && view ? <Text style={[st.viewT, { marginTop: 8 }]}>{view}</Text> : null}
              {note.kick ? <Text style={st.kick}>{note.kick}</Text> : null}
              {base?.view_locked ? (
                <View style={st.lock}>
                  <Ionicons name="lock-closed" size={16} color={C.gold} />
                  <Text style={st.lockT}>{t('The full Perfect Nations view is for Co-Designers.')}</Text>
                  <Pressable onPress={() => goCoDesigner(!!session)} style={st.lockB} hitSlop={6}>
                    <Text style={st.lockBT}>{t(session ? 'Ask to become a Co-Designer' : 'Join, then ask')}</Text>
                  </Pressable>
                </View>
              ) : null}
            </View>
          ) : null}

          {note.sources?.length || note.sources_held ? (
            <View style={st.pad}>
              <Kicker>{t('Sources')}</Kicker>
              {(note.sources ?? []).map((s, i) => <SourceLink key={i} label={s.label ?? s.text ?? s.url ?? ''} url={s.url} />)}
              {note.sources_held ? <Text style={st.held}>{t(note.sources?.length ? 'And news reports held on file by Perfect Nations.' : 'News reports, held on file by Perfect Nations for checking.')}</Text> : null}
            </View>
          ) : null}
        </View>
      ) : noteChecked && w.terms?.length ? (
        <View style={[st.box, { borderColor: tint(col, 0.45) }]}>
          <View style={[st.boxBand, { backgroundColor: col }]} />
          <View style={st.pad}>
            <Kicker style={{ color: col === C.gold ? C.goldDeep : col }}>{t('The term sheet')}</Kicker>
          </View>
          <View style={st.terms}>
            {w.terms.map(([k, v], i) => (
              <View key={i} style={[st.term, i % 2 === 1 && { backgroundColor: tint(col, 0.05) }]}>
                <Text style={[st.termK, { color: col === C.gold ? C.goldDeep : col }]}>{t(k)}</Text>
                <Text style={st.termV}>{k === 'Instrument' ? dt(v, text?.deal_type) : k === 'BASE standard' || k === 'Region' ? t(v) : v}</Text>
              </View>
            ))}
          </View>
          <View style={st.pad}>
            {w.unstated?.length ? <Text style={st.held}>{t('Not yet stated: {x}.', { x: w.unstated.map((u) => t(u)).join(', ') })}</Text> : null}
            <Text style={st.held}>{t('Set out by Perfect Nations from the facts of the deal. Not an offer or investment advice. Perfect Nations is not a party to this deal.')}</Text>
          </View>
        </View>
      ) : null}

      <View style={[st.box, st.pad]}>
        <Kicker>{t('The facts')}</Kicker>
        <Row k={t('Instrument')}>{dt(w.deal_type, text?.deal_type)}</Row>
        {w.standard ? <Row k={t('BASE standard')}><View style={{ flexDirection: 'row' }}><StdChip s={w.standard} small /></View></Row> : null}
        {w.agency ? <Row k={t('Announced by')}>{w.agency}</Row> : null}
        {w.place ? <Row k={t('Where')}>{w.place}</Row> : null}
        {w.nations?.length ? (
          <Row k={t(w.nations.length > 1 ? 'Nations' : 'Nation')}>
            <View style={st.chips}>
              {w.nations.map((n) => {
                const nat = byName?.get(n);
                const iso2 = nat ? lang?.get(nat.slug)?.iso2 : undefined;
                return <Chip key={n} label={nn(n, iso2)} left={<Flag iso2={iso2} size={16} />} onPress={nat ? () => router.push(`/nation/${nat.slug}`) : undefined} />;
              })}
            </View>
          </Row>
        ) : null}
        {w.region ? <Row k={t('Region')}>{t(w.region)}</Row> : null}
        {w.capital ? <Row k={t('Capital')}>{t(w.capital === 'private' ? 'Private capital' : 'Public capital')}</Row> : null}
        {w.sovereign ? <Row k={t('Nation-led')}>{t('The nation raised or committed this money itself, for development.')}</Row> : null}
        {w.arrangers?.length ? (
          <Row k={t('Arranged by')}>
            <Text style={st.rowV}>{w.arrangers.join(', ')}</Text>
            {w.arrangers_source ? <SourceLink label={t('Where the arrangers are named')} url={w.arrangers_source} /> : null}
          </Row>
        ) : null}
        {w.url ? (
          <>
            <Row k={t('Source')}>{`${w.source ?? t('A trusted source')}${w.parties?.length ? `, ${t('by {x}', { x: w.parties.join(', ') })}` : ''}, ${longDate(w.published_on, locale(L))}`}</Row>
            <Btn small kind="line" label={t('Open the source: {x}', { x: w.source ?? t('the source') })} onPress={() => WebBrowser.openBrowserAsync(w.url!)} style={{ alignSelf: 'flex-start', marginTop: 10 }} />
          </>
        ) : (
          <Row k={t('Checked')}>
            {w.verified?.on
              ? t('Verified by Perfect Nations Auditor on {d}, against the report of the deal, which Perfect Nations holds on file.', { d: longDate(w.verified.on, locale(L)) })
              : t('Announced {d}. Reported in the news: Perfect Nations holds the report on file, and the Perfect Nations Auditor checks the deal against it.', { d: longDate(w.published_on, locale(L)) })}
          </Row>
        )}
      </View>

      {post ? <View style={st.postRow}>{post}</View> : null}

      {home ? (
        <View style={st.nationRow}>
          {home.url ? <Btn small label={t('Open the {x} blueprint', { x: nn(home.name, lang?.get(home.slug)?.iso2) })} onPress={() => router.push(`/blueprint/${home.slug}`)} /> : null}
          <Btn small kind="line" label={t('Follow {x}', { x: nn(home.name, lang?.get(home.slug)?.iso2) })} onPress={() => router.push(`/nation/${home.slug}`)} />
        </View>
      ) : null}

      {moreDeals}
    </View>
  );
}

const st = StyleSheet.create({
  box: { marginHorizontal: 12, marginTop: 12, borderRadius: 16, backgroundColor: C.paper, borderWidth: 1, borderColor: C.line, overflow: 'hidden' },
  boxBand: { height: 6 },
  pad: { padding: 14, gap: 4 },
  lead: { fontFamily: F.bodyMed, fontSize: 16, lineHeight: 22, color: C.ink, marginTop: 6 },
  terms: { borderTopWidth: 1, borderColor: C.line },
  term: { paddingHorizontal: 14, paddingVertical: 9, borderBottomWidth: 1, borderColor: C.line },
  termK: { fontFamily: F.head, fontSize: 12.5, letterSpacing: 1.2, textTransform: 'uppercase' },
  termV: { fontFamily: F.body, fontSize: 15, lineHeight: 20, color: C.ink, marginTop: 2 },
  figs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, padding: 14, paddingBottom: 0 },
  figBox: { width: '48%', flexGrow: 1, padding: 10, borderRadius: 12, backgroundColor: 'rgba(227,194,88,0.14)' },
  figsV: { fontFamily: F.head, fontSize: 24, color: C.goldDeep },
  figsL: { fontFamily: F.body, fontSize: 13, lineHeight: 17, color: C.ink },
  sub: { fontFamily: F.head, fontSize: 19, color: C.earth, marginTop: 10 },
  p: { fontFamily: F.body, fontSize: 15, lineHeight: 21, color: C.ink, marginTop: 4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  postRow: { marginHorizontal: 12, marginTop: 16 },
  nationRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginHorizontal: 12, marginTop: 10 },
  view: { margin: 12, marginTop: 4, padding: 14, borderRadius: 14, backgroundColor: C.earth },
  viewK: { fontFamily: F.head, fontSize: 12.5, letterSpacing: 1.4, textTransform: 'uppercase', color: C.gold },
  viewT: { fontFamily: F.body, fontSize: 15.5, lineHeight: 22, color: C.ivory, marginTop: 6 },
  kick: { fontFamily: F.headSemi, fontSize: 18, color: C.gold, marginTop: 10 },
  row: { flexDirection: 'row', gap: 10, paddingVertical: 7, borderBottomWidth: 1, borderColor: C.line },
  rowK: { width: 104, fontFamily: F.head, fontSize: 12.5, letterSpacing: 1.1, textTransform: 'uppercase', color: C.terracotta, paddingTop: 3 },
  rowV: { fontFamily: F.bodyMed, fontSize: 15, lineHeight: 20, color: C.ink },
  srcRow: { flexDirection: 'row', gap: 6, marginTop: 6 },
  lock: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderColor: 'rgba(227,194,88,0.35)' },
  lockT: { flex: 1, minWidth: 180, fontFamily: F.bodySemi, fontSize: 14.5, lineHeight: 19, color: C.ivory },
  lockB: { paddingHorizontal: 12, minHeight: 34, borderRadius: 17, backgroundColor: C.gold, justifyContent: 'center' },
  lockBT: { fontFamily: F.head, fontSize: 13.5, letterSpacing: 0.8, textTransform: 'uppercase', color: C.depth },
  held: { fontFamily: F.body, fontStyle: 'italic', fontSize: 13.5, lineHeight: 18, color: C.muted, marginTop: 6 },
  srcT: { flex: 1, fontFamily: F.body, fontSize: 13.5, lineHeight: 18, color: C.lagoon },
});
