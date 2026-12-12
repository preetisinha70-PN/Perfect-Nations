#!/usr/bin/env python3
"""Perfect States extras, v1.1 (2 Dec 2026; v1.1 the same day: every link goes to perfectstates.com): the flag of the United States, the flag and symbols of each open state,
and the state financing wire, shared by tools/build_us_state.py (each state blueprint), tools/build_us_states.py
(/perfect-states/) and tools/build_home.py (the Perfect States band of the homepage).

Preeti Sinha, Founder, 2 Dec 2026: "For perfect states, I would like to add the American flag and make that
section more elaborate ... on the perfect states page, add some insignia about America, including the US flag. And on
each state, can you have some images of the US flag and any symbols of New York State? Can the ticker tape have top news
of the state? Financing."

Reads:
  data/us/symbols.json      the official symbols of each open state (bird, flower, tree, motto or nickname), each with
                            the State's own source; the flag code of each state on flagcdn.com
  data/us/state-wire.json   the financing news of the open states: date, figure, one line, kind, source and its link

The flag of the United States is drawn here, to the proportions of Executive Order 10834 (hoist 1, fly 1.9, 13
stripes, a union of 50 stars), so it needs no download. State flags come from flagcdn.com, as the nation flags do
elsewhere on the site. Class prefix pnfx-; the CSS is scoped to the page root the caller passes.
"""
import html
import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / 'data' / 'us'
FLAGCDN = 'https://flagcdn.com/%s.svg'
# v1.1 (2 Dec 2026): Perfect States moves to its own website (Preeti Sinha, Founder: "We are now going to move the
# state files over to perfectstates.com"). Every link to the Perfect States page or a state blueprint starts here.
SITE = 'https://perfectstates.com'
MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
SEAL = {
    'label': 'U.S. Department of State, The Great Seal of the United States',
    'url': 'https://diplomacy.state.gov/wp-content/uploads/2022/10/Great-Seal-PDF.pdf',
}


def ent(s):
    return html.escape('' if s is None else str(s), quote=True).encode('ascii', 'xmlcharrefreplace').decode('ascii')


def symbols():
    return json.loads((DATA / 'symbols.json').read_text(encoding='utf-8'))


def wire():
    doc = json.loads((DATA / 'state-wire.json').read_text(encoding='utf-8'))
    for it in doc['items']:
        if not it['url'].startswith('https://'):
            raise SystemExit('state-wire: not an https link: %r' % it['url'])
    doc['items'].sort(key=lambda x: x['date'], reverse=True)
    return doc


def when(d):
    p = d.split('-')
    if len(p) == 3:
        return '%d %s %s' % (int(p[2]), MONTHS[int(p[1]) - 1], p[0])
    return '%s %s' % (MONTHS[int(p[1]) - 1], p[0])


# ------------------------------------------------------------------------------------------- the flags
def _star_rel(r):
    """One five-pointed star as a relative path from its top point (r = outer radius)."""
    ri = r * 0.381966
    pts = []
    for i in range(10):
        a = math.pi / 2 - i * math.pi / 5
        rr = r if i % 2 == 0 else ri
        pts.append((rr * math.cos(a), -rr * math.sin(a)))
    out, (px, py) = [], pts[0]
    for (x, y) in pts[1:]:
        out.append('%.1f %.1f' % (x - px, y - py))
        px, py = x, y
    return 'l' + ' '.join(out) + 'z'


def us_flag(cls='pnfx-usf', label='Flag of the United States of America'):
    """The flag of the United States, drawn to scale (Executive Order 10834): 3900 x 7410 units."""
    stripes = ''.join('M0 %dh7410v300H0z' % (i * 600) for i in range(7))
    rel = _star_rel(120.1)
    stars = []
    for row in range(9):
        y = 210.6 * (row + 1)
        cols = range(1, 12, 2) if row % 2 == 0 else range(2, 11, 2)
        for c in cols:
            stars.append('M%.1f %.1f%s' % (247 * c, y - 120.1, rel))
    return ('<svg class="%s" viewBox="0 0 7410 3900" role="img" aria-label="%s" focusable="false" preserveAspectRatio="none">'
            '<rect width="7410" height="3900" fill="#FFFFFF"/><path fill="#B22234" d="%s"/>'
            '<rect width="2964" height="2100" fill="#3C3B6E"/><path fill="#FFFFFF" d="%s"/></svg>') % (
        cls, ent(label), stripes, ''.join(stars))


def flag_frame(inner, cls='pnfx-flag'):
    """A flag in its frame, with a soft ripple of light across it (still for visitors who ask for less motion)."""
    return '<span class="%s">%s<span class="pnfx-wave" aria-hidden="true"></span></span>' % (cls, inner)


def state_flag(code, name, eager=False, w=150, h=100):
    return '<img class="pnfx-sf" src="%s" alt="Flag of the State of %s" width="%d" height="%d" loading="%s" decoding="async">' % (
        FLAGCDN % code, ent(name), w, h, 'eager' if eager else 'lazy')


