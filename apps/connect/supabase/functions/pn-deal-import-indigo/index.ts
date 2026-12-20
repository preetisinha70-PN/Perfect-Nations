// pn-deal-import-indigo v1: every impact bond in the world into the Perfect Nations deal database (the Steward-General,
// 16 Dec 2026: "the educate girls social impact bond, the quality of education QEB outcome bond from India, and there
// are around 300 outcome bonds out there ... bring those into ... the database of deals so that they're also in the app").
// Source: the INDIGO Impact Bond Dataset, Government Outcomes Lab, University of Oxford, licensed CC BY 4.0
// (https://golab.bsg.ox.ac.uk/knowledge-bank/indigo/impact-bond-dataset-v2). One deal per impact bond and nation;
// amounts exactly as the dataset states them, in their own currency; investors, outcome payers and service providers
// by name; a link to the bond's own page on the GO Lab site.
// Body {"dry": true} maps without writing and returns counts and the Educate Girls and Quality Education India bonds.
// Called by private.run_deal_import('indigo') (pg_cron, every Sunday), which logs every run in private.import_runs.
// The instrument written here is not the last word (19 Dec 2026): the trigger pn_keep_indigo_bond_type on public.deals
// sets each bond's type from private.indigo_bond_type() (the reviewed types in private.impact_bond_types; social impact
// bonds in high-income nations; GO Lab's and the World Bank's definitions), because the rule below labelled more than
// 280 government-commissioned social impact bonds "Development impact bond". Migration 20261220_32_pn_bond_types.sql.
import { createClient } from "npm:@supabase/supabase-js@2";
import { strFromU8, unzipSync } from "npm:fflate@0.8.2";
import { parse } from "jsr:@std/csv@1";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const ZIP = "https://golab-indigo-data-store.herokuapp.com/app/all_public_data_file_per_data_type_csv.zip";
const LISTING = "https://golab-indigo-data-store.herokuapp.com/app/project_download";
const PAGE = (id: string) => `https://golab.bsg.ox.ac.uk/knowledge-bank/indigo/impact-bond-dataset-v2/${id}/`;
const NOTE = "Source: INDIGO Impact Bond Dataset, Government Outcomes Lab, University of Oxford (CC BY 4.0)";
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json" } });

type Rec = Record<string, string>;
function table(files: Record<string, Uint8Array>, name: string): Rec[] {
  const b = files[name];
  if (!b) throw new Error(`INDIGO file missing: ${name}`);
  const rows = parse(strFromU8(b).replace(/^\uFEFF/, "")) as string[][];
  const head = rows[0].map((h) => h.trim());
  return rows.slice(1).filter((r) => r.some((c) => c)).map((r) => Object.fromEntries(head.map((h, i) => [h, (r[i] ?? "").trim()])));
}
// The value of the first column whose name contains every given part.
function col(r: Rec, ...parts: string[]): string {
  const k = Object.keys(r).find((h) => parts.every((p) => h.toLowerCase().includes(p.toLowerCase())) && !/source id|notes/i.test(h));
  return k ? r[k] : "";
}
const num = (s: string) => { const n = Number(String(s).replace(/,/g, "")); return Number.isFinite(n) && s !== "" ? n : null; };
const money = (cur: string, amt: number | null) => (amt == null ? "" : `${cur || ""} ${amt.toLocaleString("en-US", { maximumFractionDigits: 2 })}`.trim());
function when(s: string): { y: number; m: number | null; text: string } | null {
  const a = /^(\d{4})(?:-(\d{2}))?/.exec(s);
  if (!a) return null;
  const y = +a[1], m = a[2] ? +a[2] : null;
  return { y, m, text: m ? `${MONTHS[m - 1]} ${y}` : String(y) };
}
const ORDER = ["Food", "Water", "Shelter", "Energy", "Education", "Health", "Livelihood"];
function standardsFor(sector: string, text: string): string[] {
  const s = sector.toLowerCase(), t = `${sector} ${text}`.toLowerCase();
  const out: string[] = [];
  const add = (x: string) => { if (!out.includes(x)) out.push(x); };
  if (/homeless|housing/.test(s)) add("Shelter");
  if (/educat/.test(s)) add("Education");
  if (/health/.test(s)) add("Health");
  if (/\b(water|sanitation)\b/.test(t)) add("Water");
  if (/\b(agricultur\w*|farm\w*|food|nutrition|coffee|cocoa)\b/.test(t)) add("Food");
  if (/\b(clean cooking|cookstoves?|solar|energy|electric\w*)\b/.test(t)) add("Energy");
  if (!out.length && /\b(school\w*|learning|literacy|education)\b/.test(t)) add("Education");
  if (!out.length && /\b(health\w*|hospital|malaria|tuberculosis|hiv|diabetes|maternal|newborn)\b/.test(t)) add("Health");
  if (!out.length) add("Livelihood");
  return out.slice(0, 2).sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
}

