// Stories, as on Instagram: a row of circles at the top of Community, one per member with a photo shared in the last
// 24 hours (a gold ring until you have seen it). Tap to watch; each photo shows for five seconds, tap the right side
// for the next and the left side to go back. Your own story shows who has seen it, and you can delete it.
import React, { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, F, ago } from '../lib/theme';
import { supabase } from '../lib/supabase';
import { markStorySeen, photoUrl } from '../lib/data';
import type { StoryGroup } from '../lib/data';
import type { MemberLite } from '../lib/types';
import { report } from '../lib/actions';
import { Avatar, Sheet } from './ui';

const SECONDS = 5;

export function StoriesRow({ groups, me, meId, onChanged }: { groups: StoryGroup[]; me?: Pick<MemberLite, 'display_name' | 'is_principal'> | null; meId: string; onChanged: () => void }) {
  const [open, setOpen] = useState<number | null>(null);
  const mine = groups.find((g) => g.author_id === meId);
  return (
    <View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.row}>
        <Pressable style={st.item} onPress={() => (mine ? setOpen(groups.indexOf(mine)) : router.push('/story-new'))}>
          <View style={[st.ring, { borderColor: mine ? C.gold : 'transparent' }]}>
            <Avatar m={me} size={58} />
            <Pressable onPress={() => router.push('/story-new')} hitSlop={6} style={st.plus}><Ionicons name="add" size={16} color={C.depth} /></Pressable>
          </View>
          <Text style={st.name} numberOfLines={1}>Your story</Text>
        </Pressable>
        {groups.filter((g) => g.author_id !== meId).map((g) => (
          <Pressable key={g.author_id} style={st.item} onPress={() => setOpen(groups.indexOf(g))}>
            <View style={[st.ring, { borderColor: g.seen ? 'rgba(83,103,107,0.35)' : C.gold }]}>
              <Avatar m={g.author} size={58} />
            </View>
            <Text style={st.name} numberOfLines={1}>{g.author?.display_name?.split(' ')[0] ?? 'Co-Designer'}</Text>
          </Pressable>
        ))}
      </ScrollView>
      {open !== null ? <Viewer groups={groups} start={open} meId={meId} onClose={() => { setOpen(null); onChanged(); }} /> : null}
    </View>
  );
}

function Viewer({ groups, start, meId, onClose }: { groups: StoryGroup[]; start: number; meId: string; onClose: () => void }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [g, setG] = useState(start);
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [menu, setMenu] = useState(false);
  const [views, setViews] = useState<number | null>(null);
  const t = useRef<ReturnType<typeof setTimeout> | null>(null);
  const group = groups[g];
  const story = group?.stories[i];
  const own = group?.author_id === meId;

  const next = () => {
    if (!group) return onClose();
    if (i + 1 < group.stories.length) setI(i + 1);
    else if (g + 1 < groups.length) { setG(g + 1); setI(0); }
    else onClose();
  };
  const prev = () => {
    if (i > 0) setI(i - 1);
    else if (g > 0) { setG(g - 1); setI(0); }
  };

  useEffect(() => {
    if (!story) return;
    if (!own) markStorySeen(story.id);
    else supabase.from('story_views').select('viewer_id', { count: 'exact', head: true }).eq('story_id', story.id).then(({ count }) => setViews(count ?? 0));
    if (t.current) clearTimeout(t.current);
    if (!paused) t.current = setTimeout(next, SECONDS * 1000);
    return () => { if (t.current) clearTimeout(t.current); };
  }, [g, i, paused]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!story) return null;
  return (
    <Modal visible animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: '#000' }}>
        <Image source={{ uri: photoUrl(story.path) }} style={{ width, height }} contentFit="contain" />
        <View style={[st.bars, { top: insets.top + 8 }]}>
          {group.stories.map((s, k) => <View key={s.id} style={[st.bar, { backgroundColor: k <= i ? '#fff' : 'rgba(255,255,255,0.35)' }]} />)}
        </View>
        <View style={[st.who, { top: insets.top + 20 }]}>
          <Avatar m={group.author} size={34} />
          <Text style={st.whoT} numberOfLines={1}>{group.author?.display_name ?? 'Co-Designer'}</Text>
          <Text style={st.whoAgo}>{ago(story.created_at)}</Text>
          <Pressable onPress={() => { setPaused(true); setMenu(true); }} hitSlop={10} style={{ marginLeft: 'auto' }}><Ionicons name="ellipsis-horizontal" size={22} color="#fff" /></Pressable>
          <Pressable onPress={onClose} hitSlop={10}><Ionicons name="close" size={28} color="#fff" /></Pressable>
        </View>
        <Pressable style={[st.zone, { left: 0, width: width * 0.33 }]} onPress={prev} onLongPress={() => setPaused(true)} onPressOut={() => setPaused(false)} />
        <Pressable style={[st.zone, { right: 0, width: width * 0.67 }]} onPress={next} onLongPress={() => setPaused(true)} onPressOut={() => setPaused(false)} />
        <View style={[st.foot, { paddingBottom: insets.bottom + 18 }]} pointerEvents="box-none">
          {story.ai_status === 'pending' ? <Text style={st.wait}>Being checked: only you can see this story for now</Text> : null}
          {story.caption ? <Text style={st.cap}>{story.caption}</Text> : null}
          {own && views !== null ? <Text style={st.seen}><Ionicons name="eye-outline" size={14} color="#fff" /> Seen by {views}</Text> : null}
        </View>
        <Sheet open={menu} onClose={() => { setMenu(false); setPaused(false); }} title="This story" items={own ? [
          { label: 'Delete this story', danger: true, onPress: async () => {
            await supabase.storage.from('post-photos').remove([story.path]);
            await supabase.from('stories').delete().eq('id', story.id);
            onClose();
          } },
        ] : [{ label: 'Report this story', onPress: () => report('story', story.id) }]} />
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  row: { gap: 12, paddingHorizontal: 12, paddingTop: 12 },
  item: { width: 70, alignItems: 'center', gap: 4 },
  ring: { padding: 3, borderRadius: 40, borderWidth: 2.5 },
  plus: { position: 'absolute', right: 0, bottom: 0, width: 22, height: 22, borderRadius: 11, backgroundColor: C.gold, borderWidth: 2, borderColor: C.ivory, alignItems: 'center', justifyContent: 'center' },
  name: { fontFamily: F.bodySemi, fontSize: 12.5, color: C.earth, maxWidth: 70 },
  bars: { position: 'absolute', left: 10, right: 10, flexDirection: 'row', gap: 4 },
  bar: { flex: 1, height: 3, borderRadius: 2 },
  who: { position: 'absolute', left: 12, right: 12, flexDirection: 'row', alignItems: 'center', gap: 8, zIndex: 3 },
  whoT: { fontFamily: F.head, fontSize: 17, color: '#fff', flexShrink: 1 },
  whoAgo: { fontFamily: F.body, fontSize: 13, color: 'rgba(255,255,255,0.8)' },
  zone: { position: 'absolute', top: 90, bottom: 110 },
  foot: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 16, gap: 8 },
  wait: { alignSelf: 'flex-start', fontFamily: F.bodySemi, fontSize: 13, color: '#fff', backgroundColor: 'rgba(8,42,48,0.8)', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, overflow: 'hidden' },
  cap: { fontFamily: F.bodyMed, fontSize: 17, lineHeight: 23, color: '#fff', textShadowColor: 'rgba(0,0,0,0.7)', textShadowRadius: 6 },
  seen: { fontFamily: F.bodySemi, fontSize: 14, color: '#fff' },
});
