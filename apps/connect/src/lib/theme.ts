import { Platform } from 'react-native';

// Perfect Nations app: the design system. Earthrise grounds, ivory paper, gold only for what a member can act on.
export const C = {
  earth: '#0B3D45',
  lagoon: '#0F4C5C',
  depth: '#082A30',
  ivory: '#F4ECD8',
  paper: '#FFFCF2',
  gold: '#E3C258',
  goldDeep: '#7E5A0C',
  terracotta: '#8A3A22',
  ink: '#10262B',
  muted: '#53676B',
  line: 'rgba(11,61,69,0.14)',
  danger: '#9B2C2C',
  // Green for the Auditor's verified shield only (her request, 19 Dec 2026: "the shield should be green with a check mark").
  verified: '#1E8E3E',
};

export const F = {
  head: 'BarlowCondensed_700Bold',
  headSemi: 'BarlowCondensed_600SemiBold',
  body: 'BarlowSemiCondensed_400Regular',
  bodyMed: 'BarlowSemiCondensed_500Medium',
  bodySemi: 'BarlowSemiCondensed_600SemiBold',
};

export const STANDARDS = ['Food', 'Water', 'Shelter', 'Energy', 'Education', 'Health', 'Livelihood'];
// The search filters: the seven BASE standards, then the Enablers, every deal that serves no BASE standard directly
// (transport, digital, climate resilience, trade and business finance, governance). 20 Dec 2026, Preeti Sinha:
// "are you adding the tab enablers in addition to base for the deals found on the app?"
export const FILTER_STANDARDS = [...STANDARDS, 'Enablers'];

// One colour for each of the BASE standards (the basic standards of living for everyone), so a deal shows at a glance what it moves.
export const STD_COLOR: Record<string, string> = {
  Food: '#5E7D2B',
  Water: '#1F6FA3',
  Shelter: '#A4532C',
  Energy: '#B26B00',
  Education: '#5B4B9A',
  Health: '#B03A4E',
  Livelihood: '#0E7C6B',
  // Transport, an Enabler: the rail, roads and ports every standard stands on (19 Dec 2026; not a search filter).
  Transport: '#5A6470',
  // The Enablers: the roads, reforms and finance that make BASE possible (a search filter since 20 Dec 2026).
  Enablers: '#5A6470',
};
export const STD_ICON: Record<string, string> = {
  Food: 'nutrition', Water: 'water', Shelter: 'home', Energy: 'flash', Education: 'school', Health: 'medkit', Livelihood: 'briefcase', Transport: 'train', Enablers: 'git-network',
};
// "Livelihoods" in a blueprint file is the same standard as "Livelihood".
export const stdKey = (s?: string | null) => (s ? (STD_COLOR[s] ? s : s.replace(/s$/, '')) : '');
export const stdColor = (s?: string | null, fallback: string = C.gold) => STD_COLOR[stdKey(s)] || fallback;
export function tint(hex: string, a: number) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((x) => x + x).join('') : h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

// Money figures as a headline writes them: "$2.3bn", "US$ 1.8 Billion", "100 millions $", "JPY 80B".
const CUR = '(?:US\\$|A\\$|C\\$|R\\$|NZ\\$|HK\\$|S\\$|\\$|\u20ac|\u00a3|\u00a5|\u20b9|\u20a6|USD|EUR|GBP|JPY|CNY|RMB|KES|INR|NGN|ZAR|EGP|BRL|MXN|XOF|XAF|SDR|CHF)';
const NUM = '\\d[\\d,.]*\\d|\\d';
const SC = '(?:bn|billions?|milliards?|mn|millions?|millones|mil millones|trillions?|tn|crores?|[bmk])';
const MONEY = new RegExp(`${CUR}\\s?(?:${NUM})(?:\\s?${SC}\\b)?|(?:${NUM})\\s?${SC}\\s?(?:de\\s)?(?:\\$|\u20ac|\u00a3|USD|EUR|dollars|d\u00f3lares|euros?)`, 'gi');
export function moneyParts(text: string): { t: string; money: boolean }[] {
  const out: { t: string; money: boolean }[] = [];
  let last = 0;
  for (const m of text.matchAll(MONEY)) {
    const i = m.index ?? 0;
    if (i > last) out.push({ t: text.slice(last, i), money: false });
    out.push({ t: m[0], money: true });
    last = i + m[0].length;
  }
  if (last < text.length) out.push({ t: text.slice(last), money: false });
  return out;
}

// The day an article or deal was published, as a date a reader can cite: 16 Dec 2026 (16 déc. 2026, 16 dic 2026).
// Preeti Sinha, 17 Dec 2026: "I need the dates on the news articles."
const MONTHS: Record<string, string[]> = {
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  fr: ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'],
  es: ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'],
};
export function dayText(iso: string | null | undefined, lang: string = 'en'): string {
  if (!iso) return '';
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return '';
  const names = MONTHS[lang] ?? MONTHS.en;
  return `${Number(m[3])} ${names[Number(m[2]) - 1] ?? ''} ${m[1]}`;
}

export function ago(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso.length === 10 ? iso + 'T12:00:00Z' : iso);
  const s = Math.max(0, (Date.now() - d.getTime()) / 1000);
  if (s < 60) return 'now';
  if (s < 3600) return Math.floor(s / 60) + ' min';
  if (s < 86400) return Math.floor(s / 3600) + ' h';
  if (s < 86400 * 7) return Math.floor(s / 86400) + ' d';
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: s > 86400 * 300 ? 'numeric' : undefined });
}

// No browser focus rectangle inside the rounded search bars on the web (her request, 19 Dec 2026, 5.25 pm: "remove the
// ugly rectangle that shows up in the search bar"); the blinking caret already shows where you type.
export const NO_OUTLINE = (Platform.OS === 'web' ? { outlineStyle: 'none', outlineWidth: 0 } : {}) as object;
