// pn-deal-import v9 (19 Dec 2026, Preeti Sinha: "Can we make the pipeline across all nations more vibrant and current?",
// then "Yes all 1 to 6"): adds wb, the World Bank's projects (Projects API v3): its pipeline with the planned Board dates,
// and the projects its Board approved since 1 July 2025, so a deal moves from coming to market to approved by itself.
// A project already on a nation's register (its P number) is skipped there; one that leaves both lists is removed.
// pn-deal-import v8: the deal database of Perfect Nations (the Steward-General, 16 Dec 2026: "I need more private sector
// impact Investing deals ... How cam i build this in a 100,000 deals darabase", then "Yes please begin").
// Imports deals from open data into public.deals (source = 'ifc', 'dfc', ...), beside the register deals, so that Every
// deal and its search include them. Each source keeps its own terms: amounts exactly as the source gives them (never
// converted or summed), its own status, and a link to the source's own page for the deal.
//   ifc: IFC Investment Services Projects, World Bank Finances One (DS00499, CC BY 4.0), approved from 2006.
//   dfc: DFC Annual Project Data (all active DFC transactions as of 30 September 2024), obligated from fiscal year 2006.
// The BASE standard of each deal is read from its sector and name by plain rules.
// Body {"source": "ifc" | "dfc", "dry": true} maps without writing and returns counts and samples.
// Called by private.run_deal_import(source) (pg_cron: IFC every Sunday, DFC on the first of each month), which logs
// every run in private.import_runs.
import { createClient } from "npm:@supabase/supabase-js@2";
import * as XLSX from "npm:xlsx@0.18.5";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const UA = { "user-agent": "PerfectNations-DealDatabase/1.0 (contact@perfectnations.com)" };
const FONE = "https://datacatalogapi.worldbank.org/dexapps/fone/api/apiservice?datasetId=DS00499&resourceId=RS00500&type=json";
const DFC_XLSX = "https://www.dfc.gov/sites/default/files/media/documents/FY24%20DFC%20Annual%20Project%20Data_508.xlsx";
const FROM_YEAR = 2006;
const NOTE: Record<string, string> = {
  ifc: "Source: IFC Investment Services Projects, World Bank Finances One (CC BY 4.0)",
  dfc: "Source: DFC Annual Project Data, active transactions as of 30 September 2024",
  wb: "Source: World Bank Projects API (v3): the pipeline with planned Board dates, and approvals since 1 July 2025",
};
const WB3 = "https://search.worldbank.org/api/v3/projects?format=json";
const WB_FL = "id,project_name,countryshortname,boardapprovaldate,status,projectfinancialtype,curr_total_commitment,totalcommamt,lendinginstr,borrower,impagency,url,project_abstract";
const WB_SINCE = "2025-07-01";
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json" } });
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/&/g, "and").replace(/[^a-z]/g, "");
const ALIASES: Record<string, string> = {
  "Viet Nam": "vietnam", "Turkey": "turkiye", "Turkiye": "turkiye", "Russian Federation": "russia", "Federal Republic of Somalia": "somalia",
  "Congo, Democratic Republic of": "dr-congo", "Congo, Dem. Rep.": "dr-congo", "Democratic Republic of the Congo": "dr-congo", "Democratic Republic of Congo": "dr-congo", "Congo, Democratic Republic of the": "dr-congo", "DRC": "dr-congo", "Congo (Kinshasa)": "dr-congo",
  "Congo, Republic of": "republic-of-congo", "Congo, Rep.": "republic-of-congo", "Congo": "republic-of-congo", "Republic of Congo": "republic-of-congo", "Congo (Brazzaville)": "republic-of-congo",
  "Cote d'Ivoire": "cote-divoire", "Ivory Coast": "cote-divoire", "Korea, Republic of": "south-korea", "Korea, Rep.": "south-korea", "Republic of Korea": "south-korea",
  "Lao People's Democratic Republic": "laos", "Lao PDR": "laos", "Gambia, The": "gambia", "The Gambia": "gambia", "Bahamas, The": "bahamas", "The Bahamas": "bahamas",
  "Kyrgyz Republic": "kyrgyzstan", "Egypt, Arab Republic of": "egypt", "Egypt, Arab Rep.": "egypt", "Yemen, Republic of": "yemen", "Yemen, Rep.": "yemen",
  "West Bank and Gaza": "palestine", "West Bank & Gaza": "palestine", "Iran, Islamic Republic of": "iran", "Syrian Arab Republic": "syria",
  "Venezuela, Republica Bolivariana de": "venezuela", "Venezuela, RB": "venezuela", "Slovak Republic": "slovakia", "Czech Republic": "czechia",
  "Micronesia, Federated States of": "micronesia", "Cape Verde": "cabo-verde", "Swaziland": "eswatini", "Macedonia": "north-macedonia", "Macedonia, former Yugoslav Republic of": "north-macedonia", "North Macedonia, Republic of": "north-macedonia",
  "Bolivia, Plurinational State of": "bolivia", "Tanzania, United Republic of": "tanzania", "Moldova, Republic of": "moldova", "Brunei Darussalam": "brunei",
  "St. Lucia": "saint-lucia", "St Lucia": "saint-lucia", "St. Vincent and the Grenadines": "saint-vincent-and-the-grenadines", "St. Kitts and Nevis": "saint-kitts-and-nevis",
  "Burma": "myanmar", "East Timor": "timor-leste", "Sao Tome and Principe": "sao-tome-and-principe", "Korea, Democratic People's Republic of": "north-korea",
  "United States of America": "united-states", "USA": "united-states", "United Kingdom of Great Britain and Northern Ireland": "united-kingdom",
};

