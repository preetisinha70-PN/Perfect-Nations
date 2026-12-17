// Every deal of one nation's capital instruments register (from the nation page), or of every nation: the Deal
// Database. The website's links carry the words typed and a filter in the address (16 Dec 2026, Preeti Sinha,
// President and CEO: the State of Nations search and the header's Deal Database open here):
// /register?q=outcome%20bond, &source=indigo|ifc|dfc|register, &capital=private|public.
import React, { useEffect } from 'react';
import { useLocalSearchParams, useNavigation } from 'expo-router';
import { Register } from '../components/Register';
import { REG_SOURCES } from '../lib/data';
import { useT } from '../lib/lang';

const one = (v?: string | string[]) => (Array.isArray(v) ? v[0] : v) ?? '';

export default function RegisterScreen() {
  const params = useLocalSearchParams<{ nation?: string; name?: string; q?: string; source?: string; capital?: string }>();
  const nav = useNavigation();
  const t = useT();
  const name = one(params.name);
  const q = one(params.q).slice(0, 200);
  const sources = one(params.source).split(',').filter((s) => REG_SOURCES.some(([k]) => k === s));
  const cap = one(params.capital);
  const capital = cap === 'private' || cap === 'public' ? cap : null;
  useEffect(() => { nav.setOptions({ title: name ? `${t('Every deal')} · ${name}` : t('Every deal') }); }, [name]); // eslint-disable-line react-hooks/exhaustive-deps
  return <Register key={`${q}|${sources.join(',')}|${capital ?? ''}`} nation={one(params.nation) || null} q0={q} sources0={sources} capital0={capital} />;
}
