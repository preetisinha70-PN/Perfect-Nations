// A member's words, read for what can be tapped: the nations they name (each opens its Nation Portrait), @mentions,
// #hashtags, and money figures (picked out in gold). The database reads the same nations (private.nations_in), with
// the same other names (src/lib/nationTerms.ts), longest name first, so "Equatorial Guinea" is not also Guinea.
import { ALIASES } from './nationTerms';
import { moneyParts } from './theme';
import type { Nation } from './types';

export type Tok =
  | { k: 'text'; t: string }
  | { k: 'money'; t: string }
  | { k: 'nation'; t: string; slug: string }
  | { k: 'mention'; t: string; handle: string }
  | { k: 'tag'; t: string; tag: string };

type Term = { term: string; slug: string };
let termsFor: Nation[] | null = null;
let terms: Term[] = [];

// Every name of every nation, longest first.
export function nationTerms(list: Nation[]): Term[] {
  if (termsFor === list && terms.length) return terms;
  const out: Term[] = [];
  const seen = new Set<string>();
  for (const n of list) {
    for (const t of [n.name, ...(ALIASES[n.slug] ?? [])]) {
      if (t && !seen.has(t)) { seen.add(t); out.push({ term: t, slug: n.slug }); }
    }
  }
  out.sort((a, b) => b.term.length - a.term.length || a.term.localeCompare(b.term));
  termsFor = list;
  terms = out;
  return out;
}

// A letter or a digit in any alphabet.
const wordy = (ch: string | undefined) => !!ch && (/[0-9]/.test(ch) || ch.toLowerCase() !== ch.toUpperCase());

type Span = { a: number; b: number; tok: Tok };

function nationSpans(text: string, ts: Term[]): Span[] {
  const taken: [number, number][] = [];
  const out: Span[] = [];
  const free = (a: number, b: number) => taken.every(([x, y]) => b <= x || a >= y);
  for (const { term, slug } of ts) {
    let i = text.indexOf(term);
    while (i >= 0) {
      const j = i + term.length;
      if (!wordy(text[i - 1]) && !wordy(text[j]) && free(i, j)) {
        taken.push([i, j]);
        out.push({ a: i, b: j, tok: { k: 'nation', t: term, slug } });
      }
      i = text.indexOf(term, i + 1);
    }
  }
  return out;
}

const AT = /@([A-Za-z0-9_]{3,30})/g;
const HASH = /#([A-Za-z\u00C0-\u024F][A-Za-z0-9_\u00C0-\u024F]{1,39})/g;

function markSpans(text: string): Span[] {
  const out: Span[] = [];
  for (const m of text.matchAll(AT)) {
    const i = m.index ?? 0;
    const before = text[i - 1];
    const after = text[i + m[0].length];
    if ((before && (wordy(before) || before === '_' || before === '.' || before === '@')) || (after && (wordy(after) || after === '_'))) continue;
    out.push({ a: i, b: i + m[0].length, tok: { k: 'mention', t: m[0], handle: m[1].toLowerCase() } });
  }
  for (const m of text.matchAll(HASH)) {
    const i = m.index ?? 0;
    const before = text[i - 1];
    if (before && (wordy(before) || '_&#/'.includes(before))) continue;
    out.push({ a: i, b: i + m[0].length, tok: { k: 'tag', t: m[0], tag: m[1].toLowerCase() } });
  }
  return out;
}

// The words as pieces to draw: plain text, money, nations, mentions and hashtags, in order.
export function tokens(text: string, list?: Nation[] | null): Tok[] {
  if (!text) return [];
  const marks = markSpans(text);
  const ns = list?.length ? nationSpans(text, nationTerms(list)).filter((n) => marks.every((m) => n.b <= m.a || n.a >= m.b)) : [];
  const spans = [...marks, ...ns].sort((x, y) => x.a - y.a);
  const out: Tok[] = [];
  const plain = (s: string) => moneyParts(s).forEach((p) => out.push(p.money ? { k: 'money', t: p.t } : { k: 'text', t: p.t }));
  let at = 0;
  for (const s of spans) {
    if (s.a < at) continue;
    if (s.a > at) plain(text.slice(at, s.a));
    out.push(s.tok);
    at = s.b;
  }
  if (at < text.length) plain(text.slice(at));
  return out;
}

// The nations named in some words, in the order they first appear (for the chips under a post).
export function nationsIn(text: string, list?: Nation[] | null): string[] {
  const seen: string[] = [];
  for (const t of tokens(text, list)) if (t.k === 'nation' && !seen.includes(t.slug)) seen.push(t.slug);
  return seen;
}