# ------------------------------------------------------------------------------------------- the icons
ICONS = {
    'bird': 'M4 15c3 0 5-2 6-5 1-3 3-5 6-5 2 0 3 1 4 2l-3 1c0 5-4 9-10 9H4zM10 10l-6-3M15 8.5h.01M9 18l-1 3M13 17l1 3',
    'flower': 'M12 9a3 3 0 1 0 0 .01M12 6c0-3 3-3 3 0s-3 3-3 3-3 0-3-3 3-3 3 0zM15 9c3 0 3 3 0 3M9 9c-3 0-3 3 0 3M12 12v9M12 17c2 0 4-1 5-3M12 19c-2 0-4-1-5-3',
    'tree': 'M12 21v-6M12 15c-4 0-7-2-7-5 0-2 1-3 3-4 0-2 2-4 4-4s4 2 4 4c2 1 3 2 3 4 0 3-3 5-7 5zM9 21h6',
    'motto': 'M6 5h11a2 2 0 0 1 2 2v10a2 2 0 0 0 2 2H8a2 2 0 0 1-2-2V5zM6 5a2 2 0 0 0-2 2v2h2M9 9h7M9 12h7M9 15h4',
    'star': 'M12 3l2.6 5.6 6.1.6-4.6 4.1 1.3 6L12 16.3 6.6 19.3l1.3-6L3.3 9.2l6.1-.6z',
}


def icon(k):
    return ('<span class="pnfx-ic" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path d="%s" fill="none" '
            'stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg></span>') % ICONS.get(k, ICONS['star'])


# ------------------------------------------------------------------------------------------- the pieces
def insignia(slug, name):
    """The hero of a state blueprint: the two flags it stands under."""
    code = symbols()['states'][slug]['flag']
    return ('<div class="pnfx-ins">%s%s<p class="pnfx-ins__t"><span>The United States of America</span><b>The State of %s</b></p></div>') % (
        flag_frame(us_flag()), flag_frame(state_flag(code, name, eager=True), 'pnfx-flag pnfx-flag--st'), ent(name))


def symbols_band(slug, name, band_cls='pnst-band pnst-pp', in_cls='pnst-in', eb_cls='pnst-eb', h2_cls='pnst-h2', lead_cls='pnst-lead'):
    """Band: the symbols of the state, beside the flag of the United States and the flag of the state."""
    st = symbols()['states'][slug]
    cards = []
    for s in st['symbols']:
        meta = []
        if s.get('year'):
            meta.append('Adopted %s' % ent(s['year']))
        note = '<span class="pnfx-sy__note">%s</span>' % ent(s['note']) if s.get('note') else ''
        cards.append('<li class="pnfx-sy">%s<p class="pnfx-sy__k">%s</p><h3>%s</h3>%s<p class="pnfx-sy__s">%s<a href="%s" rel="noopener">%s</a></p></li>' % (
            icon(s['icon']), ent(s['k']), ent(s['name']), note, (' &middot; '.join(meta) + ' &middot; ') if meta else '', s['url'], ent(s['source'])))
    title = st.get('title') or 'The symbols %s chose for itself.' % name
    lead = ('Every Perfect States blueprint stands under two flags: the flag of the United States and the flag of %s. '
            'These are the emblems %s has adopted as its own, each linked to the State&#8217;s own record.') % (ent(name), ent(name))
    return '''
<section class="%s pnfx-band" aria-labelledby="pnfx-h2y">
  <div class="%s pnfx-sym">
    <div class="pnfx-sym__flags">
      <figure class="pnfx-fig">%s<figcaption>The United States of America</figcaption></figure>
      <figure class="pnfx-fig">%s<figcaption>The State of %s</figcaption></figure>
    </div>
    <div class="pnfx-sym__b">
      <p class="%s">Symbols of %s</p>
      <h2 class="%s" id="pnfx-h2y">%s</h2>
      <p class="%s">%s</p>
      <ul class="pnfx-sys">%s</ul>
    </div>
  </div>
</section>''' % (band_cls, in_cls, flag_frame(us_flag(), 'pnfx-flag pnfx-flag--big'),
                 flag_frame(state_flag(st['flag'], name, w=300, h=200), 'pnfx-flag pnfx-flag--big pnfx-flag--st'), ent(name),
                 eb_cls, ent(name), h2_cls, ent(title), lead_cls, lead, ''.join(cards))


def photos():
    return json.loads((DATA / 'state-photos.json').read_text(encoding='utf-8'))['states']


def photo_band(slug, name):
    """The image of the state, full width, after the Symbols band (Preeti Sinha, Founder, 12 Dec 2026: "After the national
    symbols on each state page blueprint, I would like to have a full width most beautiful image of that state which would
    be iconic"). Made in Canva; the files are in sites/perfectstates/assets/photos/states/. Empty until the state has one."""
    ph = photos().get(slug)
    if not ph:
        return ''
    pos = ' style="object-position:%s"' % ent(ph['position']) if ph.get('position') else ''
    return '''
<figure class="pnfx-ph" aria-label="%s">
  <img src="/assets/photos/states/%s-2400.webp" srcset="/assets/photos/states/%s-1200.webp 1200w, /assets/photos/states/%s-2400.webp 2400w" sizes="100vw" alt="%s" width="2400" height="1200" loading="lazy" decoding="async"%s>
  <figcaption><span class="pnfx-ph__k">The State of %s</span><span class="pnfx-ph__p">%s</span></figcaption>
</figure>''' % (ent(ph['place']), slug, slug, slug, ent(ph['alt']), pos, ent(name), ent(ph['place']))