// The BASE standard a deal serves, from its sector and its own name and description (English, Spanish, Portuguese,
// French). Specific standards first; Livelihood only when no specific one is found. At most two.
const RULES: [string, RegExp][] = [
  ["Food", /\b(agri\w*|agro\w*|food\w*|farm\w*|crops?|fertili[sz]\w*|dairy|poultry|fisher\w*|seeds?|grain\w*|rice|sugar|cocoa|coffee|livestock|aquaculture|edible|flour|maize|wheat|horticult\w*|alimentos?|alimentaire|lacteos|laticinios)\b/],
  ["Water", /\b(water|sanitation|desalin\w*|wastewater|sewer\w*|sewage|irrigation|saneamento|saneamiento|agua|aguas|eau|assainissement)\b/],
  ["Shelter", /\b(housing|mortgages?|homes?|affordable hous\w*|residential|home ?loans?|vivienda|habitacao|habitat|logement)\b/],
  ["Energy", /\b(solar|wind|hydro\w*|power|energy|electric\w*|geotherm\w*|renewables?|grid|batter\w*|mini-?grids?|biomass|biogas|lng|gas-fired|photovoltaic|pv|clean cooking|energia|energie|eolic\w*|eolien\w*|electricidad|electricite)\b/],
  ["Education", /\b(schools?|education\w*|universit\w*|colleges?|learning|students?|edtech|tuition|educacion|educacao|escuela|ecole)\b/],
  ["Health", /\b(health\w*|hospitals?|clinics?|pharma\w*|medic\w*|diagnostic\w*|vaccines?|life sciences|surgical|maternity|biotech\w*|salud|saude|sante|hospital\w*)\b/],
];
const ORDER = ["Food", "Water", "Shelter", "Energy", "Education", "Health", "Livelihood"];
function standardsFor(text: string): string[] {
  const t = text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const out: string[] = [];
  for (const [s, re] of RULES) if (re.test(t) && !out.includes(s)) out.push(s);
  return out.length ? out.slice(0, 2).sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b)) : ["Livelihood"];
}
// IFC's sector names carry several standards at once ("Health, Education and Life Sciences"); the deal's own name
// decides first, then the sector, then a power or water department.
function ifcStandards(industry: string, name: string, company: string, dept: string): string[] {
  const fromOwn = standardsFor(`${name} ${company}`);
  if (fromOwn[0] !== "Livelihood") return fromOwn;
  const i = industry.toLowerCase();
  if (i.startsWith("agribusiness")) return ["Food"];
  if (i.startsWith("health, education")) return ["Health"];
  const d = dept.toLowerCase();
  if (/\b(power|energy)\b/.test(d)) return ["Energy"];
  if (/\bwater\b/.test(d)) return ["Water"];
  return ["Livelihood"];
}
const fmtMillions = (n: number) => `US$${Number(n.toFixed(2)).toString()} million`;
const fmtUsd = (n: number) => `US$${n.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
function parseDate(s?: string | null): { y: number; m: number; text: string } | null {
  if (!s) return null;
  const a = /^(\d{2})-([A-Za-z]{3})-(\d{4})/.exec(s);
  if (a) { const m = MONTHS.indexOf(a[2]) + 1; return { y: +a[3], m, text: `${+a[1]} ${a[2]} ${a[3]}` }; }
  const b = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  if (b) return { y: +b[1], m: +b[2], text: `${+b[3]} ${MONTHS[+b[2] - 1]} ${b[1]}` };
  return null;
}
const tally = (m: Record<string, number>, k: string) => { m[k] = (m[k] ?? 0) + 1; };

async function nationLookup() {
  const { data, error } = await sb.from("nations").select("slug, name");
  if (error) throw new Error("nations: " + error.message);
  const map = new Map<string, string>();
  const slugs = new Set<string>();
  for (const n of data as { slug: string; name: string }[]) { map.set(norm(n.name), n.slug); map.set(norm(n.slug), n.slug); slugs.add(n.slug); }
  for (const [a, s] of Object.entries(ALIASES)) if (slugs.has(s)) map.set(norm(a), s);
  return (country: string) => map.get(norm(country ?? "")) ?? null;
}

type Row = Record<string, unknown>;

async function fromIfc(nation: (c: string) => string | null) {
  const all: Row[] = [];
  for (let skip = 0; skip < 50000; skip += 1000) {
    const r = await fetch(`${FONE}&top=1000&skip=${skip}`, { headers: UA });
    if (!r.ok) throw new Error(`IFC API ${r.status}`);
    const j = await r.json() as { count?: number; data?: Row[] };
    if (!j.data?.length) break;
    all.push(...j.data);
    if (j.count && all.length >= j.count) break;
  }
  const out: Row[] = []; let regional = 0, old = 0, dropped = 0;
  const statuses: Record<string, number> = {}, unmatched: Record<string, number> = {};
  const seen = new Set<string>();
  for (const p of all) {
    const num = String(p.project_number ?? "").trim();
    if (!num || seen.has(num)) continue;
    const st = String(p.status ?? "").trim();
    tally(statuses, st);
    if (/dropp|cancel|withdraw/i.test(st)) { dropped++; continue; }
    const d = parseDate(p.ifc_approval_date as string) ?? parseDate(p.date_disclosed as string);
    if (!d || d.y < FROM_YEAR) { old++; continue; }
    const country = String(p.country ?? "");
    const slug = nation(country);
    if (!slug) { regional++; tally(unmatched, country); continue; }
    seen.add(num);
    const total = Number(p.total_ifc_investment_as_approved_by_boardmillion__usd ?? 0);
    const parts: string[] = [];
    for (const [k, label] of [["ifc_investment_for_loanmillion__usd", "loan"], ["ifc_investment_for_equitymillion__usd", "equity"], ["ifc_investment_for_guaranteemillion__usd", "guarantee"], ["ifc_investment_for_risk_managementmillion__usd", "risk management"]] as const) {
      const v = Number(p[k] ?? 0); if (v > 0) parts.push(`${fmtMillions(v)} ${label}`);
    }
    const name = String(p.project_name ?? "").trim();
    const company = String(p.company_name ?? "").trim();
    const industry = String(p.industry ?? "");
    const product = String(p.product_line ?? "").trim();
    const approved = !!p.ifc_approval_date;
    out.push({
      id: `ifc-${num}`, source: "ifc", source_id: num, nation_slug: slug,
      deal: name, company: company || null,
      detail: [`IFC ${product ? product.toLowerCase() : "investment"}`, industry && industry !== "other" ? industry : "", company && norm(company) !== norm(name) ? company : "", parts.length > 1 ? parts.join(" + ") : "", `${approved ? "approved by the IFC Board" : "disclosed"} ${d.text}`, `IFC project ${num}`].filter(Boolean).join(" \u00b7 "),
      amount: total > 0 ? `${fmtMillions(total)} (IFC investment as approved by the Board)` : null, has_amount: total > 0,
      status: st || (approved ? "Approved" : "Disclosed"), funder_type: "multi", funders: ["IFC"], named_parties: company ? [company] : [],
      date_text: d.text, year: d.y, month: d.m,
      standards: ifcStandards(industry, name, company, String(p.department ?? "")),
      url: String(p.project_url ?? "") || `https://disclosures.ifc.org/project-detail/SII/${num}`,
      capital: "private", instrument: product || null, note: NOTE.ifc,
    });
  }
  const top = Object.entries(unmatched).sort((a, b) => b[1] - a[1]).slice(0, 40);
  return { fetched: all.length, rows: out, skipped: { regional, before2006: old, dropped }, statuses, unmatched: top };
}

