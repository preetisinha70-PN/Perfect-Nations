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
};

export const F = {
  head: 'BarlowCondensed_700Bold',
  headSemi: 'BarlowCondensed_600SemiBold',
  body: 'BarlowSemiCondensed_400Regular',
  bodyMed: 'BarlowSemiCondensed_500Medium',
  bodySemi: 'BarlowSemiCondensed_600SemiBold',
};

export const STANDARDS = ['Food', 'Water', 'Shelter', 'Energy', 'Education', 'Health', 'Livelihood'];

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
