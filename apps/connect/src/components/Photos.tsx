// Photos in a post: one photo across the card, several to swipe through with a counter, and tap to see them full
// screen. Others see a photo only once the AI check has passed; the author sees theirs at once, marked while it waits.
import React, { useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, F } from '../lib/theme';
import { photoUrl } from '../lib/data';
import type { AssetPicture, Photo, Post } from '../lib/types';

export const visiblePhotos = (photos: Photo[] | undefined, mine: boolean) =>
  (photos ?? []).filter((p) => (p.ai_status === 'ok' && !p.is_hidden) || (mine && p.ai_status === 'pending')).sort((a, b) => a.position - b.position);

// The pictures of a nation's assets on a Question of the Day, as photos: the asset asked about comes first.
export const assetPhotos = (pictures: AssetPicture[] | null | undefined): Photo[] =>
  (pictures ?? []).map((a, k) => ({ id: `asset-${k}-${a.url}`, path: a.url, width: 768, height: 576, position: k, ai_status: 'ok', is_hidden: false, caption: `${a.name} · ${a.nation}`, alt: a.alt }));

// Everything pictured in a post: the asset pictures, then the member's own photos the reader may see.
export const postPhotos = (p: Pick<Post, 'pictures' | 'photos'>, mine: boolean) => [...assetPhotos(p.pictures), ...visiblePhotos(p.photos, mine)];

// Instagram's range: from a little taller than square (4:5) to wide (1.91:1).
const ratioOf = (p?: Photo) => {
  const r = p?.width && p?.height ? p.width / p.height : 1;
  return Math.min(1.91, Math.max(0.8, r));
};

export function PostPhotos({ photos }: { photos: Photo[] }) {
  const [w, setW] = useState(0);
  const [i, setI] = useState(0);
  const [open, setOpen] = useState<number | null>(null);
  if (!photos.length) return null;
  const ratio = ratioOf(photos[0]);
  const h = w ? w / ratio : 0;
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ marginTop: 10 }}>
      {w ? (
        photos.length === 1 ? (
          <Pressable onPress={() => setOpen(0)}>
            <Shot p={photos[0]} width={w} height={h} />
          </Pressable>
        ) : (
          <View>
            <FlatList
              data={photos}
              keyExtractor={(p) => p.id}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={(e) => setI(Math.round(e.nativeEvent.contentOffset.x / w))}
              onScroll={(e) => setI(Math.round(e.nativeEvent.contentOffset.x / w))}
              scrollEventThrottle={64}
              renderItem={({ item, index }) => (
                <Pressable onPress={() => setOpen(index)}>
                  <Shot p={item} width={w} height={h} />
                </Pressable>
              )}
            />
            <View style={st.count}><Text style={st.countT}>{i + 1}/{photos.length}</Text></View>
            <View style={st.dots}>
              {photos.map((p, k) => <View key={p.id} style={[st.dot, k === i && st.dotOn]} />)}
            </View>
          </View>
        )
      ) : (
        <View style={{ aspectRatio: ratio }} />
      )}
      <Viewer photos={photos} start={open} onClose={() => setOpen(null)} />
    </View>
  );
}

function Shot({ p, width, height }: { p: Photo; width: number; height: number }) {
  return (
    <View style={{ width, height, backgroundColor: C.ivory }}>
      <Image source={{ uri: photoUrl(p.path) }} style={{ width, height }} contentFit="cover" transition={150} accessibilityLabel={p.alt ?? 'Photo in the post'} />
      {p.caption ? (
        <View style={st.cap} pointerEvents="none">
          <Text style={st.capT} numberOfLines={1}>{p.caption}</Text>
          <Text style={st.capC}>Image: Perfect Nations</Text>
        </View>
      ) : null}
      {p.ai_status === 'pending' ? (
        <View style={st.wait}>
          <Ionicons name="shield-checkmark-outline" size={15} color={C.paper} />
          <Text style={st.waitT}>Being checked: only you can see this photo for now</Text>
        </View>
      ) : null}
    </View>
  );
}

function Viewer({ photos, start, onClose }: { photos: Photo[]; start: number | null; onClose: () => void }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [i, setI] = useState(0);
  return (
    <Modal visible={start !== null} transparent={false} animationType="fade" onRequestClose={onClose} onShow={() => setI(start ?? 0)}>
      <View style={{ flex: 1, backgroundColor: '#000' }}>
        {start !== null ? (
          <FlatList
            data={photos}
            keyExtractor={(p) => p.id}
            horizontal
            pagingEnabled
            initialScrollIndex={start}
            getItemLayout={(_, k) => ({ length: width, offset: width * k, index: k })}
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(e) => setI(Math.round(e.nativeEvent.contentOffset.x / width))}
            renderItem={({ item }) => (
              <View style={{ width, height, justifyContent: 'center' }}>
                <Image source={{ uri: photoUrl(item.path) }} style={{ width, height: height - insets.top - insets.bottom }} contentFit="contain" />
              </View>
            )}
          />
        ) : null}
        <Pressable onPress={onClose} hitSlop={12} style={[st.close, { top: insets.top + 12 }]}>
          <Ionicons name="close" size={28} color="#fff" />
        </Pressable>
        {photos.length > 1 ? <Text style={[st.vCount, { top: insets.top + 18 }]}>{i + 1} of {photos.length}</Text> : null}
      </View>
    </Modal>
  );
}

// The photo grid on a profile: three across, square, newest first; tap opens the post.
export function PhotoGrid({ photos, onOpen }: { photos: Photo[]; onOpen: (p: Photo) => void }) {
  const [w, setW] = useState(0);
  const size = w ? (w - 4) / 3 : 0;
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={st.grid}>
      {size ? photos.map((p) => (
        <Pressable key={p.id} onPress={() => onOpen(p)} style={{ width: size, height: size }}>
          <Image source={{ uri: photoUrl(p.path) }} style={{ width: size, height: size, backgroundColor: C.ivory }} contentFit="cover" />
          {p.ai_status === 'pending' ? <View style={st.gridWait}><Ionicons name="time-outline" size={16} color={C.paper} /></View> : null}
        </Pressable>
      )) : null}
    </View>
  );
}

const st = StyleSheet.create({
  count: { position: 'absolute', top: 10, right: 10, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 11, backgroundColor: 'rgba(8,42,48,0.72)' },
  countT: { fontFamily: F.bodySemi, fontSize: 12.5, color: C.paper },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 5, paddingTop: 8 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(11,61,69,0.25)' },
  dotOn: { backgroundColor: C.earth, width: 8 },
  cap: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingHorizontal: 12, paddingVertical: 7, backgroundColor: 'rgba(8,42,48,0.72)' },
  capT: { flexShrink: 1, fontFamily: F.head, fontSize: 15, letterSpacing: 0.4, color: C.gold },
  capC: { fontFamily: F.body, fontSize: 11.5, color: C.paper },
  wait: { position: 'absolute', left: 8, right: 8, bottom: 8, flexDirection: 'row', alignItems: 'center', gap: 6, padding: 8, borderRadius: 10, backgroundColor: 'rgba(8,42,48,0.78)' },
  waitT: { flex: 1, fontFamily: F.bodySemi, fontSize: 12.5, color: C.paper },
  close: { position: 'absolute', left: 14, width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
  vCount: { position: 'absolute', alignSelf: 'center', fontFamily: F.bodySemi, fontSize: 15, color: '#fff' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 2 },
  gridWait: { position: 'absolute', right: 5, top: 5, width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(8,42,48,0.7)', alignItems: 'center', justifyContent: 'center' },
});