async function fromDfc(nation: (c: string) => string | null) {
  const r = await fetch(DFC_XLSX, { headers: UA });
  if (!r.ok) throw new Error(`DFC file ${r.status}`);
  const wb = XLSX.read(new Uint8Array(await r.arrayBuffer()), { type: "array" });
  const rows = XLSX.utils.sheet_to_json(wb.Sheets["Project Data"], { header: 1, blankrows: false }) as unknown[][];
  const head = (rows[1] as string[]).map((h) => String(h).trim());
  const col = (n: string) => head.indexOf(n);
  const C = { fy: col("Fiscal Year"), num: col("Project Number"), country: col("Country"), name: col("Project Name"), committed: col("Committed"), naics: col("NAICS Sector"), desc: col("Project Description"), url: col("Project Profile URL"), support: col("Support Type"), currency: col("Currency"), sov: col("Sovereign (Yes/No)"), term: col("Estimated Term (Years)") };
  if (Object.values(C).some((i) => i < 0)) throw new Error("DFC columns changed: " + head.join("|"));
  const out: Row[] = []; let regional = 0, old = 0, redacted = 0;
  const unmatched: Record<string, number> = {};
  const seen = new Set<string>();
  for (const x of rows.slice(2)) {
    const fy = Number(x[C.fy]);
    const num = String(x[C.num] ?? "").trim();
    const support = String(x[C.support] ?? "").trim();
    if (!num || /redact/i.test(support) || /redact/i.test(String(x[C.name] ?? ""))) { redacted++; continue; }
    if (!fy || fy < FROM_YEAR) { old++; continue; }
    const country = String(x[C.country] ?? "");
    const slug = nation(country);
    if (!slug) { regional++; tally(unmatched, country); continue; }
    if (seen.has(num)) continue; seen.add(num);
    const committed = Number(x[C.committed] ?? 0);
    const name = String(x[C.name] ?? "").trim();
    const desc = String(x[C.desc] ?? "").trim();
    const naics = String(x[C.naics] ?? "").trim();
    const cur = String(x[C.currency] ?? "").trim();
    const termN = Number(x[C.term]);
    const term = Number.isFinite(termN) && termN > 0 ? `estimated term ${termN} years` : "";
    const sovereign = /^yes/i.test(String(x[C.sov] ?? ""));
    const insurance = /insurance/i.test(support);
    out.push({
      id: `dfc-${num}`, source: "dfc", source_id: num, nation_slug: slug,
      deal: name, company: sovereign ? null : name,
      detail: [`DFC ${support.toLowerCase()}`, naics, desc.slice(0, 240), cur && cur !== "USD" ? `currency ${cur}` : "", term, `obligated in DFC fiscal year ${fy}`, "active as of 30 September 2024", `DFC project ${num}`].filter(Boolean).join(" \u00b7 "),
      amount: committed > 0 ? `${fmtUsd(committed)} ${insurance ? "coverage committed" : "committed"}` : null, has_amount: committed > 0,
      status: "Active", funder_type: "bilat", funders: ["U.S. International Development Finance Corporation"], named_parties: sovereign ? [] : [name],
      date_text: `FY${fy}`, year: fy, month: null,
      standards: standardsFor(`${name} ${desc} ${/^(Agriculture|Utilities|Health Care|Educational)/i.test(naics) ? naics : ""}`),
      url: String(x[C.url] ?? "").trim() || DFC_XLSX,
      capital: sovereign ? "public" : "private", instrument: support || null, note: NOTE.dfc,
    });
  }
  const top = Object.entries(unmatched).sort((a, b) => b[1] - a[1]).slice(0, 40);
  return { fetched: rows.length - 2, rows: out, skipped: { regional, before2006: old, redacted }, unmatched: top };
}

