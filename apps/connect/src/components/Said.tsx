// A member's words: shown in English when written in another language, with the original one tap away. Nations,
// @mentions, #hashtags and money figures can be tapped (RichText).
import React, { useState } from 'react';
import { Pressable, Text, TextStyle, View } from 'react-native';
import { C, F } from '../lib/theme';
import { LANG_NAMES } from '../lib/data';
import { RichText } from './RichText';

export function Said({ body, body_en, lang, style, lines }: { body: string; body_en?: string | null; lang?: string | null; style?: TextStyle; lines?: number }) {
  const [orig, setOrig] = useState(false);
  const translated = !!body_en && !!lang && lang !== 'en';
  return (
    <View>
      <RichText text={translated && !orig ? body_en! : body} style={[{ fontFamily: F.body, fontSize: 16, lineHeight: 23, color: C.ink }, style ?? {}]} numberOfLines={lines} light={style?.color === C.ivory} />
      {translated ? (
        <Pressable onPress={() => setOrig(!orig)} hitSlop={6}>
          <Text style={{ fontFamily: F.bodySemi, fontSize: 12.5, color: C.goldDeep, marginTop: 4 }}>
            {orig ? 'See English' : `Translated from ${LANG_NAMES[lang!] ?? lang} · See original`}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}
