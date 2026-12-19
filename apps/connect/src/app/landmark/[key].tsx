// A landmark deal as a full-screen story: the landmark opened, then the ones queued after it (?q=key,key,...), as from
// the landmark cards in Latest news. Its address can be shared: app.perfectnations.com/landmark/<key>.
import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { LandmarkPlayer } from '../../components/Landmarks';

export default function LandmarkScreen() {
  const { key, q } = useLocalSearchParams<{ key: string; q?: string }>();
  const queue = typeof q === 'string' && q ? q.split(',').filter((x) => /^[a-z0-9-]{2,40}$/i.test(x)).slice(0, 30) : [];
  return <LandmarkPlayer start={String(key)} queue={queue} />;
}
