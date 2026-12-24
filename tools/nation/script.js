(function () {
  /* Blueprint v15.2 (24 Nov 2026): the three mandates, See the gap, Build one solution, Close every gap (Preeti Sinha,
       Founder). The stars of each mandate light as the band arrives; on phones 01 See, 02 Build and 03 Close
       move the rail; without an audited Floor, the Lab's standard and the Sovereign Mandate's figures follow the live file.
     Blueprint v14.9 (24 Nov 2026): Now possible with AI: a designed Solution, and the playbook brief, add what AI makes
       possible after What Perfect Nations advises (the field "ai"; Preeti Sinha, Founder).
     Blueprint v11.9: a designed Solution offers Discuss this Solution; Plan a Blueprint Lab opens The Blueprint Lab.
     v11.5: the page follows its live data file and the State of Nations.
     v11.5: the register reads "Capital already committed" (the anchor #bp-register and the key capital.register are
       unchanged); "Already working in" the nation is its own band after 02 Capital, its cards built as h3 under
       its h2 (#bp-ent-h, the heading from the live file).
     v11.3: fewer words (the Steward-General, 9 Nov 2026): the register shows four lines, each opening on its dates
       and terms; the Newswire shows three headlines, then All news; a Solution shows The challenge, and The deal and
       What Perfect Nations advises open on a click (labels and texts unchanged); a longer summary shows its first
       sentence, then Read more. The tiles of What we do keep one short line each.
     v11.1: What Perfect Nations advises (9 Nov 2026):
       a Solution reads 01 The challenge, 02 What Perfect Nations advises; the Solution for the nation reads
       01 The challenge, 02 The deal, 03 What Perfect Nations advises (as tools/build_nations.py writes them).
     - On load it reads data/<nation>.json (raw.githubusercontent.com, then jsDelivr) for the nation line and
       the figures at a glance, the stars, the register, the record, the assets, the enterprises and
       the Newswire.
     - Near the Solutions it reads data/solutions-by-nation.json and data/state-of-nations.json for the
       Solution for this nation and every State of Nations Solution about it.
     - Every file is revalidated (cache:'no-cache'): an unchanged file costs a 304, not a download.
     The page code stays wherever a file cannot be read. No composite score is computed: each of the seven
     standards keeps its own figure and source, and the one furthest from reach is marked. */
  /*pn:cfg*/
  var root = document.getElementById(CFG.root);
  if (!root || root.getAttribute('data-live') === '1') return;
  root.setAttribute('data-live', '1');
  var BASES = ['https://raw.githubusercontent.com/preetisinha70-PN/perfect-nations/main/',
               'https://cdn.jsdelivr.net/gh/preetisinha70-PN/perfect-nations@main/'];
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var ORDER = ['Food', 'Water', 'Shelter', 'Energy', 'Education', 'Health', 'Livelihoods'];
  var COLOURS = CFG.colours || [];
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function q(s) { return root.querySelector(s); }
  function qa(s) { return root.querySelectorAll(s); }
  /* v13.2: the National Day in the band under the hero: the days to it, counted on the visitor's own calendar */
  (function () {
    var nd = root.querySelector('#bp-nd'), c = root.querySelector('#bp-nd-c');
    if (!nd || !c) return;
    var m = +nd.getAttribute('data-m'), d = +nd.getAttribute('data-d');
    if (!m || !d) return;
    var now = new Date(), today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var next = new Date(today.getFullYear(), m - 1, d);
    if (next < today) next = new Date(today.getFullYear() + 1, m - 1, d);
    var n = Math.round((next - today) / 864e5);
    var greet = nd.getAttribute('data-greet') || '';
    c.textContent = n === 0 ? ('Today' + (greet ? ' \u00b7 ' + greet : '')) : n === 1 ? 'Tomorrow' : 'In ' + n + ' days';
    if (n === 0) nd.classList.add('is-today'); else if (n <= 15) nd.classList.add('is-soon');
    c.hidden = false;
  })();
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function T(v) { return typeof v === 'string' ? v : ''; }
  function okUrl(u) { return typeof u === 'string' && /^https:\/\/[^\s'"()<>\\]+$/.test(u); }
  /* 24 Dec 2026: a source on the blocked list (tools/trusted_sources.py) is never linked; its words stay */
  var HELD = /*pn:held*/[];
  function held(u) { var h = (String(u).split('/')[2] || '').toLowerCase().split(':')[0]; return HELD.some(function (d) { return h === d || h.slice(-d.length - 1) === '.' + d; }); }
  function link(a, u) { if (held(u)) return a; a.href = u; a.target = '_blank'; a.rel = 'noopener noreferrer'; return a; }
  function num(v) { return typeof v === 'number' && isFinite(v) && v >= 0 && v <= 100; }
  function fmt(v) { return String(Math.round(v * 10) / 10); }
  function lab(n) { return n === 'Livelihoods' ? 'Livelihood' : n; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function commas(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function popFmt(n) { if (!(n > 0)) return ''; if (n < 1e6) return commas(Math.round(n)); if (n < 1e9) return (n / 1e6).toFixed(1) + 'm'; return (n / 1e9).toFixed(2) + 'bn'; }
  function longDate(iso) { var p = String(iso || '').split('-'); if (p.length !== 3) return ''; return (+p[2]) + ' ' + MONTHS[(+p[1]) - 1] + ' ' + p[0]; }
  function shortDate(iso) { var p = String(iso || '').split('-'); if (p.length !== 3) return ''; return (+p[2]) + ' ' + MONTHS[(+p[1]) - 1].slice(0, 3) + ' ' + p[0]; }
  function money(parent, v, m) { if (m) parent.appendChild(el('span', 'bpx-money', v)); else parent.appendChild(document.createTextNode(v)); }
  /* v14.0: every text from the data passes noSI() first; the rule is in tools/no_si.py (16 Nov 2026) */
  var NOSI_T = /super ?intelligence|\(SI\)|\bSI\b(?![.\-\/=])/i;
  var NOSI = /(^|[.!?]\s+)[^.!?]*?(super ?intelligence|\(SI\)|\bSI\b(?![.\-\/=]))[^.!?]*?[.!?](?:\s+|$)/gi;
  function noSI(o) {
    if (typeof o === 'string') { for (var n = 0; n < 3 && NOSI_T.test(o); n++) o = o.replace(NOSI, '$1'); return o.replace(/^\s+|\s+$/g, ''); }
    if (o && typeof o === 'object') for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k) && k !== 'si' && k !== 'url') o[k] = noSI(o[k]);
    return o;
  }
  function get(path, done, fail) {
    var i = 0;
    (function next() {
      if (i >= BASES.length) { if (fail) fail(); return; }
      fetch(BASES[i++] + path, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); })
        .then(function (d) { return done(noSI(d)); }).catch(next);
    })();
  }
  function near(target, fn, margin) {
    if (!target) return;
    if (!('IntersectionObserver' in window)) { fn(); return; }
    var io = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { io.disconnect(); fn(); } }, { rootMargin: margin || '0px' });
    io.observe(target);
  }

  /* ---------- the sections rise as they arrive (always shown after a few seconds) ---------- */
  (function reveal() {
    var parts = qa('.bpx-do, .bpx-assets, .bpx-pc');
    if (reduce || !('IntersectionObserver' in window)) { Array.prototype.forEach.call(parts, function (p) { p.classList.add('is-in'); }); return; }
    Array.prototype.forEach.call(parts, function (p) {
      p.classList.add('is-armed');
      near(p, function () { p.classList.add('is-in'); }, '0px 0px -12% 0px');
      setTimeout(function () { p.classList.add('is-in'); }, 9000);
    });
  })();

  /* ---------- interactions that also serve the page code ---------- */
  function wireRegister() {
    var list = q('#bp-irs'), more = q('#bp-showall');
    if (!list) return;
    var buttons = qa('.bpx-filters .bpx-fb');
    if (more) {
      var c = more.cloneNode(true); more.parentNode.replaceChild(c, more); more = c;
      var nl = list.querySelectorAll('.bpx-ir[data-cat]').length;
      more.hidden = nl <= 4; more.classList.remove('is-phone');
      more.addEventListener('click', function () { list.classList.add('is-all'); more.hidden = true; });
    }
    Array.prototype.forEach.call(buttons, function (btn) {
      btn.addEventListener('click', function () {
        var f = btn.getAttribute('data-filter');
        Array.prototype.forEach.call(buttons, function (b) { var on = b === btn; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
        if (f !== 'all') { list.classList.add('is-all'); if (more) more.hidden = true; }
        Array.prototype.forEach.call(list.querySelectorAll('.bpx-ir'), function (r) { r.hidden = !(f === 'all' || r.getAttribute('data-cat') === f); });
      });
    });
  }
  wireRegister();
  (function mail() {
    var t = q('#bp-toast'), c = q('#bp-toast-copy'), x = q('#bp-toast-x'), timer;
    if (!t) return;
    function hide() { t.hidden = true; }
    root.addEventListener('click', function (e) {
      var a = e.target.closest ? e.target.closest('a[href^="mailto:"]') : null;
      if (!a) return;
      t.hidden = false; if (c) c.textContent = 'Copy address';
      clearTimeout(timer); timer = setTimeout(hide, 12000);
    });
    if (x) x.addEventListener('click', hide);
    if (c) c.addEventListener('click', function () {
      var addr = 'contact@perfectnations.com'; /* v12.8: .com, in place of .org (12 Nov 2026) */
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(addr).then(function () { c.textContent = 'Copied'; }, function () { c.textContent = addr; });
      else c.textContent = addr;
    });
  })();
  /* a link to the Sources opens them */
  root.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('a[href="#bp-sources"]') : null, d = q('#bp-sources');
    if (a && d) d.open = true;
  });
  /* the handwriting of the Letter loads only when the Letter is near, so it never holds up the first screen */
  near(q('#bp-letter'), function () {
    if (document.querySelector('link[data-pn-caveat]')) return;
    var l = document.createElement('link'); l.rel = 'stylesheet'; l.setAttribute('data-pn-caveat', '1');
    l.href = 'https://fonts.googleapis.com/css2?family=Caveat:wght@600&display=swap'; document.head.appendChild(l);
  }, '600px 0px');

  /* ---------- the stars: a star opens its figure and source in the card beneath ---------- */
  var sky = q('.bpx-stars'), stars = sky ? sky.querySelectorAll('.bpx-star') : [];
  function starAt(pos) { for (var s = 0; s < stars.length; s++) if (+stars[s].getAttribute('data-pos') === pos) return stars[s]; return null; }
  function pick(i) {
    var li = q('.bpx-std li[data-i="' + i + '"]'), call = q('#bp-call');
    if (!li || !call) return;
    Array.prototype.forEach.call(stars, function (s) { var on = +s.getAttribute('data-i') === i; s.classList.toggle('is-on', on); s.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    call.style.setProperty('--c', li.getAttribute('data-c') || COLOURS[i] || '#8A5A12');
    var v = q('#bp-call-v'), n = q('#bp-call-n'), f = q('#bp-call-f'), l = q('#bp-call-l'), a = q('#bp-call-s');
    var b = li.querySelector('b'), sp = li.querySelector('span'), sm = li.querySelector('small'), src = li.querySelector('a');
    if (v && b) v.textContent = b.textContent;
    if (n && sp) n.textContent = sp.textContent;
    if (f) f.hidden = !li.classList.contains('is-bind');
    if (l) l.textContent = sm ? sm.textContent : '';
    if (a) { if (src) { a.hidden = false; a.textContent = src.textContent; a.href = src.href; } else a.hidden = true; }
    var t = call.querySelector('.bpx-call__t');
    if (t && !reduce) { t.classList.remove('is-fade'); void t.offsetWidth; t.classList.add('is-fade'); }
  }
  Array.prototype.forEach.call(stars, function (s) {
    var k = +s.getAttribute('data-i'), pos = +s.getAttribute('data-pos');
    s.addEventListener('click', function () { pick(k); });
    s.addEventListener('keydown', function (e) {
      var to = null;
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(k); return; }
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') to = starAt((pos + 1) % 7);
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') to = starAt((pos + 6) % 7);
      if (to) { e.preventDefault(); pick(+to.getAttribute('data-i')); to.focus(); }
    });
  });
  if (sky) near(sky, function () { sky.classList.add('is-in'); }, '-8% 0px');

  function standards(d) {
    if (!d.guarantees || d.guarantees.length !== 7) return;
    var g = {}, ok = true;
    d.guarantees.forEach(function (x) { if (!x || ORDER.indexOf(x.name) < 0 || !(x.value === null || num(x.value))) ok = false; else g[x.name] = x; });
    if (!ok || Object.keys(g).length !== 7) return;
    var scored = ORDER.filter(function (n) { return num(g[n].value); });
    var set = d.coverage && d.coverage.set_by === 'Livelihood' ? 'Livelihoods' : (d.coverage && d.coverage.set_by);
    var bind = ORDER.indexOf(set) >= 0 ? set : (scored.length ? scored.reduce(function (a, b) { return g[b].value < g[a].value ? b : a; }, scored[0]) : null);
    function shown(x) { return T(x.display) || (num(x.value) ? fmt(x.value) : '\u2013'); }
    Array.prototype.forEach.call(stars, function (s) {
      var k = +s.getAttribute('data-i'), name = ORDER[k], x = g[name];
      var vl = s.querySelector('.bpx-star__v'); if (vl) vl.textContent = shown(x).length <= 7 ? shown(x) : '\u2013';
      s.setAttribute('aria-label', lab(name) + ': ' + shown(x) + (name === bind ? ', the standard furthest from reach' : ''));
      s.classList.toggle('is-bind', name === bind);
    });
    var ul = q('.bpx-std');
    if (ul) {
      ul.textContent = '';
      ORDER.forEach(function (n, k) {
        var x = g[n], item = el('li', n === bind ? 'is-bind' : '');
        item.setAttribute('data-i', String(k)); item.setAttribute('data-c', COLOURS[k] || '');
        item.appendChild(el('span', '', lab(n)));
        item.appendChild(el('b', '', shown(x)));
        if (T(x.note)) item.appendChild(el('small', '', x.note));
        if (okUrl(x.url)) item.appendChild(link(el('a', '', T(x.source) || 'Source'), x.url));
        ul.appendChild(item);
      });
    }
    var on = sky && sky.querySelector('.bpx-star.is-on');
    pick(on ? +on.getAttribute('data-i') : ORDER.indexOf(bind));
    var t3 = q('.bpx-t[href="#bp-pc"] .bpx-t__q');
    if (t3 && bind) t3.textContent = 'The BASE standards, star by star. ' + lab(bind) + ' is furthest from reach today.';
    return bind;
  }

  /* ---------- the nation line, the figures at a glance and the price ---------- */
  function glance(d, bind) {
    var h = d.hero || {}, cv = d.coverage || {};
    var nl = q('.bpx-hero__nation'); if (nl && T(h.lead)) nl.textContent = h.lead;
    var pop = +d.population;
    var pc = q('.bpx-stats [data-k="pop"] b'); if (pc && pop > 0) pc.textContent = popFmt(pop);
    var gp = q('.bpx-stats [data-k="gap"]');
    if (gp && T(cv.gap)) {
      gp.querySelector('b').textContent = cv.gap;
      var t = T(cv.gap_text).trim(); t = t.indexOf(':') >= 0 ? t.split(':')[0] : t.split(/\.\s/)[0]; t = t.replace(/\.$/, '');
      if (/^Of /.test(t) && /(%|in \d+)$/.test(cv.gap)) t = 'of ' + t.slice(3);
      if (t) gp.querySelector('span').textContent = t;
      var bi = gp.querySelector('em i'); if (bi && bind) bi.textContent = lab(bind);
    }
    var okPrice = /^\$[0-9][0-9.,]*(bn|m|B|M)?$/.test(T(cv.price)) && /^\$[0-9][0-9,]*$/.test(T(cv.perfect_capita));
    if (okPrice) {
      var pr = q('.bpx-stats [data-k="price"] b'); if (pr) pr.textContent = cv.price;
      var s1 = q('.bpx-sum [data-k="pc"] b'), s2 = q('.bpx-sum [data-k="pop"] b'), s3 = q('.bpx-sum [data-k="price"] b');
      if (s1) s1.textContent = cv.perfect_capita;
      if (s2 && pop > 0) s2.textContent = commas(Math.round(pop));
      if (s3) s3.textContent = cv.price;
    }
  }

  /* ---------- the register, the record, the assets, the enterprises ---------- */
  var CAT = { govt: 'Government', humanitarian: 'Humanitarian', multi: 'Multilateral', regional: 'Regional', bilat: 'Bilateral', 'private': 'Private', impact: 'Impact' };
  var CATS = ['govt', 'humanitarian', 'multi', 'regional', 'bilat', 'private', 'impact'];
  function record(list) {
    var ul = q('.bpx-recs'); if (!ul || !list || !list.length) return;
    var items = list.filter(function (x) { return x && T(x.value) && T(x.text) && okUrl(x.url); }); if (!items.length) return;
    ul.textContent = '';
    items.forEach(function (x) { var li = el('li'), b = el('b'); money(b, x.value, x.money); li.appendChild(b); li.appendChild(el('span', '', x.text)); li.appendChild(link(el('a', '', T(x.source) || 'Source'), x.url)); ul.appendChild(li); });
  }
  function register(list) {
    var irs = q('#bp-irs'); if (!irs || !list || !list.length) return;
    var lines = list.filter(function (x) { return x && T(x.name) && T(x.cat) && okUrl(x.url); }); if (!lines.length) return;
    var count = {};
    irs.textContent = ''; irs.classList.remove('is-all');
    lines.forEach(function (x, i) {
      var cat = x.cat.replace(/[^a-z]/g, ''), tone = T(x.tone).replace(/[^a-z]/g, '') || 'active';
      count[cat] = (count[cat] || 0) + 1;
      var li = el('li', 'bpx-ir' + (i >= 4 ? ' bpx-ir--more' : '')); li.setAttribute('data-cat', cat);
      var det = el('details'), sm = el('summary'), tags = el('span', 'bpx-tags');
      tags.appendChild(el('span', 'bpx-cat', CAT[cat] || cat)); tags.appendChild(el('span', 'bpx-stat bpx-stat--' + tone, T(x.status) || 'Active')); sm.appendChild(tags);
      sm.appendChild(el('span', 'bpx-ir__n', x.name));
      var a = el('span', 'bpx-ir__a'); if (T(x.amount)) money(a, x.amount, x.money); sm.appendChild(a); det.appendChild(sm);
      var b = el('div', 'bpx-ir__b');
      if (T(x.detail)) b.appendChild(el('p', 'bpx-ir__d', x.detail));
      if (T(x.note)) b.appendChild(el('p', 'bpx-ir__note', x.note));
      if (T(x.text)) b.appendChild(el('p', '', x.text));
      if (x.by && x.by.length) { var by = el('p', 'bpx-ir__by'); x.by.forEach(function (s) { if (T(s)) by.appendChild(el('span', '', s)); }); if (by.children.length) b.appendChild(by); }
      b.appendChild(link(el('a', 'bpx-ir__src', 'Source'), x.url));
      det.appendChild(b); li.appendChild(det); irs.appendChild(li);
    });
    var more = q('#bp-showall'); if (more) more.textContent = 'Show all ' + lines.length + ' lines';
    var fw = q('.bpx-filters');
    if (fw) {
      fw.textContent = '';
      ['all'].concat(CATS.filter(function (k) { return count[k]; })).forEach(function (k) {
        var bt = el('button', 'bpx-fb' + (k === 'all' ? ' is-on' : '')); bt.type = 'button'; bt.setAttribute('data-filter', k); bt.setAttribute('aria-pressed', k === 'all' ? 'true' : 'false');
        bt.appendChild(document.createTextNode((k === 'all' ? 'All' : CAT[k]) + ' ')); bt.appendChild(el('span', '', String(k === 'all' ? lines.length : count[k])));
        fw.appendChild(bt);
      });
    }
    wireRegister();
    var rg = q('.bpx-stats [data-k="reg"] b'); if (rg) rg.textContent = String(lines.length);
    var t2 = q('.bpx-t[href="#bp-capital"] .bpx-t__q');
    if (t2) t2.textContent = lines.length === 1 ? 'One instrument on record, sourced.' : lines.length + ' instruments and investments on record, every one sourced.';
  }
  function assets(list, pics) {
    var ul = q('.bpx-acards'); if (!ul || !list || !list.length) return;
    var items = list.filter(function (x) { return x && T(x.name) && T(x.figure); }); if (!items.length) return;
    ul.textContent = ''; ul.setAttribute('data-n', String(items.length));
    /* v15.0 test: picture cards when the nation's data switches them on (assets.pictures) */
    ul.classList.toggle('bpx-acards--pics', !!pics);
    items.forEach(function (x, i) {
      var li = el('li', 'bpx-acard'); li.style.setProperty('--i', String(i));
      var img = pics && x.images && x.images[0], bar = null;
      if (img && /^https:\/\//.test(img)) {
        li.classList.add('bpx-acard--pic');
        var f = document.createElement('figure'); f.className = 'bpx-acard__pic';
        var im = document.createElement('img'); im.src = img; im.alt = T(x.alt) ? x.alt : x.name;
        if (x.thumb && /^https:\/\//.test(x.thumb)) { im.srcset = x.thumb + ' 300w, ' + img + ' 768w'; im.sizes = '(max-width:640px) 80vw, 33vw'; }
        im.width = 768; im.height = 573; im.loading = 'lazy'; im.decoding = 'async';
        im.onerror = function () { if (f.parentNode) f.parentNode.removeChild(f); };
        f.appendChild(im); li.appendChild(f);
        var m = /^\s*([0-9]+(?:\.[0-9]+)?)\s*%\s*$/.exec(String(x.figure));
        if (m && +m[1] > 0 && +m[1] <= 100) { bar = el('span', 'bpx-acard__bar'); bar.setAttribute('aria-hidden', 'true'); var bb = el('b', ''); bb.style.width = m[1] + '%'; bar.appendChild(bb); }
      }
      var n = el('span', 'bpx-acard__n', pad(i + 1)); n.setAttribute('aria-hidden', 'true'); li.appendChild(n);
      var fig = el('p', 'bpx-acard__fig'), b = el('b', '', x.figure); fig.appendChild(b);
      if (T(x.label)) fig.appendChild(el('span', '', x.label)); li.appendChild(fig);
      if (bar) li.appendChild(bar);
      li.appendChild(el('h3', '', x.name));
      if (T(x.text)) li.appendChild(el('p', '', x.text));
      ul.appendChild(li);
    });
    var t1 = q('.bpx-t[href="#bp-assets"] .bpx-t__q');
    if (t1 && items.length > 1) {
      var words = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
      t1.textContent = 'Every sovereign asset, valued. ' + (words[items.length] || String(items.length)) + ' lead the way below.';
    }
  }
  function enterprises(list) {
    var ul = q('.bpx-ents'); if (!ul || !list || !list.length) return;
    var items = list.filter(function (x) { return x && T(x.name) && (okUrl(x.url) || /^mailto:[^\s'"<>]+$/.test(x.url || '')); }); if (!items.length) return;
    ul.textContent = '';
    items.forEach(function (x) {
      var li = el('li'); li.appendChild(el('span', 'bpx-ent__s', T(x.standard))); li.appendChild(el('h3', '', x.name));
      if (T(x.text)) li.appendChild(el('p', '', x.text));
      li.appendChild(link(el('a', '', T(x.source) || 'Source'), x.url)); ul.appendChild(li);
    });
  }
  function head(id, s) { var h = q('#' + id); if (h && T(s)) h.textContent = s; }

  /* ---------- the Newswire: five lines in the page, three in view (v11.3), then All news ---------- */
  var SHOW = 5, VIEW = 3;
  /* v15.4 (Preeti Sinha, Founder, 30 Nov 2026): a deal with a Deal Note shows the Perfect Nations headline
     and opens the Deal Note on State of Nations; every link to another publisher says External article. */
  var SON_URL = 'https://perfectnations.com/state-of-nations/';
  var LANGS = { ar: 'Arabic', ca: 'Catalan', cs: 'Czech', da: 'Danish', de: 'German', el: 'Greek', es: 'Spanish', fr: 'French', hr: 'Croatian', hu: 'Hungarian',
    id: 'Indonesian', it: 'Italian', ja: 'Japanese', ko: 'Korean', nl: 'Dutch', pl: 'Polish', pt: 'Portuguese', ro: 'Romanian', ru: 'Russian', sk: 'Slovak',
    sl: 'Slovenian', sr: 'Serbian', sv: 'Swedish', tr: 'Turkish', uk: 'Ukrainian', vi: 'Vietnamese', zh: 'Chinese' };
  function titleB(t, hl) {
    var b = el('b'), at = hl ? t.indexOf(hl) : -1;
    if (at >= 0) { b.appendChild(document.createTextNode(t.slice(0, at))); b.appendChild(el('span', 'bpx-money', hl)); b.appendChild(document.createTextNode(t.slice(at + hl.length))); } else b.textContent = t;
    return b;
  }
  function extA(w) {
    var src = w.source || 'the publisher', a = link(el('a', 'bpx-ext'), w.url);
    a.appendChild(el('i', '', 'External article')); a.appendChild(document.createTextNode(' ' + src));
    a.setAttribute('aria-label', 'External article at ' + src + ', opens in a new tab'); return a;
  }
  function wireLi(w) {
    if (!w || !w.title || !okUrl(w.url)) return null;
    var li = el('li'), tm = el('time', '', w.label || shortDate(w.date) || w.date); tm.setAttribute('datetime', w.date || ''); li.appendChild(tm);
    var n = +w.dn > 0 && T(w.dn_title) ? +w.dn : 0, x = el('p', 'bpx-wx'), a;
    if (n) {
      li.className = 'has-dn';
      var an = +w.dn_an > 0 ? +w.dn_an : 0; /* State of Nations v12.0: an item that opens a Perfect Nations Analysis */
      a = el('a'); a.href = SON_URL + (an ? '#analysis-' + an : '#deal-' + pad(n)); a.appendChild(titleB(w.dn_title, w.dn_figure)); li.appendChild(a);
      li.appendChild(el('span', 'bpx-src', ''));
      x.appendChild(el('b', 'bpx-dn', an ? 'Analysis No. ' + an : 'Deal Note No. ' + pad(n))); if (!held(w.url)) x.appendChild(extA(w));
    } else {
      /* v15.8 (Preeti Sinha, Founder, 3 Dec 2026): a headline in another language shows in English, the original under it */
      a = link(el('a'), w.url); a.appendChild(T(w.title_en) ? titleB(w.title_en, w.highlight_en || '') : titleB(w.title, w.highlight)); li.appendChild(a);
      if (T(w.title_en)) { var o = el('span', 'bpx-orig'), oi = el('i', '', w.title); o.appendChild(el('b', '', LANGS[w.lang] || 'Original')); o.appendChild(document.createTextNode(' ')); if (/^[a-z]{2,3}$/.test(w.lang || '')) oi.setAttribute('lang', w.lang); o.appendChild(oi); li.appendChild(o); }
      li.appendChild(el('span', 'bpx-src', w.source || ''));
      x.appendChild(el('i', 'bpx-xl', 'External article'));
    }
    li.appendChild(x); return li;
  }
  function newswire(d) {
    var wire = q('#bp-newswire .bpx-wire');
    if (wire && d.newswire && d.newswire.length) {
      wire.textContent = '';
      d.newswire.slice(0, SHOW).forEach(function (w) { var li = wireLi(w); if (li) wire.appendChild(li); });
      if (!wire.children.length) { var none = el('li', 'bpx-wire__none'); none.appendChild(el('b', '', 'The first sourced news for ' + CFG.name + ' is in review.')); wire.appendChild(none); }
      allNews(wire, d.newswire);
    }
    var sd = q('.bpx-stew time'); if (sd && d.updated) { var L = longDate(d.updated); if (L) { sd.setAttribute('datetime', d.updated); sd.textContent = 'Last updated ' + L; } }
  }
  function allNews(wire, shown) {
    var btn = q('#bp-newswire .bpx-allnews'), nw = q('#bp-newswire'); if (!btn || !nw) return;
    nw.classList.add('is-js');
    var seen = {}, extra = [], done = false;
    function add(w) { if (w && w.title && okUrl(w.url) && !seen[w.url]) { seen[w.url] = 1; extra.push(w); } }
    shown.slice(0, SHOW).forEach(function (w) { if (w && w.url) seen[w.url] = 1; });
    shown.slice(SHOW).forEach(add);
    function show() {
      if (done) return; done = true;
      var more = el('ul', 'bpx-wire'); more.id = 'bp-wire-more'; more.hidden = true;
      extra.forEach(function (w) { var li = wireLi(w); if (li) more.appendChild(li); });
      /* three lines show; the button opens the rest */
      if (!more.children.length && wire.children.length <= VIEW) return;
      if (more.children.length) wire.parentNode.insertBefore(more, btn);
      var label = 'All news (' + (wire.children.length + more.children.length) + ')';
      btn.textContent = label; btn.setAttribute('aria-expanded', 'false'); btn.hidden = false;
      if (more.children.length) btn.setAttribute('aria-controls', 'bp-wire-more');
      btn.addEventListener('click', function () { var open = !nw.classList.contains('is-open'); nw.classList.toggle('is-open', open); more.hidden = !open; btn.setAttribute('aria-expanded', open ? 'true' : 'false'); btn.textContent = open ? 'Show fewer' : label; });
    }
    if (shown.length < 8) { show(); return; }
    get('archive/newswire/' + CFG.slug + '.json', function (list) { if (list && typeof list.length === 'number') for (var k = 0; k < list.length; k++) add(list[k]); show(); }, show);
  }

  /* ---------- Solutions (from State of Nations) ---------- */
  var nationFile = null, solDone = false;
  /* v11.3: The challenge and What Perfect Nations advises show; The deal opens on a click, its label as the summary */
  function howList(rows) {
    var how = el('ul', 'bpx-sol__how');
    rows.forEach(function (r, i) {
      var it = el('li'), sp = el('span', '', r[2]);
      if (r[3]) { sp.appendChild(document.createTextNode(' ')); sp.appendChild(r[3]); }
      if (r[1] !== 'The deal') { it.appendChild(el('b', '', r[0])); it.appendChild(el('strong', '', r[1])); it.appendChild(sp); }
      else {
        it.className = 'bpx-sol__x';
        var dt = el('details'), su = el('summary');
        su.appendChild(el('b', '', r[0])); su.appendChild(el('strong', '', r[1])); dt.appendChild(su); dt.appendChild(sp); it.appendChild(dt);
      }
      how.appendChild(it);
    });
    return how;
  }
  function moreBox(inner, about) {
    var dt = el('details', 'bpx-more'), su = el('summary', '', 'Read more'), b = el('div', 'bpx-more__b');
    su.setAttribute('aria-label', 'Read more: ' + about); dt.appendChild(su); b.appendChild(inner); dt.appendChild(b); return dt;
  }
  function firstSentence(s) {
    var t = String(s || '').trim(), m = /[.!?]\s+(?=[A-Z\u201c\u2026"])/.exec(t);
    return m ? [t.slice(0, m.index + 1), t.slice(m.index + m[0].length)] : [t, ''];
  }
  function solCard(x, sigName, sigRole) {
    var li = el('li', 'bpx-sol'), design = x.kind === 'design', deal = x.kind === 'deal';
    /* v11.4: a Solution Perfect Nations designs, or a Deal Note (a market deal read by Perfect Nations) */
    var k = el('p', 'bpx-sol__k'); k.appendChild(el('b', '', (deal ? 'Deal Note No. ' : 'Solution No. ') + pad(x.no || 0)));
    var tm = el('time', '', x.label || shortDate(x.date) || ''); tm.setAttribute('datetime', x.date || ''); k.appendChild(tm); li.appendChild(k);
    var h = el('h3'), href = okUrl(x.url) ? x.url : 'https://perfectnations.com/state-of-nations/#' + (deal ? 'deal-' : 'solution-') + pad(x.no || 0);
    h.appendChild(link(el('a', '', x.title), href)); li.appendChild(h);
    if (design && T(x.standfirst)) li.appendChild(el('p', '', x.standfirst));
    if (T(x.challenge) && T(x.advises)) {
      var hr = [['01', 'The challenge', x.challenge], ['02', 'What Perfect Nations advises', x.advises]];
      if (design && T(x.ai)) hr.push(['03', 'Now possible with Perfect Nations Intelligence', x.ai]);
      li.appendChild(howList(hr));
    }
    else if (T(x.standfirst) || T(x.summary)) {
      var fs = firstSentence(x.standfirst || x.summary);
      li.appendChild(el('p', '', fs[0]));
      if (fs[1]) li.appendChild(moreBox(el('p', '', fs[1]), x.title));
    }
    if (T(x.figure)) { var f = el('p', 'bpx-sol__fig'); f.appendChild(el('b', '', x.figure)); if (T(x.caption)) f.appendChild(el('span', '', x.caption)); li.appendChild(f); }
    var foot = el('div', 'bpx-sol__foot'), sig = el('span', 'bpx-sig', 'From');
    sig.appendChild(el('b', '', sigName)); if (sigRole) sig.appendChild(el('small', '', sigRole)); foot.appendChild(sig);
    var acts = el('span', 'bpx-sol__acts');
    acts.appendChild(link(el('a', 'bpx-btn', deal ? 'Read the Deal Note' : 'Read the Solution'), href));
    /* v11.9: a designed Solution also offers Discuss this Solution (the Contact page, that Solution chosen) */
    if (design && x.no) {
      acts.appendChild(link(el('a', 'bpx-btn bpx-btn--line', 'Discuss this Solution'),
        'https://perfectnations.com/contact/?about=solution-' + (+x.no) + '&country=' + encodeURIComponent(x.nation || CFG.name)));
    }
    foot.appendChild(acts); li.appendChild(foot);
    return li;
  }
  function brief(sbn) {
    var me = null; (sbn.nations || []).forEach(function (n) { if (n && n.slug === CFG.slug) me = n; });
    if (!me) return null;
    var play = null; (sbn.standards || []).forEach(function (s) { if (s && s.standard === me.standard) play = s; });
    if (!play || !T(play.advises)) return null;
    var li = el('li', 'bpx-sol bpx-sol--brief');
    var k = el('p', 'bpx-sol__k'); k.appendChild(el('b', '', 'The Solution for ' + (CFG.nameIn || CFG.name))); k.appendChild(el('span', '', me.standard)); li.appendChild(k);
    li.appendChild(el('h3', '', play.head || ('Close the gap in ' + me.standard.toLowerCase() + '.')));
    var rows = [];
    var src = me.source && okUrl(me.source.url) ? link(el('a', '', me.source.label || 'Source'), me.source.url) : null;
    /* v13.1: the figure and its caption as one sentence: "18.6% of people", not "18.6% Of people" */
    var cap = T(me.gap_text).trim(); if (me.gap && cap.indexOf('Of ') === 0) cap = 'of ' + cap.slice(3);
    rows.push(['01', 'The challenge', (me.gap ? me.gap + ' ' : '') + cap, src]);
    /* 02 The deal: the instrument already at work in the nation, or else the deal that proved the playbook */
    var w = '', wa = null;
    if (me.at_work && T(me.at_work.name) && okUrl(me.at_work.url)) { w = 'At work in ' + (CFG.nameIn || CFG.name) + ': ' + me.at_work.name + (me.at_work.amount ? ', ' + me.at_work.amount : '') + '.'; wa = link(el('a', '', 'Source'), me.at_work.url); }
    else if (play.proof && okUrl(play.proof.url)) { w = T(play.name) + ', proved in ' + play.proof.where + ', ' + play.proof.year + ': ' + play.proof.figure + ' ' + play.proof.label + '.'; wa = link(el('a', '', play.proof.source || 'Source'), play.proof.url); }
    if (w) rows.push(['02', 'The deal', w, wa]);
    rows.push([w ? '03' : '02', 'What Perfect Nations advises', play.advises, null]);
    if (T(play.ai)) rows.push([w ? '04' : '03', 'Now possible with Perfect Nations Intelligence', play.ai, null]);
    li.appendChild(howList(rows));
    var foot = el('div', 'bpx-sol__foot'), sig = el('span', 'bpx-sig', 'Co-design it in');
    sig.appendChild(el('b', '', 'The Perfect Nations Design Studio')); foot.appendChild(sig);
    var go = el('a', 'bpx-btn', 'The three mandates'); go.href = '#bp-mandates'; foot.appendChild(go); li.appendChild(foot);
    return li;
  }
  /* a market deal, from State of Nations or the nation's own file, reads as a Deal Note (v11.4) */
  function asDeal(x) { if (x.kind) return x; var y = { kind: 'deal' }; for (var k in x) { if (Object.prototype.hasOwnProperty.call(x, k)) y[k] = x[k]; } return y; }
  function solutions(sbn, son) {
    var ul = q('#bp-sols'); if (!ul) return;
    var cards = [], seen = {}, nos = [];
    if (sbn && sbn.nations) sbn.nations.forEach(function (n) { if (n && n.slug === CFG.slug && n.solutions) nos = n.solutions; });
    /* v11.4: the Solution Perfect Nations designs for the nation leads; the playbook brief only where there is none */
    var designed = false;
    if (son && son.dispatches) son.dispatches.forEach(function (x) { if (x && x.kind === 'design' && x.nation === CFG.name && x.title) designed = true; });
    var lead = designed ? null : (sbn ? brief(sbn) : null);
    if (!lead && !designed) { var kept = ul.querySelector('.bpx-sol--brief'); if (kept) lead = kept.cloneNode(true); }
    var pool = [];
    if (son && son.dispatches) son.dispatches.forEach(function (x) {
      if (!x || !x.title || !x.no) return;
      var mine = (x.kind === 'design' ? false : nos.indexOf(x.no) >= 0) || x.nation === CFG.name || (x.nations && x.nations.indexOf && x.nations.indexOf(CFG.name) >= 0);
      if (mine) pool.push({ x: x, who: 'preeti' });
    });
    /* v15.4: the short Deal Notes (kind "note") show on the Newswire, not among the Solutions; a Deal Note is signed
       Perfect Nations Intelligence (Preeti Sinha, 30 Nov 2026) */
    if (son && son.deals) son.deals.forEach(function (x) {
      if (x && x.title && x.no && x.nation === CFG.name && x.kind !== 'note') pool.push({ x: asDeal(x), who: 'steward' });
    });
    if (nationFile && nationFile.dispatches) nationFile.dispatches.forEach(function (x) { if (x && x.title && x.no) pool.push({ x: asDeal(x), who: x.author === 'steward' || x.author === 'nia' ? 'steward' : 'preeti' }); });
    pool.sort(function (a, b) { return ((b.x.kind === 'design') - (a.x.kind === 'design')) || String(b.x.date || '').localeCompare(String(a.x.date || '')) || (b.x.no - a.x.no); });
    pool.forEach(function (p) {
      var key = (p.x.kind === 'design' ? 's' : 'd') + p.x.no;
      if (seen[key]) return; seen[key] = 1;
      /* v14.0: a Solution or Deal Note from the research desk is signed by the firm; no Steward is named (16 Nov 2026) */
      var st = p.who === 'steward';
      cards.push(solCard(p.x, st ? 'Perfect Nations Intelligence' : 'Preeti Sinha', st ? '' : 'President and CEO, Perfect Nations'));
    });
    if (!lead && !cards.length) return;
    ul.textContent = ''; ul.classList.remove('is-all');
    var all = (lead ? [lead] : []).concat(cards.slice(0, lead ? 5 : 6));
    all.forEach(function (c, i) { c.classList.toggle('bpx-sol--more', i >= 3); ul.appendChild(c); });
    var btn = q('.bpx-solmore');
    if (!btn && all.length > 3) { btn = el('button', 'bpx-showall bpx-solmore'); btn.type = 'button'; ul.parentNode.insertBefore(btn, ul.nextSibling); }
    if (btn) { btn.hidden = all.length <= 3; btn.textContent = 'Show all ' + all.length + ' Solutions'; btn.setAttribute('aria-expanded', 'false'); }
  }
  root.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('.bpx-solmore') : null; if (!b) return;
    var ul = q('#bp-sols'); if (!ul) return;
    var open = !ul.classList.contains('is-all'); ul.classList.toggle('is-all', open);
    b.setAttribute('aria-expanded', open ? 'true' : 'false');
    b.textContent = open ? 'Show fewer' : 'Show all ' + ul.children.length + ' Solutions';
  });
  /* v12.9: the stack of more Solutions, a deck: a tab, the edge of a card or a swipe brings one forward. */
  function deckTo(stack, i) {
    var cards = stack.querySelectorAll('.bpx-st'), tabs = stack.querySelectorAll('.bpx-stack__t'), n = cards.length, k;
    if (!n) return;
    i = ((i % n) + n) % n;
    for (k = 0; k < n; k++) cards[k].setAttribute('data-pos', String(((+cards[k].getAttribute('data-i')) - i + n) % n));
    for (k = 0; k < tabs.length; k++) tabs[k].setAttribute('aria-pressed', +tabs[k].getAttribute('data-i') === i ? 'true' : 'false');
    stack.setAttribute('data-top', String(i));
  }
  root.addEventListener('click', function (e) {
    if (!e.target.closest) return;
    var t = e.target.closest('.bpx-stack__t'), c = t ? null : e.target.closest('.bpx-st'), st = (t || c) ? (t || c).closest('.bpx-stack') : null;
    if (!st) return;
    if (t) { deckTo(st, +t.getAttribute('data-i')); return; }
    if (c.getAttribute('data-pos') !== '0') { e.preventDefault(); deckTo(st, +c.getAttribute('data-i')); }
  });
  var sx = null, sy = 0, sdeck = null;
  root.addEventListener('touchstart', function (e) {
    sdeck = e.target.closest ? e.target.closest('.bpx-stack__deck') : null;
    sx = sdeck && e.touches.length === 1 ? e.touches[0].clientX : null; sy = sx === null ? 0 : e.touches[0].clientY;
  }, { passive: true });
  root.addEventListener('touchend', function (e) {
    if (!sdeck || sx === null || !e.changedTouches.length) return;
    var p = e.changedTouches[0], dx = p.clientX - sx, dy = p.clientY - sy, st = sdeck.closest('.bpx-stack');
    sx = null; sdeck = null;
    if (st && Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3) deckTo(st, (+st.getAttribute('data-top') || 0) + (dx < 0 ? 1 : -1));
  }, { passive: true });
  function loadSolutions() {
    if (solDone) return; solDone = true;
    var sbn, son, n = 0;
    function both() { if (++n === 2) { try { solutions(sbn, son); } catch (e) {} } }
    get('data/solutions-by-nation.json', function (d) { if (d && d.page === 'solutions-by-nation') sbn = d; both(); }, both);
    get('data/state-of-nations.json', function (d) { if (d && d.page === 'state-of-nations') son = d; both(); }, both);
  }

  /* ---------- v15.2 the three mandates: the stars light as the band arrives; on phones 01 See, 02 Build and
     03 Close move the rail; without an audited Floor, the Lab's standard and the Sovereign Mandate's figures follow
     the live file (an audited Floor, data-floor, sets them in the page code) ---------- */
  var mdBox = q('#bp-mandates'), mdFit = function () {};
  (function () {
    if (!mdBox) return;
    if (!reduce && 'IntersectionObserver' in window) {
      mdBox.classList.add('is-anim');
      near(mdBox, function () { mdBox.classList.add('is-in'); }, '0px 0px -15% 0px');
      setTimeout(function () { mdBox.classList.add('is-in'); }, 20000);
    }
    var rail = mdBox.querySelector('.bpx-tiers'), cards = rail ? rail.children : [], tabs = mdBox.querySelectorAll('.bpx-md__steps button');
    if (!rail || !tabs.length || !cards.length) return;
    var phone = window.matchMedia ? window.matchMedia('(max-width: 640px)') : null, cur = 0;
    /* on phones the rail takes the height of the mandate in view, so a short card leaves no empty band below it */
    function fit() {
      if (!phone || !phone.matches) { rail.style.height = ''; return; }
      var cs = getComputedStyle(rail), c = cards[cur];
      if (c) rail.style.height = (c.offsetHeight + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom)) + 'px';
    }
    mdFit = fit;
    function mark(n) {
      cur = n;
      Array.prototype.forEach.call(tabs, function (t, k) { t.classList.toggle('is-on', k === n); t.setAttribute('aria-pressed', k === n ? 'true' : 'false'); });
      fit();
    }
    fit();
    window.addEventListener('resize', fit, { passive: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    Array.prototype.forEach.call(tabs, function (t, k) {
      t.addEventListener('click', function () {
        if (!cards[k]) return;
        rail.scrollTo({ left: cards[k].offsetLeft - cards[0].offsetLeft, behavior: reduce ? 'auto' : 'smooth' });
        mark(k);
      });
    });
    var tick = 0;
    rail.addEventListener('scroll', function () {
      if (tick) return;
      tick = setTimeout(function () {
        tick = 0;
        var best = 0, bestD = Infinity;
        Array.prototype.forEach.call(cards, function (c, k) {
          var dd = Math.abs(c.offsetLeft - cards[0].offsetLeft - rail.scrollLeft);
          if (dd < bestD) { bestD = dd; best = k; }
        });
        mark(best);
      }, 80);
    }, { passive: true });
  })();
  function mandates(d, bind) {
    if (!mdBox || mdBox.hasAttribute('data-floor') || !d.guarantees || d.guarantees.length !== 7) return;
    var g = {};
    d.guarantees.forEach(function (x) { if (x && ORDER.indexOf(x.name) >= 0) g[x.name] = x; });
    if (ORDER.some(function (n) { return !g[n] || !(g[n].value === null || num(g[n].value)); })) return;
    if (bind && g[bind] && num(g[bind].value) && g[bind].value >= 100) {
      bind = ORDER.filter(function (n) { return num(g[n].value) && g[n].value < 100; })
        .reduce(function (a, n) { return a === null || g[n].value < g[a].value ? n : a; }, null);
    }
    var std = mdBox.querySelector('.bpx-md__std'), cap = mdBox.querySelector('.bpx-md__cap--lab'), one = mdBox.querySelector('.bpx-md__stars--one');
    if (bind && std) {
      var w = lab(bind).toLowerCase();
      std.textContent = w;
      if (cap) cap.textContent = 'One standard solved: ' + w;
      if (one) {
        one.setAttribute('aria-label', 'One standard solved: ' + w);
        Array.prototype.forEach.call(one.querySelectorAll('use'), function (u) { u.classList.toggle('is-lit', u.getAttribute('data-n') === bind); });
      }
    }
    var ul = mdBox.querySelector('.bpx-md__g--cov');
    if (!ul) return;
    function row(n, width, v, cls) {
      var li = el('li', cls || ''), b = el('span', 'bpx-md__b');
      li.setAttribute('role', 'listitem');
      li.appendChild(el('span', 'bpx-md__n', lab(n)));
      if (width !== null) { var i = el('i'); i.style.width = width + '%'; b.appendChild(i); }
      li.appendChild(b);
      li.appendChild(el('b', '', v));
      ul.appendChild(li);
    }
    function fig(x) { var t = T(x.display); return t && t.length <= 7 ? t : fmt(x.value); }
    ul.textContent = '';
    var lead = bind && g[bind] && !(num(g[bind].value) && g[bind].value >= 100) ? bind : null;
    if (lead) row(lead, num(g[lead].value) ? Math.round(g[lead].value * 10) / 10 : null, num(g[lead].value) ? fig(g[lead]) : (T(g[lead].display) || 'Not measured').slice(0, 12));
    ORDER.filter(function (n) { return n !== lead && num(g[n].value) && g[n].value < 100; })
      .sort(function (a, b) { return g[a].value - g[b].value; })
      .forEach(function (n) { row(n, Math.round(g[n].value * 10) / 10, fig(g[n])); });
    ORDER.forEach(function (n) { if (num(g[n].value) && g[n].value >= 100) row(n, null, 'Met', 'is-met'); });
    ORDER.forEach(function (n) { if (n !== lead && !num(g[n].value)) row(n, null, 'Not measured', 'is-met'); });
    mdFit();
  }

  function apply(d) {
    if (!d || d.nation !== CFG.name) return;
    nationFile = d;
    var bind = null;
    try { bind = standards(d); } catch (e) {}
    try { glance(d, bind); } catch (e) {}
    try { mandates(d, bind); } catch (e) {}
    var c = d.capital, a = d.assets, e2 = d.enterprises;
    if (c) { head('bp-cap-h', c.heading); try { record(c.record); } catch (e) {} try { register(c.register); } catch (e) {} }
    if (a) { head('bp-assets-h', a.heading); try { assets(a.items, a.pictures); } catch (e) {} }
    /* v16.17 (Preeti Sinha, Founder, 4 Dec 2026): "Innovators already working in <Nation>", with its own eyebrow */
    if (e2) { head('bp-ent-h', T(e2.heading) ? String(e2.heading).replace(/^Already working in /, 'Innovators already working in ') : e2.heading); try { enterprises(e2.items); } catch (e) {} }
    try { newswire(d); } catch (e) {}
    near(q('#bp-solutions'), loadSolutions, '900px 0px');
  }
  if (window.fetch) get('data/' + CFG.slug + '.json', apply, function () { near(q('#bp-solutions'), loadSolutions, '900px 0px'); });
})();