def _item(it, flags, hidden):
    tab = ' tabindex="-1"' if hidden else ''
    li = '<li aria-hidden="true">' if hidden else '<li>'
    money = it['figure'].startswith(('US$', 'Up to US$'))
    fig = '<b class="pnfx-f%s">%s</b>' % ('' if money else ' pnfx-f--x', ent(it['figure'])) if it['figure'] else ''
    flag = ''
    if flags:
        flag = '<img class="pnfx-wf" src="%s" alt="" width="30" height="20" loading="lazy" decoding="async"><span class="pnfx-n">%s</span>' % (
            FLAGCDN % flags[it['slug']], ent(it['state']))
    sig = '<span class="pnfx-sig">%s</span>' % ent(it['signal']) if it.get('signal') else ''
    return ('%s<a class="pnfx-i" href="%s" rel="noopener" title="Source: %s"%s><span class="pnfx-d">%s</span>%s%s'
            '<span class="pnfx-l">%s</span>%s<span class="pnfx-so">%s</span></a></li>') % (
        li, ent(it['url']), ent(it['source']), tab, when(it['date']), flag, fig, ent(it['line']), sig, ent(it['source']))


def wire_band(slug=None, name=None):
    """The financing tape: the state's own news on its blueprint (slug), or every open state on /perfect-states/."""
    doc = wire()
    items = [it for it in doc['items'] if slug is None or it['slug'] == slug]
    if not items:
        return ''
    flags = None if slug else {k: v['flag'] for k, v in symbols()['states'].items()}
    reps = max(1, math.ceil(8.0 / len(items)))
    first = ''.join(_item(it, flags, False) for it in items) + ''.join(_item(it, flags, True) for it in items) * (reps - 1)
    second = ''.join(_item(it, flags, True) for it in items) * reps
    n = len(items) * reps
    label = '%s investment' % ent(name) if slug else '<span class="pnfx-lab__x">Perfect States </span>investment'
    aria = 'Investment news of %s' % ent(name) if slug else 'Investment news of the open Perfect States'
    return '''
<section class="pnfx-wire" aria-label="%s" style="--pnfx-speed:%ds">
  <div class="pnfx-bar">
    <p class="pnfx-lab"><b>%s</b><i><span class="pnfx-dot"></span>The wire &middot; %d stories</i></p>
    <div class="pnfx-view"><div class="pnfx-track"><ul class="pnfx-list">%s</ul><ul class="pnfx-list" aria-hidden="true">%s</ul></div></div>
    <button class="pnfx-pause" type="button" aria-pressed="false" aria-label="Pause the wire"><span class="pnfx-pause__s" aria-hidden="true">&#10074;&#10074;</span><span class="pnfx-pause__p" aria-hidden="true">&#9654;</span></button>
  </div>
</section>''' % (aria, n * 12, label, len(items), first, second)


def us_insignia():
    """/perfect-states/: the flag of the United States and the motto on its Great Seal."""
    return ('<div class="pnfx-usins">%s<p class="pnfx-usins__t"><b>The United States of America</b><span>E pluribus unum &middot; '
            'Out of many, one<a class="pnfx-usins__s" href="%s" title="%s" rel="noopener">The Great Seal, 1782</a></span></p></div>') % (
        flag_frame(us_flag(), 'pnfx-flag pnfx-flag--hero'), SEAL['url'], ent(SEAL['label']))


def open_states(manifest_keys, link_cls='pnfx-op'):
    """The open states (pn-us-<slug> in pages/manifest.json) as flag chips, in alphabetical order."""
    doc = json.loads((ROOT / 'data' / 'us-states.json').read_text(encoding='utf-8'))
    names = {s['slug']: s['name'] for s in doc['states']}
    flags = symbols()['states']
    slugs = sorted(k[6:] for k in manifest_keys if k.startswith('pn-us-'))
    out = []
    for s in slugs:
        if s not in names or s not in flags:
            raise SystemExit('open state without a name or a flag: %s' % s)
        out.append('<li><a class="%s" href="%s/%s/"><img src="%s" alt="" width="36" height="24" loading="lazy" decoding="async">%s</a></li>' % (
            link_cls, SITE, s, FLAGCDN % flags[s]['flag'], ent(names[s])))
    return ''.join(out), len(slugs)


