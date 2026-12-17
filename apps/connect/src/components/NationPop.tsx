// The card that opens when a member taps a nation named in a post or a comment: the nation's flag-edition Nation
// Portrait (the colours edition, or the flag, until the flag edition is painted), its deals, followers and posts,
// its latest deal and its weakest BASE standard, with Follow, the nation's page, its blueprint and Write a post.
// Preeti Sinha, President and CEO, 17 Dec 2026: "when we mention a country, perhaps the flag edition of the nation
// portrait could pop up".
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Animated, Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { C, F, tint } from '../lib/theme';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import { flagUrl, nations } from '../lib/data';
import { PORTRAITS } from '../lib/nationTerms';
import { useNationName, useT } from '../lib/lang';
import type { Nation } from '../lib/types';
import { Btn, Flag, MoneyText, StdChip } from './ui';

type Pulse = { deals: number; followers: number; following: boolean; posts: number; latest: { id: string; deal: string; amount: string | null; year: number | null } | null };

type Pop = { open: (slug: string) => void; list: Nation[] | null; iso: (slug: string) => string | null; name: (slug: string) => string };
const Ctx = createContext<Pop>({ open: () => {}, list: null, iso: () => null, name: (s) => s });
export const useNationPop = () => useContext(Ctx);

export function NationPopProvider({ children }: { children: React.ReactNode }) {
  const [slug, setSlug] = useState<string | null>(null);
  const [all, setAll] = useState<Awaited<ReturnType<typeof nations>> | null>(null);
  useEffect(() => { nations().then(setAll).catch(() => {}); }, []);
  const open = useCallback((s: string) => setSlug(s), []);
  const iso = useCallback((s: string) => all?.lang.get(s)?.iso2 ?? null, [all]);
  const name = useCallback((s: string) => all?.bySlug.get(s)?.name ?? s, [all]);
  return (
    <Ctx.Provider value={{ open, list: all?.list ?? null, iso, name }}>
      {children}
      <NationCard slug={slug} onClose={() => setSlug(null)} />
    </Ctx.Provider>
  );
}

// The portrait to show: the flag edition first, then the colours edition, then the nation's flag.
export function portraitOf(slug: string, iso2?: string | null): { uri?: string; edition: 'flag' | 'colours' | 'none' } {
  const p = PORTRAITS[slug];
  if (p?.flag) return { uri: p.flag, edition: 'flag' };
  if (p?.colours) return { uri: p.colours, edition: 'colours' };
  return { uri: flagUrl(iso2, 320), edition: 'none' };
}

