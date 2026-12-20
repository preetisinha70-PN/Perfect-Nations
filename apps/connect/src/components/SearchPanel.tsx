// Search on the Deals tab: the search bar, a member's saved topics, the topic buttons that combine (BASE standards,
// regions, instruments, public or private capital, Nation-led), and saving a search as a topic with alerts.
import React, { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { C, F, FILTER_STANDARDS, NO_OUTLINE } from '../lib/theme';
import { REGIONS, dealTypes, deleteTopic, saveTopic, searchActive, setTopicAlerts, topicName } from '../lib/data';
import type { SearchParams, Topic } from '../lib/data';
import { notice } from '../lib/actions';
import { Btn, Chip, Kicker, Sheet, StdChip } from './ui';
import { useT } from '../lib/lang';

type Props = {
  sp: SearchParams;
  setSp: (p: SearchParams) => void;
  text: string;
  setText: (s: string) => void;
  signedIn: boolean;
  topics: Topic[];
  reloadTopics: () => void;
  // deals found: the landmark deals, Latest news and Every deal together (null before the first answer)
  count: number | null;
  busy: boolean;
};

const toggle = (a: string[], x: string) => (a.includes(x) ? a.filter((y) => y !== x) : [...a, x]);

export function SearchPanel({ sp, setSp, text, setText, signedIn, topics, reloadTopics, count, busy }: Props) {
  const [more, setMore] = useState(false);
  const [saving, setSaving] = useState(false);
  const [menu, setMenu] = useState<Topic | null>(null);
  const [types, setTypes] = useState<string[]>([]);
  const tt = useT();
  const active = searchActive(sp);
  const extra = sp.regions.length + sp.types.length + (sp.capital ? 1 : 0) + (sp.nation_led ? 1 : 0);

  useEffect(() => { dealTypes().then(setTypes); }, []);

  const apply = (t: Topic) => {
    setText(t.q);
    setSp({ q: t.q, standards: t.standards, regions: t.regions, types: t.types, capital: t.capital, nation_led: t.nation_led });
  };
  const clearAll = () => { setText(''); setSp({ q: '', standards: [], regions: [], types: [], capital: null, nation_led: false }); };

  return (
    <View>
      <View style={st.bar}>
        <Ionicons name="search" size={19} color={C.muted} />
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder={tt('Search deals: a nation, an instrument, an idea')}
          placeholderTextColor={C.muted}
          style={[st.input, NO_OUTLINE]}
          returnKeyType="search"
          autoCorrect={false}
        />
        {text ? (
          <Pressable onPress={() => setText('')} hitSlop={10}><Ionicons name="close-circle" size={19} color={C.muted} /></Pressable>
        ) : null}
      </View>

      {signedIn && topics.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.row}>
          <Text style={st.lab}>{tt('YOUR TOPICS')}</Text>
          {topics.map((t) => (
            <Pressable key={t.id} onPress={() => apply(t)} onLongPress={() => setMenu(t)} delayLongPress={350} style={st.topic}>
              <Ionicons name={t.alerts ? 'notifications' : 'bookmark'} size={13} color={C.goldDeep} />
              <Text style={st.topicT} numberOfLines={1}>{t.name}</Text>
              <Pressable onPress={() => setMenu(t)} hitSlop={8}><Ionicons name="ellipsis-horizontal" size={14} color={C.muted} /></Pressable>
            </Pressable>
          ))}
        </ScrollView>
      ) : null}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.row}>
        <Pressable onPress={clearAll} style={[st.all, !active && st.allOn]}>
          <Text style={[st.allT, !active && { color: C.gold }]}>{tt('All deals')}</Text>
        </Pressable>
        <Text style={st.lab}>BASE</Text>
        {FILTER_STANDARDS.map((s) => <StdChip key={s} s={s} on={sp.standards.includes(s)} onPress={() => setSp({ ...sp, standards: toggle(sp.standards, s) })} />)}
        <Pressable onPress={() => setMore(true)} style={[st.all, extra ? st.allOn : null, { flexDirection: 'row', alignItems: 'center', gap: 5 }]}>
          <Ionicons name="options-outline" size={15} color={extra ? C.gold : C.earth} />
          <Text style={[st.allT, extra ? { color: C.gold } : null]}>{extra ? tt('More topics · {n}', { n: extra }) : tt('More topics')}</Text>
        </Pressable>
      </ScrollView>
      {/* BASE defined in one line, just above the first deal (her request, 19 Dec 2026; shortened at her request the same day) */}
      <Text style={st.baseLine}>
        <Text style={st.baseB}>BASE</Text> {tt('means the Basic Standards for Everyone: food, water, shelter, energy, education, health and a livelihood.')}
      </Text>

      {extra ? (
        <View style={st.wrap}>
          {sp.regions.map((r) => <Chip key={r} label={`${tt(r)}  ×`} tone="earth" onPress={() => setSp({ ...sp, regions: toggle(sp.regions, r) })} />)}
          {sp.types.map((r) => <Chip key={r} label={`${r}  ×`} tone="earth" onPress={() => setSp({ ...sp, types: toggle(sp.types, r) })} />)}
          {sp.capital ? <Chip label={`${tt(sp.capital === 'public' ? 'Public capital' : 'Private capital')}  ×`} tone="earth" onPress={() => setSp({ ...sp, capital: null })} /> : null}
          {sp.nation_led ? <Chip label={`${tt('Nation-led')}  ×`} tone="gold" onPress={() => setSp({ ...sp, nation_led: false })} /> : null}
        </View>
      ) : null}

      {active ? (
        <View style={st.sum}>
          {/* Only the number found (her words, 19 Dec 2026: "Just say the number of deals found"); never 0 */}
          <Text style={st.sumT}>
            {count ? (count === 1 ? tt('1 deal found') : tt('{n} deals found', { n: count.toLocaleString('en-US') })) : busy ? tt('Searching…') : ''}
          </Text>
          <Pressable onPress={() => (signedIn ? setSaving(true) : router.push('/sign-in'))} style={st.save} hitSlop={6}>
            <Ionicons name="notifications-outline" size={16} color={C.depth} />
            <Text style={st.saveT}>{tt('Save topic')}</Text>
          </Pressable>
        </View>
      ) : null}

      <TopicsSheet open={more} onClose={() => setMore(false)} sp={sp} setSp={setSp} types={types} />
      <SaveTopic open={saving} onClose={() => setSaving(false)} sp={sp} onSaved={reloadTopics} />
      <Sheet open={!!menu} onClose={() => setMenu(null)} title={menu?.name}
        items={menu ? [
          { label: 'Show these deals', onPress: () => apply(menu) },
          { label: menu.alerts ? 'Turn alerts off' : 'Turn alerts on', onPress: async () => { await setTopicAlerts(menu.id, !menu.alerts); reloadTopics(); } },
          { label: 'Delete this topic', danger: true, onPress: async () => { await deleteTopic(menu.id); reloadTopics(); } },
        ] : []} />
    </View>
  );
}

