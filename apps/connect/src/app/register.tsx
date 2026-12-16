// Every deal of one nation's capital instruments register (from the nation page), or of every nation.
import React, { useEffect } from 'react';
import { useLocalSearchParams, useNavigation } from 'expo-router';
import { Register } from '../components/Register';
import { useT } from '../lib/lang';

export default function RegisterScreen() {
  const { nation, name } = useLocalSearchParams<{ nation?: string; name?: string }>();
  const nav = useNavigation();
  const t = useT();
  useEffect(() => { nav.setOptions({ title: name ? `${t('Every deal')} · ${name}` : t('Every deal') }); }, [name]); // eslint-disable-line react-hooks/exhaustive-deps
  return <Register nation={nation ?? null} />;
}
