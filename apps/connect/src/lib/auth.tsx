// Who is signed in, and their member profile.
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './supabase';
import type { Member } from './types';

type Auth = {
  ready: boolean;
  session: Session | null;
  me: Member | null;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
};
const Ctx = createContext<Auth>({ ready: false, session: null, me: null, refresh: async () => {}, signOut: async () => {} });

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [me, setMe] = useState<Member | null>(null);

  const load = useCallback(async (s: Session | null) => {
    if (!s) { setMe(null); return; }
    const { data } = await supabase.from('members').select('*').eq('id', s.user.id).maybeSingle();
    setMe((data as Member) ?? null);
  }, []);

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
    refresh: async () => load(session),
    signOut: async () => { await supabase.auth.signOut(); setMe(null); },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);