# ------------------------------------------------------------------------------------------- the design
CSS = r'''
/* Perfect States extras (tools/us_extras.py): the flags, the symbols band and the financing wire. */
#ROOT .pnfx-flag{ position:relative; display:inline-block; overflow:hidden; line-height:0; border-radius:3px; box-shadow:0 1px 0 rgba(255,255,255,.14) inset, 0 6px 16px -8px rgba(0,0,0,.55); }
#ROOT .pnfx-flag svg,#ROOT .pnfx-flag img{ display:block; height:100%; width:auto; }
#ROOT .pnfx-usf{ aspect-ratio:1.9; }
#ROOT .pnfx-wave{ position:absolute; inset:0; pointer-events:none; mix-blend-mode:soft-light;
  background:linear-gradient(100deg, rgba(0,0,0,.26) 0%, rgba(255,255,255,.34) 14%, rgba(0,0,0,.18) 28%, rgba(255,255,255,.28) 42%, rgba(0,0,0,.24) 56%, rgba(255,255,255,.3) 70%, rgba(0,0,0,.2) 84%, rgba(255,255,255,.3) 100%);
  background-size:220% 100%; animation:pnfxWave 7s ease-in-out infinite alternate; }
@keyframes pnfxWave{ from{ background-position:0% 0; } to{ background-position:100% 0; } }
#ROOT .pnfx-ins{ display:flex; align-items:center; gap:10px; margin:0 0 12px; }
#ROOT .pnfx-ins .pnfx-flag{ height:30px; }
#ROOT .pnfx-ins__t{ display:flex; flex-direction:column; gap:2px; margin:0 0 0 4px; font-family:var(--hd); font-size:.66rem; font-weight:700; letter-spacing:.2em; text-transform:uppercase; line-height:1.15; color:var(--mut); }
#ROOT .pnfx-ins__t b{ color:var(--fg); font-weight:700; }
#ROOT .pnfx-sym{ display:grid; gap:18px 44px; grid-template-columns:minmax(0,1fr); align-items:start; }
#ROOT .pnfx-sym__flags{ display:grid; grid-template-columns:1fr 1fr; gap:14px; }
#ROOT .pnfx-fig{ margin:0; display:flex; flex-direction:column; gap:8px; }
#ROOT .pnfx-flag--big{ height:clamp(72px,11vw,150px); align-self:flex-start; }
#ROOT .pnfx-fig figcaption{ font-family:var(--hd); font-size:.7rem; font-weight:700; letter-spacing:.18em; text-transform:uppercase; color:var(--muted); }
#ROOT .pnfx-sym__b .pnst-lead,#ROOT .pnfx-sym__b .pnus-lead{ margin-bottom:14px; }
#ROOT .pnfx-sys{ display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px; margin:0; padding:0; list-style:none; }
#ROOT .pnfx-sy{ position:relative; display:flex; flex-direction:column; gap:2px; min-width:0; padding:14px 14px 12px 58px; border:1px solid var(--ihair); border-radius:12px; background:rgba(255,255,255,.62); transition:transform .25s ease, box-shadow .25s ease; }
#ROOT .pnfx-sy:hover{ transform:translateY(-2px); box-shadow:0 14px 26px -18px rgba(11,61,69,.45); }
#ROOT .pnfx-ic{ position:absolute; left:14px; top:14px; display:grid; place-items:center; width:34px; height:34px; border-radius:50%; background:#0B3D45; color:#F4ECD8; }
#ROOT .pnfx-ic svg{ width:20px; height:20px; }
#ROOT .pnfx-sy__k{ margin:0; font-family:var(--hd); font-size:.64rem; font-weight:700; letter-spacing:.2em; text-transform:uppercase; color:var(--tc); }
#ROOT .pnfx-sy h3{ margin:0; font-family:var(--hd); font-size:1.28rem; font-weight:600; line-height:1.1; color:var(--head); }
#ROOT .pnfx-sy__note{ font-size:.9rem; font-style:italic; color:var(--body); }
#ROOT .pnfx-sy__s{ margin:4px 0 0; font-size:.74rem; line-height:1.35; color:var(--muted); }
#ROOT .pnfx-sy__s a{ text-decoration:underline; text-decoration-color:rgba(16,38,43,.3); text-underline-offset:2px; }
@media (min-width:900px){
  #ROOT .pnfx-sym{ grid-template-columns:minmax(0,.62fr) minmax(0,1.38fr); }
  #ROOT .pnfx-sym__flags{ grid-template-columns:1fr; gap:18px; position:sticky; top:96px; }
}
/* the financing wire */
#ROOT .pnfx-wire{ --pnfx-g:#E3C258; position:relative; color:#F5F1E8; background:#082A30; }
#ROOT .pnfx-bar{ position:relative; display:flex; align-items:stretch; height:54px; overflow:hidden; background:linear-gradient(180deg,#0B3D45 0%,#093239 100%); border-top:1px solid rgba(227,194,88,.5); border-bottom:1px solid rgba(227,194,88,.18); }
#ROOT .pnfx-lab{ position:relative; z-index:2; flex:0 0 auto; display:flex; flex-direction:column; justify-content:center; gap:4px; margin:0; padding:0 clamp(14px,2vw,26px); background:#F4ECD8; color:#0B3D45; }
#ROOT .pnfx-lab b{ font-family:var(--hd); font-size:.78rem; font-weight:700; letter-spacing:.2em; text-transform:uppercase; line-height:1; white-space:nowrap; }
#ROOT .pnfx-lab i{ display:flex; align-items:center; gap:6px; font-style:normal; font-family:var(--hd); font-size:.6rem; font-weight:600; letter-spacing:.16em; text-transform:uppercase; line-height:1; opacity:.8; white-space:nowrap; }
#ROOT .pnfx-dot{ width:7px; height:7px; border-radius:50%; background:#B22234; animation:pnfxBeat 2s ease-in-out infinite; }
@keyframes pnfxBeat{ 50%{ opacity:.3; } }
#ROOT .pnfx-view{ position:relative; flex:1 1 auto; min-width:0; overflow:hidden;
  -webkit-mask-image:linear-gradient(90deg,transparent 0,#000 28px,#000 calc(100% - 44px),transparent 100%);
          mask-image:linear-gradient(90deg,transparent 0,#000 28px,#000 calc(100% - 44px),transparent 100%); }
#ROOT .pnfx-track{ display:flex; width:max-content; height:100%; animation:pnfxRun var(--pnfx-speed,60s) linear infinite; will-change:transform; }
@keyframes pnfxRun{ from{ transform:translate3d(0,0,0); } to{ transform:translate3d(-50%,0,0); } }
#ROOT .pnfx-bar:hover .pnfx-track,#ROOT .pnfx-bar:focus-within .pnfx-track,#ROOT .pnfx-wire.is-paused .pnfx-track{ animation-play-state:paused; }
#ROOT .pnfx-list{ display:flex; align-items:stretch; margin:0; padding:0; list-style:none; }
#ROOT .pnfx-list li{ display:flex; align-items:stretch; }
#ROOT .pnfx-i{ display:flex; align-items:center; gap:10px; height:100%; padding:0 clamp(18px,2vw,28px); border-right:1px solid rgba(245,241,232,.14); color:#F5F1E8; text-decoration:none; white-space:nowrap; }
#ROOT .pnfx-d{ font-family:var(--hd); font-size:.66rem; font-weight:700; letter-spacing:.16em; text-transform:uppercase; color:rgba(245,241,232,.62); }
#ROOT .pnfx-wf{ width:auto; height:16px; border-radius:2px; box-shadow:0 0 0 1px rgba(245,241,232,.25); }
#ROOT .pnfx-n{ font-family:var(--hd); font-size:.74rem; font-weight:700; letter-spacing:.16em; text-transform:uppercase; }
#ROOT .pnfx-f{ font-family:var(--hd); font-size:clamp(1.04rem,1.3vw,1.22rem); font-weight:700; color:var(--pnfx-g); }
#ROOT .pnfx-f--x{ color:#F5F1E8; }
#ROOT .pnfx-l{ font-size:clamp(.9rem,1.05vw,1rem); color:rgba(245,241,232,.86); }
#ROOT .pnfx-sig{ font-family:var(--hd); font-size:.6rem; font-weight:700; letter-spacing:.16em; text-transform:uppercase; padding:3px 7px 2px; border:1px solid rgba(245,241,232,.5); border-radius:3px; }
#ROOT .pnfx-so{ font-size:.72rem; color:rgba(245,241,232,.56); }
#ROOT .pnfx-i:hover .pnfx-l,#ROOT .pnfx-i:focus-visible .pnfx-l{ color:#F5F1E8; text-decoration:underline; text-decoration-color:#F0D68F; text-underline-offset:4px; }
#ROOT .pnfx-i:focus-visible,#ROOT .pnfx-pause:focus-visible{ outline:2px solid #F0D68F; outline-offset:-3px; }
#ROOT .pnfx-pause{ position:relative; z-index:2; flex:0 0 auto; width:48px; border:0; border-left:1px solid rgba(245,241,232,.14); background:transparent; color:#F5F1E8; font-size:.72rem; cursor:pointer; }
#ROOT .pnfx-pause:hover{ background:#0F4C5C; }
#ROOT .pnfx-pause__p{ display:none; }
#ROOT .pnfx-wire.is-paused .pnfx-pause__p{ display:inline; }
#ROOT .pnfx-wire.is-paused .pnfx-pause__s{ display:none; }
@media (max-width:760px){
  #ROOT .pnfx-bar{ height:50px; }
  #ROOT .pnfx-lab{ padding:0 12px; }
  #ROOT .pnfx-lab b{ font-size:.62rem; letter-spacing:.12em; }
  #ROOT .pnfx-lab i{ font-size:.52rem; letter-spacing:.12em; }
  #ROOT .pnfx-lab__x{ display:none; }
  #ROOT .pnfx-so{ display:none; }
  #ROOT .pnfx-pause{ width:42px; }
  #ROOT .pnfx-sys{ gap:8px; }
  #ROOT .pnfx-sy{ padding:12px 12px 10px; }
  #ROOT .pnfx-ic{ position:static; width:30px; height:30px; margin-bottom:6px; }
  #ROOT .pnfx-ic svg{ width:17px; height:17px; }
  #ROOT .pnfx-sy h3{ font-size:1.08rem; }
  #ROOT .pnfx-sy__note{ font-size:.82rem; }
  #ROOT .pnfx-sy__s{ font-size:.68rem; }
  #ROOT .pnfx-fig figcaption{ font-size:.6rem; letter-spacing:.14em; }
  #ROOT .pnfx-ins .pnfx-flag{ height:26px; }
  #ROOT .pnfx-ins__t{ font-size:.58rem; letter-spacing:.16em; }
}
/* /perfect-states/: the insignia of the United States and the open states in the hero */
#ROOT .pnfx-usins{ display:flex; align-items:center; gap:14px; margin:0 0 16px; }
#ROOT .pnfx-flag--hero{ height:clamp(46px,5.2vw,64px); }
#ROOT .pnfx-usins__t{ display:flex; flex-direction:column; gap:4px; margin:0; }
#ROOT .pnfx-usins__t b{ font-family:var(--hd); font-size:.78rem; font-weight:700; letter-spacing:.22em; text-transform:uppercase; line-height:1.1; color:var(--fg); }
#ROOT .pnfx-usins__t span{ font-family:"Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif; font-style:italic; font-size:.98rem; line-height:1.2; color:var(--mut); }
#ROOT .pnfx-usins__s{ font-family:var(--bd); font-style:normal; font-size:.7rem; color:var(--dim); text-decoration:underline; text-decoration-color:rgba(244,236,216,.3); text-underline-offset:2px; margin-left:6px; white-space:nowrap; }
#ROOT .pnfx-openk{ margin:14px 0 6px; font-family:var(--hd); font-size:.64rem; font-weight:700; letter-spacing:.22em; text-transform:uppercase; color:var(--dim); }
#ROOT .pnfx-opens{ display:flex; flex-wrap:wrap; gap:6px; margin:0; padding:0; list-style:none; }
#ROOT .pnfx-op{ display:inline-flex; align-items:center; gap:8px; min-height:36px; padding:5px 12px 5px 6px; border:1px solid rgba(244,236,216,.22); border-radius:999px; background:rgba(244,236,216,.05); color:var(--fg); font-family:var(--hd); font-size:.8rem; font-weight:600; letter-spacing:.06em; text-decoration:none; transition:border-color .2s ease, background .2s ease; }
#ROOT .pnfx-op img{ width:auto; height:20px; border-radius:2px; box-shadow:0 0 0 1px rgba(244,236,216,.25); }
#ROOT .pnfx-op:hover{ border-color:var(--g); background:rgba(227,194,88,.1); }
#ROOT .pnfx-op:focus-visible{ outline:2px solid var(--g); outline-offset:2px; }
@media (max-width:760px){
  #ROOT .pnfx-usins{ gap:10px; margin-bottom:12px; }
  #ROOT .pnfx-usins__t b{ font-size:.66rem; letter-spacing:.18em; }
  #ROOT .pnfx-usins__t span{ font-size:.88rem; }
  #ROOT .pnfx-op{ min-height:34px; font-size:.74rem; padding:4px 10px 4px 5px; }
  #ROOT .pnfx-op img{ height:18px; }
}
@media (prefers-reduced-motion:reduce){
  #ROOT .pnfx-wave,#ROOT .pnfx-dot{ animation:none; }
  #ROOT .pnfx-track{ animation:none; }
  #ROOT .pnfx-view{ overflow-x:auto; }
  #ROOT .pnfx-sy{ transition:none; }
  #ROOT .pnfx-sy:hover{ transform:none; }
}
/* the image of the state, full width, after the symbols (Preeti Sinha, Founder, 12 Dec 2026) */
#ROOT .pnfx-ph{ position:relative; margin:0; overflow:hidden; aspect-ratio:2/1; max-height:820px; min-height:300px; width:100%; background:#0A2240; }
#ROOT .pnfx-ph img{ position:absolute; inset:0; display:block; width:100%; height:100%; object-fit:cover; }
#ROOT .pnfx-ph::after{ content:""; position:absolute; inset:auto 0 0 0; height:46%; background:linear-gradient(0deg,rgba(10,34,64,.78) 0%,rgba(10,34,64,0) 100%); pointer-events:none; }
#ROOT .pnfx-ph figcaption{ position:absolute; z-index:1; left:0; right:0; bottom:0; max-width:1336px; margin:0 auto; padding:0 clamp(16px,4vw,48px) clamp(18px,3vw,36px); color:#F5EFE2; }
#ROOT .pnfx-ph__k{ display:block; margin:0 0 6px; font-family:"Barlow Condensed","Arial Narrow",Arial,sans-serif; font-size:.74rem; font-weight:700; letter-spacing:.26em; text-transform:uppercase; color:#F2B8C6; }
#ROOT .pnfx-ph__k::before{ content:"\2605"; margin-right:10px; letter-spacing:0; }
#ROOT .pnfx-ph__p{ display:block; font-family:var(--am-serif,Georgia,serif); font-size:clamp(1.05rem,1.8vw,1.5rem); line-height:1.25; text-shadow:0 1px 12px rgba(10,34,64,.5); }
@media (max-width:760px){
  #ROOT .pnfx-ph{ aspect-ratio:auto; height:62vw; min-height:260px; }
}
'''

