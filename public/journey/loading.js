/* The way in, after early.js's black card: painted landmarks in layers that drift, cut one to the next on the bar of the music, as the big games load; over the flight the names of what it comes round, and two black bars for the last stretch. early.js tells through `journeyTitle.show` what has happened, journey through `fly`.
   The pictures lie in loading/ (scenes.json, a 16:9 frame: <id>-back opaque, <id>-front cut out and placed by x, y, w in fractions of the frame, <id>-near over all of it; -m- is half size, for phones). Without them the title stands as early.js draws it. */
(function () {
  var T = window.journeyTitle; if (!T || !T.el) return;
  var D = document, el = T.el, base = T.base + 'loading/', calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches, MONO = "'Title Black','Helvetica Neue',Arial,sans-serif";
  /** Half the swing of the largest bell (early.js). The first pages stay one, the later ones two; at least so many before the title. */ var BAR = 2.6, HOLD = 2 * BAR, CARD = 2000, PAGES = 3;
  var css = D.createElement('style'); css.textContent =
    '#jl{position:absolute;inset:0;overflow:hidden;background:#000;color:#fff;cursor:pointer;opacity:0;visibility:hidden;transition:opacity 1.2s ease,visibility 0s 1.2s}#jt.pages #jl{opacity:1;visibility:visible;pointer-events:auto;transition:none}#jt:not(.pages) #jl>div:not(.art),#jt:not(.pages) #jl .cap{display:none}' +
    '#jl .fr{position:absolute}#jl img{position:absolute;display:block;max-width:none;will-change:transform}#jl .bk,#jl .nr{left:0;top:0;width:100%;height:100%}#jl .sh{position:absolute;inset:0}' +
    '#jl .cap{position:absolute;bottom:calc(clamp(30px,9vh,120px) + env(safe-area-inset-bottom));left:max(clamp(20px,4.5vw,110px),env(safe-area-inset-left));max-width:58vw;text-shadow:0 2px 24px rgba(0,0,0,.65)}#jl .cap.right{left:auto;right:max(clamp(20px,4.5vw,110px),env(safe-area-inset-right));text-align:right}' +
    '#jl i{display:inline-block;width:52px;height:4px;vertical-align:top}#jl h2{margin:14px 0 0;font:800 clamp(32px,min(6.4vw,13vh),170px)/.92 ' + T.big + ';font-stretch:112%;text-transform:uppercase;letter-spacing:-.015em;text-wrap:balance}' +
    '#jl .any{position:absolute;bottom:calc(clamp(34px,9vh,120px) + env(safe-area-inset-bottom));right:max(clamp(20px,4.5vw,110px),env(safe-area-inset-right));margin:0;padding-bottom:8px;border-bottom:2px solid #fff;font-size:clamp(13px,1.15vw,22px);letter-spacing:.3em;text-indent:.3em;text-transform:uppercase;text-shadow:0 1px 14px rgba(0,0,0,.9);animation:jany 2.6s ease-in-out infinite}#jl.right .any{right:auto;left:max(clamp(20px,4.5vw,110px),env(safe-area-inset-left))}@keyframes jany{50%{opacity:.45}}' +
    '@media (max-width:600px){#jl .any,#jl.right .any{top:calc(20px + env(safe-area-inset-top));bottom:auto;left:auto;right:24px}}' +
    '#jl .pn{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}#jl .bar{position:absolute;left:0;right:0;bottom:0;height:3px;background:rgba(255,255,255,.2)}#jl .bar b{display:block;height:100%;background:#fff;transform-origin:0 0;transform:scaleX(0);transition:transform .5s}' +
    '@media (max-width:600px){#jl .cap,#jl .cap.right{max-width:none;left:24px;right:24px;bottom:calc(64px + env(safe-area-inset-bottom))}}' +
    // over the flight
    '#jo{position:fixed;inset:0;pointer-events:none;overflow:hidden;color:#fff;font:400 13px/1.5 ' + MONO + '}#jo s{position:absolute;left:0;right:0;height:10vh;background:#000;transition:transform 1.4s cubic-bezier(.6,0,.2,1)}#jo s.a{top:0;transform:translateY(-101%)}#jo s.z{bottom:0;transform:translateY(101%)}#jo.bars s{transform:none}' +
    '#jo div{position:absolute;left:max(clamp(20px,4.5vw,110px),env(safe-area-inset-left));bottom:calc(14vh + env(safe-area-inset-bottom));opacity:0;transform:translateY(12px);transition:opacity .5s,transform .7s cubic-bezier(.2,.8,.2,1);text-shadow:0 2px 24px rgba(0,0,0,.75)}#jo div.on{opacity:1;transform:none}#jo div.cut{opacity:1;transform:none;transition:none;left:max(clamp(16px,2.2vw,48px),env(safe-area-inset-left));bottom:calc(4.5vh + env(safe-area-inset-bottom))}#jo.bars div.cut{bottom:calc(12vh + env(safe-area-inset-bottom))}#jo div.cut h2{font-size:clamp(19px,min(2.7vw,6vh),68px)}#jo h2{margin:0;font:800 clamp(24px,min(4.4vw,9vh),110px)/1 ' + T.big + ';font-stretch:112%;text-transform:uppercase;letter-spacing:-.01em}' +
    // on the bicycle at last, the figures come in after everything else
    'body.jin .j.ride .j-hud{transition:opacity 1.6s ease 1.2s}' + (calm ? '#jo *,#jl *{transition:none!important;animation:none!important}' : '');
  D.head.appendChild(css);
  var box = D.createElement('div'); box.id = 'jl'; box.innerHTML = '<div class="art"></div><div class="any">' + (touch ? 'Tocca' : 'Premi un tasto') + '</div><div class="pn"></div><div class="bar" aria-hidden="true"><b></b></div>';
  el.insertBefore(box, el.querySelector('.in'));
  var art = box.firstChild, any = box.querySelector('.any'), pn = box.querySelector('.pn'), bar = box.querySelector('.bar b');
  var list = [], at = 0, ready = null, page = null, asking = false, none = false, born = performance.now(), count = 0, cutAt = 0, cutting = 0, leaving = 0, due = 0, state = el.classList.contains('boot') ? 'boot' : 'title', gone = false, small = T.phone ? '-m' : '';

  /** Seconds to a first beat of the music that is `least` away or more, `every` seconds apart; before there is sound, `plain`. */
  function beat(every, least, plain) { var a = T.ac; if (!a || T.first === undefined || a.state !== 'running') return plain; var left = every - (a.currentTime - T.first) % every; while (left < least) left += every; return left; }
  /** The next cut: at the end of this page's time. */
  function time() { clearTimeout(cutting); cutting = setTimeout(next, (count < PAGES ? beat(BAR, 2.2, 3) : beat(BAR, 4.4, HOLD)) * 1000); }
  function next() { cutting = 0; if (state !== 'pages') return; if (T.can && count >= PAGES) title(); else { due = 1; step(); } }
  function words() { bar.style.transform = 'scaleX(' + T.pct / 100 + ')'; pn.textContent = 'Caricamento della città ' + T.pct + '%'; }

  // ---- one page: fetched and decoded before it is shown, always one ahead, and behind everything the city itself asks for
  function picture(name, cls) { var i = new Image(); i.className = cls; i.alt = ''; i.fetchPriority = 'low'; i.decoding = 'async'; i.src = base + name + '.webp'; return i.decode().then(function () { return i; }); }
  function ahead() {
    if (ready || asking || !list.length) return; asking = true; var s = list[at++ % list.length];
    Promise.all([picture(s.id + small + '-back', 'bk'), s.front ? picture(s.id + small + '-front', 'fn') : null, s.near ? picture(s.id + small + '-near', 'nr') : null]).then(function (p) { asking = false; ready = { s: s, p: p }; step(); }, function () { asking = false; list.splice(list.indexOf(s), 1); at = 0; none = !list.length; ahead(); });
  }
  /** Cover-fit, the 16:9 frame; held upright, the cut-out stays in the middle. */
  function fit() {
    if (!page) return; var w = innerWidth, h = innerHeight, fw = Math.max(w, h * 16 / 9), fh = fw * 9 / 16, f = page.s.front, mid = h > w ? page.s.focus || (f ? f.x + f.w / 2 : .5) : .5;
    page.fr.style.cssText = 'width:' + fw + 'px;height:' + fh + 'px;left:' + Math.min(0, Math.max(w - fw, w / 2 - mid * fw)) + 'px;top:' + (h - fh) / 2 + 'px'; page.fw = fw; page.fh = fh;
  }
  function drift(img, d, z) { if (!img || calm || !img.animate || !d) return; img.animate([{ transform: 'translate(0px,0px) scale(' + z + ')' }, { transform: 'translate(' + d[0] * page.fw + 'px,' + d[1] * page.fh + 'px) scale(' + z * d[2] + ')' }], { duration: (HOLD + 3) * 1000, fill: 'forwards', easing: 'linear' }); }
  /** A hard cut to the page that is ready. */
  function cut() {
    if (!ready) return; var r = ready, s = r.s, ink = /^#[0-9a-f]{6}$/i.test(s.ink) ? s.ink : '#0a0e12', right = s.text === 'right'; ready = null;
    art.innerHTML = '<div class="fr" aria-hidden="true"></div><div class="sh"></div><div class="cap' + (right ? ' right' : '') + '"><i></i><h2></h2></div>';
    page = { s: s, fr: art.firstChild };
    box.className = right ? 'right' : ''; art.querySelector('.sh').style.background = 'linear-gradient(0deg,' + ink + 'e0 0,' + ink + '80 22%,' + ink + '00 52%),linear-gradient(180deg,' + ink + '80 0,' + ink + '00 24%)';
    art.querySelector('i').style.background = s.glow || '#fff'; art.querySelector('h2').textContent = s.name;
    r.p.forEach(function (i) { if (i) page.fr.appendChild(i); }); var f = r.p[1]; if (f) { f.style.left = s.front.x * 100 + '%'; f.style.top = s.front.y * 100 + '%'; f.style.width = s.front.w * 100 + '%'; }
    fit(); var d = s.drift || {}; drift(r.p[0], d.back, 1.03); drift(r.p[1], d.front, 1); drift(r.p[2], d.near, 1.03);
    count++; cutAt = performance.now(); due = 0; time(); ahead();
  }

  // ---- black card, pages, title
  function pages() { state = 'pages'; el.classList.remove('boot'); el.classList.add('pages'); words(); any.style.display = T.first === undefined ? '' : 'none'; T.anyKey = heard; cut(); }
  /** The painted page fades into whatever stands behind it, still drifting. */
  function title() { state = 'title'; T.anyKey = null; clearTimeout(cutting); cutting = 0; clearTimeout(leaving); leaving = 0; el.classList.remove('boot', 'pages'); }
  /** A press: the first brings the sound; each one skips on. */
  function heard() { if (state !== 'pages') return; any.style.display = 'none'; T.start(); if (T.can) title(); else if (ready) cut(); else time(); }
  box.addEventListener('click', heard);
  function step() {
    if (T.gone) return;
    if (touch && T.can) { title(); return; }
    var age = performance.now() - born;
    if (state === 'boot') {
      if (none) title();
      else if ((ready || page) && age >= CARD) pages();
      else if (ready) setTimeout(step, CARD - age);
    } else if (state === 'title') {
      if (!T.can && (ready || page)) pages();
    } else {
      if (!page || due && ready) cut();
      if (T.can && count >= PAGES && !leaving) leaving = setTimeout(function () { leaving = 0; title(); }, Math.max(0, 2600 - (performance.now() - cutAt)));
    }
  }

  // ---- the flight: each thing it comes round, named; the bars close for the way down
  var over = null, names = null, shown = '';
  // a landmark's name in the flight; `cut`: with a held frame it is simply there, as a film's titles are. All its markup is here
  function name(box, text, cut) { if (text) box.querySelector('h2').textContent = text; box.className = text ? cut ? 'cut' : 'on' : ''; }
  T.fly = function (t, total, now, cut) {
    if (t < 0) { if (!over) return; var o = over; over = null; o.className = ''; names.className = ''; D.body.classList.add('jin'); setTimeout(function () { o.remove(); }, 1600); setTimeout(function () { D.body.classList.remove('jin'); }, 4000); return; }
    if (!over) { over = D.createElement('div'); over.id = 'jo'; over.setAttribute('aria-live', 'polite'); over.innerHTML = '<s class="a" aria-hidden="true"></s><s class="z" aria-hidden="true"></s><div><h2></h2></div>'; D.body.insertBefore(over, D.getElementById('ui')); names = over.querySelector('div'); shown = ''; }
    if (now !== shown) { shown = now; name(names, now, cut); }
    over.className = t > total - 11 && !(innerHeight > innerWidth && Math.min(innerWidth, innerHeight) < 600) ? 'bars' : '';
  };

  T.show = function () {
    if (T.gone) { if (gone) return; gone = true; title(); return; }          // early.js takes the camera through the name
    words(); step();
  };
  // The embedded city has its own full-screen film. Keep the flyover captions
  // above, but do not fetch or animate a second, invisible slideshow.
  if (new URLSearchParams(location.search).has('cityOnly') && window !== window.parent) {
    T.show = function () {};
    return;
  }
  addEventListener('resize', fit);
  setTimeout(function () { if (state === 'boot') { if (ready || page) pages(); else title(); } }, 4500);
  fetch(base + 'scenes.json', { priority: 'low' }).then(function (r) { return r.ok ? r.json() : []; }).then(function (all) {
    // the Prato first, the rest as it falls
    var rest = all.slice(), first = 0; for (var k = 0; k < rest.length; k++) if (/prato/.test(rest[k].id)) first = k; var head = rest.splice(first, 1);
    for (k = rest.length - 1; k > 0; k--) { var j = Math.random() * (k + 1) | 0, x = rest[k]; rest[k] = rest[j]; rest[j] = x; }
    list = head.concat(rest); none = !list.length; ahead(); step();
  }).catch(function () { none = true; step(); });
  step();
})();