Deno.serve(async (req) => {
  let body: { dry?: boolean } = {};
  try { body = await req.json(); } catch { /* none */ }
  try {
    const r = await fetch(ZIP, { headers: { "user-agent": "PerfectNations-DealDatabase/1.0 (contact@perfectnations.com)" } });
    if (!r.ok) throw new Error(`INDIGO download ${r.status}`);
    const files = unzipSync(new Uint8Array(await r.arrayBuffer()));
    const projects = table(files, "projects.csv");
    const orgs = new Map(table(files, "organisations.csv").map((o) => [o["ID"], { name: o["Name"] || o["Trading Name"], country: o["Country"] }]));
    const roles = new Map<string, { investors: Set<string>; payers: Set<string>; providers: Set<string>; payerKinds: Set<string> }>();
    const role = (pid: string) => { if (!roles.has(pid)) roles.set(pid, { investors: new Set(), payers: new Set(), providers: new Set(), payerKinds: new Set() }); return roles.get(pid)!; };
    for (const x of table(files, "projects_investments.csv")) { const o = col(x, "organisation id"); if (o) role(x["Project ID"]).investors.add(o); }
    for (const x of table(files, "projects_outcome_payment_commitments.csv")) {
      const o = col(x, "organisation id"); if (!o) continue;
      const rr = role(x["Project ID"]); rr.payers.add(o);
      const k = col(x, "role category"); if (k) rr.payerKinds.add(`${k}|${orgs.get(o)?.country ?? ""}`);
    }
    for (const x of table(files, "projects_service_provisions.csv")) { const o = col(x, "organisation id"); if (o) role(x["Project ID"]).providers.add(o); }
    // The nations of each bond: its delivery locations, then the project listing's Countries column.
    const where = new Map<string, Set<string>>();
    const put = (pid: string, codes: string) => {
      for (const c of codes.split(/[,;\s]+/).map((v) => v.trim().toUpperCase()).filter((v) => /^[A-Z]{2}$/.test(v))) {
        if (!where.has(pid)) where.set(pid, new Set()); where.get(pid)!.add(c);
      }
    };
    for (const x of table(files, "projects_delivery_locations.csv")) put(x["Project ID"], col(x, "country"));
    const lr = await fetch(LISTING, { headers: { "user-agent": "PerfectNations-DealDatabase/1.0 (contact@perfectnations.com)" } });
    if (lr.ok) {
      const rows = parse((await lr.text()).replace(/^\uFEFF/, "")) as string[][];
      const h = rows[0].map((v) => v.trim()), iId = h.indexOf("ID"), iC = h.indexOf("Countries");
      if (iId >= 0 && iC >= 0) for (const r of rows.slice(1)) if (!where.has(r[iId])) put(r[iId], r[iC] ?? "");
    }

    const { data: nl, error } = await sb.from("nation_languages").select("nation_slug, iso2");
    if (error) throw new Error("nation_languages: " + error.message);
    const byIso = new Map((nl as { nation_slug: string; iso2: string }[]).map((n) => [n.iso2.toUpperCase(), n.nation_slug]));

    const out: Record<string, unknown>[] = [];
    let noNation = 0;
    const stages: Record<string, number> = {}, sectors: Record<string, number> = {}, missingIso: Record<string, number> = {};
    for (const p of projects) {
      const id = p["ID"];
      if (!id) continue;
      const isos = [...(where.get(id) ?? [])];
      if (!isos.length) for (const c of col(p, "jurisdiction", "value").split(/[,;\s]+/)) if (/^[A-Za-z]{2}$/.test(c.trim())) isos.push(c.trim().toUpperCase());
      const slugs = [...new Set(isos.map((i) => { const s = byIso.get(i); if (!s) missingIso[i] = (missingIso[i] ?? 0) + 1; return s; }).filter(Boolean) as string[])];
      if (!slugs.length) { noNation++; continue; }
      const name = col(p, "impact bond name").replace(/\s+/g, " ").trim();
      const alt = col(p, "alternative names").replace(/\s+/g, " ").trim();
      const title = /impact bond|outcome/i.test(name) || !/impact bond/i.test(alt) ? name : alt.split(/[;\n]/)[0].trim();
      const stage = col(p, "stage of development");
      stages[stage] = (stages[stage] ?? 0) + 1;
      const sector = col(p, "policy sector");
      sectors[sector] = (sectors[sector] ?? 0) + 1;
      const d = when(col(p, "date outcomes contract signed")) ?? when(col(p, "date contracts between all parties signed")) ?? when(col(p, "start date of service provision"));
      const invCur = col(p, "total investment commitment", "currency");
      const invExact = num(col(p, "total investment commitment", "amount - exact"));
      const invMin = num(col(p, "total investment commitment", "amount - min")), invMax = num(col(p, "total investment commitment", "amount - max"));
      const invested = invExact != null ? money(invCur, invExact) : invMin != null && invMax != null ? `${money(invCur, invMin)} to ${invMax.toLocaleString("en-US")}` : "";
      const maxPay = money(col(p, "maximum potential outcome payment", "currency"), num(col(p, "maximum potential outcome payment", "amount - (value)")));
      const paid = money(col(p, "total outcome payments made", "currency"), num(col(p, "total outcome payments made", "amount - (value)")));
      const retType = col(p, "maximum potential return type"), ret = num(col(p, "maximum potential return - (value)"));
      const reached = num(col(p, "actual number of unique service users"));
      const target = num(col(p, "targeted number of unique service users"));
      const rr = roles.get(id);
      const names = (s?: Set<string>) => [...(s ?? [])].map((o) => orgs.get(o)?.name).filter(Boolean) as string[];
      const investors = names(rr?.investors), payers = names(rr?.payers), providers = names(rr?.providers);
      const domesticGov = [...(rr?.payerKinds ?? [])].some((k) => /government|public/i.test(k) && isos.includes((k.split("|")[1] || "").toUpperCase()));
      const instrument = /development impact bond/i.test(`${name} ${alt}`) ? "Development impact bond"
        : /social impact bond/i.test(`${name} ${alt}`) ? "Social impact bond"
        : rr?.payers.size ? (domesticGov ? "Social impact bond" : "Development impact bond") : "Impact bond";
      const many = slugs.length > 1;
      const intervention = col(p, "intervention");
      for (const slug of slugs) {
        out.push({
          id: many ? `indigo-${id}-${slug}` : `indigo-${id}`, source: "indigo", source_id: many ? `${id}-${slug}` : id, nation_slug: slug,
          deal: title || id, company: providers[0] ?? null,
          detail: [instrument, sector, d ? `outcomes contract signed ${d.text}` : "",
            investors.length ? `investors: ${investors.join(", ")}` : "", payers.length ? `outcome payers: ${payers.join(", ")}` : "",
            providers.length ? `service providers: ${providers.join(", ")}` : "",
            maxPay ? `maximum outcome payments ${maxPay}` : "", paid ? `outcome payments made ${paid}` : "",
            ret != null && retType ? `maximum return ${retType === "IRR" ? `${Number((ret * 100).toFixed(2))}% IRR` : `${ret} (${retType})`}` : "",
            target ? `${target.toLocaleString("en-US")} people targeted` : "", reached ? `${reached.toLocaleString("en-US")} people reached` : "",
            many ? `one of ${slugs.length} nations in this bond` : "", `INDIGO ${id}`].filter(Boolean).join(" \u00b7 "),
          summary: intervention ? intervention.slice(0, 600) : null,
          amount: invested ? `${invested} invested` : maxPay ? `Up to ${maxPay} in outcome payments` : null,
          has_amount: !!(invested || maxPay),
          status: stage || null, funder_type: "impact", funders: [...new Set([...investors, ...payers])], named_parties: [...new Set([...providers, ...investors, ...payers])],
          date_text: d?.text ?? null, year: d?.y ?? null, month: d?.m ?? null,
          standards: standardsFor(sector, `${name} ${alt} ${intervention}`),
          url: PAGE(id), capital: "private", instrument, note: NOTE,
        });
      }
    }
    const std: Record<string, number> = {};
    for (const x of out) for (const s of x.standards as string[]) std[s] = (std[s] ?? 0) + 1;
    const res = { source: "indigo", fetched: projects.length, mapped: out.length, skipped: { no_nation: noNation }, standards: std, stages, sectors, missingIso };
    if (body.dry) return json({ ...res, samples: out.filter((x) => /INDIGO-POJ-003[56]\b/.test(String(x.source_id))) });
    const now = new Date().toISOString();
    let upserted = 0;
    for (let i = 0; i < out.length; i += 500) {
      const batch = out.slice(i, i + 500).map((x, k) => ({ ...x, position: 400000 + i + k, register_position: 400000 + i + k, is_preview: false, synced_at: now, imported_at: now }));
      const { error: e } = await sb.from("deals").upsert(batch, { onConflict: "id" });
      if (e) throw new Error(`upsert at ${i}: ${e.message}`);
      upserted += batch.length;
    }
    return json({ ...res, upserted });
  } catch (e) {
    return json({ source: "indigo", error: String(e).slice(0, 500) }, 500);
  }
});