JS = r'''
/* Perfect States extras: the pause button of the financing wire. */
(function(){
  var root = document.getElementById('ROOT');
  if (!root) { return; }
  var bands = root.querySelectorAll('.pnfx-wire');
  Array.prototype.forEach.call(bands, function (w) {
    var b = w.querySelector('.pnfx-pause');
    if (!b) { return; }
    b.addEventListener('click', function () {
      var on = w.classList.toggle('is-paused');
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.setAttribute('aria-label', on ? 'Play the wire' : 'Pause the wire');
    });
  });
})();
'''


def css(root):
    return CSS.strip().replace('#ROOT', '#' + root)


def js(root):
    return JS.strip().replace("'ROOT'", "'%s'" % root)


# ------------------------------------------------------------------------------------------- the United States blueprint
def blueprint_panel(root, manifest_keys):
    """v1.2 (2 Dec 2026): the Perfect States panel on perfectnations.com/blueprints/united-states/, under the hero. Preeti
    Sinha, Founder: "on the blueprint for the USA, add a bold dialog box about the Perfect States website,
    something using the same one as on the homepage or a bit more elaborate". Returns (html, css)."""
    chips, n_open = open_states(manifest_keys, link_cls='bps-op')
    doc = wire()
    flags = {k: v['flag'] for k, v in symbols()['states'].items()}
    latest = []
    for it in doc['items'][:3]:
        money = it['figure'].startswith(('US$', 'Up to US$'))
        fig = '<b class="bps-wf%s">%s</b>' % ('' if money else ' bps-wf--x', ent(it['figure'])) if it['figure'] else ''
        latest.append('<li><a href="%s" rel="noopener" title="Source: %s"><span class="bps-wd">%s</span>'
                      '<span class="bps-ws"><img src="%s" alt="" width="27" height="18" loading="lazy" decoding="async">%s</span>%s'
                      '<span class="bps-wl">%s</span></a></li>' % (
                          ent(it['url']), ent(it['source']), when(it['date']), FLAGCDN % flags[it['slug']], ent(it['state']), fig, ent(it['line'])))
    body = '''
<section class="bpx-band bpx-iv bps-band" id="bp-perfect-states" aria-labelledby="bp-ps-h">
  <div class="bpx-in">
    <div class="bps">
      <div class="bps-flagcol">
        %s
        <a class="bps-url" href="%s/">perfectstates.com</a>
      </div>
      <div class="bps-b">
        <p class="bps-eb"><span class="bps-new">New website</span>Perfect States &middot; The United States of America</p>
        <h2 class="bps-h" id="bp-ps-h">The BASE standards for every American.</h2>
        <p class="bps-t">Perfect Nations also works across the United States, on its own website, perfectstates.com. Each Perfect States blueprint shows where a state&rsquo;s residents stand on the BASE standards, what the state already owns, and the steps that would secure every standard for everyone, from Albany to Austin.</p>
        <ul class="bps-facts">
          <li><b>%d</b><span>of 50 state blueprints open</span></li>
          <li><b>%d</b><span>investment stories on the state wire</span></li>
          <li><b>7</b><span>basic standards of living for every resident</span></li>
        </ul>
        <ul class="bps-open" aria-label="State blueprints open now">%s</ul>
      </div>
      <div class="bps-wire">
        <p class="bps-k"><span class="bps-dot" aria-hidden="true"></span>Latest on the state financing wire</p>
        <ol class="bps-wlist">%s</ol>
        <a class="bpx-btn bps-go" href="%s/">Visit perfectstates.com</a>
      </div>
    </div>
  </div>
</section>''' % (flag_frame(us_flag(), 'pnfx-flag bps-flag'), SITE, n_open, len(doc['items']), chips, ''.join(latest), SITE)
    star = ("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='46' height='46'%3E%3Cpath fill='%23F5F1E8' "
            "d='M23 14l2.1 4.6 5 .5-3.8 3.3 1.1 4.9L23 24.8l-4.4 2.5 1.1-4.9-3.8-3.3 5-.5z'/%3E%3C/svg%3E")
    css = r'''
/* Perfect States on the United States blueprint (tools/us_extras.py, blueprint_panel) */
#ROOT .bps-band{ padding-top:clamp(18px,3vh,32px); }
#ROOT .bps{ position:relative; isolation:isolate; overflow:hidden; display:grid; grid-template-columns:auto minmax(0,1fr) minmax(0,.82fr); align-items:start; gap:22px 36px;
  padding:clamp(20px,2.6vw,34px); border-radius:22px; color:#F5F1E8; border:1px solid rgba(227,194,88,.55);
  background:radial-gradient(55% 80% at 100% 0%, rgba(227,194,88,.18) 0%, rgba(227,194,88,0) 60%), radial-gradient(50% 70% at 0% 100%, rgba(178,34,52,.16) 0%, rgba(178,34,52,0) 70%), linear-gradient(135deg,#0B3D45 0%,#082A30 100%);
  box-shadow:0 30px 60px -28px rgba(11,61,69,.7), 0 0 0 6px rgba(227,194,88,.08); }
#ROOT .bps::before{ content:""; position:absolute; inset:0; z-index:-1; pointer-events:none; opacity:.07; background-image:url("STARURI"); background-size:46px 46px;
  -webkit-mask-image:linear-gradient(90deg,transparent 30%,#000 100%); mask-image:linear-gradient(90deg,transparent 30%,#000 100%); }
#ROOT .bps-flagcol{ display:flex; flex-direction:column; gap:12px; align-items:flex-start; }
#ROOT .bps-flag{ height:clamp(96px,9.4vw,136px); transform:perspective(700px) rotateY(-10deg); transform-origin:left center; box-shadow:0 18px 32px -14px rgba(0,0,0,.65), 0 0 0 1px rgba(245,241,232,.18); }
#ROOT .bps-url{ font-family:var(--hd); font-size:1.02rem; font-weight:700; letter-spacing:.06em; color:#E3C258; text-decoration:none; border-bottom:1px solid rgba(227,194,88,.5); }
#ROOT .bps-url:hover{ border-bottom-color:#E3C258; }
#ROOT .bps-eb{ display:flex; flex-wrap:wrap; align-items:center; gap:6px 10px; margin:0 0 8px; font-family:var(--hd); font-size:.68rem; font-weight:700; letter-spacing:.22em; text-transform:uppercase; color:rgba(245,241,232,.72); }
#ROOT .bps-new{ padding:4px 9px 3px; border-radius:999px; background:#B22234; color:#FFFFFF; letter-spacing:.16em; }
#ROOT .bps-h{ margin:0 0 10px; font-family:var(--hd); font-weight:600; font-size:clamp(1.7rem,2.7vw,2.5rem); line-height:1.02; letter-spacing:0; color:#F5F1E8 !important; text-transform:none !important; }
#ROOT .bps-t{ margin:0 0 14px; max-width:62ch; font-size:1.02rem; line-height:1.5; color:rgba(245,241,232,.86); }
#ROOT .bps-facts{ display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:0; margin:0 0 14px; padding:0; list-style:none; border-top:1px solid rgba(245,241,232,.16); border-bottom:1px solid rgba(245,241,232,.16); }
#ROOT .bps-facts li{ display:flex; flex-direction:column; gap:2px; padding:10px 12px 10px 0; }
#ROOT .bps-facts li + li{ padding-left:14px; border-left:1px solid rgba(245,241,232,.16); }
#ROOT .bps-facts b{ font-family:var(--hd); font-size:clamp(1.8rem,2.6vw,2.4rem); font-weight:700; line-height:1; color:#F5F1E8; }
#ROOT .bps-facts span{ font-size:.82rem; line-height:1.3; color:rgba(245,241,232,.72); }
#ROOT .bps-open{ display:flex; flex-wrap:wrap; gap:6px; margin:0; padding:0; list-style:none; }
#ROOT .bps-op{ display:inline-flex; align-items:center; gap:8px; min-height:34px; padding:4px 12px 4px 5px; border:1px solid rgba(245,241,232,.22); border-radius:999px; background:rgba(245,241,232,.05); color:#F5F1E8; font-family:var(--hd); font-size:.8rem; font-weight:600; letter-spacing:.05em; text-decoration:none; transition:border-color .2s ease, background .2s ease; }
#ROOT .bps-op img{ display:block; width:auto; height:20px; border-radius:2px; box-shadow:0 0 0 1px rgba(245,241,232,.25); }
#ROOT .bps-op:hover{ border-color:#E3C258; background:rgba(227,194,88,.1); }
#ROOT .bps-wire{ display:flex; flex-direction:column; gap:10px; padding:16px; border-radius:16px; background:rgba(8,42,48,.72); border:1px solid rgba(245,241,232,.12); }
#ROOT .bps-k{ display:flex; align-items:center; gap:8px; margin:0; font-family:var(--hd); font-size:.66rem; font-weight:700; letter-spacing:.2em; text-transform:uppercase; color:rgba(245,241,232,.72); }
#ROOT .bps-dot{ width:7px; height:7px; border-radius:50%; background:#B22234; animation:bpsBeat 2s ease-in-out infinite; }
@keyframes bpsBeat{ 50%{ opacity:.3; } }
#ROOT .bps-wlist{ display:grid; gap:0; margin:0; padding:0; list-style:none; }
#ROOT .bps-wlist li + li{ border-top:1px solid rgba(245,241,232,.1); }
#ROOT .bps-wlist a{ display:grid; grid-template-columns:auto minmax(0,1fr); gap:2px 10px; padding:9px 0; color:#F5F1E8; text-decoration:none; }
#ROOT .bps-wd{ grid-column:1 / -1; font-family:var(--hd); font-size:.62rem; font-weight:700; letter-spacing:.16em; text-transform:uppercase; color:rgba(245,241,232,.56); }
#ROOT .bps-ws{ display:inline-flex; align-items:center; gap:6px; font-family:var(--hd); font-size:.74rem; font-weight:700; letter-spacing:.12em; text-transform:uppercase; }
#ROOT .bps-ws img{ width:auto; height:14px; border-radius:2px; }
#ROOT .bps-wf{ justify-self:end; font-family:var(--hd); font-size:1.05rem; font-weight:700; color:#E3C258; }
#ROOT .bps-wf--x{ color:#F5F1E8; }
#ROOT .bps-wl{ grid-column:1 / -1; font-size:.9rem; line-height:1.35; color:rgba(245,241,232,.84); }
#ROOT .bps-wlist a:hover .bps-wl{ text-decoration:underline; text-decoration-color:#F0D68F; text-underline-offset:3px; }
#ROOT .bps-go{ align-self:stretch; margin-top:4px; }
#ROOT .bps a:focus-visible{ outline:2px solid #E3C258; outline-offset:2px; }
@media (max-width:1100px){
  #ROOT .bps{ grid-template-columns:auto minmax(0,1fr); }
  #ROOT .bps-wire{ grid-column:1 / -1; }
  #ROOT .bps-wlist{ grid-template-columns:repeat(3,minmax(0,1fr)); gap:0 14px; }
  #ROOT .bps-wlist li + li{ border-top:0; }
}
@media (max-width:700px){
  #ROOT .bps{ grid-template-columns:minmax(0,1fr); gap:14px; padding:18px 16px; border-radius:16px; }
  #ROOT .bps-flagcol{ flex-direction:row; align-items:center; gap:14px; }
  #ROOT .bps-flag{ height:62px; transform:none; }
  #ROOT .bps-h{ font-size:1.6rem; }
  #ROOT .bps-t{ font-size:.96rem; }
  #ROOT .bps-facts span{ font-size:.74rem; }
  #ROOT .bps-op{ min-height:32px; font-size:.74rem; padding:3px 10px 3px 4px; }
  #ROOT .bps-op img{ height:18px; }
  #ROOT .bps-wlist{ grid-template-columns:minmax(0,1fr); }
  #ROOT .bps-wlist li + li{ border-top:1px solid rgba(245,241,232,.1); }
  #ROOT .bps-wlist li:nth-child(3){ display:none; }
}
@media (prefers-reduced-motion:reduce){ #ROOT .bps-dot{ animation:none; } #ROOT .bps-op{ transition:none; } }
'''.replace('STARURI', star)
    return body, (CSS.strip() + '\n' + css.strip()).replace('#ROOT', '#' + root)