async function wbList(query: string, stopBefore?: string) {
  const out: Row[] = [];
  for (let os = 0; os < 20000; os += 500) {
    const r = await fetch(`${WB3}&rows=500&os=${os}&fl=${WB_FL}&${query}`, { headers: UA });
    if (!r.ok) throw new Error(`World Bank API ${r.status}`);
    const j = await r.json() as { total?: string; projects?: Record<string, Row> };
    const page = Object.values(j.projects ?? {});
    if (!page.length) break;
    out.push(...page);
    if (stopBefore && page.some((p) => String(p.boardapprovaldate ?? "") < stopBefore)) break;
    if (out.length >= Number(j.total ?? 0)) break;
  }
  return out;
}

async function fromWb(nation: (c: string) => string | null) {
  // The register's own World Bank lines, by P number, so that a project is listed once.
  const onRegister = new Set<string>();
  for (let from = 0; from < 20000; from += 1000) {
    const { data, error } = await sb.from("deals").select("url, detail").eq("source", "register").range(from, from + 999);
    if (error) throw new Error("register: " + error.message);
    for (const d of data as { url: string | null; detail: string | null }[]) {
      for (const m of `${d.url ?? ""} ${d.detail ?? ""}`.matchAll(/\bP\d{6}\b/g)) onRegister.add(m[0]);
    }
    if ((data as unknown[]).length < 1000) break;
  }
  const pipeline = await wbList("status_exact=Pipeline");
  const approved = (await wbList("status_exact=Active&srt=boardapprovaldate&order=desc", WB_SINCE))
    .filter((p) => String(p.boardapprovaldate ?? "") >= WB_SINCE);
  const out: Row[] = []; let regional = 0, onReg = 0, nodate = 0;
  const unmatched: Record<string, number> = {};
  const seen = new Set<string>();
  for (const p of [...pipeline, ...approved]) {
    const id = String(p.id ?? "").trim();
    if (!/^P\d{6}$/.test(id) || seen.has(id)) continue;
    seen.add(id);
    if (onRegister.has(id)) { onReg++; continue; }
    const country = String(p.countryshortname ?? "");
    const slug = nation(country);
    if (!slug) { regional++; tally(unmatched, country); continue; }
    const inPipeline = String(p.status) === "Pipeline";
    const d = parseDate(String(p.boardapprovaldate ?? ""));
    if (!d) { nodate++; continue; }
    const iso = String(p.boardapprovaldate).slice(0, 10);
    const ft = (Array.isArray(p.projectfinancialtype) ? p.projectfinancialtype : p.projectfinancialtype ? [p.projectfinancialtype] : []) as string[];
    const fin = ft.map((x) => x === "IBRD" ? "IBRD loan" : x === "IDA" ? "IDA credit" : /grant/i.test(x) ? "grant" : x).filter(Boolean);
    const usd = Number(String(p.curr_total_commitment ?? p.totalcommamt ?? "0").replace(/,/g, ""));
    const name = String(p.project_name ?? "").trim();
    const instr = String(p.lendinginstr ?? "").trim();
    const borrower = String(p.borrower ?? "").trim();
    const agency = String(p.impagency ?? "").trim();
    out.push({
      id: `wb-${id}`, source: "wb", source_id: id, nation_slug: slug,
      deal: name, company: null,
      detail: [`World Bank ${instr ? instr.toLowerCase() : "financing"}`, fin.join(" and "), borrower ? `borrower ${borrower}` : "", agency ? `implemented by ${agency}` : "",
        inPipeline ? `planned Board date ${d.text}` : `approved by the World Bank Board ${d.text}`, `World Bank project ${id}`].filter(Boolean).join(" \u00b7 "),
      amount: usd > 0 ? `${fmtMillions(usd / 1e6)} (World Bank ${inPipeline ? "financing proposed" : "commitment"})` : null, has_amount: usd > 0,
      status: inPipeline ? "Pipeline" : "Active", funder_type: "multi", funders: ["World Bank"], named_parties: ["World Bank", ...(borrower ? [borrower] : [])],
      date_text: iso, year: d.y, month: d.m,
      standards: standardsFor(`${name} ${String(p.project_abstract ?? "").slice(0, 600)}`),
      url: String(p.url ?? "") || `https://projects.worldbank.org/en/projects-operations/project-detail/${id}`,
      capital: "public", instrument: instr || fin[0] || null, note: NOTE.wb,
    });
  }
  const top = Object.entries(unmatched).sort((a, b) => b[1] - a[1]).slice(0, 40);
  return { fetched: pipeline.length + approved.length, rows: out, skipped: { regional, on_register: onReg, no_date: nodate }, unmatched: top };
}

