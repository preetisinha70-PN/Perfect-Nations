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
// 19 Dec 2026: Courses for institutions. Each invitation to a place an institution bought goes once to the address the
// admin entered (people who are already members are told through their own notifications instead); a progress report
// (lessons finished and quiz results) goes to the institution's lead each time an admin asks for one.
// 22 Dec 2026: messages and invitations to private rooms. One alert a conversation until it is opened; a message already
// read in the app is not emailed. The email never gives the words of a message or the name of a room.
// 23 Dec 2026: members are called Co-Designers in every email (Preeti Sinha, Chief Designer: "members should say co-designers").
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
  mention: "mentioned you in the Design Studio",
  message: "sent you a message",
  room_invite: "invited you to a private group",
};

type Note = { id: number; member_id: string; kind: string; post_id: string | null; wire_id: string | null; nation_slug?: string | null; body: string | null; created_at: string; actor_id: string | null; course_id?: string | null; event_id?: string | null; conversation_id?: string | null; read_at?: string | null };

// Notes that cannot wait for the morning email.
const URGENT = new Set(["event_reminder", "event_place", "event_cancelled"]);

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json" } });

function line(n: Note, names: Map<string, string>): { text: string; href: string } {
  const who = (n.actor_id && names.get(n.actor_id)) || "A Co-Designer";
  const text = n.kind === "topic" || n.kind === "pipeline" || n.kind === "moderation" || n.kind === "co_designer" || n.kind === "daily_question" || n.kind === "course_place" || n.kind === "course_offer"
      || (n.kind.startsWith("event_") && n.kind !== "event_request") ? (n.body ?? "An update from Perfect Nations")
    : n.kind === "event_request" ? `${who} ${n.body ?? "registered for an event"}`
    : n.kind === "co_designer_request" ? `${who} ${n.body ?? "asked to become a Co-Designer"}`
    : n.kind === "course_request" ? `${who} ${n.body ?? "asked about a course"}`
    : `${who} ${WORDS[n.kind] ?? "has an update for you"}`;
  const href = n.kind === "pipeline" && n.nation_slug ? `${APP}/dataroom/${n.nation_slug}` : n.event_id ? `${APP}/event/${n.event_id}` : n.post_id ? `${APP}/post/${n.post_id}` : n.wire_id ? `${APP}/deal/${n.wire_id}` : n.kind === "message" && n.conversation_id ? `${APP}/chat/${n.conversation_id}` : n.kind === "room_invite" ? `${APP}/messages` : n.kind.startsWith("connect") ? `${APP}/connections`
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
<tr><td style="padding:20px 22px 6px;font:17px/1.4 Arial,sans-serif;color:#0B3D45">Hello ${esc(first)},<br>${daily ? "Here is what happened in the Design Studio today." : "Here is what is new for you in the Design Studio."}</td></tr>
<tr><td style="padding:0 22px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}</table>${more}</td></tr>
<tr><td style="padding:20px 22px"><a href="${APP}/" style="display:inline-block;background:#E3C258;color:#082A30;font:bold 15px Arial,sans-serif;padding:12px 22px;border-radius:24px;text-decoration:none">Open Perfect Nations</a></td></tr>
<tr><td style="padding:0 22px 22px;font:12.5px/1.5 Arial,sans-serif;color:#53676B">You receive this email as a Co-Designer in the Perfect Nations Design Studio. To change how often, or to stop these emails, open <a href="${APP}/email-settings" style="color:#7E5A0C">Email notifications</a> in the app.<br>Perfect Nations &middot; perfectnations.com</td></tr>
</table></td></tr></table></body></html>`;
  const text = `Hello ${first},\n\n${items.map((i) => `- ${i.text}\n  ${i.href}`).join("\n")}\n\nOpen Perfect Nations: ${APP}/\nTo change how often, or to stop these emails: ${APP}/email-settings\n\nPerfect Nations · perfectnations.com`;
  return { subject, html, text };
}


// The same frame as the notifications: the logo band, the gold line, the body, the footer.
function frame(inner: string, foot: string) {
  return `<!doctype html><html><body style="margin:0;background:#F4ECD8">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F4ECD8"><tr><td align="center" style="padding:20px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#FFFCF2;border-radius:14px;overflow:hidden">
<tr><td style="background:#0B3D45;padding:18px 22px"><img src="${LOGO}" width="40" height="40" alt="Perfect Nations logo" style="vertical-align:middle;border:0">
<span style="font:bold 22px Arial,sans-serif;color:#E3C258;vertical-align:middle;margin-left:10px">Perfect Nations</span></td></tr>
<tr><td style="height:2px;background:#E3C258;font-size:0;line-height:0">&nbsp;</td></tr>
${inner}
<tr><td style="padding:0 22px 22px;font:12.5px/1.5 Arial,sans-serif;color:#53676B">${foot}<br>Perfect Nations &middot; perfectnations.com</td></tr>
</table></td></tr></table></body></html>`;
}
const P = (t: string) => `<tr><td style="padding:14px 22px 0;font:16px/1.5 Arial,sans-serif;color:#0B3D45">${t}</td></tr>`;
const BUTTON = (href: string, label: string) =>
  `<tr><td style="padding:18px 22px"><a href="${href}" style="display:inline-block;background:#E3C258;color:#082A30;font:bold 15px Arial,sans-serif;padding:12px 22px;border-radius:24px;text-decoration:none">${label}</a></td></tr>`;
const longDate = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const nyDate = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "America/New_York" });

type Inst = { id: string; name: string; places: number; lead_name: string | null; lead_email: string | null; join_by: string | null; course: { id: string; title: string } | null };

function inviteMail(email: string, i: Inst) {
  const title = i.course?.title ?? "a Perfect Nations course";
  const href = `${APP}/course/${i.course?.id ?? ""}`;
  const subject = `${i.name} has given you a place in "${title}"`.slice(0, 160);
  const held = i.join_by ? `Your place is held until ${longDate(i.join_by)}.` : "";
  const html = frame(
    P(`Hello,`) +
    P(`<b>${esc(i.name)}</b> has given you a place in <b>${esc(title)}</b>, a course of Making Capital Do Good, taught by Preeti Sinha, President and CEO of Perfect Nations.${i.lead_name ? ` ${esc(i.lead_name)} arranged it.` : ""}`) +
    P(`To open it, join Perfect Nations free with this email address, <b>${esc(email)}</b>. If you are already a Co-Designer, sign in with this address. Every lesson opens as soon as you have joined.${held ? ` ${held}` : ""}`) +
    BUTTON(href, "Open the course") +
    P(`${esc(i.name)} will see your progress in this course: the lessons you finish and your quiz results.`) +
    `<tr><td style="height:14px"></td></tr>`,
    `You receive this email because ${esc(i.name)} gave your address to Perfect Nations for this course.`);
  const text = `Hello,\n\n${i.name} has given you a place in "${title}", a course of Making Capital Do Good, taught by Preeti Sinha, President and CEO of Perfect Nations.${i.lead_name ? ` ${i.lead_name} arranged it.` : ""}\n\nTo open it, join Perfect Nations free with this email address, ${email}. If you are already a Co-Designer, sign in with this address. Every lesson opens as soon as you have joined.${held ? ` ${held}` : ""}\n\nOpen the course: ${href}\n\n${i.name} will see your progress in this course: the lessons you finish and your quiz results.\n\nYou receive this email because ${i.name} gave your address to Perfect Nations for this course.\nPerfect Nations · perfectnations.com`;
  return { subject, html, text };
}

type ReportRow = { email: string; name: string | null; status: string; joined_at: string | null; done: number; total: number; score: number | null; out_of: number | null; last_at: string | null };

function reportMail(i: Inst, rows: ReportRow[]) {
  const title = i.course?.title ?? "the course";
  const total = rows[0]?.total ?? 0;
  const joined = rows.filter((r) => r.status === "joined");
  const finished = joined.filter((r) => total && r.done >= total).length;
  const started = joined.filter((r) => r.done > 0 && !(total && r.done >= total)).length;
  const first = (i.lead_name ?? "").split(" ")[0] || "there";
  const today = nyDate(new Date());
  const cell = "padding:9px 8px;border-bottom:1px solid #E6DCC2;font:14px/1.35 Arial,sans-serif;color:#0B3D45;vertical-align:top";
  const head = "padding:8px;border-bottom:2px solid #E3C258;font:bold 12px Arial,sans-serif;letter-spacing:.5px;text-transform:uppercase;color:#7E5A0C;text-align:left";
  const tr = rows.map((r) => {
    const who = r.status === "joined" ? esc(r.name ?? r.email) : `${esc(r.email)}<br><span style="color:#53676B">Invited, not yet joined</span>`;
    const quiz = r.out_of ? `${r.score ?? 0}/${r.out_of}` : "&ndash;";
    const last = r.last_at ? new Date(r.last_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "America/New_York" }) : "&ndash;";
    return `<tr><td style="${cell}">${who}</td><td style="${cell}">${r.status === "joined" ? `${r.done} of ${r.total}` : "&ndash;"}</td><td style="${cell}">${quiz}</td><td style="${cell}">${last}</td></tr>`;
  }).join("");
  const subject = `Progress report: ${i.name} in "${title}"`.slice(0, 160);
  const html = frame(
    P(`Hello ${esc(first)},`) +
    P(`Here is where the ${i.places} places of <b>${esc(i.name)}</b> in <b>${esc(title)}</b> (${total} lessons) stand on ${today}.`) +
    P(`<b>${joined.length}</b> of ${i.places} places taken &middot; <b>${finished}</b> finished the course &middot; <b>${started}</b> under way &middot; <b>${rows.length - joined.length}</b> invited, not yet joined`) +
    `<tr><td style="padding:14px 22px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><th style="${head}">Participant</th><th style="${head}">Lessons</th><th style="${head}">Quiz</th><th style="${head}">Last lesson</th></tr>${tr}</table></td></tr>` +
    BUTTON(`${APP}/course/${i.course?.id ?? ""}`, "See the course"),
    `Each participant was told that ${esc(i.name)} sees their progress in this course.`);
  const text = `Hello ${first},\n\nHere is where the ${i.places} places of ${i.name} in "${title}" (${total} lessons) stand on ${today}.\n${joined.length} of ${i.places} places taken, ${finished} finished, ${started} under way, ${rows.length - joined.length} invited, not yet joined.\n\n` +
    rows.map((r) => `- ${r.status === "joined" ? (r.name ?? r.email) : `${r.email} (invited, not yet joined)`}: ${r.status === "joined" ? `${r.done} of ${r.total} lessons` : "no lessons yet"}${r.out_of ? `, quiz ${r.score ?? 0} of ${r.out_of}` : ""}`).join("\n") +
    `\n\nPerfect Nations · perfectnations.com`;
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
    .select("id, member_id, kind, post_id, wire_id, nation_slug, body, created_at, actor_id, course_id, event_id, conversation_id, read_at")
    .is("emailed_at", null).gt("created_at", since).order("created_at").limit(500);
  if (error) return json({ error: error.message }, 500);
  const seen = ((notes ?? []) as Note[]).filter((n) => n.kind === "message" && n.read_at);
  if (seen.length && !dry) await sb.from("notifications").update({ emailed_at: new Date().toISOString() }).in("id", seen.map((n) => n.id));
  const list = ((notes ?? []) as Note[]).filter((n) => !(n.kind === "message" && n.read_at));

  const ids = [...new Set(list.flatMap((n) => [n.member_id, n.actor_id]).filter((x): x is string => !!x))];
  const { data: mem } = ids.length ? await sb.from("members").select("id, display_name, email_notes").in("id", ids) : { data: [] };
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
  const smtp = () => client ??= new SMTPClient({ connection: { hostname: "smtp.hostinger.com", port: 465, tls: true, auth: { username: "contact@perfectnations.com", password: pass! } } });
  const out = { sent: 0, skipped_off: 0, waiting_daily: 0, failed: 0, composed: 0, invites: 0, reports: 0 };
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
      const first = (names.get(memberId) ?? "").split(" ")[0] || "Co-Designer";
      const mail = compose(first, ns.map((n) => line(n, names)), p === "daily" && dailyNow);
      if (dry) { if (mail.subject && mail.html) out.composed++; continue; }
      try {
        await smtp().send({ from: FROM, to, subject: mail.subject, content: mail.text, html: mail.html });
        await mark(ns);
        out.sent++;
      } catch (e) {
        out.failed++;
        console.error("send failed", String(e).slice(0, 300));
      }
    }

    // Invitations to institution places, to people who are not yet members (members hear through their notifications).
    const INST = "id, name, places, lead_name, lead_email, join_by, course:courses(id, title)";
    const { data: inv } = await sb.from("course_institution_invites")
      .select(`id, email, institution:course_institutions(${INST})`)
      .eq("status", "invited").is("member_id", null).is("emailed_at", null).order("invited_at").limit(100);
    for (const v of (inv ?? []) as unknown as { id: string; email: string; institution: Inst | null }[]) {
      if (!v.institution) continue;
      const mail = inviteMail(v.email, v.institution);
      if (dry) { if (mail.subject && mail.html) out.composed++; continue; }
      try {
        await smtp().send({ from: FROM, to: v.email, subject: mail.subject, content: mail.text, html: mail.html });
        await sb.from("course_institution_invites").update({ emailed_at: new Date().toISOString() }).eq("id", v.id);
        out.invites++;
      } catch (e) {
        out.failed++;
        console.error("invitation failed", String(e).slice(0, 300));
      }
    }

    // Progress reports an admin asked for, to the institution's lead.
    const { data: asked } = await sb.from("course_institutions")
      .select(`${INST}, report_requested_at, report_sent_at`)
      .not("report_requested_at", "is", null).not("lead_email", "is", null).limit(20);
    for (const i of (asked ?? []) as unknown as (Inst & { report_requested_at: string; report_sent_at: string | null })[]) {
      if (i.report_sent_at && Date.parse(i.report_sent_at) >= Date.parse(i.report_requested_at)) continue;
      const { data: rows, error: re } = await sb.rpc("course_institution_report", { inst: i.id });
      if (re) { out.failed++; console.error("report failed", re.message.slice(0, 200)); continue; }
      const mail = reportMail(i, (rows ?? []) as ReportRow[]);
      if (dry) { if (mail.subject && mail.html) out.composed++; continue; }
      try {
        await smtp().send({ from: FROM, to: i.lead_email!, subject: mail.subject, content: mail.text, html: mail.html });
        await sb.from("course_institutions").update({ report_sent_at: new Date().toISOString() }).eq("id", i.id);
        out.reports++;
      } catch (e) {
        out.failed++;
        console.error("report send failed", String(e).slice(0, 300));
      }
    }
  } finally {
    try { await (client as SMTPClient | null)?.close(); } catch { /* closed */ }
  }
  return json(out);
});
