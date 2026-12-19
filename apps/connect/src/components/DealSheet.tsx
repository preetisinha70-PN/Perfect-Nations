// The full deal: the Perfect Nations term sheet (the Deal Note's, else the one written from the facts of the deal),
// the facts, where the nation stands, and more deals in the same nation. 19 Dec 2026: only a trusted source is named
// and linked; a news report is held on file, and the Perfect Nations Auditor's check is shown in its place.
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import { C, F, stdColor, tint } from '../lib/theme';
import type { DealNote, Nation, NationLanguage, Wire } from '../lib/types';
import { Btn, Chip, Flag, Kicker, StdChip } from './ui';

export const longDate = (iso?: string | null) =>
  iso ? new Date(iso + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '';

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
};

export function DealSheet({ w, note, noteChecked, byName, lang, moreDeals }: Props) {
  const col = stdColor(w.standard ?? note?.standards?.[0], C.gold);
  const home = (w.nations ?? []).map((n) => byName?.get(n)).find((n) => n?.gap_text) ?? null;
  const body = Array.isArray(note?.body) ? note!.body : note?.body ? String(note.body).split(/\n\n+/) : [];
  return (
    <View>
      {note ? (
        <View style={[st.box, { borderColor: tint(col, 0.45) }]}>
          <View style={[st.boxBand, { backgroundColor: col }]} />
          <View style={st.pad}>
            <Kicker style={{ color: col === C.gold ? C.goldDeep : col }}>The term sheet{note.kicker ? ` · ${note.kicker}` : ''}</Kicker>
            <Text style={st.h}>{note.title}</Text>
            {note.figure ? (
              <View style={st.fig}>
                <Text style={st.figV}>{note.figure}</Text>
                {note.caption ? <Text style={st.figC}>{note.caption}</Text> : null}
              </View>
            ) : null}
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
            <View style={st.pad}><Kicker>The challenge</Kicker><Text style={st.p}>{note.challenge}</Text></View>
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
              <Kicker>Not stated in the sources</Kicker>
              <View style={st.chips}>{note.unstated.map((u) => <Chip key={u} label={u} />)}</View>
            </View>
          ) : null}

          {note.view || note.advises ? (
            <View style={st.view}>
              <Text style={st.viewK}>{note.advises ? 'What Perfect Nations advises' : 'The Perfect Nations view'}</Text>
              <Text style={st.viewT}>{note.advises ?? note.view}</Text>
              {note.advises && note.view ? <Text style={[st.viewT, { marginTop: 8 }]}>{note.view}</Text> : null}
              {note.kick ? <Text style={st.kick}>{note.kick}</Text> : null}
            </View>
          ) : null}

          {note.sources?.length || note.sources_held ? (
            <View style={st.pad}>
              <Kicker>Sources</Kicker>
              {(note.sources ?? []).map((s, i) => <SourceLink key={i} label={s.label ?? s.text ?? s.url ?? ''} url={s.url} />)}
              {note.sources_held ? <Text style={st.held}>{note.sources?.length ? 'And news reports held on file by Perfect Nations.' : 'News reports, held on file by Perfect Nations for checking.'}</Text> : null}
            </View>
          ) : null}
        </View>
      ) : noteChecked && w.terms?.length ? (
        <View style={[st.box, { borderColor: tint(col, 0.45) }]}>
          <View style={[st.boxBand, { backgroundColor: col }]} />
          <View style={st.pad}>
            <Kicker style={{ color: col === C.gold ? C.goldDeep : col }}>The term sheet</Kicker>
            <Text style={st.h}>{w.title}</Text>
            {w.figure ? <View style={st.fig}><Text style={st.figV}>{w.figure}</Text><Text style={st.figC}>{w.deal_type}{w.place ? `, ${w.place}` : ''}</Text></View> : null}
          </View>
          <View style={st.terms}>
            {w.terms.map(([k, v], i) => (
              <View key={i} style={[st.term, i % 2 === 1 && { backgroundColor: tint(col, 0.05) }]}>
                <Text style={[st.termK, { color: col === C.gold ? C.goldDeep : col }]}>{k}</Text>
                <Text style={st.termV}>{v}</Text>
              </View>
            ))}
          </View>
          <View style={st.pad}>
            {w.unstated?.length ? <Text style={st.held}>Not yet stated: {w.unstated.join(', ')}.</Text> : null}
            <Text style={st.held}>Set out by Perfect Nations from the facts of the deal. Not an offer or investment advice. Perfect Nations is not a party to this deal.</Text>
          </View>
        </View>
      ) : null}

      <View style={[st.box, st.pad]}>
        <Kicker>The facts</Kicker>
        <Row k="Instrument">{w.deal_type}</Row>
        {w.standard ? <Row k="BASE standard"><View style={{ flexDirection: 'row' }}><StdChip s={w.standard} small /></View></Row> : null}
        {w.agency ? <Row k="Announced by">{w.agency}</Row> : null}
        {w.place ? <Row k="Where">{w.place}</Row> : null}
        {w.nations?.length ? (
          <Row k={w.nations.length > 1 ? 'Nations' : 'Nation'}>
            <View style={st.chips}>
              {w.nations.map((n) => {
                const nat = byName?.get(n);
                return <Chip key={n} label={n} left={<Flag iso2={nat ? lang?.get(nat.slug)?.iso2 : undefined} size={16} />} onPress={nat ? () => router.push(`/nation/${nat.slug}`) : undefined} />;
              })}
            </View>
          </Row>
        ) : null}
        {w.region ? <Row k="Region">{w.region}</Row> : null}
        {w.capital ? <Row k="Capital">{w.capital === 'private' ? 'Private capital' : 'Public capital'}</Row> : null}
        {w.sovereign ? <Row k="Nation-led">The nation raised or committed this money itself, for development.</Row> : null}
        {w.arrangers?.length ? (
          <Row k="Arranged by">
            <Text style={st.rowV}>{w.arrangers.join(', ')}</Text>
            {w.arrangers_source ? <SourceLink label="Where the arrangers are named" url={w.arrangers_source} /> : null}
          </Row>
        ) : null}
        {w.url ? (
          <>
            <Row k="Source">{`${w.source ?? 'A trusted source'}${w.parties?.length ? `, by ${w.parties.join(', ')}` : ''}, ${longDate(w.published_on)}`}</Row>
            <Btn small kind="line" label={`Open the source: ${w.source ?? 'the source'}`} onPress={() => WebBrowser.openBrowserAsync(w.url!)} style={{ alignSelf: 'flex-start', marginTop: 10 }} />
          </>
        ) : (
          <Row k="Checked">
            {w.verified?.on
              ? `Verified by ${w.verified.by || 'Perfect Nations Auditor'} on ${longDate(w.verified.on)}, against the report of the deal, which Perfect Nations holds on file.`
              : `Announced ${longDate(w.published_on)}. Reported in the news: Perfect Nations holds the report on file, and the Perfect Nations Auditor checks the deal against it.`}
          </Row>
        )}
      </View>

      {home ? (
        <View style={[st.box, st.pad, { borderLeftWidth: 4, borderLeftColor: stdColor(home.weakest_standard, C.terracotta) }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Flag iso2={lang?.get(home.slug)?.iso2} size={22} />
            <Kicker>Where {home.name} stands</Kicker>
          </View>
          <Text style={st.p}>Furthest from reach{home.weakest_standard ? ':' : ''}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4 }}>
            {home.weakest_standard ? <StdChip s={home.weakest_standard} /> : null}
            {home.gap ? <Text style={[st.figV, { color: stdColor(home.weakest_standard, C.terracotta) }]}>{home.gap}</Text> : null}
          </View>
          <Text style={st.p}>{home.gap_text}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
            <Btn small label={`Open the ${home.name} blueprint`} onPress={() => router.push(`/blueprint/${home.slug}`)} />
            <Btn small kind="line" label={`Follow ${home.name}`} onPress={() => router.push(`/nation/${home.slug}`)} />
          </View>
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
  h: { fontFamily: F.head, fontSize: 24, lineHeight: 27, color: C.earth, marginTop: 2 },
  fig: { marginTop: 10, paddingLeft: 10, borderLeftWidth: 3, borderColor: C.gold },
  figV: { fontFamily: F.head, fontSize: 32, lineHeight: 34, color: C.goldDeep },
  figC: { fontFamily: F.bodyMed, fontSize: 14, color: C.ink },
  lead: { fontFamily: F.bodyMed, fontSize: 16, lineHeight: 22, color: C.ink, marginTop: 10 },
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
  view: { margin: 12, marginTop: 4, padding: 14, borderRadius: 14, backgroundColor: C.earth },
  viewK: { fontFamily: F.head, fontSize: 12.5, letterSpacing: 1.4, textTransform: 'uppercase', color: C.gold },
  viewT: { fontFamily: F.body, fontSize: 15.5, lineHeight: 22, color: C.ivory, marginTop: 6 },
  kick: { fontFamily: F.headSemi, fontSize: 18, color: C.gold, marginTop: 10 },
  row: { flexDirection: 'row', gap: 10, paddingVertical: 7, borderBottomWidth: 1, borderColor: C.line },
  rowK: { width: 104, fontFamily: F.head, fontSize: 12.5, letterSpacing: 1.1, textTransform: 'uppercase', color: C.terracotta, paddingTop: 3 },
  rowV: { fontFamily: F.bodyMed, fontSize: 15, lineHeight: 20, color: C.ink },
  srcRow: { flexDirection: 'row', gap: 6, marginTop: 6 },
  held: { fontFamily: F.body, fontStyle: 'italic', fontSize: 13.5, lineHeight: 18, color: C.muted, marginTop: 6 },
  srcT: { flex: 1, fontFamily: F.body, fontSize: 13.5, lineHeight: 18, color: C.lagoon },
});
