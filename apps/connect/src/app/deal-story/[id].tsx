// A Deal Story, full screen: the deal opened, then the deals queued after it (?q=id,id,...), as in the row of Deal Stories
// on Deals. Its address can be shared: app.perfectnations.com/deal-story/<deal>.
import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { DealStoryPlayer } from '../../components/DealStory';

export default function DealStoryScreen() {
  const { id, q } = useLocalSearchParams<{ id: string; q?: string }>();
  const queue = typeof q === 'string' && q ? q.split(',').filter((x) => /^[0-9a-f]{8,64}$/i.test(x)).slice(0, 30) : [];
  return <DealStoryPlayer start={String(id)} queue={queue} />;
}
