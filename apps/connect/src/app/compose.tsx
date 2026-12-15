// Write a post: about anything, a nation, or a deal. Checked before it appears.
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { C, F } from '../lib/theme';
import { useAuth } from '../lib/auth';
import { supabase } from '../lib/supabase';
import { nations, REASON_WORDS } from '../lib/data';
import { notice } from '../lib/actions';
import type { Wire } from '../lib/types';
import { Btn, Chip, Kicker } from '../components/ui';

export default function Compose() {
  const { session, me } = useAuth();
  const params = useLocalSearchParams<{ nation?: string; wire?: string }>();
  const [body, setBody] = useState('');
  const [nation, setNation] = useState<{ slug: string; name: string } | null>(null);
  const [wire, setWire] = useState<Wire | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!session) { router.replace('/sign-in'); return; }
    (async () => {
      if (params.nation) { const n = (await nations()).bySlug.get(params.nation); if (n) setNation({ slug: n.slug, name: n.name }); }
      if (params.wire) { const { data } = await supabase.from('capital_wire').select('*').eq('id', params.wire).maybeSingle(); setWire(data as Wire); }
    })();
  }, [session, params.nation, params.wire]);

  const needsRules = me && !me.accepted_rules_at;
  const paused = me?.posting_blocked_until && new Date(me.posting_blocked_until) > new Date();

  const post = async () => {
    if (!session || !body.trim()) return;
    setBusy(true);
    const { data, error } = await supabase.from('posts')
      .insert({ author_id: session.user.id, body: body.trim(), nation_slug: nation?.slug ?? null, wire_id: wire?.id ?? null })
      .select('id, is_hidden, hidden_reason').single();
    setBusy(false);
    if (error) return notice('Not posted', /row-level security/i.test(error.message) ? 'Posting is paused for this account, or the Community Rules have not been accepted yet.' : error.message);
    if (data.is_hidden) return notice('Not published', `This post was not published because ${REASON_WORDS[data.hidden_reason ?? ''] ?? 'it broke the Community Rules'}. It counts as a strike: three in 30 days pause posting for 30 days.`);
    router.replace(`/post/${data.id}`);
  };

  if (needsRules) {
    return (
      <View style={{ padding: 20, gap: 12 }}>
        <Text style={st.h}>One step first</Text>
        <Text style={st.l}>Accept the Community Rules to post, comment and message.</Text>
        <Btn label="Read the Community Rules" onPress={() => router.push('/rules')} />
      </View>
    );
  }
  if (paused) {
    return (
      <View style={{ padding: 20, gap: 12 }}>
        <Text style={st.h}>Posting is paused</Text>
        <Text style={st.l}>Items from this account broke the Community Rules. {me?.posting_blocked_until?.startsWith('infinity') ? 'To appeal, write to contact@perfectnations.com.' : `Posting opens again on ${new Date(me!.posting_blocked_until!).toLocaleDateString('en-GB')}.`}</Text>
      </View>
    );
  }
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }} keyboardShouldPersistTaps="handled">
      <TextInput value={body} onChangeText={setBody} multiline autoFocus maxLength={3000} placeholder="Share a deal, a question or a lesson from the field. Write in any language." placeholderTextColor={C.muted} style={st.input} />
      <Text style={st.count}>{body.length} / 3000</Text>
      {(nation || wire) ? (
        <View style={{ gap: 6 }}>
          <Kicker>About</Kicker>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {nation ? <Chip label={`${nation.name}  ✕`} onPress={() => setNation(null)} /> : null}
            {wire ? <Chip tone="gold" label={`${wire.title.slice(0, 48)}${wire.title.length > 48 ? '…' : ''}  ✕`} onPress={() => setWire(null)} /> : null}
          </View>
        </View>
      ) : null}
      <Text style={st.note}>Every post is checked: gibberish, spam, harassment, hate, threats and scams are not published, and count as strikes. Posts in other languages are shown in English to everyone.</Text>
      <Btn label={busy ? 'Posting…' : 'Post'} onPress={post} disabled={busy || !body.trim()} />
    </ScrollView>
  );
}

const st = StyleSheet.create({
  h: { fontFamily: F.head, fontSize: 26, color: C.earth },
  l: { fontFamily: F.body, fontSize: 16, lineHeight: 22, color: C.ink },
  input: { minHeight: 180, textAlignVertical: 'top', borderRadius: 16, borderWidth: 1, borderColor: C.gold, backgroundColor: C.paper, padding: 14, fontFamily: F.body, fontSize: 17, lineHeight: 24, color: C.ink },
  count: { fontFamily: F.body, fontSize: 12.5, color: C.muted, alignSelf: 'flex-end', marginTop: -6 },
  note: { fontFamily: F.body, fontSize: 13.5, lineHeight: 19, color: C.muted },
});
