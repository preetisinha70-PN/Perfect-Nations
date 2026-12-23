// Tell me about my nation's asset: a question about one asset of a nation with three choices, one of them right. After
// the tap the right choice turns green, the fact and its source appear, and so does the share of members who chose each
// answer. One answer each, and it is final. Preeti Sinha, President and CEO, 22 Dec 2026: "tell me about my nation's
// asset ... just a question about a country's assets with 3 multiple choice answers".
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C, F, tint } from '../lib/theme';
import { supabase } from '../lib/supabase';
import { needSignIn, notice } from '../lib/actions';
import { translateTexts } from '../lib/data';
import type { Post, QuizResult } from '../lib/types';

export const QUIZ_NAME = 'Tell me about my nation\u2019s asset';
const LETTER = ['A', 'B', 'C'];
// The quiz's own words, translated with the rest of a nation's page (and listed in pn-translate, which readies them).
export const QUIZ_WORDS = [QUIZ_NAME, 'You are right.', 'Not this time.', 'See the source', 'Be the first to answer', 'Tap your answer', 'Answers', 'Add a comment', 'Tell us more about this asset'];
// On a nation's page read in the nation's language: that language, and the page's translated words.
export type QuizLang = { lang: string; t: (s: string) => string };

export function Quiz({ p, meId, local }: { p: Post; meId?: string; local?: QuizLang }) {
  const [r, setR] = useState<QuizResult | null>(p.quiz ?? null);
  const [picked, setPicked] = useState<string | null>(null);
  useEffect(() => { setR(p.quiz ?? null); }, [p.quiz]);
  // The choices, and the fact once it shows, in the nation's language; English until they arrive.
  const [said, setSaid] = useState<Record<string, string>>({});
  const lang = local?.lang;
  useEffect(() => {
    if (!lang || !r) return;
    let alive = true;
    const texts = [...r.options.map((o) => o.label), ...(r.fact ? [r.fact] : [])];
    translateTexts(lang, texts, p.body).then(({ out }) => { if (alive) setSaid(Object.fromEntries(texts.map((x, i) => [x, out[i] ?? x]))); }).catch(() => {});
    return () => { alive = false; };
  }, [lang, r?.post_id, r?.fact]);
  const say = (x: string) => (lang ? said[x] ?? x : x);
  const t = (x: string) => local?.t(x) ?? x;
  if (!r) return null;
  const done = !!r.my_option && !!r.right_option;
  const right = done && r.my_option === r.right_option;

  const answer = async (id: string) => {
    if (needSignIn(!!meId) || done || picked) return;
    setPicked(id);
    const { error } = await supabase.from('poll_votes').insert({ post_id: p.id, member_id: meId, option_id: id });
    // Already answered on another device: show that answer.
    if (error && error.code !== '23505') { setPicked(null); return notice('Your answer was not counted', error.message); }
    const { data } = await supabase.rpc('quiz_results', { ids: [p.id] });
    const fresh = (data as QuizResult[] | null)?.[0];
    if (fresh) setR(fresh);
    setPicked(null);
  };

  return (
    <View style={st.box}>
      {r.options.map((o, i) => (
        <Choice key={o.id} letter={LETTER[i] ?? ''} label={say(o.label)} share={r.total ? o.votes / r.total : 0} done={done}
          right={done && o.id === r.right_option} mine={o.id === r.my_option || o.id === picked} onPress={() => answer(o.id)} />
      ))}
      {done ? (
        <View style={st.fact}>
          <Text style={[st.verdict, { color: right ? C.verified : C.terracotta }]}>{t(right ? 'You are right.' : 'Not this time.')}</Text>
          {r.fact ? <Text style={st.factT}>{say(r.fact)}</Text> : null}
          {r.source_url ? <Text style={st.src} accessibilityRole="link" onPress={() => Linking.openURL(r.source_url!)}>{t('See the source')}</Text> : null}
        </View>
      ) : null}
      <Text style={st.foot}>{!r.total ? t('Be the first to answer') : lang ? `${t('Answers')}: ${r.total.toLocaleString('en-US')}` : `${r.total.toLocaleString('en-US')} ${r.total === 1 ? 'Co-Designer has' : 'Co-Designers have'} answered`}{done ? '' : ` · ${t('Tap your answer')}`}</Text>
    </View>
  );
}

function Choice({ letter, label, share, done, right, mine, onPress }: { letter: string; label: string; share: number; done: boolean; right: boolean; mine: boolean; onPress: () => void }) {
  const fill = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(fill, { toValue: done ? share : 0, duration: 650, useNativeDriver: false }).start(); }, [done, share]);
  const width = fill.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });
  const wrong = done && mine && !right;
  const edge = right ? C.verified : wrong ? C.terracotta : mine ? C.gold : C.line;
  return (
    <Pressable onPress={onPress} disabled={done} style={[st.opt, { borderColor: edge }]} accessibilityRole="button" accessibilityState={{ selected: mine, disabled: done }}
      accessibilityLabel={`${letter}. ${label}${right ? ', the right answer' : wrong ? ', your answer' : ''}`}>
      <Animated.View style={[st.bar, { width, backgroundColor: tint(right ? C.verified : wrong ? C.terracotta : C.gold, 0.18) }]} />
      <View style={st.row}>
        {right || wrong ? <Ionicons name={right ? 'checkmark-circle' : 'close-circle'} size={26} color={edge} />
          : <View style={[st.letter, mine && { backgroundColor: C.gold }]}><Text style={st.letterT}>{letter}</Text></View>}
        <Text style={[st.label, (right || mine) && { fontFamily: F.bodySemi }]}>{label}</Text>
        {done ? <Text style={st.pct}>{Math.round(share * 100)}%</Text> : null}
      </View>
    </Pressable>
  );
}

const st = StyleSheet.create({
  box: { paddingHorizontal: 14, paddingTop: 12, gap: 8 },
  opt: { minHeight: 48, borderRadius: 14, borderWidth: 1.5, backgroundColor: C.ivory, overflow: 'hidden', justifyContent: 'center' },
  bar: { position: 'absolute', left: 0, top: 0, bottom: 0 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 11, paddingVertical: 9 },
  letter: { width: 26, height: 26, borderRadius: 13, borderWidth: 1.5, borderColor: C.gold, alignItems: 'center', justifyContent: 'center' },
  letterT: { fontFamily: F.head, fontSize: 14, color: C.earth },
  label: { flex: 1, fontFamily: F.bodyMed, fontSize: 16, lineHeight: 21, color: C.ink },
  pct: { fontFamily: F.head, fontSize: 16, color: C.earth },
  fact: { padding: 12, borderRadius: 14, backgroundColor: tint(C.gold, 0.16), gap: 3 },
  verdict: { fontFamily: F.head, fontSize: 18 },
  factT: { fontFamily: F.body, fontSize: 15.5, lineHeight: 21, color: C.ink },
  src: { fontFamily: F.bodySemi, fontSize: 14, color: C.earth, textDecorationLine: 'underline', marginTop: 2 },
  foot: { fontFamily: F.body, fontSize: 13, color: C.muted },
});
