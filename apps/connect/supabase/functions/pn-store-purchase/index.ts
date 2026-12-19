// pn-store-purchase: checks a course purchase made in the Google Play app (and, later, the App Store app) with the
// store itself, records it, and opens the course for the member (course_enrolments, source 'play'). Called by the
// phone app (src/lib/store.native.ts) with the member's sign-in; the phone finishes (acknowledges) the purchase only
// after this answers ok. Preeti Sinha, 19 Dec 2026: "I would like options 1 2 and 3" (3 = buying in the store apps).
//
// Needs the secret GOOGLE_PLAY_SERVICE_ACCOUNT_JSON: the JSON key of a Google Cloud service account that is a user
// of the Perfect Nations Play Console account with "View financial data" and "Manage orders and subscriptions".
// The Steward-General adds it in Supabase herself. Without it the function answers 503 and nothing is recorded, so
// the phone does not finish the purchase (Google refunds purchases that are not acknowledged within three days).
import { createClient } from "npm:@supabase/supabase-js@2";
import { SignJWT, importPKCS8 } from "npm:jose@5";

const PACKAGE = "com.perfectnations.app";
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "authorization, x-client-info, apikey, content-type" };
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", ...CORS } });

let cached: { token: string; until: number } | null = null;
async function googleToken(): Promise<string | null> {
  const raw = Deno.env.get("GOOGLE_PLAY_SERVICE_ACCOUNT_JSON");
  if (!raw) return null;
  if (cached && cached.until > Date.now() + 60_000) return cached.token;
  const sa = JSON.parse(raw) as { client_email: string; private_key: string };
  const key = await importPKCS8(sa.private_key, "RS256");
  const now = Math.floor(Date.now() / 1000);
  const assertion = await new SignJWT({ scope: "https://www.googleapis.com/auth/androidpublisher" })
    .setProtectedHeader({ alg: "RS256", typ: "JWT" })
    .setIssuer(sa.client_email).setAudience("https://oauth2.googleapis.com/token")
    .setIssuedAt(now).setExpirationTime(now + 3600).sign(key);
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion }),
  });
  const t = await r.json() as { access_token?: string; expires_in?: number };
  if (!t.access_token) throw new Error("Google sign-in for the Play check failed");
  cached = { token: t.access_token, until: Date.now() + (t.expires_in ?? 3600) * 1000 };
  return cached.token;
}

type PlayPurchase = {
  purchaseState?: number; acknowledgementState?: number; orderId?: string; purchaseTimeMillis?: string;
  obfuscatedExternalAccountId?: string; regionCode?: string;
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);

  const jwt = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data: who } = await sb.auth.getUser(jwt);
  const member = who?.user?.id;
  if (!member) return json({ error: "Please sign in" }, 401);

  let body: { store?: string; productId?: string; purchaseToken?: string } = {};
  try { body = await req.json(); } catch { /* empty */ }
  const { store, productId, purchaseToken } = body;
  if (!store || !productId || !purchaseToken || purchaseToken.length > 4096 || !/^[a-z0-9_.]{1,139}$/.test(productId)) {
    return json({ error: "Missing or malformed purchase" }, 400);
  }

  const { data: course } = await sb.from("courses").select("id, price_usd").eq("store_product_id", productId).maybeSingle();
  if (!course) return json({ error: "No course has this product" }, 404);

  const { data: seen } = await sb.from("store_purchases").select("member_id, state").eq("purchase_token", purchaseToken).maybeSingle();
  if (seen && seen.member_id && seen.member_id !== member) return json({ error: "This purchase belongs to another account" }, 409);

  if (store !== "play") return json({ error: "App Store purchases are not open yet" }, 501);

  let token: string | null;
  try { token = await googleToken(); } catch (e) { console.error(String(e).slice(0, 200)); return json({ error: "The store check failed" }, 502); }
  if (!token) return json({ error: "Store checks are not set up yet" }, 503);

  const base = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PACKAGE}/purchases/products/${encodeURIComponent(productId)}/tokens/${encodeURIComponent(purchaseToken)}`;
  const r = await fetch(base, { headers: { authorization: `Bearer ${token}` } });
  if (!r.ok) { console.error("play get", r.status, (await r.text()).slice(0, 300)); return json({ error: "Google Play did not confirm this purchase" }, 402); }
  const p = await r.json() as PlayPurchase;
  if (p.purchaseState === 2) return json({ pending: true }, 202);
  if (p.purchaseState !== 0) return json({ error: "This purchase was cancelled" }, 402);
  if (p.obfuscatedExternalAccountId && p.obfuscatedExternalAccountId !== member) return json({ error: "This purchase belongs to another account" }, 409);

  const now = new Date().toISOString();
  const { error: e1 } = await sb.from("store_purchases").upsert({
    store: "play", product_id: productId, purchase_token: purchaseToken, order_id: p.orderId ?? null, course_id: course.id,
    member_id: member, state: "purchased", amount_usd: course.price_usd, region: p.regionCode ?? null,
    purchased_at: p.purchaseTimeMillis ? new Date(Number(p.purchaseTimeMillis)).toISOString() : null, checked_at: now,
  }, { onConflict: "purchase_token" });
  if (e1) { console.error("record", e1.message); return json({ error: "The purchase could not be recorded" }, 500); }

  const { error: e2 } = await sb.from("course_enrolments").upsert({
    course_id: course.id, member_id: member, status: "active", source: "play", amount_usd: course.price_usd,
    decided_at: now, decided_by: null, note: p.orderId ? `Google Play order ${p.orderId}` : "Google Play",
  }, { onConflict: "course_id,member_id" });
  if (e2) { console.error("open", e2.message); return json({ error: "The course could not be opened" }, 500); }

  if (p.acknowledgementState === 0) {
    const a = await fetch(`${base}:acknowledge`, { method: "POST", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" }, body: "{}" });
    if (!a.ok) console.error("play acknowledge", a.status, (await a.text()).slice(0, 200));
  }
  return json({ ok: true, course_id: course.id });
});
