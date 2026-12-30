/* The first half second: a white page with the name on it, before anything else has loaded. A plain script on purpose.
   index.html loads it in <head>, the finished build writes it into the page itself (vite.config.ts); without either, the journey feature loads it a second later.
   As soon as the distant city stands on the graphics card, the white gives way to the slow flight over the real one (`reveal`); the name and its one button stay until somebody presses. Pressed too early, it starts by itself as soon as it can.
   window.journeyTitle: `progress(0..1)` how many of the streets below the flight stand, `reveal()`, `leave(quick)`; `pressed` (ms, when the button was pressed) and `ac` (the page's one AudioContext: browsers allow sound only inside a press).
   `wait(part)`, `got(part, error)`, `clear(all)`, `here()`, `fail(error)`, `alive(bytes, all)` tell how the loading goes (core/begin.ts): if it gets stuck or breaks, a card offers to try again.
   No title when the address asks for a place or a picture. Robots start by themselves; `?gate` makes them press like anybody else; `?hold` never starts. */
(function () {
  if (window.journeyTitle || window.noRide) return;
  var ask = new URLSearchParams(location.search), D = document, base = D.currentScript && D.currentScript.src ? new URL('.', D.currentScript.src).href : 'journey/';
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches, robot = navigator.webdriver && !ask.has('gate') && !ask.has('hold'), none = ask.has('shot') || ask.has('at') || ask.has('ll');
  var T = window.journeyTitle = { none: none, pressed: 0, ac: null, el: null, progress: function () {}, reveal: function () {}, leave: function () {} };
  var INK = '#101316', PAPER = '#fff', TYPE = "'Title Black','Helvetica Neue',Arial,sans-serif", STORE = 'padovainbici';
  D.addEventListener('DOMContentLoaded', function () { D.body.style.fontFamily = TYPE; });

  // ---- a start that gets stuck or breaks says so and offers to try again. It stands here because this runs before any of the game's own code, which may be what never comes
  /** Files asked for and here, streets that stand (0..1): what the number under the title is made of. */ var all_ = 1, came_ = 0, laid = 0, most = 0, tell = function () {};
  var STILL = 25, LONG = 120, parts = { code: 1 }, idle = 0, sum = 0, over = false, failed = false, loaded = false, card = null, had = 0, whole = 0, came = -1e9, seen = -1e9, beat = performance.now();
  function open() { return Object.keys(parts).filter(function (n) { return parts[n] > 0; }); }
  function say(head, text, still) {
    if (!card) {
      var c = D.createElement('style'); c.textContent = '#ja{position:fixed;z-index:70;left:max(clamp(16px,4vw,88px),env(safe-area-inset-left));top:max(clamp(16px,5vh,72px),env(safe-area-inset-top));box-sizing:border-box;width:min(560px,calc(100vw - 32px));display:flex;align-items:center;gap:24px;padding:18px 20px;color:' + INK + ';background:#fff;box-shadow:0 0 0 1px rgba(16,19,22,.14);font:400 13px/1.5 ' + TYPE + ';pointer-events:auto}#ja p{margin:0;flex:1}#ja b{display:block;font-weight:400;font-size:15px}#ja span{color:#5d646a}#ja button{flex:none;margin:0;border:0;padding:13px 18px;background:' + INK + ';color:#fff;font:400 13px/1 ' + TYPE + ';cursor:pointer}#ja button[hidden]{display:none}@media (min-width:2000px){#ja{width:760px;font-size:17px}#ja b{font-size:20px}#ja button{font-size:17px;padding:17px 24px}}'; D.head.appendChild(c);
      card = D.createElement('div'); card.id = 'ja'; card.innerHTML = '<p><b></b><span></span></p><button type="button">Riprova</button>'; card.querySelector('button').onclick = again;
    }
    card.setAttribute('role', still ? 'status' : 'alert'); card.querySelector('b').textContent = head; card.querySelector('span').textContent = text; card.querySelector('button').hidden = !!still; if (!card.parentNode) (D.body || D.documentElement).appendChild(card);
  }
  function hush() { if (card && card.parentNode && !failed) card.parentNode.removeChild(card); }
  /** From the beginning; what has arrived is in the browser's cache. Where the graphics card was what did not answer, the older way of drawing gets its turn (main.ts). */
  function again() { try { if (parts.card > 0) sessionStorage.setItem('padovainbici-webgl', '1'); } catch (e) { /* private windows */ } location.reload(); }
  T.wait = function (n) { if (over || loaded && n !== 'landing') return; all_++; tell(); parts[n] = (parts[n] || 0) + 1; idle = 0; };
  T.got = function (n) { if (parts[n] > 0) { parts[n]--; came_++; idle = 0; tell(); } };
  T.clear = function (all) { idle = sum = 0; if (all) { loaded = true; parts = { landing: parts.landing || 0 }; } hush(); };
  T.here = function () { over = true; clearInterval(watch); hush(); };
  T.fail = function () { if (over || failed) return; say('La città non si è caricata', ''); failed = true; clearInterval(watch); if (T.el) T.el.classList.add('bad'); };
  T.alive = function (n, all) { came = performance.now(); had += n; whole = all; tell(); };
  var watch = robot ? 0 : setInterval(function () {
    var now = performance.now(), dt = Math.min(2, (now - beat) / 1000), all = open(); beat = now; if (D.hidden || !all.length || all.length === 1 && all[0] === 'landing') return;
    if (came > seen) { seen = came; idle = 0; } idle += dt; sum += dt; if (idle < STILL && sum < LONG) return; var coming = whole > 0 && now - came < 6000;
    if (coming) say('Connessione lenta', '', true); else say('Sta ancora caricando', '');
  }, 1000);
  addEventListener('error', function (e) { var s = e.target; if (s && s.tagName === 'SCRIPT' && s.type === 'module') T.fail(); else if (parts.code > 0 && e.error && !(e.error instanceof SyntaxError) && String(e.filename).indexOf(location.origin) === 0) T.fail(); }, true);
  // ---- everybody rides. Without WebGPU, or where it has no graphics card to offer, the older way of drawing (main.ts waits for `card`); only a device without any 3D graphics is told so (noGame in index.html). `?cannot` shows that page
  var N = navigator, flat = ask.has('cannot'); T.webgl = !N.gpu;
  T.card = N.gpu && !ask.has('webgl') ? Promise.race([N.gpu.requestAdapter().then(function (a) { T.webgl = !a; }, function () { T.webgl = true; }), new Promise(function (ok) { setTimeout(ok, 3000); })]) : null;
  if (!flat && !N.gpu) try { flat = !D.createElement('canvas').getContext('webgl2'); } catch (e) { flat = true; }
  if (flat && window.noGame) { window.noRide = true; over = true; clearInterval(watch); window.noGame(true); return; }
  // ---- a phone held upright is asked to turn: once the button has been pressed (the city goes on loading behind it), and in the middle of a ride (journey/index.ts stands still meanwhile). After five seconds, or when the phone never turns (locked, or the browser inside another app), one rides upright; then nobody asks again on this visit.
  // T.up: it waits for the turn. T.turned(up): set by the game. T.tilt(): asks, if there is reason to. Robots are asked only with `?gate`
  var UP = STORE + (ask.has('cityOnly') ? '-open-upright' : '-upright'), chosen = false, asks = null, late = 0; try { chosen = sessionStorage.getItem(UP) === '1'; } catch (e) { /* private windows */ }
  T.phone = matchMedia('(pointer: coarse)').matches && Math.min(innerWidth, innerHeight) < 600; T.up = false; T.turned = null;
  function stands() { return !ask.has('cityOnly') && T.phone && !chosen && !robot && innerHeight > innerWidth; }
  /** Full screen and sideways, where a page may do that (Android); only inside a press. */
  T.wide = function () { var h = D.documentElement; if (ask.has('cityOnly') || !T.phone || chosen || !h.requestFullscreen || D.fullscreenElement) return; try { h.requestFullscreen({ navigationUI: 'hide' }).then(function () { return screen.orientation && screen.orientation.lock ? screen.orientation.lock('landscape') : 0; }).catch(function () { /* not here */ }); } catch (e) { /* not here */ } };
  function scene() {
    var c = D.createElement('style'); c.textContent = '#jr{position:fixed;inset:0;z-index:60;display:flex;flex-direction:column;align-items:center;justify-content:center;box-sizing:border-box;padding:24px max(24px,env(safe-area-inset-right)) calc(150px + env(safe-area-inset-bottom)) max(24px,env(safe-area-inset-left));background:rgba(16,19,22,.88);color:#fff;font:400 13px/1.5 ' + TYPE + ';text-align:center;opacity:0;visibility:hidden;transition:opacity .9s ease,visibility 0s .9s;touch-action:none}#jr.on{opacity:1;visibility:visible;pointer-events:auto;transition:opacity .45s ease .12s}' +
      '#jr i{position:relative;display:block;box-sizing:border-box;width:58px;height:112px;border:1.5px solid #fff;animation:jr 4.2s cubic-bezier(.6,0,.2,1) infinite}#jr i:before{content:"";position:absolute;left:50%;top:7px;width:14px;height:1.5px;margin-left:-7px;background:#fff}#jr i:after{content:"";position:absolute;left:50%;bottom:6px;width:20px;height:1.5px;margin-left:-10px;background:#fff;opacity:.5}@keyframes jr{0%,18%{transform:none}46%,82%{transform:rotate(-90deg)}100%{transform:none}}' +
      '#jt.up .in{opacity:0}#jr h2{margin:38px 0 0;font-weight:400;font-size:19px;line-height:1.3;letter-spacing:-.02em}#jr p{margin:8px 0 0;min-height:1.5em;color:rgba(255,255,255,.72);font-variant-numeric:tabular-nums}#jr div{text-wrap:balance;position:absolute;left:24px;right:24px;bottom:calc(28px + env(safe-area-inset-bottom));opacity:0;visibility:hidden;transition:opacity .6s}#jr div.on{opacity:1;visibility:visible}#jr button{display:block;margin:14px auto 0;border:0;border-radius:0;padding:17px 30px 16px;background:#fff;color:' + INK + ';font:400 15px/1 ' + TYPE + ';touch-action:manipulation}' + (calm ? '#jr i{animation:none;transform:rotate(-90deg)}' : ''); D.head.appendChild(c);
    asks = D.createElement('div'); asks.id = 'jr'; asks.setAttribute('role', 'dialog'); asks.setAttribute('aria-label', 'Gira il telefono in orizzontale'); asks.innerHTML = '<i aria-hidden="true"></i><h2>Gira il telefono in orizzontale</h2><p role="status"></p><div>Forse la rotazione è bloccata<button type="button">Gioca in verticale</button></div>'; (D.body || D.documentElement).appendChild(asks);
    asks.querySelector('button').onclick = function () { chosen = true; try { sessionStorage.setItem(UP, '1'); } catch (e) { /* private windows */ } if (screen.orientation && screen.orientation.unlock) try { screen.orientation.unlock(); } catch (e) { /* not locked */ } look(); };
  }
  T.tilt = function () { if (!stands()) return false; if (T.up) return true; if (!asks) scene(); T.up = true; if (T.el) T.el.classList.add('up'); void asks.offsetWidth; asks.classList.add('on'); if (!standing) asks.querySelector('p').textContent = ''; clearTimeout(late); late = setTimeout(function () { asks.querySelector('div').classList.add('on'); }, 5000); tell(); return true; };
  function look() { if (!T.phone) return; if (T.up && !stands()) { T.up = false; if (T.el) T.el.classList.remove('up'); clearTimeout(late); asks.classList.remove('on'); asks.querySelector('div').classList.remove('on'); if (T.turned) T.turned(false); } else if (!T.up && T.turned && stands()) T.turned(true); }
  addEventListener('resize', look); if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener('change', function () { setTimeout(look, 60); }); if (T.phone) setInterval(look, 700); // some browsers inside other apps say nothing
  /** iPhones: heard also with the switch at the side on silent. */ T.loud = function () { try { if (N.audioSession) N.audioSession.type = 'playback'; } catch (e) { /* not here */ } };
  /** One number for all of it, and it never goes back: half of it is what has arrived (bytes where the build knows them, else files), half the streets that stand. 100 only when one can set off. */
  function count() { var here = whole > 0 ? Math.min(1, had / whole) : came_ / Math.max(all_, 40), p = Math.min(99, Math.floor((Math.min(1, here) * .5 + laid * .5) * 100)); if (laid >= 1) p = 100; if (p > most) most = p; return T.pct = most; }
  T.progress = function (p) { if (p > laid) { laid = p; tell(); } };
  // straight to a place (?at, ?ll) there is nothing to be seen of this, but whoever holds the page (an app) reads the same line in #jt; it goes when one can ride
  if (none) { T.loud(); if (ask.has('shot')) return; T.el = D.createElement('div'); T.el.id = 'jt'; T.el.hidden = true; (D.body || D.documentElement).appendChild(T.el); tell = function () { T.el.textContent = count() >= 100 ? '' : 'Caricamento ' + most + '%'; }; T.leave = function () { T.el.remove(); }; tell(); return; }


  // ---- the way in, as a game has it: black and the maker's name, painted loading pages (loading.js), the city's name over the live city, and through it into the flight
  var BIG = T.big = "'Title Black','Arial Black','Helvetica Neue',Arial,sans-serif"; T.base = base;
  var css = D.createElement('style'); css.textContent =
    '@font-face{font-family:"Title Black";src:url(' + base + 'archivo.woff2) format("woff2");font-weight:100 900;font-stretch:62% 125%;font-display:block}' +
    '#jt{position:fixed;inset:0;z-index:50;overflow:hidden;color:#fff;font:400 13px/1.5 ' + TYPE + ';font-synthesis:none;pointer-events:none}' +
    '#jt .sky{position:absolute;inset:0;background:#000;transition:opacity 1.6s ease}' +
    // the edges of the lens, darker: the words stand on any picture without a box
    '#jt .dim{position:absolute;inset:0;opacity:0;background:radial-gradient(ellipse 70% 52% at 50% 46%,rgba(4,7,10,.46),rgba(4,7,10,0) 100%),linear-gradient(0deg,rgba(4,7,10,.72) 0,rgba(4,7,10,0) 34%),linear-gradient(180deg,rgba(4,7,10,.34),rgba(4,7,10,0) 30%);transition:opacity 1.2s ease}' +
    '#jt .dg{position:absolute;left:0;right:0;top:50%;margin-top:-10px;text-align:center;letter-spacing:.6em;text-indent:.6em;font-size:12px;opacity:0;animation:jdg .7s .1s forwards}@keyframes jdg{to{opacity:.85}}#jt:not(.boot) .dg{display:none}' +
    '#jt .in{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;box-sizing:border-box;padding:0 16px 7vh;text-align:center;text-shadow:0 1px 24px rgba(0,0,0,.55)}#jt.boot .in,#jt.pages .in,#jt.up .in{visibility:hidden}' +
    '#jt h1{margin:0;font:800 min(13.4vw,29vh)/.9 ' + BIG + ';font-stretch:125%;text-transform:uppercase;letter-spacing:-.012em;transition:transform 1.6s cubic-bezier(.65,0,.9,.35),opacity 1s .55s}' +
    '#jt .st{display:flex;flex-direction:column;align-items:center;margin-top:clamp(14px,6vh,90px)}#jt .st p{margin:4px 0 0;min-height:1.5em;font-size:11px;opacity:.7;font-variant-numeric:tabular-nums}' +
    '#jt button{pointer-events:auto;cursor:pointer;margin:0;border:0;background:none;color:#fff;padding:12px 44px;font:800 clamp(24px,2.6vw,54px)/1 ' + BIG + ';font-stretch:125%;text-transform:uppercase;letter-spacing:.16em;text-indent:.16em;text-shadow:inherit}#jt button:after{content:"";display:block;width:36px;height:3px;margin:12px auto 0;background:#fff;transition:width .3s}#jt button:hover:after,#jt button:focus-visible:after{width:100%}#jt button:focus-visible{outline:none}#jt button:disabled{visibility:hidden}' +
    // the way to the credits, small in the corner
    '#jt .ft{position:absolute;left:max(clamp(14px,2.4vw,56px),env(safe-area-inset-left));right:max(clamp(14px,2.4vw,56px),env(safe-area-inset-right));bottom:calc(clamp(10px,2.4vh,36px) + env(safe-area-inset-bottom));display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:4px 24px;font-size:11px;line-height:1.5;opacity:.78;text-shadow:0 1px 8px rgba(0,0,0,.8)}#jt a{display:inline-block;padding:10px 6px;margin:-10px -6px;color:inherit;pointer-events:auto;text-decoration:none}#jt a:hover,#jt a:focus-visible{text-decoration:underline;text-underline-offset:3px;outline:none}' +
    '#jt.can .sky{opacity:0}#jt.can .dim{opacity:1}#jt:not(.can) button,#jt.can .st p{visibility:hidden}#jt.can:not(.boot,.pages) .in{animation:jin 1.2s ease both}@keyframes jin{from{opacity:0}}#jt.boot .dim,#jt.boot .ft,#jt.pages .ft{visibility:hidden}' +
    // pressed: the camera goes through the name
    '#jt.bad .st{visibility:hidden}#jt.go h1{transform:scale(7);opacity:0}#jt.go .st,#jt.go .ft,#jt.go .dim,#jt.go .sky{opacity:0;transition:opacity .5s}#jt.go button,#jt.go a{pointer-events:none}' +
    '@media (max-width:600px){#jt .ft{justify-content:center;text-align:center}}@media (max-height:500px){#jt .in{padding-bottom:10vh}#jt .st{margin-top:8px}#jt button{padding:8px 40px}#jt button:after{margin-top:8px}}' +
    '@media (min-width:2000px){#jt{font-size:17px}#jt .ft{font-size:14px}#jt .dg{font-size:16px}#jt .st p{font-size:15px}}' + (calm ? '#jt *,#jt{transition:none!important;animation:none!important}#jt .dg{opacity:.85}' : '');
  D.head.appendChild(css);
  var el = T.el = D.createElement('div'); el.id = 'jt'; el.className = robot ? '' : 'boot';
  el.innerHTML = '<div class="sky"></div><div class="dim"></div><div class="dg" aria-hidden="true">PADOVA IN BICI</div><div class="in"><h1>Padova</h1><div class="st"><button type="button">Entra</button><p role="status"></p></div></div><div class="ft"><a href="credits.html" target="_blank" rel="noopener">Crediti</a></div>';
  (D.body || D.documentElement).appendChild(el);
  /** The black card goes when loading.js has something to show; without it, soon. */
  function booted() { if (!T.show) el.classList.remove('boot'); } setTimeout(booted, 3000);
  var button = el.querySelector('button'), line = el.querySelector('.st p'), standing = true; T.pct = 0;
  tell = function () { if (!standing) return; count(); if (T.show) T.show(); line.textContent = most >= 100 ? '' : (T.pressed ? 'La città sta arrivando, ' : 'Caricamento ') + most + '%'; if (T.up) asks.querySelector('p').textContent = line.textContent; };
  T.reveal = function () { el.classList.add('live'); booted(); };
  /** The city stands and a press sets off at once: the title and Ride. */
  T.ready = function () { if (T.can) return; T.can = true; el.classList.add('can'); booted(); if (T.show) T.show(); };
  T.leave = function (quick) { standing = false; T.gone = true; T.quick = quick; el.classList.remove('boot'); if (T.show) T.show(); if (quick) { el.style.transition = 'opacity .5s'; el.style.opacity = 0; } el.classList.add('go'); setTimeout(function () { el.remove(); }, quick ? 1000 : 1800); };
  function press() { if (T.pressed || !standing || ask.has('hold') || !T.can && !robot) return; T.pressed = performance.now(); button.disabled = true; T.start(); T.tilt(); tell(); }
  /** The first press of all, on a loading page or on Entra: from here there is sound. */
  T.start = function () { if (!robot && T.first === undefined) { T.loud(); sound(); } T.wide(); };
  /** Bells from far away, set in the press itself so that nothing that comes late can leave the way in silent: synthesised, no recording. journey/air.ts lets them go at the landing.
   *  T.first: when the first one rang, on the context's clock; T.lead: their one knob. */
  function sound() {
    var C = window.AudioContext || window.webkitAudioContext, a, t, bus, far, all = .8; try { a = T.ac = T.ac || new C({ latencyHint: .04 }); a.resume().catch(function () {}); } catch (e) { return; /* no sound here */ }
    try { var had = JSON.parse(localStorage.getItem('padovainbici-settings') || '{}') || {}; all = had.volume === undefined ? .8 : had.volume; } catch (e) { /* private windows */ }
    t = T.first = a.currentTime + .03; bus = T.lead = a.createGain(); bus.gain.value = all * all * 1.1; far = a.createBiquadFilter(); far.type = 'lowpass'; far.frequency.value = 1500; far.connect(bus); bus.connect(a.destination);
    // hum, prime, minor third, fifth, octave and two above: [times the prime, loudness, seconds it rings]
    var bell = function (hz, at, v) { [[.5, .5, 5], [1, .8, 3.4], [1.2, .5, 2.4], [1.5, .22, 1.7], [2, .75, 2], [2.52, .2, .9], [3, .16, .7]].forEach(function (p) { var o = a.createOscillator(), g = a.createGain(); o.frequency.value = hz * p[0] * (1 + (Math.random() - .5) * .002); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(p[1] * v, at + .012); g.gain.setTargetAtTime(0, at + .012, p[2]); o.connect(g).connect(far); o.start(at); o.stop(at + p[2] * 6); }); };
    // three bells, each swinging at its own pace, coming together and apart, for a minute and a half
    [[207.7, 5.2, 0, .055], [261.6, 3.9, 2.6, .036], [311.1, 3.25, 7.8, .028]].forEach(function (b) { for (var s = b[2]; s < 88; s += b[1]) bell(b[0], t + s, b[3] * (.75 + Math.random() * .4) * Math.min(1, (92 - s) / 20)); });
  }
  button.onclick = press; addEventListener('keydown', function (e) { if (standing && T.anyKey) { if (!e.metaKey && !e.ctrlKey && !e.altKey && !/^(F\d+|Tab|Shift|Caps)/.test(e.key)) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) T.anyKey(); } } else if (standing && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey && (e.key === 'Enter' || e.key === ' ') && !(e.target && e.target.tagName === 'A')) { e.preventDefault(); press(); } }, true);
  // robots that press by themselves see no pictures
  if (!robot) { var pages = D.createElement('script'); pages.src = base + 'loading.js'; D.head.appendChild(pages); }
  if (robot) press(); tell();
})();
