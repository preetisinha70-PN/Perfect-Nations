// Small building blocks shared by every screen.
import React from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, TextStyle, View, ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { C, F, STD_ICON, moneyParts, stdColor, stdKey } from '../lib/theme';
import { useT } from '../lib/lang';
import { flagUrl, photoUrl } from '../lib/data';
import type { MemberLite } from '../lib/types';

// A member's photo (19 Dec 2026), or their initials until they add one. avatar_path only ever holds a photo that
// passed the AI check; `uri` shows the member their own new photo while it is being checked.
export function Avatar({ m, size = 40, uri }: { m?: (Pick<MemberLite, 'display_name' | 'is_principal'> & { is_chief?: boolean; avatar_path?: string | null }) | null; size?: number; uri?: string | null }) {
  const name = m?.display_name ?? '?';
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('');
  const src = uri ?? (m?.avatar_path ? photoUrl(m.avatar_path) : null);
  const ring = m?.is_principal || m?.is_chief ? 2.5 : 0;
  return (
    <View style={[s.av, { width: size, height: size, borderRadius: size / 2, borderWidth: ring, overflow: 'hidden' }]}>
      <Text style={[s.avT, { fontSize: size * 0.38 }]}>{initials || '?'}</Text>
      {src ? (
        <Image source={{ uri: src }} style={{ position: 'absolute', top: 0, left: 0, width: size - ring * 2, height: size - ring * 2, borderRadius: size / 2 }}
          contentFit="cover" transition={120} accessibilityLabel={`Photo of ${name}`} />
      ) : null}
    </View>
  );
}

export function Flag({ iso2, size = 22 }: { iso2?: string | null; size?: number }) {
  const uri = flagUrl(iso2, size > 30 ? 160 : 80);
  if (!uri) return <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: C.line }} />;
  return <Image source={{ uri }} style={{ width: size, height: size, borderRadius: size / 2, borderWidth: 1, borderColor: C.line }} contentFit="cover" />;
}

export function Chip({ label, onPress, tone = 'line', left }: { label: string; onPress?: () => void; tone?: 'line' | 'gold' | 'earth' | 'terra' | 'solid'; left?: React.ReactNode }) {
  const st = tone === 'solid' ? s.chipSolid : tone === 'gold' ? s.chipGold : tone === 'earth' ? s.chipEarth : tone === 'terra' ? s.chipTerra : s.chipLine;
  const tt = tone === 'solid' ? { color: C.depth } : tone === 'earth' ? { color: C.ivory } : tone === 'terra' ? { color: C.paper } : { color: C.earth };
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={[s.chip, st]} hitSlop={4}>
      {left}
      <Text style={[s.chipT, tt]} numberOfLines={1}>{label}</Text>
    </Pressable>
  );
}

// A headline with its money figures picked out in gold.
export function MoneyText({ text, style, numberOfLines }: { text: string; style?: TextStyle | TextStyle[]; numberOfLines?: number }) {
  return (
    <Text style={style} numberOfLines={numberOfLines}>
      {moneyParts(text).map((p, i) => (p.money ? <Text key={i} style={s.money}>{p.t}</Text> : p.t))}
    </Text>
  );
}

// One of the BASE standards, in its own colour.
export function StdChip({ s: std, on = true, onPress, small }: { s: string; on?: boolean; onPress?: () => void; small?: boolean }) {
  const t = useT();
  const col = stdColor(std, C.earth);
  return (
    <Pressable onPress={onPress} disabled={!onPress} hitSlop={4}
      style={[s.chip, { backgroundColor: on ? col : C.paper, borderColor: col, gap: 5 }, small && { minHeight: 28, paddingHorizontal: 9 }]}>
      {STD_ICON[stdKey(std)] ? <Ionicons name={STD_ICON[stdKey(std)] as any} size={small ? 13 : 15} color={on ? C.paper : col} /> : null}
      <Text style={[s.chipT, { color: on ? C.paper : col }, small && { fontSize: 13 }]} numberOfLines={1}>{t(std)}</Text>
    </Pressable>
  );
}

