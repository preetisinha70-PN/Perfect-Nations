// pn-email-notes: sends members their Community notifications and topic alerts by email, from
// contact@perfectnations.com (Hostinger, smtp.hostinger.com, port 465), as well as keeping them in the app's bell.
// Woken every five minutes by private.email_kick() when a notification waits. Each member chooses in Profile >
// Email notifications: as they happen (all waiting notifications in one email), once a day (8 am New York time) or
// never. The mailbox password is the secret PN_SMTP_PASSWORD, which the Steward-General adds in Supabase; until it
// is there, nothing is sent and nothing is marked, so no notification is lost. Message content never travels by
// email. Open the Community (and any alert without its own page) opens the Deals page (the Steward-General,
// 16 Dec 2026). Co-Designer requests reach the Steward-General, and approvals the new Co-Designer, by email too.
// 17 Dec 2026: @mentions reach the member named, and the morning's Question of the Day drafts the Steward-General.
// 18 Dec 2026: Courses. Requests for a place or a live course reach the admins; a confirmed place reaches the member.
// 19 Dec 2026: course_offer, the one email after a member finishes a course's free lesson (price and the link to
// the course on the web app). It is emailed only: the app never shows it (store payment rules).
// 19 Dec 2026: Events. A new event reaches the followers of its nation (or every member when announced); a place
// confirmed, the waiting list, the reminders (a day and an hour before), a cancellation and the report reach the member
// with a place; places taken reach the admins. Each opens the event page. Reminders, places and cancellations go out at
// once even to members who chose one email a day: they cannot wait until the next morning.
// Body {"dry": true} composes without sending or marking and returns only counts (no names or addresses).
import { createClient } from "npm:@supabase/supabase-js@2";
import { SMTPClient } from "https://deno.land/x/denomailer@1.6.0/mod.ts";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const APP = "https://app.perfectnations.com";
const FROM = "Perfect Nations <contact@perfectnations.com>";
const LOGO = "https://perfectnations.com/wp-content/uploads/2026/11/pn-logo-7-stars-e3c258.png";

const WORDS: Record<string, string> = {
  like: "reacted to your post",
  repost: "reposted your post",
  comment: "commented on your post",
  connect_request: "asked to connect with you",
  connect_accept: "accepted your request to connect",
  room_reply: "replied in a deal room",
  mention: "mentioned you in the Community",
};

type Note = { id: number; member_id: string; kind: string; post_id: string | null; wire_id: string | null; body: string | null; created_at: string; actor_id: string | null; course_id?: string | null; event_id?: string | null };

// Notes that cannot wait for the morning email.
const URGENT = new Set(["event_reminder", "event_place", "event_cancelled"]);

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json" } });

function line(n: Note, names: Map<string, string>): { text: string; href: string } {
  const who = (n.actor_id && names.get(n.actor_id)) || "A member";
  const text = n.kind === "topic" || n.kind === "moderation" || n.kind === "co_designer" || n.kind === "daily_question" || n.kind === "course_place" || n.kind === "course_offer"
      || (n.kind.startsWith("event_") && n.kind !== "event_request") ? (n.body ?? "An update from Perfect Nations")
    : n.kind === "event_request" ? `${who} ${n.body ?? "registered for an event"}`
    : n.kind === "co_designer_request" ? `${who} ${n.body ?? "asked to become a Co-Designer"}`
    : n.kind === "course_request" ? `${who} ${n.body ?? "asked about a course"}`
    : `${who} ${WORDS[n.kind] ?? "has an update for you"}`;
  const href = n.event_id ? `${APP}/event/${n.event_id}` : n.post_id ? `${APP}/post/${n.post_id}` : n.wire_id ? `${APP}/deal/${n.wire_id}` : n.kind.startsWith("connect") ? `${APP}/connections`
    : n.kind.startsWith("co_designer") ? `${APP}/co-designer` : n.kind === "daily_question" ? `${APP}/daily-question`
    : n.kind === "course_request" ? `${APP}/courses-admin` : n.kind === "course_place" ? `${APP}/courses`
    : n.kind === "course_offer" ? `${APP}/course/${n.course_id ?? ""}`
    : n.kind === "moderation" ? `${APP}/notifications` : `${APP}/`;
  return { text, href };
}

