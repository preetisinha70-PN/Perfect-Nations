// A poll in a post: multiple choice (gold bars fill in after a vote), hot or cold, or a percentage (a scale the
// member taps or drags). Results show once the member has voted, or to the member who asked. Each member votes once
// and may change the vote; only totals are ever shown, so how one member voted stays private.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C, F, tint } from '../lib/theme';
import { supabase } from '../lib/supabase';
import { needSignIn, notice } from '../lib/actions';
import type { PollResult, Post } from '../lib/types';

// Cold to hot, in five steps.
const HEAT = ['#1F6FA3', '#5E9BB8', '#C8A75A', '#D9772E', '#B0382A'];

export function Poll({ p, meId }: { p: Post; meId?: string }) {
  const [r, setR] = useState<PollResult | null>(p.poll ?? null);
  useEffect(() => { setR(p.poll ?? null); }, [p.poll]);
  if (!r) return null;
  const mine = meId === p.author_id;
  const voted = r.style === 'choice' ? !!r.my_option : r.my_value !== null && r.my_value !== undefined;
  const show = voted || mine;

  const vote = async (choice: { option?: string; value?: number }) => {
    if (needSignIn(!!meId)) return;
    const before = r;
    // Show the new totals at once; the database confirms.
    const next: PollResult = { ...r };
    if (r.style === 'choice' && choice.option) {
      next.options = r.options.map((o) => ({ ...o, votes: o.votes + (o.id === choice.option ? 1 : 0) - (o.id === r.my_option ? 1 : 0) }));
      next.total = r.total + (r.my_option ? 0 : 1);
      next.my_option = choice.option;
    } else if (choice.value !== undefined) {
      const had = r.my_value !== null && r.my_value !== undefined;
      const n = r.total + (had ? 0 : 1);
      const sum = (r.average ?? 0) * r.total - (had ? r.my_value! : 0) + choice.value;
      next.total = n;
      next.average = n ? Math.round(sum / n) : null;
      const bands = [...(r.bands ?? [0, 0, 0, 0, 0])];
      if (had) bands[Math.min(4, Math.floor(r.my_value! / 20))] = Math.max(0, bands[Math.min(4, Math.floor(r.my_value! / 20))] - 1);
      bands[Math.min(4, Math.floor(choice.value / 20))] += 1;
      next.bands = bands;
      next.my_value = choice.value;
    }
    setR(next);
    const row = { post_id: p.id, member_id: meId, option_id: choice.option ?? null, value: choice.value ?? null };
    const { error } = await supabase.from('poll_votes').upsert(row, { onConflict: 'post_id,member_id' });
    if (error) { setR(before); notice('Your vote was not counted', error.message); return; }
    const { data } = await supabase.rpc('poll_results', { ids: [p.id] });
    const fresh = (data as PollResult[] | null)?.[0];
    if (fresh) setR(fresh);
  };

  return (
    <View style={st.box}>
      {r.style === 'choice' ? (
        <View style={{ gap: 8 }}>
          {r.options.map((o) => <Choice key={o.id} label={o.label} share={r.total ? o.votes / r.total : 0} mine={o.id === r.my_option} show={show} onPress={() => vote({ option: o.id })} />)}
        </View>
      ) : (
        <Scale style={r.style} r={r} show={show} onPick={(v) => vote({ value: v })} />
      )}
      <Text style={st.foot}>
        {r.total ? `${r.total.toLocaleString('en-US')} ${r.total === 1 ? 'vote' : 'votes'}` : 'No votes yet'}
        {voted ? ' · Tap again to change your vote' : show ? '' : r.style === 'choice' ? ' · Vote to see the results' : ' · Tap the scale to vote'}
      </Text>
    </View>
  );
}

function Choice({ label, share, mine, show, onPress }: { label: string; share: number; mine: boolean; show: boolean; onPress: () => void }) {
  const fill = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(fill, { toValue: show ? share : 0, duration: 650, useNativeDriver: false }).start();
  }, [show, share]);
  const width = fill.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });
  return (
    <Pressable onPress={onPress} style={[st.opt, mine && st.optMine]} accessibilityRole="button" accessibilityState={{ selected: mine }}>
      <Animated.View style={[st.bar, { width, backgroundColor: mine ? tint(C.gold, 0.55) : tint(C.gold, 0.22) }]} />
      <View style={st.optRow}>
        {mine ? <Ionicons name="checkmark-circle" size={18} color={C.goldDeep} /> : !show ? <View style={st.dot} /> : null}
        <Text style={[st.optT, mine && { fontFamily: F.bodySemi }]} numberOfLines={2}>{label}</Text>
        {show ? <Text style={st.pct}>{Math.round(share * 100)}%</Text> : null}
      </View>
    </Pressable>
  );
}