function TopicsSheet({ open, onClose, sp, setSp, types }: { open: boolean; onClose: () => void; sp: SearchParams; setSp: (p: SearchParams) => void; types: string[] }) {
  const tt = useT();
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={st.scrim} onPress={onClose}>
        <Pressable style={st.sheet} onPress={() => {}}>
          <Text style={st.sheetH}>{tt('Combine topics')}</Text>
          <ScrollView style={{ maxHeight: 460 }} contentContainerStyle={{ gap: 6, paddingBottom: 8 }}>
            <Kicker>{tt('BASE standards')}</Kicker>
            <View style={st.wrap0}>{FILTER_STANDARDS.map((s) => <StdChip key={s} s={s} on={sp.standards.includes(s)} onPress={() => setSp({ ...sp, standards: toggle(sp.standards, s) })} />)}</View>
            <Kicker style={{ marginTop: 10 }}>{tt('Region')}</Kicker>
            <View style={st.wrap0}>{REGIONS.map((r) => <Chip key={r} label={tt(r)} tone={sp.regions.includes(r) ? 'earth' : 'line'} onPress={() => setSp({ ...sp, regions: toggle(sp.regions, r) })} />)}</View>
            <Kicker style={{ marginTop: 10 }}>{tt('Instrument')}</Kicker>
            <View style={st.wrap0}>{types.map((r) => <Chip key={r} label={r} tone={sp.types.includes(r) ? 'earth' : 'line'} onPress={() => setSp({ ...sp, types: toggle(sp.types, r) })} />)}</View>
            <Kicker style={{ marginTop: 10 }}>{tt('Capital')}</Kicker>
            <View style={st.wrap0}>
              <Chip label={tt('Public capital')} tone={sp.capital === 'public' ? 'earth' : 'line'} onPress={() => setSp({ ...sp, capital: sp.capital === 'public' ? null : 'public' })} />
              <Chip label={tt('Private capital')} tone={sp.capital === 'private' ? 'earth' : 'line'} onPress={() => setSp({ ...sp, capital: sp.capital === 'private' ? null : 'private' })} />
              <Chip label={tt('Nation-led')} tone={sp.nation_led ? 'gold' : 'line'} onPress={() => setSp({ ...sp, nation_led: !sp.nation_led })} />
            </View>
          </ScrollView>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
            <Btn kind="line" label={tt('Clear')} onPress={() => setSp({ ...sp, standards: [], regions: [], types: [], capital: null, nation_led: false })} style={{ flex: 1 }} />
            <Btn label={tt('Show deals')} onPress={onClose} style={{ flex: 2 }} />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function SaveTopic({ open, onClose, sp, onSaved }: { open: boolean; onClose: () => void; sp: SearchParams; onSaved: () => void }) {
  const [name, setName] = useState('');
  const [alerts, setAlerts] = useState(true);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) { setName(topicName(sp)); setAlerts(true); } }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const save = async () => {
    if (!name.trim()) return;
    setBusy(true);
    const { error } = await saveTopic(name, sp, alerts);
    setBusy(false);
    if (error) return notice('Not saved', error);
    onSaved();
    onClose();
    notice('Topic saved', alerts ? 'You will get a notification when a new deal matches this topic.' : 'Find it under Your topics on the Deals tab.');
  };
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={st.scrim} onPress={onClose}>
        <Pressable style={st.sheet} onPress={() => {}}>
          <Text style={st.sheetH}>Save this topic</Text>
          <TextInput value={name} onChangeText={setName} maxLength={80} style={st.name} placeholder="Name the topic" placeholderTextColor={C.muted} />
          <View style={st.alertRow}>
            <Text style={st.alertT}>Tell me when a new deal matches</Text>
            <Switch value={alerts} onValueChange={setAlerts} trackColor={{ true: C.gold, false: C.line }} thumbColor={alerts ? C.earth : C.paper} />
          </View>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
            <Btn kind="line" label="Cancel" onPress={onClose} style={{ flex: 1 }} />
            <Btn label={busy ? 'Saving…' : 'Save topic'} disabled={busy || !name.trim()} onPress={save} style={{ flex: 2 }} />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const st = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 12, marginTop: 12, paddingHorizontal: 14, minHeight: 46, borderRadius: 23, backgroundColor: C.paper, borderWidth: 1.5, borderColor: C.earth },
  input: { flex: 1, fontFamily: F.bodyMed, fontSize: 15.5, color: C.ink, paddingVertical: 10 },
  row: { gap: 6, paddingHorizontal: 12, paddingTop: 10, alignItems: 'center' },
  lab: { fontFamily: F.head, fontSize: 12.5, letterSpacing: 1.3, color: C.goldDeep, marginLeft: 2 },
  baseLine: { fontFamily: F.body, fontSize: 13.5, lineHeight: 18, color: C.muted, paddingHorizontal: 14, paddingTop: 8 },
  baseB: { fontFamily: F.head, letterSpacing: 1, color: C.goldDeep },
  topic: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 11, minHeight: 30, borderRadius: 15, backgroundColor: 'rgba(227,194,88,0.22)', borderWidth: 1, borderColor: C.gold, maxWidth: 240 },
  topicT: { fontFamily: F.bodySemi, fontSize: 13, color: C.earth, flexShrink: 1 },
  all: { paddingHorizontal: 12, minHeight: 28, borderRadius: 14, borderWidth: 1, borderColor: C.earth, justifyContent: 'center', backgroundColor: C.paper },
  allOn: { backgroundColor: C.earth },
  allT: { fontFamily: F.bodySemi, fontSize: 13, color: C.earth },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingHorizontal: 12, paddingTop: 8 },
  wrap0: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  sum: { flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 14, marginTop: 12 },
  sumT: { flex: 1, fontFamily: F.bodySemi, fontSize: 14, color: C.earth },
  save: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, minHeight: 32, borderRadius: 16, backgroundColor: C.gold },
  saveT: { fontFamily: F.head, fontSize: 13.5, letterSpacing: 0.6, color: C.depth },
  scrim: { flex: 1, backgroundColor: 'rgba(8,42,48,0.55)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: C.ivory, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 18, paddingBottom: 28 },
  sheetH: { fontFamily: F.head, fontSize: 24, color: C.earth, marginBottom: 10 },
  name: { fontFamily: F.bodyMed, fontSize: 16, color: C.ink, backgroundColor: C.paper, borderWidth: 1, borderColor: C.line, borderRadius: 12, paddingHorizontal: 12, minHeight: 46 },
  alertRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14 },
  alertT: { fontFamily: F.bodyMed, fontSize: 15, color: C.ink, flex: 1 },
});