function compose(first: string, items: { text: string; href: string }[], daily: boolean) {
  const subject = items.length === 1
    ? `Perfect Nations: ${items[0].text}`.slice(0, 140)
    : daily ? `Perfect Nations: your ${items.length} notifications today` : `Perfect Nations: ${items.length} new notifications`;
  const rows = items.slice(0, 25).map((i) =>
    `<tr><td style="padding:12px 0;border-bottom:1px solid #E6DCC2;font:16px/1.4 Arial,sans-serif;color:#0B3D45">${esc(i.text)}<br>` +
    `<a href="${i.href}" style="font:bold 14px Arial,sans-serif;color:#7E5A0C;text-decoration:none">Open &rsaquo;</a></td></tr>`).join("");
  const more = items.length > 25 ? `<p style="font:14px Arial,sans-serif;color:#53676B">and ${items.length - 25} more in the app.</p>` : "";
  const html = `<!doctype html><html><body style="margin:0;background:#F4ECD8">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F4ECD8"><tr><td align="center" style="padding:20px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#FFFCF2;border-radius:14px;overflow:hidden">
<tr><td style="background:#0B3D45;padding:18px 22px"><img src="${LOGO}" width="40" height="40" alt="Perfect Nations logo" style="vertical-align:middle;border:0">
<span style="font:bold 22px Arial,sans-serif;color:#E3C258;vertical-align:middle;margin-left:10px">Perfect Nations</span></td></tr>
<tr><td style="height:2px;background:#E3C258;font-size:0;line-height:0">&nbsp;</td></tr>
<tr><td style="padding:20px 22px 6px;font:17px/1.4 Arial,sans-serif;color:#0B3D45">Hello ${esc(first)},<br>${daily ? "Here is what happened in the Community today." : "Here is what is new for you in the Community."}</td></tr>
<tr><td style="padding:0 22px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}</table>${more}</td></tr>
<tr><td style="padding:20px 22px"><a href="${APP}/" style="display:inline-block;background:#E3C258;color:#082A30;font:bold 15px Arial,sans-serif;padding:12px 22px;border-radius:24px;text-decoration:none">Open the Community</a></td></tr>
<tr><td style="padding:0 22px 22px;font:12.5px/1.5 Arial,sans-serif;color:#53676B">You receive this email as a member of the Perfect Nations Community. To change how often, or to stop these emails, open <a href="${APP}/email-settings" style="color:#7E5A0C">Email notifications</a> in the app.<br>Perfect Nations &middot; perfectnations.com</td></tr>
</table></td></tr></table></body></html>`;
  const text = `Hello ${first},\n\n${items.map((i) => `- ${i.text}\n  ${i.href}`).join("\n")}\n\nOpen the Community: ${APP}/\nTo change how often, or to stop these emails: ${APP}/email-settings\n\nPerfect Nations · perfectnations.com`;
  return { subject, html, text };
}

Deno.serve(async (req) => {
  let body: { dry?: boolean } = {};
  try { body = await req.json(); } catch { /* empty body */ }
  const dry = body?.dry === true;
  const pass = Deno.env.get("PN_SMTP_PASSWORD");
  if (!pass && !dry) return json({ skipped: "PN_SMTP_PASSWORD is not set yet; nothing sent, nothing marked" });

  const since = new Date(Date.now() - 2 * 864e5).toISOString();
  const { data: notes, error } = await sb.from("notifications")
    .select("id, member_id, kind, post_id, wire_id, body, created_at, actor_id, course_id, event_id")
    .is("emailed_at", null).gt("created_at", since).order("created_at").limit(500);
  if (error) return json({ error: error.message }, 500);
  const list = (notes ?? []) as Note[];
  if (!list.length) return json({ sent: 0 });

  const ids = [...new Set(list.flatMap((n) => [n.member_id, n.actor_id]).filter((x): x is string => !!x))];
  const { data: mem } = await sb.from("members").select("id, display_name, email_notes").in("id", ids);
  const names = new Map<string, string>(((mem ?? []) as { id: string; display_name: string }[]).map((m) => [m.id, m.display_name]));
  const pref = new Map<string, string>(((mem ?? []) as { id: string; email_notes: string }[]).map((m) => [m.id, m.email_notes]));

  // Once a day: the first run after 8 am New York time (the sender runs every five minutes).
  const ny = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(new Date());
  const nyHour = Number(ny.find((x) => x.type === "hour")?.value), nyMin = Number(ny.find((x) => x.type === "minute")?.value);
  const dailyNow = nyHour === 8 && nyMin < 5;

  const byMember = new Map<string, Note[]>();
  for (const n of list) (byMember.get(n.member_id) ?? byMember.set(n.member_id, []).get(n.member_id)!).push(n);

  const mark = async (ns: Note[]) => {
    if (!dry) await sb.from("notifications").update({ emailed_at: new Date().toISOString() }).in("id", ns.map((n) => n.id));
  };

  let client: SMTPClient | null = null;
  const out = { sent: 0, skipped_off: 0, waiting_daily: 0, failed: 0, composed: 0 };
  try {
    for (const [memberId, all] of byMember) {
      const p = pref.get(memberId) ?? "instant";
      if (p === "off") { await mark(all); out.skipped_off++; continue; }
      // Once a day: everything waits for the morning, except what cannot wait (event reminders, places, cancellations).
      let ns = all;
      if (p === "daily" && !dailyNow) {
        ns = all.filter((n) => URGENT.has(n.kind));
        if (!ns.length) { out.waiting_daily++; continue; }
      }
      const { data: u } = await sb.auth.admin.getUserById(memberId);
      const to = u?.user?.email;
      if (!to) { await mark(ns); continue; }
      const first = (names.get(memberId) ?? "").split(" ")[0] || "member";
      const mail = compose(first, ns.map((n) => line(n, names)), p === "daily" && dailyNow);
      if (dry) { if (mail.subject && mail.html) out.composed++; continue; }
      try {
        client ??= new SMTPClient({ connection: { hostname: "smtp.hostinger.com", port: 465, tls: true, auth: { username: "contact@perfectnations.com", password: pass! } } });
        await client.send({ from: FROM, to, subject: mail.subject, content: mail.text, html: mail.html });
        await mark(ns);
        out.sent++;
      } catch (e) {
        out.failed++;
        console.error("send failed", String(e).slice(0, 300));
      }
    }
  } finally {
    try { await client?.close(); } catch { /* closed */ }
  }
  return json(out);
});
