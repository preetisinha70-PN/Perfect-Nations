// A member's words with what can be tapped: a nation opens its Nation Portrait card, an @mention opens the member,
// a #hashtag opens every post with it, and money figures are picked out in gold.
import React, { useMemo } from 'react';
import { Text, TextStyle } from 'react-native';
import { router } from 'expo-router';
import { C, F } from '../lib/theme';
import { supabase } from '../lib/supabase';
import { notice } from '../lib/actions';
import { tokens } from '../lib/rich';
import { useNationPop } from './NationPop';

export async function openHandle(handle: string) {
  const { data } = await supabase.from('members').select('id').eq('handle', handle.toLowerCase()).maybeSingle();
  if (data) router.push(`/member/${(data as { id: string }).id}`);
  else notice('No Co-Designer with that name', `No Co-Designer uses @${handle}.`);
}

// light: the words sit on a dark ground (a member's own message), so the tappable words are drawn in gold.
export function RichText({ text, style, numberOfLines, light }: { text: string; style?: TextStyle | TextStyle[]; numberOfLines?: number; light?: boolean }) {
  const { open, list } = useNationPop();
  const toks = useMemo(() => tokens(text, list), [text, list]);
  return (
    <Text style={style} numberOfLines={numberOfLines}>
      {toks.map((t, i) => {
        if (t.k === 'money') return <Text key={i} style={rt.money}>{t.t}</Text>;
        if (t.k === 'nation') return <Text key={i} style={[rt.nation, light && rt.onDark]} onPress={() => open(t.slug)} suppressHighlighting>{t.t}</Text>;
        if (t.k === 'mention') return <Text key={i} style={[rt.mention, light && rt.onDark]} onPress={() => openHandle(t.handle)} suppressHighlighting>{t.t}</Text>;
        if (t.k === 'tag') return <Text key={i} style={[rt.tag, light && rt.onDark]} onPress={() => router.push(`/tag/${encodeURIComponent(t.tag)}`)} suppressHighlighting>{t.t}</Text>;
        return t.t;
      })}
    </Text>
  );
}

const rt = {
  money: { color: C.goldDeep, backgroundColor: 'rgba(227,194,88,0.30)' } as TextStyle,
  nation: { fontFamily: F.bodySemi, color: C.earth, textDecorationLine: 'underline', textDecorationColor: C.gold, textDecorationStyle: 'solid' } as TextStyle,
  mention: { fontFamily: F.bodySemi, color: C.goldDeep } as TextStyle,
  tag: { fontFamily: F.bodySemi, color: C.lagoon } as TextStyle,
  onDark: { color: C.gold } as TextStyle,
};