function NationCard({ slug, onClose }: { slug: string | null; onClose: () => void }) {
  const { session } = useAuth();
  const t = useT();
  const nn = useNationName();
  const { width, height } = useWindowDimensions();
  const [n, setN] = useState<Nation | null>(null);
  const [iso, setIso] = useState<string | null>(null);
  const [pulse, setPulse] = useState<Pulse | null>(null);
  const [failed, setFailed] = useState(false);
  const rise = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!slug) return;
    setN(null); setPulse(null); setFailed(false);
    rise.setValue(0);
    Animated.spring(rise, { toValue: 1, useNativeDriver: true, friction: 8, tension: 70 }).start();
    (async () => {
      const all = await nations();
      setN(all.bySlug.get(slug) ?? null);
      setIso(all.lang.get(slug)?.iso2 ?? null);
      if (session) {
        const { data } = await supabase.rpc('nation_pulse', { p_slug: slug });
        setPulse((data as Pulse) ?? null);
      }
    })();
  }, [slug, session]);

  const follow = async () => {
    if (!session) { onClose(); router.push('/sign-in'); return; }
    if (!slug || !pulse) return;
    const on = pulse.following;
    setPulse({ ...pulse, following: !on, followers: Math.max(0, pulse.followers + (on ? -1 : 1)) });
    if (on) await supabase.from('nation_follows').delete().eq('member_id', session.user.id).eq('nation_slug', slug);
    else await supabase.from('nation_follows').insert({ member_id: session.user.id, nation_slug: slug });
  };
  const go = (path: string) => { onClose(); router.push(path as never); };

  if (!slug) return null;
  const wide = width >= 760;
  const pic = portraitOf(slug, iso);
  const side = Math.min(wide ? 300 : width - 96, height * 0.34, 360);
  const name = n ? nn(n.name, iso) : '';
  const translateY = rise.interpolate({ inputRange: [0, 1], outputRange: [60, 0] });

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={[st.scrim, wide && { justifyContent: 'center', alignItems: 'center' }]} onPress={onClose}>
        <Animated.View style={[st.card, wide && st.cardWide, { opacity: rise, transform: [{ translateY }] }]}>
          <Pressable onPress={() => {}} style={{ flexShrink: 1 }}>
            <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 24, alignItems: 'center' }} showsVerticalScrollIndicator={false}>
              <Pressable onPress={onClose} hitSlop={10} style={st.x} accessibilityLabel="Close">
                <Ionicons name="close" size={20} color={C.earth} />
              </Pressable>
              <View style={[st.frame, { width: side + 12, height: side + 12, borderRadius: (side + 12) / 2 }]}>
                {pic.uri && !failed ? (
                  <Image source={{ uri: pic.uri }} style={{ width: side, height: side, borderRadius: side / 2 }} contentFit="cover" transition={350}
                    onError={() => setFailed(true)} accessibilityLabel={`${name}, Nation Portrait`} />
                ) : (
                  <View style={{ width: side, height: side, borderRadius: side / 2, backgroundColor: C.earth, alignItems: 'center', justifyContent: 'center' }}>
                    <Flag iso2={iso} size={Math.round(side * 0.4)} />
                  </View>
                )}
              </View>
              <Text style={st.cap}>{pic.edition === 'flag' ? t('Nation Portrait · flag edition') : pic.edition === 'colours' ? t('Nation Portrait · colours edition') : t('The flag edition is being painted')} · Art of Nations</Text>
              <View style={st.nameRow}>
                <Flag iso2={iso} size={26} />
                <Text style={st.name} numberOfLines={2}>{name || ' '}</Text>
              </View>
              {n ? <Text style={st.sub}>{[n.region ? t(n.region.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())) : '', n.population ? `${fmtPeople(n.population)} ${t('people')}` : ''].filter(Boolean).join(' · ')}</Text> : null}

              {pulse ? (
                <View style={st.stats}>
                  <Stat k={t('deals')} v={pulse.deals} gold />
                  <Stat k={t('followers')} v={pulse.followers} />
                  <Stat k={t('posts')} v={pulse.posts} />
                </View>
              ) : null}

              <View style={st.btns}>
                <Btn label={pulse?.following ? t('Following') : t('Follow')} kind={pulse?.following ? 'line' : 'gold'} onPress={follow} style={{ flex: 1 }} />
                <Btn label={t('Open the nation')} kind="earth" onPress={() => go(`/nation/${slug}`)} style={{ flex: 1 }} />
              </View>
              {n?.gap_text || n?.weakest_standard ? (
                <View style={st.gap}>
                  <View style={st.gapHead}>
                    <Text style={st.gapK}>{t('Furthest from reach')}</Text>
                    {n.weakest_standard ? <StdChip s={n.weakest_standard} small /> : null}
                  </View>
                  {n.gap ? <Text style={st.gapV}>{n.gap}</Text> : null}
                  {n.gap_text ? <Text style={st.gapT} numberOfLines={4}>{t(n.gap_text)}</Text> : null}
                </View>
              ) : null}

              {pulse?.latest ? (
                <Pressable onPress={() => go(`/reg/${pulse.latest!.id}`)} style={st.latest}>
                  <Text style={st.latestK}>{t('Latest deal')}{pulse.latest.year ? ` · ${pulse.latest.year}` : ''}</Text>
                  <MoneyText text={pulse.latest.amount ? `${pulse.latest.deal} · ${pulse.latest.amount}` : pulse.latest.deal} style={st.latestT} numberOfLines={3} />
                </Pressable>
              ) : null}

              <View style={st.links}>
                <Pressable onPress={() => go(`/blueprint/${slug}`)} hitSlop={6} style={st.link}>
                  <Ionicons name="map-outline" size={16} color={C.goldDeep} />
                  <Text style={st.linkT}>{t('The blueprint')}</Text>
                </Pressable>
                <Pressable onPress={() => go(`/compose?nation=${slug}`)} hitSlop={6} style={st.link}>
                  <Ionicons name="create-outline" size={16} color={C.goldDeep} />
                  <Text style={st.linkT}>{t('Write a post')}</Text>
                </Pressable>
              </View>
            </ScrollView>
          </Pressable>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

