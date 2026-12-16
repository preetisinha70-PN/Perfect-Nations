// Perfect Nations app: deal search (15 Dec 2026).
// mode "search": topic buttons narrow the wire; the words typed and their meaning rank what is left. The meaning comes
//   from the gte-small model built into Supabase Edge Functions (no outside service, no key).
// mode "topic": gives a member's saved topic its meaning vector, so new deals can match it by meaning.
// mode "register" (16 Dec 2026): the same for every deal of the capital instruments registers, with the caller's own
//   sign-in, so members get every deal and visitors the preview (public.search_register decides).
// mode "index": gives new or changed deals their meaning vector, then sends topic alerts (woken every minute by
//   pg_cron through private.search_kick, only when something waits). Five deals per call, to stay within the
//   CPU allowance of one function call. The wire first, then the register.
import { createClient } from "npm:@supabase/supabase-js@2";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});
// deno-lint-ignore no-explicit-any
const model = new (globalThis as any).Supabase.ai.Session("gte-small");
const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, x-client-info, apikey, content-type",
  "access-control-allow-methods": "POST, OPTIONS",
};
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...CORS, "content-type": "application/json" } });

async function embed(text: string): Promise<string> {
  const out = await model.run(text.slice(0, 1500), { mean_pool: true, normalize: true });
  return `[${Array.from(out as number[]).join(",")}]`;
}
const list = (x: unknown) => (Array.isArray(x) ? x.filter((s) => typeof s === "string" && s.length <= 80).slice(0, 16) : []);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  // deno-lint-ignore no-explicit-any
  let body: any = {};
  try { body = await req.json(); } catch { /* empty body */ }
  const mode = body?.mode ?? "search";
  try {
    if (mode === "index") {
      // A few deals per call: each function call has a small CPU allowance (private.search_kick calls several times).
      let done = 0;
      const { data, error } = await sb.from("deal_search").select("wire_id, doc, doc_hash").eq("needs_embedding", true).limit(5);
      if (error) throw error;
      for (const r of data ?? []) {
        const v = await embed(r.doc);
        const { error: e2 } = await sb.from("deal_search").update({ embedding: v, embedded_hash: r.doc_hash }).eq("wire_id", r.wire_id);
        if (e2) throw e2;
        done++;
      }
      const { count } = await sb.from("deal_search").select("wire_id", { count: "exact", head: true }).eq("needs_embedding", true);
      let alerts = null;
      if (!count) alerts = (await sb.rpc("run_topic_alerts")).data;
      // The register, once the wire is done.
      let reg = 0, regWaiting = 0;
      if (!count && done === 0) {
        const { data: rs, error: e3 } = await sb.from("register_search").select("deal_id, doc, doc_hash").eq("needs_embedding", true).limit(5);
        if (e3) throw e3;
        for (const r of rs ?? []) {
          const v = await embed(r.doc);
          const { error: e4 } = await sb.from("register_search").update({ embedding: v, embedded_hash: r.doc_hash }).eq("deal_id", r.deal_id);
          if (e4) throw e4;
          reg++;
        }
        regWaiting = (await sb.from("register_search").select("deal_id", { count: "exact", head: true }).eq("needs_embedding", true)).count ?? 0;
      }
      return json({ embedded: done, waiting: count ?? 0, alerts, register: { embedded: reg, waiting: regWaiting } });
    }

    if (mode === "topic") {
      const id = String(body.id ?? "");
      if (!/^[0-9a-f-]{36}$/.test(id)) return json({ error: "No such topic" }, 400);
      const { data } = await sb.from("saved_topics").select("q").eq("id", id).maybeSingle();
      if (!data) return json({ error: "No such topic" }, 404);
      const q = String(data.q ?? "").trim();
      const v = q.length >= 3 ? await embed(q) : null;
      await sb.from("saved_topics").update({ embedding: v }).eq("id", id);
      return json({ ok: true, meaning: !!v });
    }

    if (mode === "register") {
      const q = String(body.q ?? "").slice(0, 200).trim();
      const v = q.length >= 3 ? await embed(q) : null;
      // The caller's own sign-in decides what they may see.
      const asCaller = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
        auth: { persistSession: false },
        global: { headers: { Authorization: req.headers.get("Authorization") ?? `Bearer ${Deno.env.get("SUPABASE_ANON_KEY")}` } },
      });
      const { data, error } = await asCaller.rpc("search_register", {
        q, standards: list(body.standards), regions: list(body.regions),
        nation: typeof body.nation === "string" && body.nation.length <= 80 ? body.nation : null,
        q_embedding: v,
        lim: Math.min(Math.max(Number(body.lim) || 30, 1), 100),
        off: Math.max(Number(body.off) || 0, 0),
      });
      if (error) throw error;
      return json({ results: data ?? [], meaning: !!v });
    }

    const q = String(body.q ?? "").slice(0, 200).trim();
    const v = q.length >= 3 ? await embed(q) : null;
    const { data, error } = await sb.rpc("search_deals", {
      q,
      standards: list(body.standards),
      regions: list(body.regions),
      types: list(body.types),
      capital: body.capital === "public" || body.capital === "private" ? body.capital : null,
      nation_led: body.nation_led === true,
      q_embedding: v,
      lim: Math.min(Math.max(Number(body.lim) || 60, 1), 200),
    });
    if (error) throw error;
    return json({ results: data ?? [], meaning: !!v });
  } catch (e) {
    return json({ error: String((e as Error)?.message ?? e) }, 500);
  }
});