// Hot or cold, or a percentage: tap or drag along the scale, then let go to vote.
function Scale({ style, r, show, onPick }: { style: 'hotcold' | 'percent' | 'choice'; r: PollResult; show: boolean; onPick: (v: number) => void }) {
  const [w, setW] = useState(0);
  const [drag, setDrag] = useState<number | null>(null);
  const at = (x: number) => Math.max(0, Math.min(100, Math.round((x / Math.max(1, w)) * 100)));
  const mineV = drag ?? r.my_value;
  const heat = style === 'hotcold';
  const words = (v: number) => (heat ? (v < 20 ? 'Ice cold' : v < 40 ? 'Cool' : v < 60 ? 'Warm' : v < 80 ? 'Hot' : 'On fire') : `${v}%`);
  const maxBand = Math.max(1, ...(r.bands ?? [0]));
  return (
    <View>
      <View style={st.ends}>
        <Text style={[st.end, heat && { color: HEAT[0] }]}>{heat ? '❄ Cold' : '0%'}</Text>
        {mineV !== null && mineV !== undefined ? <Text style={st.yours}>{drag !== null ? words(drag) : `Your answer: ${words(mineV)}`}</Text> : null}
        <Text style={[st.end, heat && { color: HEAT[4] }]}>{heat ? 'Hot 🔥' : '100%'}</Text>
      </View>
      <View
        onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderTerminationRequest={() => false}
        onResponderGrant={(e) => setDrag(at(e.nativeEvent.locationX))}
        onResponderMove={(e) => setDrag(at(e.nativeEvent.locationX))}
        onResponderRelease={(e) => { const v = at(e.nativeEvent.locationX); setDrag(null); onPick(v); }}
        style={st.track}
        accessibilityRole="adjustable"
        accessibilityLabel={heat ? 'From cold to hot' : 'From 0 to 100 percent'}>
        {/* The colours sit under the finger without catching it, so the position read is always along the whole scale. */}
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, { flexDirection: 'row' }]}>
          {heat ? HEAT.map((c, i) => <View key={i} style={{ flex: 1, backgroundColor: c }} />)
            : <View style={{ flex: 1, backgroundColor: tint(C.earth, 0.12) }}><View style={{ width: `${mineV ?? 0}%`, height: '100%', backgroundColor: tint(C.gold, 0.7) }} /></View>}
        </View>
        {show && r.average !== null && r.average !== undefined ? (
          <View pointerEvents="none" style={[st.avg, { left: `${r.average}%` }]}><View style={st.avgLine} /></View>
        ) : null}
        {mineV !== null && mineV !== undefined ? <View pointerEvents="none" style={[st.thumb, { left: `${mineV}%` }]} /> : null}
      </View>
      {show && r.total ? (
        <View style={st.result}>
          <View style={st.bands}>
            {(r.bands ?? []).map((b, i) => (
              <View key={i} style={st.bandCol}>
                <View style={[st.band, { height: 4 + 30 * (b / maxBand), backgroundColor: heat ? HEAT[i] : tint(C.gold, 0.35 + i * 0.13) }]} />
              </View>
            ))}
          </View>
          <Text style={st.avgT}>The community: <Text style={{ fontFamily: F.head, color: C.goldDeep }}>{r.average !== null ? words(Number(r.average)) : '-'}</Text>{heat && r.average !== null ? ` (${r.average} of 100)` : ''}</Text>
        </View>
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  box: { marginHorizontal: 14, marginTop: 12, padding: 12, borderRadius: 16, backgroundColor: C.ivory, borderWidth: 1, borderColor: tint(C.gold, 0.6), gap: 10 },
  opt: { minHeight: 46, borderRadius: 12, borderWidth: 1.5, borderColor: C.line, backgroundColor: C.paper, overflow: 'hidden', justifyContent: 'center' },
  optMine: { borderColor: C.gold },
  bar: { position: 'absolute', left: 0, top: 0, bottom: 0 },
  optRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 10 },
  dot: { width: 16, height: 16, borderRadius: 8, borderWidth: 1.5, borderColor: C.earth },
  optT: { flex: 1, fontFamily: F.bodyMed, fontSize: 15.5, color: C.ink },
  pct: { fontFamily: F.head, fontSize: 16, color: C.earth },
  foot: { fontFamily: F.body, fontSize: 13, color: C.muted },
  ends: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  end: { fontFamily: F.bodySemi, fontSize: 13, color: C.muted },
  yours: { fontFamily: F.bodySemi, fontSize: 13.5, color: C.goldDeep },
  track: { height: 34, borderRadius: 17, overflow: 'hidden', borderWidth: 1.5, borderColor: tint(C.earth, 0.25) },
  thumb: { position: 'absolute', top: 2, width: 28, height: 28, marginLeft: -14, borderRadius: 14, backgroundColor: C.paper, borderWidth: 3, borderColor: C.gold },
  avg: { position: 'absolute', top: 0, bottom: 0, width: 2, marginLeft: -1 },
  avgLine: { flex: 1, width: 2, backgroundColor: C.depth },
  result: { marginTop: 10, gap: 6 },
  bands: { flexDirection: 'row', alignItems: 'flex-end', gap: 6, height: 36 },
  bandCol: { flex: 1, justifyContent: 'flex-end' },
  band: { borderRadius: 4 },
  avgT: { fontFamily: F.body, fontSize: 14, color: C.ink },
});
