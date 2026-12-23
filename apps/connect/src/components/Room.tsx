// A live conversation: a deal room or a private chat. New words arrive as they are written.
import React, { useEffect, useRef, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { C, F, ago } from '../lib/theme';
import { supabase } from '../lib/supabase';
import { MEMBER_LITE, REASON_WORDS } from '../lib/data';
import { block, notice, report } from '../lib/actions';
import { useAuth } from '../lib/auth';
import { markConversationRead } from '../lib/rooms';
import type { Said as SaidT } from '../lib/types';
import { Avatar, Btn, Loading, Sheet, SheetItem } from './ui';
import { Said } from './Said';

type Props = { table: 'room_messages' | 'messages'; field: 'wire_id' | 'conversation_id'; value: string; header?: React.ReactElement; emptyLine: string };

export function Room({ table, field, value, header, emptyLine }: Props) {
  const { session, me } = useAuth();
  const [rows, setRows] = useState<SaidT[]>([]);
  // Until the messages are in, a quiet wait: never the "Say hello" line of an empty conversation. They then show only
  // once the list stands at the newest one, so the screen does not jump as it opens (Preeti Sinha, 23 Dec 2026).
  const [loaded, setLoaded] = useState(false);
  const [settled, setSettled] = useState(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [menu, setMenu] = useState<SaidT | null>(null);
  const list = useRef<FlatList<SaidT>>(null);
  const kind = table === 'messages' ? 'message' : 'room_message';
  const sel = `id, author_id, body, lang, body_en, is_hidden, hidden_reason, created_at, author:members!${table}_author_id_fkey(${MEMBER_LITE})`;

  useEffect(() => {
    if (!session) return;
    let alive = true;
    setLoaded(false);
    setSettled(false);
    supabase.from(table).select(sel).eq(field, value).order('created_at', { ascending: false }).limit(200).then(({ data }) => {
      if (!alive) return;
      setRows(((data as unknown as SaidT[]) ?? []).reverse());
      setLoaded(true);
      // the list needs a moment to measure its messages before it can go to the last one
      setTimeout(() => { if (alive) list.current?.scrollToEnd({ animated: false }); }, 60);
      setTimeout(() => {
        if (!alive) return;
        list.current?.scrollToEnd({ animated: false });
        requestAnimationFrame(() => { if (alive) setSettled(true); });
      }, 140);
    });
    const ch = supabase.channel(`${table}-${value}-${Math.random().toString(36).slice(2, 10)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table, filter: `${field}=eq.${value}` }, async (pl) => {
        const id = (pl.new as { id?: number })?.id ?? (pl.old as { id?: number })?.id;
        if (pl.eventType === 'DELETE') { setRows((o) => o.filter((r) => r.id !== id)); return; }
        if (table === 'messages' && pl.eventType === 'INSERT' && (pl.new as { author_id?: string }).author_id !== session.user.id) markConversationRead(value, session.user.id);
        const { data } = await supabase.from(table).select(sel).eq('id', id!).maybeSingle();
        setRows((o) => {
          const r = data as unknown as SaidT | null;
          if (!r) return o.filter((x) => x.id !== id);
          const i = o.findIndex((x) => x.id === r.id);
          if (i >= 0) { const n = [...o]; n[i] = r; return n; }
          return [...o, r];
        });
      }).subscribe();
    return () => { alive = false; supabase.removeChannel(ch); };
  }, [session, table, field, value]);

  const send = async () => {
    const body = text.trim();
    if (!body || !session) return;
    setBusy(true);
    const row: Record<string, string> = { author_id: session.user.id, body, [field]: value };
    const { data, error } = await supabase.from(table).insert(row).select(sel).single();
    setBusy(false);
    if (error) return notice('Not sent', /row-level security/i.test(error.message) ? 'Posting is paused for this account. See You > Your standing.' : error.message);
    setText('');
    const r = data as unknown as SaidT;
    setRows((o) => (o.some((x) => x.id === r.id) ? o : [...o, r]));
    if (r.is_hidden) notice('Not published', `This was not published because ${REASON_WORDS[r.hidden_reason ?? ''] ?? 'it broke the Community Rules'}. It counts as a strike.`);
    setTimeout(() => list.current?.scrollToEnd({ animated: true }), 80);
  };

  const items: SheetItem[] = [];
  if (menu) {
    if (menu.author_id === session?.user.id) {
      if (table === 'room_messages') items.push({ label: 'Delete', danger: true, onPress: async () => { await supabase.from(table).delete().eq('id', menu.id); setRows((o) => o.filter((x) => x.id !== menu.id)); } });
    } else {
      items.push({ label: 'Report', onPress: () => report(kind, String(menu.id)) });
      if (menu.author) items.push({ label: `Block ${menu.author.display_name}`, danger: true, onPress: () => block(menu.author!.id, menu.author!.display_name) });
      if (me?.is_admin) items.push({ label: 'Hide (admin)', danger: true, onPress: async () => { await supabase.rpc('moderate', { target_kind: kind, target_id: String(menu.id), hide: true, reason: 'harmful' }); } });
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <FlatList
        ref={list}
        style={rows.length > 0 && !settled ? { opacity: 0 } : undefined}
        data={rows}
        initialNumToRender={200}
        keyExtractor={(r) => String(r.id)}
        ListHeaderComponent={header}
        contentContainerStyle={{ paddingBottom: 16 }}
        onContentSizeChange={() => { if (rows.length) list.current?.scrollToEnd({ animated: false }); }}
        ListEmptyComponent={!session ? undefined : loaded ? <Text style={st.empty}>{emptyLine}</Text> : <Loading />}
        renderItem={({ item }) => {
          const mine = item.author_id === session?.user.id;
          return (
            <Pressable onLongPress={() => setMenu(item)} delayLongPress={300} style={[st.row, mine && { flexDirection: 'row-reverse' }]}>
              {!mine ? <Pressable onPress={() => item.author && router.push(`/member/${item.author.id}`)}><Avatar m={item.author} size={34} /></Pressable> : null}
              <View style={[st.bub, mine ? st.mine : st.theirs, item.is_hidden && st.hidden]}>
                {!mine ? <Text style={st.who}>{item.author?.display_name ?? 'Co-Designer'}{item.author?.is_principal ? ' ✦' : ''}</Text> : null}
                {item.is_hidden ? (
                  <Text style={st.hiddenT}>Not published: {REASON_WORDS[item.hidden_reason ?? ''] ?? 'it broke the Community Rules'}.</Text>
                ) : (
                  <Said body={item.body} body_en={item.body_en} lang={item.lang} style={{ fontSize: 15.5, lineHeight: 21, color: mine ? C.ivory : C.ink }} />
                )}
                <Text style={[st.time, mine && { color: 'rgba(244,236,216,0.7)' }]}>{ago(item.created_at)}</Text>
              </View>
              <Pressable onPress={() => setMenu(item)} hitSlop={8} style={{ alignSelf: 'center' }}><Ionicons name="ellipsis-vertical" size={15} color={C.muted} /></Pressable>
            </Pressable>
          );
        }}
      />
      {session ? (
        <View style={st.bar}>
          <TextInput value={text} onChangeText={setText} placeholder={table === 'messages' ? 'Write a message, in any language' : 'Write to the deal room, in any language'} placeholderTextColor={C.muted} style={st.input} multiline maxLength={table === 'messages' ? 4000 : 2000} />
          <Pressable onPress={send} disabled={busy || !text.trim()} style={[st.send, (!text.trim() || busy) && { opacity: 0.4 }]}>
            <Ionicons name="arrow-up" size={22} color={C.depth} />
          </Pressable>
        </View>
      ) : (
        <View style={[st.bar, { justifyContent: 'center' }]}>
          <Btn label="Sign in to join the conversation" onPress={() => router.push('/sign-in')} />
        </View>
      )}
      <Sheet open={!!menu} onClose={() => setMenu(null)} title="This message" items={items} />
    </KeyboardAvoidingView>
  );
}

const st = StyleSheet.create({
  empty: { fontFamily: F.body, fontSize: 15, color: C.muted, textAlign: 'center', padding: 24 },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingHorizontal: 12, paddingTop: 10 },
  bub: { maxWidth: '78%', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 9 },
  theirs: { backgroundColor: C.paper, borderWidth: 1, borderColor: C.line, borderBottomLeftRadius: 4 },
  mine: { backgroundColor: C.earth, borderBottomRightRadius: 4 },
  hidden: { backgroundColor: 'rgba(155,44,44,0.08)', borderColor: 'rgba(155,44,44,0.3)', borderWidth: 1 },
  hiddenT: { fontFamily: F.bodyMed, fontStyle: 'italic', fontSize: 14, color: C.danger },
  who: { fontFamily: F.head, fontSize: 14, color: C.terracotta, marginBottom: 2 },
  time: { fontFamily: F.body, fontSize: 11.5, color: C.muted, marginTop: 4, alignSelf: 'flex-end' },
  bar: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, padding: 10, borderTopWidth: 1, borderColor: C.line, backgroundColor: C.ivory },
  input: { flex: 1, minHeight: 44, maxHeight: 120, borderRadius: 22, borderWidth: 1, borderColor: C.line, backgroundColor: C.paper, paddingHorizontal: 16, paddingTop: 11, paddingBottom: 11, fontFamily: F.body, fontSize: 16, color: C.ink },
  send: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.gold, alignItems: 'center', justifyContent: 'center' },
});
