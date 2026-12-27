(function () {
  var D = window.CALLIGRAPHY, V = D.v, $ = function (id) { return document.getElementById(id); };
  var toc = D.toc.map(function (t, i) { return { id: t[0], title: t[1], group: t[2], i: i }; });
  var SETS = [['all', 'Full pack', null], ['caps', 'All capitals', 'Capitals'], ['lows', 'All lowercase', 'Lowercase'], ['text', 'Words and text', 'Words and text']];
  var TIP = 'Print at 100%, not “fit to page”, so the small rows come out at handwriting size.';
  var UA = navigator.userAgent, TOUCH = /iPhone|iPad|Android/i.test(UA) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform));
  var INAPP = /Instagram|FBAN|FBAV|FB_IAB|LinkedInApp|musical_ly|TikTok/i.test(UA);
  var ARROW = '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M11 3.5 5.5 9 11 14.5"/></svg>';
  var paper = (function () {
    try { var p = localStorage.getItem('calligraphy-paper'); if (p === 'a4' || p === 'letter') return p; } catch (e) {}
    var z = ''; try { z = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    return (/^America\//.test(z) && !/Sao_Paulo|Argentina|Buenos|Montevideo|Asuncion|La_Paz|Lima|Guayaquil|Bahia|Fortaleza|Recife|Manaus/.test(z)) || z === 'Pacific/Honolulu' || z === 'Asia/Manila' ? 'letter' : 'a4';
  })();
  var from = null, fromY = 0;
  var q = new URLSearchParams(location.search), cache = {}, libs;
  var font = D.fonts.some(function (f) { return f.k === q.get('font'); }) ? q.get('font') : D.fonts[0].k;
  var what = SETS.concat(toc.map(function (t) { return [t.id]; })).some(function (s) { return s[0] === q.get('sheet'); }) ? q.get('sheet') : 'low-a';
  function el(tag, props, kids) { var e = document.createElement(tag); Object.assign(e, props || {}); (kids || []).forEach(function (k) { e.append(k); }); return e; }
  function track(name, extra) { try { gtag('event', name, Object.assign({ font: font, sheet: what }, extra)); } catch (e) {} }
  function pages() { var s = SETS.find(function (x) { return x[0] === what; }); return !s ? toc.filter(function (t) { return t.id === what; }) : s[2] ? toc.filter(function (t) { return t.group === s[2]; }) : toc; }
  function setOf(id) { return SETS.find(function (s) { return s[0] === id; }); }
  function isSet() { return !!setOf(what); }
  function label() { var s = SETS.find(function (x) { return x[0] === what; }); return s ? s[1] : pages()[0].title; }
  function img(t) { return el('img', { className: 'sheet', loading: 'lazy', width: 840, height: 1188, alt: t.title + ' practice sheet', src: './sheets/' + font + '-' + V + '/' + t.id + '.webp' }); }

  D.fonts.forEach(function (f) { $('font').append(el('option', { value: f.k, textContent: f.name + ' (' + f.style + ')' })); });
  var g = el('optgroup', { label: 'Sets' });
  SETS.forEach(function (s) { var n = s[2] ? toc.filter(function (t) { return t.group === s[2]; }).length : toc.length; g.append(el('option', { value: s[0], textContent: s[1] + ' (' + n + ' pages)' })); });
  $('what').append(g);
  toc.forEach(function (t) { if (g.label !== t.group) { g = el('optgroup', { label: t.group }); $('what').append(g); } g.append(el('option', { value: t.id, textContent: t.title })); });

  function draw() {
    var f = D.fonts.find(function (x) { return x.k === font; });
    $('font').value = font; $('what').value = what; $('title').textContent = label(); $('step').hidden = isSet();
    $('back').hidden = !from; if (from) { $('back').innerHTML = ARROW; $('back').append(setOf(from)[1]); }
    document.querySelectorAll('[name=paper]').forEach(function (r) { r.checked = r.value === paper; });
    $('sample').innerHTML = '<svg role="img" aria-label="' + f.name + ' sample" viewBox="' + f.s.vb + '"><path fill="currentColor" d="' + f.s.d + '"/></svg>';
    $('msg').textContent = INAPP ? 'To print or download, open this page in Safari or Chrome.' : TIP;
    if (isSet()) {
      $('view').replaceChildren(el('div', { className: 'thumbs' }, pages().map(function (t) { return el('button', { type: 'button', onclick: function () { open(t.id); } }, [img(t), t.title]); })));
    } else { $('view').replaceChildren(img(pages()[0])); }
    var u = new URL(location.href); u.searchParams.set('font', font); u.searchParams.set('sheet', what); history.replaceState(null, '', u);
  }
  function open(id) { from = what; fromY = window.scrollY; what = id; history.pushState(null, '', location.href); draw(); $('view').parentNode.scrollIntoView({ block: 'start' }); $('back').focus({ preventScroll: true }); }
  function step(d) {
    var g = from && setOf(from)[2], list = g ? toc.filter(function (t) { return t.group === g; }) : toc;
    var i = list.findIndex(function (t) { return t.id === what; }), n = list.length;
    what = list[(i + d + n) % n].id; draw(); new Image().src = './sheets/' + font + '-' + V + '/' + list[(i + 2 * d + 2 * n) % n].id + '.webp';
  }
  function pdfLib() { return libs || (libs = new Promise(function (ok, no) { document.head.append(el('script', { src: './vendor/pdf-lib.min.js', onload: function () { ok(window.PDFLib); }, onerror: function () { libs = null; no(new Error('pdf-lib')); } })); })); }
  function bytes() { return cache[font] || (cache[font] = fetch('./packs/' + font + '-' + V + '.pdf').then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); }).catch(function (e) { delete cache[font]; throw e; })); }
  async function makePdf() {
    var list = pages(), k = bytes(), name = D.fonts.find(function (x) { return x.k === font; }).name, title = label(), buf = await k;
    if (list.length === toc.length && paper === 'a4') return new Blob([buf], { type: 'application/pdf' });
    var L = await pdfLib(), src = await L.PDFDocument.load(buf), out = await L.PDFDocument.create();
    (await out.copyPages(src, list.map(function (p) { return p.i; }))).forEach(function (p) {
      if (paper === 'letter') { p.scaleContent(0.94, 0.94); [ 'setMediaBox', 'setCropBox', 'setTrimBox', 'setBleedBox', 'setArtBox' ].forEach(function (m) { p[m](-26.2, -0.3, 612, 792); }); }
      out.addPage(p);
    });
    out.setTitle(name + ': ' + title); out.setAuthor('Amy Nguyen');
    return new Blob([await out.save()], { type: 'application/pdf' });
  }
  async function run(kind) {
    var btn = $(kind), text = btn.textContent, file = 'calligraphy-' + font + '-' + what + (paper === 'letter' ? '-letter' : '') + '.pdf';
    $('print').disabled = $('download').disabled = true; btn.textContent = 'Preparing…'; $('msg').textContent = TIP;
    function done() { btn.textContent = text; $('print').disabled = $('download').disabled = false; }
    try {
      var blob = await makePdf(), href = URL.createObjectURL(blob); track('calligraphy_' + kind, { paper: paper });
      if (kind === 'print' && TOUCH && navigator.canShare) {
        var pdf = new File([blob], file, { type: 'application/pdf' });
        if (navigator.canShare({ files: [pdf] })) {
          try { await navigator.share({ files: [pdf] }); return done(); } catch (e) { if (e.name === 'AbortError') return done(); }
        }
      }
      if (kind === 'print' && !TOUCH) {
        var f = el('iframe', { src: href, title: 'Print' }); f.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0';
        f.onload = function () { setTimeout(function () { try { f.contentWindow.focus(); f.contentWindow.print(); $('msg').textContent = 'No print window? Download the PDF and print that at 100%.'; } catch (e) { $('msg').textContent = 'Your browser blocked the print window. Download the PDF and print that.'; } }, 300); };
        document.body.append(f); setTimeout(function () { f.remove(); URL.revokeObjectURL(href); }, 180000);
      } else {
        var a = el('a', { href: href, download: file }); document.body.append(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(href); }, 60000);
        if (kind === 'print') $('msg').textContent = 'The PDF is ready. Open it and choose Print at 100%.';
      }
    } catch (e) { $('msg').textContent = 'That PDF didn’t load. Try again in a moment.'; }
    done();
  }
  $('font').onchange = function (e) { font = e.target.value; draw(); };
  $('what').onchange = function (e) { what = e.target.value; from = null; draw(); };
  $('prev').onclick = function () { step(-1); }; $('next').onclick = function () { step(1); };
  $('print').onclick = function () { run('print'); }; $('download').onclick = function () { run('download'); };
  $('back').onclick = function () { history.back(); };
  document.querySelectorAll('[name=paper]').forEach(function (r) { r.onchange = function () { paper = r.value; try { localStorage.setItem('calligraphy-paper', paper); } catch (e) {} $('msg').textContent = TIP; }; });
  window.addEventListener('popstate', function () {
    var id = new URLSearchParams(location.search).get('sheet'), y = from ? fromY : null;
    if (setOf(id) || toc.some(function (t) { return t.id === id; })) what = id;
    from = null; draw(); if (y !== null) setTimeout(function () { window.scrollTo(0, y); }, 0);
  });
  document.addEventListener('keydown', function (e) {
    if (isSet() || e.metaKey || e.ctrlKey || e.altKey || /SELECT|INPUT|TEXTAREA/.test(e.target.tagName)) return;
    if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1);
  });
  draw();
})();