const BASEPOS: Record<string, number> = { ifc: 200000, dfc: 300000, wb: 400000 };

Deno.serve(async (req) => {
  let body: { source?: string; dry?: boolean } = {};
  try { body = await req.json(); } catch { /* none */ }
  const src = body.source ?? "";
  try {
    const nation = await nationLookup();
    const res = src === "ifc" ? await fromIfc(nation) : src === "dfc" ? await fromDfc(nation) : src === "wb" ? await fromWb(nation) : null;
    if (!res) return json({ error: "source must be ifc, dfc or wb" }, 400);
    const std: Record<string, number> = {};
    for (const r of res.rows) for (const s of r.standards as string[]) tally(std, s);
    if (body.dry) return json({ source: src, fetched: res.fetched, mapped: res.rows.length, skipped: res.skipped, standards: std, ...("statuses" in res ? { statuses: res.statuses } : {}), unmatched: res.unmatched, samples: res.rows.filter((_, i) => i % 700 === 0).slice(0, 6) });
    const now = new Date().toISOString();
    let upserted = 0;
    for (let i = 0; i < res.rows.length; i += 500) {
      const batch = res.rows.slice(i, i + 500).map((r, k) => ({ ...r, position: BASEPOS[src] + i + k, register_position: BASEPOS[src] + i + k, is_preview: false, synced_at: now, imported_at: now }));
      const { error } = await sb.from("deals").upsert(batch, { onConflict: "id" });
      if (error) throw new Error(`upsert at ${i}: ${error.message}`);
      upserted += batch.length;
    }
    // World Bank: a project that has left both the pipeline and the recent approvals (dropped, or approved before them
    // and so outside this list) is removed, as the build removes a register line that has gone.
    let removed = 0;
    if (src === "wb") {
      const keep = new Set(res.rows.map((r) => r.id as string));
      const { data: had, error: e1 } = await sb.from("deals").select("id").eq("source", "wb");
      if (e1) throw new Error("wb ids: " + e1.message);
      const gone = (had as { id: string }[]).map((x) => x.id).filter((x) => !keep.has(x));
      for (let i = 0; i < gone.length; i += 200) {
        const { error } = await sb.from("deals").delete().in("id", gone.slice(i, i + 200));
        if (error) throw new Error("wb remove: " + error.message);
        removed += Math.min(200, gone.length - i);
      }
    }
    return json({ source: src, fetched: res.fetched, upserted, removed, skipped: res.skipped, standards: std });
  } catch (e) {
    return json({ source: src, error: String(e).slice(0, 500) }, 500);
  }
});
