// Who is signed in, and their member profile.
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './supabase';
import { myPendingPhoto } from './profilePhoto';
import type { Member } from './types';

type Auth = {
  ready: boolean;
  session: Session | null;
  me: Member | null;
  // The member's new profile photo while the AI check runs (only they see it); null once it has passed or failed.
  myNewPhoto: string | null;
  setMyNewPhoto: (uri: string | null) => void;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
};
const Ctx = createContext<Auth>({ ready: false, session: null, me: null, myNewPhoto: null, setMyNewPhoto: () => {}, refresh: async () => {}, signOut: async () => {} });

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [me, setMe] = useState<Member | null>(null);
  const [localPhoto, setLocalPhoto] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);

  const load = useCallback(async (s: Session | null) => {
    if (!s) { setMe(null); setPending(null); setLocalPhoto(null); return; }
    const [{ data }, waiting] = await Promise.all([
      supabase.from('members').select('*').eq('id', s.user.id).maybeSingle(),
      myPendingPhoto(s.user.id).catch(() => null),
    ]);
    setMe((data as Member) ?? null);
    setPending(waiting);
    if (!waiting) setLocalPhoto(null);
  }, []);

  // While a new photo waits for its check, look again every 15 seconds (the check usually takes under a minute).
  useEffect(() => {
    if (!session || !(pending || localPhoto)) return;
    const t = setInterval(() => { load(session); }, 15000);
    return () => clearInterval(t);
  }, [session, pending, localPhoto, load]);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session);
      await load(data.session);
      setReady(true);
    });
    // Keep the same session object while the same member stays signed in, so screens do not reload (and live
    // channels do not resubscribe) each time the sign-in token is refreshed.
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession((prev) => (prev && s && prev.user.id === s.user.id ? prev : s));
      load(s);
    });
    return () => sub.subscription.unsubscribe();
  }, [load]);

  const value: Auth = {
    ready,
    session,
    me,
    myNewPhoto: localPhoto ?? pending,
    setMyNewPhoto: (uri) => { setLocalPhoto(uri); if (!uri) setPending(null); },
    refresh: async () => load(session),
    signOut: async () => { await supabase.auth.signOut(); setMe(null); setPending(null); setLocalPhoto(null); },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);