function Stat({ k, v, gold }: { k: string; v: number; gold?: boolean }) {
  return (
    <View style={st.stat}>
      <Text style={[st.statV, gold && { color: C.goldDeep }]}>{v.toLocaleString('en-US')}</Text>
      <Text style={st.statK}>{k}</Text>
    </View>
  );
}

function fmtPeople(n: number) {
  if (n >= 1e9) return `${(n / 1e9).toFixed(1)} billion`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)} million`;
  if (n >= 1e3) return `${Math.round(n / 1e3)} thousand`;
  return String(n);
}

const st = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: 'rgba(8,42,48,0.62)', justifyContent: 'flex-end' },
  card: { backgroundColor: C.ivory, borderTopLeftRadius: 26, borderTopRightRadius: 26, borderTopWidth: 3, borderColor: C.gold, maxHeight: '92%' },
  cardWide: { width: 440, borderRadius: 26, borderWidth: 3, maxHeight: '90%' },
  x: { position: 'absolute', right: 6, top: 0, width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: C.paper, zIndex: 2, borderWidth: 1, borderColor: C.line },
  frame: { alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: C.gold, backgroundColor: C.paper, marginTop: 8 },
  cap: { fontFamily: F.bodySemi, fontSize: 11.5, letterSpacing: 1.1, textTransform: 'uppercase', color: C.goldDeep, marginTop: 8, textAlign: 'center' },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10, maxWidth: '100%' },
  name: { fontFamily: F.head, fontSize: 32, lineHeight: 35, color: C.earth, flexShrink: 1 },
  sub: { fontFamily: F.body, fontSize: 14.5, color: C.muted, marginTop: 2, textAlign: 'center' },
  stats: { flexDirection: 'row', gap: 8, marginTop: 14, alignSelf: 'stretch' },
  stat: { flex: 1, backgroundColor: C.paper, borderRadius: 14, borderWidth: 1, borderColor: C.line, paddingVertical: 9, alignItems: 'center' },
  statV: { fontFamily: F.head, fontSize: 22, color: C.earth },
  statK: { fontFamily: F.bodySemi, fontSize: 12, letterSpacing: 0.8, textTransform: 'uppercase', color: C.muted },
  gap: { alignSelf: 'stretch', marginTop: 12, gap: 6, padding: 12, borderRadius: 14, backgroundColor: tint(C.terracotta, 0.07), borderWidth: 1, borderColor: tint(C.terracotta, 0.2) },
  gapHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  gapK: { fontFamily: F.head, fontSize: 12, letterSpacing: 1.4, textTransform: 'uppercase', color: C.terracotta },
  gapV: { fontFamily: F.head, fontSize: 30, lineHeight: 32, color: C.terracotta },
  gapT: { fontFamily: F.body, fontSize: 14, lineHeight: 19, color: C.ink },
  latest: { alignSelf: 'stretch', marginTop: 10, padding: 12, borderRadius: 14, backgroundColor: C.paper, borderWidth: 1, borderColor: C.gold },
  latestK: { fontFamily: F.head, fontSize: 12, letterSpacing: 1.4, textTransform: 'uppercase', color: C.goldDeep },
  latestT: { fontFamily: F.bodyMed, fontSize: 15, lineHeight: 20, color: C.ink, marginTop: 3 },
  btns: { flexDirection: 'row', gap: 8, marginTop: 14, alignSelf: 'stretch' },
  links: { flexDirection: 'row', justifyContent: 'center', gap: 22, marginTop: 12 },
  link: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  linkT: { fontFamily: F.bodySemi, fontSize: 14.5, color: C.goldDeep },
});
