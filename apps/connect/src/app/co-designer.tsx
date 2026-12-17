// Co-Designers: the three tiers in one line each, where the member stands, the request to become a Co-Designer, and,
// for the Steward-General, the requests waiting for her decision.
import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { C, F } from '../lib/theme';
import { useAuth } from '../lib/auth';
import { useT } from '../lib/lang';
import { notice } from '../lib/actions';
import { CO_PROMPTS, CO_ROLES, CO_STEPS, decideCoDesigner, myRequest, pendingRequests, requestCoDesigner } from '../lib/tiers';
import type { CoRequest } from '../lib/tiers';
import { Badges } from '../components/Badges';
import { Avatar, Btn, Kicker } from '../components/ui';
import { TierLines } from '../components/TierLines';

export default function CoDesigner() {
  const t = useT();
  const { session, me } = useAuth();
  const [mine, setMine] = useState<CoRequest | null | undefined>(undefined);
  const [queue, setQueue] = useState<CoRequest[]>([]);
  const [note, setNote] = useState('');
  const [role, setRole] = useState('');
  const [nation, setNation] = useState('');
  const why = note.trim();
  const ready = !!role && why.length >= 30;
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!session) return;
    setMine(await myRequest(session.user.id));
    if (me?.is_admin) setQueue(await pendingRequests());
  }, [session, me?.is_admin]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const ask = async () => {
    setBusy(true);
    // the request carries who they are, the nation they want to help design and why, in their own words (500 characters at most)
    const head = [t('I am') + ': ' + t(role), nation.trim() ? t('Nation') + ': ' + nation.trim() : ''].filter(Boolean).join(' · ');
    const { error } = await requestCoDesigner((head + '\n' + why).slice(0, 500));
    setBusy(false);
    if (error) return notice(t('Not sent'), error.message);
    setNote(''); setRole(''); setNation('');
    load();
  };
  const decide = async (r: CoRequest, yes: boolean) => {
    setQueue((q) => q.filter((x) => x.id !== r.id));
    const { error } = await decideCoDesigner(r.id, yes);
    if (error) { notice(t('Not saved'), error.message); load(); }
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 14, gap: 14, paddingBottom: 40 }}>
      <View style={st.card}>
        <Kicker>{t('The three ways to take part')}</Kicker>
        <TierLines />
      </View>

      {!me?.is_co_designer ? (
        <View style={st.card}>
          <Kicker>{t('How to become a Co-Designer')}</Kicker>
          {CO_STEPS.map((s, i) => (
            <View key={s} style={st.step}>
              <Text style={st.stepN}>{i + 1}</Text>
              <Text style={st.stepT}>{t(s)}</Text>
            </View>
          ))}
        </View>
      ) : null}

      {!session ? (
        <Btn label={t('Join Perfect Nations, free')} onPress={() => router.push('/sign-in?as=co')} />
      ) : me?.is_co_designer ? (
        <View style={[st.card, st.gold]}>
          <Badges m={me} size="md" />
          <Text style={st.lead}>{t('You are a Co-Designer. Write in the Co-Designers’ room of any nation from its page, download deals from Every deal, and invite members you trust from their profiles.')}</Text>
        </View>
      ) : mine?.status === 'pending' ? (
        <View style={st.card}>
          <Text style={st.h}>{t('Your request is with Perfect Nations')}</Text>
          <Text style={st.lead}>{t('You will hear in the app and by email as soon as it is decided.')}</Text>
        </View>
      ) : mine !== undefined ? (
        <View style={st.card}>
          <Text style={st.h}>{t('Become a Co-Designer')}</Text>
          <Text style={st.lead}>{t('Tell Perfect Nations who you are and why you want to co-design. Three things help:')}</Text>
          {CO_PROMPTS.map((p) => (
            <View key={p} style={st.prompt}><Ionicons name="checkmark-circle-outline" size={17} color={C.goldDeep} /><Text style={st.promptT}>{t(p)}</Text></View>
          ))}
          <Text style={st.label}>{t('I am')}</Text>
          <View style={st.roles}>
            {CO_ROLES.map((r) => (
              <Pressable key={r} onPress={() => setRole(r)} style={[st.role, role === r && st.roleOn]}>
                <Text style={[st.roleT, role === r && st.roleTOn]}>{t(r)}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={st.label}>{t('A nation you want to help design (optional)')}</Text>
          <TextInput value={nation} onChangeText={setNation} maxLength={60} placeholder={t('For example, Kenya')} placeholderTextColor={C.muted} style={st.input1} />
          <Text style={st.label}>{t('Why you want to co-design')}</Text>
          <TextInput value={note} onChangeText={setNote} multiline maxLength={400} placeholderTextColor={C.muted} style={st.input}
            placeholder={t('For example: I finance water utilities in East Africa and want to help design a blended facility that brings safe water to Kenya’s county towns.')} />
          <Text style={st.small}>{why.length < 30 ? t('A few lines, at least 30 characters.') : t('{n} characters left', { n: String(400 - note.length) })}</Text>
          <Btn label={busy ? t('Sending…') : t('Ask to become a Co-Designer')} disabled={busy || !ready} onPress={ask} />
          {mine?.status === 'declined' ? <Text style={st.small}>{t('An earlier request was not approved. You may ask again.')}</Text> : null}
          {!me?.headline && !me?.institution ? (
            <Pressable onPress={() => router.push('/edit-profile')}><Text style={st.link}>{t('Add your title and organization to your profile first: it helps the decision ›')}</Text></Pressable>
          ) : null}
        </View>
      ) : null}

      {me?.is_admin ? (
        <View style={st.card}>
          <Kicker>{t('Requests waiting for your decision')}</Kicker>
          {queue.length ? queue.map((r) => (
            <View key={r.id} style={st.req}>
              <Pressable style={st.reqWho} onPress={() => r.member && router.push(`/member/${r.member.id}`)}>
                <Avatar m={r.member ?? undefined} size={44} />
                <View style={{ flex: 1 }}>
                  <Text style={st.reqName}>{r.member?.display_name ?? t('A member')}</Text>
                  {r.member?.headline || r.member?.institution ? <Text style={st.reqLine}>{[r.member?.headline, r.member?.institution].filter(Boolean).join(' · ')}</Text> : null}
                  {r.inviter ? <Text style={st.reqLine}>{t('Invited by {x}', { x: r.inviter.display_name })}</Text> : null}
                  {r.note ? <Text style={st.reqNote}>“{r.note}”</Text> : null}
                </View>
              </Pressable>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Btn small label={t('Approve')} onPress={() => decide(r, true)} />
                <Btn small kind="line" label={t('Decline')} onPress={() => decide(r, false)} />
              </View>
            </View>
          )) : <Text style={st.small}>{t('No requests waiting.')}</Text>}
        </View>
      ) : null}
    </ScrollView>
  );
}

const st = StyleSheet.create({
  card: { padding: 14, borderRadius: 16, borderWidth: 1, borderColor: C.line, backgroundColor: C.paper, gap: 10 },
  gold: { borderColor: C.gold, backgroundColor: '#FBF3DC' },
  tier: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  tierT: { flex: 1, fontFamily: F.body, fontSize: 14.5, lineHeight: 20, color: C.ink },
  tierH: { fontFamily: F.bodySemi, color: C.earth },
  h: { fontFamily: F.head, fontSize: 21, color: C.earth },
  lead: { fontFamily: F.body, fontSize: 15, lineHeight: 21, color: C.ink },
  step: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  stepN: { width: 24, height: 24, borderRadius: 12, backgroundColor: C.gold, color: C.depth, textAlign: 'center', lineHeight: 24, fontFamily: F.head, fontSize: 14, overflow: 'hidden' },
  stepT: { flex: 1, fontFamily: F.body, fontSize: 15, lineHeight: 21, color: C.ink },
  prompt: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  promptT: { flex: 1, fontFamily: F.body, fontSize: 14.5, lineHeight: 20, color: C.ink },
  label: { fontFamily: F.bodySemi, fontSize: 14, color: C.earth, marginTop: 4 },
  roles: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  role: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: C.line, backgroundColor: C.ivory },
  roleOn: { backgroundColor: C.earth, borderColor: C.earth },
  roleT: { fontFamily: F.bodyMed, fontSize: 14, color: C.ink },
  roleTOn: { color: C.gold },
  input1: { borderWidth: 1, borderColor: C.line, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontFamily: F.body, fontSize: 15.5, color: C.ink, backgroundColor: C.ivory },
  input: { minHeight: 80, borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 12, fontFamily: F.body, fontSize: 15.5, color: C.ink, backgroundColor: C.ivory, textAlignVertical: 'top' },
  small: { fontFamily: F.body, fontSize: 13.5, color: C.muted },
  link: { fontFamily: F.bodySemi, fontSize: 14, color: C.goldDeep },
  req: { gap: 8, paddingVertical: 10, borderTopWidth: 1, borderColor: C.line },
  reqWho: { flexDirection: 'row', gap: 10 },
  reqName: { fontFamily: F.head, fontSize: 17, color: C.earth },
  reqLine: { fontFamily: F.body, fontSize: 13.5, color: C.muted },
  reqNote: { fontFamily: F.body, fontSize: 14.5, color: C.ink, marginTop: 4 },
});