export function Btn({ label, onPress, kind = 'gold', disabled, style, small }: { label: string; onPress?: () => void; kind?: 'gold' | 'line' | 'earth' | 'danger' | 'gline'; disabled?: boolean; style?: ViewStyle; small?: boolean }) {
  const bg = kind === 'gold' ? C.gold : kind === 'earth' ? C.earth : kind === 'danger' ? C.danger : 'transparent';
  const fg = kind === 'gold' ? C.depth : kind === 'line' ? C.earth : kind === 'gline' ? C.gold : C.paper;
  return (
    <Pressable onPress={onPress} disabled={disabled} style={({ pressed }) => [s.btn, small && s.btnSmall, { backgroundColor: bg, borderColor: kind === 'line' ? C.earth : kind === 'gline' ? C.gold : bg, opacity: disabled ? 0.45 : pressed ? 0.8 : 1 }, style]}>
      <Text style={[s.btnT, small && { fontSize: 14 }, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

export function Kicker({ children, style }: { children: React.ReactNode; style?: TextStyle }) {
  return <Text style={[s.kicker, style]}>{children}</Text>;
}

export function Empty({ title, line, action }: { title: string; line?: string; action?: React.ReactNode }) {
  return (
    <View style={s.empty}>
      <Text style={s.emptyH}>{title}</Text>
      {line ? <Text style={s.emptyL}>{line}</Text> : null}
      {action}
    </View>
  );
}

export function Loading() {
  return <View style={{ padding: 32 }}><ActivityIndicator color={C.earth} /></View>;
}

export type SheetItem = { label: string; onPress: () => void; danger?: boolean };
export function Sheet({ open, onClose, title, items }: { open: boolean; onClose: () => void; title?: string; items: SheetItem[] }) {
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={s.scrim} onPress={onClose}>
        <Pressable style={s.sheet} onPress={() => {}}>
          {title ? <Text style={s.sheetH}>{title}</Text> : null}
          {items.map((it) => (
            <Pressable key={it.label} style={s.sheetI} onPress={() => { onClose(); it.onPress(); }}>
              <Text style={[s.sheetIT, it.danger && { color: C.danger }]}>{it.label}</Text>
            </Pressable>
          ))}
          <Btn label="Close" kind="line" onPress={onClose} style={{ marginTop: 8 }} />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export const s = StyleSheet.create({
  money: { color: C.goldDeep, backgroundColor: 'rgba(227,194,88,0.30)' },
  av: { backgroundColor: C.earth, alignItems: 'center', justifyContent: 'center', borderColor: C.gold },
  avT: { color: C.ivory, fontFamily: F.head },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, minHeight: 28, borderRadius: 14, borderWidth: 1 },
  chipLine: { borderColor: C.line, backgroundColor: C.paper },
  chipSolid: { borderColor: C.gold, backgroundColor: C.gold },
  chipGold: { borderColor: C.gold, backgroundColor: 'rgba(227,194,88,0.18)' },
  chipEarth: { borderColor: C.earth, backgroundColor: C.earth },
  chipTerra: { borderColor: C.terracotta, backgroundColor: C.terracotta },
  chipT: { fontFamily: F.bodySemi, fontSize: 13, maxWidth: 220 },
  btn: { minHeight: 44, paddingHorizontal: 18, borderRadius: 22, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  btnSmall: { minHeight: 36, paddingHorizontal: 14, borderRadius: 18 },
  btnT: { fontFamily: F.head, fontSize: 16, letterSpacing: 0.6, textTransform: 'uppercase', textAlign: 'center' },
  kicker: { fontFamily: F.head, fontSize: 12, letterSpacing: 1.6, textTransform: 'uppercase', color: C.terracotta },
  empty: { padding: 28, alignItems: 'center', gap: 8 },
  emptyH: { fontFamily: F.head, fontSize: 22, color: C.earth, textAlign: 'center' },
  emptyL: { fontFamily: F.body, fontSize: 15, color: C.muted, textAlign: 'center', lineHeight: 21 },
  scrim: { flex: 1, backgroundColor: 'rgba(8,42,48,0.55)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: C.ivory, padding: 18, paddingBottom: 30, borderTopLeftRadius: 22, borderTopRightRadius: 22, borderTopWidth: 3, borderColor: C.gold },
  sheetH: { fontFamily: F.head, fontSize: 13, letterSpacing: 1.6, textTransform: 'uppercase', color: C.terracotta, marginBottom: 6 },
  sheetI: { paddingVertical: 13, borderBottomWidth: 1, borderColor: C.line },
  sheetIT: { fontFamily: F.bodySemi, fontSize: 16, color: C.earth },
});
