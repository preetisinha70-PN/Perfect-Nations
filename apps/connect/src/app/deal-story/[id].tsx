// Deal Stories were replaced by the landmark deals on 19 Dec 2026. Links shared to a Deal Story open the deal itself.
import React from 'react';
import { Redirect, useLocalSearchParams } from 'expo-router';

export default function DealStoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <Redirect href={`/deal/${String(id)}`} />;
}
