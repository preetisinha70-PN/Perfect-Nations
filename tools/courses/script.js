(function(){
  /* Courses v1.0: the track buttons, the teacher's photo, and the live catalogue. The page arrives complete from the
     build (tools/build_courses.py); the live read only redraws it when the database answers, with the same markup. */
  var root = document.getElementById('pn-courses');
  if (!root || root.getAttribute('data-on') === '1') { return; }
  root.setAttribute('data-on', '1');
  var DB = root.getAttribute('data-db'), KEY = root.getAttribute('data-key'), APP = root.getAttribute('data-app');
  var FLAGSHIP = root.getAttribute('data-flagship') || '';
  var TRACKS = [['foundations', 'Foundations'], ['instruments', 'The instruments, in depth'], ['institutions', 'For institutions']];
  var SAFE_ID = /^[a-z0-9-]{3,60}$/;

  function el(t, c, x){ var e = document.createElement(t); if (c) { e.className = c; } if (x != null) { e.textContent = x; } return e; }
  function usd(n){ return 'US$\u00a0' + Number(n).toLocaleString('en-US'); }
  function pad(n){ return (n < 10 ? '0' : '') + n; }
  function plural(n, one, many){ return n + ' ' + (n === 1 ? one : many); }
  function list(a){ return Array.isArray(a) ? a.filter(function(x){ return typeof x === 'string' ? x.trim() : x; }) : []; }
  function minutes(ls){ var m = 0; ls.forEach(function(l){ m += +l.minutes || 0; }); return m; }
  function meta(c, ls){
    var m = minutes(ls), out = [plural(ls.length, 'lesson', 'lessons')];
    if (c.status === 'open' && m) { out.push(m + ' minutes'); }
    if (c.status === 'open' && ls.length && ls[0].is_preview) { out.push('first lesson free'); }
    return out.join(' \u00b7 ');
  }
  function openLine(n, total){
    if (n === 0) { return 'The courses are being written, one at a time. Reserve a place in any of them today.'; }
    if (n >= total) { return 'Every course is open. Start the first lesson of any course free.'; }
    if (n === 1) { return 'One course is open now; the others are being written, one at a time. Reserve a place in any of them today.'; }
    return n + ' courses are open now; the others are being written, one at a time. Reserve a place in any of them today.';
  }

  /* the track buttons */
  var current = 'all';
  function show(track){
    current = track;
    var tabs = root.querySelectorAll('.pnco-tab');
    for (var i = 0; i < tabs.length; i++) { tabs[i].setAttribute('aria-pressed', tabs[i].getAttribute('data-track') === track ? 'true' : 'false'); }
    var cards = root.querySelectorAll('.pnco-c');
    for (var j = 0; j < cards.length; j++) { cards[j].hidden = !(track === 'all' || cards[j].getAttribute('data-track') === track); }
  }
  root.addEventListener('click', function(ev){
    var b = ev.target && ev.target.closest ? ev.target.closest('.pnco-tab') : null;
    if (b) { show(b.getAttribute('data-track') || 'all'); }
  });
  /* a link to one course (/courses/#course-outcome-bonds) opens its outline */
  function openHash(){
    var h = String(location.hash || '').replace('#', '');
    if (!/^course-[a-z0-9-]+$/.test(h)) { return; }
    var c = document.getElementById(h);
    if (!c) { return; }
    if (c.hidden) { show('all'); }
    var d = c.querySelector('details');
    if (d) { d.open = true; }
  }
  window.addEventListener('hashchange', openHash);

  /* the teacher's photo: if it cannot load, the circle stays plain */
  var ph = document.getElementById('pncoPhoto');
  if (ph) {
    var hide = function(){ ph.style.visibility = 'hidden'; };
    if (ph.complete && ph.naturalWidth === 0 && ph.getAttribute('src')) { hide(); } else { ph.addEventListener('error', hide); }
  }

  /* the live catalogue: the same markup as the build */
  function card(c, ls){
    var open = c.status === 'open';
    var a = el('article', 'pnco-c' + (open ? ' pnco-c--open' : ''));
    a.id = 'course-' + c.id;
    a.setAttribute('data-track', c.track);
    var k = el('p', 'pnco-c__k');
    k.appendChild(el('span', 'pnco-c__n', pad(+c.position || 0)));
    if (c.level) { k.appendChild(el('span', '', c.level)); }
    k.appendChild(el('span', 'pnco-tag' + (open ? ' pnco-tag--open' : ''), open ? 'Open now' : 'Being prepared'));
    a.appendChild(k);
    a.appendChild(el('h3', 'pnco-c__t', c.title));
    if (c.subtitle) { a.appendChild(el('p', 'pnco-c__s', c.subtitle)); }
    if (c.summary) { a.appendChild(el('p', 'pnco-c__d', c.summary)); }
    a.appendChild(el('p', 'pnco-c__m', meta(c, ls)));
    var d = el('details', 'pnco-out');
    d.appendChild(el('summary', '', 'The outline'));
    var ol = el('ol', 'pnco-ls');
    ls.forEach(function(l){
      var li = el('li');
      li.appendChild(el('b', '', l.title));
      if (l.summary) { li.appendChild(el('small', '', l.summary)); }
      ol.appendChild(li);
    });
    d.appendChild(ol);
    var oc = list(c.outcomes);
    if (oc.length) {
      d.appendChild(el('p', 'pnco-sub', 'You will be able to'));
      var ul = el('ul', 'pnco-oc');
      oc.forEach(function(x){ ul.appendChild(el('li', '', x)); });
      d.appendChild(ul);
    }
    var au = list(c.audience);
    if (au.length) {
      d.appendChild(el('p', 'pnco-sub', 'For'));
      var ua = el('ul', 'pnco-aud');
      au.forEach(function(x){ ua.appendChild(el('li', '', x)); });
      d.appendChild(ua);
    }
    a.appendChild(d);
    var f = el('div', 'pnco-c__f');
    var p = el('p', 'pnco-c__p', usd(c.price_usd));
    p.appendChild(el('small', '', 'a place'));
    f.appendChild(p);
    var go = el('a', 'pnco-btn pnco-btn--sm', open ? 'Take a place' : 'Reserve a place');
    go.href = APP + 'course/' + c.id; go.target = '_blank'; go.rel = 'noopener';
    f.appendChild(go);
    a.appendChild(f);
    return a;
  }
  function flag(c, ls){
    var box = document.getElementById('pncoFlag');
    if (!box) { return; }
    box.textContent = '';
    var k = el('p', 'pnco-flag__k');
    k.appendChild(el('i', 'pnco-dot'));
    k.appendChild(document.createTextNode(c.id === FLAGSHIP ? 'Open now \u00b7 The flagship course' : 'Open now'));
    box.appendChild(k);
    box.appendChild(el('p', 'pnco-flag__t', c.title));
    var m = el('p', 'pnco-flag__m');
    var mm = minutes(ls), bits = [plural(ls.length, 'lesson', 'lessons')];
    if (mm) { bits.push(mm + ' minutes'); }
    if (c.level) { bits.push(c.level); }
    m.appendChild(el('span', '', bits.join(' \u00b7 ')));
    m.appendChild(el('b', 'pnco-flag__p', usd(c.price_usd)));
    box.appendChild(m);
    var ol = el('ol');
    ls.forEach(function(l){
      var li = el('li'), t = el('span', '', l.title);
      if (l.is_preview) { t.appendChild(el('em', 'pnco-free', 'Free')); }
      li.appendChild(t);
      if (+l.minutes) { li.appendChild(el('small', '', l.minutes + ' min')); }
      ol.appendChild(li);
    });
    box.appendChild(ol);
    var acts = el('div', 'pnco-flag__acts');
    var b = el('a', 'pnco-btn', ls.length && ls[0].is_preview ? 'Start the free first lesson' : 'Take a place');
    b.href = APP + 'course/' + c.id; b.target = '_blank'; b.rel = 'noopener';
    acts.appendChild(b);
    var more = el('a', 'pnco-flag__more', 'The outline');
    more.href = '#course-' + c.id;
    acts.appendChild(more);
    box.appendChild(acts);
    box.appendChild(el('p', 'pnco-flag__n', 'The first lesson is free for members. Joining Perfect Nations is free.'));
  }
  function draw(cs, ls){
    var by = {};
    ls.forEach(function(l){ if (l && l.course_id && l.title) { (by[l.course_id] = by[l.course_id] || []).push(l); } });
    Object.keys(by).forEach(function(id){ by[id].sort(function(x, y){ return (+x.position || 0) - (+y.position || 0); }); });
    cs = cs.filter(function(c){ return c && SAFE_ID.test(String(c.id || '')) && c.title && c.status !== 'hidden' && +c.price_usd > 0; });
    if (!cs.length) { return; }
    cs.sort(function(x, y){ return (+x.position || 0) - (+y.position || 0); });
    var box = document.getElementById('pncoList');
    if (box) {
      box.textContent = '';
      cs.forEach(function(c){ box.appendChild(card(c, by[c.id] || [])); });
    }
    var opened = cs.filter(function(c){ return c.status === 'open'; });
    var fl = opened.filter(function(c){ return c.id === FLAGSHIP; })[0] || opened[0];
    if (fl) { flag(fl, by[fl.id] || []); }
    var ol = document.getElementById('pncoOpen');
    if (ol) { ol.textContent = openLine(opened.length, cs.length); }
    var n = {}, tracks = {};
    cs.forEach(function(c){ n[c.track] = (n[c.track] || 0) + 1; tracks[c.track] = 1; });
    var tabs = root.querySelectorAll('.pnco-tab');
    for (var i = 0; i < tabs.length; i++) {
      var t = tabs[i].getAttribute('data-track'), cnt = tabs[i].querySelector('i');
      if (cnt) { cnt.textContent = String(t === 'all' ? cs.length : (n[t] || 0)); }
      tabs[i].hidden = t !== 'all' && !n[t];
    }
    var total = 0, low = 0;
    cs.forEach(function(c){ total += (by[c.id] || []).length; low = low ? Math.min(low, +c.price_usd) : +c.price_usd; });
    var st = { courses: cs.length, lessons: total, tracks: Object.keys(tracks).length, from: usd(low) };
    var bs = root.querySelectorAll('#pncoStats b[data-k]');
    for (var j = 0; j < bs.length; j++) { var v = st[bs[j].getAttribute('data-k')]; if (v) { bs[j].textContent = String(v); } }
    show(current);
    openHash();
  }
  function get(path){
    return fetch(DB + path, { headers: { apikey: KEY, Accept: 'application/json' }, cache: 'no-cache' }).then(function(r){ if (!r.ok) { throw new Error(r.status); } return r.json(); });
  }
  function load(){
    openHash();
    if (!window.fetch || !window.Promise || !DB || !KEY) { return; }
    var cc = 'id,position,track,title,subtitle,level,price_usd,status,summary,audience,outcomes';
    var lc = 'course_id,position,title,summary,minutes,is_preview';
    Promise.all([
      get('courses?select=' + cc + '&status=neq.hidden&order=position.asc'),
      get('course_lessons?select=' + lc + '&order=position.asc&limit=1000')
    ]).then(function(r){
      if (Array.isArray(r[0]) && Array.isArray(r[1])) { draw(r[0], r[1]); }
    }).catch(function(){ /* the built catalogue stays */ });
  }
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', load); } else { load(); }
})();
