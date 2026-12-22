/* Save a blueprint as a PDF (22 December 2026, Preeti Sinha: "I would like the file to be saved as a PDF on the device or in a
   folder of their choosing, like Google Drive").
   Live Pages loads this file when a reader taps Save as PDF, then calls PNBlueprintPDF.open({slug, name}).
   The PDF is made in the reader's own browser from the blueprint on the screen, so it holds only what that page shows
   to every visitor. Nothing is sent anywhere. The finished file is saved in one of three ways:
     - on a phone, the share sheet (Google Drive, Files, email);
     - on a laptop with Chrome or Edge, a Save As window to pick the folder;
     - everywhere, a plain download. */
(function () {
  'use strict';
  var d = document, w = window, me = d.currentScript && d.currentScript.src, BASE = w.PN_PDF_BASE || (me ? me.replace(/[^\/]*$/, '') : '');
  var ER = [11, 61, 69], DP = [8, 42, 48], GOLD = [227, 194, 88], MONEY = [126, 90, 12], INK = [16, 38, 43], MUT = [52, 70, 74], DIM = [92, 105, 108], PAPER = [251, 246, 234], IV = [244, 236, 216], WHITE = [255, 255, 255], CREAM = [245, 241, 232];
  var W = 595.28, H = 841.89, M = 42, CW = W - 2 * M, FOOT = 46;
  var kit = null, busy = false;

  function timed(p, ms) { return new Promise(function (ok, no) { var t = setTimeout(function () { no(new Error('timeout')); }, ms); p.then(function (v) { clearTimeout(t); ok(v); }, function (e) { clearTimeout(t); no(e); }); }); }
  function b64(buf) { var a = new Uint8Array(buf), s = '', i; for (i = 0; i < a.length; i += 8192) { s += String.fromCharCode.apply(null, a.subarray(i, i + 8192)); } return btoa(s); }
  function font(n) { return fetch(BASE + 'pdf/' + n + '.ttf').then(function (r) { if (!r.ok) { throw new Error('font'); } return r.arrayBuffer(); }).then(b64); }
  function lib() { return new Promise(function (ok, no) { if (w.jspdf) { return ok(); } var s = d.createElement('script'); s.src = BASE + 'pdf/jspdf-4.2.1.umd.min.js'; s.onload = function () { ok(); }; s.onerror = function () { no(new Error('library')); }; d.head.appendChild(s); }); }
  function load() {
    if (!kit) { kit = timed(Promise.all([lib(), font('head'), font('body'), font('bold'), font('wide')]), 30000).then(function (a) { return { head: a[1], body: a[2], bold: a[3], wide: a[4] }; }); kit.catch(function () { kit = null; }); }
    return kit;
  }
  function pick(img, want) {
    var best = img.getAttribute('src'), bw = 1e9;
    (img.getAttribute('srcset') || '').split(',').forEach(function (p) { var m = p.trim().match(/^(\S+)\s+(\d+)w$/); if (m && +m[2] >= want && +m[2] < bw) { bw = +m[2]; best = m[1]; } });
    return best;
  }
  /* an image, cut to the shape of its frame, as a small JPEG; null when it cannot be read, and the PDF goes on without it */
  function photo(url, fw, fh, bg) {
    if (!url) { return Promise.resolve(null); }
    return timed(fetch(url, { credentials: 'omit' }).then(function (r) { if (!r.ok) { throw new Error('image'); } return r.blob(); }).then(function (b) {
      return new Promise(function (ok, no) {
        var u = URL.createObjectURL(b), i = new Image();
        i.onload = function () {
          var k = 2.6, c = d.createElement('canvas'), x = c.getContext('2d'); c.width = Math.round(fw * k); c.height = Math.round(fh * k);
          x.fillStyle = bg || '#fff'; x.fillRect(0, 0, c.width, c.height);
          var s = Math.max(c.width / i.naturalWidth, c.height / i.naturalHeight), iw = i.naturalWidth * s, ih = i.naturalHeight * s;
          x.drawImage(i, (c.width - iw) / 2, (c.height - ih) / 2, iw, ih); URL.revokeObjectURL(u);
          try { ok(c.toDataURL('image/jpeg', 0.84)); } catch (e) { no(e); }
        };
        i.onerror = function () { URL.revokeObjectURL(u); no(new Error('image')); }; i.src = u;
      });
    }), 9000).catch(function () { return null; });
  }
  function txt(e) { return e ? (e.textContent || '').replace(/\s+/g, ' ').trim() : ''; }
  function rgb(h) { var m = /^#?([0-9a-f]{6})$/i.exec(h || ''), n = m ? parseInt(m[1], 16) : 0x0B3D45; return [n >> 16, (n >> 8) & 255, n & 255]; }

  /* what the page says, read section by section */
  function read(name) {
    var q = function (s, r) { return (r || d).querySelector(s); }, qa = function (s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); };
    var href = function (e) { return e && /^https?:/.test(e.href || '') ? e.href : ''; };
    var head = function (sec) { return sec && { step: txt(q('.bpx-ch', sec)), eb: txt(q('.bpx-eb--step b', sec)) || txt(q('.bpx-eb', sec)), h: txt(q('h2.bpx-h2', sec)), lead: txt(q('.bpx-lead, .bpf-pc__lead', sec)) }; };
    var hero = q('.bpf-hero'), nd = q('#bp-nd'), rec = q('#bp-record'), as = q('#bp-assets'), le = q('#bp-letter'), pc = q('#bp-pc'), ai = q('#bp-ai'), en = q('#bp-enterprises');
    var fig = q('.bpf-fig', hero), o = { name: txt(q('#bp-h1')) || name, lead: txt(q('.bpx-hero__nation', hero)), fig: fig && { v: txt(q('b', fig)), t: txt(q('span', fig)), s: txt(q('a', fig)), u: href(q('a', fig)) } };
    var port = q('.bpx-port--flag img') || q('.bpx-letter .bpx-port img'); o.port = port && pick(port, 600); o.cap = port ? txt((q('figcaption', port.closest('figure')) || { firstChild: null }).firstChild) : '';
    if (nd) { var p = q('.bpx-nd__p', nd), t = q('.bpx-nd__t', nd); o.leader = p && { r: txt(q('span:last-child > small', p)), n: txt(q('span:last-child > b', p)) }; o.day = t && txt(q('b', t)); }
    if (rec) { o.rec = head(rec); o.rec.items = qa('.bpf-tl > li', rec).map(function (l) { return { y: txt(q('.bpf-tl__y', l)), v: txt(q('.bpf-tl__fig', l)), h: txt(q('h3', l)), t: txt(q('p', l)), s: txt(q('a', l)), u: href(q('a', l)) }; }); }
    if (as) { o.as = head(as); o.as.items = qa('.bpx-acard', as).map(function (l) { var i = q('img', l); return { v: txt(q('.bpx-acard__fig b', l)), l: txt(q('.bpx-acard__fig span', l)), h: txt(q('h3', l)), t: txt(q('h3 ~ p', l)), i: i && pick(i, 300) }; }); }
    if (pc) { o.pc = head(pc); o.pc.items = qa('.bpx-std > li', pc).map(function (l) { return { c: rgb(l.getAttribute('data-c')), h: txt(q('span', l)), v: txt(q('b', l)), t: txt(q('small', l)), s: txt(q('a', l)), u: href(q('a', l)) }; }); }
    if (ai) { o.ai = head(ai); o.ai.items = qa('.bpf-ai__c', ai).map(function (l) { return { k: txt(q('.bpf-ai__k span', l)), x: txt(q('.bpf-ai__st', l)), h: txt(q('h3', l)), w: txt(q('.bpf-ai__w', l)), t: txt(q('.bpf-ai__t', l)), f: txt(q('.bpf-ai__f', l)), s: txt(q('a', l)), u: href(q('a', l)) }; }); }
    if (en) { o.en = head(en); o.en.items = qa('.bpx-ent__s', en).map(function (e) { var l = e.closest('li'); return l && { k: txt(e), h: txt(q('h3', l)), t: txt(q('p', l)), s: txt(q('a', l)), u: href(q('a', l)) }; }).filter(Boolean); }
    if (le) { var b = q('.bpf-lbp', le); o.le = { d: txt(q('.bpx-sheet__dear', le)), p: qa('.bpx-sheet__p', le).map(txt).filter(Boolean), q: txt(q('.bpx-sheet__q', le)), n: txt(q('.bpx-sig b', le)), r: txt(q('.bpx-sig small', le)), b: b && { h: txt(q('.bpf-lbp__h', b)), t: txt(q('.bpf-lbp__p', b)), s: txt(q('.bpf-lbp__s', b)) } }; }
    o.src = qa('.bpx-close .bpx-sources li').map(txt).filter(Boolean);
    return o;
  }

  function make(slug, name, say) {
    var o = read(name), url = 'https://perfectnations.com/blueprints/' + slug + '/';
    say('Setting the pages\u2026');
    return Promise.all([load(), photo(o.port, 176, 176, '#0B3D45'), photo(BASE + 'icon-192.png', 34, 34, '#0B3D45')].concat((o.as ? o.as.items : []).map(function (a) { return photo(a.i, 88, 54); }))).then(function (a) {
      var F = a[0], doc = new w.jspdf.jsPDF({ unit: 'pt', format: 'a4', compress: true, putOnlyUsedFonts: true }), y = 0;
      Object.keys(F).forEach(function (k) { doc.addFileToVFS(k + '.ttf', F[k]); doc.addFont(k + '.ttf', k, 'normal'); });
      doc.setProperties({ title: 'The ' + o.name + ' Blueprint', author: 'Perfect Nations', subject: 'National Blueprint', creator: 'perfectnations.com' });
      var wide = /[\u0180-\u024F\u0259\u02BB\u0400-\u04FF\u2080-\u2089\u20A0-\u20AB\u20AD-\u20BF]/;
      function face(f, s, c, t) { doc.setFont(wide.test(t || '') ? 'wide' : f, 'normal'); doc.setFontSize(s); doc.setTextColor(c[0], c[1], c[2]); }
      function lines(t, f, s, wd) { face(f, s, INK, t); return t ? doc.splitTextToSize(t, wd) : []; }
      /* draws text from its top edge; returns its height. With measure set, only the height */
      function put(t, x, top, wd, f, s, c, o2) {
        o2 = o2 || {}; if (!t) { return 0; } var L = lines(t, f, s, wd), lh = s * (o2.lh || 1.32);
        if (!o2.measure) { face(f, s, c, t); L.forEach(function (l, i) { doc.text(l, x, top + s * 0.86 + i * lh, { charSpace: o2.sp || 0 }); if (o2.url) { doc.link(x, top + i * lh, doc.getTextWidth(l), lh, { url: o2.url }); } }); }
        return L.length * lh;
      }
      function rect(x, t, rw, rh, c) { doc.setFillColor(c[0], c[1], c[2]); doc.rect(x, t, rw, rh, 'F'); }
      function hair(t, c) { doc.setDrawColor(c[0], c[1], c[2]); doc.setLineWidth(0.6); doc.line(M, t, W - M, t); }
      function page() { doc.addPage(); rect(0, 0, W, H, PAPER); y = 44; }
      function room(h) { if (y + h > H - FOOT) { page(); return true; } return false; }
      function heading(s, need) {
        var hh = put(s.h, 0, 0, CW, 'head', 25, INK, { measure: 1, lh: 1.06 }), lh = put(s.lead, 0, 0, CW, 'body', 10.5, MUT, { measure: 1 });
        room(14 + 16 + hh + lh + 10 + need); if (y > 60) { y += 14; }
        put(((s.step ? s.step + '  ' : '') + s.eb).toUpperCase(), M, y, CW, 'bold', 8, MONEY, { sp: 1.2 }); y += 14;
        y += put(s.h, M, y, CW, 'head', 25, ER, { lh: 1.06 }) + 2; y += put(s.lead, M, y, CW, 'body', 10.5, MUT) + 8;
      }
      function draw(items, h, f) { items.forEach(function (it, i) { var n = h(it); if (y + n > H - FOOT) { page(); } f(it, i, n); y += n; }); }
      /* cards two by two, each pair as tall as its taller card */
      function pairs(s, inner) {
        var cw = (CW - 14) / 2, hs = s.items.map(function (it) { return inner(it, 0, 0, cw - 22, true) + 20; });
        heading(s, Math.max(hs[0] || 0, hs[1] || 0));
        for (var i = 0; i < s.items.length; i += 2) {
          var h = Math.max(hs[i], hs[i + 1] || 0); if (y + h > H - FOOT) { page(); }
          [0, 1].forEach(function (j) { var it = s.items[i + j]; if (!it) { return; } var x = M + j * (cw + 14); rect(x, y, cw, h, IV); rect(x, y, 2.5, h, ER); inner(it, x + 13, y + 10, cw - 22, false); });
          y += h + 9;
        }
      }

      /* the cover: Earthrise, the logo, the nation, its portrait */
      rect(0, 0, W, H, PAPER);
      var tw = a[1] ? CW - 200 : CW, ns = 58; face('head', ns, WHITE, o.name); while (ns > 30 && doc.splitTextToSize(o.name, tw).length > 1) { ns -= 2; doc.setFontSize(ns); }
      var nh = put(o.name, 0, 0, tw, 'head', ns, WHITE, { measure: 1, lh: 1 }), lh1 = put(o.lead, 0, 0, tw, 'body', 12.5, CREAM, { measure: 1, lh: 1.36 }), fh = o.fig ? 34 + put(o.fig.t, 0, 0, tw, 'body', 10.5, CREAM, { measure: 1 }) + put(o.fig.s, 0, 0, tw, 'body', 9, CREAM, { measure: 1 }) : 0;
      var ch = Math.max(a[1] ? 318 : 0, 112 + nh + 6 + lh1 + 12 + fh + 22);
      rect(0, 0, W, ch, ER); rect(0, ch, W, 2.5, GOLD);
      if (a[2]) { doc.addImage(a[2], 'JPEG', M, 30, 34, 34); } put('PERFECT NATIONS', M + (a[2] ? 44 : 0), 41, 260, 'bold', 11, GOLD, { sp: 2 });
      y = 90; put('NATIONAL BLUEPRINT \u00B7 ONE OF 195', M, y, CW, 'bold', 8.5, GOLD, { sp: 1.4 }); y += 18;
      y += put(o.name, M, y, tw, 'head', ns, WHITE, { lh: 1 }) + 8; y += put(o.lead, M, y, tw, 'body', 12.5, CREAM, { lh: 1.36 }) + 10;
      if (o.fig) { put(o.fig.v, M, y, tw, 'head', 28, GOLD); y += 33; y += put(o.fig.t, M, y, tw, 'body', 10.5, CREAM); put(o.fig.s, M, y, tw, 'body', 9, [178, 194, 194], { url: o.fig.u }); }
      if (a[1]) { doc.setDrawColor(GOLD[0], GOLD[1], GOLD[2]); doc.setLineWidth(1.5); doc.rect(W - M - 179, 92, 179, 179); doc.addImage(a[1], 'JPEG', W - M - 177.5, 93.5, 176, 176); put(o.cap, W - M - 179, 277, 179, 'bold', 9, CREAM); }
      y = ch + 16;
      if ((o.leader && o.leader.n) || o.day) {
        if (o.leader && o.leader.n) { put(o.leader.r, M, y, 330, 'body', 9, DIM); put(o.leader.n, M, y + 12, 330, 'bold', 13, INK); }
        if (o.day) { var dx = o.leader && o.leader.n ? W - M - 150 : M; put('National Day', dx, y, 150, 'body', 9, DIM); put(o.day, dx, y + 12, 150, 'bold', 13, INK); }
        y += 36; hair(y, [214, 204, 180]);
      }

      if (o.as && o.as.items.length) {
        var ah = function (it) { return Math.max(it.p ? 62 : 0, 10 + 17 + put(it.t, 0, 0, CW - 234, 'body', 10, MUT, { measure: 1 })); };
        o.as.items.forEach(function (it, i) { it.p = a[3 + i]; });
        heading(o.as, ah(o.as.items[0]));
        draw(o.as.items, ah, function (it) {
          var x = M; if (it.p) { doc.addImage(it.p, 'JPEG', M, y + 4, 88, 54); x += 100; }
          var m = put(it.v, x, y + 4, 118, 'head', 20, MONEY, { lh: 1.05 }); put(it.l, x, y + 6 + m, 118, 'body', 8.5, DIM);
          var tx = M + 234, wd = CW - 234; put(it.h, tx, y + 4, wd, 'bold', 12, INK); put(it.t, tx, y + 21, wd, 'body', 10, MUT);
        });
      }
      if (o.rec && o.rec.items.length) {
        var rh = function (it) { return Math.max(44, 12 + put(it.h, 0, 0, CW - 128, 'bold', 12, INK, { measure: 1 }) + put(it.t, 0, 0, CW - 128, 'body', 10, INK, { measure: 1 }) + 13); };
        heading(o.rec, rh(o.rec.items[0]));
        draw(o.rec.items, rh, function (it) {
          hair(y, [214, 204, 180]); put(it.v, M, y + 7, 118, 'head', 19, MONEY, { lh: 1.05 }); put(it.y, M, y + 8 + put(it.v, 0, 0, 118, 'head', 19, INK, { measure: 1, lh: 1.05 }), 118, 'bold', 9.5, DIM);
          var x = M + 128, wd = CW - 128, t = y + 6; t += put(it.h, x, t, wd, 'bold', 12, INK); t += put(it.t, x, t, wd, 'body', 10, MUT); put(it.s, x, t, wd, 'body', 8.5, MONEY, { url: it.u });
        });
      }
      if (o.pc && o.pc.items.length) {
        var ph = function (it) { return 12 + Math.max(20, put(it.t, 0, 0, 236, 'body', 10, INK, { measure: 1 }), put(it.s, 0, 0, 110, 'body', 8.5, INK, { measure: 1 })); };
        heading(o.pc, 3 * ph(o.pc.items[0]));
        draw(o.pc.items, ph, function (it) {
          hair(y, [214, 204, 180]); rect(M, y + 9, 7, 13, it.c); put(it.h, M + 14, y + 8, 84, 'bold', 11.5, INK); put(it.v, M + 98, y + 5, 58, 'head', 19, ER);
          put(it.t, M + 158, y + 8, 236, 'body', 10, MUT); put(it.s, W - M - 110, y + 9, 110, 'body', 8.5, MONEY, { url: it.u });
        });
      }
      function card(it, x, t, wd, ms) {
        var m = { measure: ms }, t0 = t; t += put((it.k + (it.x ? ' \u00B7 ' + it.x : '')).toUpperCase(), x, t, wd, 'bold', 7.5, MONEY, { measure: ms, sp: 0.8 }) + 1;
        t += put(it.h, x, t, wd, 'bold', 12, INK, m); t += put(it.w, x, t, wd, 'body', 9, DIM, m); t += put(it.t, x, t, wd, 'body', 9.8, MUT, m); t += put(it.f, x, t, wd, 'bold', 9.5, INK, m); t += put(it.s, x, t, wd, 'body', 8.5, MONEY, { measure: ms, url: it.u }); return t - t0;
      }
      if (o.ai && o.ai.items.length) { pairs(o.ai, card); }
      if (o.en && o.en.items.length) { pairs(o.en, card); }
      if (o.le) {
        var L = o.le; heading({ step: '', eb: 'Letters to the Nations', h: L.d, lead: '' }, 60);
        L.p.forEach(function (p) { var h = put(p, 0, 0, CW, 'body', 11.5, INK, { measure: 1, lh: 1.42 }); room(h); y += put(p, M, y, CW, 'body', 11.5, INK, { lh: 1.42 }) + 6; });
        if (L.b) {
          var iw = CW - 32, bh = 34 + put(L.b.h, 0, 0, iw, 'head', 18, INK, { measure: 1, lh: 1.1 }) + 4 + put(L.b.t, 0, 0, iw, 'body', 10.3, INK, { measure: 1 }) + 6 + put(L.b.s, 0, 0, iw, 'body', 8, INK, { measure: 1 }) + 14;
          room(bh + 8); y += 4; rect(M, y, CW, bh, DP); rect(M, y, CW, 2, GOLD); var t = y + 15;
          put('IN BRIEF', M + 16, t, iw, 'bold', 8, GOLD, { sp: 1.2 }); t += 15; t += put(L.b.h, M + 16, t, iw, 'head', 18, WHITE, { lh: 1.1 }) + 4; t += put(L.b.t, M + 16, t, iw, 'body', 10.3, CREAM) + 6; put(L.b.s, M + 16, t, iw, 'body', 8, [178, 194, 194]); y += bh + 12;
        }
        var qh = put(L.q, 0, 0, CW, 'head', 17, ER, { measure: 1, lh: 1.15 }); room(qh + 50); y += put(L.q, M, y, CW, 'head', 17, ER, { lh: 1.15 }) + 8;
        if (L.n) { put('Yours in design,', M, y, CW, 'body', 10, MUT); put(L.n, M, y + 14, CW, 'bold', 12, INK); put(L.r, M, y + 29, CW, 'body', 9.5, DIM); y += 44; }
      }
      if (o.src.length) {
        room(70); y += 12; hair(y, GOLD); y += 10; put('SOURCES', M, y, CW, 'bold', 8, MONEY, { sp: 1.2 }); y += 14;
        o.src.forEach(function (s, i) { var h = put(s, 0, 0, CW - 16, 'body', 8.6, DIM, { measure: 1 }); room(h); put((i + 1) + '.', M, y, 14, 'body', 8.6, DIM); y += put(s, M + 16, y, CW - 16, 'body', 8.6, DIM) + 2; });
      }
      var n = doc.getNumberOfPages(), on = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
      for (var i = 1; i <= n; i++) {
        doc.setPage(i); hair(H - 34, [214, 204, 180]); put('perfectnations.com/blueprints/' + slug, M, H - 28, 260, 'bold', 8.5, ER, { url: url });
        face('body', 8.5, DIM); doc.text('Saved ' + on + '  \u00B7  Page ' + i + ' of ' + n, W - M, H - 28 + 7.3, { align: 'right' });
      }
      return doc.output('blob');
    });
  }

  /* the panel: one line on what is happening, then where to save */
  function panel(name) {
    var old = d.getElementById('pn-pdf'); if (old) { old.remove(); }
    if (!d.getElementById('pn-pdf-css')) {
      var st = d.createElement('style'); st.id = 'pn-pdf-css';
      st.textContent = '#pn-pdf{position:fixed;inset:0;z-index:100001;display:flex;align-items:flex-end;justify-content:center;background:rgba(4,22,26,.62);font-family:var(--pn-font-body,"Barlow Semi Condensed",Arial,sans-serif)}'
        + '#pn-pdf .pn-pdf__in{box-sizing:border-box;width:100%;max-width:460px;max-height:92vh;overflow:auto;padding:18px 18px calc(18px + env(safe-area-inset-bottom));border-radius:18px 18px 0 0;border-top:3px solid #E3C258;background:#FBF6EA;color:#10262B}'
        + '#pn-pdf h2{margin:0 40px 4px 0!important;font:600 1.7rem/1.05 var(--pn-font-heading,"Barlow Condensed","Arial Narrow",Arial,sans-serif)!important;letter-spacing:0!important;text-transform:none!important;color:#0B3D45!important}'
        + '#pn-pdf p{margin:0 0 12px;font-size:.98rem;line-height:1.4;color:#34464A}#pn-pdf .pn-pdf__note{margin:10px 0 0;font-size:.86rem;color:#5C696C}'
        + '#pn-pdf button{box-sizing:border-box;display:block;width:100%;min-height:48px;margin:0 0 8px;padding:10px 14px;border-radius:999px;border:1px solid #0B3D45;background:transparent;color:#0B3D45;font:700 1rem/1.2 var(--pn-font-body,"Barlow Semi Condensed",Arial,sans-serif);letter-spacing:.01em;text-transform:none;cursor:pointer}'
        + '#pn-pdf button.is-main{border-color:#C9A13F;background:#E3C258;color:#14110C}#pn-pdf button:focus-visible{outline:3px solid #0E5A80;outline-offset:2px}#pn-pdf button[hidden]{display:none}'
        + '#pn-pdf button.pn-pdf__x{position:absolute;top:12px;right:12px;width:44px;min-height:44px;margin:0;padding:0;border:0;font-size:1.6rem;line-height:1}#pn-pdf .pn-pdf__in{position:relative}'
        + '@media(min-width:700px){#pn-pdf{align-items:center}#pn-pdf .pn-pdf__in{border-radius:18px;padding:24px}}';
      d.head.appendChild(st);
    }
    var e = d.createElement('div'), from = d.activeElement; e.id = 'pn-pdf';
    e.innerHTML = '<div class="pn-pdf__in" role="dialog" aria-modal="true" aria-labelledby="pn-pdf-h"><button type="button" class="pn-pdf__x" aria-label="Close">&times;</button><h2 id="pn-pdf-h"></h2><p aria-live="polite"></p><div class="pn-pdf__b"></div><p class="pn-pdf__note" hidden></p></div>';
    e.querySelector('h2').textContent = 'The ' + name + ' Blueprint';
    function key(v) {
      if (v.key === 'Escape') { shut(); return; }
      if (v.key === 'Tab') { var b = Array.prototype.slice.call(e.querySelectorAll('button')), i = b.indexOf(d.activeElement); if (v.shiftKey && i <= 0) { v.preventDefault(); b[b.length - 1].focus(); } else if (!v.shiftKey && i === b.length - 1) { v.preventDefault(); b[0].focus(); } }
    }
    function shut() { e.remove(); d.removeEventListener('keydown', key); if (from && from.focus) { from.focus(); } }
    e.addEventListener('click', function (v) { if (v.target === e || v.target.className === 'pn-pdf__x') { shut(); } }); d.addEventListener('keydown', key);
    d.body.appendChild(e); e.querySelector('.pn-pdf__x').focus();
    var line = e.querySelector('p'), box = e.querySelector('.pn-pdf__b'), note = e.querySelector('.pn-pdf__note');
    return {
      say: function (t) { line.textContent = t; }, note: function (t) { note.textContent = t; note.hidden = !t; }, clear: function () { box.textContent = ''; },
      add: function (t, main, f) { var b = d.createElement('button'); b.type = 'button'; b.textContent = t; if (main) { b.className = 'is-main'; } b.addEventListener('click', f); box.appendChild(b); if (main) { b.focus(); } }
    };
  }
  function download(blob, file) { var u = URL.createObjectURL(blob), l = d.createElement('a'); l.href = u; l.download = file; d.body.appendChild(l); l.click(); l.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 60000); }

  function open(c) {
    if (busy) { return Promise.resolve(); } busy = true;
    var p = panel(c.name), file = 'Perfect Nations Blueprint - ' + c.name + '.pdf'; p.say('Making your PDF\u2026');
    return make(c.slug, c.name, p.say).then(function (blob) {
      busy = false; var f = null; try { f = new File([blob], file, { type: 'application/pdf' }); } catch (e) {}
      var share = !!(f && navigator.canShare && navigator.canShare({ files: [f] })), touch = !!(w.matchMedia && w.matchMedia('(pointer: coarse)').matches), pickr = typeof w.showSaveFilePicker === 'function' && !touch, size = blob.size > 1048576 ? (blob.size / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(blob.size / 1024)) + ' KB';
      p.say('Your PDF is ready (' + size + '). Where would you like to save it?');
      var off = function (e) { if (e && e.name === 'AbortError') { return; } p.say('That did not work here. Please use Download to this device.'); };
      if (pickr) {
        p.add('Choose a folder', true, function () {
          w.showSaveFilePicker({ suggestedName: file, types: [{ description: 'PDF', accept: { 'application/pdf': ['.pdf'] } }] }).then(function (h) { return h.createWritable().then(function (s) { return s.write(blob).then(function () { return s.close(); }); }); }).then(function () { p.say('Saved in the folder you chose.'); }).catch(off);
        });
        p.note('Google Drive appears among your folders if Google Drive for desktop is installed.');
      } else if (share && touch) {
        p.add('Save to Google Drive or Files', true, function () { navigator.share({ files: [f] }).then(function () { p.say('Done. The PDF went to the app you chose.'); }).catch(off); });
        p.note('Your phone lists the apps you have. Choose Drive, Files or another app, then the folder.');
      }
      p.add('Download to this device', !pickr && !(share && touch), function () { download(blob, file); p.say('The PDF is on its way to your Downloads.'); });
      return blob;
    }).catch(function (e) {
      busy = false; if (w.console) { console.warn('Blueprint PDF', e); }
      p.say('The PDF could not be made. Please check your connection and try again.'); p.clear(); p.add('Try again', true, function () { open(c); });
    });
  }
  w.PNBlueprintPDF = { open: open, make: make };
})();
