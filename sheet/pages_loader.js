// Site loader. Addresses on adventurers-tome.web.app:
//   /                       your characters          /shared        characters shared with you
//   /login                  sign in                  /new           a brand-new character
//   /<player>/<character>   a character, e.g. /chad-brooker/hiro (old names keep working after a rename)
//   /c/<id>                 a character by its id    /admin[/users|characters|admins|new]   the admin section
// The github.io backup copy keeps the older ?c=<id> / ?g=<group> / ?new=1 addresses, and those still work here too.
// Everyone signs in once per device (Google, or a link emailed to them). Each character belongs to one email;
// the database only lets that player — and the DM — open or change it.
// Every way of leaving a page fades it out first, so the next page's loading screen fades in instead of popping.
// Anything with a drag handle shows the grabbing hand from the moment it's pressed until it's let go, wherever the
// pointer goes in between.
// An admin looking at someone's settings (admin page → a user → Edit settings): their character runs here in a frame,
// set up like that person's own device, and only shows their settings. It never writes anything: not to the database
// (every write is dropped, see below) and not to this browser's own storage (it gets a storage of its own, in memory,
// holding just what that device had). What the admin changes is handed to the admin page, which passes it on.
(() => { try { if (window.top === window || !/[?&]pgas=/.test(location.search) || !window.parent.PG_AS) return; } catch (e) { return; }
  const AS = window.parent.PG_AS, mem = {}, snap = AS.snap || {}; window.PG_AS = AS;
  if (snap.tablift != null) mem['dnd-tablift'] = String(snap.tablift); if (snap.mode) { mem['dnd-sheet-theme'] = snap.mode; mem['pg-theme'] = snap.mode; }
  const st = { getItem: k => Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; }, clear: () => { Object.keys(mem).forEach(k => delete mem[k]); },
    key: i => Object.keys(mem)[i] == null ? null : Object.keys(mem)[i], get length() { return Object.keys(mem).length; } };
  try { Object.defineProperty(window, 'localStorage', { configurable: true, get: () => st }); } catch (e) {}
  if (snap.mobile && !AS.simple) window.PG_FORCE_MOBILE = true; window.PG_IN_PHONE = true; // (their layout, not this computer's)
  document.documentElement.classList.add('pg-asview'); if (AS.simple) document.documentElement.classList.add('pg-asview-s'); if (snap.mode) document.documentElement.setAttribute('data-theme', snap.mode); })();
// Opened from the icon on someone's home screen: the icon's address carries ?app=home (manifest start_url). It's
// remembered for this visit (the address is tidied straight away) so the Users list can tell, even where the phone
// opens the icon in a browser tab rather than as its own app.
try { const q = new URLSearchParams(location.search); if (q.get('app') === 'home') { sessionStorage.setItem('pg-app', '1'); q.delete('app'); history.replaceState(history.state, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash); } } catch (e) {}
(() => { if (window.__pgGrab) return; window.__pgGrab = 1;
  const GRIP = '.hr-grip, .dk-tsgrip, .nw-grip, .tgrip, .idrag, .sdrag, .bdrag, .gdrag, .mgrip, .pbar .grip, .pgph-th, .pg-sb-th, [data-mgrip], body.editing .tabwrap';
  const off = () => { const c = document.documentElement.classList; if (c.contains('pg-grabbing')) c.remove('pg-grabbing'); }; // (only when it's there: rewriting the page's class on every release made iPhones treat taps as hovers)
  addEventListener('pointerdown', e => { if (e.button > 0) return; const g = e.target.closest && e.target.closest(GRIP); if (g) document.documentElement.classList.add('pg-grabbing'); }, true);
  addEventListener('pointerup', off, true); addEventListener('pointercancel', off, true); addEventListener('blur', off); })();
// The HP ring answers its buttons: pressing Damage, Heal or Temp HP next to a ring (on a sheet, its creature and companion
// cards, the party page and the DM's Desk) plays a short effect on that ring once the HP has actually changed — a red jolt
// and shake for damage, a green sweep round the ring for healing, a blue shield closing in for temporary HP. It watches
// the ring rather than each page's own code, so it works however the page redraws, and does nothing if nothing changed.
(() => { if (window.__pgHpFx) return; window.__pgHpFx = 1;
  const CALM = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } })();
  const BTN = 'button.hpi, button.dk-hpi, button.pm-hb', RING = 'svg', isRing = sv => !!(sv && sv.tagName && sv.tagName.toLowerCase() === 'svg' && sv.querySelector('circle.rf'));
  const kindOf = b => { const c = b.classList, q = (b.dataset.q || b.dataset.act || b.dataset.pa || '').toLowerCase();
    if (c.contains('heal') || /heal/.test(q) || b.dataset.d === '1') return 'heal';
    if (c.contains('tmp') || c.contains('tmpbtn') || /te?mp/.test(q) || b.dataset.d === '0') return 'temp';
    if (c.contains('dmg') || c.contains('red') || /dmg/.test(q) || b.dataset.d === '-1') return 'dmg'; return ''; };
  // the ring that goes with a button: the nearest one in the card it sits in
  const ringFor = b => { for (let el = b.parentElement, k = 0; el && el !== document.body && k < 8; el = el.parentElement, k++) { const sv = [...el.querySelectorAll(RING)].find(isRing); if (sv) return sv; } return null; };
  const sig = sv => { if (!sv) return ''; const box = sv.closest('.hp-wrap, .chp, .dk-chp2, .dk-hp, .pm-hp, .pty-ring, .pm-card, article') || sv.parentElement; return sv.innerHTML + '|' + (box ? box.textContent.replace(/\s+/g, ' ') : ''); };
  const center = r => [r.left + r.width / 2, r.top + r.height / 2];
  // the same button after a redraw: same kind of button, same data-*, nearest to where the old one was
  const sel = b => 'button' + [...b.attributes].filter(a => /^data-/.test(a.name)).map(a => `[${a.name}="${CSS.escape(a.value)}"]`).join('') + '.' + [...b.classList].filter(c => /^(hpi|dk-hpi|pm-hb)$/.test(c)).join('.');
  const refind = (b, at) => { if (b.isConnected) return b; let best = null, bd = 1e9; document.querySelectorAll(sel(b)).forEach(x => { const r = x.getBoundingClientRect(); if (!r.width) return; const [cx, cy] = center(r), d = Math.hypot(cx - at[0], cy - at[1]); if (d < bd) { bd = d; best = x; } }); return best; };
  let last = null; const RECENT = []; // (one effect per ring at a time, even when a page also flashes it itself)
  const play = (sv, kind) => { const r = sv.getBoundingClientRect(); if (!r.width || !r.height) return; const [cx, cy] = center(r), t = Date.now();
    if (RECENT.some(z => t - z.t < 500 && Math.hypot(z.x - cx, z.y - cy) < 6)) return; RECENT.push({ t, x: cx, y: cy }); while (RECENT.length > 12) RECENT.shift();
    const C = (2 * Math.PI * 52).toFixed(1), o = document.createElement('div'); o.className = 'pg-hpfx ' + kind + (CALM ? ' calm' : ''); o.setAttribute('aria-hidden', 'true');
    o.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
    o.innerHTML = `<svg viewBox="0 0 120 120"><circle class="g" cx="60" cy="60" r="44"/><circle class="a" cx="60" cy="60" r="52" stroke-dasharray="${C}" stroke-dashoffset="${kind === 'heal' ? C : 0}" style="--c:${C}"/><circle class="b" cx="60" cy="60" r="52"/></svg>`;
    document.body.appendChild(o); setTimeout(() => o.remove(), 1100);
    if (kind === 'dmg' && !CALM) { const host = sv.parentElement; if (host) { host.classList.remove('pg-hpshake'); void host.offsetWidth; host.classList.add('pg-hpshake'); setTimeout(() => host.classList.remove('pg-hpshake'), 500); } } };
  // (for a page's own hits, like an attack landing on a creature; a button press is judged by the watch below instead)
  window.pgHpFx = (el, kind) => { if (last && Date.now() - last.t < 900) return; const sv = el && (isRing(el) ? el : [...(el.querySelectorAll ? el.querySelectorAll(RING) : [])].find(isRing)); if (sv && kind) play(sv, kind); };
  // the button itself answers the press: it dips in, and a flash in its own colour spreads out from it (drawn over the page,
  // so it plays out even when the card is redrawn under it)
  const press = (b, kind) => { const r = b.getBoundingClientRect(); if (!r.width) return; const o = document.createElement('div'); o.className = 'pg-hpbtn ' + kind + (CALM ? ' calm' : ''); o.setAttribute('aria-hidden', 'true');
    o.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;border-radius:${getComputedStyle(b).borderRadius || '8px'}`; document.body.appendChild(o); setTimeout(() => o.remove(), 700); };
  const start = e => { const b = e.target && e.target.closest && e.target.closest(BTN); if (!b || b.disabled) return; const kind = kindOf(b), sv = ringFor(b); if (!kind || !sv) return;
    if (last && last.b === b && Date.now() - last.t < 700) return; // (the press and the click that follows it are one press)
    press(b, kind);
    // (a party card sends the change to the player's sheet, so its ring answers the press itself when there's an amount to send)
    if (b.classList.contains('pm-hb')) { const inp = document.getElementById('pmq-' + b.dataset.id), n = Math.abs(Number(String(inp && inp.value || '').trim().replace(/[−–]/g, '-').replace(/^\+/, ''))) || 0; last = { b, t: Date.now() }; if (n >= 1) play(sv, kind); return; }
    const at = center(b.getBoundingClientRect()), before = sig(sv), w = { b, t: Date.now() }; last = w;
    // look again as the page redraws (straight away, or after a box asking how much)
    const look = () => { if (last !== w && Date.now() - w.t > 700) return; const nb = refind(b, at), ns = nb && ringFor(nb); if (ns && sig(ns) !== before) { play(ns, kind); return true; } };
    let n = 0; const tick = () => { if (look() || ++n > 40) return; setTimeout(tick, n < 6 ? 60 : 250); }; requestAnimationFrame(() => setTimeout(tick, 0)); };
  addEventListener('pointerdown', start, true); addEventListener('click', start, true);
  // A sheet's own HP, however it changed — a box asking how much, Uncanny Dodge, a rest, the DM, another device: its ring
  // answers too (a press already answered just above isn't played twice: see RECENT).
  let HPW = null; setInterval(() => { if (window.PG_AS || !window.sheetState) return; let st = null; try { st = window.sheetState(); } catch (e) {} const h = st && st.created && st.hp; if (!h) { HPW = null; return; }
    const v = { id: st.id, cur: Number(h.cur) || 0, temp: Number(h.temp) || 0, max: (Number(h.base) || 0) + (Number(h.adj) || 0) }, o = HPW; HPW = v;
    if (!o || o.id !== v.id || o.max !== v.max) return; // (a level up or a new maximum isn't a hit or a heal)
    const kind = v.cur + v.temp < o.cur + o.temp ? 'dmg' : v.cur > o.cur ? 'heal' : v.temp > o.temp ? 'temp' : ''; if (!kind) return;
    const b = document.querySelector('button.hpi[data-act="dmg"]'), sv = b && b.offsetParent ? ringFor(b) : null; if (sv) setTimeout(() => play(sv, kind), 30); }, 150);
  const st = document.createElement('style'); st.id = 'pg-hpfx-css'; st.textContent = `
.pg-hpfx { position: fixed; z-index: 2147483000; pointer-events: none; }
.pg-hpfx svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; transform: rotate(-90deg); }
.pg-hpfx circle { fill: none; }
.pg-hpfx .g { stroke: none; opacity: 0; }
.pg-hpfx.dmg .g { fill: rgba(224,85,63,.28); animation: pgHpGlow .55s ease-out both; }
.pg-hpfx.dmg .a { stroke: #ff6a4d; stroke-width: 10; opacity: 0; filter: drop-shadow(0 0 6px rgba(255,90,60,.8)); transform-origin: 60px 60px; animation: pgHpBurst .6s cubic-bezier(.2,.7,.3,1) both; }
.pg-hpfx.dmg .b { stroke: #ff6a4d; stroke-width: 3; opacity: 0; transform-origin: 60px 60px; animation: pgHpRipple .75s .05s ease-out both; }
.pg-hpfx.heal .g { fill: rgba(74,200,120,.22); animation: pgHpGlow .9s .15s ease-out both; }
.pg-hpfx.heal .a { stroke: #5fe08f; stroke-width: 10; stroke-linecap: round; filter: drop-shadow(0 0 6px rgba(80,220,130,.75)); animation: pgHpSweep .85s cubic-bezier(.3,.6,.2,1) both; }
.pg-hpfx.heal .b { stroke: #5fe08f; stroke-width: 3; opacity: 0; transform-origin: 60px 60px; animation: pgHpRipple .7s .55s ease-out both; }
.pg-hpfx.temp .g { fill: rgba(92,200,255,.2); animation: pgHpGlow .8s .2s ease-out both; }
.pg-hpfx.temp .a { stroke: #6fd3ff; stroke-width: 6; opacity: 0; filter: drop-shadow(0 0 7px rgba(92,200,255,.85)); transform-origin: 60px 60px; animation: pgHpShield .8s cubic-bezier(.2,.8,.25,1) both; }
.pg-hpfx.temp .b { stroke: #bfeaff; stroke-width: 2; stroke-dasharray: 6 10; opacity: 0; transform-origin: 60px 60px; animation: pgHpSpin .9s .1s ease-out both; }
.pg-hpfx.calm .a, .pg-hpfx.calm .b { animation: none; opacity: 0; } .pg-hpfx.calm .g { animation-duration: .6s; animation-delay: 0s; }
@keyframes pgHpGlow { 0% { opacity: 0; } 30% { opacity: 1; } 100% { opacity: 0; } }
@keyframes pgHpBurst { 0% { opacity: 1; transform: scale(.96); } 100% { opacity: 0; transform: scale(1.14); } }
@keyframes pgHpRipple { 0% { opacity: .8; transform: scale(1); } 100% { opacity: 0; transform: scale(1.3); } }
@keyframes pgHpSweep { 0% { stroke-dashoffset: var(--c); opacity: 1; } 70% { stroke-dashoffset: 0; opacity: 1; } 100% { stroke-dashoffset: 0; opacity: 0; } }
@keyframes pgHpShield { 0% { opacity: 0; transform: scale(1.3); } 45% { opacity: 1; transform: scale(1); } 100% { opacity: 0; transform: scale(1); } }
@keyframes pgHpSpin { 0% { opacity: 0; transform: scale(1.12) rotate(-40deg); } 40% { opacity: .9; } 100% { opacity: 0; transform: scale(1.12) rotate(60deg); } }
button.hpi:active, button.dk-hpi:active, button.pm-hb:active { transform: scale(.92); transition: transform .06s; }
button.hpi, button.dk-hpi, button.pm-hb { transition: transform .18s cubic-bezier(.3,1.6,.5,1); }
.pg-hpbtn { position: fixed; z-index: 2147483000; pointer-events: none; --k: 255,106,77; box-shadow: 0 0 0 0 rgba(var(--k),.7), inset 0 0 0 2px rgba(var(--k),.9); background: rgba(var(--k),.28); animation: pgHpBtn .6s cubic-bezier(.2,.7,.3,1) both; }
.pg-hpbtn.heal { --k: 95,224,143; } .pg-hpbtn.temp { --k: 111,211,255; }
.pg-hpbtn.calm { animation: pgHpBtnCalm .45s ease-out both; }
@keyframes pgHpBtn { 0% { opacity: 1; transform: scale(.94); } 35% { opacity: 1; transform: scale(1); box-shadow: 0 0 0 4px rgba(var(--k),.35), inset 0 0 0 2px rgba(var(--k),.9); } 100% { opacity: 0; transform: scale(1.06); box-shadow: 0 0 0 12px rgba(var(--k),0), inset 0 0 0 2px rgba(var(--k),0); } }
@keyframes pgHpBtnCalm { 0% { opacity: 1; } 100% { opacity: 0; } }
.pg-hpshake { animation: pgHpShake .42s ease both; }
@keyframes pgHpShake { 0%, 100% { transform: translateX(0); } 20% { transform: translateX(-3px) rotate(-1deg); } 40% { transform: translateX(3px) rotate(1deg); } 60% { transform: translateX(-2px); } 80% { transform: translateX(1px); } }`;
  (document.head || document.documentElement).appendChild(st); })();
// Buttons act on the press (registered first so the release that follows is dropped before anything else sees it)
(() => { if (window.__pgPress) return; window.__pgPress = 1;
  const SEL = 'button, [role="button"], [role="tab"], [role="menuitem"], [role="option"], summary, input[type="button"], input[type="submit"], input[type="reset"]';
  const SKIP = '[disabled], [aria-disabled="true"], [draggable="true"], [data-press="up"], .hr-grip, .dk-tsgrip, .nw-grip, .idrag, .sdrag, .bdrag, .gdrag, .cgdrag, [data-mgrip], [data-mresize], [data-handle], [contenteditable="true"] *';
  let ptr = 'mouse', eat = null;
  window.__pgEating = () => !!eat;
  addEventListener('pointerdown', e => { ptr = e.pointerType || 'mouse'; }, true);
  addEventListener('mousedown', e => {
    if (e.button !== 0 || e.ctrlKey || e.shiftKey || e.metaKey || e.altKey || e.defaultPrevented || ptr !== 'mouse' || (e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents)) return;
    const b = e.target.closest && e.target.closest(SEL); if (!b || b.matches(SKIP) || b.closest('[disabled], [draggable="true"]')) return;
    eat = { t: Date.now() }; const was = document.activeElement;
    b.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, composed: true, view: window, detail: 1, clientX: e.clientX, clientY: e.clientY, screenX: e.screenX, screenY: e.screenY, button: 0 }));
    // The browser then focuses the button the usual mouse way (no keyboard focus ring), unless the click put focus
    // somewhere on purpose (a box that opened, say), which is kept.
    const now = document.activeElement; if (now !== was && now !== b && now !== document.body) e.preventDefault();
  }); // (on the window, after the page's own mousedown handlers have run)
  // the release's click comes straight after the mouseup, so it's only dropped then
  addEventListener('mouseup', e => { if (eat && e.button === 0) { const it = eat; setTimeout(() => { if (eat === it) eat = null; }, 0); } }, true);
  // (a click from the keyboard (detail 0) is never one to drop, and a press whose release never came - another tab or a
  // dialog took it - is forgotten when the page loses focus, so it can't swallow some later click)
  addEventListener('click', e => { if (!eat || !e.isTrusted || e.button !== 0 || e.detail === 0 || Date.now() - eat.t > 10000) { if (eat && e.isTrusted && e.detail !== 0) eat = null; return; } eat = null; e.preventDefault(); e.stopImmediatePropagation(); }, true);
  addEventListener('blur', () => { eat = null; }); document.addEventListener('visibilitychange', () => { eat = null; });
})();
const PG_CALM = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } })();
// Leaving a page: the loading screen (dice and all) fades in over it right away, and the next page starts with that same
// screen already showing, so there's no blank gap before the dice appear.
// Who's viewing a public link is listed under a fingerprint of each signed-in viewer's email ("u-" + the start of its
// SHA-256), never the email itself: anyone with the link can read that list. (The database rules check the same thing.)
const pgViewId = async em => { const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(em || '').toLowerCase())));
  return 'u-' + [...h].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 24); };
// A place on this site to go to, or '' if it isn't one (a ?next= or a saved "come back here" can't send anyone elsewhere).
function pgSafePath(v) { try { const u = new URL(String(v || ''), location.origin); return u.origin === location.origin && /^https?:$/.test(u.protocol) ? u.pathname + u.search + u.hash : ''; } catch (e) { return ''; } }
function pgGo(url, replace) { try { sessionStorage.setItem('pg-nav', String(Date.now())); } catch (e) {} /* (moving to another page of the site isn't going offline) */ const go = () => { if (url == null) location.reload(); else if (replace) location.replace(url); else location.href = url; };
  if (PG_CALM) return go(); try { sessionStorage.setItem('pg-nav', String(Date.now())); } catch (e) {}
  // The logo you clicked keeps its hover look while the page fades out (the loading screen coming in over it would
  // otherwise take the hover away and it would shrink back as you leave)
  try { const h = [...document.querySelectorAll(':hover')].pop(), pl = h && h.closest('.pg-publogo'), L = [];
    if (pl) L.push(...pl.querySelectorAll('.hub-logo')); else for (let e = h && h.closest('.hub-logo, .dk-brand'); e; e = e.parentElement && e.parentElement.closest('.hub-logo, .dk-brand')) L.push(e);
    const cs = L.map(e => getComputedStyle(e)).map(c => [c.transform, c.filter]); // (read them all before freezing any)
    L.forEach((e, i) => { e.style.setProperty('transition', 'none', 'important'); e.style.setProperty('transform', cs[i][0], 'important'); e.style.setProperty('filter', cs[i][1], 'important'); }); } catch (e) {}
  // Already on a loading screen (e.g. finishing a sign-in link): keep it up and go straight on, so it doesn't fade out
  // and back in. The sign-in card counts as a page: the loading screen fades in over it, like leaving any page.
  const cur = document.getElementById('pg-load'), onCard = cur && cur.querySelector('.pg-signin, .pg-msg');
  if (cur && !onCard && !cur.classList.contains('pg-leave')) { try { if (cur.querySelector(':scope > .pg-bgd')) sessionStorage.setItem('pg-bgd', String(Date.now())); else sessionStorage.removeItem('pg-bgd'); } catch (x) {} go(); return; }
  if (cur && cur.classList.contains('pg-leave')) return; // already on the way out
  // A page with the drifting dice: the page fades away first and leaves the dice where they are, then the loading
  // screen's background comes in underneath its own copy of them (in step, so they never move or flicker)
  if (window.PG_LOAD_HTML && !onCard && !cur && document.querySelector('body > .pg-bgd, #pg-load:not(.pg-leave) > .pg-bgd') && window.pgBgdMake && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    try { sessionStorage.setItem('pg-bgd', String(Date.now())); } catch (x) {}
    const de = document.documentElement; de.classList.add('pg-dk-fade', 'pg-dk-hide');
    setTimeout(() => { const t = document.createElement('div'); t.innerHTML = window.PG_LOAD_HTML; const el = t.firstElementChild; el.classList.add('pg-leave', 'pg-leave-dk'); el.style.zIndex = '10000'; el.style.animation = 'none';
      document.body.appendChild(el); const bg = document.createElement('div'); bg.className = 'pg-ld-bg'; bg.style.background = getComputedStyle(el).background; el.style.background = 'transparent';
      el.prepend(pgBgdMake()); el.prepend(bg); de.classList.add('pg-dk-solo', 'pg-dk-solo-ld'); }, 300);
    setTimeout(go, 560); return; }
  if (window.PG_LOAD_HTML && (!cur || onCard)) { const t = document.createElement('div'); t.innerHTML = window.PG_LOAD_HTML; const el = t.firstElementChild; el.classList.add('pg-leave'); el.style.zIndex = '10000'; document.body.appendChild(el);
    // (this page's drifting dice come along onto it, in step, and the next page carries them on if it has them too)
    // (every loading screen has the drifting dice: coming from a page without them, they fade in with the screen)
    el.querySelectorAll('.pg-bgd').forEach(x => x.remove()); if (window.pgBgdMake) { el.prepend(pgBgdMake()); try { sessionStorage.setItem('pg-bgd', String(Date.now())); } catch (x) {} }
    // the die stays still at rest while this page is left, and starts rolling on the next page (no jump between the two)
    setTimeout(go, 260); return; }
  document.documentElement.classList.add('pg-leaving'); setTimeout(go, 280); }
addEventListener('pageshow', e => { if (e.persisted) { document.querySelectorAll('#pg-load.pg-leave').forEach(x => x.remove()); document.documentElement.classList.remove('pg-dk-hide', 'pg-dk-fade', 'pg-dk-solo', 'pg-dk-solo-ld'); } });
window.pgGo = pgGo;
// ================= Light / dark =================
// Follows the device until someone picks one with the sun/moon button in the lobby; the pick is kept on this device.
const pgDark = () => { const t = document.documentElement.getAttribute('data-pgtheme'); if (t) return t === 'dark'; return true; };
const PG_SUN = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></svg>';
const PG_MOON = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
const themeLabel = () => pgDark() ? 'Switch to light mode' : 'Switch to dark mode';
function themeBtnHTML() { return `<button class="hub-theme" id="hub-theme" title="${themeLabel()}" aria-label="${themeLabel()}">${pgDark() ? PG_SUN : PG_MOON}</button>`; }
// ----- The invite panel as a picture (1200×630), for the preview card when an invite link is pasted in Discord,
// iMessage and the like. Drawn here when the DM makes or updates a link and kept (public) in invcard/<code>, where the
// small Cloudflare worker that answers invite links reads it. -----
async function pgInviteImage(p) {
  const W = 1200, H = 630, Z = window.PG_INV_Z || 2, c = document.createElement('canvas'); c.width = W * Z; c.height = H * Z; const g = c.getContext('2d'); g.scale(Z, Z); g.imageSmoothingQuality = 'high';
  const n = (p.chars || []).length || Number(p.n) || 0, dm = p.dmName || p.dm || '';
  const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  // night sky
  let bg = g.createRadialGradient(W / 2, H * .3, 40, W / 2, H * .45, W * .75); bg.addColorStop(0, '#26324b'); bg.addColorStop(.55, '#141b2b'); bg.addColorStop(1, '#0a0e17'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  [[.08, .2], [.9, .16], [.94, .72], [.05, .8], [.2, .92], [.78, .9], [.15, .45], [.86, .42]].forEach(([x, y], i) => { g.fillStyle = i % 2 ? 'rgba(255,255,255,.35)' : 'rgba(231,196,110,.5)'; g.beginPath(); g.arc(x * W, y * H, i % 3 ? 1.4 : 2, 0, 7); g.fill(); });
  // the card
  const cx = 150, cy = 46, cw = 900, ch = 568; g.save(); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 50; g.shadowOffsetY = 18; rr(cx, cy, cw, ch, 30);
  const cg = g.createLinearGradient(0, cy, 0, cy + ch); cg.addColorStop(0, '#1e2739'); cg.addColorStop(1, '#161d2c'); g.fillStyle = cg; g.fill(); g.restore();
  g.save(); rr(cx, cy, cw, ch, 30); g.clip(); const gl = g.createRadialGradient(W / 2, cy + 40, 10, W / 2, cy + 40, 300); gl.addColorStop(0, 'rgba(231,176,72,.38)'); gl.addColorStop(1, 'rgba(231,176,72,0)'); g.fillStyle = gl; g.fillRect(cx, cy, cw, 340); g.restore();
  rr(cx, cy, cw, ch, 30); g.lineWidth = 2.5; g.strokeStyle = '#c9962b'; g.stroke();
  // the Adventurer's Tome badge sitting on the card's top edge
  { g.font = '700 26px Georgia, "Times New Roman", serif'; const bt = 'Adventurer’s Tome', bw = g.measureText(bt).width + 44 + 12 + 38, bh = 54, bx = W / 2 - bw / 2, by = cy - bh / 2;
    rr(bx, by, bw, bh, bh / 2); g.fillStyle = '#0f1420'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#c9962b'; g.stroke();
    let ix = bx + 14; try { const d = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = (window.PG_DICE_SRC || '/dice-clear.png'); }); g.imageSmoothingQuality = 'high'; g.drawImage(d, ix, by + 5, 44, 44); ix += 44 + 12; } catch (e) { ix += 10; }
    g.fillStyle = '#e7c46e'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(bt, ix, by + bh / 2 + 1); g.textBaseline = 'alphabetic'; }
  // the party's seal
  const sx = W / 2, sy = cy + 114, sr = 72;
  // the ring around a party's own picture takes the picture's colour (gold around the placeholder icon)
  const ring = (col = '#c9962b') => { g.save(); g.shadowColor = col + '8c'; g.shadowBlur = 30; g.beginPath(); g.arc(sx, sy, sr + 6, 0, 7); g.fillStyle = col; g.fill(); g.restore(); g.beginPath(); g.arc(sx, sy, sr, 0, 7); g.fillStyle = '#121826'; g.fill(); };
  if (!p.pic) ring();
  let drew = false; if (p.pic) { try { const load = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
    const im = await load(p.pic); let src = [im, 0, 0, im.width, im.height];
    // The saved party picture is small (256px), so on this browser use the full-size original it was cropped from, if it's
    // still kept here and still the same picture (another manager may have changed it since).
    try { const rec = p.id && await pgKeepGet('party:' + p.id); if (rec && rec.blob) { const u = URL.createObjectURL(rec.blob), o = await load(u).finally(() => setTimeout(() => URL.revokeObjectURL(u), 1000));
      const z = Math.max(1, Math.min(4, Number(rec.z) || 1)), m = Math.min(o.width, o.height), sw = m / z, ox = o.width / 2 - (.5 + (Number(rec.nx) || 0)) * m / z, oy = o.height / 2 - (.5 + (Number(rec.ny) || 0)) * m / z;
      const px = (img, a, b, w, h) => { const t = document.createElement('canvas'); t.width = t.height = 12; const x = t.getContext('2d'); x.drawImage(img, a, b, w, h, 0, 0, 12, 12); return x.getImageData(0, 0, 12, 12).data; };
      const A = px(o, ox, oy, sw, sw), B = px(im, 0, 0, im.width, im.height); let d = 0; for (let i = 0; i < A.length; i++) if (i % 4 !== 3) d += Math.abs(A[i] - B[i]);
      if (d / (A.length * .75) < 18) src = [o, ox, oy, sw, sw]; } } catch (e) {}
    ring(pgPicAccentOf(im) || '#c9962b'); g.save(); g.beginPath(); g.arc(sx, sy, sr - 2, 0, 7); g.clip(); g.imageSmoothingQuality = 'high'; const [I, a, b, w, h] = src, k = Math.max((2 * sr) / w, (2 * sr) / h); g.drawImage(I, a, b, w, h, sx - w * k / 2, sy - h * k / 2, w * k, h * k); g.restore(); drew = true; } catch (e) {} }
  if (!drew && p.pic) ring();
  if (!drew) { g.save(); g.translate(sx - 36, sy - 36); g.scale(3, 3); g.strokeStyle = '#e7c46e'; g.lineWidth = 1.6; g.lineCap = 'round'; g.beginPath(); g.arc(9, 8, 3.2, 0, 7); g.stroke(); g.beginPath(); g.arc(16.5, 9, 2.6, 0, 7); g.stroke(); g.beginPath(); g.moveTo(3.5, 19); g.quadraticCurveTo(5, 14, 9, 14); g.quadraticCurveTo(13, 14, 14.5, 19); g.stroke(); g.beginPath(); g.moveTo(14.5, 14.6); g.quadraticCurveTo(19.5, 13, 21, 18.5); g.stroke(); g.restore(); }
  // words
  const fit = (t, font, max) => { g.font = font; let s = t; while (g.measureText(s).width > max && s.length > 3) s = s.slice(0, -2); return s === t ? t : s.trim() + '…'; };
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.fillStyle = '#e7c46e'; g.font = '800 22px system-ui, -apple-system, "Segoe UI", sans-serif'; const kick = 'YOU’RE INVITED TO JOIN'; let x0 = sx - (g.measureText(kick).width + (kick.length - 1) * 5) / 2; g.textAlign = 'left'; for (const ch2 of kick) { g.fillText(ch2, x0, cy + 242); x0 += g.measureText(ch2).width + 5; } g.textAlign = 'center';
  g.fillStyle = '#fff7e6'; g.fillText(fit(p.name || 'a party', '700 64px Georgia, "Times New Roman", serif', cw - 100), sx, cy + 310);
  const meta = [dm ? 'Dungeon Master ' + dm : '', n ? n + ' adventurer' + (n === 1 ? '' : 's') + ' so far' : ''].filter(Boolean).join('   •   ');
  g.fillStyle = '#c6bfae'; g.fillText(fit(meta, '500 26px system-ui, -apple-system, "Segoe UI", sans-serif', cw - 120), sx, cy + 352);
  // divider
  const dy = cy + 384; const ln = (a, b) => { const lg = g.createLinearGradient(a, 0, b, 0); lg.addColorStop(a < sx ? 0 : 1, 'rgba(201,150,43,0)'); lg.addColorStop(a < sx ? 1 : 0, 'rgba(201,150,43,.7)'); g.strokeStyle = lg; g.lineWidth = 1.5; g.beginPath(); g.moveTo(a, dy); g.lineTo(b, dy); g.stroke(); };
  ln(sx - 220, sx - 24); ln(sx + 24, sx + 220); g.fillStyle = '#c9962b'; g.beginPath(); g.moveTo(sx, dy - 7); g.lineTo(sx + 7, dy); g.lineTo(sx, dy + 7); g.lineTo(sx - 7, dy); g.closePath(); g.fill();
  // what being in a party means
  const perks = ['See each other’s HP, AC and conditions, live', 'Hand over items and cast spells on each other', 'Share homebrew items with the whole party', 'Your DM can open every character sheet in the party'];
  g.textAlign = 'left'; g.font = '500 25px system-ui, -apple-system, "Segoe UI", sans-serif'; const px = sx - (Math.max(...perks.map(t => g.measureText(t).width)) + 26) / 2;
  perks.forEach((t, i) => { const y = cy + 426 + i * 38; g.beginPath(); g.arc(px, y - 8, 13, 0, 7); g.fillStyle = 'rgba(201,150,43,.22)'; g.fill(); g.strokeStyle = '#e7c46e'; g.lineWidth = 3; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(px - 6, y - 8); g.lineTo(px - 1.5, y - 3.5); g.lineTo(px + 6.5, y - 13); g.stroke(); g.fillStyle = '#ddd6c6'; g.fillText(t, px + 26, y); });
  return c.toDataURL('image/png');
}
window.pgInviteImage = pgInviteImage;
// Scroll shadows on pick lists: a soft edge at the top / bottom while there's more to scroll to.
// What someone did that brought them online, in plain words ("by opening Hiro's sheet").
// How the Roll20 extension that answered was installed: 'development' (loaded by hand) or 'normal' (from the store).
// 1.4.5+ says so itself. Copies from 1.4.2 on mark the page with their id and "|store" or "|local" (store copies carry an
// update address the hand-loaded ones don't) — readable here in Chrome, Edge, Brave, Opera and Vivaldi. (Firefox copies
// never carry that address, store or not, so there it only counts when the extension says so itself.) '' = can't tell.
// The browser and system, in plain words, for the activity log (e.g. "Safari on an iPad", "Chrome on Windows").
function pgDevName() { const ua = navigator.userAgent || '', t = (navigator.maxTouchPoints || 0) > 1;
  const os = /iPhone/.test(ua) ? 'an iPhone' : /iPad/.test(ua) || (/Macintosh/.test(ua) && t) ? 'an iPad' : /Android/.test(ua) ? (/Mobile/.test(ua) ? 'an Android phone' : 'an Android tablet') : /Windows/.test(ua) ? 'Windows' + (t ? ' (touch screen)' : '') : /Macintosh/.test(ua) ? 'a Mac' : /CrOS/.test(ua) ? 'a Chromebook' : /Linux/.test(ua) ? 'Linux' : 'an unknown system';
  const br = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Firefox\/|FxiOS/.test(ua) ? 'Firefox' : /CriOS/.test(ua) ? 'Chrome' : /EdgiOS/.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'a browser';
  return br + ' on ' + os; }
function pgExtInst(d) { if (d && d.install) return String(d.install).slice(0, 20); if (/Firefox\//.test(navigator.userAgent || '')) return '';
  // (only copies from 1.4.2 on mark the page — an older copy answering alongside a newer one isn't what the mark describes)
  const v = String((d && d.version) || '0').split('.').map(Number); if ((v[0] || 0) * 1e4 + (v[1] || 0) * 100 + (v[2] || 0) < 10402) return '';
  const a = document.documentElement.getAttribute('data-dnd20') || ''; return /\|store$/.test(a) ? 'normal' : /\|local$/.test(a) ? 'development' : ''; }
// Every copy of the extension that answers this page. Copies before 1.4.2 answer even when another copy is installed, so
// someone who added the store version without removing an old hand-loaded one shows up here as two copies.
const PG_EXT = { seen: {} };
const pgExtNum = v => { const a = String(v || '0').split('.').map(Number); return (a[0] || 0) * 1e4 + (a[1] || 0) * 100 + (a[2] || 0); };
function pgExtCopies() { return Object.values(PG_EXT.seen).sort((a, b) => (b.inst === 'normal') - (a.inst === 'normal') || pgExtNum(b.v) - pgExtNum(a.v)); }
addEventListener('message', e => { if (e.source !== window) return; const d = e.data; if (!d || d.__dnd20 !== 'hi' || d.dir !== 'toSheet' || d.version === 'mock') return;
  const v = String(d.version || 'yes').slice(0, 20), inst = pgExtInst(d);
  // (only one store copy can be installed, so a store copy answering with a new version has just updated: forget the old one)
  if (inst === 'normal') Object.keys(PG_EXT.seen).forEach(k => { if (k !== v && PG_EXT.seen[k].inst === 'normal') delete PG_EXT.seen[k]; });
  PG_EXT.seen[v] = { v, inst }; });
function pgOnlineWhy(back, bg) { const p = location.pathname, q = location.search, t = String(document.title || '').replace(/\s*[—-]\s*Adventurer.s Tome\s*$/i, '').trim();
  const what = /^\/(c|character)\/|[?&]c=/.test(p + q) ? (t && !/adventurer/i.test(t) ? t + '’s sheet' : 'a character sheet')
    : /^\/party\/|[?&]party=/.test(p + q) ? (t && t !== 'Party' ? 'the ' + t + ' party page' : 'a party page')
    : /^\/join\//.test(p) ? 'a party invite link' : /admin/.test(p + q) ? 'the admin page' : /^\/view\/|[?&]pv=/.test(p + q) ? 'a shared view-only sheet' : 'the lobby';
  // A tab that's open but not on screen (another tab or app in front, or the window minimised) still counts as online
  if (bg) return 'with ' + what + ' open in a background tab (not on screen)';
  return (back ? 'by coming back to ' : 'by opening ') + what; }
// Skeleton loaders: grey shapes where things are about to appear (instead of the word "Loading…"). Any empty
// <div class="sk-auto" data-k="rows|cards" data-n="5"> on the page is filled in by itself.
const SKEL = {
  rows: n => `<div class="sk-wrap" aria-busy="true" aria-label="Loading">${Array.from({ length: n || 5 }, (_, i) => `<div class="sk-row"><span class="skl sk-c"></span><span class="sk-lines"><span class="skl sk-l1" style="width:${[52, 38, 60, 44, 56, 41][i % 6]}%"></span><span class="skl sk-l2" style="width:${[30, 24, 36, 28, 33, 22][i % 6]}%"></span></span><span class="skl sk-tag"></span></div>`).join('')}</div>`,
  cards: n => `<div class="sk-cards" aria-busy="true" aria-label="Loading">${Array.from({ length: n || 5 }, () => `<div class="sk-card"><div class="sk-row"><span class="skl sk-sq"></span><span class="sk-lines"><span class="skl sk-l1" style="width:55%"></span><span class="skl sk-l2" style="width:35%"></span></span></div><div class="sk-hp"><span class="skl sk-ring"></span><span class="sk-lines"><span class="skl sk-bar"></span><span class="skl sk-bar"></span><span class="skl sk-bar short"></span></span></div><div class="sk-btns"><span class="skl sk-btn"></span><span class="skl sk-btn"></span><span class="skl sk-btn"></span></div></div>`).join('')}</div>` };
// Admin skeletons: the real table (same columns, same headers, same narrow-screen rules) with grey shapes in its cells,
// plus the search and filter row above it, so nothing jumps when the data arrives.
{ const W = [52, 38, 60, 44, 56, 41, 48, 35], w = (i, k) => W[(i + k) % W.length];
  const cell = (t, i) => ({
    who: `<span class="sk-who"><span class="skl sk-c sm"></span><span class="sk-lines"><span class="skl sk-l1" style="width:${w(i, 0) + 30}%"></span><span class="skl sk-l2" style="width:${w(i, 3) + 25}%"></span></span></span>`,
    who1: `<span class="sk-who"><span class="skl sk-c sm"></span><span class="skl sk-l1" style="width:${w(i, 1) + 20}%"></span></span>`,
    ch: `<span class="sk-who"><span class="skl sk-sq sm"></span><span class="sk-lines"><span class="skl sk-l1" style="width:${w(i, 2) + 25}%"></span><span class="skl sk-l2" style="width:${w(i, 4) + 10}%"></span></span></span>`,
    txt: `<span class="skl sk-l1" style="width:${w(i, 5) + 30}%"></span>`,
    txt2: `<span class="sk-lines"><span class="skl sk-l1" style="width:${w(i, 6) + 25}%"></span><span class="skl sk-l2" style="width:${w(i, 2) + 15}%"></span></span>`,
    date: `<span class="skl sk-l1 sk-date"></span>`, date2: `<span class="sk-lines"><span class="skl sk-l1 sk-date"></span><span class="skl sk-l2 sk-date sm"></span></span>`,
    tag: '<span class="skl sk-tag"></span>', btn: '<span class="skl sk-btn1"></span>', btn2: '<span class="skl sk-btn1"></span><span class="skl sk-btn1 ghost"></span>',
    sel: '<span class="skl sk-sel"></span>', dots: '<span class="skl sk-dots"></span>', num: '<span class="skl sk-num"></span>' })[t] || '';
  const table = (cls, cols, n) => `<div class="adm-tw sk-tw" aria-busy="true" aria-label="Loading"><table class="adm-t ${cls}"><thead><tr>${cols.map(c => `<th>${c[0]}</th>`).join('')}</tr></thead><tbody>${Array.from({ length: n }, (_, i) => `<tr>${cols.map(c => `<td${c[2] ? ` class="${c[2]}"` : ''}>${cell(c[1], i)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const filters = pills => `<div class="adm-filters sk-filters"><span class="skl sk-search"></span><span class="skl sk-count"></span>${pills ? `<span class="sk-pills">${'<span class="skl sk-pill"></span>'.repeat(pills)}</span>` : ''}</div>`;
  const stats = n => `<div class="adm-stats sk-stats">${'<div class="adm-stat"><span class="skl sk-l2" style="width:55%"></span><span class="skl sk-big"></span></div>'.repeat(n)}</div>`;
  const T = {
    users: n => table('us-t', [['Name', 'who'], ['Email', 'txt', 'adm-mail'], ['Role', 'tag'], ['Joined', 'date'], ['Last active', 'date'], ['', 'btn'], ['', 'dots']], n || 8),
    chars: n => table('ch-t', [['Character', 'ch'], ['Owner', 'who1'], ['Shared with you', 'sel'], ['Updated', 'date'], ['Created', 'date'], ['', 'dots']], n || 8),
    parties: n => table('pt-t', [['Party', 'ch'], ['DM', 'who1'], ['Characters', 'num'], ['My access', 'sel'], ['Updated', 'date'], ['Created', 'date'], ['', 'dots']], n || 6),
    audit: n => table('au-t2', [['Date', 'date2'], ['Actor', 'who1'], ['Activity', 'txt2'], ['Category', 'tag'], ['', 'btn', 'au-c-x']], n || 9),
    bugs: n => table('bg-t', [['Reported', 'date'], ['From', 'who'], ['Report', 'txt2'], ['Where', 'txt', 'bg-where'], ['Status', 'tag'], ['', 'btn2', 'nt-acts']], n || 5),
    newu: n => table('', [['Name', 'who1'], ['Email', 'txt'], ['Joined', 'date'], ['Characters', 'num']], n || 5),
    notices: n => table('nt-t', [['Sent', 'date'], ['Notice', 'txt2'], ['By', 'who1'], ['Seen', 'num'], ['Status', 'tag'], ['', 'btn2', 'nt-acts']], 4) };
  const lines = n => `<div class="sk-lines sk-para">${Array.from({ length: n }, (_, i) => `<span class="skl sk-l2" style="width:${[92, 86, 64, 78][i % 4]}%"></span>`).join('')}</div>`;
  const box = h => `<span class="skl sk-area" style="height:${h}px"></span>`;
  Object.assign(SKEL, {
    'adm-users': () => filters(3) + T.users(), 'adm-users-t': n => T.users(n),
    'adm-chars': () => filters(3) + T.chars(), 'adm-chars-t': n => T.chars(n),
    'adm-parties': () => filters(0) + T.parties(), 'adm-parties-t': n => T.parties(n),
    'adm-audit': () => filters(3) + T.audit(), 'adm-audit-t': n => T.audit(n),
    'adm-bugs': () => `<div class="adm-filters sk-filters"><span class="skl sk-pill"></span></div>` + T.bugs(), 'adm-bugs-t': n => T.bugs(n),
    'adm-new': () => stats(2) + '<span class="skl sk-h3"></span>' + T.newu() + '<span class="skl sk-h3"></span>' + T.chars(),
    'adm-notice': () => stats(2) + lines(3) + box(150) + '<span class="skl sk-h3"></span>' + T.notices(),
    'adm-welcome': () => stats(2) + lines(2) + box(260) });
  window.pgAdmSkel = tab => 'adm-' + tab; }
window.PG_SKEL = SKEL;
// Admin pages remember their own shape: once a page has really loaded, a copy of its layout with every word and
// picture swapped for a grey shape of the same size is kept on this device, and shown the next time it loads, so the
// skeleton always looks exactly like the page. (No names or text are kept, only sizes.) The first time, or at a very
// different window width, the drawn skeletons above are used.
const SKSNAP = {
  key: k => 'pg-sksnap2-' + k,
  // (only plain placeholder shapes come back: anything that could run something is refused)
  get(k, w) { try { const o = JSON.parse(localStorage.getItem(SKSNAP.key(k)) || 'null'); return o && typeof o.h === 'string' && Math.abs(o.w - w) < 60 && !/<\s*(script|iframe|object|embed|link|meta|base|form|svg|math)\b|\son[a-z]+\s*=|javascript:|url\s*\(/i.test(o.h) ? o.h : ''; } catch (e) { return ''; } },
  clear() { try { Object.keys(localStorage).filter(k => k.startsWith('pg-sksnap2-')).forEach(k => localStorage.removeItem(k)); } catch (e) {} },
  build(live) {
    const out = live.cloneNode(false); out.removeAttribute('id');
    const KEEP_TXT = 'th, h1, h2, h3, .adm-h2, .nt-h, .adm-stat > :first-child';
    const box = (el, cls) => { const r = el.getBoundingClientRect(), cs = getComputedStyle(el), sp = document.createElement('span'); sp.className = 'skl ' + (cls || '');
      Object.assign(sp.style, { display: cs.display === 'block' || cs.display === 'flex' || cs.display === 'grid' ? 'block' : 'inline-block', width: Math.round(r.width) + 'px', height: Math.round(r.height) + 'px', borderRadius: cs.borderRadius, verticalAlign: 'middle', margin: cs.margin, flex: 'none' }); return sp; };
    const walk = (src, dst, keep) => {
      for (const n of src.childNodes) {
        if (n.nodeType === 3) { if (!n.textContent.trim()) { dst.appendChild(document.createTextNode(' ')); continue; }
          if (keep) { dst.appendChild(document.createTextNode(n.textContent)); continue; }
          const rg = document.createRange(); rg.selectNodeContents(n); const rs = [...rg.getClientRects()].filter(r => r.width > 1);
          const lh = parseFloat(getComputedStyle(src).fontSize) || 14;
          rs.forEach((r, i) => { const sp = document.createElement('span'); sp.className = 'skl skt'; Object.assign(sp.style, { width: Math.round(r.width) + 'px', height: Math.round(lh * .72) + 'px' }); if (i) dst.appendChild(document.createElement('br')); dst.appendChild(sp); }); continue; }
        if (n.nodeType !== 1) continue; const el = n, tag = el.tagName;
        if (!el.getClientRects().length || /^(SCRIPT|STYLE|TEMPLATE)$/.test(tag) || el.matches('.adm-mlist, .hc-menu, [hidden]')) continue;
        if (/^(IMG|SVG|CANVAS|VIDEO|IFRAME|INPUT|SELECT|TEXTAREA|BUTTON|PROGRESS)$/i.test(tag) || el.matches('.pg-ava, .adm-tag, .hc-pic, .adm-kebab, .sw, .nw-sw')) { dst.appendChild(box(el, /^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(tag) ? 'skc' : '')); continue; }
        { const r = el.getBoundingClientRect(), cs = getComputedStyle(el); if (!el.children.length && r.width <= 80 && r.height <= 80 && (cs.backgroundImage !== 'none' || !/rgba\(0, 0, 0, 0\)|transparent/.test(cs.backgroundColor))) { dst.appendChild(box(el)); continue; } }
        const c = el.cloneNode(false); c.removeAttribute('id'); c.removeAttribute('href'); c.removeAttribute('title'); c.removeAttribute('draggable'); [...c.attributes].forEach(a => { if (/^(data-|aria-|on|src|srcset|action|formaction|xlink)/.test(a.name) || (a.name === 'style' && /url\s*\(/i.test(a.value))) c.removeAttribute(a.name); });
        if (tag === 'TBODY') { walk({ childNodes: [...el.children].slice(0, 12) }, c, keep); dst.appendChild(c); continue; }
        walk(el, c, keep || el.matches(KEEP_TXT)); dst.appendChild(c);
      } };
    walk(live, out, false); return out.innerHTML;
  },
  watch(k, host) { if (!/^adm-/.test(k) || !host) return; let t = 0; const mo = new MutationObserver(() => { clearTimeout(t); t = setTimeout(take, 700); });
    const take = () => { if (!host.isConnected) return mo.disconnect(); if (host.querySelector('.sk-auto, .sk-wrap, .sk-tw, .sk-snap, .sk-filters')) return;
      mo.disconnect(); try { const h = SKSNAP.build(host); if (h.length < 300000) localStorage.setItem(SKSNAP.key(k), JSON.stringify({ w: Math.round(host.clientWidth), h })); } catch (e) {} };
    mo.observe(host, { childList: true, subtree: true }); setTimeout(() => mo.disconnect(), 20000); }
};
try { Object.keys(localStorage).forEach(k => { if (k.startsWith('pg-sksnap-')) localStorage.removeItem(k); }); } catch (e) {}
function pgSkelFill() { document.querySelectorAll('.sk-auto:empty').forEach(el => { const k = el.dataset.k, host = el.parentElement, snap = /^adm-/.test(k) && host ? SKSNAP.get(k, Number(host.dataset.w) || host.clientWidth) : '';
  el.innerHTML = snap ? `<div class="sk-snap" aria-busy="true" aria-label="Loading">${snap}</div>` : (SKEL[k] || SKEL.rows)(Number(el.dataset.n) || 0); SKSNAP.watch(k, host); }); }
function pgScrollFx() { document.querySelectorAll('.pty-pick').forEach(el => { const t = el.scrollTop > 2, b = el.scrollTop + el.clientHeight < el.scrollHeight - 2; el.classList.toggle('sc-top', t); el.classList.toggle('sc-bot', b); }); }
document.addEventListener('scroll', e => { if (e.target && e.target.classList && e.target.classList.contains('pty-pick')) pgScrollFx(); }, true);
// A party's picture is framed in a colour taken from the picture itself (its strongest colour, brightened or darkened
// enough to show up), the way a character's picture is framed in its sheet's colour. Worked out once per picture.
const PG_PACC = new Map();
function pgPicAccentOf(im) { try { const n = 24, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); g.drawImage(im, 0, 0, n, n);
  const d = g.getImageData(0, 0, n, n).data, bins = Array.from({ length: 12 }, () => ({ w: 0, r: 0, g: 0, b: 0 })); let ar = 0, ag = 0, ab = 0, aw = 0;
  for (let i = 0; i < d.length; i += 4) { const a = d[i + 3] / 255; if (a < .5) continue; const r = d[i], gg = d[i + 1], b = d[i + 2], mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), l = (mx + mn) / 510, sat = mx === mn ? 0 : (mx - mn) / (255 - Math.abs(mx + mn - 255));
    ar += r; ag += gg; ab += b; aw++; if (sat < .25 || l < .12 || l > .92) continue;
    let h = mx === r ? ((gg - b) / (mx - mn)) % 6 : mx === gg ? (b - r) / (mx - mn) + 2 : (r - gg) / (mx - mn) + 4; h = (h * 60 + 360) % 360;
    const bin = bins[Math.floor(h / 30) % 12], w = sat * a * (1 - Math.abs(l - .5)); bin.w += w; bin.r += r * w; bin.g += gg * w; bin.b += b * w; }
  const best = bins.reduce((m, x) => x.w > m.w ? x : m, { w: 0 });
  let [r, gg, b] = best.w > aw * .04 ? [best.r / best.w, best.g / best.w, best.b / best.w] : aw ? [ar / aw, ag / aw, ab / aw] : [201, 150, 43];
  // keep it in a middle lightness so the frame shows on both light and dark pages
  const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), l = (mx + mn) / 510, want = Math.min(.62, Math.max(.45, l)), k = l > 0 ? want / l : 1;
  const mix = v => Math.round(Math.max(0, Math.min(255, k <= 1 ? v * k : v + (255 - v) * (1 - 1 / k))));
  return '#' + [r, gg, b].map(v => mix(v).toString(16).padStart(2, '0')).join(''); } catch (e) { return ''; } }
window.pgPicAccentOf = pgPicAccentOf;
// Phones: one roomy tab button at the bottom (like the character sheet's) that opens every tab upward as big tiles.
// Tap: open; swipe sideways: next / previous; press and hold: slide onto a tile and let go. tabsFn() lists the tabs
// ({ k, b: the real tab button, on, ic, label, badge }); passing null takes the button away.
// A haptic tap. Android: the vibration API. iPhone Safari has none, but flipping a switch-style checkbox gives the phone's
// own system tap (Safari 17.4 and later), so a fresh hidden one is flipped each time.
const pgHaptic = ms => { try { if (navigator.vibrate) { navigator.vibrate(ms || 8); return; } } catch (e) {}
  try { const l = document.createElement('label'), i = document.createElement('input'); l.ariaHidden = 'true'; l.style.display = 'none'; i.type = 'checkbox'; i.setAttribute('switch', ''); l.appendChild(i);
    document.head.appendChild(l); l.click(); document.head.removeChild(l); } catch (e) {} };
const PG_PILL_CHEV = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg>';
let PG_PILL_FN = null, PG_PILL_OWN = '';
function pgPill(tabsFn, own) { PG_PILL_FN = tabsFn; PG_PILL_OWN = tabsFn ? own || 'admin' : ''; let el = document.getElementById('pgpill');
  if (!tabsFn) { if (el) el.remove(); pgPillClose(true); document.documentElement.classList.remove('pgpill-on'); return; }
  document.documentElement.classList.add('pgpill-on');
  if (!el) { el = document.createElement('div'); el.id = 'pgpill'; el.className = 'pgp'; document.body.appendChild(el); pgPillWire(el); }
  const ts = tabsFn(), cur = ts.find(t => t.on) || ts[0]; if (!cur) return; const i = ts.indexOf(cur), other = ts.some(t => t.badge && !t.on);
  el.innerHTML = `<button class="pgp-b${other ? ' unread' : ''}" aria-haspopup="menu" aria-expanded="${!!document.getElementById('pgpmenu')}" aria-label="${escH(cur.label)} — ${i + 1} of ${ts.length}. Choose a tab"><span class="pgp-ic" aria-hidden="true">${cur.ic}</span><span class="pgp-l">${escH(cur.label)}</span><span class="pgp-dots" aria-hidden="true">${ts.map(t => `<i${t.on ? ' class="on"' : ''}></i>`).join('')}</span><span class="pgp-chev">${PG_PILL_CHEV}</span></button>`;
  const m = document.getElementById('pgpmenu'); if (m) pgPillFill(m); }
window.pgPillOwner = () => PG_PILL_OWN;
function pgPillFill(m) { const ts = PG_PILL_FN ? PG_PILL_FN() : [];
  m.querySelector('.pgp-grid').innerHTML = ts.map((t, i) => `<button class="pgp-t${t.on ? ' on' : ''}" role="menuitem" data-pt="${escH(t.k)}" style="--i:${i}"${t.on ? ' aria-current="page"' : ''}><span class="pgp-tic" aria-hidden="true">${t.ic}</span><span class="pgp-tl">${escH(t.label)}</span>${t.badge ? `<span class="pgp-cnt">${escH(t.badge)}</span>` : ''}</button>`).join(''); }
function pgPillGo(k) { const t = (PG_PILL_FN ? PG_PILL_FN() : []).find(x => x.k === k); if (t && !t.on) t.b.click(); }
function pgPillOpen(kb) { if (document.getElementById('pgpmenu')) return pgPillClose();
  const m = document.createElement('div'); m.id = 'pgpmenu'; m.className = 'pgp-menu'; m.innerHTML = '<div class="pgp-back"></div><div class="pgp-card" role="menu" aria-label="Tabs"><div class="pgp-grid"></div>' + (window.PG_HUBU ? `<a class="pgp-lobby" role="menuitem" href="${escH(window.PG_HUBU)}"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>Back to the lobby</a>` : '') + '</div>'; pgPillFill(m);
  { const lb = m.querySelector('.pgp-lobby'); if (lb) lb.addEventListener('click', e => { if (e.ctrlKey || e.metaKey) return; e.preventDefault(); pgPillClose(true); if (typeof pgGo === 'function') pgGo(window.PG_HUBU); else location.href = window.PG_HUBU; }); } document.body.appendChild(m);
  requestAnimationFrame(() => m.classList.add('in')); document.documentElement.classList.add('pgp-open'); const b = document.querySelector('.pgp-b'); if (b) b.setAttribute('aria-expanded', 'true');
  m.querySelector('.pgp-back').onclick = () => pgPillClose();
  m.addEventListener('touchmove', e => { if (!e.target.closest('.pgp-card') && e.cancelable) e.preventDefault(); }, { passive: false });
  m.addEventListener('click', e => { const t = e.target.closest('[data-pt]'); if (!t) return; const k = t.dataset.pt; pgPillClose(); setTimeout(() => pgPillGo(k), 60); });
  m.addEventListener('keydown', e => { if (e.key === 'Escape') { pgPillClose(); const bb = document.querySelector('.pgp-b'); if (bb) bb.focus(); } });
  if (kb) setTimeout(() => { const on = m.querySelector('.pgp-t.on') || m.querySelector('.pgp-t'); if (on) on.focus({ preventScroll: true }); }, 30);
  pgHaptic(8); }
function pgPillClose(now) { const m = document.getElementById('pgpmenu'); document.documentElement.classList.remove('pgp-open'); const b = document.querySelector('.pgp-b'); if (b) b.setAttribute('aria-expanded', 'false'); if (!m) return; if (!now) pgHaptic(8);
  m.id = ''; if (now || PG_CALM) return m.remove(); m.classList.remove('in'); m.classList.add('out'); setTimeout(() => m.remove(), 220); }
function pgPillWire(el) { let st = null; let TAPACT = '', TAPT = 0; // (a tap's open / close waits for its click, or 0.4 s if none comes)
  // iPhone: keep the page from scrolling (and Safari from taking over the long press) while the button is held. (Safari only
  // plays its tap right after a real tap, so on an iPhone the slide itself is silent; Android buzzes all the way.)
  el.addEventListener('touchmove', e => { if (st && e.cancelable) e.preventDefault(); }, { passive: false });
  // Press and hold, then slide sideways: the button steps through the tabs under your finger (like holding the space bar
  // to move the cursor on an iPhone), one tab every 14px; let go to open the one it shows.
  const scrubShow = (b, ts, i) => { const t = ts[i]; if (!t) return; const ic = b.querySelector('.pgp-ic'), l = b.querySelector('.pgp-l'); if (ic) ic.innerHTML = t.ic; if (l) l.textContent = t.label;
    b.querySelectorAll('.pgp-dots i').forEach((d, k) => d.classList.toggle('on', k === i)); };
  const scrubStart = s => { const ts = (PG_PILL_FN ? PG_PILL_FN() : []); s.mode = 'scrub'; s.i0 = Math.max(0, ts.findIndex(t => t.on)); s.si = s.i0; s.x0 = s.lx || 0; s.b.classList.add('scrub'); pgHaptic(12); };
  const scrubMove = (s, dx) => { const ts = (PG_PILL_FN ? PG_PILL_FN() : []); const i = Math.max(0, Math.min(ts.length - 1, s.i0 + Math.round((dx - s.x0) / 14)));
    if (i !== s.si) { s.si = i; scrubShow(s.b, ts, i); pgHaptic(6); } };
  const tileAt = (x, y) => { const t = document.elementFromPoint(x, y); return t && t.closest ? t.closest('#pgpmenu .pgp-t') : null; };
  const hover = t => { document.querySelectorAll('.pgp-t.hov').forEach(x => { if (x !== t) x.classList.remove('hov'); }); if (t && !t.classList.contains('hov')) { t.classList.add('hov'); pgHaptic(6); } };
  el.addEventListener('contextmenu', e => e.preventDefault());
  el.addEventListener('pointerdown', e => { if (!e.isPrimary || !e.target.closest('.pgp-b')) return; const b = e.target.closest('.pgp-b');
    st = { id: e.pointerId, x: e.clientX, y: e.clientY, mode: '', b, wasOpen: !!document.getElementById('pgpmenu') }; try { b.setPointerCapture(e.pointerId); } catch (x) {}
    st.t = setTimeout(() => { if (!st || st.mode) return; scrubStart(st); }, 280); });
  el.addEventListener('pointermove', e => { if (!st || e.pointerId !== st.id) return; const dx = e.clientX - st.x, dy = e.clientY - st.y; if (!st.mode) st.lx = dx; // (where the finger was when the hold kicked in: sliding counts from there)
    if (!st.mode && dy < -18 && Math.abs(dy) > Math.abs(dx)) { st.mode = 'hold'; clearTimeout(st.t); if (!document.getElementById('pgpmenu')) pgPillOpen(); st.b.classList.add('held'); }
    if (!st.mode && Math.abs(dx) > 22) { st.mode = 'none'; clearTimeout(st.t); } // (a quick sideways swipe does nothing: hold first to move through the tabs)
    if (st.mode === 'scrub') scrubMove(st, dx);
    if (st.mode === 'hold') hover(tileAt(e.clientX, e.clientY)); });
  const end = e => { if (!st || e.pointerId !== st.id) return; const s0 = st; st = null; clearTimeout(s0.t); s0.b.style.transform = ''; s0.b.classList.remove('held'); const dx = e.clientX - s0.x;
    if (s0.mode === 'scrub') { s0.b.classList.remove('scrub'); const ts = (PG_PILL_FN ? PG_PILL_FN() : []), n = ts[s0.si]; if (e.type !== 'pointercancel' && n && !n.on) pgPillGo(n.k); else scrubShow(s0.b, ts, ts.findIndex(t => t.on)); return; }
    if (s0.mode === 'none') return;
    if (s0.mode === 'hold') { const t = e.type === 'pointercancel' ? null : tileAt(e.clientX, e.clientY); hover(null); if (t) { const k = t.dataset.pt; pgPillClose(); setTimeout(() => pgPillGo(k), 60); } return; }
    if (e.type !== 'pointercancel') { const act = s0.wasOpen ? 'close' : 'open'; TAPACT = act; clearTimeout(TAPT); TAPT = setTimeout(() => { if (TAPACT === act) { TAPACT = ''; act === 'close' ? pgPillClose() : pgPillOpen(); } }, 400); } };
  el.addEventListener('click', e => { if (!TAPACT || !e.target.closest('.pgp-b')) return; const act = TAPACT; TAPACT = ''; clearTimeout(TAPT); act === 'close' ? pgPillClose() : pgPillOpen(); });
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  el.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('.pgp-b')) { e.preventDefault(); pgPillOpen(true); } }); }
// Phones: tapping the ✕ on a window or card plays the same little close as the tooltip's ✕ — it presses in and turns,
// while its window slips down and fades — then the window closes as usual.
(() => { if (window.__xAnim) return; window.__xAnim = 1; const XSEL = '.dr-x, .rc-x, .pcw-b[data-pcw="x"], .to-c, .mw-x, .dk-mwx, .pcp-x, .bg-vx';
  const phone = () => document.documentElement.classList.contains('mobile') || matchMedia('(hover: none) and (pointer: coarse)').matches;
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest(XSEL); if (!b || b._xgo || !phone() || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    e.preventDefault(); e.stopImmediatePropagation(); if (b.classList.contains('xclosing')) return;
    let w = b.parentElement; while (w && w !== document.body && getComputedStyle(w).position !== 'fixed') w = w.parentElement;
    b.classList.add('xclosing');
    // windows that slide away by themselves (the dice roller, party chat): the ✕ turns while they do
    if (w && w.matches && w.matches('.drwin, .pcwin')) { b._xgo = true; try { b.click(); } finally { b._xgo = false; } setTimeout(() => b.classList.remove('xclosing'), 700); return; }
    if (w && w !== document.body) w.classList.add('xwin-closing');
    setTimeout(() => { b._xgo = true; try { b.click(); } finally { b._xgo = false; } // (the window stays faded through its own closing; a window that's kept for next time gets its look back afterwards)
      setTimeout(() => { b.classList.remove('xclosing'); if (w && w.isConnected) w.classList.remove('xwin-closing'); }, 700); }, 190); }, true); })();
// Pop-ups on a phone scroll rigidly: a drag inside one only ever scrolls the list it's on, and stops dead at its ends
// (no rubber-banding the window, and never scrolling the page underneath).
(function () { if (window.__pgRigid) return; window.__pgRigid = 1;
  const POP = '.hub-modal.on, #modal.open, .modal-bg.open, .pg-out, .ptyask-bg, .wizard.open, .ha-sheet, .pg-crop, #pg-msg, .dk-modal.open, .drwin.phone, .pcwin, .pc-scrim, [role=dialog][aria-modal=true]';
  const can = (el, dx, dy) => { const cs = getComputedStyle(el);
    if (Math.abs(dy) >= Math.abs(dx)) return /(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 1 && (dy > 0 ? el.scrollTop > 0 : el.scrollTop + el.clientHeight < el.scrollHeight - 1);
    return /(auto|scroll)/.test(cs.overflowX) && el.scrollWidth > el.clientWidth + 1 && (dx > 0 ? el.scrollLeft > 0 : el.scrollLeft + el.clientWidth < el.scrollWidth - 1); };
  let x0 = 0, y0 = 0, pop = null;
  document.addEventListener('touchstart', e => { const t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; pop = e.target.closest ? e.target.closest(POP) : null; }, { passive: true, capture: true });
  document.addEventListener('touchmove', e => { if (!pop || !pop.isConnected || !e.cancelable || e.touches.length > 1) return; const t = e.touches[0], dx = t.clientX - x0, dy = t.clientY - y0; if (!dx && !dy) return;
    for (let el = e.target; el && el.nodeType === 1; el = el.parentElement) { if (el.matches('input[type=range], textarea')) return; if (can(el, dx, dy)) return; if (el === pop) break; }
    e.preventDefault(); }, { passive: false, capture: true });
  // A list that coasts into its end on its own (after you've let go) would still stretch past it and spring back: iPhone
  // reports that stretch as scrolling past the end, so it's held at the end instead, and stops dead there.
  document.addEventListener('scroll', e => { const el = e.target; if (!el || el.nodeType !== 1 || !el.closest || !el.closest(POP)) return;
    const my = el.scrollHeight - el.clientHeight, mx = el.scrollWidth - el.clientWidth;
    if (el.scrollTop < 0) el.scrollTop = 0; else if (my > 0 && el.scrollTop > my) el.scrollTop = my;
    if (el.scrollLeft < 0) el.scrollLeft = 0; else if (mx > 0 && el.scrollLeft > mx) el.scrollLeft = mx; }, { capture: true, passive: true });
})();
// Desktop: every pop-up window can be moved by dragging its title (the heading at the top). It opens centred again
// next time.
(() => { if (window.__pgWinDrag) return; window.__pgWinDrag = 1; const WIN = '#modal-body, .hub-modal > .hub-card, .pg-out-card, #pg-msg .pgm-card, .wz-card, .wizard > .wz';
  const HANDLE = '.mw-head, h2, h3, .rl-head, .pw-head, .mhead, .wz-head, .pgm-head';
  const desk = () => !document.documentElement.classList.contains('mobile') && innerWidth > 884 && matchMedia('(pointer: fine)').matches;
  document.addEventListener('pointerdown', e => { if (!desk() || e.button !== 0 || !e.target.closest) return; const w = e.target.closest(WIN); if (!w) return;
    const h = e.target.closest(HANDLE); if (!h || !w.contains(h) || e.target.closest('button, input, select, textarea, a, label, [contenteditable]')) return;
    // only a heading near the top of the window counts as its title bar
    if (h.getBoundingClientRect().top - w.getBoundingClientRect().top > 90) return;
    e.preventDefault(); const m0 = (w.style.translate || '0px 0px').split(' ').map(parseFloat), x0 = e.clientX - (m0[0] || 0), y0 = e.clientY - (m0[1] || 0), r = w.getBoundingClientRect();
    const minX = -(r.left - (m0[0] || 0)) - r.width + 80, maxX = innerWidth - (r.left - (m0[0] || 0)) - 80, minY = -(r.top - (m0[1] || 0)), maxY = innerHeight - (r.top - (m0[1] || 0)) - 48;
    document.body.classList.add('win-dragging'); w.classList.add('win-moving');
    const mv = ev => { const x = Math.max(minX, Math.min(maxX, ev.clientX - x0)), y = Math.max(minY, Math.min(maxY, ev.clientY - y0)); w.style.translate = `${Math.round(x)}px ${Math.round(y)}px`; };
    const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); document.body.classList.remove('win-dragging'); w.classList.remove('win-moving');
      // a click that ends a drag mustn't close the window
      const eat = ev => { ev.stopPropagation(); ev.preventDefault(); }; addEventListener('click', eat, { capture: true, once: true }); setTimeout(() => removeEventListener('click', eat, true), 0); };
    addEventListener('pointermove', mv); addEventListener('pointerup', up); });
  // a window opening again starts back in the middle
  new MutationObserver(ms => ms.forEach(m => { const t = m.target; if (t.classList && (t.classList.contains('open') || t.classList.contains('on'))) t.querySelectorAll(WIN).forEach(w => { w.style.translate = ''; }); else if (t.matches && t.matches(WIN) && m.type === 'childList') t.style.translate = ''; }))
    .observe(document.documentElement, { attributes: true, attributeFilter: ['class'], subtree: true });
})();
// Windows always stay fully on screen: when the browser window shrinks (or a window grows, or one is dropped past an
// edge) it's pushed back in, keeping as much of where you put it as fits. Phones use their own full-width sheets.
(() => { if (window.__pgKeep) return; window.__pgKeep = 1;
  const WINS = '#modal.open #modal-body, .hub-modal.on > .hub-card, .pg-out-card, #pg-msg .pgm-card, .wizard.open .wz-card, #pcwin, #drwin, #towin, #pgturn, .dk .drwin, .dk-modal.open .dk-mcard';
  const M = 6, moving = el => el.matches('.win-moving, .dk-moving, .moving, .dragging, .closing') || document.body.classList.contains('win-dragging');
  const keep = el => { if (!el.offsetParent && getComputedStyle(el).position !== 'fixed') return; const r = el.getBoundingClientRect(); if (!r.width || !r.height || moving(el)) return;
    const W = innerWidth, H = innerHeight; let dx = 0, dy = 0;
    // (one too big for the screen that way is left alone in that direction: it scrolls instead)
    if (r.width <= W - 2 * M) { if (r.right > W - M) dx = W - M - r.right; if (r.left + dx < M) dx = M - r.left; }
    if (r.height <= H - 2 * M) { if (r.bottom > H - M) dy = H - M - r.bottom; if (r.top + dy < M) dy = M - r.top; }
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
    const cs = getComputedStyle(el);
    if (cs.position === 'fixed' && el.style.left && el.style.top && !el.style.translate) { el.style.left = Math.round(parseFloat(cs.left) + dx) + 'px'; el.style.top = Math.round(parseFloat(cs.top) + dy) + 'px'; }
    else { const t = (el.style.translate || '0px 0px').split(' ').map(parseFloat); el.style.translate = `${Math.round((t[0] || 0) + dx)}px ${Math.round((t[1] || 0) + dy)}px`; } };
  const all = () => { if (innerWidth <= 884 || document.documentElement.classList.contains('mobile')) return; document.querySelectorAll(WINS).forEach(el => { try { keep(el); } catch (e) {} }); };
  let raf = 0; const soon = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(all); };
  addEventListener('resize', soon); addEventListener('pointerup', () => setTimeout(all, 30), true); setInterval(all, 700);
  window.pgKeepWindows = all; })();
// Lists that scroll inside a panel or window (the Log, Settings, the turn order, party chat and lists, admin menus) show
// a divider with a soft shadow at an edge when there's more past it.
(() => { if (window.__pgShade) return; window.__pgShade = 1;
  const SEL = '.rl-list, .setx, .to-list, .to-dkl, .ptylog, .ptygive, .ptycast, .ptychat-l, .adm-nav, .pa-body, .au-opts, #tipbox';
  const one = el => { const t = el.scrollTop > 2, b = el.scrollTop + el.clientHeight < el.scrollHeight - 2; if (!el.classList.contains('pg-shade')) { const cs = getComputedStyle(el), g = /flex|grid/.test(cs.display) ? parseFloat(cs.rowGap) || 0 : 0; if (g) el.style.setProperty('--sh-gap', g + 'px'); const pt = parseFloat(cs.paddingTop) || 0, pb = parseFloat(cs.paddingBottom) || 0; if (pt) el.style.setProperty('--sh-pt', pt + 'px'); if (pb) el.style.setProperty('--sh-pb', pb + 'px'); el.classList.add('pg-shade'); } if (el.classList.contains('sc-t') !== t) el.classList.toggle('sc-t', t); if (el.classList.contains('sc-b') !== b) el.classList.toggle('sc-b', b); const can = el.scrollHeight > el.clientHeight + 2; if (el.classList.contains('sc-can') !== can) { el.classList.toggle('sc-can', can); const cs = getComputedStyle(el); el.style.setProperty('--sh-pl', (parseFloat(cs.paddingLeft) || 0) + 'px'); el.style.setProperty('--sh-pr', (parseFloat(cs.paddingRight) || 0) + 'px'); } }; // (classes only touched when they change)
  const all = () => document.querySelectorAll(SEL).forEach(one);
  document.addEventListener('scroll', e => { const el = e.target; if (el && el.matches && el.matches(SEL)) one(el); }, true);
  addEventListener('resize', () => requestAnimationFrame(all)); setInterval(all, 900); })();
// Windows that scroll as a whole (desktop pop-ups, dice rollers): the strip beside the title bar where the scrollbar
// sits is painted like the title bar, and the scrollbar starts under the bar (see .pg-wsb).
(() => { if (window.__pgWsb) return; window.__pgWsb = 1;
  const SEL = '.modal-bg > .modal, .drwin, .hub-modal > .hub-card, .pg-out > .pg-out-card', VARS = ['--wsb-t', '--wsb-h', '--wsb-w', '--wsb-bg', '--wsb-ln'];
  const set = (st, k, v) => { if (st.getPropertyValue(k) !== v) st.setProperty(k, v); };
  const one = el => { const cs = getComputedStyle(el), bl = parseFloat(cs.borderLeftWidth) || 0, br = parseFloat(cs.borderRightWidth) || 0, sbw = el.offsetWidth - el.clientWidth - bl - br;
    const h = sbw > 0 && /auto|scroll/.test(cs.overflowY) ? [...el.querySelectorAll(':scope > .mw-head, :scope > * > .mw-head, :scope > .dr-head')].find(x => x.offsetHeight && getComputedStyle(x).position === 'sticky') : null;
    if (!h) { if (el.classList.contains('pg-wsb')) { el.classList.remove('pg-wsb'); VARS.forEach(k => el.style.removeProperty(k)); } return; }
    const hs = getComputedStyle(h), st = el.style;
    set(st, '--wsb-t', el.clientTop + 'px'); set(st, '--wsb-h', h.offsetHeight + 'px'); set(st, '--wsb-w', (sbw + br) + 'px'); set(st, '--wsb-bg', hs.backgroundColor); set(st, '--wsb-ln', hs.borderBottomColor);
    if (!el.classList.contains('pg-wsb')) el.classList.add('pg-wsb'); };
  const all = () => document.querySelectorAll(SEL).forEach(el => { try { one(el); } catch (e) {} });
  let raf = 0; const soon = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; all(); }); };
  new MutationObserver(soon).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'open'] });
  addEventListener('resize', soon); setInterval(all, 800); })();
// Desktop: the site's pop-ups (lobby, party page, admin) are floating windows like the dice roller and chat: a title bar
// to drag and a ✕, with the page behind still usable.
const pgMwDesk = () => innerWidth > 884 && !document.documentElement.classList.contains('mobile');
// Escape closes the open pop-up window (lobby, party page, admin), the same as its ✕ / Cancel / Done, unless a menu,
// picker or confirmation on top of it took the key first.
document.addEventListener('keydown', e => { if (e.key !== 'Escape' || !e.isTrusted || e.defaultPrevented) return;
  const hm = [...document.querySelectorAll('.hc-menu.on')]; if (hm.length && !document.querySelector('.pg-out')) { hm.forEach(m => m.classList.remove('on')); const d = hm[0].querySelector('.hc-dots'); if (d) d.focus(); return; }
  if (document.querySelector('.pg-out, .au-pop, .hc-menu.on, #pgpmenu, .adm-mlist.on, .adm-mlist.closing, .pp-sug')) return;
  const cards = [...document.querySelectorAll('.hub-modal.on > .hub-card')].filter(c => c.offsetParent); const c = cards[cards.length - 1]; if (!c) return;
  setTimeout(() => { if (!c.isConnected || !c.closest('.hub-modal.on')) return; const x = c.querySelector(':scope > .mw-head .mw-x'); if (x) return x.click();
    const no = c.querySelector('.pg-out-no') || [...c.querySelectorAll('button')].find(b => b.offsetParent && /^(cancel|close|not now|done|no|✕)$/i.test(b.textContent.trim()));
    if (no) no.click(); else c.closest('.hub-modal').classList.remove('on'); }, 0); });
function pgMwDress() { document.documentElement.classList.toggle('pgmw', pgMwDesk()); if (!pgMwDesk()) return;
  document.querySelectorAll('.hub-modal.on > .hub-card, .pg-out > .pg-out-card').forEach(c => { if (c.querySelector(':scope > .mw-head')) return;
    const h = [...c.querySelectorAll('h2, h3')].find(x => x.offsetParent && x.getBoundingClientRect().top - c.getBoundingClientRect().top < 140); const t = h ? h.textContent.trim() : '';
    if (h) h.classList.add('mw-hid'); const bar = document.createElement('div'); bar.className = 'mw-head'; bar.innerHTML = `<b>${escH(t || 'Window')}</b><button class="mw-x" type="button" title="Close" aria-label="Close">✕</button>`;
    bar.querySelector('.mw-x').onclick = () => { const no = c.querySelector('.pg-out-no') || [...c.querySelectorAll('button')].find(b => /^(cancel|close|not now|done|no)$/i.test(b.textContent.trim()));
      if (no) return no.click(); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); const m = c.closest('.hub-modal'); if (m && m.classList.contains('on')) m.classList.remove('on'); };
    c.prepend(bar); });
  // Close / Done buttons that only close the window aren't needed next to the ✕ (it presses them for you)
  document.querySelectorAll('.hub-modal.on > .hub-card, .pg-out > .pg-out-card').forEach(c => { if (!c.querySelector(':scope > .mw-head')) return; c.querySelectorAll('button').forEach(x => { if (!x.closest('.mw-head') && /^(close|done)$/i.test(x.textContent.trim())) x.classList.add('mw-hid'); }); }); }
new MutationObserver(() => { cancelAnimationFrame(pgMwDress.r); pgMwDress.r = requestAnimationFrame(pgMwDress); }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
function pgPartyFrames() { document.querySelectorAll('img.pty-pic, img.pty-admic, .pw-ppic > img, .pj-seal > img, .ptyh-ic.pic > img').forEach(im => {
  const src = im.getAttribute('src') || '', key = src.length + ':' + src.slice(-40), el = im.matches('.pty-pic, .pty-admic') ? im : im.parentElement; if (!src || el.dataset.pacc === key) return; el.dataset.pacc = key;
  const put = col => { if (col) el.style.borderColor = col; };
  if (PG_PACC.has(key)) return put(PG_PACC.get(key));
  const go = () => { const col = pgPicAccentOf(im); PG_PACC.set(key, col); put(col); }; if (im.complete && im.naturalWidth) go(); else im.addEventListener('load', go, { once: true }); }); }
new MutationObserver(() => { pgSkelFill(); pgPartyFrames(); if (PG_PILL_FN && !(PG_PILL_OWN === 'desk' ? document.querySelector('.dk') : document.body.classList.contains('adminbody'))) pgPill(null); cancelAnimationFrame(pgScrollFx.r); pgScrollFx.r = requestAnimationFrame(pgScrollFx); }).observe(document.documentElement, { childList: true, subtree: true });
function wireThemeBtn(root) { const b = root.querySelector('#hub-theme'); if (!b) return;
  // The sun's thin rays look lopsided when the button lands between two screen pixels (it does in some header rows,
  // like an admin's): nudge it onto whole pixels.
  const snap = () => { if (!b.isConnected) return; b.style.translate = ''; const dpr = window.devicePixelRatio || 1, r = b.getBoundingClientRect(), fx = (r.left * dpr) % 1, fy = (r.top * dpr) % 1;
    if (fx || fy) b.style.translate = `${-(fx > .5 ? fx - 1 : fx) / dpr}px ${-(fy > .5 ? fy - 1 : fy) / dpr}px`; };
  requestAnimationFrame(snap); setTimeout(snap, 400); addEventListener('resize', snap);
  b.onclick = () => { const next = pgDark() ? 'light' : 'dark', de = document.documentElement;
    // The whole page cross-fades from one look to the other (where the browser can), so nothing changes colour unevenly.
    const flip = () => { de.setAttribute('data-pgtheme', next); try { localStorage.setItem('pg-theme', next); } catch (e) {}
      b.innerHTML = pgDark() ? PG_SUN : PG_MOON; b.title = themeLabel(); b.setAttribute('aria-label', themeLabel()); };
    const spin = () => { if (b.animate && !PG_CALM && b.firstElementChild) b.firstElementChild.animate([{ transform: 'rotate(-90deg) scale(.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.2,.9,.3,1)' }); };
    // With the cross-fade, the old icon turns away and the new one turns in at the same time (see #hub-theme svg in the CSS).
    if (!PG_CALM && document.startViewTransition) document.startViewTransition(flip); else { flip(); spin(); } }; }
// Small pop-up windows (contact, add to home screen, confirmations) fade out when closed instead of vanishing.
// iPhones only show the pressed look (:active) on pages that listen for touches.
document.addEventListener('touchstart', () => {}, { passive: true });
function pgOutFade(m) { m.remove = () => { if (m._closing) return; m._closing = true;
  if (PG_CALM || !m.isConnected) return Element.prototype.remove.call(m); m.classList.add('closing'); setTimeout(() => Element.prototype.remove.call(m), innerWidth <= 884 ? 240 : 170); }; }
// While the mouse is over a pop-up window, scrolling only moves what's inside it: once a list reaches its end the
// page behind doesn't take over and scroll instead.
const PG_WINS = '.hub-modal.on, #pg-msg, .pg-out, .modal-bg.open';
const pgCanScroll = (el, d, x) => { const cs = getComputedStyle(el), ov = x ? cs.overflowX : cs.overflowY; if (!/auto|scroll|overlay/.test(ov)) return false;
  const pos = x ? el.scrollLeft : el.scrollTop, max = x ? el.scrollWidth - el.clientWidth : el.scrollHeight - el.clientHeight;
  return max > 1 && (d < 0 ? pos > 0 : pos < max - 1); };
addEventListener('wheel', e => { const w = e.target.closest && e.target.closest(PG_WINS); if (!w || e.ctrlKey) return;
  const x = Math.abs(e.deltaX) > Math.abs(e.deltaY), d = x ? e.deltaX : e.deltaY; if (!d) return;
  for (let el = e.target; el && el !== document.body; el = el.parentElement) { if (pgCanScroll(el, d, x)) return; if (el === w) break; }
  e.preventDefault(); }, { passive: false, capture: true });
// Tabs tell each other about signing in, so finishing an emailed link in a new tab signs in the tab you started from.
const PG_BC = (() => { try { return new BroadcastChannel('pg-auth'); } catch (e) { return null; } })();
function pgAuthHandoff() { return new Promise(res => { if (!PG_BC) return res(false); let done = false;
  const fin = v => { if (done) return; done = true; PG_BC.removeEventListener('message', on); res(v); };
  const on = e => { if (e.data && e.data.t === 'ack') fin(true); };
  PG_BC.addEventListener('message', on); PG_BC.postMessage({ t: 'signed-in' }); setTimeout(() => fin(false), 800); }); }
// The lobby's pinned top on a phone: its divider and shadow show once the list has scrolled up under it.
{ let q = 0; const stuck = () => { q = 0; const h = document.body && document.body.classList.contains('hubbody') && !document.body.classList.contains('adminbody') && document.querySelector('.hub-head'); if (h) h.classList.toggle('hd-stuck', (window.scrollY || 0) > 4); };
  const soon = () => { if (!q) q = requestAnimationFrame(stuck); };
  addEventListener('scroll', soon, { passive: true }); addEventListener('resize', soon);
  // (the lobby redraws its top now and then; keep the state when it does — at most once a frame)
  new MutationObserver(soon).observe(document.documentElement, { childList: true, subtree: true }); }
// ================= Add to home screen =================
// Android browsers offer their own install prompt, which is caught here so a button can open it later. iPhones have no
// such prompt, so there the button shows the steps instead. Nothing shows once the site is running as an installed app.
let PG_INSTALL = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); PG_INSTALL = e; document.querySelectorAll('.pg-a2hs').forEach(x => x.hidden = false); });
addEventListener('appinstalled', () => { PG_INSTALL = null; try { localStorage.setItem('pg-installed', '1'); } catch (e) {} document.querySelectorAll('.pg-a2hs').forEach(x => x.remove()); });
const pgStandalone = () => { try { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; /* (not 'fullscreen': that's also true for a browser window someone made full screen with F11) */ } catch (e) { return false; } };
const pgIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const pgMobile = () => pgIOS() || /Android|Mobile/i.test(navigator.userAgent);
function a2hsHTML() { if (pgStandalone() || !pgMobile()) return '';
  return `<p class="pg-a2hs"><a href="#a2hs"><small class="pg-a2hs-why">Adventurer’s Tome is made to be used as an app from your home screen. It isn’t designed for a regular mobile browser, where some things won’t fit or work as well.<br>However, you can still use it in your browser.</small><span class="pg-a2hs-go"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M12 8v6M9 11h6"/></svg>Add to home screen</span></a></p>`; }
function wireA2HS(root) { const el = root && root.querySelector('.pg-a2hs'); if (!el) return;
  // Already installed (Android can tell from the browser): don't offer it again.
  try { if (navigator.getInstalledRelatedApps) navigator.getInstalledRelatedApps().then(l => { if (l && l.length) el.remove(); }).catch(() => {}); } catch (e) {}
  el.querySelector('a').onclick = async e => { e.preventDefault();
    if (PG_INSTALL) { const p = PG_INSTALL; PG_INSTALL = null; try { p.prompt(); const r = await p.userChoice; if (r && r.outcome === 'accepted') el.remove(); } catch (x) {} return; }
    a2hsSteps(); }; }
function a2hsSteps() {
  const share = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-3px"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>';
  const dots = '<svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" style="vertical-align:-3px"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>';
  const steps = pgIOS() ? [`Tap the <b>Share</b> button ${share} in your browser's toolbar.`, 'Scroll down and tap <b>Add to Home Screen</b>.', 'Tap <b>Add</b>.']
    : [`Open your browser's menu ${dots}.`, 'Tap <b>Add to Home screen</b> or <b>Install app</b>.', 'Tap <b>Add</b> or <b>Install</b>.'];
  const m = document.createElement('div'); m.className = 'pg-out'; pgOutFade(m);
  m.innerHTML = `<div class="pg-out-card pg-a2hs-card" role="dialog" aria-modal="true" aria-labelledby="pg-a2-h"><h2 id="pg-a2-h">Add to home screen</h2><p>Open Adventurer’s Tome like an app, full screen, from your home screen.</p><ol>${steps.map(s => `<li>${s}</li>`).join('')}</ol><div class="pg-out-row"><button class="pg-out-no">Got it</button></div></div>`;
  const close = () => { m.remove(); document.removeEventListener('keydown', key); }, key = e => { if (e.key === 'Escape') close(); };
  m.onclick = e => { if (e.target === m) close(); }; m.querySelector('.pg-out-no').onclick = close; document.addEventListener('keydown', key); document.body.appendChild(m); }
  // On a computer the sheet's own scrollbar is swapped for a slim one in the sheet's accent colour: drag it, click the
// track to jump a page, or just scroll as usual. It hides when there's nothing to scroll.
function sheetScrollbar() {
  document.documentElement.classList.add('pg-sbon');
  const sb = document.createElement('div'); sb.className = 'pg-sb'; sb.hidden = true; sb.innerHTML = '<div class="pg-sb-th"></div>'; document.body.appendChild(sb); const th = sb.firstElementChild;
  const de = document.documentElement;
  // What scrolls: the page, or the character wizard while it's open (it scrolls on its own, over the page).
  const S = () => { const w = document.querySelector('#wizard.open'); if (w) return { y: w.scrollTop, vis: w.clientHeight, all: w.scrollHeight, to: y => { w.scrollTop = y; }, by: o => w.scrollBy(o) };
    return { y: scrollY, vis: innerHeight, all: de.scrollHeight, to: y => scrollTo(0, y), by: o => scrollBy(o) }; };
  const paint = () => { const g = S(), max = g.all - g.vis; if (max < 2 || document.querySelector('#modal.open')) { sb.hidden = true; return; } sb.hidden = false;
    const H = sb.clientHeight, h = Math.max(36, H * g.vis / g.all); th.style.height = h + 'px'; th.style.transform = `translateY(${(H - h) * (g.y / max)}px)`; };
  // (page changes are batched to once a frame, so a big change doesn't make the browser lay the page out over and over)
  let PR = 0; const later = () => { if (!PR) PR = requestAnimationFrame(() => { PR = 0; paint(); }); };
  document.addEventListener('scroll', paint, { passive: true, capture: true }); addEventListener('resize', later); new ResizeObserver(later).observe(document.body);
  new MutationObserver(later).observe(document.body, { attributes: true, childList: true, subtree: true, attributeFilter: ['class'] }); setTimeout(paint, 100);
  th.addEventListener('pointerdown', e => { e.preventDefault(); th.classList.add('drag'); th.setPointerCapture(e.pointerId);
    const g = S(), y0 = e.clientY, s0 = g.y, k = (g.all - g.vis) / Math.max(1, sb.clientHeight - th.offsetHeight);
    const mv = ev => g.to(s0 + (ev.clientY - y0) * k), up = () => { th.classList.remove('drag'); th.removeEventListener('pointermove', mv); th.removeEventListener('pointerup', up); th.removeEventListener('pointercancel', up); };
    th.addEventListener('pointermove', mv); th.addEventListener('pointerup', up); th.addEventListener('pointercancel', up); });
  sb.addEventListener('pointerdown', e => { if (e.target !== sb) return; const g = S(); g.by({ top: (e.clientY < th.getBoundingClientRect().top ? -1 : 1) * g.vis * .85, behavior: 'smooth' }); });
}
{
  // Windows and menus fade out instead of vanishing: when one loses its "open" class it keeps showing (as .closing,
  // not clickable) just long enough to fade, and opening it again cancels that.
  // (admin ⋯ menus fade their own floating list, so they aren't in here)
  const W = [['.hub-modal', 'on'], ['.hc-menu', 'on']];
  const match = el => W.find(([sel]) => el.matches && el.matches(sel));
  new MutationObserver(ms => ms.forEach(m => { const el = m.target, w = match(el); if (!w) return; const cls = w[1], was = (' ' + (m.oldValue || '') + ' ').includes(' ' + cls + ' '), now = el.classList.contains(cls);
    if (now) { if (!was && el.classList.contains('closing')) { clearTimeout(el._fc); el.classList.remove('closing'); } return; }
    if (el._nofade) { el._nofade = 0; return; }
    // a menu opened at the pointer (right-click) fades out where it is, instead of jumping back to its ⋯ button first
    if (was && !now && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) { const pt = / pt /.test(' ' + (m.oldValue || '') + ' ') && !el.classList.contains('pt'); if (pt) el.classList.add('pt');
      el.classList.add('closing'); clearTimeout(el._fc); el._fc = setTimeout(() => { el.classList.remove('closing'); if (pt && !el.classList.contains('on')) el.classList.remove('pt'); }, innerWidth <= 884 ? 240 : 190); } }))
    .observe(document.documentElement, { attributes: true, attributeFilter: ['class'], attributeOldValue: true, subtree: true });
}
// No coloured browser bar anywhere: the page itself shows at the very top (behind the clock on phones) and scrolls under it.
document.querySelectorAll('meta[name="theme-color"]').forEach(m => m.remove()); window.pgTheme = () => {};
// Safari still draws its own bar behind the clock, filled with the page's background colour: on a sheet that's the
// header's colour, so at the top of the page the bar and the header are one.
{ const de = document.documentElement; let last = ''; const tint = () => { const bn = document.querySelector('header.banner'), v = bn ? getComputedStyle(de).getPropertyValue('--navy').trim() : '';
    const c = document.getElementById('pg-load') && !window.PG_TINT_NOW ? '' : v; if (c !== last) { last = c; de.style.backgroundColor = c; } };
  setInterval(tint, 800); addEventListener('load', tint); window.pgTheme = () => { window.PG_TINT_NOW = true; tint(); }; }
// Phones in the browser: a thin divider with a soft shadow along the bottom of Safari's bar, once the page scrolls under it.
{ let ln = null; const edge = () => { const de = document.documentElement, on = de.classList.contains('mobile') && !de.classList.contains('pg-standalone') && !!document.querySelector('header.banner');
    if (on && !ln) { ln = document.createElement('div'); ln.className = 'pg-topedge'; ln.setAttribute('aria-hidden', 'true'); document.body.appendChild(ln); }
    if (ln) ln.classList.toggle('on', on && scrollY > 6); };
  addEventListener('scroll', edge, { passive: true }); setInterval(edge, 1000); }
let PG_RA = null; // the last "refresh their page" request seen; a new one while this page is open reloads it
// The site owner, by their sign-in account id (not their email, so no personal info is in the code).
const OWNER_UID = 'Ns3qDtOrAcNcJkZKHemhBedz9oA2';
// Switching between the live site and the test site, on the same page (the site's creator on the live site; anyone on the test site)
const PG_SITES = { live: 'https://adventurers-tome.web.app', test: 'https://adventurers-tome-test-e4666.web.app' };
const pgOtherSite = () => { const to = window.PG_TEST ? 'live' : 'test'; return { label: to === 'live' ? 'Live site' : 'Test site', url: PG_SITES[to] + location.pathname + location.search + location.hash }; };
const PG_SITE_IC = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 3l4 4-4 4"/><path d="M21 7H9"/><path d="M7 21l-4-4 4-4"/><path d="M3 17h12"/></svg>';
// A character with no owner: it belongs to nobody, so it's in no one's lobby; only admins see it (Admin → Characters).
const NOBODY = 'unowned';
// Every character lives in one library; the hub shows each person their own and the ones shared with them.
const DEFAULT_G = 'WLdUj_I3XrA_9VIP';
// Clean addresses everywhere except the github.io backup (which can't serve made-up paths).
const PRETTY = !/github\.io$/.test(location.hostname) && !window.PG_LEGACY;
const LEG = location.pathname.replace(/[^/]*$/, '');
// Addresses that belong to the site itself, never to a character.
// Opened from a home-screen icon: the address is left exactly as saved — changing it can step outside what the phone
// counts as "the app" and bring the browser's toolbar back.
const STANDALONE = (() => { try { return navigator.standalone === true || matchMedia('(display-mode: standalone)').matches; } catch (e) { return false; } })();
try { if (STANDALONE) document.documentElement.classList.add('pg-standalone'); } catch (e) {}
const RESERVED = new Set(['desk', 'party', 'join', 'parties', 'shared', 'login', 'new', 'create', 'character', 'admin', 'c', 'a', 'icons', 'icon', 'index', 'index-html', 'version-json', 'users', 'help', 'settings']);
const slugify = s => String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
const enc = encodeURIComponent;
// A party's address carries its name: /party/shattered-skies (its id still works too).
const partySlug = n => { const x = slugify(n); return x && x !== 'new' ? x : x ? x + '-party' : ''; };
// What a party card shows, read live from a character's saved sheet. HP, temp HP, conditions and exhaustion come from
// the saved character itself (always current, even from an older copy of the site); the rest (max HP, AC, speed…)
// from the summary the sheet saves with it.
// A character that has never saved its summary (it hasn't been opened since parties came in): work it out from the saved
// character by running the sheet itself in a hidden, sandboxed frame (no storage, nothing saved), once per save.
let PCE = null; const PCE_MEMO = {};
function pcardCompute(str) {
  return new Promise(res => {
    if (!window.PG_ASSETS || !window.PG_ASSETS.blank) return res(null);
    (PCE = PCE || fetch(window.PG_ASSETS.blank).then(r => r.ok ? r.text() : '')).then(tpl => {
      const open = '<script id="sheet-data" type="application/json">', a = tpl.indexOf(open), b = tpl.indexOf('</' + 'script>', a); if (a < 0 || b < 0) return res(null);
      const tok = Math.random().toString(36).slice(2);
      const shim = '<script>(function(){var m={},ls={getItem:function(k){return Object.prototype.hasOwnProperty.call(m,k)?m[k]:null},setItem:function(k,v){m[k]=String(v)},removeItem:function(k){delete m[k]},key:function(i){return Object.keys(m)[i]||null},clear:function(){m={}},get length(){return Object.keys(m).length}};'
        + 'try{Object.defineProperty(window,"localStorage",{value:ls,configurable:true});Object.defineProperty(window,"sessionStorage",{value:ls,configurable:true});}catch(e){}'
        + 'var n=0,t=setInterval(function(){n++;var c=null;try{c=window.partyCard&&window.partyCard();}catch(e){}if(c||n>100){clearInterval(t);if(c)delete c.hb;parent.postMessage({pce:"' + tok + '",c:c},"*");}},150);})();</' + 'script>';
      let out = tpl.slice(0, a + open.length) + str.replace(/</g, '\\u003c') + tpl.slice(b); const h = out.indexOf('<head>'); out = h >= 0 ? out.slice(0, h + 6) + shim + out.slice(h + 6) : shim + out;
      const f = document.createElement('iframe'); f.setAttribute('sandbox', 'allow-scripts'); f.setAttribute('aria-hidden', 'true'); f.tabIndex = -1;
      Object.assign(f.style, { position: 'fixed', left: '-10000px', top: '0', width: '1200px', height: '800px', border: '0', visibility: 'hidden' });
      let done = false; const fin = c => { if (done) return; done = true; removeEventListener('message', on); f.remove(); res(c || null); };
      const on = e => { if (e.data && e.data.pce === tok) fin(e.data.c); }; addEventListener('message', on); setTimeout(() => fin(null), 20000);
      f.srcdoc = out; document.body.appendChild(f);
    }, () => res(null));
  });
}
const LIVE_LS = id => 'pg-live:' + id;
async function sheetLive(fs, id, d) {
  try { const c = JSON.parse(localStorage.getItem(LIVE_LS(id)) || 'null'); if (c && c.s === Number(d.savedAt) && c.pc) return c.pc; } catch (e) {}
  const pc0 = await sheetLive0(fs, id, d);
  if (pc0) { try { const x = Object.assign({}, pc0); delete x.hb; localStorage.setItem(LIVE_LS(id), JSON.stringify({ s: Number(d.savedAt), pc: x })); } catch (e) {} }
  return pc0;
}
async function sheetLive0(fs, id, d) {
  let pc = {}; try { pc = d.pcard ? JSON.parse(d.pcard) : {}; } catch (e) {}
  let txt = d.data || ''; const n = Number(d.n) || 1;
  for (let k = 1; k < n && txt != null; k++) { try { const p = await fs.collection('sheets').doc(id + '_p' + k).get(); const pd = p.exists ? p.data() : null; txt = pd && Number(pd.savedAt) === Number(d.savedAt) ? txt + (pd.data || '') : null; } catch (e) { txt = null; } }
  if (txt && !Number(pc.maxhp)) { const k = id + ':' + d.savedAt; PCE_MEMO[k] = PCE_MEMO[k] || pcardCompute(txt); const c = await PCE_MEMO[k]; if (c) pc = Object.assign(c, pc); }
  if (txt) { try { const st = JSON.parse(txt); if (st && st.hp) Object.assign(pc, { name: st.name || pc.name || '', hp: Number(st.hp.cur) || 0, temp: Number(st.hp.temp) || 0, conds: (st.conditions || []).filter(c => c !== 'Concentrating' && c !== 'Dodging'), exh: Number(st.exhaustion) || 0, conc: st.concentration || '' }); } catch (e) {} }
  return Object.keys(pc).length ? Object.assign(pc, { at: Number(d.savedAt) || 0 }) : null;
}
// A character's address: /character/zeebo (older /player/character addresses stay as they were).
const pathURL = pth => !/^[\w-]+(\/[\w-]+)?$/.test(String(pth || '')) ? '' : pth.includes('/') ? '/' + pth : '/character/' + pth; // (only a plain address on this site: a path is written by the character's owner)
const URLS = {
  hub: G => PRETTY ? '/' : LEG + '?g=' + G,
  shared: G => PRETTY ? '/shared' : LEG + '?g=' + G + '&view=shared',
  parties: G => PRETTY ? '/parties' : LEG + '?g=' + G + '&view=parties',
  admin: (G, tab) => PRETTY ? '/admin' + (tab ? '/' + tab : '') : LEG + '?g=' + G + '&admin=1' + (tab ? '&tab=' + tab : ''),
  char: c => PRETTY ? ((c.path && pathURL(c.path)) || '/c/' + c.id) : LEG + '?c=' + c.id,
  byId: id => PRETTY ? '/c/' + id : LEG + '?c=' + id,
  party: (id, name) => PRETTY ? '/party/' + (id === 'new' ? 'new' : partySlug(name) || id) : LEG + '?party=' + id,
  // invite links go through the invite worker when there is one (it gives the link its party's own preview card)
  join: t => (window.PG_INVITE_BASE ? String(window.PG_INVITE_BASE).replace(/\/+$/, '') + '/' + t : PRETTY ? location.origin + '/join/' + t : location.origin + LEG + '?join=' + t),
  newChar: (G, o, p) => { try { if (o) sessionStorage.setItem('pg-newfor', JSON.stringify({ o, p: p || '' })); else sessionStorage.removeItem('pg-newfor'); } catch (e) {} return PRETTY ? '/create' : LEG + '?new=1&g=' + G; },
};
// Search keys for an account or character: every prefix of each word (and of the whole name / email), so the admin
// pages can find "sam", "o'hara" or "sohara1990@…" with one indexed lookup however many accounts there are.
function searchKeys(...parts) { const out = new Set(); parts.forEach(p => { p = String(p || '').toLowerCase().trim(); if (!p) return;
  new Set([p, ...p.split(/[\s@._'’-]+/)]).forEach(t => { t = t.slice(0, 24); for (let i = 1; i <= t.length; i++) out.add(t.slice(0, i)); }); }); return [...out].slice(0, 400); }
// A person's little picture: their chosen character portrait (or their first character's), else initials on a colour
// picked from their email so the same person always looks the same.
const escH = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const hueOf = t => [...String(t || '?')].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 360, 7);
// first and last initials: "Ada Lovelace" → AL, "Shade of Twilight of the Dark Forest" → SF
// A character's picture frame takes the colour the sheet itself uses (its accent).
const accStyle = c => /^#[0-9a-f]{6}$/i.test((c && c.acc) || '') ? ` style="border-color:${c.acc};--c:${c.acc}"` : '';
const initials = (name, em) => { const w = String(name || em || '?').split(/[\s@._-]+/).filter(x => /[\p{L}\p{N}]/u.test(x)); return w.length ? (w[0][0] + (w.length > 1 ? w[w.length - 1][0] : '')).toUpperCase() : '?'; };
// A person's picture: their initials on a colour (theirs, or one picked from their email), a character portrait, or an
// uploaded image — which, if it has a transparent background, is shown as-is with no circle or border.
// Where people can reach us. A plain mailto link does nothing on a computer with no email app set up, so this opens a
// small box with the address, a copy button, and links to Gmail and the device's email app.
const CONTACT_EMAIL = 'adventurerstome@googlegroups.com', CONTACT = '#contact';
const BUG_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 7.5V6a3 3 0 0 1 6 0v1.5"/><rect x="7" y="7.5" width="10" height="12.5" rx="5"/><path d="M12 11v9M3.5 13H7M17 13h3.5M4.5 8l2.6 1.8M19.5 8l-2.6 1.8M4.5 19.5l2.8-2M19.5 19.5l-2.8-2"/></svg>';
// Crop an uploaded picture before it's used, like Discord's: the image sits behind a circle (or rounded square) window,
// drag to move it, zoom with the slider, the mouse wheel or two fingers, then Apply. Resolves { url, clear } — clear
// when the result has see-through parts (kept as PNG) — or null if cancelled. o: { shape: 'circle'|'square', size, title }.
// o.keep: remember the original (on this device) under that key, so the picture can be re-cropped later (pgRecrop).
const pgIDB = () => new Promise((res, rej) => { const r = indexedDB.open('pg-crop', 1); r.onupgradeneeded = () => r.result.createObjectStore('o'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const pgKeepGet = k => pgIDB().then(db => new Promise(res => { const q = db.transaction('o').objectStore('o').get(k); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); })).catch(() => null);
const pgKeepPut = (k, v) => pgIDB().then(db => { db.transaction('o', 'readwrite').objectStore('o').put(v, k); }).catch(() => {});
// Re-crop a picture that's already in use: from the original it was cut from (when this device has it), starting
// where it was last cropped; otherwise from the picture itself.
function pgRecrop(keep, cur, o = {}) { return pgKeepGet(keep).then(rec => rec && rec.blob ? pgCrop(rec.blob, Object.assign({}, o, { keep, state: rec })) : pgCrop(cur, Object.assign({}, o, { keep }))); }
window.pgRecrop = pgRecrop;
// A picture that's already set: adjust how it's cropped, or pick a new one — laid out like the Upload tab of the lobby's
// picture window (the picture, a box to choose or drop a new image, Adjust crop). o: { title, drop(file) } — drop takes
// an image dragged onto the box (without it, the box only opens the file picker).
function picChoice(cur, adjust, replace, o = {}) {
  const m = document.createElement('div'); m.className = 'pg-out pg-picch'; pgOutFade(m);
  const UP = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></svg>';
  const CROP = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M18 22V8a2 2 0 0 0-2-2H2"/></svg>';
  m.innerHTML = `<div class="pg-out-card pgpc-card" role="dialog" aria-modal="true"><h2>${escH(o.title || 'Picture')}</h2>
    <div class="pgpc-prev"><img src="${escH(cur)}" alt=""></div>
    <button type="button" class="pgpc-drop" data-k="r">${'<span class="pgpc-dz-i">' + UP + '</span>'}<b>Choose a different image</b><small>${o.drop && matchMedia('(pointer: fine)').matches ? 'or drag one here' : 'from this device'}</small></button>
    <p class="pgpc-err" hidden></p>
    <div class="pg-out-row"><button type="button" class="pgpc-adj" data-k="a">${CROP}Adjust crop</button><span class="grow"></span><button type="button" class="pg-out-no" data-k="x">Cancel</button></div></div>`;
  const end = () => m.remove();
  // (only the window's own buttons act: the ✕ the floating-window frame adds presses Cancel)
  m.onclick = e => { const b = e.target.closest('button[data-k]'); if (e.target === m || (b && b.dataset.k === 'x')) { end(); return; } if (!b) return; end(); if (b.dataset.k === 'a') adjust(); else replace(); };
  const dz = m.querySelector('.pgpc-drop'), err = m.querySelector('.pgpc-err');
  if (o.drop) { ['dragenter', 'dragover'].forEach(t => dz.addEventListener(t, e => { e.preventDefault(); dz.classList.add('over'); }));
    ['dragleave', 'drop'].forEach(t => dz.addEventListener(t, () => dz.classList.remove('over')));
    dz.addEventListener('drop', e => { e.preventDefault(); const f = e.dataTransfer && e.dataTransfer.files[0]; if (!f) return;
      if (!/^image\//.test(f.type || 'image/')) { err.textContent = 'That isn’t an image file.'; err.hidden = false; return; } end(); o.drop(f); }); }
  document.body.appendChild(m);
}
window.picChoice = picChoice;
function pgCrop(file, o = {}) {
  return new Promise((done, fail) => {
    const isStr = typeof file === 'string', src = isStr ? file : URL.createObjectURL(file), im = new Image(), rv = () => { if (!isStr) URL.revokeObjectURL(src); };
    im.onerror = () => { rv(); fail(new Error('That file isn’t an image this browser can open.')); };
    im.onload = () => {
      const W = im.naturalWidth || im.width, H = im.naturalHeight || im.height; if (!W || !H) { rv(); return fail(new Error('That image looks empty.')); }
      const S = Math.min(340, innerWidth - 72), Cb = Math.round(S * .86), base = Math.max(Cb / W, Cb / H), round = o.shape === 'circle';
      let z = 1, x = 0, y = 0; if (o.state) { z = Math.max(1, Math.min(4, Number(o.state.z) || 1)); x = (Number(o.state.nx) || 0) * Cb; y = (Number(o.state.ny) || 0) * Cb; }
      const m = document.createElement('div'); m.className = 'pg-out pg-cropw'; pgOutFade(m);
      m.innerHTML = `<div class="pg-out-card pg-crop" role="dialog" aria-modal="true" aria-labelledby="pg-crop-h"><h2 id="pg-crop-h">${escH(o.title || 'Edit image')}</h2>
        <div class="pgc-stage" style="width:${S}px;height:${S}px"><img class="pgc-img" src="${src}" alt="" draggable="false"><div class="pgc-win${round ? ' round' : ''}" style="width:${Cb}px;height:${Cb}px"></div></div>
        <div class="pgc-zoom"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="5" y="5" width="14" height="14" rx="2"/></svg>
          <input type="range" min="1" max="4" step="0.01" value="1" aria-label="Zoom"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/></svg></div>
        <div class="pg-out-row"><button class="pgc-reset">Reset</button><span class="grow"></span><button class="pg-out-no">Cancel</button><button class="pg-out-yes">Apply</button></div></div>`;
      const img = m.querySelector('.pgc-img'), stage = m.querySelector('.pgc-stage'), zr = m.querySelector('input[type=range]');
      const clamp = () => { const dw = W * base * z, dh = H * base * z, mx = Math.max(0, (dw - Cb) / 2), my = Math.max(0, (dh - Cb) / 2); x = Math.max(-mx, Math.min(mx, x)); y = Math.max(-my, Math.min(my, y)); };
      const show = () => { clamp(); const dw = W * base * z, dh = H * base * z; img.style.width = dw + 'px'; img.style.height = dh + 'px'; img.style.transform = `translate(${S / 2 - dw / 2 + x}px, ${S / 2 - dh / 2 + y}px)`; zr.value = z; };
      const zoomTo = nz => { nz = Math.max(1, Math.min(4, nz)); x *= nz / z; y *= nz / z; z = nz; show(); };
      zr.oninput = () => zoomTo(Number(zr.value));
      stage.addEventListener('wheel', e => { e.preventDefault(); zoomTo(z * Math.exp(-e.deltaY * .0015)); }, { passive: false });
      const pts = new Map(); let last = null, pinch = 0;
      stage.addEventListener('pointerdown', e => { stage.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); last = [e.clientX, e.clientY]; if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
      stage.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
        if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoomTo(z * d / pinch); pinch = d; return; }
        x += e.clientX - last[0]; y += e.clientY - last[1]; last = [e.clientX, e.clientY]; show(); });
      const up = e => { pts.delete(e.pointerId); pinch = 0; const r = [...pts.values()][0]; last = r || null; };
      stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
      const key = e => { if (e.key === 'Escape') finish(null); else if (e.key === 'Enter') apply(); };
      const finish = r => { document.removeEventListener('keydown', key); m.remove(); rv(); done(r); };
      const apply = () => { const N = o.size || 512, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
        const k = base * z, sx = W / 2 - (Cb / 2 + x) / k, sy = H / 2 - (Cb / 2 + y) / k, sw = Cb / k; g.drawImage(im, sx, sy, sw, sw, 0, 0, N, N);
        let clear = false; try { const px = g.getImageData(0, 0, N, N).data; for (let i = 3; i < px.length; i += 16) if (px[i] < 235) { clear = true; break; } } catch (e) {}
        let url = clear ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', .86);
        if (url.length > 300000 && N > 192) { const d = document.createElement('canvas'); d.width = d.height = 192; d.getContext('2d').drawImage(c, 0, 0, 192, 192); url = clear ? d.toDataURL('image/png') : d.toDataURL('image/jpeg', .86); }
        if (o.keep) { const st = { z, nx: x / Cb, ny: y / Cb }; (isStr ? fetch(src).then(r => r.blob()) : Promise.resolve(file)).then(blob => pgKeepPut(o.keep, Object.assign({ blob }, st)), () => {}); }
        finish({ url, clear }); };
      m.querySelector('.pgc-reset').onclick = () => { z = 1; x = y = 0; show(); };
      m.querySelector('.pg-out-no').onclick = () => finish(null); m.querySelector('.pg-out-yes').onclick = apply;
      m.onclick = e => { if (e.target === m) finish(null); };
      document.addEventListener('keydown', key); document.body.appendChild(m); show(); setTimeout(() => m.querySelector('.pg-out-yes').focus(), 50);
    };
    im.src = src;
  });
}
window.pgCrop = pgCrop;
// A note in the bottom-right corner, on any page (a bug report sent, or one of yours fixed). Tap it to dismiss.
// Tickets (bug reports, feature requests, feedback): what the Bugs window and the admin page share
const PGT = window.PGT = (() => { const ic = d => `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const T = { ST: { todo: 'To do', progress: 'In progress', maybe: 'Possibly fixed', done: 'Done', wont: 'Won’t do' }, TY: { bug: 'Bug', feature: 'Feature request', feedback: 'Feedback', help: 'Help' }, PFX: { bug: 'BUG', feature: 'FEAT', feedback: 'FDBK', help: 'HELP' },
    ICON: { bug: ic('<rect x="8" y="6" width="8" height="14" rx="4"/><path d="M12 20v-9M8 11H4M20 11h-4M8 16H4M20 16h-4M9 6 7 3M15 6l2-3"/>'), feature: ic('<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5 1.1 1.3 1.1 2.2h5c0-.9.5-1.7 1.1-2.2A6 6 0 0 0 12 3z"/>'), feedback: ic('<path d="M4 5h16v11H9l-5 4z"/>'), help: ic('<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 0 1 4.9.7c0 1.7-2.4 2.3-2.4 3.8M12 17h.01"/>') } };
  T.st = b => ({ open: 'todo', fixed: 'done', declined: 'wont' })[b && b.status] || (b && T.ST[b.status] ? b.status : 'todo');
  T.ty = b => b && T.TY[b.type] ? b.type : 'bug';
  // (each type has its own numbers: BUG-12, FEAT-3, FDBK-1, HELP-7)
  T.key = b => b && b.num ? T.PFX[T.ty(b)] + '-' + b.num : '';
  T.closed = b => /^(done|wont)$/.test(T.st(b));
  T.day = (t, time) => { if (!t) return ''; const d = new Date(Number(t)), y = d.getFullYear() !== new Date().getFullYear(); return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: y ? 'numeric' : undefined }) + (time ? ', ' + d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }) : ''); };
  return T; })();
function pgCorner(html, ms = 7000) { let box = document.getElementById('pg-corner'); if (!box) { box = document.createElement('div'); box.id = 'pg-corner'; document.body.appendChild(box); }
  const t = document.createElement('div'); t.className = 'pg-ctoast'; t.innerHTML = html; t.onclick = () => t.remove(); box.appendChild(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 250); }, ms); }
function pgContact() {
  if (document.querySelector('.pg-out')) return;
  const su = encodeURIComponent('Adventurer’s Tome'), m = document.createElement('div'); m.className = 'pg-out'; pgOutFade(m);
  m.innerHTML = `<div class="pg-out-card" role="dialog" aria-modal="true" aria-labelledby="pg-ct-h"><h2 id="pg-ct-h">Contact</h2><p>Questions, ideas or something not working? Email us at</p>
    <div class="pg-ct-mail"><span>${CONTACT_EMAIL}</span><button class="pg-ct-copy">Copy</button></div>
    <div class="pg-out-row pg-ct-row"><p class="pg-legal pg-ct-legal"><a href="/privacy" target="_blank" rel="noopener">Privacy</a><span aria-hidden="true">·</span><a href="/terms" target="_blank" rel="noopener">Terms</a><span aria-hidden="true">·</span><a href="/accessibility" target="_blank" rel="noopener">Accessibility</a></p><a class="pg-ct-btn" target="_blank" rel="noopener" href="https://mail.google.com/mail/u/0/?view=cm&to=${encodeURIComponent(CONTACT_EMAIL)}&su=${su}">Open in Gmail</a><a class="pg-ct-btn" href="mailto:${CONTACT_EMAIL}?subject=${su}">Email app</a><button class="pg-out-no">Close</button></div></div>`;
  const close = () => { m.remove(); document.removeEventListener('keydown', key); }, key = e => { if (e.key === 'Escape') close(); };
  m.onclick = e => { if (e.target === m) close(); }; m.querySelector('.pg-out-no').onclick = close;
  { const bb = m.querySelector('.pg-ct-bug'); if (bb) bb.onclick = () => { close(); setTimeout(() => window.pgBugReport && window.pgBugReport(), 200); }; }
  // On a computer, Gmail opens in its own small window sized to the message, rather than a full tab with empty sides.
  m.querySelector('.pg-ct-btn[target]').onclick = e => { if (!matchMedia('(pointer: fine)').matches || innerWidth < 700) return;
    const w = 760, h = 680, x = Math.max(0, (screenX || 0) + (outerWidth - w) / 2), y = Math.max(0, (screenY || 0) + (outerHeight - h) / 2);
    if (window.open(e.currentTarget.href, 'pg-gmail', `popup,width=${w},height=${h},left=${Math.round(x)},top=${Math.round(y)}`)) { e.preventDefault(); close(); } };
  m.querySelector('.pg-ct-copy').onclick = async e => { const b = e.target; try { await navigator.clipboard.writeText(CONTACT_EMAIL); b.textContent = 'Copied'; } catch (x) { const r = document.createRange(); r.selectNodeContents(m.querySelector('.pg-ct-mail span')); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); b.textContent = 'Selected'; } setTimeout(() => { b.textContent = 'Copy'; }, 1600); };
  document.addEventListener('keydown', key); document.body.appendChild(m); }
document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href="#contact"], [data-contact]'); if (a) { e.preventDefault(); pgContact(); } });
const PG_SWATCH = ['#b4473a', '#d0743c', '#c9962b', '#7f9a35', '#2f8f62', '#24879a', '#3a6fb4', '#5a55b8', '#8a4cb0', '#b04c86', '#6b7280', '#2b3245'];
const okColor = c => /^#[0-9a-f]{6}$/i.test(c || '') ? c : '';
// Text on a coloured circle: white or near-black, whichever reads better (WCAG contrast).
const inkOn = hex => { const n = parseInt(hex.slice(1), 16), lin = x => { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }, L = .2126 * lin(n >> 16 & 255) + .7152 * lin(n >> 8 & 255) + .0722 * lin(n & 255); return 1.05 / (L + .05) >= (L + .05) / .056 ? '#fff' : '#1b1406'; };
// What someone's picture is: their Google account photo unless they've chosen something else (initials, a character, an upload).
const picModeOf = u => (u && u.picMode) || (u && u.picChar ? 'char' : u && u.pic ? 'upload' : u && okColor(u.picColor) ? 'initials' : 'google');
const avaOf = u => { const color = okColor(u && u.picColor), m = picModeOf(u);
  if (m === 'google') return { pic: (u && u.gpic) || '', color, clear: false };
  if (m === 'initials') return { pic: '', color, clear: false };
  return { pic: (u && u.pic) || '', color, clear: m === 'upload' && !!(u && u.pic && u.picClear) }; };
const avaStyle = (o, key) => { const c = okColor(o && o.color); return c ? `background:${c};color:${inkOn(c)}` : `--h:${hueOf(key)}`; };
// The badge only the site's creator wears on their messages (a small d20, like the logo, and TOME)
const TOME_BADGE = '<i class="pg-tome" title="Adventurer’s Tome creator"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2l8.5 4.9v9.8L12 21.8l-8.5-4.9V7.1z"/><path d="M12 7.2l4.6 8H7.4z"/><path d="M12 2.2v5M20.5 7.1l-3.9 8.1M3.5 7.1l3.9 8.1M7.4 15.2L3.5 16.9M16.6 15.2l3.9 1.7M7.4 15.2L12 21.8l4.6-6.6"/></svg><span>TOME</span></i>';
function avaHTML(name, em, pic, cls = '', title = '', o = {}) { const clear = !!(pic && o.clear); title = title || name || '';
  return `<span class="pg-ava ${cls}${pic ? ' has-pic' : ''}${clear ? ' clear' : ''}" style="${pic ? '' : avaStyle(o, em || name)}"${title ? ` title="${escH(title)}"` : ''}>${pic ? `<img src="${escH(pic)}" alt="">` : escH(initials(name, em))}</span>`; }
// Someone looking through a view-only link (not signed in)
const anonAvaHTML = me => `<span class="pg-ava anon${me ? ' me' : ''}" title="${me ? 'You (anonymous viewer)' : 'Anonymous viewer'}"><svg viewBox="0 0 24 24" width="62%" height="62%" fill="currentColor" aria-hidden="true"><circle cx="12" cy="8.2" r="4.2"/><path d="M3.8 20.5c.9-4.2 4.2-6.6 8.2-6.6s7.3 2.4 8.2 6.6z"/></svg></span>`;
const firstThumb = list => { const cs = list.filter(c => c.thumb).sort((a, b) => (a.createdAt || a.updatedAt || 9e15) - (b.createdAt || b.updatedAt || 9e15)); return (cs[0] && cs[0].thumb) || ''; };
// ================= The logo (sign-in page and character list) =================
// A gold d20 crest beside "Adventurer's" in spaced small caps over a large serif "Tome". Hovering the die rolls it:
// it tumbles, the face flickers, and it lands on a random number. It also rolls once by itself when the page loads.
const PG_DIE = { n: 20, rolled: false, rolling: false, over: true };
// Sample characters anyone can open from the sign-in page (try/<slug>.json): the full sheet, nothing saved.
const TRIALS = [['laezel', 'Lae’zel', 'Githyanki', 'Fighter 1', 'Soldier', '#1E9AA0'], ['shadowheart', 'Shadowheart', 'Half-Elf', 'Cleric 1', 'Acolyte', '#8a6fd1'],
  ['astarion', 'Astarion', 'High Elf', 'Rogue 1', 'Courtesan', '#b5654a'], ['gale', 'Gale', 'Human', 'Wizard 1', 'Sage', '#5b8fe0'], ['karlach', 'Karlach', 'Tiefling', 'Barbarian 1', 'Soldier', '#e0643a'], ['wyll', 'Wyll', 'Human', 'Warlock 1', 'Folk Hero', '#d9a441']];
const SIGNIN_VIDEO = 'wR1JulNVoDE';
function logoHTML() { return `<h1 class="hub-logo" aria-label="Adventurer’s Tome"><svg class="hl-d20${PG_DIE.rolled && PG_DIE.n === 20 ? ' crit' : PG_DIE.rolled && PG_DIE.n === 1 ? ' fumble' : ''}" viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="hlg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f1d58a"/><stop offset=".55" stop-color="#c9962b"/><stop offset="1" stop-color="#8a6420"/></linearGradient></defs><polygon points="50,4 91,27 91,73 50,96 9,73 9,27" fill="rgba(201,150,43,.14)" stroke="url(#hlg)" stroke-width="4" stroke-linejoin="round"/><g fill="none" stroke="url(#hlg)" stroke-width="2.6" stroke-linejoin="round"><polygon points="50,24 73,63 27,63"/><path d="M50 4 L50 24 M91 27 L73 63 M91 73 L73 63 M50 96 L73 63 M50 96 L27 63 M9 73 L27 63 M9 27 L27 63 M9 27 L50 24 M91 27 L50 24"/></g><text x="50" y="55" text-anchor="middle" font-family="Georgia,serif" font-weight="800" font-size="15" class="hl-20">${PG_DIE.rolled ? PG_DIE.n : ''}</text></svg><span class="hl-txt"><span class="hl-a">Adventurer’s</span><span class="hl-t">Tome</span></span></h1>`; }
// Pages that stand in for one that can't be shown (no such page, a private character, a party you're not in, a dead
// link…): one card in the site's look — an icon tile, a gold title, what happened and what to do, and the way out.
// o: { icon, code (a big faint number behind it, e.g. 404), title, text, btns, foot, logo (the site logo above it) }
const PG_ST_IC = {
  lost: '<circle cx="12" cy="12" r="9.5"/><path d="m15.8 8.2-2.2 5.4-5.4 2.2 2.2-5.4z"/>',
  lock: '<rect x="4.5" y="10.5" width="15" height="10" rx="2.2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3M12 14.5v2.5"/>',
  link: '<path d="M9.5 16.5H7.5a4.5 4.5 0 0 1 0-9h2M14.5 7.5h2a4.5 4.5 0 0 1 2.9 7.9M8.5 12h3M3 3l18 18"/>',
  party: '<circle cx="9" cy="8.5" r="3.3"/><circle cx="16.6" cy="9.4" r="2.5"/><path d="M3 19.5c0-3.4 2.7-5.7 6-5.7s6 2.3 6 5.7M15.6 14.1c2.9.2 5.4 1.9 5.4 5.4"/>',
  nochar: '<circle cx="10" cy="8" r="3.8"/><path d="M3.5 20c0-3.7 2.9-6.4 6.5-6.4 1.2 0 2.3.3 3.2.8M16 15.5l4.5 4.5M20.5 15.5 16 20"/>',
  gone: '<path d="M4.5 7h15M10 11v6M14 11v6M6.5 7l.9 12.2a1.5 1.5 0 0 0 1.5 1.3h6.2a1.5 1.5 0 0 0 1.5-1.3L17.5 7M9.5 7V4.5h5V7"/>',
  offline: '<path d="M3 3l18 18M6.4 6.6A6.5 6.5 0 0 0 7 19.5h10.5c.5 0 1-.1 1.4-.2M21.4 15.6A4.5 4.5 0 0 0 17 10h-.8A6.5 6.5 0 0 0 10 5.6"/>',
  mail: '<rect x="3" y="5.5" width="18" height="13" rx="2.2"/><path d="m3.5 7.5 8.5 6 8.5-6"/>' };
function pgStatusHTML(o) {
  const ic = `<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PG_ST_IC[o.icon] || PG_ST_IC.lost}</svg>`;
  return `<div class="pg-st${o.code ? ' has-code' : ''}">${o.logo ? `<a class="pg-st-logo" href="/" aria-label="Adventurer’s Tome">${logoHTML()}</a>` : ''}<div class="pg-st-card" role="${o.alert ? 'alert' : 'status'}">${o.code ? `<div class="pg-st-code" aria-hidden="true">${o.code}</div>` : ''}<span class="pg-st-ic">${ic}</span><h2>${o.title}</h2>${o.text ? `<p>${o.text}</p>` : ''}${o.btns ? `<div class="pg-st-btns">${o.btns}</div>` : ''}${o.foot ? `<div class="pg-st-foot">${o.foot}</div>` : ''}</div></div>`; }
window.pgStatusHTML = pgStatusHTML;
const pgStBtn = (label, href, gold) => `<a class="pg-st-btn${gold ? ' gold' : ''}" href="${href}">${label}</a>`;
function rollDie(root) {
  const d = root.querySelector('.hl-d20'); if (!d || PG_DIE.rolling) return;
  PG_DIE.rolling = true; d.classList.remove('crit', 'fumble'); d.classList.add('hl-rolling');
  // One animation drives everything: the face flickers by the spin's own clock (fast, then slower and slower),
  // and the number lands only when the spin has actually finished — even if the page was busy when it started.
  const face = () => root.querySelector('.hl-20'), DUR = 1150;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const anim = d.animate(still ? [{ transform: 'none' }, { transform: 'none' }] : [
    { offset: 0, transform: 'rotate(0deg) scale(1)', easing: 'cubic-bezier(.3,0,.6,1)' },
    { offset: .18, transform: 'rotate(150deg) scale(1.1) translateY(-4px)', easing: 'linear' },
    { offset: .5, transform: 'rotate(520deg) scale(1.06) translateY(-2px)', easing: 'cubic-bezier(.15,.6,.35,1)' },
    { offset: .84, transform: 'rotate(732deg) scale(.98)', easing: 'cubic-bezier(.4,0,.4,1)' },
    { offset: 1, transform: 'rotate(720deg) scale(1)' }], { duration: DUR, easing: 'linear' });
  let next = 0, done = false;
  const tick = () => { if (done) return; const el = Number(anim.currentTime) || 0;
    if (el >= next && el < DUR - 120) { const v = 1 + Math.floor(Math.random() * 20); document.querySelectorAll('.hl-20').forEach(f => { f.textContent = v; }); next = el + 45 + 230 * Math.pow(el / DUR, 2); }
    requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  const land = () => { if (done) return; done = true;
    PG_DIE.n = 1 + Math.floor(Math.random() * 20); PG_DIE.rolled = true;
    /* every copy of the logo gets the number, including one redrawn mid-roll (the DM's Desk can redraw its header while the die spins) */
    document.querySelectorAll('.hl-20').forEach(f => { f.textContent = PG_DIE.n; }); [d].concat(Array.from(document.querySelectorAll('.hl-d20'))).forEach(dd => { dd.classList.remove('hl-rolling'); dd.classList.toggle('crit', PG_DIE.n === 20); dd.classList.toggle('fumble', PG_DIE.n === 1); }); PG_DIE.rolling = false; };
  anim.finished.then(land, land);
}
// Touchscreens (no mouse to hover with): hover effects are switched off so nothing lights up by itself; taps get their own feedback.
// A phone or tablet (touch, no mouse), as opposed to a computer: the admin Users list shows which they're online on.
function pgIsPhone() { try { return document.documentElement.classList.contains('mobile') || (matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches); } catch (e) { return false; } }
// Staying signed in when the site is added to an iPhone or iPad's home screen.
// An app added to the home screen starts with its own, empty storage, so it used to ask you to sign in again. The one
// thing iOS carries over, once, at the moment you add it, is the site's cookies. So while you're signed in and the page
// is on screen in Safari, a short-lived sign-in pass is kept in a cookie: only on iPhones and iPads (elsewhere the
// installed app shares the browser's sign-in anyway), only sent to this site and only over HTTPS, renewed while the page
// is open and gone 20 minutes after you leave it, and wiped when you sign out. The home-screen app takes the pass the
// first time it opens, signs in with it, and deletes it straight away. It never makes passes itself.
const PG_HAND_MS = 20 * 60000;
const pgHandGet = () => { const m = document.cookie.match(/(?:^|;\s*)pg_hand=([^;]+)/); return m ? m[1] : ''; };
function pgHandClear() { try { document.cookie = 'pg_hand=; Max-Age=0; Path=/; Secure; SameSite=Strict'; } catch (e) {} }
function pgHandIn(apiKey) { const v = pgHandGet(); if (!v) return; pgHandClear(); if (!STANDALONE || !apiKey) return;
  try { const o = JSON.parse(atob(v.replace(/-/g, '+').replace(/_/g, '/'))); if (!o || typeof o.u !== 'string' || typeof o.r !== 'string' || !(Date.now() - Number(o.t) < PG_HAND_MS)) return;
    const key = 'firebase:authUser:' + apiKey + ':[DEFAULT]'; if (localStorage.getItem(key)) return;
    // (handed to the sign-in library as a saved sign-in: it checks the pass with Google and fills in the rest itself)
    localStorage.setItem(key, JSON.stringify({ uid: o.u, email: o.e || null, emailVerified: true, isAnonymous: false, providerData: [], stsTokenManager: { refreshToken: o.r, accessToken: '', expirationTime: 0 }, createdAt: String(Date.now()), lastLoginAt: String(Date.now()), apiKey, appName: '[DEFAULT]' }));
  } catch (e) {} }
function pgHandOut(auth) { if (STANDALONE) return; if (!pgIOS()) { if (pgHandGet()) pgHandClear(); return; }
  const put = () => { const u = auth.currentUser; if (document.hidden) return; if (!u || !u.refreshToken) return pgHandClear();
    const v = btoa(JSON.stringify({ u: u.uid, r: u.refreshToken, e: u.email || '', t: Date.now() })).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    document.cookie = 'pg_hand=' + v + '; Max-Age=' + PG_HAND_MS / 1000 + '; Path=/; Secure; SameSite=Strict'; };
  put(); setInterval(put, 4 * 60000); document.addEventListener('visibilitychange', put); auth.onAuthStateChanged(u => { if (!u) pgHandClear(); }); }
const TOUCH = (() => { try { return matchMedia('(hover: none)').matches; } catch (e) { return false; } })();
function noHover() {
  const split = sel => { const out = []; let d = 0, cur = ''; for (const ch of sel) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && !d) { out.push(cur); cur = ''; } else cur += ch; } out.push(cur); return out; };
  const walk = (list, owner) => { for (let i = list.length - 1; i >= 0; i--) { const r = list[i];
    if (r.selectorText != null) { if (!r.selectorText.includes(':hover')) continue; const keep = split(r.selectorText).filter(x => !x.includes(':hover')); if (keep.length) r.selectorText = keep.join(','); else owner.deleteRule(i); }
    else if (r.cssRules) walk(r.cssRules, r); } };
  for (const sh of document.styleSheets) { let rs; try { rs = sh.cssRules; } catch (e) { continue; } try { walk(rs, sh); } catch (e) {} } }
function wireDie(root) {
  // It rolls once by itself when the page appears; after that, moving onto it rolls it again.
  if (!PG_DIE.auto) { PG_DIE.auto = true; setTimeout(() => rollDie(root), 350); }
  // Only a real move onto the die rolls it — not the list redrawing underneath a resting pointer, or a page load.
  addEventListener('pointermove', () => { if (PG_DIE.over === true) PG_DIE.over = !!document.querySelector('.hl-d20:hover'); }, { once: true });
  root.addEventListener('mouseout', e => { const d = e.target.closest && e.target.closest('.hl-d20'); if (d && !(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('.hl-d20'))) PG_DIE.over = false; });
  // a tap (or click) on the die rolls it too
  root.addEventListener('click', e => { if (e.target.closest && e.target.closest('.hl-d20')) rollDie(root); });
  root.addEventListener('mouseover', e => { if (TOUCH) return; const d = e.target.closest && e.target.closest('.hl-d20'); if (!d || PG_DIE.rolling || PG_DIE.over || (e.relatedTarget && d.contains(e.relatedTarget))) return;
    PG_DIE.over = true; rollDie(root); });
}
(async () => {
  const CFG = __CFG__, VER = '__VER__', ASSETS = __ASSETS__; window.PG_ASSETS = ASSETS; window.PG_INVITE_BASE = CFG.inviteBase || '';
  // The test site says so on every page (and in the tab's title), so it's never mistaken for the real one.
  if (CFG.test) { window.PG_TEST = true; const mark = () => { if (!document.body || document.getElementById('pg-testmark')) return; const t = document.createElement('div'); t.id = 'pg-testmark'; t.textContent = 'Test site'; t.title = 'This is the test copy of Adventurer’s Tome. Changes here don’t touch the real site.'; document.body.appendChild(t);
      if (!/^\[Test\] /.test(document.title)) document.title = '[Test] ' + document.title; };
    if (document.body) mark(); else document.addEventListener('DOMContentLoaded', mark); new MutationObserver(() => { if (document.title && !/^\[Test\] /.test(document.title)) document.title = '[Test] ' + document.title; }).observe(document.querySelector('title') || document.head, { childList: true, subtree: true, characterData: true }); setInterval(mark, 3000); }
  const Q = new URLSearchParams(location.search), clean = v => (v || '').replace(/[^A-Za-z0-9_-]/g, '');
  // The "?v=…" an automatic update reload adds (so the browser fetches the new version) isn't kept in the address bar.
  if (Q.has('v')) { const u = new URL(location.href); u.searchParams.delete('v'); history.replaceState(history.state, '', u.pathname + u.search + u.hash); }
  let C = clean(Q.get('c')), G = clean(Q.get('g'));
  // Phone view on a computer: the sheet runs inside a phone-sized frame, so it looks exactly as it does on a phone.
  const FRAMED = window.top !== window && Q.has('pgframe'), PHONE_KEY = 'pg-phoneview';
  if (FRAMED) { window.PG_IN_PHONE = true; window.PG_FORCE_MOBILE = true; document.documentElement.classList.add('pg-inphone'); }
  window.pgPhoneView = on => { try { localStorage.removeItem(PHONE_KEY); on ? sessionStorage.setItem(PHONE_KEY, '1') : sessionStorage.removeItem(PHONE_KEY); } catch (e) {}
    if (FRAMED) { try { window.top.pgGo ? window.top.pgGo(null) : window.top.location.reload(); } catch (e) {} } else pgGo(null); };
  // Making a character for someone else (admins): who it's for travels with the page, not in its address.
  const NEWFOR = (() => { try { return JSON.parse(sessionStorage.getItem('pg-newfor') || 'null') || {}; } catch (e) { return {}; } })();
  const P = String(Q.get('p') || NEWFOR.p || '').slice(0, 60), O = String(Q.get('o') || NEWFOR.o || '').trim().toLowerCase().slice(0, 120);
  const LAST_G = 'dnd-hub-group';
  let DESKQ = false; let NEWQ = !!Q.get('new'), ADMINQ = !!Q.get('admin'), TABQ = clean(Q.get('tab')), VIEWQ = ['shared', 'parties'].includes(Q.get('view')) ? Q.get('view') : 'mine', LOGIN = false, SLUG = '', BAD = false, VIEWTOK = String(Q.get('pv') || '').replace(/[^\w-]/g, '').slice(0, 40), TRYQ = String(Q.get('try') || '').replace(/[^a-z]/g, '').slice(0, 20);
  // A party's page (/party/<id>) and an invite link (/join/<code>).
  let PARTYQ = clean(Q.get('party')), JOINQ = clean(Q.get('join'));
  if (PRETTY) {
    const parts = location.pathname.split('/').filter(Boolean).map(x => { try { return decodeURIComponent(x); } catch (e) { return x; } });
    if (parts.length === 1 && parts[0] === 'index.html') parts.length = 0;
    if (!parts.length) {}
    else if (parts.length === 1 && (parts[0] === 'shared' || parts[0] === 'parties')) VIEWQ = parts[0];
    else if (parts.length === 1 && parts[0] === 'login') LOGIN = true;
    else if (parts.length === 1 && (parts[0] === 'create' || parts[0] === 'new')) NEWQ = true;
    else if (parts[0] === 'admin' && parts.length <= 2) { ADMINQ = true; TABQ = clean(parts[1] || ''); }
    else if (parts.length === 1 && parts[0] === 'desk') DESKQ = true;
    else if (parts[0] === 'c' && parts.length === 2) C = clean(parts[1]);
    else if (parts[0] === 'party' && parts.length === 2) PARTYQ = clean(parts[1]);
    else if (parts[0] === 'join' && parts.length === 2) JOINQ = clean(parts[1]);
    else if (parts[0] === 'try' && parts.length === 2) TRYQ = slugify(parts[1]); // a sample character, no sign-in
    else if (parts[0] === 'view' && parts.length === 2) VIEWTOK = String(parts[1]).replace(/[^\w-]/g, '').slice(0, 40); // view-only link, no sign-in
    else if (parts[0] === 'character' && parts.length === 2 && slugify(parts[1])) SLUG = slugify(parts[1]); // /character/zeebo
    else if (parts.length === 2) SLUG = slugify(parts[0]) + '/' + slugify(parts[1]); // older /player/character addresses
    else if (parts.length === 1 && slugify(parts[0])) SLUG = slugify(parts[0]);
    else BAD = true;
    if (!C && !SLUG) G = G || DEFAULT_G;
  }
  const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  // The loading screen fades away over the page instead of vanishing, and links between pages fade out first.
  // The page underneath stays hidden until the loading screen has fully faded in; then the screen fades away over it.
  function fadeLoad(el) { const de = document.documentElement; if (!el || !el.isConnected) { de.classList.remove('pg-loading'); return; }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { de.classList.remove('pg-loading'); return el.remove(); }
    const anims = el.getAnimations ? el.getAnimations().filter(a => a.playState === 'running') : [];
    Promise.race([Promise.all(anims.map(a => a.finished.catch(() => {}))), new Promise(r => setTimeout(r, 700))]).then(() => { if (window.pgTheme) window.pgTheme(); return new Promise(r => setTimeout(r, 120)); }).then(() => {
      // a page with the drifting dice, opened from a loading screen that has them too: the loading screen's background
      // fades out from under its dice (the page's own copy is right beneath, in step), then the page fades in behind them
      if (el.querySelector(':scope > .pg-bgd') && document.querySelector('body > .pg-bgd')) {
        const bg = document.createElement('div'); bg.className = 'pg-ld-bg'; bg.style.background = getComputedStyle(el).background; el.style.animation = 'none'; el.style.opacity = '1'; el.style.pointerEvents = 'none'; el.style.background = 'transparent'; el.prepend(bg);
        de.classList.add('pg-dk-hide', 'pg-dk-solo'); de.classList.remove('pg-loading'); setTimeout(() => de.classList.remove('pg-instant'), 700);
        const parts = [...el.children].filter(c => !c.classList.contains('pg-bgd')); parts.forEach(c => { c.style.transition = 'opacity .3s ease'; }); void el.offsetWidth;
        requestAnimationFrame(() => requestAnimationFrame(() => { parts.forEach(c => { c.style.opacity = '0'; });
          setTimeout(() => { el.remove(); de.classList.remove('pg-dk-solo'); de.classList.add('pg-dk-fade'); void document.body.offsetWidth; de.classList.remove('pg-dk-hide'); pgRevealPanels(); setTimeout(() => de.classList.remove('pg-dk-fade'), 500); }, 320); }));
        return; }
      // the die and its words go first, then the screen itself fades off the page (never the two showing through each other)
      const cur = getComputedStyle(el).opacity; el.style.animation = 'none'; el.style.opacity = cur; el.style.pointerEvents = 'none'; el.style.zIndex = '9999'; el.style.transition = 'opacity .45s ease';
      const kids = [...el.children].filter(c => !c.classList.contains('pg-bgd')); kids.forEach(c => { c.style.transition = 'opacity .18s ease'; }); void el.offsetWidth;
      de.classList.remove('pg-loading'); setTimeout(() => de.classList.remove('pg-instant'), 700);
      requestAnimationFrame(() => requestAnimationFrame(() => { kids.forEach(c => { c.style.opacity = '0'; });
        setTimeout(() => { el.style.opacity = '0'; pgRevealPanels(); setTimeout(() => el.remove(), 500); }, 190); })); }); }
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href]'); if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
    let u; try { u = new URL(a.href, location.href); } catch (x) { return; } if (u.origin !== location.origin || (u.pathname === location.pathname && u.search === location.search)) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; e.preventDefault(); pgGo(u.href); });
  addEventListener('pageshow', () => document.documentElement.classList.remove('pg-leaving'));
  const load = document.getElementById('pg-load'), data = document.getElementById('sheet-data');
  if (load) { const t = load.cloneNode(true); t.querySelectorAll('.pg-bgd').forEach(x => x.remove()); window.PG_LOAD_HTML = t.outerHTML; }
  const sayStatus = o => { say(pgStatusHTML(Object.assign({ logo: true }, o))); if (load) wireDie(load); };
  const RELOAD = '<button type="button" class="pg-st-btn gold" onclick="location.reload()">Try again</button>';
  const say = html => { if (!load) return; load.innerHTML = `<div class="pg-msg">${html}</div>`; const m = load.firstElementChild; if (m && m.animate && !PG_CALM) m.animate([{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 450, easing: 'ease-out' }); load.style.opacity = ''; load.style.transition = ''; };
  let fs = null, auth = null;
  // On the new address, Google sign-in runs through the site itself, so Google's account picker says
  // "continue to adventurers-tome.web.app" (and Safari doesn't block it as a third-party sign-in).
  if (location.hostname === 'adventurers-tome.web.app') CFG.authDomain = location.hostname;
  // App Check (optional): once a reCAPTCHA v3 site key is in pages_config.json ("appCheckKey"), every request carries
  // proof it came from this site, so Firebase can turn away scripts and bots that call the database directly.
  const { appCheckKey, inviteBase: _inviteBase, ...FBCFG } = CFG;
  if (appCheckKey) await new Promise(res => { const sc = document.createElement('script'); sc.src = 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app-check-compat.js'; sc.onload = sc.onerror = res; document.head.appendChild(sc); });
  pgHandIn(FBCFG.apiKey); // (before sign-in starts up: see below)
  try { firebase.initializeApp(FBCFG); if (appCheckKey && firebase.appCheck) firebase.appCheck().activate(new firebase.appCheck.ReCaptchaV3Provider(appCheckKey), true);
    fs = firebase.firestore(); auth = firebase.auth(); } catch (e) { console.error(e); }
  // (an admin's view of someone's settings: nothing it does is saved, logged or shown to anyone — see the top of this file)
  if (window.PG_AS && fs) { const F = firebase.firestore, ok = () => Promise.resolve();
    F.DocumentReference.prototype.set = ok; F.DocumentReference.prototype.update = ok; F.DocumentReference.prototype.delete = ok;
    F.CollectionReference.prototype.add = () => Promise.resolve({ id: 'x' }); F.WriteBatch.prototype.commit = ok;
    F.Firestore.prototype.runTransaction = () => Promise.reject({ code: 'permission-denied' }); }
  if (!fs || !auth) { sayStatus({ icon: 'offline', title: 'Couldn’t start up', text: 'Adventurer’s Tome couldn’t connect. Check your internet connection, then try again.', btns: RELOAD + pgStBtn('Go back to the lobby', '/') }); return; }
  if (window.PG_EMU) { fs.useEmulator('localhost', 8080); auth.useEmulator('http://localhost:9099', { disableWarnings: true }); if (window.PG_EMU_USER) { await auth.signOut(); await auth.signInWithCredential(firebase.auth.GoogleAuthProvider.credential(JSON.stringify(window.PG_EMU_USER))); } } // tests only

  // A sign-in link meant for Claude (so it can sync with the claude.ai copies): show it to copy instead of using it here.
  if (Q.get('handoff') && auth.isSignInWithEmailLink(location.href)) { say(`<div class="pg-signin"><h2>Copy this link to Claude</h2><p>Paste it into your chat with Claude — it lets Claude update the sheets for you. It works once and expires in about an hour.</p><textarea readonly style="width:100%;height:110px;font:12px monospace" onclick="this.select()">${location.href.replace(/[<&]/g, '')}</textarea><button class="btn gold" style="margin-top:8px" onclick="navigator.clipboard.writeText(location.href).then(()=>this.textContent='Copied')">Copy</button></div>`); return; }
  // Finishing an emailed sign-in link.
  if (auth.isSignInWithEmailLink(location.href)) {
    let em = lsGet('dnd-signin-email');
    if (!em) em = prompt('To finish signing in, type the email address the link was sent to:');
    try { await auth.signInWithEmailLink((em || '').trim(), location.href);
      // The link opened a new tab. If the tab that asked for it is still open, it takes over (it reloads, signed in)
      // and this tab says so and closes itself where the browser allows; otherwise carry on here as before.
      if (await pgAuthHandoff()) { say(`<div class="pg-signin pg-done">${logoHTML()}<h2>You're signed in</h2><p>Your Adventurer’s Tome tab is ready. You can close this one.</p></div>`); wireDie(document.getElementById('pg-load')); setTimeout(() => { try { window.close(); } catch (x) {} }, 900); return; }
      pgGo(pgSafePath(lsGet('dnd-signin-back')) || location.pathname, true); }
    catch (e) { sayStatus({ icon: 'mail', title: 'That sign-in link didn’t work', text: `Sign-in links work once and expire after about an hour. Ask for a new one and use the newest email.<br><small class="pg-st-why">${escH((e && e.message) || 'Expired or already used')}</small>`, btns: pgStBtn('Sign in again', location.pathname, true) + pgStBtn('Go back to the lobby', '/') }); }
    return;
  }
  // A view-only link: the sheet's public copy, for anyone, signed in or not. Nothing typed here is saved.
  if (TRYQ && !TRIALS.some(x => x[0] === TRYQ)) TRYQ = '';
  if (VIEWTOK || TRYQ) { const t = VIEWTOK || 'try_' + TRYQ, pc = fs.collection('pub'); let txt = null;
    // a sample character comes with the site, fresh every time it's opened (nothing from an earlier visit is kept)
    if (TRYQ) { try { const r = await fetch('try/' + TRYQ + '.json', { cache: 'no-cache' }); if (r.ok) { const o = JSON.parse(await r.text()); o.savedAt = Date.now(); txt = JSON.stringify(o); try { localStorage.removeItem('dnd-sheet:' + o.id); localStorage.removeItem('dnd-sheet-ui:pub_' + t); } catch (e) {} } } catch (e) { txt = null; } }
    let pubC = ''; if (!TRYQ) try { const d = await pc.doc(t).get(); if (d.exists) { const x = d.data(); pubC = String(x.c || ''); let str = x.data || ''; const n = Number(x.n) || 1;
      for (let k = 1; k < n; k++) { const q = await pc.doc(t + '_p' + k).get(); if (!q.exists || Number(q.data().savedAt) !== Number(x.savedAt)) { str = null; break; } str += q.data().data || ''; }
      if (str) { JSON.parse(str); txt = str; } } } catch (e) { console.warn('view link', e); }
    if (!txt) { const home = PRETTY ? '/' : location.pathname; sayStatus(TRYQ ? { icon: 'offline', title: 'Couldn’t open that character', text: 'The sample character didn’t load. Check your internet connection, then try again.', btns: RELOAD + pgStBtn('Go back to the lobby', home) }
      : { icon: 'link', title: 'This link isn’t working', text: 'This view-only link has been turned off, or it was copied incompletely. Ask whoever shared it for a new link.', btns: pgStBtn('Go back to the lobby', home, true) }); return; }
    data.textContent = txt; window.SHEET_PAGES = true; window.SHEET_CHAR = 'pub_' + t; window.PG_PUBLIC = true;
    document.documentElement.classList.add('pg-sheetpage'); if (TRYQ) document.documentElement.classList.add('pg-try');
    const ref = p => { const m = /^sheets\/(main|part(\d+))$/.exec(p); return m ? pc.doc(m[2] ? t + '_p' + m[2] : t) : null; };
    const none = { get: async () => ({ exists: false, data: () => null }), set: async () => { throw { code: 'unsupported' }; }, delete: async () => {}, onSnapshot: () => () => {} };
    const SNAP = { exists: true, id: t, metadata: { fromCache: false, hasPendingWrites: false }, data: () => ({ v: 2, n: 1, tab: 'x', savedAt: JSON.parse(txt).savedAt, data: txt }) };
    const trialDoc = { get: async () => SNAP, set: async () => {},   // changes are accepted and dropped, so the sheet doesn't call itself view-only
      delete: async () => {}, onSnapshot: cb => { setTimeout(() => cb(SNAP), 0); return () => {}; } };
    const db = { doc: p => { if (TRYQ) return p === 'sheets/main' ? trialDoc : none; const r = ref(p); if (!r) return none; return { get: () => r.get(), set: () => Promise.reject({ code: 'permission-denied' }), delete: async () => {}, onSnapshot: (cb, err) => r.onSnapshot(cb, err) }; } };
    window.claude = { use: async n => n === 'db' ? db : n === 'user' ? { id: async () => null, isOwner: async () => false, can: async () => false } : null };
    let src; try { src = await Promise.all([ASSETS.data, ASSETS.app].map(u => fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.text(); }))); } catch (e) { sayStatus({ icon: 'offline', title: 'Couldn’t load the sheet', text: 'Check your internet connection, then try again.', btns: RELOAD + pgStBtn('Go back to the lobby', '/') }); return; }
    if (!load) document.documentElement.classList.remove('pg-loading');
    src.forEach(x => { const sc = document.createElement('script'); sc.textContent = x; document.body.appendChild(sc); });
    if (!TOUCH && !FRAMED) sheetScrollbar();
    if (load) { if (!load.isConnected) document.body.appendChild(load); const go = () => fadeLoad(load); if (window.requestIdleCallback) requestIdleCallback(go, { timeout: 600 }); else setTimeout(go, 150); }
    if (ASSETS.full) fetch(ASSETS.full).then(r => r.ok ? r.text() : '').then(x => { if (!x) return; const sc = document.createElement('script'); sc.textContent = x; document.body.appendChild(sc); try { if (typeof render === 'function') render(); } catch (e) {} }, () => {});
    const tag = document.createElement('div'); tag.className = 'pg-shared view'; tag.innerHTML = TRYQ ? `Sample character<span class="pt-sub"> (nothing is saved) · <a href="${PRETTY ? '/' : location.pathname}">Make your own</a></span>` : 'View only<span class="pt-sub"> (changes are not saved)</span>'; document.body.appendChild(tag);
    // Who's viewing: everyone on this link counts as an anonymous viewer, and signed-in people looking at the character show
    // with their picture. (Only works while the link is on — the list closes with it.)
    const pbox = document.createElement('div'); pbox.className = 'pg-pres pg-pubpres'; pbox.id = 'pg-pubpres'; pbox.hidden = true; document.body.appendChild(pbox);
    if (pubC) { const live = fs.collection('pubviews').doc(pubC).collection('live'); let vid = ''; try { vid = sessionStorage.getItem('pg-anon') || ''; } catch (e) {}
      if (!/^anon-[a-z0-9]{6,16}$/.test(vid)) { vid = 'anon-' + Math.random().toString(36).slice(2, 12).replace(/[^a-z0-9]/g, 'x').padEnd(8, 'x'); try { sessionStorage.setItem('pg-anon', vid); } catch (e) {} }
      // (someone who isn't signed in sees who's here but isn't listed themselves: the list only takes signed-in people)
      let seen = {}; const beat = () => {};
      const show = () => { const now = Date.now(), here = Object.entries(seen).filter(([, d]) => now - (d.at || 0) < 200000);
        const named = here.filter(([, d]) => !d.anon), anons = here.filter(([, d]) => d.anon).sort(([a], [b]) => (a === vid ? -1 : b === vid ? 1 : 0));
        pbox.hidden = !here.length;
        pbox.innerHTML = named.map(([em, d]) => avaHTML(d.name, em, d.pic, '', d.name || 'Viewer', { color: d.color, clear: d.clear })).join('') + anons.map(([id]) => anonAvaHTML(id === vid)).join('');
        if (window.pgPubPlace) window.pgPubPlace(); };
      beat(); show(); setInterval(beat, 60000); setInterval(show, 15000);
      document.addEventListener('visibilitychange', () => { if (!document.hidden) beat(); });
      live.onSnapshot(qs => { seen = {}; qs.docs.forEach(d => { if (d.id !== vid && !d.data().anon) seen[d.id] = d.data(); }); show(); }, () => {}); }
    // The usual Adventurer's Tome button (to the lobby, or sign in), with who's viewing and the Sample / View only tag
    // beside it — laid out just like a signed-in player's sheet: in a row at the top of the toolbar on a computer, at the
    // top of the page on a phone.
    { const a = document.createElement('a'); a.href = PRETTY ? '/' : location.pathname; a.className = 'pg-hublink'; a.title = 'Go to Adventurer’s Tome'; a.innerHTML = '<img class="pg-hl-ic" src="/icon-32.png" alt="" aria-hidden="true">Adventurer’s Tome'; document.body.appendChild(a);
      const de = document.documentElement, els = [a, pbox, tag];
      const place = () => {
        const tb = document.querySelector('.ident-top .toolbar'), lv = document.querySelector('.ident-top .lvlbox');
        if (!de.classList.contains('mobile') && tb && lv) {
          let r = tb.querySelector(':scope > .pg-hubrow'); if (!r) { r = document.createElement('div'); r.className = 'pg-hubrow'; tb.prepend(r); }
          els.forEach(el => { if (el.parentElement !== r) r.appendChild(el); }); if (!pbox.classList.contains('ready')) pbox.classList.add('ready'); if (!tag.classList.contains('placed')) tag.classList.add('placed');
          if (!de.classList.contains('pg-al')) de.classList.add('pg-al');
          const lr = lv.getBoundingClientRect(), tr = tb.getBoundingClientRect(), lh = tr.left >= lr.right - 2 ? Math.round(lr.height) + 'px' : '0px';
          if (de.style.getPropertyValue('--pg-lvh') !== lh) de.style.setProperty('--pg-lvh', lh); return; }
        // phone (or still loading): the button sits at the top of the page, the viewers and tag just right of it
        const r = document.querySelector('.pg-hubrow'); els.forEach(el => { if (el.parentElement !== document.body) document.body.appendChild(el); }); if (r) r.remove(); de.classList.remove('pg-al');
        if (!a.offsetWidth) return;
        let x = a.offsetLeft + a.offsetWidth + 8; const y = (a.offsetTop + a.offsetHeight / 2) + 'px', px = (el, k, v) => { if (el.style[k] !== v) el.style[k] = v; };
        if (!pbox.hidden && pbox.offsetWidth) { px(pbox, 'left', x + 'px'); px(pbox, 'top', y); if (!pbox.classList.contains('ready')) pbox.classList.add('ready'); x += pbox.offsetWidth + 8; }
        const room = de.clientWidth - 8 - x; tag.style.maxWidth = ''; tag.classList.remove('wrap');
        if (tag.offsetWidth > room) { tag.classList.add('wrap'); tag.style.maxWidth = Math.max(96, room) + 'px'; }
        px(tag, 'left', (tag.offsetWidth > room ? Math.max(8, de.clientWidth - 8 - tag.offsetWidth) : x) + 'px'); px(tag, 'top', y); if (!tag.classList.contains('placed')) tag.classList.add('placed'); };
      let q = 0; const soon = () => { if (!q) q = requestAnimationFrame(() => { q = 0; place(); }); }; window.pgPubPlace = soon;
      new MutationObserver(soon).observe(document.body, { childList: true, subtree: true }); addEventListener('resize', soon); setInterval(place, 1500); soon(); }
    try { const st = JSON.parse(txt); if (st && st.name) document.title = st.name + ' — Adventurer’s Tome'; } catch (e) {}
    return; }
  if (!PRETTY && !C && !G && !NEWQ && !PARTYQ && !JOINQ) { location.replace(location.pathname + '?g=' + (clean(lsGet(LAST_G)) || DEFAULT_G)); return; }
  if (!G && (NEWQ || PARTYQ || JOINQ)) G = DEFAULT_G;
  // old-style addresses arriving here (bookmarks, the github.io handover) switch to the clean ones
  if (PRETTY && !STANDALONE && ['c', 'g', 'new', 'admin', 'view', 'tab', 'party', 'join'].some(k => Q.has(k))) {
    if (NEWQ && Q.get('o')) try { sessionStorage.setItem('pg-newfor', JSON.stringify({ o: Q.get('o'), p: Q.get('p') || '' })); } catch (e) {}
    const to = C ? '/c/' + C : NEWQ ? '/create' : ADMINQ ? '/admin' + (TABQ ? '/' + TABQ : '') : PARTYQ ? '/party/' + PARTYQ : JOINQ ? '/join/' + JOINQ : VIEWQ !== 'mine' ? '/' + VIEWQ : '/';
    history.replaceState(null, '', to); }
  if (BAD) { sayStatus({ icon: 'lost', code: '404', title: 'This page doesn’t exist', text: 'The address may have a typo, or the page may have moved. Everything you need starts from the lobby.', btns: pgStBtn('Go back to the lobby', '/', true) }); return; }
  const user = await new Promise(res => { const u = auth.onAuthStateChanged(x => { u(); res(x); }); });
  // (test site: a Google sign-in that went through but didn't last to the next page says so, to track down why)
  if (!user && window.PG_TEST) try { const o = JSON.parse(sessionStorage.getItem('pg-si-ok') || 'null'); sessionStorage.removeItem('pg-si-ok'); if (o && Date.now() - o.t < 30000) { lsSet('pg-kicked', 'Test site: Google signed you in as ' + o.e + ', but the sign-in was gone when the page reloaded.'); console.warn('sign-in lost on reload', o); } } catch (e) {}
  if (!user) { if (PRETTY && !LOGIN) { const here = location.pathname + location.search; history.replaceState(null, '', '/login' + (here !== '/' ? '?next=' + enc(here) : '')); } signIn(auth, say); return; }
  // (Admin → Landing video → See the front page: a signed-in admin gets the front page as visitors see it, not the lobby)
  if (LOGIN && Q.get('preview')) { signIn(auth, say, true); return; }
  if (LOGIN) { pgGo(pgSafePath(Q.get('next')) || '/', true); return; } // keeps the loading screen up (no fade out and back in)
  const EMAIL = (user.email || '').toLowerCase(), IS_OWNER = user.uid === OWNER_UID;
  pgHandOut(auth);
  let IS_ADMIN = IS_OWNER, ADMINS = [];
  try { const a = await fs.collection('config').doc('admins').get(); ADMINS = ((a.exists && a.data().emails) || []).map(x => String(x).toLowerCase()); if (ADMINS.includes(EMAIL)) IS_ADMIN = true; } catch (e) {}
  const doSignOut = () => Promise.resolve((pgHandClear(), SKSNAP.clear(), window.pgLog && (lsSet('pg-off:' + EMAIL, JSON.stringify({ at: Date.now(), why: 'signout', last: window.pgSeenAt || 0 })), pgLog('signout')))).then(() => { window.__pgOut = true; return auth.signOut(); }).catch(e => { window.__pgOut = false; throw e; }).then(() => { try { localStorage.removeItem('pg-kicked'); } catch (e) {} pgGo(PRETTY ? '/login' : location.href, true); });
  // Signing out always asks first.
  const signOut = () => {
    if (document.querySelector('.pg-out')) return;
    const m = document.createElement('div'); m.className = 'pg-out'; pgOutFade(m);
    m.innerHTML = '<div class="pg-out-card" role="dialog" aria-modal="true" aria-labelledby="pg-out-h"><h2 id="pg-out-h">Sign out?</h2><p>You’ll need to sign in again to open your characters on this device.</p><div class="pg-out-row"><button class="pg-out-no">Cancel</button><button class="pg-out-yes">Sign out</button></div></div>';
    const close = () => { m.remove(); document.removeEventListener('keydown', key); };
    const key = e => { if (e.key === 'Escape') close(); };
    m.onclick = e => { if (e.target === m) close(); };
    m.querySelector('.pg-out-no').onclick = close;
    m.querySelector('.pg-out-yes').onclick = e => { e.target.disabled = true; e.target.textContent = 'Signing out…'; doSignOut(); };
    document.addEventListener('keydown', key); document.body.appendChild(m); m.querySelector('.pg-out-no').focus();
  };
  window.pgSignOut = signOut;
  // /<player>/<character>: find it among what this person may open (an admin: anyone's). "Doesn't exist" and
  // "isn't yours" look the same, so guessing addresses can't even confirm a character exists.
  if (SLUG) { const lib = fs.collection('groups/' + DEFAULT_G + '/chars'); let hits = [];
    // /character-name: the address book says which character it is (opening it still needs access to that character)
    if (!SLUG.includes('/')) { try { const r = await fs.collection('slugs').doc(SLUG).get(); if (r.exists && r.data().c) { const h = await lib.doc(r.data().c).get(); if (h.exists) hits = [h]; } } catch (e) {} }
    else try { if (IS_ADMIN) hits = (await lib.where('paths', 'array-contains', SLUG).get()).docs;
      else { const [a, b] = await Promise.all([lib.where('paths', 'array-contains', SLUG).where('owner', '==', EMAIL).get(), lib.where('viewers', 'array-contains', EMAIL).get()]);
        hits = a.docs.concat(b.docs.filter(d => (d.data().paths || []).includes(SLUG))); } } catch (e) { console.warn('find', e); }
    hits.sort((x, y) => ((y.data().path === SLUG) - (x.data().path === SLUG)) || ((y.data().updatedAt || 0) - (x.data().updatedAt || 0)));
    if (!hits.length) { sayStatus({ icon: 'nochar', title: 'No character here', text: 'There’s no character at this address that you can open. It may have been renamed or deleted, or its player hasn’t shared it with you.', btns: pgStBtn('Go back to the lobby', '/', true), foot: `Signed in as <b>${escH(EMAIL)}</b> · <a href="#" onclick="pgSignOut();return false">Sign out</a>` }); return; }
    C = hits[0].id; G = DEFAULT_G; }
  // Each account has its own record (name, email, when it joined). Made on first sign-in from the Google name; an admin
  // can rename it. "Last seen" is refreshed at most once a day to keep database writes down.
  const UREF = fs.collection('users').doc(EMAIL);
  let ME = null, NEWACCT = false, ACCT_OK = false, ACCT_ERR = '', WASOFF = false;
  try { const us = await UREF.get(); ME = us.exists ? us.data() : null;
    if (!ME) { NEWACCT = true; const nm = (user.displayName || EMAIL.split('@')[0]).slice(0, 60); ME = { email: EMAIL, name: nm, nameLower: nm.toLowerCase(), keys: searchKeys(nm, EMAIL.split('@')[0], EMAIL), createdAt: Date.now(), seenAt: Date.now() }; if (user.photoURL) ME.gpic = user.photoURL; await UREF.set(ME); }
    // "Last seen" doubles as "on the site right now": refreshed every couple of minutes while a page is showing.
    else { WASOFF = !ME.seenAt || Date.now() - ME.seenAt > 4 * 60000; }
    // One rule for "came online", whatever the page or device: an open page finds their last heartbeat (on any
    // device) 4+ minutes old. Background tabs count too (browsers may slow or freeze them), and the log says so.
    { window.pgSeenAt = (ME && ME.seenAt) || 0; let firstBeat = true;
    // seenFg: the last heartbeat from a page that was on screen (the admin Users list shows "background tab" when only hidden tabs are beating).
    // Written separately, so seenAt keeps working even before the database rules allow seenFg.
    window.pgFgAt = (ME && ME.seenFg) || 0;
    // The Roll20 companion extension says hello to sheet pages: note on their record that they have it (and which
    // version), at most once a day, so the admin Users list can show who's installed it. Nothing is sent to the extension.
    let extT = 0; addEventListener('message', e => { if (e.source !== window || !ME) return; const d = e.data; if (!d || d.__dnd20 !== 'hi' || d.dir !== 'toSheet' || d.version === 'mock') return;
      clearTimeout(extT); extT = setTimeout(extSeen, 1500); });
    // (the store copy if there is one, else the newest; "two copies" when an old hand-loaded copy answers as well)
    const extSeen = () => { const cs = pgExtCopies(); if (!cs.length || !ME) return; const v = cs[0].v, inst = cs.length > 1 ? 'two copies' : cs[0].inst;
      // an admin asked them to switch to the store copy, and they have: the prompt is done
      if (ME.extNag && inst === 'normal') { ME.extNag = 0; UREF.update({ extNag: 0 }).catch(() => {}); if (window.pgDevExtNag) window.pgDevExtNag(0); }
      if (ME.ext === v && (ME.extInst || '') === inst && Date.now() - (ME.extAt || 0) < 864e5) return;
      // the audit log: a first install, a new version, or a switch between a developer copy and the store one
      const kind = i => i === 'development' ? 'developer copy' : i === 'normal' ? 'store version' : i === 'two copies' ? 'with an old developer copy still installed' : '', ver = x => /^[\d.]+$/.test(x) ? 'v' + x : '';
      if (!ME.ext) pgLog('ext_install', { detail: [ver(v), kind(inst)].filter(Boolean).join(', ') });
      else if (ME.ext !== v || (inst && ME.extInst && ME.extInst !== inst)) pgLog('ext_update', { detail: `${ver(ME.ext) || 'an older version'}${ME.extInst && kind(ME.extInst) ? ' (' + kind(ME.extInst) + ')' : ''} → ${ver(v) || 'a new version'}${kind(inst) ? ' (' + kind(inst) + ')' : ''}` });
      ME.ext = v; ME.extInst = inst; ME.extAt = Date.now(); UREF.update({ ext: v, extAt: ME.extAt }).catch(() => {}); if (inst) UREF.update({ extInst: inst }).catch(() => {}); /* (separately, so the version is kept even where the database doesn't take the other yet) */ };
    // Opened from an icon on their home screen (the site added as an app): noted per device, once a day; the first time on
    // each kind of device goes in the audit log.
    const appCheck = () => {
    try { let ses = false; try { ses = sessionStorage.getItem('pg-app') === '1'; } catch (e) {} const appWin = ['standalone', 'minimal-ui', 'window-controls-overlay'].some(m => matchMedia('(display-mode: ' + m + ')').matches), app = ses || appWin || navigator.standalone === true; /* (an installed app's window reports one of these — Chrome and Edge 'standalone', others 'minimal-ui', apps that draw their own title bar 'window-controls-overlay'; a normal tab is 'browser') */ /* (not 'fullscreen': that's also true for a browser window someone made full screen with F11) */
      if (app) { // phone or tablet: iPhone, Android, or an iPad — which asks for desktop sites and so says it's a Mac, but
        // Macs have no touch screen, so "Mac" + touch = iPad. Windows and real Macs count as computers even with a touch screen.
        const ua = navigator.userAgent || '', touch = /iPhone|iPad|iPod|Android/i.test(ua) || (/Macintosh/.test(ua) && (navigator.maxTouchPoints || 0) > 1) || (!/Windows|Macintosh|CrOS|Linux x86/.test(ua) && pgIsPhone());
        const k = touch ? 'pwaPhone' : 'pwaPc', was = Number(ME[k]) || 0;
        if (Date.now() - was > 864e5) { ME[k] = Date.now(); UREF.update({ [k]: ME[k] }).catch(() => {}); }
        // (the activity log is set up a little further down this page's start-up, so it's written once that's ready)
        if (!was) setTimeout(() => { if (window.pgLog) window.pgLog('pwa_add', { detail: (k === 'pwaPhone' ? 'on a phone or tablet' : 'installed as an app on a computer') + ' · ' + pgDevName() + ' · seen by: ' + [ses && 'the home-screen icon’s address', appWin && 'running in its own app window (' + ['standalone', 'minimal-ui', 'window-controls-overlay'].filter(m => matchMedia('(display-mode: ' + m + ')').matches).join(', ') + ')', navigator.standalone === true && 'iPhone/iPad home-screen app'].filter(Boolean).join(', ') }); }, 800); } } catch (e) { console.warn('home screen', e); } };
    appCheck();
    // (installing in Chrome or Edge moves the open page into its own window without reloading it: notice that too)
    try { ['standalone', 'minimal-ui', 'window-controls-overlay'].forEach(m => matchMedia('(display-mode: ' + m + ')').addEventListener('change', e => { if (e.matches) appCheck(); })); } catch (e) {}
    // (the extension may already have answered before this account was loaded — as on the lobby and admin pages — so catch up, or ask again)
    if (pgExtCopies().length) extT = setTimeout(extSeen, 1500); else window.postMessage({ __dnd20: 'hello', dir: 'toExt' }, '*');
    // Only a page someone has actually looked at keeps them online. A page the browser loads out of sight (Chrome
    // preparing a page you might open from the address bar, Opera's Speed Dial refreshing its preview, a link opened in
    // a background tab) never counts, and a tab left in the background stops counting 15 minutes after it was last on
    // screen, so a forgotten tab doesn't show someone as online all day.
    let seenOnScreen = document.hidden || document.prerendering ? 0 : Date.now();
    document.addEventListener('visibilitychange', () => { if (!document.hidden) seenOnScreen = Date.now(); }, true);
    document.addEventListener('prerenderingchange', () => { if (!document.hidden) { seenOnScreen = Date.now(); window.pgBeat(true); } });
    window.pgBeat = (force) => { if (!ME) return; if (document.prerendering || !seenOnScreen || (document.hidden && Date.now() - seenOnScreen > 15 * 60000)) return;
      const now = Date.now(), last = window.pgSeenAt || 0, fg = !document.hidden, fgPrev = window.pgFgAt || 0;
      if (fg && (force || now - (window.pgFgAt || 0) >= 100000)) { window.pgFgAt = now; UREF.update({ seenFg: now }).catch(() => {}); }
      if (!force && now - last < 100000) return;
      const away = !last || now - last > 4 * 60000, first = firstBeat; firstBeat = false; window.pgSeenAt = now; UREF.update({ seenAt: now }).catch(() => {});
      { let ch = ''; try { ch = (window.sheetState && window.sheetState().name) || ''; } catch (e) {} UREF.update({ seenWhere: location.pathname.slice(0, 200), seenCh: String(ch).slice(0, 80), seenUA: navigator.userAgent.slice(0, 300) }).catch(() => {}); } UREF.update({ [pgIsPhone() ? 'seenPhone' : 'seenPc']: now }).catch(() => {});
      // …and the time before, when they went offline: logged now if nothing logged it then (a computer that went to sleep
      // or lost its connection can't say so). How: a close this device noticed, else what their last heartbeat looked like.
      if (away && !NEWACCT && last && window.pgLogOff) { let mk = null; try { mk = JSON.parse(lsGet('pg-off:' + EMAIL) || 'null'); } catch (e) {}
        const near = mk && Number(mk.last) === last;
        if (!(near && mk.why === 'signout')) pgLogOff(near ? Number(mk.at) || last : last, near ? 'by closing the site' : last - fgPrev > 3 * 60000 ? 'when their background tab stopped checking in (browser closed, computer asleep, or the tab was frozen)' : 'without closing the site (lost connection, computer went to sleep, or the browser was shut suddenly)', last); }
      if (away && !NEWACCT && window.pgLog) setTimeout(() => pgLog('online', { detail: first && window.pgSignedIn ? 'by signing in' : pgOnlineWhy(!first, document.hidden) }), first ? 400 : 0); };
    setInterval(() => window.pgBeat(), 30000); document.addEventListener('visibilitychange', () => window.pgBeat()); }
    if (IS_OWNER && ME && ME.owner !== true) UREF.update({ owner: true }).catch(() => {}); // (lets the admin page show who the owner is)
    ACCT_OK = true;
    // keep their Google account photo on file (it's their picture until they choose another)
    if (ME && user.photoURL && ME.gpic !== user.photoURL) { ME.gpic = user.photoURL; UREF.update({ gpic: user.photoURL }).catch(() => {}); } } catch (e) { ACCT_ERR = (e && e.code) || ''; console.warn('account record', e); }
  let NAME = (ME && ME.name) || user.displayName || EMAIL.split('@')[0];
  // Activity log (admins can read it): who did what, when.
  // they say they've switched to the store extension: an admin's prompt to do so is done (the automatic one still comes back if their extension still says it's a developer copy)
  window.pgExtNagClear = () => { if (ME) ME.extNag = 0; return UREF.update({ extNag: 0 }).catch(() => {}); };
  window.pgLog = (act, f = {}) => { try { const e = { at: Date.now(), by: EMAIL, byName: NAME, act };
    ['target', 'tName', 'detail'].forEach(k => { if (f[k] != null && f[k] !== '') e[k] = String(f[k]).slice(0, 1500); }); return fs.collection('audit').add(e).catch(() => {}); } catch (e) { return Promise.resolve(); } };
  // Going offline: closing the last tab of the site on this device logs it right away (when the browser lets the write
  // through); otherwise it's logged when they next come online, at the time of their last heartbeat. One entry per time
  // offline (its id is made from that heartbeat), whichever writes it first.
  { const TAB = 'pg-tab:' + Math.random().toString(36).slice(2, 10), tabBeat = () => lsSet(TAB, String(Date.now())); tabBeat(); setInterval(tabBeat, 15000);
    const others = () => { let n = 0; try { for (let i = localStorage.length - 1; i >= 0; i--) { const k = localStorage.key(i); if (!k || !k.startsWith('pg-tab:') || k === TAB) continue; if (Date.now() - Number(localStorage.getItem(k)) < 45000) n++; else localStorage.removeItem(k); } } catch (e) {} return n; };
    const offId = last => 'off_' + EMAIL.replace(/[^a-z0-9]/gi, '_').slice(0, 80) + '_' + last;
    window.pgLogOff = (at, why, last) => fs.collection('audit').doc(offId(last)).set({ at: Number(at) || Date.now(), by: EMAIL, byName: NAME, act: 'offline', detail: String(why).slice(0, 1500) }).catch(() => {});
    // following a link to another page of the site (same tab) isn't leaving it
    document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href]'); if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
      try { const u = new URL(a.href, location.href); if (u.origin === location.origin) sessionStorage.setItem('pg-nav', String(Date.now())); } catch (x) {} }, true);
    addEventListener('keydown', e => { if (e.key === 'F5' || ((e.ctrlKey || e.metaKey) && /^r$/i.test(e.key))) try { sessionStorage.setItem('pg-nav', String(Date.now())); } catch (x) {} }, true);
    // a page that comes straight back after logging "went offline" (a reload with the browser's button) says so
    { let mk = null; try { mk = JSON.parse(lsGet('pg-off:' + EMAIL) || 'null'); } catch (e) {} if (mk && mk.why === 'closed' && mk.logged && Date.now() - Number(mk.at) < 30000) { lsSet('pg-off:' + EMAIL, JSON.stringify(Object.assign(mk, { logged: false }))); setTimeout(() => window.pgLog && pgLog('online', { detail: 'again right away (the page was reloaded)' }), 500); } }
    addEventListener('pagehide', () => { try { localStorage.removeItem(TAB); } catch (e) {} if (others() || !ME) return; let nav = 0; try { nav = Number(sessionStorage.getItem('pg-nav')) || 0; } catch (e) {} if (Date.now() - nav < 6000) return; let mk = null; try { mk = JSON.parse(lsGet('pg-off:' + EMAIL) || 'null'); } catch (e) {}
      const now = Date.now(), last = window.pgSeenAt || 0; if (mk && mk.why === 'signout' && now - Number(mk.at) < 10000) return;
      lsSet('pg-off:' + EMAIL, JSON.stringify({ at: now, why: 'closed', last, logged: !!last })); if (last) pgLogOff(now, 'by closing the site (or reloading it, or going to another website)', last); }); }
  // A fresh sign-in (not just a remembered session) and a brand-new account are logged once.
  let SIGNEDIN = false; try { const ls0 = Date.parse(user.metadata.lastSignInTime || '') || 0, mark = 'pg-signin-logged'; if (Date.now() - ls0 < 180000 && lsGet(mark) !== String(ls0)) { lsSet(mark, String(ls0)); SIGNEDIN = true; pgLog(NEWACCT ? 'account' : 'signin'); } } catch (e) {}
  // Coming online (nothing from them for 4+ minutes): logged with what brought them back, once the page knows its title.
  window.pgSignedIn = SIGNEDIN; if (!NEWACCT) window.pgBeat(true);
  // An admin can sign someone out of every device, or block them. Checked now and whenever their account record changes.
  let AUTHAT = 0; try { AUTHAT = Date.parse((await user.getIdTokenResult()).authTime) || 0; } catch (e) {}
  const kicked = d => d && (d.banned === true ? 'This account has been blocked. If you think this is a mistake, contact adventurerstome@googlegroups.com.' : (Number(d.revokedAt) || 0) > AUTHAT ? 'You’ve been signed out.' : '');
  // (signing yourself out also cuts off the account record for a moment: that isn't being signed out by someone else)
  const kick = msg => { if (window.__pgOut) return; window.__pgOut = true; lsSet('pg-kicked', msg); auth.signOut().then(() => pgGo(PRETTY ? '/login' : location.href, true)); };
  // (when the database refuses even their own account record, an admin has signed them out or blocked them)
  const LOCKED = 'You’ve been signed out.';
  { const k0 = kicked(ME); if (k0) { kick(k0); return; } if (ACCT_ERR === 'permission-denied') { kick(window.PG_TEST ? 'Test site: the database turned down your account record (' + ACCT_ERR + ').' : ''); return; } }  // only an admin's sign-out or a block says why
  UREF.onSnapshot(d => { { const nm = d.exists && String(d.data().name || ''); if (nm && nm !== NAME) { const old = NAME; NAME = nm; if (ME) ME.name = nm; try { window.dispatchEvent(new CustomEvent('pg-myname', { detail: { name: nm, old } })); } catch (e) {} } } /* renamed (by an admin, or on another device): every open page picks it up straight away */ { const sa = d.exists && Number(d.data().seenAt), sf = d.exists && Number(d.data().seenFg); if (sa > (window.pgSeenAt || 0)) window.pgSeenAt = sa; if (sf > (window.pgFgAt || 0)) window.pgFgAt = sf; } const k = kicked(d.exists ? d.data() : null); if (k) kick(k); else { const u = d.exists ? d.data() : null, ra = Number(u && u.reloadAt) || 0; if (PG_RA === null) PG_RA = ra; else if (ra && ra !== PG_RA) { PG_RA = ra; location.reload(); return; } if (ME && u) ME.extNag = Number(u.extNag) || 0; if (window.pgDevExtNag) window.pgDevExtNag(Number(u && u.extNag) || 0); pgMsg(u); } }, e => { if (e && e.code === 'permission-denied') kick(LOCKED); });
  // A message from the site's admin: pops up once (on whichever device sees it first), on any page.
  // Web addresses in a message become links (opened in a new tab). Runs on already-escaped text.
  function linkify(h) { return h.replace(/\b(?:https?:\/\/|www\.)[^\s<]+/gi, u => { const tail = (u.match(/[.,;:!?)\]'"]+$/) || [''])[0], url = tail ? u.slice(0, -tail.length) : u;
    return `<a href="${/^www\./i.test(url) ? 'https://' + url : url}" target="_blank" rel="noopener noreferrer">${url}</a>${tail}`; }); }
  // Light formatting in messages and notices: **bold**, *italic*, "# " heading lines and "- " list lines.
  // A YouTube or Vimeo link on a line by itself plays right in the message (privacy-enhanced YouTube player).
  function pgVideo(line) { const u = String(line).trim().replace(/&amp;/g, '&'); if (!/^https?:\/\/\S+$/i.test(u)) return '';
    let m, src = '';
    if ((m = /^https?:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})(?:[?&#].*)?$/i.exec(u))) {
      const t = /[?&#]t=(\d+)s?/.exec(u) || /[?&]start=(\d+)/.exec(u); src = 'https://www.youtube-nocookie.com/embed/' + m[1] + '?rel=0' + (t ? '&start=' + Number(t[1]) : ''); }
    else if ((m = /^https?:\/\/(?:www\.)?vimeo\.com\/(?:video\/)?(\d{5,12})(?:\/([0-9a-f]{6,20}))?(?:[?#].*)?$/i.exec(u)) || (m = /^https?:\/\/player\.vimeo\.com\/video\/(\d{5,12})(?:\?(?:.*&)?h=([0-9a-f]{6,20}))?/i.exec(u))) src = 'https://player.vimeo.com/video/' + m[1] + (m[2] ? '?h=' + m[2] : '');
    return src ? `<div class="pgm-vid"><iframe src="${src}" title="Video" loading="lazy" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>` : ''; }
  window.pgVideoHTML = l => pgVideo(escH(l));
  function pgMark(t) { const inl = h => linkify(h.replace(/\*\*(?=\S)([^*]+?)\*\*/g, '<b>$1</b>').replace(/(^|[^*\w])\*(?=\S)([^*]+?)\*(?!\w)/g, '$1<i>$2</i>'));
    let out = '', ul = false;
    escH(String(t || '')).split('\n').forEach(l => { const li = /^\s*[-•]\s+(.*)$/.exec(l), hd = /^\s*#{1,3}\s+(.*)$/.exec(l);
      if (li) { out += (ul ? '' : '<ul>') + '<li>' + inl(li[1]) + '</li>'; ul = true; return; }
      if (ul) { out += '</ul>'; ul = false; }
      const vid = !hd && pgVideo(l); if (vid) { out += vid; return; }
      out += hd ? '<b class="pgm-hd">' + inl(hd[1]) + '</b>' : inl(l) + '<br>'; });
    return (ul ? out + '</ul>' : out).replace(/(<br>)+$/, ''); }
  window.pgMarkHTML = pgMark;
  // A notice (to everyone) has its own slot beside the personal message, so neither replaces the other; they show one after the other.
  // A notice that's revoked or replaced while it's on screen closes.
  let PGU = null;
  function pgMsg(u) { if (window.PG_AS) return; PGU = u; pgWelcome(u); const cur = document.getElementById('pg-msg');
    if (cur && cur.dataset.k === 'notice' && !(u && u.notice && u.notice.id === cur.dataset.id)) { cur.classList.add('out'); setTimeout(() => cur.remove(), 200); }
    // a welcome (or the notice after it) taken back by an admin while it's open closes too
    if (cur && u && ((cur.dataset.k === 'welcome' && (u.welcomeRevoked || (u.welcomeSeen && !cur.dataset.mine))) || ((cur.dataset.k === 'flow' || cur.dataset.k === 'notice') && (u.noticeRevoked === cur.dataset.id || (u.noticeSeen === cur.dataset.id && !cur.dataset.mine))))) { cur.classList.add('out'); setTimeout(() => cur.remove(), 200); }
    pgPop('msg', 'msgSeen', 'pg-msg-seen'); pgPop('notice', 'noticeSeen', 'pg-notice-seen'); }
  function pgPop(k, sk, lk) { const u = PGU, m = u && u[k]; if (!m || !m.id || !m.text || u[sk] === m.id) return;
    const mk = m.id + (m.rs ? '#' + m.rs : ''); // (a notice an admin re-sent counts as new on this device too)
    const seenHere = () => { try { return localStorage.getItem(lk) === mk; } catch (e) { return false; } }; if (seenHere()) return;
    const open = () => { const v = PGU && PGU[k]; if (!v || v.id !== m.id || PGU[sk] === m.id || seenHere()) return;
      if (document.getElementById('pg-load') || WEL === 'wait') return setTimeout(open, 400);
      const ex = document.getElementById('pg-msg'); if (ex) { if (ex.dataset.id !== m.id) setTimeout(open, 600); return; }
      pgCard(m, k, () => { try { localStorage.setItem(lk, mk); } catch (e) {} UREF.update({ [sk]: m.id }).catch(() => {}); }); };
    open(); }
  // First sign-in: the welcome message (admin page → Notice), then — with Next — the notice that's out right now,
  // which a new account wouldn't otherwise get (notices go to the accounts there when it's sent). Seen once.
  // An admin can reset it for someone (welcomeReset), and they see it again — on any account, however old.
  let WEL = null, WEL_R = 0; // WEL: null: not checked yet · 'wait': loading · true: shown · false: nothing to show
  function pgWelcome(u) { if (!u) return; const rs = Number(u.welcomeReset) || 0; if (WEL === false && rs && rs !== WEL_R && !u.welcomeSeen) WEL = null; if (WEL !== null) return; WEL_R = rs;
    let seen0 = ''; try { seen0 = localStorage.getItem('pg-welcome-seen') || ''; } catch (e) {}
    if (u.welcomeSeen || u.welcomeRevoked || seen0 === String(rs || 1) || !(rs || Number(u.createdAt) > Date.now() - 30 * 864e5)) { WEL = false; return; }
    WEL = 'wait'; const cfg = fs.collection('config');
    Promise.all([cfg.doc('welcome').get(), cfg.doc('notice').get().catch(() => null)]).then(([a, b]) => { const wm = a.exists && a.data(), n = b && b.exists && b.data();
      if (!wm || !wm.on || !wm.text || (!rs && Number(u.createdAt) < Number(wm.since || 0))) { WEL = false; return; }
      WEL = true; const nx = n && n.id && n.text && (PGU || {}).noticeSeen !== n.id && (PGU || {}).noticeRevoked !== n.id && !((PGU || {}).notice && PGU.notice.id === n.id) ? n : null; // (one that's on their record shows by itself)
      pgFlow(Object.assign({ id: 'welcome' }, wm), nx, () => { try { localStorage.setItem('pg-welcome-seen', String(rs || 1)); } catch (e) {} UREF.update({ welcomeSeen: Date.now() }).catch(() => {}); },
        () => { try { localStorage.setItem('pg-notice-seen', nx.id); } catch (e) {} UREF.update({ noticeSeen: nx.id }).catch(() => {}); });
    }, () => { WEL = false; });
  }
  function pgFlow(wm, nx, afterW, afterN) { const go = () => { if (document.getElementById('pg-load') || document.getElementById('pg-msg')) return setTimeout(go, 400);
      pgCard(wm, 'welcome', () => { if (afterW) afterW(); if (nx) pgCard(nx, 'notice', afterN).dataset.k = 'flow'; }, nx ? 'Next' : 'OK'); };
    go(); }
  // the pop-up itself (the admin page's Preview shows the same one, and OK just closes it)
  function pgCard(m, k, after, label) {
      const w = document.createElement('div'); w.id = 'pg-msg'; w.dataset.k = k; w.dataset.id = m.id; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true');
      const wd = Math.round(Number(m.w) || 0); if (wd >= 320 && wd <= 1600) w.style.setProperty('--pgm-w', wd + 'px'); /* a notice can say how wide its window is */
      w.innerHTML = `<div class="pgm-card"><div class="pgm-h"><span class="pgm-ic" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16v11H8l-4 4z"/></svg></span><div><b>${k === 'welcome' ? 'Welcome to Adventurer’s Tome' : (k === 'notice' ? 'Notice' : 'Message') + ' from ' + escH(m.anon ? 'Adventurer’s Tome' : (m.fromName || 'Adventurer’s Tome'))}</b><small>${escH(new Date(m.at || Date.now()).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }))}</small></div></div>
        <div class="pgm-t">${pgMark(m.text)}</div><div class="pgm-row"><button class="pgm-ok" type="button">${label || 'OK'}</button></div></div>`;
      document.body.appendChild(w); const ok = w.querySelector('.pgm-ok'); const card = w.querySelector('.pgm-card'), body = w.querySelector('.pgm-t'), shade = () => { card.classList.toggle('sc-t', body.scrollTop > 2); card.classList.toggle('sc-b', body.scrollTop + body.clientHeight < body.scrollHeight - 2); }; /* shadows under the header / above OK while there's more to scroll */
      body.addEventListener('scroll', shade, { passive: true }); shade(); setTimeout(() => { ok.focus({ preventScroll: true }); body.scrollTop = 0; shade(); }, 50); /* opens at the top of a long notice, not at its OK button */
      const done = () => { if (w._done) return; w._done = true; w.inert = true; if (after) after(); w.classList.add('out'); setTimeout(() => w.remove(), 200); };
      ok.onclick = done; w.addEventListener('keydown', e => { if (e.key === 'Escape' || e.key === 'Enter') { e.preventDefault(); done(); } }); return w; }
  const msgGone = ex => { if (!ex) return; ex.id = 'pg-msg-old'; ex.inert = true; ex.classList.add('out'); setTimeout(() => ex.remove(), 200); }; // (it keeps its look as it fades, but can't be used)
  window.pgPreviewWelcome = (wm, nx) => { msgGone(document.getElementById('pg-msg')); pgFlow(Object.assign({ id: 'preview' }, wm), nx ? Object.assign({ id: 'preview2' }, nx) : null);
    setTimeout(() => { const c = document.getElementById('pg-msg'); if (c) c.dataset.k = 'preview'; }, 0); };
  // Bug reports: a small window (the bug button on a sheet, or Contact) that lands in the admin page's Bug reports
  // tab. When an admin marks one fixed, its sender gets a note in the corner — on whatever page is open, right away or
  // the next time they open the site.
  const bugsCol = fs.collection('bugs'), bugSeq = fs.collection('config').doc('bugseq');
  // Ticket attachments: up to 4, each kept as a data URL in bugs/{id}/files/{0-3} (one Firestore document each, so
  // under ~1 MB). Screenshots and other pictures are shrunk to fit; any other file has to be small enough as it is.
  // Pictures in a reply (up to 3) go in the reply itself, so they're shrunk more.
  const BUG_MAX = 4, BUG_RAW = 640 * 1024, bugKB = n => n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
  const readURL = f => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(f); });
  const bugShrink = async (f, max = BUG_RAW) => { const src = await readURL(f), im = new Image(); await new Promise((res, rej) => { im.onload = res; im.onerror = rej; im.src = src; });
    for (const [side, q] of [[1800, .86], [1600, .8], [1280, .75], [1024, .7], [800, .65], [640, .6]]) { const k = Math.min(1, side / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      let d = c.toDataURL('image/webp', q); if (!/^data:image\/webp/.test(d)) d = c.toDataURL('image/jpeg', q);
      if (d.length * .75 <= max) return { data: d, type: d.slice(5, d.indexOf(';')), size: Math.round(d.length * .75), w: c.width, h: c.height }; }
    throw new Error('too big'); };
  const bugFile = async f => { const name = String(f.name || 'pasted image').slice(0, 120);
    if (/^image\/(png|jpe?g|webp|bmp|avif)$/i.test(f.type)) return Object.assign({ name }, await bugShrink(f));
    if (f.size > BUG_RAW) throw new Error(`${name} is ${bugKB(f.size)} — files other than pictures can be up to ${bugKB(BUG_RAW)}.`);
    const d = await readURL(f); return { name, type: String(f.type || 'application/octet-stream').slice(0, 100), size: f.size, data: d, w: 0, h: 0 }; };
  const shotName = (f, i, n) => { const t = new Date(), p2 = x => String(x).padStart(2, '0'); return /^image\//.test(f.type) && (!f.name || /^image\.\w+$/i.test(f.name)) ? new File([f], `Screenshot ${t.getFullYear()}-${p2(t.getMonth() + 1)}-${p2(t.getDate())} ${p2(t.getHours())}.${p2(t.getMinutes())}.${p2(t.getSeconds())}${n > 1 ? ' (' + (i + 1) + ')' : ''}.png`, { type: f.type }) : f; };
  const clipFiles = cd => { let fs1 = [...(cd.files || [])]; if (!fs1.length) fs1 = [...(cd.items || [])].filter(it => it.kind === 'file').map(it => it.getAsFile()).filter(Boolean); return fs1; };
  // A new ticket takes the next number for its type (BUG-1, BUG-2…, FEAT-1…). If the database can't hand one out (its
  // rules not published yet), the ticket is sent without one and an admin's page numbers it.
  const bugCreate = async d => { const ty = PGT.ty(d);
    try { let ref = null; await fs.runTransaction(async tx => { const s = await tx.get(bugSeq), n = (s.exists ? Number(s.data()[ty]) || 0 : 0) + 1; ref = bugsCol.doc(PGT.PFX[ty] + '-' + n);
        tx.set(bugSeq, { [ty]: n }, { merge: true }); tx.set(ref, Object.assign({}, d, { type: ty, status: 'todo', num: n, rAt: d.at })); }); return ref; }
    catch (x) { const o = Object.assign({}, d, { status: 'open' }); delete o.type; return bugsCol.add(o); } };
  // Your tickets: kept live. Each shows its status and history; a note comes when its status changes, someone replies,
  // or a possible fix asks whether it works now.
  let MYBUGS = [], BW = null; const MYF = { q: '', st: 'open' }; // (BW: the open Bugs window's controls; MYF: the list's search and filter)
  const seenKey = id => 'pg-bugview-' + id, tGet = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }, tSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const bugUnread = b => (Number(b.upd) || 0) > (Number(tGet(seenKey(b.id))) || 0) && (Number(b.upd) || 0) > (Number(b.at) || 0);
  const bugAns = b => { const l = tGet('pg-bugcheck-' + b.id); return b.check && b.checkAt >= (b.maybeAt || 0) ? b.check : (l.split('|')[1] >= String(b.maybeAt || 0) ? l.split('|')[0] : ''); };
  const toCheck = b => PGT.st(b) === 'maybe' && !bugAns(b);
  window.pgBugCheck = async (id, verdict) => { const b = MYBUGS.find(x => x.id === id); if (!b) return; const t = Date.now();
    tSet('pg-bugcheck-' + id, verdict + '|' + t);
    try { await bugsCol.doc(id).update({ check: verdict, checkAt: t, seen: true, rAt: t }); bugsCol.doc(id).collection('events').add({ at: t, by: EMAIL, name: String(NAME || '').slice(0, 60), admin: false, kind: 'check', text: verdict }).catch(() => {}); }
    catch (x) { // (until the database allows the answer on the ticket itself, it goes in as a short new ticket)
      try { await bugCreate({ sum: ((verdict === 'works' ? 'Fix works: ' : 'Still broken: ') + (PGT.key(b) ? PGT.key(b) + ' ' : '') + (b.sum || '')).slice(0, 120), desc: `Answer to the "possible fix" note for: ${b.sum || ''}`.slice(0, 20000), by: EMAIL, byName: String(NAME || '').slice(0, 60), at: t, where: '/', ch: '', ua: navigator.userAgent.slice(0, 300), type: 'feedback' }); }
      catch (y) { pgCorner('<b>Couldn’t send that.</b><div class="det">Try again in a little while.</div>'); return; } }
    pgCorner(verdict === 'works' ? `<b>Great, thanks for checking!</b>` : `<b>Thanks, we’ll take another look.</b><div class="det">You can say what still happens in its thread.</div>`, 8000);
    paintMyBugs(); };
  const bugAsk = id => `<div class="pg-bugq" data-bugq="${escH(id)}"><button type="button" data-bugv="works">It works now</button><button type="button" data-bugv="broken">Still broken</button></div>`;
  const wireAsk = el => el.querySelectorAll('[data-bugv]').forEach(btn => btn.onclick = e => { e.stopPropagation(); const q = btn.closest('[data-bugq]'); q.querySelectorAll('button').forEach(x => x.disabled = true); window.pgBugCheck(q.dataset.bugq, btn.dataset.bugv).then(() => { const n = btn.closest('.pg-ctoast'); if (n) n.remove(); }); });
  const tyChip = b => `<span class="pgt-ty" data-ty="${PGT.ty(b)}">${PGT.ICON[PGT.ty(b)]}${PGT.TY[PGT.ty(b)]}</span>`, stChip = b => `<span class="pgt-st" data-st="${PGT.st(b)}">${PGT.ST[PGT.st(b)]}</span>`;
  // the list of your tickets, and the button that opens it (with how many have news or wait for your answer)
  // The bug button (on a sheet and the DM's Desk; in the account menu, and on its button, elsewhere) shows how many of
  // your tickets have news you haven't opened, or a fix waiting for your answer.
  let BUGNEWS = 0;
  const BUGBTN = '[data-act="bugreport"], [data-ha="bugs"]';
  const bugBadges = () => { const n = BUGNEWS, lbl = n ? String(Math.min(n, 99)) : null, own = [...document.querySelectorAll(BUGBTN)].some(x => x.offsetParent && x.matches('[data-act="bugreport"]'));
    document.querySelectorAll(BUGBTN + ', .hub-acct').forEach(x => { const v = x.matches('.hub-acct') && own ? null : lbl; if ((x.getAttribute('data-pgbn') || null) !== v) { if (v) x.setAttribute('data-pgbn', v); else x.removeAttribute('data-pgbn'); }
      const al = x.getAttribute('aria-label'); if (x.matches('[data-act="bugreport"]') && al) { const base = al.replace(/ \(\d+ new\)$/, ''); x.setAttribute('aria-label', v ? `${base} (${v} new)` : base); } }); };
  { let q = 0; new MutationObserver(() => { if (!q) q = requestAnimationFrame(() => { q = 0; if (BUGNEWS || document.querySelector('[data-pgbn]')) bugBadges(); }); }).observe(document.documentElement, { childList: true, subtree: true }); }
  function paintMyBugs() {
    const L = MYBUGS.slice().sort((a, b) => (Number(b.upd || b.rAt || b.at) || 0) - (Number(a.upd || a.rAt || a.at) || 0)), ask = L.filter(toCheck).length, news = L.filter(b => bugUnread(b) && !toCheck(b)).length;
    BUGNEWS = ask + news; bugBadges();
    document.querySelectorAll('.pg-bug-mine').forEach(btn => { const bd = btn.querySelector('.pg-mybn'); bd.hidden = !L.length; bd.textContent = ask ? ask + ' to check' : news ? news + ' new' : L.length; bd.classList.toggle('ask', !!(ask || news)); });
    const box = document.querySelector('.pg-myl'); if (!box) return;
    // (laid out like a help desk's request list: type, reference, summary, status, last update)
    const q = MYF.q.trim().toLowerCase(), R = L.filter(b => (MYF.st === 'all' || !PGT.closed(b)) && (!q || [PGT.key(b), b.sum, b.desc].some(v => String(v || '').toLowerCase().includes(q))));
    const tools = box.querySelector('.pg-myf');
    if (!tools) box.innerHTML = `<div class="pg-myf"><label class="pg-myq"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input type="search" placeholder="Ticket contains…" aria-label="Search your tickets" autocomplete="off"></label><select class="pg-mys" aria-label="Show"><option value="open">Status: Open tickets</option><option value="all">Status: All tickets</option></select></div><div class="pg-myrows"></div>`;
    const qi = box.querySelector('.pg-myq input'), si = box.querySelector('.pg-mys'); if (document.activeElement !== qi) qi.value = MYF.q; si.value = MYF.st;
    qi.oninput = () => { MYF.q = qi.value; paintMyBugs(); }; si.onchange = () => { MYF.st = si.value; paintMyBugs(); };
    const rowsEl = box.querySelector('.pg-myrows'), rowsH = !L.length ? '<p class="pg-myb-none">You haven’t sent any tickets yet. When you do, they show up here with their status and any replies.</p>'
      : !R.length ? `<p class="pg-myb-none">${MYF.st === 'open' && !q ? 'No open tickets. <button type="button" class="pg-myb-chg" data-all="1">Show all your tickets</button>' : 'Nothing matches.'}</p>`
      : `<table class="pg-myt-t"><thead><tr><th>Type</th><th>Reference</th><th>Summary</th><th>Status</th><th>Updated</th></tr></thead><tbody>${R.map(b => { const nw = bugUnread(b) || toCheck(b);
          return `<tr class="${nw ? 'new' : ''}"><td class="pg-mt-ty"><span class="pgt-ty" data-ty="${PGT.ty(b)}" title="${PGT.TY[PGT.ty(b)]}">${PGT.ICON[PGT.ty(b)]}</span></td><td class="pg-mt-k">${escH(PGT.key(b) || '—')}</td>
            <td class="pg-mt-s"><button type="button" class="pg-mt-open" data-tid="${escH(b.id)}">${escH(b.sum || '')}</button>${nw ? `<i class="pg-myt-dot">${toCheck(b) ? 'Check the fix' : 'New'}</i>` : ''}</td><td>${stChip(b)}</td><td class="pg-mt-d">${PGT.day(b.upd || b.rAt || b.at)}</td></tr>`; }).join('')}</tbody></table>`;
    // (only redrawn when something in it changed, so a click on a row is never lost to a redraw in the middle of it)
    if (rowsEl._h !== rowsH) { rowsEl._h = rowsH; rowsEl.innerHTML = rowsH; }
    const all = box.querySelector('[data-all]'); if (all) all.onclick = () => { MYF.st = 'all'; paintMyBugs(); };
    // (a press that starts and ends on the same row opens it; the window coming to the front as it's pressed can keep the
    // browser from counting it as a click)
    const openT = id => { if (BW && !(BW.view === 'ticket' && BW.tid === id)) BW.show('ticket', id); };
    box.querySelectorAll('[data-tid]').forEach(b => { b.onclick = () => openT(b.dataset.tid); });
    // (a press or tap that didn't move: lifting a finger after scrolling the list never opens a row)
    let down = null; rowsEl.onpointerdown = e => { down = e.button === 0 && e.target.closest ? { tr: e.target.closest('tr'), x: e.clientX, y: e.clientY, st: rowsEl.scrollTop } : null; };
    rowsEl.onpointercancel = () => { down = null; }; rowsEl.onscroll = () => { if (down && Math.abs(rowsEl.scrollTop - down.st) > 2) down = null; };
    rowsEl.onpointerup = e => { const d = down; down = null; if (!d || Math.hypot(e.clientX - d.x, e.clientY - d.y) > (e.pointerType === 'mouse' ? 6 : 10) || Math.abs(rowsEl.scrollTop - d.st) > 2) return; const tr = e.target.closest && e.target.closest('tr'), bt = tr && tr.querySelector('[data-tid]'); if (tr && tr === d.tr && bt) openT(bt.dataset.tid); };
    if (BW && BW.view === 'ticket') BW.paintTicket(); }
  window.pgBugReport = (view, tid) => { if (document.querySelector('.pg-out')) { if (BW && view) BW.show(view, tid); return; } const m = document.createElement('div'); m.className = 'pg-out'; m.dataset.k = 'bug'; pgOutFade(m);
    const arrow = d => `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
    m.innerHTML = `<div class="pg-out-card pg-bug-card" role="dialog" aria-modal="true" aria-labelledby="pg-bug-h"><h2 id="pg-bug-h">Bugs, ideas &amp; feedback</h2>
      <button type="button" class="pg-bug-mine"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6h.01M4 12h.01M4 18h.01"/></svg><span class="pg-bmt">Your tickets</span><b class="pg-mybn" hidden></b><svg class="pg-bmc" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></button>
      <div class="pg-myview" hidden><button type="button" class="pg-bug-back" data-go="form">${arrow('m15 6-6 6 6 6')}New ticket</button><div class="pg-myl"></div></div>
      <div class="pg-tview" hidden><button type="button" class="pg-bug-back" data-go="list">${arrow('m15 6-6 6 6 6')}All your tickets</button><div class="pg-tbody"></div></div>
      <div class="pg-bug-form">
      <p class="pg-bintro">Something not working right? Want a new feature? Or anything else you want to say about the site, good or bad? Tell us here. You’ll get a note when we get to it, and you can follow it under Your tickets.</p>
      ${IS_OWNER ? `<div class="pg-bug-l pg-bfor"><span id="pg-bfor-l">Reporter</span><div class="pg-bfor-f"></div><small class="pg-bug-hint">Only you see this. Pick someone to send it as them.</small></div>` : ''}
      <label class="pg-bug-l">Summary<input class="pg-bug-s" maxlength="120" placeholder="e.g. Spell slots don’t come back" autocomplete="off"></label>
      <div class="pg-btype" role="radiogroup" aria-label="What is it?">${Object.entries({ bug: 'Bug', feature: 'Feature', feedback: 'Feedback', help: 'Help' }).map(([k, n], i) => `<button type="button" role="radio" data-ty="${k}" aria-checked="${!i}" title="${PGT.TY[k]}">${PGT.ICON[k]}${n}</button>`).join('')}</div>
      <label class="pg-bug-l">Details<textarea class="pg-bug-d" rows="6" placeholder="What you did, what you expected, and what happened instead."></textarea></label>
      <div class="pg-bug-l pg-bug-att">Attachments <span class="pg-bug-opt">optional</span>
        <div class="pg-bug-fl"></div>
        <button type="button" class="pg-bug-add"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5l-8.6 8.6a5.5 5.5 0 0 1-7.8-7.8l8.6-8.6a3.7 3.7 0 0 1 5.2 5.2l-8.6 8.6a1.8 1.8 0 0 1-2.6-2.6l8-8"/></svg>Attach a screenshot or file</button><input type="file" class="pg-bug-in" multiple hidden>
        <small class="pg-bug-hint">${matchMedia('(hover: hover)').matches ? `Press <kbd>${/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl'}</kbd>+<kbd>V</kbd> to paste a screenshot, or drop files here. ` : ''}<span style="white-space:nowrap">Up to ${BUG_MAX}.</span></small></div>
      <div class="pg-out-row"><button class="pg-out-no">Cancel</button><button class="pg-out-yes" disabled>Send</button></div></div></div>`;
    let evOff = null; const close = () => { if (evOff) evOff(); BW = null; m.remove(); document.removeEventListener('keydown', key); }, key = e => { if (e.key === 'Escape') close(); };
    const sm = m.querySelector('.pg-bug-s'), ds = m.querySelector('.pg-bug-d'), ok = m.querySelector('.pg-out-yes'); let TYPE = 'bug';
    const PH = { bug: ['e.g. Spell slots don’t come back', 'What you did, what you expected, and what happened instead.'], feature: ['e.g. Add a map tool', 'What you’d like, and what it would help you do.'], feedback: ['e.g. The new notes are great', 'Anything you want to tell us, good or bad.'], help: ['e.g. How do I share a character?', 'What you’re trying to do, and where you got stuck.'] };
    m.querySelectorAll('.pg-btype [data-ty]').forEach(b => b.onclick = () => { TYPE = b.dataset.ty; m.querySelectorAll('.pg-btype [data-ty]').forEach(x => x.setAttribute('aria-checked', x === b)); sm.placeholder = PH[TYPE][0]; ds.placeholder = PH[TYPE][1]; });
    sm.oninput = () => { ok.disabled = !sm.value.trim() || busy > 0; }; m.onclick = e => { if (e.target === m) close(); }; m.querySelector('.pg-out-no').onclick = close;
    const FILES = [], fl = m.querySelector('.pg-bug-fl'), fin = m.querySelector('.pg-bug-in'), addB = m.querySelector('.pg-bug-add'), att = m.querySelector('.pg-bug-att'); let busy = 0;
    const drawF = () => { fl.innerHTML = FILES.map((f, i) => `<div class="pg-bug-f">${f.w ? `<img src="${f.data}" alt="">` : '<span class="pg-bug-fi"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/></svg></span>'}<span class="pg-bug-fn"><b>${escH(f.name)}</b><small>${bugKB(f.size)}</small></span><button type="button" class="pg-bug-rm" data-i="${i}" aria-label="Remove ${escH(f.name)}">✕</button></div>`).join('') + (busy ? '<div class="pg-bug-f wait">Adding…</div>' : '');
      fl.querySelectorAll('.pg-bug-rm').forEach(b => b.onclick = () => { FILES.splice(Number(b.dataset.i), 1); drawF(); }); addB.hidden = FILES.length + busy >= BUG_MAX; ok.disabled = !sm.value.trim() || busy > 0; };
    const addFiles = async list => { const fs0 = [...list].filter(f => f && f.size).slice(0, Math.max(0, BUG_MAX - FILES.length - busy)); if (list.length && !fs0.length) { pgCorner(`<b>That’s the most attachments.</b><div class="det">A ticket can have up to ${BUG_MAX}.</div>`); return; }
      busy += fs0.length; drawF();
      for (const f of fs0) { try { FILES.push(await bugFile(f)); } catch (x) { pgCorner('<b>Couldn’t attach that.</b><div class="det">' + escH(x && x.message && x.message !== 'too big' ? x.message : (f.name || 'The picture') + ' is too big to attach.') + '</div>'); } busy--; drawF(); } };
    addB.onclick = () => fin.click(); fin.onchange = () => { addFiles(fin.files); fin.value = ''; };
    // Paste a screenshot (or copied files) anywhere in the form, even while typing in Details; in a ticket, into the reply
    m.addEventListener('paste', e => { const cd = e.clipboardData; if (!cd) return; const fs1 = clipFiles(cd); if (!fs1.length) return; e.preventDefault();
      const named = fs1.map((f, i) => shotName(f, i, fs1.length)); if (BW && BW.view === 'ticket') BW.addPics(named); else if (BW && BW.view === 'form') addFiles(named); });
    att.addEventListener('dragover', e => { e.preventDefault(); att.classList.add('drop'); }); att.addEventListener('dragleave', () => att.classList.remove('drop'));
    att.addEventListener('drop', e => { e.preventDefault(); att.classList.remove('drop'); addFiles((e.dataTransfer && e.dataTransfer.files) || []); });
    // Sending it as someone else (the site's creator only): it's theirs as if they'd sent it. Where they were and their
    // browser come from their open page if they're online right now; otherwise those are left blank.
    let FOR = null, FORQ = null; const forBox = m.querySelector('.pg-bfor-f');
    const forPaint = () => { if (!forBox) return; const who = FOR || { em: EMAIL, nm: String(NAME || EMAIL.split('@')[0]), a: avaOf(ME) };
      if (!FORQ) { forBox.innerHTML = `<button type="button" class="pg-bfor-v" aria-labelledby="pg-bfor-l">${avaHTML(who.nm, who.em, who.a.pic || '', 'pg-bfor-av', '', who.a)}<span><b>${escH(who.nm)}${FOR ? '' : ' (you)'}</b><small>${escH(who.em)}</small></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4"/></svg></button>`;
        forBox.querySelector('button').onclick = () => { FORQ = { q: '', rows: null, hi: 0 }; forPaint(); forFind(''); }; return; }
      const rows = !FORQ.rows ? '<p class="pg-bfor-m">Searching…</p>' : !FORQ.rows.length ? '<p class="pg-bfor-m">No one matches.</p>' : FORQ.rows.map((r, k) => `<button type="button" role="option" tabindex="-1" class="pg-bfor-o${k === FORQ.hi ? ' hi' : ''}" data-k="${k}">${avaHTML(r.nm, r.em, r.a.pic || '', 'pg-bfor-av', '', r.a)}<span><b>${escH(r.nm)}${r.em === EMAIL ? ' (you)' : ''}</b><small>${escH(r.em)}${r.on ? ' · online' : ''}</small></span>${r.on ? '<i class="pg-bfor-on" title="Online now"></i>' : ''}</button>`).join('');
      const keepV = forBox.querySelector('input'); const v = keepV ? keepV.value : FORQ.q;
      forBox.innerHTML = `<div class="pg-bfor-pk"><label class="pg-bfor-in">${avaHTML(who.nm, who.em, who.a.pic || '', 'pg-bfor-av', '', who.a)}<input type="text" role="combobox" aria-expanded="true" aria-labelledby="pg-bfor-l" autocomplete="off" spellcheck="false" placeholder="Search people"></label><div class="pg-bfor-l" role="listbox">${rows}</div></div>`;
      const inp = forBox.querySelector('input'), list = forBox.querySelector('.pg-bfor-l'); inp.value = v; inp.focus(); inp.setSelectionRange(v.length, v.length);
      const pick = k => { const r = FORQ.rows && FORQ.rows[k]; FORQ = null; FOR = r && r.em !== EMAIL ? r : null; forPaint(); sm.focus(); };
      const mark = () => list.querySelectorAll('[data-k]').forEach((o, k) => { o.classList.toggle('hi', k === FORQ.hi); if (k === FORQ.hi) o.scrollIntoView({ block: 'nearest' }); });
      let t = null; inp.oninput = () => { FORQ.q = inp.value; FORQ.hi = 0; clearTimeout(t); t = setTimeout(() => forFind(inp.value), 200); };
      inp.onkeydown = e => { const n = (FORQ.rows || []).length;
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (n) { FORQ.hi = (FORQ.hi + (e.key === 'ArrowDown' ? 1 : n - 1)) % n; mark(); } }
        else if (e.key === 'Enter') { e.preventDefault(); if (n) pick(FORQ.hi); }
        else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); FORQ = null; forPaint(); } };
      inp.onblur = () => setTimeout(() => { if (FORQ && !forBox.contains(document.activeElement)) { FORQ = null; forPaint(); } }, 150);
      list.onmousedown = e => e.preventDefault(); list.querySelectorAll('[data-k]').forEach(o => o.onclick = () => pick(Number(o.dataset.k))); };
    const forFind = async q => { const me = FORQ; if (!me) return; const v = String(q || '').trim().toLowerCase(); let docs = [];
      try { const col = fs.collection('users'); docs = (await (v ? col.where('keys', 'array-contains', v.slice(0, 24)).limit(25) : col.orderBy('seenAt', 'desc').limit(25)).get()).docs; } catch (e) { docs = []; }
      if (FORQ !== me || me.q.trim().toLowerCase() !== v) return;
      me.rows = docs.map(d => { const u = d.data() || {}; return { em: d.id, nm: String(u.name || d.id.split('@')[0]).slice(0, 60), a: avaOf(u), on: !!(u.seenAt && Date.now() - u.seenAt < 4 * 60000), u }; }); me.hi = 0; forPaint(); };
    forPaint();
    ok.onclick = async () => { ok.disabled = true; ok.textContent = 'Sending…'; let ch = ''; try { ch = (window.sheetState && window.sheetState().name) || ''; } catch (e) {}
      let by = EMAIL, byName = String(NAME || '').slice(0, 60), where = location.pathname.slice(0, 200), ua = navigator.userAgent.slice(0, 300);
      if (FOR) { let u = FOR.u; try { const d = await fs.collection('users').doc(FOR.em).get(); if (d.exists) u = d.data(); } catch (e) {}
        const on = !!(u && u.seenAt && Date.now() - u.seenAt < 4 * 60000); by = FOR.em; byName = String((u && u.name) || FOR.nm).slice(0, 60);
        where = on && /^\/(?![\/\\])/.test(u.seenWhere || '') ? String(u.seenWhere).slice(0, 200) : ''; ch = on ? String(u.seenCh || '') : ''; ua = on ? String(u.seenUA || '').slice(0, 300) : ''; }
      try { const ref = await bugCreate(Object.assign({ sum: sm.value.trim().slice(0, 120), desc: ds.value.trim().slice(0, 20000), by, byName, at: Date.now(), ch: String(ch).slice(0, 80), ua, type: TYPE }, where ? { where } : {}, FILES.length ? { files: FILES.length } : {}));
        let lost = 0; for (let i = 0; i < FILES.length; i++) { const f = FILES[i]; try { await ref.collection('files').doc(String(i)).set({ name: f.name, type: f.type, size: f.size, data: f.data, w: f.w, h: f.h }); } catch (x) { console.warn('bug file', x); lost++; } }
        const k = /^(BUG|FEAT|FDBK|HELP)-\d+$/.test(ref.id) ? ref.id : '';
        close(); pgCorner(lost ? `<b>It was sent${k ? ' as ' + k : ''}, but ${lost === 1 ? 'an attachment' : lost + ' attachments'} didn’t go with it.</b><div class="det">You can add pictures in its thread.</div>` : `<b>Thanks, it was sent${k ? ' as ' + k : ''}.</b><div class="det">We’ll let you know when we get to it. You can follow it under Your tickets.</div>`); }
      catch (x) { ok.disabled = false; ok.textContent = 'Send'; pgCorner('<b>Couldn’t send it.</b><div class="det">' + escH(x && x.code === 'permission-denied' ? 'Try again in a little while.' : (x && x.message) || x) + '</div>'); } };
    // ---- one ticket: its status, details, history and thread, and a reply box ----
    const tview = m.querySelector('.pg-tbody'); let TID = '', EVS = [], PICS1 = [], pbusy = 0, draft = '';
    const evHTML = e => { const who = e.admin ? `${escH(e.name || 'Adventurer’s Tome')}<i class="pgt-team">Team</i>` : 'You', at = PGT.day(e.at, true);
      if (e.kind === 'status') return `<li class="pgt-ev sys">${who === 'You' ? 'You' : escH(e.name || 'The team')} moved it to ${`<span class="pgt-st" data-st="${escH(e.to)}">${PGT.ST[e.to] || escH(e.to)}</span>`}<small>${at}</small>${e.text ? `<div class="pgt-msg">${escH(e.text)}</div>` : ''}</li>`;
      if (e.kind === 'type') return `<li class="pgt-ev sys">${escH(e.name || 'The team')} changed it to ${PGT.TY[e.to] || escH(e.to)}${e.text ? ` (${escH(e.text)})` : ''}<small>${at}</small></li>`;
      if (e.kind === 'reporter') return '';
      if (e.kind === 'edit') return `<li class="pgt-ev sys">${escH(e.name || 'The team')} ${e.field === 'desc' ? 'updated the details' : 'changed the summary'}<small>${at}</small></li>`;
      if (e.kind === 'check') return `<li class="pgt-ev sys">You said ${e.text === 'works' ? 'the fix works' : 'it’s still broken'}<small>${at}</small></li>`;
      // a message, laid out like a chat: their picture, then their name, badge and time, with the message under it
      const me = !e.admin, av = me ? avaOf(ME) : (e.ava || {}), nm = me ? (NAME || e.name || 'You') : (e.name || 'Adventurer’s Tome');
      return `<li class="pgt-ev pgt-chat${e.admin ? ' team' : ' me'}">${avaHTML(nm, me ? EMAIL : e.by, av.pic || '', 'pgt-av', '', av)}<div class="pgt-who"><b>${escH(nm)}</b>${e.own ? TOME_BADGE : e.admin ? '<i class="pgt-team">Team</i>' : ''}<small>${at}${e.edAt ? ' <i class="pgt-edited">(edited)</i>' : ''}</small></div>${e.text ? `<div class="pgt-msg">${escH(e.text)}</div>` : ''}${(e.pics || []).length ? `<div class="pgt-pics">${e.pics.map((p, i) => `<button type="button" class="pgt-pic" data-ev="${escH(e.id)}" data-i="${i}"><img src="${escH(p.data)}" alt="${escH(p.name || 'picture')}"></button>`).join('')}</div>` : ''}</li>`; };
    // Activity has two tabs: Comments (the conversation, and where you reply) and History (what changed, and when)
    let PTAB = 'c'; const isCmt = e => !e.kind || e.kind === 'comment';
    const paintTicket = () => { const b = MYBUGS.find(x => x.id === TID); if (!b) { tview.innerHTML = '<p class="pg-myb-none">This ticket isn’t here any more.</p>'; return; }
      const box = tview.querySelector('.pgt-reply textarea'); if (box) draft = box.value;
      const st = PGT.st(b), a = st === 'maybe' ? bugAns(b) : '';
      const EC = EVS.filter(e => isCmt(e)), EH = EVS.filter(e => !isCmt(e) && evHTML(e));
      const me = String(NAME || EMAIL || 'You'), ini = me.split(/[\s@._-]+/).filter(Boolean).slice(0, 2).map(x => x[0].toUpperCase()).join('') || '?';
      tview.innerHTML = `<h3 class="pgt-sum">${escH(b.sum || '')}</h3><div class="pgp-cols"><div class="pgp-main"><div class="pgp-box"><div class="pgp-raised"><span class="pgp-ava">${escH(ini)}</span><span><b>You</b> raised this on ${PGT.day(b.at, true)}</span></div>
        <div class="pgp-lbl">What is it?</div><p class="pgp-txt">${PGT.TY[PGT.ty(b)]}</p>
        <div class="pgp-lbl">Details</div>${b.desc ? `<p class="pgp-txt pgt-desc">${escH(b.desc)}</p>` : '<p class="pgp-txt pgp-dim">No details.</p>'}
        ${b.files ? '<div class="pgp-lbl">Attachments</div>' : ''}<div class="pgt-atts"></div></div>
        ${st === 'maybe' ? (a ? `<div class="pgt-check">A possible fix went in ${PGT.day(b.maybeAt)}. You said <b>${a === 'works' ? 'it works now' : 'it’s still broken'}</b>. <button type="button" class="pg-myb-chg">Change answer</button></div>` : `<div class="pgt-check ask">A possible fix went in ${PGT.day(b.maybeAt)}, but it hasn’t been tested yet. Does it work for you now?${bugAsk(b.id)}</div>`) : st === 'wont' && b.reason ? `<div class="pgt-check">${escH(b.reason)}</div>` : ''}
        <h4 class="pgp-h">Activity</h4><div class="pgt-tabs" role="tablist" aria-label="Activity"><button type="button" role="tab" data-ptab="c" aria-selected="${PTAB === 'c'}" class="${PTAB === 'c' ? 'on' : ''}">Comments<span>${EC.length}</span></button><button type="button" role="tab" data-ptab="h" aria-selected="${PTAB === 'h'}" class="${PTAB === 'h' ? 'on' : ''}">History<span>${EH.length + 1}</span></button></div>
        <div class="pgt-pane"${PTAB === 'c' ? '' : ' hidden'}><ul class="pgt-evs">${EC.slice().reverse().map(evHTML).join('') || '<li class="pgt-ev sys pgp-dim">No comments yet.</li>'}</ul>
        <div class="pgt-reply pgp-reply"><span class="pgp-ava">${escH(ini)}</span><div class="pgp-rbox"><textarea rows="1" maxlength="10000" placeholder="Add a comment"></textarea><div class="pgt-rpics"></div><div class="pgt-rrow"><button type="button" class="pgt-rpic"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></svg>Upload</button><input type="file" accept="image/*" multiple hidden><button type="button" class="pgt-send" disabled>Send</button></div></div></div></div>
        <div class="pgt-pane"${PTAB === 'h' ? '' : ' hidden'}><ul class="pgt-evs">${EH.slice().reverse().map(evHTML).join('')}<li class="pgt-ev sys">You sent it<small>${PGT.day(b.at, true)}</small></li></ul></div></div>
        <aside class="pgp-side"><div class="pgp-f"><small>Status</small>${stChip(b)}</div><div class="pgp-f"><small>Type</small><span class="pgp-ty">${tyChip(b)}</span></div>${PGT.key(b) ? `<div class="pgp-f"><small>Reference</small><span class="pgt-key">${escH(PGT.key(b))}</span></div>` : ''}
          <div class="pgp-f"><small>Updated</small><span>${PGT.day(b.upd || b.rAt || b.at, true)}</span></div></aside></div>`;
      const ta = tview.querySelector('.pgt-reply textarea'), send = tview.querySelector('.pgt-send'), pin = tview.querySelector('.pgt-reply input[type=file]');
      ta.value = draft; const can = () => { send.disabled = pbusy > 0 || (!ta.value.trim() && !PICS1.length); }, grow = () => { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight + 2, 240) + 'px'; }; ta.oninput = () => { draft = ta.value; can(); grow(); }; can(); if (draft) grow();
      tview.querySelector('.pgt-rpic').onclick = () => pin.click(); pin.onchange = () => { addPics([...pin.files]); pin.value = ''; };
      tview.querySelectorAll('[data-ptab]').forEach(t => t.onclick = () => { PTAB = t.dataset.ptab; paintTicket(); });
      drawPics(); wireAsk(tview); const chg = tview.querySelector('.pg-myb-chg'); if (chg) chg.onclick = () => { chg.insertAdjacentHTML('afterend', bugAsk(b.id)); wireAsk(chg.parentNode); chg.remove(); };
      tview.querySelectorAll('.pgt-pic').forEach(p => p.onclick = () => { const e = EVS.find(x => x.id === p.dataset.ev), f = e && e.pics[Number(p.dataset.i)]; if (f) pgBugView(f.data, f.name); });
      send.onclick = async () => { const text = ta.value.trim().slice(0, 10000), pics = PICS1.slice(); if (!text && !pics.length) return; send.disabled = true; send.textContent = 'Sending…'; const t = Date.now(), keep = ta.value; draft = ''; ta.value = ''; PICS1 = [];
        const back = () => { draft = keep; PICS1 = pics; };
        try { await bugsCol.doc(b.id).collection('events').add({ at: t, by: EMAIL, name: String(NAME || '').slice(0, 60), admin: false, kind: 'comment', text, pics: pics.map(p => ({ name: p.name, data: p.data, w: p.w, h: p.h })) });
          bugsCol.doc(b.id).update({ rAt: t }).catch(() => {}); draft = ''; ta.value = ''; PICS1 = []; }
        catch (x) { // (the database rules for replies aren't published yet: the reply goes in as a new ticket that points back to this one)
          try { await bugCreate({ sum: ('Reply on ' + (PGT.key(b) || b.sum || 'a ticket')).slice(0, 120), desc: (text + (pics.length ? `\n(${pics.length} picture${pics.length === 1 ? '' : 's'} not attached)` : '')).slice(0, 20000), by: EMAIL, byName: String(NAME || '').slice(0, 60), at: t, where: '/', ch: '', ua: navigator.userAgent.slice(0, 300), type: 'feedback' }); draft = ''; ta.value = ''; PICS1 = []; pgCorner('<b>Your reply was sent.</b>', 5000); }
          catch (y) { back(); pgCorner('<b>Couldn’t send that.</b><div class="det">Try again in a little while.</div>'); } }
        paintTicket(); };
      const at = tview.querySelector('.pgt-atts'); if (b.files) pgBugFiles(bugsCol.doc(b.id)).then(fs1 => { if (!at.isConnected || !fs1.length) return; at.innerHTML = fs1.map((f, i) => f.img ? `<button type="button" class="pgt-pic" data-f="${i}"><img src="${f.url}" alt="${escH(f.name)}"></button>` : `<a class="pgt-file" href="${f.url}" download="${escH(f.name)}">📎 ${escH(f.name)}</a>`).join('');
        at.querySelectorAll('[data-f]').forEach(p => p.onclick = () => { const f = fs1[Number(p.dataset.f)]; pgBugView(f.url, f.name); }); });
      // reading it counts as seeing what's new on it
      tSet(seenKey(b.id), String(Date.now())); if (b.seen === false) bugsCol.doc(b.id).update({ seen: true }).catch(() => {}); paintBadgeOnly(); };
    const drawPics = () => { const w = tview.querySelector('.pgt-rpics'); if (!w) return; w.innerHTML = PICS1.map((p, i) => `<span class="pgt-rp"><img src="${p.data}" alt=""><button type="button" data-i="${i}" aria-label="Remove picture">✕</button></span>`).join('') + (pbusy ? '<span class="pgt-rp wait">…</span>' : '');
      w.querySelectorAll('[data-i]').forEach(x => x.onclick = () => { PICS1.splice(Number(x.dataset.i), 1); drawPics(); }); const s = tview.querySelector('.pgt-send'), ta = tview.querySelector('.pgt-reply textarea'); if (s) s.disabled = pbusy > 0 || (!ta.value.trim() && !PICS1.length); const pb = tview.querySelector('.pgt-rpic'); if (pb) pb.hidden = PICS1.length + pbusy >= 3; };
    const addPics = async list => { const fs0 = [...list].filter(f => f && /^image\//.test(f.type)).slice(0, Math.max(0, 3 - PICS1.length - pbusy)); if (!fs0.length) return; pbusy += fs0.length; drawPics();
      for (const f of fs0) { try { PICS1.push(Object.assign({ name: String(f.name || 'picture').slice(0, 120) }, await bugShrink(f, 280 * 1024))); } catch (x) { pgCorner('<b>Couldn’t add that picture.</b>'); } pbusy--; drawPics(); } };
    const paintBadgeOnly = () => { const L = MYBUGS; BUGNEWS = L.filter(toCheck).length + L.filter(b => bugUnread(b) && !toCheck(b)).length; bugBadges(); document.querySelectorAll('.pg-bug-mine').forEach(btn => { const bd = btn.querySelector('.pg-mybn'), ask = L.filter(toCheck).length, news = L.filter(b => bugUnread(b) && !toCheck(b)).length; bd.hidden = !L.length; bd.textContent = ask ? ask + ' to check' : news ? news + ' new' : L.length; bd.classList.toggle('ask', !!(ask || news)); }); };
    // the three views: the form, the list of your tickets, and one ticket
    const card = m.querySelector('.pg-bug-card');
    const show = (v, id) => { if (evOff) { evOff(); evOff = null; } BW.view = v; card.dataset.view = v;
      m.querySelector('.pg-bug-form').hidden = v !== 'form'; m.querySelector('.pg-myview').hidden = v !== 'list'; m.querySelector('.pg-tview').hidden = v !== 'ticket'; m.querySelector('.pg-bug-mine').hidden = v !== 'form';
      if (v === 'ticket') { if (TID !== id) { draft = ''; PICS1 = []; } TID = id; BW.tid = id; EVS = []; paintTicket(); evOff = bugsCol.doc(id).collection('events').orderBy('at').onSnapshot(qs => { EVS = qs.docs.map(d => Object.assign({ id: d.id }, d.data())); if (BW && BW.view === 'ticket' && TID === id) paintTicket(); }, () => {}); }
      else { BW.tid = ''; paintMyBugs(); }
      if (v === 'form') sm.focus({ preventScroll: true }); card.scrollTop = 0; const body = card.closest('.pg-out'); if (body) body.scrollTop = 0; };
    BW = { view: 'form', show, paintTicket, addPics };
    m.querySelector('.pg-bug-mine').onclick = () => show('list'); m.querySelectorAll('.pg-bug-back').forEach(b => b.onclick = () => show(b.dataset.go));
    document.addEventListener('keydown', key); document.body.appendChild(m); paintMyBugs(); show(view === 'mine' || view === 'list' ? 'list' : view === 'ticket' && tid ? 'ticket' : 'form', tid); };
  // a ticket's attachments, as blob URLs (pictures shown, anything else downloaded)
  const BFILES = {}, b64Blob = (d, type) => { const k = d.indexOf(','), bin = atob(d.slice(k + 1)), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new Blob([u], { type }); };
  window.pgBugFiles = ref => BFILES[ref.id] || (BFILES[ref.id] = ref.collection('files').get().then(qs => qs.docs.sort((a, b) => Number(a.id) - Number(b.id)).map(d => { const f = d.data(), dt = String(f.data || '');
    if (!/^data:[\w.+-]+\/[\w.+-]+(;[\w=.+-]+)*;base64,/.test(dt)) return null; const img = /^image\/(png|jpeg|webp|gif|bmp|avif)$/.test(f.type) && dt.startsWith('data:' + f.type + ';');
    let url = '', blob = null; try { blob = b64Blob(dt, img ? f.type : 'application/octet-stream'); url = URL.createObjectURL(blob); } catch (x) { return null; }
    return { name: String(f.name || 'attachment').slice(0, 120), kb: bugKB(Number(f.size) || dt.length * .75), url, img, blob }; }).filter(Boolean), x => { delete BFILES[ref.id]; return []; }));
  const pgBugFiles = window.pgBugFiles;
  window.pgShrinkPic = f => bugShrink(f, 280 * 1024);
  // a picture, big
  window.pgBugView = (url, name) => { if (!/^(blob:|data:image\/)/.test(String(url))) return; const v = document.createElement('div'); v.className = 'bg-view'; v.innerHTML = `<figure><img src="${escH(url)}" alt="${escH(name || '')}"><figcaption>${escH(name || '')} <a href="${escH(url)}" download="${escH(name || 'picture')}">Download</a></figcaption></figure><button class="bg-vx" aria-label="Close">✕</button>`;
    const shut = () => { v.remove(); document.removeEventListener('keydown', k, true); }, k = e => { if (e.key === 'Escape') { e.stopPropagation(); shut(); } }; v.onclick = e => { if (e.target === v || e.target.closest('.bg-vx')) shut(); }; document.addEventListener('keydown', k, true); document.body.appendChild(v); };
  const pgBugView = window.pgBugView;
  // notes in the corner when something happens to one of your tickets
  const noteFor = (id, b) => { const k = PGT.key(b), lk = `<a href="#" class="pg-bug-open" data-tid="${escH(id)}">${escH(k || 'your ticket')}</a>`, st = PGT.st(b), n = b.note || {};
    if (st === 'maybe' && !bugAns(Object.assign({ id }, b)) && (!n.k || n.k === 'status')) return [`<b>A possible fix is in: ${escH(b.sum)}</b><div class="det">It hasn’t been tested yet. Does it work for you now? You can also answer in ${lk}.</div>${bugAsk(id)}`, 30 * 60000];
    if (n.k === 'comment') return [`<b>New reply on ${escH(k || 'your ticket')}: ${escH(b.sum)}</b><div class="det">“${escH(String(n.text || '').slice(0, 140))}” · ${lk}</div>`, 20000];
    if (st === 'done') return [`<b>Done: ${escH(b.sum)}</b><div class="det">Thanks for sending it in! ${lk}</div>`, 12000];
    if (st === 'wont') return [`<b>Not this time: ${escH(b.sum)}</b><div class="det">${b.reason ? escH(b.reason) + ' · ' : ''}${lk}</div>`, 20000];
    if (st === 'progress') return [`<b>We’re working on it: ${escH(b.sum)}</b><div class="det">${lk}</div>`, 12000];
    return null; };
  bugsCol.where('by', '==', EMAIL).onSnapshot(qs => { MYBUGS = qs.docs.map(x => Object.assign({ id: x.id }, x.data())); paintMyBugs();
    qs.docs.forEach(x => { const b = x.data(); if (b.seen !== false) return; const t = Number(b.upd || b.fixedAt || b.declinedAt || b.maybeAt) || 0;
      const k = 'pg-bugfix-' + x.id; if (tGet(k) === String(t)) return; tSet(k, String(t));
      x.ref.update({ seen: true }).catch(() => {});
      const nt = noteFor(x.id, b); if (!nt) return; pgCorner(nt[0], nt[1]); const n = document.querySelector('#pg-corner .pg-ctoast:last-child');
      if (n) { wireAsk(n); n.querySelectorAll('.pg-bug-open').forEach(lk => lk.onclick = e => { e.preventDefault(); e.stopPropagation(); n.remove(); window.pgBugReport('ticket', lk.dataset.tid); }); } }); }, () => {});
  window.pgPreview = (m, k) => { msgGone(document.getElementById('pg-msg')); pgCard(Object.assign({ id: 'preview' }, m), k); document.getElementById('pg-msg').dataset.k = 'preview'; };
  const UCACHE = {}, userDoc = em => UCACHE[em] || (UCACHE[em] = fs.collection('users').doc(em).get().then(x => x.exists ? x.data() : null, () => null));

  // A newer version of the site was pushed: load it. The party page reloads right away; a sheet reloads as soon as
  // nobody is in the middle of using it (or on a tap), after its last change has saved. The new address carries
  // the version so the browser can't hand back its old cached copy.
  // Updates arrive silently: a newer version is picked up the next time the tab is in the background (or on the next
  // page you open) — never while you're looking at it, never mid character creation, level-up, or any open window.
  const verCheck = () => { let NEWV = null, hideT = null;
    const blocked = () => { const a = document.activeElement; return NEWQ || !!(a && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) || !!document.querySelector('#wizard.open, #modal.open, .modal-bg.open, .hub-modal.on, .pg-out')
      || (typeof LV !== 'undefined' && !!LV) || (typeof PEND !== 'undefined' && !!PEND) || (typeof W !== 'undefined' && W && W.step != null && document.querySelector('#wizard.open')); };
    const go = () => { if (!NEWV || !document.hidden || blocked()) return; try { sessionStorage.setItem('pg-y', JSON.stringify({ y: scrollY, at: Date.now(), p: location.pathname })); } catch (e) {} location.reload(); };
    let checking = false; const check = async () => { if (NEWV || checking) return; checking = true; try { const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' }); const v = (await r.json()).v; if (v && v !== VER) { NEWV = v; go(); } } catch (e) {} finally { checking = false; } };
    setInterval(check, 60 * 1000); setTimeout(check, 5000);
    // once the tab has been in the background for a few seconds (not just a quick glance at another tab)
    document.addEventListener('visibilitychange', () => { clearTimeout(hideT); if (document.hidden) hideT = setTimeout(go, 4000); else check(); });
    setInterval(() => { if (NEWV && document.hidden) go(); }, 30000); };
  // …and you land back where you were: the same scroll position
  const restoreY = () => { try { const d = JSON.parse(sessionStorage.getItem('pg-y') || 'null'); sessionStorage.removeItem('pg-y'); if (d && d.p === location.pathname && Date.now() - d.at < 10 * 60000 && d.y > 0) setTimeout(() => scrollTo(0, d.y), 350); } catch (e) {} };
  // The DM's Desk: its own app, fetched only when it's needed. A DM opening their party's page gets the desk, with the
  // party page itself as its Party tab; /desk on its own is the desk without a party.
  let DESK_P = null; const loadDesk = () => DESK_P || (DESK_P = (async () => {
    await new Promise((res, rej) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = ASSETS.deskcss; l.onload = res; l.onerror = rej; document.head.appendChild(l); });
    const js = await fetch(ASSETS.desk).then(r => { if (!r.ok) throw new Error('desk'); return r.text(); }); const sc = document.createElement('script'); sc.textContent = js; document.body.appendChild(sc); })());
  const deskCtx = (party, extra) => { const pid = party && party.id;
    // The party's homebrew list (the DM adds items here; everyone in the party can then add them from Add an item → Homebrew).
    const hbCol = party && party.mgr ? fs.collection('parties').doc(pid).collection('hb') : null;
    const partyHB = hbCol ? { list: () => hbCol.get().then(qs => qs.docs.map(d => { let it = null; try { it = JSON.parse(d.data().item || 'null'); } catch (e) {} return it && it.name ? Object.assign(it, { _pid: d.id }) : null; }).filter(Boolean)),
      add: item => { const it = JSON.parse(JSON.stringify(item || {})); delete it._pid; const name = String(it.name || '').trim().slice(0, 120); if (!name) return Promise.reject(new Error('The item needs a name.')); it.name = name;
        return hbCol.add({ item: JSON.stringify(it), name, at: Date.now(), by: EMAIL }).then(r => { pgLog('party_hb', { target: pid, tName: party.name, detail: name }); return r.id; }); },
      remove: id => hbCol.doc(String(id)).delete() } : null;
    // Loot from the DM's Desk: the party's characters, and handing one of them an item or coins (they're asked to accept it).
    const lootGive = party && party.mgr ? { chars: () => fs.collection('parties').doc(pid).collection('cards').get().then(qs => qs.docs.map(d => { const c = d.data() || {}; return { id: d.id, name: c.name || 'A character', thumb: c.thumb || '', player: c.player || '', owner: c.owner || '' }; })),
      split: (() => { const SC = () => fs.collection('parties').doc(pid).collection('split');
        return { open: async (b, name, units) => { const ref = SC().doc(b), old = await ref.collection('items').get().catch(() => null); const bt = fs.batch(); if (old) old.docs.forEach(d => bt.delete(d.ref));
            bt.set(ref, { name: String(name || 'Loot').slice(0, 80), open: true, at: Date.now(), by: EMAIL, handedBy: '', handedAt: 0 }); units.slice(0, 200).forEach((u, k) => bt.set(ref.collection('items').doc(u.id), Object.assign({ to: '', toName: '', shares: {}, setBy: '', at: 0, handed: false, applied: false, ord: k }, u)));
            await bt.commit(); pgLog('party_send', { target: pid, tName: party.name, detail: 'split → ' + name }); },
          close: b => SC().doc(b).set({ open: false }, { merge: true }),
          remove: async b => { const ref = SC().doc(b), qs = await ref.collection('items').get().catch(() => null); const bt = fs.batch(); if (qs) qs.docs.forEach(d => bt.delete(d.ref)); bt.delete(ref); await bt.commit(); },
          watch: (b, cb) => { const ref = SC().doc(b); let meta = null, items = [], g1 = false, g2 = false; const go = () => { if (g1 && g2) cb(meta, items); }; /* (only once both the split and its things have loaded) */ const u1 = ref.onSnapshot(d => { meta = d.exists ? d.data() : null; g1 = true; go(); }, () => {}), u2 = ref.collection('items').onSnapshot(qs => { items = qs.docs.map(d => Object.assign({ id: d.id }, d.data())).sort((a, c) => a.ord - c.ord); g2 = true; go(); }, () => {}); return () => { u1(); u2(); }; },
          applied: (b, id) => SC().doc(b).collection('items').doc(id).update({ applied: true }) }; })(),
      give: (to, kind, data) => ptySend(fs, EMAIL, pid, to, kind, Object.assign({}, data, { ask: true }), '', ((ME && ME.name) || EMAIL.split('@')[0]) + (party.owner && party.owner !== EMAIL ? ' (co-DM)' : ' (DM)')).then(r => { pgLog('party_send', { target: pid, tName: party.name, detail: kind + ' → ' + to }); return r; }) } : null;
    // The party's characters as they stand (name, AC, HP), live, so a creature on the desk can target one of them.
    const partyPCs = party && party.mgr ? { watch: cb => fs.collection('parties').doc(pid).collection('cards').onSnapshot(qs => cb(qs.docs.map(d => { const c = d.data() || {}; return { id: d.id, name: c.name || 'A character', ac: Number(c.ac) || 0, hp: Number(c.hp) || 0, max: Number(c.maxhp) || 0, temp: Number(c.temp) || 0, owner: c.owner || '' }; })), () => cb([])) } : null;
    return Object.assign({ fs, EMAIL, party, partyPCs, back: { href: URLS.parties(G), label: 'Parties' },
      acct: { html: () => { const a = avaOf(ME); return avaHTML((ME && ME.name) || EMAIL.split('@')[0], EMAIL, a.pic, '', '', a); }, open: b => { if (window.pgAcctMenu) window.pgAcctMenu(b, !TOUCH && innerWidth > 900); else pgGo(URLS.hub(G)); } },
      logo: (() => { let first = true; return { html: () => logoHTML(), wire: el => { wireDie(el); if (!first && !PG_DIE.rolled && !PG_DIE.rolling) { PG_DIE.rolling = false; rollDie(el); } if (first) { first = false; const go = () => { const d = document.querySelector('.dk-logo'); if (!d) return; PG_DIE.rolling = false; rollDie(d); }; setTimeout(go, 300); /* (the party page's own hidden logo may be mid-roll; the desk's starts straight away anyway) */ } } }; })() /* the desk's die rolls once when it opens, like the lobby's */, bugReport: () => window.pgBugReport && window.pgBugReport(), partyHB, lootGive, makeNpc: party ? () => { try { sessionStorage.setItem('pg-join', JSON.stringify({ p: pid, t: '', name: party.name, at: Date.now(), npc: true })); } catch (e) {} pgGo(URLS.newChar(G)); } : null }, extra || {}); };
  if (DESKQ && G) { lsSet(LAST_G, G);
    const pid = clean(Q.get('for') || '');
    document.title = 'DM’s Desk — Adventurer’s Tome';
    { const keep = document.getElementById('pg-load'); [...document.body.childNodes].forEach(n => { if (n !== keep) n.remove(); }); }
    document.body.className = 'deskbody'; const root = document.createElement('div'); root.id = 'pg-desk'; document.body.prepend(root);
    const fail = () => { root.innerHTML = '<p style="padding:40px;text-align:center;font:16px system-ui">Couldn’t load the DM’s Desk. Check your connection and reload.</p>'; if (load) fadeLoad(load); };
    try { await loadDesk();
      if (pid && window.pgDesk.hostsParty) { location.replace('/party/' + encodeURIComponent(pid)); return; } // a party's desk is its party page now
      let party = null; if (pid) { try { const d = await fs.collection('parties').doc(pid).get(); if (d.exists) { const pd = d.data(); party = { id: pid, name: pd.name || 'Party', mgr: pd.dm === EMAIL || (pd.mgrs || []).includes(EMAIL), owner: pd.dm }; } } catch (e) {} }
      window.PG_HUBU = URLS.hub(G); window.pgDesk.mount(root, deskCtx(party, party ? { deskOwner: party.mgr && party.owner || EMAIL, back: { href: URLS.party(pid, party.name), label: party.name } } : { back: { href: URLS.hub(G), label: 'Adventurer’s Tome' } })); } catch (e) { console.error(e); return fail(); }
    if (!TOUCH && !FRAMED) sheetScrollbar(); // the slim gold scrollbar, like every other page (the browser's own one shifted everything when it came and went)
    pgLog('desk_open', {});
    requestAnimationFrame(() => { if (load) fadeLoad(load); else document.documentElement.classList.remove('pg-loading'); }); verCheck(); return; }
  if (G && !C && !NEWQ) { lsSet(LAST_G, G); if (ADMINQ && !IS_ADMIN && PRETTY) history.replaceState(null, '', '/');
    // the loading screen stays up until the page has its content (characters, party, admin lists), so nothing pops in
    // after it fades; at most a few seconds on a slow connection
    window.PG_READY = false; window.pgReady = () => { window.PG_READY = true; };
    { const t0 = Date.now(), wait = () => { if (window.PG_READY || Date.now() - t0 > 4500) { requestAnimationFrame(() => { if (load) fadeLoad(load); else document.documentElement.classList.remove('pg-loading'); }); } else setTimeout(wait, 40); }; setTimeout(wait, 0); }
    // A DM's party page opens as the DM's Desk: the party page becomes its Party tab (the loading screen waits for it).
    if (PARTYQ && PARTYQ !== 'new' && !ADMINQ) { const ready0 = window.pgReady; window.pgReady = () => { if (!window.PG_DESK_WAIT) ready0(); };
      if (lsGet('pg-dmparty:' + PARTYQ)) loadDesk().catch(() => {}); // (a party you run: start fetching the desk straight away)
      window.pgDeskHost = async P => { if (window.PG_DESKED) return; window.PG_DESKED = true; window.PG_DESK_WAIT = true; lsSet('pg-dmparty:' + PARTYQ, '1'); window.PG_DMPARTY_KEY = 'pg-dmparty:' + PARTYQ;
        try { await loadDesk(); if (!window.pgDesk || !window.pgDesk.hostsParty) throw new Error('no party tab in this desk'); const host = document.getElementById('hub'); document.body.classList.add('dkhost');
          const root = document.createElement('div'); root.id = 'pg-desk'; document.body.prepend(root);
          window.pgDesk.mount(root, deskCtx({ id: P.id, name: P.name || 'Party', mgr: true, owner: P.dm || EMAIL }, { deskOwner: P.dm || EMAIL, partyHost: host, initialTab: 'party', turnOrder: show => window.pgTurnOrder && window.pgTurnOrder(show) }));
          if (!TOUCH && !FRAMED && !document.querySelector('.pg-sb')) sheetScrollbar(); pgLog('desk_open', { target: P.id, tName: P.name || '' });
          if (P.dm === EMAIL) pgDeskShare(fs, EMAIL);
        } catch (e) { console.warn('desk', e); document.body.classList.remove('dkhost'); }
        window.PG_DESK_WAIT = false; ready0(); }; }
    hub(fs, auth, G, { EMAIL, IS_ADMIN, IS_OWNER, ADMINS, user, signOut, ME, page: ADMINQ && IS_ADMIN ? 'admin' : PARTYQ ? 'party' : JOINQ ? 'join' : 'hub', view: VIEWQ, tab: TABQ, party: PARTYQ, join: JOINQ }); verCheck(); restoreY();
    // quietly warm the cache so opening a sheet from here is quick
    // (not on a very slow or data-saving connection, and only once the page has settled, so it never slows the list down)
    const cn = navigator.connection || {}, slowNet = cn.saveData || /(^|-)2g$/.test(cn.effectiveType || '');
    if (!slowNet) setTimeout(() => (window.requestIdleCallback || (f => setTimeout(f, 1)))(() => [ASSETS.data, ASSETS.app, ASSETS.full].filter(Boolean).forEach(u => { const l = document.createElement('link'); l.rel = 'prefetch'; l.href = u; document.head.appendChild(l); })), 4000); return; }

  // Phone view chosen on a wide screen: show the sheet in a phone frame instead of stretching the phone layout.
  // (asked for just now — it's used once, so reloading or coming back later shows the layout for this device again)
  let phoneOn = false; try { phoneOn = sessionStorage.getItem(PHONE_KEY) === '1'; sessionStorage.removeItem(PHONE_KEY); localStorage.removeItem(PHONE_KEY); } catch (e) {}
  if (C && !NEWQ && !FRAMED && phoneOn && innerWidth >= 885) {
    document.documentElement.classList.add('pg-phonehost');
    const u = new URL(location.href); u.searchParams.set('pgframe', '1'); u.searchParams.delete('v');
    [...document.body.childNodes].forEach(n => { if (n !== load) n.remove(); });
    document.body.insertAdjacentHTML('afterbegin', `<div class="pgph"><div class="pgph-bar"><span class="pgph-t"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="2.5" width="10" height="19" rx="2.2"/><path d="M11 18.5h2"/></svg>Phone view</span>
      <button class="pgph-back" id="pgph-back"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="4" width="19" height="13" rx="1.6"/><path d="M8 21h8M12 17v4"/></svg>Back to desktop view</button></div>
      <div class="pgph-dev"><iframe class="pgph-f" src="${escH(u.pathname + u.search)}" title="Character sheet (phone view)"></iframe><div class="pgph-sb" hidden><div class="pgph-th"></div></div></div></div>`);
    document.getElementById('pgph-back').onclick = () => window.pgPhoneView(false);
    // the loading screen stays until the sheet inside the phone is ready, then fades away over the finished view
    { const f = document.querySelector('.pgph-f'), t0 = Date.now(), ready = () => { try { const d = f.contentDocument; return !!d && d.readyState !== 'loading' && !d.getElementById('pg-load') && !!d.querySelector('.banner, #hub'); } catch (e) { return true; } };
      const wait = () => { if (ready() || Date.now() - t0 > 12000) { if (load) fadeLoad(load); else document.documentElement.classList.remove('pg-loading'); } else setTimeout(wait, 100); }; wait(); }
    // a real phone's size (390 × 844); scaled down to fit if the window is shorter than that
    const dev = document.querySelector('.pgph-dev'), fit = () => { const k = Math.min(1, (innerHeight - 84) / 868); dev.style.transform = k < 1 ? `scale(${k})` : ''; }; addEventListener('resize', fit); fit();
    // the scrollbar beside the phone: mirrors the sheet's scrolling, can be dragged, and the mouse wheel anywhere scrolls the sheet
    const fr = document.querySelector('.pgph-f'), sb = document.querySelector('.pgph-sb'), th = sb.firstElementChild;
    const W = () => { try { return fr.contentWindow; } catch (e) { return null; } };
    const geo = () => { const w = W(); if (!w || !w.document || !w.document.documentElement) return null; const de2 = w.document.documentElement; return { w, max: Math.max(0, de2.scrollHeight - w.innerHeight), vis: w.innerHeight, all: de2.scrollHeight }; };
    const paintSb = () => { const g = geo(); if (!g || g.max < 2) { sb.hidden = true; return; } sb.hidden = false; const H = sb.clientHeight, h = Math.max(28, H * g.vis / g.all); th.style.height = h + 'px'; th.style.top = ((H - h) * (g.w.scrollY / g.max)) + 'px'; };
    let hooked = null; const hook = () => { const w = W(); if (!w || hooked === w) return; hooked = w; w.addEventListener('scroll', paintSb, { passive: true }); w.addEventListener('resize', paintSb); };
    fr.addEventListener('load', () => { hook(); paintSb(); }); setInterval(() => { hook(); paintSb(); }, 700);
    th.addEventListener('pointerdown', e => { e.preventDefault(); const g = geo(); if (!g) return; th.classList.add('drag'); th.setPointerCapture(e.pointerId);
      const y0 = e.clientY, s0 = g.w.scrollY, k = g.max / Math.max(1, sb.getBoundingClientRect().height - th.getBoundingClientRect().height);
      const mv = ev => g.w.scrollTo(0, s0 + (ev.clientY - y0) * k), up = () => { th.classList.remove('drag'); th.removeEventListener('pointermove', mv); th.removeEventListener('pointerup', up); th.removeEventListener('pointercancel', up); };
      th.addEventListener('pointermove', mv); th.addEventListener('pointerup', up); th.addEventListener('pointercancel', up); });
    sb.addEventListener('pointerdown', e => { if (e.target !== sb) return; const g = geo(); if (!g) return; const r = sb.getBoundingClientRect(); g.w.scrollBy({ top: (e.clientY < th.getBoundingClientRect().top ? -1 : 1) * g.vis * .9, behavior: 'smooth' }); });
    addEventListener('wheel', e => { const g = geo(); if (g) g.w.scrollBy(0, e.deltaY); }, { passive: true });
    verCheck(); return; }

  const rid = () => { const a = new Uint8Array(18); crypto.getRandomValues(a); return btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const NEW = !C;
  if (NEW) C = rid();
  // Making a new character: the wizard gets the lobby's header on top (logo, a way back, who's signed in).
  window.PG_HUBU = URLS.hub(G);
  if (NEW) { const HUBU = URLS.hub(G), _h = HUBU, nm = (ME && ME.name) || user.displayName || EMAIL.split('@')[0], av = avaOf(ME);
    // The same top panel as the lobby: logo on the left, your account on the right (a menu opens from it).
    const chev = '<svg class="ha-chev" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
    window.wzHeader = () => `<div class="wzh wzh2"><header class="hub-top">${logoHTML()}<div class="hub-side"><button type="button" class="hub-acct wzh-acct" aria-haspopup="menu" aria-expanded="false" title="Your account">${avaHTML(nm, EMAIL, av.pic, '', '', av)}<span class="ha-txt"><b>${escH(nm)}</b><small>${escH(EMAIL)}</small></span>${chev}</button></div></header></div>`;
    const wzMenu = btn => { const ex = document.querySelector('.ha-menu'); if (ex) { ex._shut(); return; } const desk = !document.documentElement.classList.contains('mobile');
      const I = d => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
      const items = [['lobby', 'Back to the lobby', I('<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>')]];
      const inAdm = document.body.classList.contains('adminbody');
    if (inAdm || document.querySelector('.pw')) items.unshift(['lobby', 'Back to the lobby', I('<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>')]);
    if (!inAdm && IS_ADMIN) items.push(['admin', 'Admin panel', I('<path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>')]);
      items.push(['contact', 'Contact Adventurer’s Tome', I('<path d="M4 4h16v12H8l-4 4z"/>')]); if (window.pgBugReport) items.push(['bugs', 'Bugs, ideas & feedback', BUG_SVG]);
      const OS = pgOtherSite(); if (window.PG_TEST || IS_OWNER) items.push(['site', OS.label, PG_SITE_IC]);
      const m = document.createElement('div'); m.className = 'ha-menu wz-hamenu' + (desk ? ' ha-drop' : ' ha-sheet'); m.setAttribute('role', 'menu');
      const who = desk ? '' : `<div class="ha-who">${avaHTML(nm, EMAIL, av.pic, '', '', av)}<div><b>${escH(nm)}</b><small>${escH(EMAIL)}</small></div></div>`;
      const HREF = { lobby: HUBU, admin: URLS.admin ? URLS.admin(G) : '/admin', site: OS.url };
      m.innerHTML = `${desk ? '' : '<div class="ha-grab" aria-hidden="true"></div>'}${who}<div class="ha-items">${items.map(([k, t, ic]) => HREF[k] ? `<a role="menuitem" data-ha="${k}" href="${escH(HREF[k])}">${ic}<span>${t}</span></a>` : `<button type="button" role="menuitem" data-ha="${k}">${ic}<span>${t}</span></button>`).join('')}</div><button type="button" role="menuitem" class="ha-out" data-ha="out">${I('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>')}<span>Sign out</span></button>`;
      const dim = desk ? null : Object.assign(document.createElement('div'), { className: 'ha-dim' });
      const shut = () => { document.removeEventListener('click', away, true); document.removeEventListener('keydown', esc_); btn.setAttribute('aria-expanded', 'false'); btn.classList.remove('open'); m.classList.add('out'); if (dim) dim.classList.add('out'); setTimeout(() => { m.remove(); if (dim) dim.remove(); }, PG_CALM ? 0 : 200); };
      m._shut = shut; const away = e => { if (!m.contains(e.target) && !btn.contains(e.target)) shut(); }, esc_ = e => { if (e.key === 'Escape') { shut(); btn.focus(); } };
      if (desk) btn.parentElement.appendChild(m); else { document.body.appendChild(dim); document.body.appendChild(m); dim.onclick = shut; }
      btn.setAttribute('aria-expanded', 'true'); btn.classList.add('open'); setTimeout(() => { document.addEventListener('click', away, true); document.addEventListener('keydown', esc_); const f = m.querySelector('[data-ha]'); if (f) f.focus({ preventScroll: true }); }, 0);
      m.querySelectorAll('a[data-ha]').forEach(a => a.addEventListener('auxclick', () => shut()));
      m.querySelectorAll('[data-ha]').forEach(b => b.onclick = e => { if (b.tagName === 'A' && (e.ctrlKey || e.metaKey || e.shiftKey || e.button)) { shut(); return; } if (b.tagName === 'A') e.preventDefault(); const k = b.dataset.ha; shut(); if (k === 'site') { location.href = OS.url; return; } if (k === 'lobby') pgGo(HUBU); if (k === 'admin') pgGo(URLS.admin ? URLS.admin(G) : '/admin'); if (k === 'contact') pgContact(); if (k === 'bugs') setTimeout(() => window.pgBugReport && window.pgBugReport(), 0); if (k === 'out') signOut(); }); };
    document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('.wzh .wzh-acct, .wzh-back2, .wzh [data-wzh="out"], .wzh .wzh-back'); if (!t) return; e.preventDefault();
      if (t.classList.contains('wzh-acct')) { e.stopPropagation(); wzMenu(t); } else if (t.dataset.wzh === 'out') signOut(); else pgGo(HUBU); });
    new MutationObserver(() => { const l = document.querySelector('#wizard .wzh'); if (l && !l._w) { l._w = 1; wireDie(l); } }).observe(document.documentElement, { childList: true, subtree: true }); }
  window.SHEET_PAGES = true; window.SHEET_CHAR = C;
  document.documentElement.classList.add('pg-sheetpage');
  // The game data and the app arrive as separate long-cached files; start fetching them now, run them in order later.
  const fetched = Promise.all([ASSETS.data, ASSETS.app].map(u => fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.text(); })));
  // started once the essentials have arrived, so it doesn't compete with them on a slow connection
  const fullTxt = fetched.then(() => ASSETS.full ? fetch(ASSETS.full).then(r => r.ok ? r.text() : '', () => '') : '', () => '');
  const run = async () => { let src; try { src = await fetched; } catch (e) { sayStatus({ icon: 'offline', title: 'Couldn’t load the sheet', text: 'Check your internet connection, then try again.', btns: RELOAD + pgStBtn('Go back to the lobby', '/') }); return; }
    if (!load) document.documentElement.classList.remove('pg-loading');
    src.forEach(t => { const s = document.createElement('script'); s.textContent = t; document.body.appendChild(s); });
    if (!TOUCH && !FRAMED) sheetScrollbar();
    // wait for the sheet's first burst of work to finish so the fade runs smoothly instead of stuttering
    if (load) { if (!load.isConnected) document.body.appendChild(load); const go = () => fadeLoad(load); if (window.requestIdleCallback) requestIdleCallback(go, { timeout: 600 }); else setTimeout(go, 150); }
    restoreY();
    // then the full rules wording, which only tooltips and the Spells/Features text need: once it's in, redraw so they use it
    fullTxt.then(t => { if (!t) return; const s = document.createElement('script'); s.textContent = t; document.body.appendChild(s); try { if (typeof render === 'function') render(); } catch (e) {} }); };
  const col = fs.collection('sheets'), CACHE = 'dnd-pages-cache:' + C;
  let PUB = '', PARTY = '', PCARD0 = '', txt = null, missing = false, denied = false, OWNER = NEW ? ((IS_ADMIN && O) || EMAIL) : '', VIEWERS = [], EDITORS = [], PSH = {}, PTY_SHK = null;
  if (!NEW) try {
    const sn = await col.doc(C).get();
    if (!sn.exists || !sn.data().data) missing = true;
    else {
      const d = sn.data(); let str = d.data || ''; const n = Number(d.n) || 1;
      if (d.g && !G) G = clean(d.g); OWNER = (d.owner || '').toLowerCase(); VIEWERS = d.viewers || []; EDITORS = d.editors || []; PUB = d.pub || ''; PARTY = clean(d.party || ''); PCARD0 = d.pcard || ''; PSH = { pshare: d.pshare || [], pedit: d.pedit || [] };
      for (let k = 1; k < n; k++) { const p = await col.doc(C + '_p' + k).get(); const pd = p.exists ? p.data() : null; if (!pd || Number(pd.savedAt) !== Number(d.savedAt)) { str = null; break; } str += pd.data || ''; }
      if (str) { JSON.parse(str); txt = str; lsSet(CACHE, str); }
    }
  } catch (e) { if (e && e.code === 'permission-denied') denied = true; else console.warn('Offline — using this browser\'s copy', e); }
  // The DM (or a co-DM) of this character's party opening it before its player has: it's shared with them now (can edit).
  if (!NEW && !denied && PARTY && !IS_ADMIN && OWNER && OWNER !== EMAIL && !EDITORS.includes(EMAIL)) try { const ps = await fs.collection('parties').doc(PARTY).get(), pd = ps.exists ? ps.data() : null;
    if (pd && ptyMgrsOf(pd).includes(EMAIL) && (pd.chars || []).includes(C)) { const sn = await col.doc(C).get(); if (sn.exists && (await ptyGrant(fs, C, sn.data(), [EMAIL])).length) { const f = (await col.doc(C).get()).data(); VIEWERS = f.viewers || []; EDITORS = f.editors || []; PSH = { pshare: f.pshare || [], pedit: f.pedit || [] }; } } } catch (e) { console.warn('party share', e); }
  const who = `Signed in as <b>${escH(EMAIL)}</b> · <a href="#" onclick="pgSignOut();return false">Sign out</a>`;
  if (denied) { sayStatus({ icon: 'lock', title: 'This character is private', text: 'It belongs to another player, so it can’t be opened with your account. Ask them to share it with you, or sign in with the account it was shared with.', btns: pgStBtn('Go back to the lobby', '/', true), foot: who }); return; }
  if (!txt && !NEW) txt = lsGet(CACHE);
  if (!txt && !NEW) { sayStatus(missing ? { icon: 'link', title: 'This link doesn’t lead to a character', text: 'The character may have been deleted, or the link was copied incompletely. Open it from the lobby or your party page instead.', btns: pgStBtn('Go back to the lobby', '/', true), foot: who }
    : { icon: 'offline', title: 'Couldn’t reach the sheet', text: 'Its storage didn’t answer, and this browser has no copy saved. Check your internet connection, then try again.', btns: RELOAD + pgStBtn('Go back to the lobby', '/'), foot: who }); return; }
  if (txt) data.textContent = txt;
  if (G) lsSet(LAST_G, G);
  const hubCol = G ? fs.collection('groups/' + G + '/chars') : null;
  // Older copies didn't record an owner: take it from the party list.
  if (!OWNER && hubCol) { try { const h = await hubCol.doc(C).get(); OWNER = ((h.exists && h.data().owner) || '').toLowerCase(); } catch (e) {} }
  if (!OWNER) OWNER = EMAIL;
  let OWNER_NAME = ''; (OWNER !== NOBODY && (OWNER === EMAIL || IS_ADMIN) ? userDoc(OWNER) : Promise.resolve(null)).then(u => { OWNER_NAME = (u && u.name) || ''; if (OWNER_NAME) setTimeout(() => { try { syncPlayer(); } catch (e) {} }, 0); });
  // What this person may do here: their own (or the DM) edits; someone it's shared with can edit or only look.
  const role = () => (IS_ADMIN || OWNER === EMAIL) ? 'owner' : EDITORS.includes(EMAIL) ? 'edit' : 'view';

  // Keep this character's card in the party hub up to date (name, class, level, portrait, who edited it last).
  let thumbKey = '', thumbVal = '', hubT = null;
  const thumb = src => new Promise(res => { if (!src) return res(''); const k = src.length + ':' + src.slice(-64); if (k === thumbKey) return res(thumbVal);
    const im = new Image(); im.onload = () => { try { const c = document.createElement('canvas'), n = 112, s = Math.min(im.width, im.height); c.width = c.height = n; c.getContext('2d').drawImage(im, (im.width - s) / 2, (im.height - s) / 2 * 0.6, s, s, 0, 0, n, n); thumbKey = k; thumbVal = c.toDataURL('image/jpeg', 0.8); res(thumbVal); } catch (e) { res(''); } }; im.onerror = () => res(''); im.src = src; });
  // "Updated … by …" on the party page only moves when the character's information really changed — not when it's
  // opened, viewed, or its layout, theme or settings were adjusted.
  const NOT_INFO = ['savedAt', 'layout', 'settings', 'theme', 'spellFilter', 'sources', 'dataRev', 'fixesDone', 'player'];
  const digest = st => { try { const o = Object.assign({}, st); NOT_INFO.forEach(k => delete o[k]); const s = JSON.stringify(o); let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return s.length + ':' + h; } catch (e) { return ''; } };
  let LASTD = null, hubChanged = false, WROTE = 0, LASTSUM = '';
  const hubUpdate = async changed => { if (!hubCol || !window.sheetSummary || role() === 'view') return; const st = window.sheetState && window.sheetState(); if (!st || !st.created) return;
    const s = window.sheetSummary();
    const when = changed ? { updatedAt: Date.now(), by: NAME } : {};
    const sum = Object.assign({ owner: OWNER, name: s.name, player: s.player, race: s.race, cls: s.cls, level: s.level, thumb: await thumb(s.portrait), acc: s.acc || '', keys: searchKeys(s.name) }, NEW && !LASTSUM ? { createdAt: Date.now() } : {});
    // its clean address: /<character>, unique across the site; older ones keep working
    const pth = role() === 'owner' ? await pathFor(s) : '';
    if (pth) sum.path = pth;
    const key = JSON.stringify(sum); if (!changed && key === LASTSUM) return; // nothing on the card changed: skip the write
    try { await hubCol.doc(C).set(Object.assign({}, sum, when, pth ? { paths: firebase.firestore.FieldValue.arrayUnion(pth) } : {}), { merge: true }); const firstSave = !LASTSUM && NEW; LASTSUM = key; if (firstSave) pgLog('create', { target: C, tName: s.name }); if (pth) showPath(pth); } catch (e) { console.warn('hub', e); } };
  // Its clean address is just the character's name: /zeebo. Names are claimed site-wide in an address book (slugs/{name} → which
  // character), first come first served, so a second Zeebo becomes /zeebo-2. Earlier addresses keep pointing at it.
  let PATHKEY = '', PATHVAL = '';
  const pathFor = async s => { const base = slugify(s.name) || 'character';
    if (base === PATHKEY) return PATHVAL;
    const book = fs.collection('slugs');
    for (let n = RESERVED.has(base) ? 2 : 1; n < 60; n++) { const cand = n === 1 ? base : base + '-' + n;
      let doc; try { doc = await book.doc(cand).get(); } catch (e) { return ''; }
      if (doc.exists) { if (doc.data().c === C) { PATHKEY = base; PATHVAL = cand; return cand; } continue; }
      try { await book.doc(cand).set({ c: C }); PATHKEY = base; PATHVAL = cand; return cand; } catch (e) { return ''; } }
    return ''; };
  const showPath = pth => { if (PRETTY && !STANDALONE && pth && location.pathname !== pathURL(pth)) history.replaceState(null, '', pathURL(pth) + location.search.replace(/([?&])v=[^&]*&?/, '$1').replace(/[?&]$/, '')); };
  const hubSoon = () => { try { const d = digest(window.sheetState()); if (LASTD !== null && d !== LASTD) hubChanged = true; LASTD = d; } catch (e) {}
    clearTimeout(hubT); hubT = setTimeout(() => { const c = hubChanged; hubChanged = false; hubUpdate(c); }, 1200); };


  // ----- Parties: which party this character is in, everyone's cards, and things sent to it -----
  // The DM opening a player's sheet sees the party too, but only the character's own sheet (its owner, an editor or an
  // admin) keeps its card up to date and picks up what's sent to it.
  const PCOL = fs.collection('parties');
  let PTY_HB = [], unPtyH = null, unPtyT = null, PTY_TURN = null; let PTY = null, PTY_ID = null, PTY_CARDS = {}, unPty = null, unPtyC = null, PTY_SET = 0, PTY_CK = '', ptyT = null, inboxOn = false;
  const PTY_Q = [];
  const ptyChanged = () => { if (window.onPartyChange) { try { window.onPartyChange(); } catch (e) { console.warn(e); } } };
  // The party and everyone's cards are kept in this browser too, so a character in a party opens with its Party tab
  // already there (and filled in) instead of it popping in once the party has loaded.
  const PTY_LS = 'pg-pty:' + C;
  const ptySeed = pid => { try { const c = JSON.parse(lsGet(PTY_LS) || 'null'); if (c && c.p && c.p.id === pid) { PTY = Object.assign({}, c.p, { seeded: true }); PTY_CARDS = c.c || {}; return; } } catch (e) {}
    PTY = { id: pid, name: 'Party', chars: [C], loading: true }; };
  let ptyLsT = null; const ptyKeep = () => { clearTimeout(ptyLsT); ptyLsT = setTimeout(() => { if (!PTY || PTY.loading || PTY.seeded) return;
    const p = { id: PTY.id, name: PTY.name || '', dm: PTY.dm || '', dmName: PTY.dmName || '', chars: PTY.chars || [] }, cs = {};
    Object.keys(PTY_CARDS).forEach(k => { const x = Object.assign({}, PTY_CARDS[k]); delete x.hb; cs[k] = x; });
    let v = JSON.stringify({ p, c: cs }); if (v.length > 300000) v = JSON.stringify({ p, c: {} }); lsSet(PTY_LS, v); }, 1500); };
  const ptySetLocal = pid => { PARTY = pid || ''; PTY_SET = Date.now(); ptyWatch(PARTY); };
  // ----- Splitting loot: the DM put a container up for the party; every player's sheet shows it, and anyone picks who gets
  // what and hands it out (each thing goes to its character's sheet like any party gift).
  const splToast = (h, c) => { if (window.sheetToast) window.sheetToast(h, c || '', 7000); else pgCorner(h); };
  // ----- Splitting loot: the DM put a container up for the party; every player's sheet shows it. Anyone picks who gets
  // what; then every player's character has to agree (changing a pick clears the agreements). When the last one agrees,
  // their sheet hands it all out (each thing goes to its character like any party gift).
  const SPL = { un: null, box: {}, items: {}, unI: {}, hide: {}, busy: false };
  function splitStop() { if (SPL.un) SPL.un(); SPL.un = null; if (SPL.unC) SPL.unC(); SPL.unC = null; SPL.cards = null; SPL.pd = null; if (SPL.unP) SPL.unP(); SPL.unP = null; Object.values(SPL.unI).forEach(f => f()); SPL.unI = {}; SPL.box = {}; SPL.items = {}; splitPaint(); }
  function splitWatch(pid) {
    splitStop(); if (!pid || role() !== 'owner' || NPC || NPCJ) return;
    SPL.un = PCOL.doc(pid).collection('split').where('open', '==', true).onSnapshot(qs => { const now = new Set(qs.docs.map(d => d.id));
      Object.keys(SPL.unI).forEach(id => { if (!now.has(id)) { SPL.unI[id](); delete SPL.unI[id]; delete SPL.box[id]; delete SPL.items[id]; } });
      qs.docs.forEach(d => { const was = SPL.box[d.id]; SPL.box[d.id] = d.data(); if (was && (was.ok || []).length && !(d.data().ok || []).length && (was.ok || []).includes(C)) splToast('Someone changed the split — agree again when you’re happy with it.');
        // the party's characters (names, pictures) and who plays them, straight from the party
        if (!SPL.unC) { SPL.unC = PCOL.doc(pid).collection('cards').onSnapshot(q3 => { SPL.cards = {}; q3.docs.forEach(x => { SPL.cards[x.id] = x.data(); }); splitPaint(); }, () => {}); SPL.unP = PCOL.doc(pid).onSnapshot(x => { SPL.pd = x.exists ? x.data() : null; splitPaint(); }, () => {}); }
        if (!SPL.unI[d.id]) SPL.unI[d.id] = d.ref.collection('items').onSnapshot(q2 => { SPL.items[d.id] = q2.docs.map(x => Object.assign({ id: x.id }, x.data())).sort((a, b) => a.ord - b.ord); splitPaint(); }, () => {}); });
      splitPaint(); }, () => {});
  }
  const splitChars = () => { const pd = SPL.pd || PTY, cards = Object.assign({}, PTY_CARDS, SPL.cards || {}), ids = (pd && pd.chars) || []; return ids.map(id => Object.assign({ id }, cards[id] || {})).filter(c => c.name || c.id === C).map(c => c.id === C && !c.name ? Object.assign(c, { name: (window.sheetSummary && window.sheetSummary().name) || 'You' }) : c); };
  // who has to agree: every character a player plays (not the DM's own NPCs)
  const splitVoters = () => { const pd = SPL.pd || PTY, dms = pd ? [pd.dm].concat(pd.mgrs || []) : []; return splitChars().filter(c => c.id === C || (c.owner && !dms.includes(c.owner) && !c.npc)); };
  const splStack = u => !!u.cur || Number(u.qty) > 1;
  const splN = v => Math.max(0, Math.floor(Number(v) || 0));
  const splShared = u => splStack(u) ? Object.values(u.shares || {}).reduce((t, v) => t + splN(v), 0) : (u.to ? 1 : 0);
  const splAmt = (u, n) => u.cur ? `${n.toLocaleString()} ${u.cur}` : `${n}`;
  function splitPaint() {
    const open = Object.keys(SPL.box).filter(id => SPL.box[id] && SPL.box[id].open && (SPL.items[id] || []).some(u => !u.handed));
    let pill = document.getElementById('pg-splitpill'); const shown = open.filter(id => !SPL.hide[id]), hidden = open.filter(id => SPL.hide[id]);
    if (hidden.length && !shown.length) { if (!pill) { pill = document.createElement('button'); pill.id = 'pg-splitpill'; pill.type = 'button'; document.body.appendChild(pill); pill.onclick = () => { Object.keys(SPL.hide).forEach(id => { delete SPL.hide[id]; }); splitPaint(); }; } const b0 = SPL.box[hidden[0]], waiting = !(b0.ok || []).includes(C); pill.innerHTML = `<span class="pgs-pi" aria-hidden="true">✦</span>${waiting ? 'Party loot — your turn' : 'Party loot — waiting on the party'}`; } else if (pill) pill.remove();
    let m = document.querySelector('.pg-split'); const id = shown[0];
    if (!id) { if (m) m.remove(); return; }
    // (not while someone's typing an amount in it — it catches up when they leave the box)
    if (m && m.contains(document.activeElement) && document.activeElement.matches('.pgs-n')) { SPL.pend = true; return; } SPL.pend = false;
    const box = SPL.box[id], items = SPL.items[id] || [], chars = splitChars(), voters = splitVoters(), ok = box.ok || [], picked = items.filter(u => splShared(u) > 0).length, mine = ok.includes(C), going = !!box.going;
    if (!m) { m = document.createElement('div'); m.className = 'pg-out pg-split'; pgOutFade(m); document.body.appendChild(m);
      m.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !m.contains(b)) { if (e.target === m) { SPL.hide[m.dataset.id] = true; splitPaint(); } return; }
        const sid = m.dataset.id; if (b.dataset.k === 'x') { SPL.hide[sid] = true; return splitPaint(); } if (b.dataset.k === 'ok') return splitAgree(sid, true); if (b.dataset.k === 'unok') return splitAgree(sid, false);
        if (b.dataset.to != null) return splitSet(sid, b.dataset.u, b.dataset.to);
        if (b.dataset.sh != null) { const u = (SPL.items[sid] || []).find(x => x.id === b.dataset.u); if (u) splitShare(sid, u.id, { [b.dataset.sh]: splN((u.shares || {})[b.dataset.sh]) + Number(b.dataset.d) }); return; }
        if (b.dataset.even != null) { const u = (SPL.items[sid] || []).find(x => x.id === b.dataset.even), cs = splitChars(); if (!u || !cs.length) return; const q = splN(u.qty), each = Math.floor(q / cs.length), sh = {}; cs.forEach((c, k) => { sh[c.id] = each + (k < q % cs.length ? 1 : 0); }); return splitShare(sid, u.id, sh, true); } });
      m.addEventListener('change', e => { const i = e.target.closest && e.target.closest('.pgs-n'); if (!i) return; const sid = m.dataset.id; splitShare(sid, i.dataset.u, { [i.dataset.sh]: splN(i.value) }); });
      m.addEventListener('focusout', e => { if (e.target.matches && e.target.matches('.pgs-n') && SPL.pend) setTimeout(splitPaint, 0); });
      m.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches && e.target.matches('.pgs-n')) e.target.blur(); }); }
    m.dataset.id = id;
    const chip = (u, c) => `<button type="button" class="pgs-c${u.to === c.id ? ' on' : ''}" data-u="${escH(u.id)}" data-to="${escH(c.id)}" aria-pressed="${u.to === c.id}" title="${escH(c.name)}" ${going ? 'disabled' : ''}>${c.thumb ? `<img src="${escH(c.thumb)}" alt="">` : `<span>${escH(String(c.name || '?').slice(0, 1))}</span>`}<b>${escH(String(c.name || '').split(' ')[0])}</b></button>`;
    const votes = voters.map(c => `<span class="pgs-v${ok.includes(c.id) ? ' yes' : ''}" title="${escH(c.name)}${ok.includes(c.id) ? ' agrees' : ' hasn’t agreed yet'}">${ok.includes(c.id) ? '✓' : '…'} ${escH(String(c.name || '').split(' ')[0])}</span>`).join('');
    // (the window itself stays put while it updates — only what's inside it changes, so it doesn't flash or jump)
    let card = m.querySelector(':scope > .pgs-card'); if (!card) { card = document.createElement('div'); card.className = 'pg-out-card pgs-card'; card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'true'); card.setAttribute('aria-labelledby', 'pgs-h'); m.appendChild(card); }
    const lst0 = card.querySelector('.pgs-list'), st0 = lst0 ? lst0.scrollTop : 0, hd0 = card.querySelector(':scope > .mw-head');
    card.innerHTML = `<h2 id="pgs-h">Party Loot Distribution</h2>
      <p class="pgs-hint">Decide together who gets what. Once everyone agrees, it’s handed out.</p>
      <div class="pgs-list">${items.map(u => { const st = splStack(u), q = splN(u.qty), sh = u.shares || {}, used = splShared(u), left = q - used, dis = going ? 'disabled' : '';
        const head = `<div class="pgs-it"><b>${escH(u.name)}</b>${u.rarity ? `<span class="pgs-rar r-${escH(String(u.rarity).replace(/\s+/g, ''))}">${escH(u.rarity)}</span>` : ''}${st ? `<span class="pgs-q">${u.cur ? escH(splAmt(u, q)) : '×' + q}</span>` : ''}${u.sub ? `<small>${escH(u.sub)}</small>` : ''}</div>`;
        if (u.handed) return `<div class="pgs-row handed">${head}<div class="pgs-cs"><span class="pgs-done">${st ? escH('Handed out: ' + Object.entries(sh).filter(([, v]) => splN(v)).map(([k, v]) => `${String((chars.find(c => c.id === k) || {}).name || 'someone').split(' ')[0]} ${splAmt(u, splN(v))}`).join(', ')) : escH(u.toName ? 'Given to ' + u.toName : 'Handed out')}</span></div></div>`;
        if (!st) return `<div class="pgs-row">${head}<div class="pgs-cs">${chars.map(c => chip(u, c)).join('') + `<button type="button" class="pgs-c none${!u.to ? ' on' : ''}" data-u="${escH(u.id)}" data-to="" aria-pressed="${!u.to}" title="Nobody — it stays with the DM" ${dis}>Nobody</button>`}</div></div>`;
        return `<div class="pgs-row stack">${head}<div class="pgs-sh">${chars.map(c => { const n = splN(sh[c.id]); return `<div class="pgs-s${n ? ' on' : ''}">${c.thumb ? `<img src="${escH(c.thumb)}" alt="">` : `<span class="pgs-av">${escH(String(c.name || '?').slice(0, 1))}</span>`}<b title="${escH(c.name)}">${escH(String(c.name || '').split(' ')[0])}</b>
            <span class="pgs-st"><button type="button" data-u="${escH(u.id)}" data-sh="${escH(c.id)}" data-d="-1" aria-label="One less for ${escH(c.name)}" ${n && !going ? '' : 'disabled'}>−</button><input class="pgs-n" type="number" min="0" max="${q}" inputmode="numeric" value="${n}" data-u="${escH(u.id)}" data-sh="${escH(c.id)}" aria-label="${escH(u.name)} for ${escH(c.name)}" ${dis}><button type="button" data-u="${escH(u.id)}" data-sh="${escH(c.id)}" data-d="1" aria-label="One more for ${escH(c.name)}" ${left > 0 && !going ? '' : 'disabled'}>+</button></span></div>`; }).join('')}</div>
          <div class="pgs-left"><span>${left > 0 ? `${escH(splAmt(u, left))} left — stays with the DM` : 'All of it is shared out'}</span><button type="button" class="pgs-even" data-even="${escH(u.id)}" ${dis}>Split evenly</button></div></div>`; }).join('')}</div>
      <div class="pgs-votes"><span class="pgs-vl">${going ? 'Everyone agreed — handing it out…' : `${ok.filter(x => voters.some(c => c.id === x)).length} of ${voters.length} agree`}</span>${votes}</div>
      <div class="pg-out-row"><span class="pgs-sum">${picked} of ${items.length} picked</span><span class="grow"></span><button type="button" class="pg-out-no" data-k="x">Later</button>${mine ? `<button type="button" class="pg-out-yes pgs-agreed" data-k="unok" aria-pressed="true" title="You agreed — click to take it back" ${going ? 'disabled' : ''}>Agreed <span aria-hidden="true">✓</span></button>` : `<button type="button" class="pg-out-yes" data-k="ok" ${picked && !going && !SPL.busy ? '' : 'disabled'} title="${picked ? '' : 'Pick who gets something first'}">Agree</button>`}</div>`;
    if (hd0) { card.prepend(hd0); const h = card.querySelector('#pgs-h'); if (h) h.classList.add('mw-hid'); } const lst1 = card.querySelector('.pgs-list'); if (lst1) { lst1.scrollTop = st0;
      // shadows above and below the list while there's more to scroll to that way
      const sh = () => { card.classList.toggle('pgs-shtop', lst1.scrollTop > 2); card.classList.toggle('pgs-shbot', lst1.scrollTop + lst1.clientHeight < lst1.scrollHeight - 2); }; lst1.addEventListener('scroll', sh, { passive: true }); sh(); if (!card._ro && window.ResizeObserver) { card._ro = new ResizeObserver(() => { const l = card.querySelector('.pgs-list'); if (l) l.dispatchEvent(new Event('scroll')); }); card._ro.observe(card); } }
  }
  const splitRef = sid => PCOL.doc(PTY_ID).collection('split').doc(sid);
  async function splitSet(sid, uid0, to) {
    const ch = splitChars().find(c => c.id === to), it = (SPL.items[sid] || []).find(u => u.id === uid0); if (!it || it.handed || (SPL.box[sid] || {}).going || it.to === to) return;
    it.to = to; it.toName = ch ? ch.name || '' : ''; if (SPL.box[sid]) SPL.box[sid].ok = []; splitPaint();
    try { const ref = splitRef(sid); await fs.runTransaction(async tx => { const b = await tx.get(ref); if (!b.exists || !b.data().open || b.data().going) throw new Error('closed');
        tx.update(ref.collection('items').doc(uid0), { to, toName: it.toName, setBy: EMAIL, at: Date.now() }); tx.update(ref, { ok: [], rev: (Number(b.data().rev) || 0) + 1 }); }); }
    catch (e) { splToast('Couldn’t change that — the split may have ended.'); }
  }
  async function splitShare(sid, uid0, ch, replace) {
    const it = (SPL.items[sid] || []).find(u => u.id === uid0); if (!it || it.handed || (SPL.box[sid] || {}).going) return;
    const fit = (sh0, q) => { const sh = Object.assign({}, replace ? {} : sh0); Object.entries(ch).forEach(([k, v]) => { const others = Object.entries(sh).filter(([x]) => x !== k).reduce((t, [, w]) => t + splN(w), 0); sh[k] = Math.min(splN(v), Math.max(0, q - others)); if (!sh[k]) delete sh[k]; }); return sh; };
    const nw = fit(it.shares || {}, splN(it.qty)); if (JSON.stringify(nw) === JSON.stringify(it.shares || {})) return splitPaint();
    it.shares = nw; if (SPL.box[sid]) SPL.box[sid].ok = []; splitPaint();
    try { const ref = splitRef(sid), ir = ref.collection('items').doc(uid0); await fs.runTransaction(async tx => { const b = await tx.get(ref), i = await tx.get(ir); if (!b.exists || !b.data().open || b.data().going || !i.exists || i.data().handed) throw new Error('closed');
        tx.update(ir, { shares: fit(i.data().shares || {}, splN(i.data().qty)), setBy: EMAIL, at: Date.now() }); tx.update(ref, { ok: [], rev: (Number(b.data().rev) || 0) + 1 }); }); }
    catch (e) { splToast('Couldn’t change that — the split may have ended.'); }
  }
  async function splitAgree(sid, yes) {
    if (SPL.busy) return; const ref = splitRef(sid), voters = splitVoters().map(c => c.id); let last = false;
    try { await fs.runTransaction(async tx => { const b = await tx.get(ref); if (!b.exists || !b.data().open || b.data().going) throw new Error('closed'); const ok0 = b.data().ok || [];
        const ok = yes ? [...new Set(ok0.concat(C))] : ok0.filter(x => x !== C); last = yes && voters.length > 0 && voters.every(v => ok.includes(v));
        tx.update(ref, last ? { ok, going: EMAIL } : { ok }); }); }
    catch (e) { return splToast('Couldn’t do that — the split may have ended.'); }
    if (last) splitHandOut(sid);
  }
  async function splitHandOut(sid) {
    const box = SPL.box[sid] || {}, ref = splitRef(sid); SPL.busy = true; splitPaint(); let n = 0;
    try { const items = (await ref.collection('items').get()).docs;
      for (const d of items) { const u = d.data(); if (!splShared(u) || u.handed) continue;
        try { await d.ref.update({ handed: true }); } catch (e) { continue; }
        let pay = null; try { pay = JSON.parse(u.pay || 'null'); } catch (e) {} if (!pay) continue;
        // who gets how many: one character for a single thing, or each share of a stack / of the coins
        const gets = splStack(u) ? Object.entries(u.shares || {}).map(([k, v]) => [k, splN(v)]).filter(([, v]) => v > 0) : [[u.to, 1]];
        for (const [to, q] of gets) { const data = JSON.parse(JSON.stringify(pay[1] || {}));
          if (pay[0] === 'coins') { Object.keys(data).forEach(k => delete data[k]); data[u.cur || 'gp'] = q; } else if (pay[0] === 'item') data.item = Object.assign({}, data.item, { qty: q }); else data.qty = q;
          try { await ptySend(fs, EMAIL, PTY_ID, to, pay[0], Object.assign(data, { split: sid }), C, box.name || 'Loot'); n++; } catch (e) { console.warn('split send', e); } } }
      await ref.update({ open: false, handedBy: 'The party', handedAt: Date.now() }).catch(() => {});
      splToast(`Everyone agreed — ${n} thing${n === 1 ? '' : 's'} from <b>${escH(box.name || 'the loot')}</b> handed out.`);
    } catch (e) { splToast('Couldn’t hand it out: ' + escH((e && e.message) || 'check your connection')); }
    SPL.busy = false; splitPaint();
  }
  function ptyWatch(pid) {
    pid = pid || ''; if (pid === PTY_ID) return; PTY_ID = pid; try { splitWatch(pid); } catch (e) { console.warn(e); }
    if (unPty) unPty(); if (unPtyC) unPtyC(); if (unPtyH) unPtyH(); if (unPtyT) unPtyT(); unPty = unPtyC = unPtyH = unPtyT = null; PTY_HB = []; PTY_TURN = null; pgTurnPaint(); chatStop(); PTY = null; PTY_CARDS = {}; PTY_CK = ''; ptyLiveWatch([]);
    if (pid) ptySeed(pid); ptyChanged();
    if (!pid) return;
    unPty = PCOL.doc(pid).onSnapshot(d => { const pd = d.exists ? d.data() : null;
      if (!pd || !(pd.chars || []).includes(C)) { PTY = null; PTY_CARDS = {}; ptyChanged(); try { localStorage.removeItem(PTY_LS); } catch (e) {}
        // taken out of the party (or it was deleted): this character forgets it
        if (role() === 'owner' && PARTY === pid && Date.now() - PTY_SET > 15000) { PARTY = ''; PTY_SHK = null; ptyRevokeId(fs, C, null).then(() => col.doc(C).get()).then(sn => { if (sn && sn.exists) { VIEWERS = sn.data().viewers || []; EDITORS = sn.data().editors || []; } }, () => {}); ptySetSheetParty(fs, C, '').catch(() => {}); ptyWatch(''); }
        return; }
      PTY = Object.assign({ id: pid }, pd); ptyChanged(); ptyKeep(); inboxStart(); ptyCardSoon(); chatStart(pid, pd); chatSweep();
      if (OWNER === EMAIL) { const want = ptyMgrsOf(pd).filter(m => m !== EMAIL), key = want.join(','); if (key !== PTY_SHK) { PTY_SHK = key;
        col.doc(C).get().then(async sn => { if (!sn.exists) return; const sd = sn.data(), gone = (sd.pshare || []).concat(sd.pedit || []).filter(m => !want.includes(m));
          const rm = gone.length ? await ptyRevoke(fs, C, sd, gone) : []; const sd2 = rm.length ? (await col.doc(C).get()).data() : sd; const add = await ptyGrant(fs, C, sd2, want);
          if (rm.length || add.length) { const f = (await col.doc(C).get()).data(); VIEWERS = f.viewers || []; EDITORS = f.editors || []; } }).catch(e => console.warn('party share', e)); } }
      // the party's own homebrew list (items the DM adds, e.g. from the DM's Desk): everyone can add them from Add an item → Homebrew
      // the DM's turn order, while they have it open: shown here in its own window (players fill in their own initiative)
      if (!unPtyT) unPtyT = PCOL.doc(pid).collection('turn').doc('now').onSnapshot(d => { PTY_TURN = d.exists ? d.data() : null; pgTurnPaint(); }, () => {});
      if (!unPtyH) unPtyH = PCOL.doc(pid).collection('hb').onSnapshot(qs => { PTY_HB = qs.docs.map(x => { let it = null; try { it = JSON.parse(x.data().item || 'null'); } catch (e) {} return it && it.name ? Object.assign(it, { _pid: x.id }) : null; }).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name)); ptyChanged(); }, () => {});
      if (!unPtyC) unPtyC = PCOL.doc(pid).collection('cards').onSnapshot(qs => { PTY_CARDS = {}; qs.docs.forEach(x => PTY_CARDS[x.id] = x.data()); ptyChanged(); ptyKeep(); }, () => {});
      ptyLiveWatch((pd.chars || []).filter(id => id !== C));
    }, () => { PTY = null; PTY_CARDS = {}; ptyChanged(); });
  }
  // The other characters' saved sheets, live (their summary changes with every save, open or not).
  const PTY_LIVE = {}, unPL = {};
  function ptyLiveWatch(ids) {
    ids.forEach(id => { if (unPL[id]) return; unPL[id] = col.doc(id).onSnapshot(async sn => { const d = sn.exists ? sn.data() : null, pc = d && await sheetLive(fs, id, d); if (!pc) return;
      const same = JSON.stringify(PTY_LIVE[id]) === JSON.stringify(pc); PTY_LIVE[id] = pc; if (!same) ptyChanged(); }, () => {}); });
    Object.keys(unPL).forEach(id => { if (!ids.includes(id)) { unPL[id](); delete unPL[id]; delete PTY_LIVE[id]; } });
  }
  const ptyCardSoon = () => { clearTimeout(ptyT); ptyT = setTimeout(ptyCard, 700); };
  const ptyCard = async () => { if (!PTY || PTY.seeded || PTY.loading || role() === 'view' || !window.partyCard || !window.sheetSummary) return; let c; try { c = window.partyCard(); } catch (e) { return; } if (!c) return;
    const s = window.sheetSummary(); let npc = false; try { npc = !!(NPC || NPCJ); } catch (e) {} c = Object.assign(c, npc ? { npc: true } : {}, { owner: OWNER, player: npc ? 'NPC' : (typeof playerName === 'function' && playerName()) || s.player || '', thumb: await thumb(s.portrait), acc: s.acc || '', path: PATHVAL || '' });
    const key = JSON.stringify(c); if (key === PTY_CK) return; PTY_CK = key;
    try { await PCOL.doc(PTY.id).collection('cards').doc(C).set(Object.assign({ at: Date.now() }, c)); } catch (e) { PTY_CK = ''; } };
  // Things sent to this character wait in its inbox; the first open copy of the sheet claims each one and applies it.
  const ptyDeliver = () => { if (!window.sheetIncoming) return setTimeout(ptyDeliver, 600); while (PTY_Q.length) { const m = PTY_Q.shift(); try { window.sheetIncoming(m); } catch (e) { console.warn('party message', e); } } };
  // Only the character's own player picks up what's sent to it. Others can have it open too - the party's DM and
  // co-DMs (it's shared with them to edit), an admin, anyone it's shared with - and their copy must not take the
  // player's requests: it would swallow them and the player would never be asked. (A character the DM owns, like an
  // NPC, is theirs, so it does. What nobody picks up waits for the player; the DM's own changes still go in after 5s.)
  const inboxMine = () => !!OWNER && OWNER === EMAIL;
  function inboxStart() { if (inboxOn || role() === 'view' || !inboxMine()) return; inboxOn = true;
    col.doc(C).collection('inbox').orderBy('at').onSnapshot(qs => qs.docChanges().forEach(async ch => { if (ch.type !== 'added') return;
      let d = null; try { d = await fs.runTransaction(async tx => { const cur = await tx.get(ch.doc.ref); if (!cur.exists) return null; tx.delete(ch.doc.ref); return cur.data(); }); } catch (e) { return; }
      if (!d) return; let data = {}; try { data = JSON.parse(d.data || '{}'); } catch (e) {}
      PTY_Q.push({ kind: d.kind, data, from: d.from || '', fromName: d.fromName || '', by: d.by || '', at: d.at || Date.now(), p: d.p, ref: d.ref || ch.doc.id }); ptyDeliver(); }), e => { console.warn('party inbox', e && e.code); inboxOn = false; setTimeout(inboxStart, 5000); }); }
  // ----- the players' chat (the DM can't see it; never logged; cleared after 12 hours) -----
  // Chat messages are put in order by when they were sent, so each device's clock is set against the server's (from
  // the web server's Date header): a computer whose clock runs a minute fast no longer jumps its messages ahead.
  let CLK = 0; (() => { const t0 = Date.now(); fetch('/version.json?clk=' + t0, { cache: 'no-store' }).then(r => { const d = Date.parse(r.headers.get('date') || ''), t1 = Date.now(); if (d && t1 - t0 < 5000) { const off = d + 500 - (t0 + t1) / 2; if (Math.abs(off) > 1500) CLK = Math.round(off); } }).catch(() => {}); })();
  const CHAT_TTL = 12 * 3600e3; let CHAT = [], unChat = null, chatPid = '', chatFirst = true, WH = {}, unW = [];
  // only the character's own player sees its party chat (editors and viewers get an empty panel saying so)
  const chatOK = pd => OWNER === EMAIL && (pd.people || []).includes(EMAIL) && pd.dm !== EMAIL && !(pd.mgrs || []).includes(EMAIL);
  // An admin can clear a party's chat (parties/<id>.chatClear = when): messages from before then disappear here, and the
  // players' own sheets delete them (the admin never reads them).
  const chatCut = () => Math.max(Date.now() - CHAT_TTL, Number(PTY && PTY.chatClear) || 0);
  function chatSweep() { const cl = Number(PTY && PTY.chatClear) || 0; if (!cl || !chatPid) return; const pc = PCOL.doc(chatPid);
    CHAT.filter(m => Number(m.at) <= cl).forEach(m => pc.collection('chat').doc(m.id).delete().catch(() => {}));
    Object.values(WH).filter(w => Number(w.at) <= cl && (w.by === EMAIL || w.toEm === EMAIL)).forEach(w => pc.collection('whisper').doc(w.id).delete().catch(() => {}));
    if (window.onPartyChatList) { try { window.onPartyChatList(); } catch (e) {} } }
  // typing and read receipts: one small doc per character (parties/<id>/typing/<char>) with when they last typed (t) and
  // the newest message they've seen (r). Readable by the players only, like the chat; nothing about it is logged.
  let TYP = {}, unTyp = null, myTyp = { t: 0, r: 0, sentT: 0 };
  const typRef = () => chatPid && C ? PCOL.doc(chatPid).collection('typing').doc(C) : null;
  const typWrite = patch => { const ref = typRef(); if (!ref || OWNER !== EMAIL) return; const av = avaOf(ME), pp = String(av.pic || '');
    ref.set(Object.assign({ by: EMAIL, c: C, n: String(NAME || 'Someone').slice(0, 60), pp: pp.length <= 60000 ? pp : '', pc: String(av.color || '').slice(0, 20), pk: !!av.clear, t: myTyp.t, r: myTyp.r }, patch), { merge: true }).catch(() => {}); };
  function chatStop() { if (unChat) unChat(); unChat = null; if (unTyp) unTyp(); unTyp = null; TYP = {}; myTyp = { t: 0, r: 0, sentT: 0 }; unW.forEach(u => u()); unW = []; WH = {}; chatPid = ''; CHAT = []; }
  function chatStart(pid, pd) { if (!chatOK(pd)) { if (chatPid) { chatStop(); ptyChanged(); } return; } if (chatPid === pid) return; chatStop(); chatPid = pid; chatFirst = true;
    const cc = PCOL.doc(pid).collection('chat'), cut = Date.now() - CHAT_TTL;
    cc.where('at', '<', cut).limit(100).get().then(qs => qs.docs.forEach(d => d.ref.delete().catch(() => {})), () => {});
    unChat = cc.where('at', '>', cut).orderBy('at').limit(200).onSnapshot(qs => { CHAT = qs.docs.map(d => Object.assign({ id: d.id }, d.data()));
      if (!chatFirst) qs.docChanges().forEach(ch => { if (ch.type === 'added' && ch.doc.data().c !== C && OWNER === EMAIL && window.onPartyChat) { try { window.onPartyChat(ch.doc.data()); } catch (e) {} } });
      chatFirst = false; if (CHAT.some(m => Number(m.at) <= (Number(PTY && PTY.chatClear) || 0))) chatSweep(); if (window.onPartyChatList) { try { window.onPartyChatList(); } catch (e) {} } }, e => { CHAT = []; console.warn('party chat unavailable', e && e.code); unChat = null; chatPid = ''; ptyChanged(); });
    // whispers to and from this account (only the two people in one can read it)
    const wc = PCOL.doc(pid).collection('whisper'), wFirst = {};
    const wOn = (field, val) => wc.where(field, '==', val).onSnapshot(qs => { const fresh = [], old = Date.now() - CHAT_TTL;
      qs.docChanges().forEach(ch => { const d = Object.assign({ id: ch.doc.id, w: 1 }, ch.doc.data()); if (ch.type === 'removed') { delete WH[d.id]; return; } if (Number(d.at) < old) { if (d.by === EMAIL || d.toEm === EMAIL) ch.doc.ref.delete().catch(() => {}); return; } if (ch.type === 'added' && !WH[d.id]) fresh.push(d); WH[d.id] = d; });
      if (wFirst[field]) fresh.forEach(d => { if (d.to === C && d.c !== C && OWNER === EMAIL && window.onPartyChat) { try { window.onPartyChat(d); } catch (e) {} } }); wFirst[field] = true;
      if (window.onPartyChatList) { try { window.onPartyChatList(); } catch (e) {} } }, () => {});
    unW = [wOn('toEm', EMAIL), wOn('by', EMAIL)];
    unTyp = PCOL.doc(pid).collection('typing').onSnapshot(qs => { TYP = {}; qs.docs.forEach(d => { TYP[d.id] = d.data(); }); if (TYP[C] && TYP[C].by === EMAIL) myTyp.r = Math.max(myTyp.r, Number(TYP[C].r) || 0);
      if (window.onPartyChatTyping) { try { window.onPartyChatTyping(); } catch (e) {} } }, () => {}); }
  // ----- The party's turn order on a player's sheet: opens when the DM opens theirs, follows every change, and closes
  // when they close it. Your own character's initiative can be typed in (or comes in when you roll it); only the DM
  // sorts and moves the turn on. -----
  let TW_HIDE = '', TW_POS = (() => { try { return JSON.parse(localStorage.getItem('pg-tw-pos') || 'null'); } catch (e) { return null; } })();
  const twIc = { x: '✕', min: '—' };
  function pgTurnPaint() {
    let w = document.getElementById('pgturn'); const t = PTY_TURN, on = !!(t && t.open && PTY && !PTY.loading && Array.isArray(t.rows) && t.rows.length && role() !== 'view' && !(PTY.dm === EMAIL));
    // Hidden with ✕: a small "Turn order" button stays in the corner to bring it back while the fight goes on
    let tb = document.getElementById('pgturn-btn'); const hid = on && TW_HIDE === String(t && t.openedAt || t && t.by);
    if (hid && !tb) { tb = document.createElement('button'); tb.type = 'button'; tb.id = 'pgturn-btn'; tb.innerHTML = '<span aria-hidden="true">⚔</span>Turn order'; tb.title = 'Show the turn order'; tb.onclick = () => { TW_HIDE = ''; try { localStorage.removeItem('pg-tw-hide'); } catch (e) {} pgTurnPaint(); }; document.body.appendChild(tb); }
    else if (!hid && tb) tb.remove();
    if (!on || hid) { if (w) { w.classList.add('closing'); w.id = ''; setTimeout(() => w.remove(), 200); } if (!on) TW_HIDE = ''; return; }
    if (!w) { w = document.createElement('div'); w.id = 'pgturn'; w.className = 'towin pgturn'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-label', 'Turn order');
      w.innerHTML = `<div class="to-hd"><span class="to-tt">Turn Order</span><button class="to-min" data-tw="min" title="Shrink to the title bar" aria-label="Shrink">${twIc.min}</button><button class="to-c" data-tw="x" title="Hide" aria-label="Hide">${twIc.x}</button></div><div class="to-body"><div class="to-sub"><span class="to-cnt">Count: <b>0</b></span><span class="to-rnd">Round <b>1</b></span></div><ol class="to-list"></ol><p class="pgturn-ft">Your DM runs the turns. Type your initiative, or roll it on your sheet.</p></div>`;
      document.body.appendChild(w); const vw = innerWidth, W = Math.min(260, vw - 16);
      if (innerWidth > 884) { w.style.left = Math.max(8, Math.min(vw - W - 8, TW_POS ? TW_POS.x : vw - W - 24)) + 'px'; w.style.top = Math.max(8, Math.min(innerHeight - 120, TW_POS ? TW_POS.y : 110)) + 'px'; }
      w.addEventListener('click', e => { const b = e.target.closest('[data-tw]'); if (!b) return; if (b.dataset.tw === 'x') { TW_HIDE = String(PTY_TURN && (PTY_TURN.openedAt || PTY_TURN.by)); pgTurnPaint(); } if (b.dataset.tw === 'min') w.classList.toggle('min'); });
      const hd = w.querySelector('.to-hd'); hd.onpointerdown = e => { if (e.target.closest('button') || innerWidth <= 884) return; e.preventDefault(); const r = w.getBoundingClientRect(), ox = e.clientX - r.left, oy = e.clientY - r.top; hd.setPointerCapture(e.pointerId); w.classList.add('drag');
        hd.onpointermove = m => { w.style.left = Math.max(0, Math.min(innerWidth - r.width, m.clientX - ox)) + 'px'; w.style.top = Math.max(0, Math.min(innerHeight - 40, m.clientY - oy)) + 'px'; };
        hd.onpointerup = () => { hd.onpointermove = hd.onpointerup = null; w.classList.remove('drag'); TW_POS = { x: parseFloat(w.style.left), y: parseFloat(w.style.top) }; try { localStorage.setItem('pg-tw-pos', JSON.stringify(TW_POS)); } catch (e) {} }; }; }
    const ae = document.activeElement; if (ae && ae.classList.contains('pgturn-v') && w.contains(ae)) return; // (not while you're typing)
    const card = id => { const c = PTY_CARDS[id] || {}, l = PTY_LIVE[id]; return l && Number(l.at) >= Number(c.at || 0) ? Object.assign({}, c, l) : Object.assign({}, l || {}, c); };
    w.querySelector('.to-list').innerHTML = t.rows.map((r, i) => { const mine = r.k === 'c' && r.id === C, c = r.k === 'c' ? card(r.id) : null, unk = r.k === 'x' && !r.name, nm = r.k === 'c' ? (c.name || 'A character') : (r.name || '');
      const tp = r.k === 'x' && !unk && typeof r.pic === 'string' && r.pic.length <= 24000 && /^data:image\/(svg\+xml|png|jpe?g|webp)[;,]/.test(r.pic) ? r.pic : '';
      const pic = tp ? `<img class="to-pic to-tok" src="${escH(tp)}" alt="">` : c && c.thumb ? `<img class="to-pic" src="${escH(c.thumb)}" alt=""${accStyle(c)}>` : `<span class="to-pic to-np${unk ? ' to-unk' : ''}"${c ? accStyle(c) : ''}>${unk ? '?' : escH(initials(nm))}</span>`;
      const v = r.v === '' || r.v == null ? '' : String(r.v);
      return `<li class="to-row${i === 0 ? ' cur' : ''}${mine ? ' mine' : ''}${r.down ? ' down' : ''}">${pic}<span class="to-who"><span class="to-nm"${nm ? ` title="${escH(nm)}"` : ''}>${escH(nm)}${mine ? ' <span class="pgturn-you">You</span>' : ''}</span>${c && (Number(c.maxhp) || c.ac) ? `<span class="to-vit"><span class="to-hp${Number(c.hp) <= 0 ? ' out' : Number(c.hp) / (Number(c.maxhp) || 1) <= .25 ? ' low' : Number(c.hp) / (Number(c.maxhp) || 1) <= .5 ? ' mid' : ''}" title="Hit points">♥ <span>${Math.max(0, Number(c.hp) || 0)}<i>/${Number(c.maxhp) || 0}</i></span></span><span class="to-ac" title="Armor class">⛨ ${escH(String(c.ac || '—'))}</span></span>` : ''}</span>${mine ? `<input class="to-v pgturn-v" inputmode="numeric" placeholder="–" value="${escH(v)}" aria-label="Your initiative">` : `<span class="to-v pgturn-ro">${escH(v || '–')}</span>`}</li>`; }).join('');
    w.querySelector('.to-cnt b').textContent = t.rows.length; w.querySelector('.to-rnd b').textContent = Number(t.round) || 1;
    const inp = w.querySelector('.pgturn-v'); if (inp) { inp.onfocus = () => inp.select(); const go = () => { const n = Number(inp.value.trim()); if (inp.value.trim() !== '' && !isNaN(n) && window.PG_PARTY) window.PG_PARTY.init(n); };
      inp.onchange = go; inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); inp.blur(); } }; }
  }
  window.PG_PARTY = {
    // an initiative roll goes to the DM's turn order (picked up even when it isn't open)
    init: v => { if (!PTY || PTY.loading || PTY.seeded || role() === 'view') return Promise.resolve(); let nm = ''; try { nm = window.sheetSummary().name; } catch (e) {} return PCOL.doc(PTY.id).collection('init').doc(C).set({ v: Number(v) || 0, at: Date.now(), n: String(nm).slice(0, 120) }).catch(() => {}); },
    chat: { on: () => !!unChat, canSend: () => OWNER === EMAIL,
      // typing(true) while there's text in the box (refreshed every few seconds), typing(false) when it's sent or cleared
      typing: on => { if (!unChat || OWNER !== EMAIL) return; const now = Date.now(); if (on) { if (now - myTyp.sentT < 3000) return; myTyp.t = now; myTyp.sentT = now; typWrite({ t: now }); } else if (myTyp.t) { myTyp.t = 0; myTyp.sentT = 0; typWrite({ t: 0 }); } },
      // read(at): you've seen everything up to that message
      read: at => { at = Number(at) || 0; if (!unChat || OWNER !== EMAIL || at <= myTyp.r) return; myTyp.r = at; clearTimeout(myTyp.rt); myTyp.rt = setTimeout(() => typWrite({ r: myTyp.r }), 600); },
      // everyone else in the chat: who's typing right now, and how far each has read
      others: () => Object.values(TYP).filter(x => x && x.c !== C && x.by !== EMAIL && (PTY && (PTY.chars || []).includes(x.c))), me: () => { const a = avaOf(ME); return { name: NAME, pic: String(a.pic || ''), color: String(a.color || ''), clear: !!a.clear }; }, list: () => CHAT.concat(Object.values(WH).filter(w => w.to === C || w.c === C)).filter(m => Number(m.at) > chatCut()).sort((a, b) => Number(a.at) - Number(b.at)), mine: m => m.c === C,
      // to: a character id in the party for a whisper (only you and that character's player see it)
      send: (t, to) => { t = String(t || '').trim().slice(0, 1000); if (!t || !unChat) return Promise.reject(new Error('Not in the chat')); if (OWNER !== EMAIL) return Promise.reject(new Error('Only this character’s player can send messages from it.')); let nm = ''; try { nm = window.sheetSummary().name; } catch (e) {}
        // the chat shows people as themselves: their name and account picture go with each message
        const av = avaOf(ME), pp = String(av.pic || ''), base = { at: Date.now() + CLK, by: EMAIL, c: C, n: String(nm || 'Someone').slice(0, 120), t, pn: String(NAME || '').slice(0, 60), pp: pp.length <= 60000 ? pp : '', pc: String(av.color || '').slice(0, 20), pk: !!av.clear };
        if (!to) return PCOL.doc(chatPid).collection('chat').add(base);
        const card = PTY_CARDS[to] || {}, live = PTY_LIVE[to] || {}, toEm = card.owner || live.owner || '';
        if (!toEm) return Promise.reject(new Error('Couldn’t find that character’s player.'));
        return PCOL.doc(chatPid).collection('whisper').add(Object.assign(base, { to, toEm, toN: String(card.player || card.name || live.name || 'them').slice(0, 120) })); } },
    on: () => !!PTY, self: C, email: EMAIL, owner: () => OWNER, canAct: () => role() !== 'view',
    info: () => PTY ? { loading: !!PTY.loading, id: PTY.id, name: PTY.name || 'Party', dm: PTY.dm, dmName: PTY.dmName || PTY.dm, mgrs: PTY.mgrs || [], pic: /^(data:image\/|https:\/\/)/.test(String(PTY.pic || '')) ? PTY.pic : '', mgr: PTY.dm === EMAIL || (PTY.mgrs || []).includes(EMAIL), url: URLS.party(PTY.id, PTY.name), inbox: inboxMine() } : null,
    members: () => PTY ? (PTY.chars || []).filter(id => id !== C).map(id => { const c = PTY_CARDS[id] || {}, l = PTY_LIVE[id]; return Object.assign({ id, name: 'A character' }, !l ? c : Number(l.at) >= Number(c.at || 0) ? Object.assign({}, c, l) : Object.assign({}, l, c)); }) : [],
    me: () => PTY_CARDS[C] || null, hb: () => PTY_HB,
    send: (to, kind, data, ref) => { if (!PTY) return Promise.reject(new Error('Not in a party')); let nm = ''; try { nm = window.sheetSummary().name; } catch (e) {} return ptySend(fs, EMAIL, PTY.id, to, kind, data, C, nm, ref); },
    recall: (to, ref) => { if (!PTY) return Promise.resolve(''); let nm = ''; try { nm = window.sheetSummary().name; } catch (e) {} return ptyRecall(fs, EMAIL, PTY.id, to, ref, C, nm); },
    newRef: () => fs.collection('x').doc().id, snap: ptySnap, diff: ptyDiff, revert: ptyRevert,
    card: () => ptyCardSoon()
  };
  // A small summary saved with the character (HP, AC, speed, conditions…): a party card fills itself in from it even when
  // the character was added before its sheet had been opened in the party.
  const pcardNow = () => { try { const c = window.partyCard && window.partyCard(); if (!c) return ''; delete c.hb; return JSON.stringify(c); } catch (e) { return ''; } };
  // The sheet's sync code talks to "db" like it does on claude.ai; here that's this character's Firestore documents.
  const docFor = p => { const m = /^sheets\/(main|part(\d+))$/.exec(p); return m ? [col.doc(m[2] ? C + '_p' + m[2] : C), !m[2]] : null; };
  const none = { get: async () => ({ exists: false, data: () => null }), set: async () => { throw { code: 'unsupported' }; }, delete: async () => {}, onSnapshot: () => () => {} };
  // With a view-only link on, every save is mirrored to the public copy (pub/<link>, same layout as the sheet's own documents).
  const pubMirror = (p, v, main) => { if (!PUB) return; const k = (/part(\d+)/.exec(p) || [])[1]; fs.collection('pub').doc(main ? PUB : PUB + '_p' + k).set(Object.assign({ c: C, savedAt: Number(v.savedAt) || Date.now(), data: v.data || '' }, main ? { n: Number(v.n) || 1, v: 2, tab: String(v.tab || 'x') } : {})).catch(() => {}); };
  const db = { doc: p => { const x = docFor(p); if (!x) return none; const [r, main] = x;
    return { get: o => r.get(o), set: v => { if (role() === 'view') return Promise.reject({ code: 'permission-denied' }); v = Object.assign({}, v, { owner: OWNER, viewers: VIEWERS, editors: EDITORS }, main && G ? { g: G } : {}, main && PUB ? { pub: PUB } : {}, PARTY ? { party: PARTY } : {}, main ? Object.assign({ pcard: pcardNow() }, PSH) : {}); if (main) WROTE = Number(v.savedAt); const w = r.set(v); if (main) w.then(() => { hubSoon(); ptyCardSoon(); }, () => {}); w.then(() => pubMirror(p, v, main), () => {}); return w; }, delete: () => r.delete(),
      onSnapshot: (cb, err) => r.onSnapshot(s => { const d = s.exists && s.data(); if (d && d.owner) OWNER = String(d.owner).toLowerCase(); if (d) { VIEWERS = d.viewers || []; EDITORS = d.editors || []; if (main) { PUB = d.pub || ''; PSH = { pshare: d.pshare || [], pedit: d.pedit || [] }; if (Date.now() - PTY_SET > 15000 && clean(d.party || '') !== PARTY) { PARTY = clean(d.party || ''); ptyWatch(PARTY); } } } cb(s);
        // Someone else's change arriving here isn't this person's edit: take it as the new starting point.
        if (main && d && Number(d.savedAt) !== WROTE) setTimeout(() => { try { if (LASTD !== null) LASTD = digest(window.sheetState()); } catch (e) {} }, 800); }, err) }; } };
  // Rolling from a phone through this character open on a computer (Settings → Dice): requests and answers pass through
  // sheets/<id>/relay. The computer that's ready (Roll20 rolls on, extension connected) checks in as relay/host.
  const relay = col.doc(C).collection('relay');
  window.PG_RELAY = {
    send: req => new Promise(res => { const ref = relay.doc(); let done = false, un = null;
      const fin = v => { if (done) return; done = true; clearTimeout(t); if (un) un(); ref.delete().catch(() => {}); res(v); };
      const t = setTimeout(() => fin({ error: 'no answer from your computer' }), 12000);
      ref.set({ status: 'new', at: Date.now(), expr: String(req.expr || ''), label: String(req.label || ''), first: !!req.first, min2: req.min2 || null, min2Terms: Array.isArray(req.min2Terms) ? req.min2Terms : null, by: EMAIL })
        .then(() => { un = ref.onSnapshot(s => { const d = s.exists && s.data(); if (d && d.status === 'done') { let r = null; try { r = JSON.parse(d.res); } catch (e) {} fin(r || { error: 'no result' }); } }, () => {}); }, e => fin({ error: (e && (e.code || e.message)) || 'couldn’t send' })); }),
    host: (ready, roll) => { const me = Math.random().toString(36).slice(2);
      const beat = () => { if (ready()) relay.doc('host').set({ at: Date.now(), by: EMAIL, tab: me }).catch(() => {}); }; setInterval(beat, 25000); setTimeout(beat, 2000);
      relay.where('status', '==', 'new').onSnapshot(qs => qs.docChanges().forEach(async ch => { if (ch.type !== 'added' || !ready()) return; const d = ch.doc.data(); if (!d || Date.now() - (d.at || 0) > 15000) return;
        if (d.by !== EMAIL) return; // only your own rolls (your phone → your computer), never someone else's who can edit it
        // only one computer answers: claim it first
        try { const mine = await fs.runTransaction(async tx => { const cur = await tx.get(ch.doc.ref); if (!cur.exists || cur.data().status !== 'new') return false; tx.update(ch.doc.ref, { status: 'busy', tab: me }); return true; }); if (!mine) return; } catch (e) { return; }
        let r; try { r = await roll(d); } catch (e) { r = { error: String(e && e.message || e) }; }
        ch.doc.ref.update({ status: 'done', res: JSON.stringify(r || { error: 'no result' }) }).catch(() => {}); }), () => {}); },
    hostSeen: () => relay.doc('host').get().then(s => (s.exists && s.data().at) || 0) };
  const cuser = { id: async () => null, isOwner: async () => true, can: async () => role() !== 'view' };
  window.claude = { use: async n => n === 'db' ? db : n === 'user' ? cuser : null };
  if (!NEW && PARTY) ptySeed(PARTY);
  run();
  // The Player field isn't typed in on the site: it's the owner's name from the player list.
  const playerName = () => OWNER_NAME || P || (OWNER === EMAIL ? (ME && ME.name) || user.displayName || '' : '');
  // A party NPC (made by the DM from the party page) keeps "NPC" as its player instead of the DM's name.
  let NPC = false; const NPCJ = NEW ? (() => { try { const j = JSON.parse(sessionStorage.getItem('pg-join') || 'null'); return j && j.npc ? j : null; } catch (e) { return null; } })() : null;
  if (!NEW && hubCol) hubCol.doc(C).get().then(d => { NPC = !!(d.exists && d.data().npc); }, () => {});
  const syncPlayer = () => { try { const st = window.sheetState && window.sheetState(), want = NPC || NPCJ ? 'NPC' : OWNER === NOBODY ? '' : playerName(); if (st && st.created && (want || OWNER === NOBODY) && (st.player || '') !== want && role() !== 'view') window.sheetSet('player', want); } catch (e) {} };
  if (NEW && (NPCJ || playerName())) { try { const st = window.sheetState(); if (st && !st.player) st.player = NPCJ ? 'NPC' : playerName(); } catch (e) {} }
  try { const st0 = window.sheetState(); if (st0 && st0.created) LASTD = digest(st0); } catch (e) {}
  if (!NEW && hubCol) setTimeout(() => { syncPlayer(); hubUpdate(false); }, 2500);
  // Its summary (HP, AC… for party cards) is brought up to date when it's opened, even if nothing gets changed.
  if (!NEW && role() !== 'view') setTimeout(() => { const pc = pcardNow(); if (pc && pc !== PCARD0) col.doc(C).update({ pcard: pc }).then(() => { PCARD0 = pc; }, () => {}); }, 3000);
  if (!NEW) { if (PARTY) ptyWatch(PARTY);
    // a character that a party lists but that doesn't know it yet (it joined while this sheet was being saved elsewhere)
    // Someone else put this character in their party (a DM it's shared with can): its owner says yes before the sheet
    // links up — linking lets that party's DM change it and its players read it.
    else if (role() !== 'view') setTimeout(() => PCOL.where('people', 'array-contains', EMAIL).get().then(qs => { const d = qs.docs.find(x => (x.data().chars || []).includes(C)); if (!d || PARTY) return;
      if (role() !== 'owner') { ptySetLocal(d.id); return; }
      const p = d.data(), m = document.createElement('div'); m.className = 'pg-out'; pgOutFade(m);
      m.innerHTML = `<div class="pg-out-card" role="dialog" aria-modal="true" aria-labelledby="pg-pj-h"><h2 id="pg-pj-h">Join ${escH(p.name || 'this party')}?</h2><p>${escH(p.dmName || 'Its DM')} added ${escH(((window.sheetState && window.sheetState()) || {}).name || 'this character')} to their party. Joining lets the party’s DM make changes to it (healing, items, spells) and lets the other players see it.</p>
        <div class="pg-out-row"><button class="pg-out-no">No thanks</button><button class="pg-out-yes">Join</button></div></div>`;
      const done = () => m.remove();
      m.querySelector('.pg-out-yes').onclick = () => { done(); ptySetLocal(d.id); ptySetSheetParty(fs, C, d.id).catch(() => {}); };
      m.querySelector('.pg-out-no').onclick = () => { done(); ptyLeave(fs, EMAIL, d.id, C, { owner: EMAIL }).catch(() => {}); };
      document.body.appendChild(m); }, () => {}), 4000); }
  // Activity log for this sheet: that it was opened (as soon as its name is known), and what was changed — a burst of
  // changes is one entry, logged 2 seconds after the last of them (and never more than 10 seconds after the first).
  if (!NEW) { const t0 = Date.now(), logOpen = () => { let nm = ''; try { nm = window.sheetSummary().name; } catch (e) {} if (!nm && Date.now() - t0 < 3000) return setTimeout(logOpen, 150);
    // (a page the browser loaded out of sight — a restored or background tab — says so: it doesn't count them as online until it's looked at)
    const unseen = document.hidden || document.prerendering;
    pgLog('open', { target: C, tName: nm, detail: [role() === 'view' ? 'view only' : '', unseen ? 'loaded in a background tab, not looked at yet' : ''].filter(Boolean).join(' · ') }); }; setTimeout(logOpen, 150); }
  { let EDITS = [], editT = null, first = 0; const flush = () => { clearTimeout(editT); editT = null; first = 0; if (!EDITS.length) return; const L = [...new Set(EDITS)]; EDITS = [];
      let nm = ''; try { nm = window.sheetSummary().name; } catch (e) {} pgLog('edit', { target: C, tName: nm, detail: L.slice(0, 20).join(' · ') + (L.length > 20 ? ' · …' : '') }); };
    window.onSheetChange = label => { if (role() === 'view') return; EDITS.push(String(label || 'Change').replace(/^Edit: /, '')); if (!first) first = Date.now();
      clearTimeout(editT); editT = setTimeout(flush, Math.max(0, Math.min(2000, first + 10000 - Date.now()))); };
    document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); }); addEventListener('pagehide', flush); }
  if (!NEW && hubCol && PRETTY) hubCol.doc(C).get().then(d => { const pth = d.exists && d.data().path; if (pth) showPath(pth); }, () => {});
  // New character: once it's created (and saved to the cloud), its link goes in the address bar.
  if (NEW) { const t = setInterval(() => { let made = false; try { const st = window.sheetState && window.sheetState(); made = !!(st && st.created); } catch (e) {} if (!made) return; clearInterval(t); try { sessionStorage.removeItem('pg-newfor'); } catch (e) {} setTimeout(() => startPres(), 2500); // a new character's viewers bubble starts once it exists
    history.replaceState(null, '', URLS.byId(C)); syncPlayer();
    // Made from a party's invite link (or its "make a new character" button): it joins that party once it's saved.
    { let J = null; try { J = JSON.parse(sessionStorage.getItem('pg-join') || 'null'); sessionStorage.removeItem('pg-join'); } catch (e) {}
      if (J && J.p && Date.now() - (J.at || 0) < 6 * 3600000 && OWNER === EMAIL) { ptySetLocal(clean(J.p)); let tries = 0;
        const tryJoin = async () => { tries++; const ok = await col.doc(C).get().then(x => x.exists, () => false); if (!ok) { if (tries < 30) setTimeout(tryJoin, 2000); return; }
          let s = {}; try { s = window.sheetSummary(); } catch (e) {}
          try { await ptyJoin(fs, EMAIL, clean(J.p), C, J.t || '', { name: s.name || '', race: s.race || '', cls: s.cls || '', level: s.level || 0, player: J.npc ? 'NPC' : playerName() || '' }); PTY_SET = Date.now(); ptyWatch(''); ptyWatch(clean(J.p)); pgLog(J.npc ? 'party_npc' : 'party_join', { target: J.p, tName: J.name || '', detail: s.name || '' });
            if (J.npc) { NPC = true; await Promise.all([hubCol ? hubCol.doc(C).set({ npc: clean(J.p) }, { merge: true }) : null, fs.collection('parties').doc(clean(J.p)).collection('cards').doc(C).set({ npc: true, player: 'NPC' }, { merge: true })].map(x => x && x.catch(() => {}))); }
            setTimeout(() => window.sheetToast(J.npc ? `<div><b>NPC added to ${escH(J.name || 'the party')}</b><div class="det">It shows on the party page for everyone in the party, but not in anyone’s character list. Open it from the party page.</div></div>` : `<div><b>Joined ${escH(J.name || 'the party')}</b><div class="det">Your party is in the Party tab: hand items over and cast spells on each other from there.</div></div>`, '', 9000), 2500); }
          catch (e) { PARTY = ''; ptyWatch(''); window.sheetToast(`<div><b>Couldn’t join ${escH(J.name || 'the party')}</b><div class="det">${escH(e && e.code === 'permission-denied' ? 'The invite link may have been turned off — ask your DM for a new one.' : (e && e.message) || String(e))}</div></div>`, 'fumble', 12000); } };
        setTimeout(tryJoin, 1500); } }
    setTimeout(() => window.sheetToast(`<div><b>Your character is saved</b><div class="det">${G ? 'It\'s on your party page. ' : ''}Open it on any device you're signed in on — it stays in sync. ${OWNER === NOBODY ? 'It has no owner, so only admins can see it (Admin → Characters).' : IS_ADMIN && OWNER !== EMAIL ? 'It belongs to ' + escH(OWNER) + '.' : 'Only you and the people you share it with can open it.'}</div></div>`, '', 12000), 600);
    hubChanged = true; hubSoon();
  }, 500); }
  // Back to the hub (desktop and phone).
  if (G) { const a = document.createElement('a'); a.href = URLS.hub(G); a.className = 'pg-hublink'; a.title = 'All characters'; if (FRAMED) a.target = '_top'; a.innerHTML = '<img class="pg-hl-ic" src="/icon-32.png" alt="" aria-hidden="true">Adventurer’s Tome'; document.body.appendChild(a);
    // On a computer it sits above the toolbar, level with the top of the header, and the toolbar drops so its bottom
    // lines up with the bottom of the level box.
    // On a computer the button, who's viewing and the shared tag live in their own row at the top of the toolbar, so
    // the page lays them out like everything else (nothing measured or moved by hand). Phones keep them at the top.
    const de = document.documentElement, hubRow = on => {
      const tb = document.querySelector('.ident-top .toolbar'), els = [a, window.__pgPresBox || document.querySelector('.pg-pres'), window.__pgSharedTag || document.querySelector('.pg-shared')].filter(Boolean); // (kept by reference: when the sheet redraws its top bar, the row goes with it and is put back here)
      if (!on || !tb) { const r = document.querySelector('.pg-hubrow'); els.forEach(el => { if (el.parentElement !== document.body) document.body.appendChild(el); }); if (r) r.remove(); return null; }
      let r = tb.querySelector(':scope > .pg-hubrow'); if (!r) { r = document.createElement('div'); r.className = 'pg-hubrow'; tb.prepend(r); }
      els.forEach(el => { if (el.parentElement !== r) r.appendChild(el); }); return r; };
    window.pgHubRow = () => hubRow(!de.classList.contains('mobile'));
    const align = () => {
      const lv = document.querySelector('.ident-top .lvlbox'), tb = document.querySelector('.ident-top .toolbar');
      if (de.classList.contains('mobile') || !lv || !tb) { hubRow(false); if (de.classList.contains('pg-al')) de.classList.remove('pg-al'); if (a.style.left) a.style.left = a.style.top = ''; return; }
      hubRow(true); if (!de.classList.contains('pg-al')) de.classList.add('pg-al');
      // the toolbar is as tall as the level box beside it: the Tome row lines up with its top, the buttons with its bottom
      // (the toolbar is as tall as the level box beside it - only while it's beside it: on a narrow window it has its own line)
      { const lr = lv.getBoundingClientRect(), tr = tb.getBoundingClientRect(), lh = tr.left >= lr.right - 2 ? Math.round(lr.height) + 'px' : '0px';
        if (de.style.getPropertyValue('--pg-lvh') !== lh) de.style.setProperty('--pg-lvh', lh); if (de.style.getPropertyValue('--pg-lvt')) de.style.removeProperty('--pg-lvt'); }
      placePres(); };
    let alignQ = 0; const alignSoon = () => { if (!alignQ) alignQ = requestAnimationFrame(() => { alignQ = 0; align(); }); };
    new MutationObserver(alignSoon).observe(document.body, { childList: true, subtree: true });
    addEventListener('resize', alignSoon); setInterval(align, 1500); alignSoon();
  }
  // The viewers bubble always sits just right of the Adventurer's Tome button (moved along with it).
  // Who's viewing: stays invisible while the page is still laying itself out, then fades in once it has stopped moving.
  let presKey = '', presT = 0;
  // The "View only" / "Shared with you" tag sits in the same row: after the viewers bubble, or after the back button.
  const placeShared = () => { const t = window.__pgSharedTag || document.querySelector('.pg-shared'), a = document.querySelector('.pg-hublink'); if (!t || !a) return; if (t.closest('.pg-hubrow')) { if (!t.classList.contains('placed')) t.classList.add('placed'); return; } if (!a.offsetParent || !a.offsetWidth) return;
    const box = document.querySelector('.pg-pres'), withBox = box && !box.hidden && box.classList.contains('ready') && box.offsetWidth;
    // (measured on the page, wherever the Tome button itself sits)
    const ar = a.getBoundingClientRect(), fx = getComputedStyle(t).position === 'fixed', sx = fx ? 0 : scrollX, sy = fx ? 0 : scrollY;
    const left = Math.round((withBox ? box.getBoundingClientRect().right : ar.right) + 8 + sx);
    // Not enough room in one line (phones): it wraps onto two short lines in the space that's left.
    const room = document.documentElement.clientWidth - 8 - (left - sx), top = Math.round(ar.top + ar.height / 2 + sy) + 'px', k = left + '|' + room + '|' + top + '|' + t.textContent; if (t._pk === k) return; t._pk = k; t.classList.remove('wrap'); t.style.maxWidth = '';
    if (t.offsetWidth > room) { t.classList.add('wrap'); t.style.maxWidth = Math.max(96, room) + 'px'; }
    // (still too wide: it keeps inside the window rather than making the page scroll sideways)
    t.style.left = (t.offsetWidth > room ? Math.max(8 + sx, document.documentElement.clientWidth - 8 - t.offsetWidth + sx) : left) + 'px'; t.style.top = top; t.classList.add('placed'); };
  const placePres = () => { placeShared(); const box = window.__pgPresBox || document.querySelector('.pg-pres'), a = document.querySelector('.pg-hublink'); if (box && box.closest('.pg-hubrow')) { if (!box.classList.contains('ready')) box.classList.add('ready'); return; } if (!box || !a || !a.offsetParent || !a.offsetWidth) return; // hidden behind a window: leave it where it was
    const l = (a.offsetLeft + a.offsetWidth + 8) + 'px', t = (a.offsetTop + a.offsetHeight / 2) + 'px'; if (box.style.left !== l) box.style.left = l; if (box.style.top !== t) box.style.top = t;
    if (box.classList.contains('ready')) return; if (document.documentElement.classList.contains('pg-al') || document.documentElement.classList.contains('mobile')) { box.classList.add('ready'); placeShared(); return; } const k = l + t + (a.offsetParent ? 1 : 0); if (k !== presKey) { presKey = k; clearTimeout(presT); presT = setTimeout(() => { if (box.isConnected && a.offsetParent) { box.classList.add('ready'); placeShared(); } else presKey = ''; }, 600); } placeShared(); };
  new ResizeObserver(() => placePres()).observe(document.documentElement);
  // Who's looking at this sheet right now — shown once it's shared: small portraits beside the back button, you too.
  // Each open copy checks in once a minute (only while its tab is showing) and drops off when closed or idle.
  let PRES_ON = false; const startPres = () => { if (PRES_ON) return; PRES_ON = true;
    const pcol = col.doc(C).collection('presence'), mine = pcol.doc(EMAIL); let seen = {}, box = null;
    // Keeps checking in while the tab is in the background too (browsers slow timers there to about once a minute,
    // which is still inside the window below) — someone with the sheet in another tab is still looking at it.
    // With a view-only link on, you're also listed where the public page can see you, and people on that link show here.
    const pv = PUB ? fs.collection('pubviews').doc(C).collection('live') : null; let anon = {}, PVID = '';
    if (pv) pgViewId(EMAIL).then(v => { PVID = v; beat(); }, () => {});
    // Only someone the sheet belongs to or is shared with shows up as viewing it. An admin who opened it without being
    // given access sees who's here but isn't listed (checked each time, so sharing it with them later puts them in).
    const counted = () => OWNER === EMAIL || VIEWERS.includes(EMAIL) || EDITORS.includes(EMAIL);
    // A phone and a computer keep their own check-ins in the same entry (atM/bgM, atD/bgD), so someone with the sheet open
    // on both shows as on the computer; "at"/"bg" stay the latest of either, for copies of the site from before.
    const PHONE = matchMedia('(hover: none) and (pointer: coarse)').matches, AK = PHONE ? 'atM' : 'atD', BK = PHONE ? 'bgM' : 'bgD';
    const fresh = t => Date.now() - (Number(t) || 0) < 200000;
    const beat = async () => { if (!counted()) { if (seen[EMAIL]) { delete seen[EMAIL]; leave(); } return; }
      const a = avaOf(ME), at = Date.now(), bg = !!document.hidden, rec = { name: NAME, pic: a.pic, color: a.color, clear: a.clear, at, bg, [AK]: at, [BK]: bg };
      seen[EMAIL] = Object.assign({}, seen[EMAIL] || {}, rec); try { await mine.set(rec, { merge: true }); } catch (e) {}
      if (pv && PVID) pv.doc(PVID).set({ anon: false, at, name: String(NAME || '').slice(0, 60), pic: a.pic || '', color: a.color || '', clear: !!a.clear }).catch(() => {}); };
    const leave = () => { const d = seen[EMAIL] || {}, other = PHONE ? 'atD' : 'atM', ob = PHONE ? 'bgD' : 'bgM'; // (still open on the other device: just drop this one)
      if (fresh(d[other])) mine.set({ [AK]: 0, at: d[other], bg: !!d[ob] }, { merge: true }).catch(() => {}); else mine.delete().catch(() => {}); if (pv && PVID) pv.doc(PVID).delete().catch(() => {}); };
    // The character's owner comes first whenever they're here, then you, then everyone else.
    // which device to show someone on: the computer whenever it's open there, else the phone (entries without the split: computer)
    const devOf = (em, d) => { const split = d.atD != null || d.atM != null;
      if (em === EMAIL && !PHONE) return { ph: false, bg: !!document.hidden };
      if (em === EMAIL) return fresh(d.atD) ? { ph: false, bg: !!d.bgD } : { ph: true, bg: !!document.hidden };
      if (!split) return { ph: false, bg: !!d.bg }; return fresh(d.atD) ? { ph: false, bg: !!d.bgD } : { ph: true, bg: !!d.bgM }; };
    const show = () => { const now = Date.now(), rank = em => em === OWNER ? 0 : em === EMAIL ? 1 : 2, here = Object.entries(seen).filter(([, d]) => fresh(Math.max(Number(d.at) || 0, Number(d.atD) || 0, Number(d.atM) || 0))).sort(([a], [b]) => rank(a) - rank(b));
      if (!box) { box = document.createElement('div'); box.className = 'pg-pres'; document.body.appendChild(box); window.__pgPresBox = box; }
      const anons = Object.values(anon).filter(d => now - (d.at || 0) < 200000);
      { const hid = !here.length && !anons.length; if (box.hidden !== hid) box.hidden = hid; } // you see yourself whenever you count as viewing it, on your own sheet too
      // (only redrawn when someone comes, goes or changes)
      const html = here.map(([em, d]) => { const { ph, bg } = devOf(em, d); /* green: looking at it now; yellow: open in a tab that isn't in front; a phone shape: on their phone */ return `<span class="pg-pw${bg ? ' bg' : ''}${ph ? ' onph' : ''}">${avaHTML(d.name, em, d.pic, em === EMAIL ? 'me' : '', (em === EMAIL ? (d.name || NAME) + ' (you)' : (d.name || em)) + (bg ? ' · has it open' + (ph ? ' on a phone, not in front' : ' in another tab') : ' · looking at it now' + (ph ? ' on a phone' : '')), { color: d.color, clear: d.clear })}<i></i></span>`; }).join('') + anons.map(() => anonAvaHTML(false)).join('');
      if (box._h !== html) { box._h = html; box.innerHTML = html; } placePres(); };
    // you show straight away, without waiting for the first list from the server
    if (counted()) { const a = avaOf(ME), t = Date.now(); seen[EMAIL] = { name: NAME, pic: a.pic, color: a.color, clear: a.clear, at: t, [AK]: t }; }
    beat(); show(); setInterval(beat, 60000); setInterval(show, 1500);
    if (pv) pv.where('anon', '==', true).onSnapshot(qs => { anon = {}; qs.docs.forEach(d => { anon[d.id] = d.data(); }); show(); }, () => {});
    document.addEventListener('visibilitychange', () => { beat(); show(); });
    addEventListener('pagehide', leave);
    pcol.onSnapshot(qs => { const me0 = seen[EMAIL]; seen = {}; qs.docs.forEach(d => { seen[d.id] = d.data(); }); if (!counted()) delete seen[EMAIL]; else if (!seen[EMAIL] && me0) seen[EMAIL] = me0; show(); }, () => {});
  };
  if (!NEW) startPres();
  // This device's settings for this character, kept on the player's account (users/<email>/devs/<device>_<character>):
  // what this device shows in Settings (its layout, light or dark, dice and Roll20 choices, which Settings tab), so an
  // admin can see them as they are here, live while it's open and as they were left once it's closed. Changes an admin
  // makes arrive in its "cmds" list and are put in quietly, as if they'd always been so.
  if (!NEW && !window.PG_AS && OWNER === EMAIL) {
    let DEV = lsGet('pg-devid'); if (!DEV || !/^[\w-]{8,40}$/.test(DEV)) { DEV = rid().slice(0, 16); lsSet('pg-devid', DEV); }
    const dref = fs.collection('users').doc(EMAIL).collection('devs').doc(DEV + '_' + C); let last = '', lastAt = 0, cmdOn = false;
    const kind = () => /iPad|Android(?!.*Mobile)/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1) ? 'tablet' : matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600 ? 'phone' : 'computer';
    const put = force => { if (!window.sheetDevSnap) return; let s; try { s = window.sheetDevSnap(); } catch (e) { return; } if (!s) return;
      const j = JSON.stringify(s), now = Date.now(); if (!force && j === last && now - lastAt < 30000) return; last = j; lastAt = now;
      dref.set({ c: C, cn: String(s.name || '').slice(0, 80), at: now, open: true, dev: pgDevName(), kind: kind(), snap: j.length < 200000 ? j : '{}' }).catch(() => {}); };
    const take = () => { if (cmdOn || !window.sheetRemoteApply) return; cmdOn = true;
      dref.collection('cmds').orderBy('at').onSnapshot(qs => { qs.docChanges().forEach(ch => { if (ch.type !== 'added') return; const d = ch.doc.data();
        try { window.sheetRemoteApply(d); } catch (e) {} ch.doc.ref.delete().catch(() => {}); }); setTimeout(() => put(true), 300); }, () => {}); };
    // settings an admin set up before this character was ever opened: whichever device opens it first takes them
    let firstOn = false; const takeFirst = () => { if (firstOn || !window.sheetRemoteApply) return; firstOn = true;
      fs.collection('users').doc(EMAIL).collection('devs').doc('first_' + C).collection('cmds').orderBy('at').get().then(qs => { if (qs.empty) return;
        qs.docs.forEach(x => { try { window.sheetRemoteApply(x.data()); } catch (e) {} x.ref.delete().catch(() => {}); }); setTimeout(() => put(true), 300); }).catch(() => {}); };
    const tick = () => { put(false); take(); takeFirst(); }; setTimeout(tick, 1500); setInterval(tick, 2000);
    addEventListener('pagehide', () => { dref.update({ open: false, at: Date.now() }).catch(() => {}); });
    addEventListener('pageshow', e => { if (e.persisted) put(true); }); }
  // Adding this page to a phone's home screen: the icon is the character's portrait (the party page uses the dice icon).
  const homeIcon = () => { try { const st = window.sheetState && window.sheetState(); if (!st || !st.created) return; document.title = (st.name || 'Character') + ' — Adventurer’s Tome';
    const set = (sel, mk) => { let e = document.head.querySelector(sel); if (!e) { e = mk(); document.head.appendChild(e); } return e; };
    set('meta[name="apple-mobile-web-app-title"]', () => Object.assign(document.createElement('meta'), { name: 'apple-mobile-web-app-title' })).content = st.name || 'Character';
    if (!st.portrait || st.portrait === homeIcon.p) return; homeIcon.p = st.portrait; const im = new Image(); im.onload = () => { try { const c = document.createElement('canvas'), n = 180, s = Math.min(im.width, im.height); c.width = c.height = n;
      const x = c.getContext('2d'); x.fillStyle = '#1f2a44'; x.fillRect(0, 0, n, n); x.drawImage(im, (im.width - s) / 2, (im.height - s) / 2 * 0.6, s, s, 0, 0, n, n);
      const url = c.toDataURL('image/png'); document.head.querySelectorAll('link[rel="apple-touch-icon"], link[rel="icon"]').forEach(l => l.remove());
      [['apple-touch-icon', ''], ['icon', 'image/png']].forEach(([rel, type]) => { const l = document.createElement('link'); l.rel = rel; if (type) l.type = type; l.href = url; document.head.appendChild(l); }); } catch (e) {} }; im.src = st.portrait; } catch (e) {} };
  setTimeout(homeIcon, 1500); setInterval(homeIcon, 60000);
  if (role() !== 'owner') { const t = document.createElement('div'); t.className = 'pg-shared' + (role() === 'view' ? ' view' : ''); window.__pgSharedTag = t; if (role() === 'view') t.innerHTML = 'View only<span class="pt-sub"> (changes are not saved)</span>'; else t.textContent = 'Shared with you · can edit'; document.body.appendChild(t); setTimeout(placeShared, 50); setInterval(placeShared, 1500); }
  verCheck();
})();

// ================= Sign in (once per device) =================
function signIn(auth, say, preview) {
  if (PG_BC) PG_BC.addEventListener('message', e => { if (e.data && e.data.t === 'signed-in' && document.querySelector('.pg-signin')) { PG_BC.postMessage({ t: 'ack' }); try { window.focus(); } catch (x) {} pgGo(null); } });
  const kickedMsg = (() => { try { const m = localStorage.getItem('pg-kicked'); localStorage.removeItem('pg-kicked'); return m || ''; } catch (e) { return ''; } })();
  // Beside the sign-in card: the tour video, and sample characters to try without an account.
  const base = PRETTY ? '/' : location.pathname, tryURL = k => PRETTY ? '/try/' + k : location.pathname + '?try=' + k;
  const LAND = (() => { try { return JSON.parse(localStorage.getItem('pg-landing') || 'null') || {}; } catch (e) { return {}; } })(), LVID = /^[\w-]{11}$/.test(LAND.video || '') ? LAND.video : SIGNIN_VIDEO;
  const vid = `<div class="si2-vid"${LAND.poster ? ` style="background-image:url(${escH(LAND.poster)})"` : ''}><iframe onload="var d=this.parentNode;setTimeout(function(){d.classList.add('on')},450)" src="https://www.youtube-nocookie.com/embed/${LVID}?rel=0" title="Adventurer’s Tome in two minutes" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>`;
  const tries = `<section class="si2-try"><h3>Try a character</h3><p>No account needed. Open a real sheet and roll, cast and level up — nothing is saved.</p>
    <div class="si2-chars">${TRIALS.map(([k, n, r, c, sub, col]) => `<a class="si2-char" href="${tryURL(k)}" style="--c:${col}"><span class="si2-ini">${escH(n.replace(/[’']/g, '').split(/\s+/).filter(w => !/^(of|the)$/i.test(w)).slice(0, 2).map(w => w[0]).join(''))}</span><span class="si2-tx"><b>${escH(n)}</b><small>${escH(c)}</small><small class="si2-sub">${escH(r)} · ${escH(sub)}</small></span><span class="si2-go" aria-hidden="true">→</span></a>`).join('')}</div></section>`;
  const FEAT = [['<g stroke-width="1.4"><path d="M12 2.2l8.5 4.9v9.8L12 21.8l-8.5-4.9V7.1z"/><path d="M12 7.6l4.3 7.4H7.7z"/><path d="M12 2.2v5.4M3.5 7.1L12 7.6l8.5-.5M3.5 7.1l4.2 7.9M20.5 7.1l-4.2 7.9M3.5 16.9l4.2-1.9M20.5 16.9l-4.2-1.9M7.7 15L12 21.8l4.3-6.8"/></g>', 'Sheets that do the math', 'Every bonus, slot and resource worked out and tracked as you play.'],
    ['<circle cx="9" cy="8" r="3.2"/><path d="M3 19c.6-3.3 3-5 6-5s5.4 1.7 6 5"/><circle cx="17" cy="9" r="2.6"/><path d="M15.5 14.2c2.6-.3 4.8 1.2 5.5 4.3"/>', 'Parties', 'See the whole table’s HP and conditions, send damage and healing.'],
    ['<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4M7 9h4M7 12h6"/>', 'The DM’s Desk', 'Turn order, dice, monsters, encounters and campaign notes.'],
    ['<path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 17v3h16v-3"/>', 'Import from D&amp;D Beyond', 'Paste a character link and bring it over.'],
    ['<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>', 'Rolls in Roll20', 'With the companion extension, rolls land in your game.'],
    ['<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>', 'On your phone', 'Add it to your home screen and it opens like an app.']];
  const feats = `<section class="si2-feats">${FEAT.map(([ic, t, d]) => `<div class="si2-feat"><svg viewBox="0 0 24 24" aria-hidden="true">${ic}</svg><div><b>${t}</b><small>${d}</small></div></div>`).join('')}</section>`;
  say(`<div class="pg-si2">${a2hsHTML()}<div class="pg-signin">${logoHTML()}<div class="pg-sdiv"></div><div class="si2-ctl"><h2>Sign in</h2>
    <button class="btn gold big" id="si-g"><svg viewBox="0 0 48 48" width="18" height="18" style="vertical-align:-3px;margin-right:8px"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.1C12.5 13.6 17.8 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 7-10.1 7-17.6z"/><path fill="#FBBC05" d="M10.6 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.2 0-11.5-4.1-13.4-9.9l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg>Sign in with Google</button>
    <div class="pg-or">or</div>
    <form id="si-f" class="who-f"><input id="si-e" type="email" placeholder="Your email address" autocomplete="email" required><button class="btn">Email me a link</button></form>
    <p class="hub-hint" id="si-msg">No Google account? We'll email you a sign-in link.</p>${kickedMsg ? `<p class="pg-kicked">${escH(kickedMsg)}</p>` : ''}</div>
    <div class="si2-help"><p class="pg-contact">Trouble signing in? <a href="${CONTACT}">Contact</a></p><p class="pg-legal"><a href="/privacy" target="_blank" rel="noopener">Privacy policy</a><span aria-hidden="true"> · </span><a href="/terms" target="_blank" rel="noopener">Terms</a><span aria-hidden="true"> · </span><a href="/accessibility" target="_blank" rel="noopener">Accessibility</a></p></div></div><div class="si2-vbox">${vid}</div>${tries}${feats}</div>`);
  // A preview (you're already signed in): a note across the top, and the sign-in controls do nothing.
  if (preview) { const ld = document.getElementById('pg-load'); ld.querySelectorAll('.si2-ctl button, .si2-ctl input').forEach(x => { x.disabled = true; x.title = 'You’re already signed in — this is a preview'; });
    const n = document.createElement('div'); n.className = 'si2-prev'; n.innerHTML = '<span>Front page preview — you’re signed in, so sign-in is off here.</span><a href="/">Back to the lobby</a>'; const pg = ld.querySelector('.pg-si2'); if (pg) pg.before(n); else ld.appendChild(n); }
  wireA2HS(document.getElementById('pg-load'));
  wireDie(document.getElementById('pg-load'));
  // the admin's choice of video and thumbnail (Admin → Landing video), remembered on this device for next time
  try { firebase.firestore().collection('config').doc('landing').get().then(d => { const L = d.exists ? d.data() : {}, v = /^[\w-]{11}$/.test(L.video || '') ? L.video : SIGNIN_VIDEO, pst = String(L.poster || '');
    try { if (d.exists) localStorage.setItem('pg-landing', JSON.stringify({ video: v, poster: pst })); else localStorage.removeItem('pg-landing'); } catch (e) {}
    const box = document.querySelector('.si2-vid'); if (!box) return; box.style.backgroundImage = pst ? `url("${pst}")` : '';
    const f = box.querySelector('iframe'); if (f && !f.src.includes('/embed/' + v)) { box.classList.remove('on'); f.src = `https://www.youtube-nocookie.com/embed/${v}?rel=0`; } }, () => {}); } catch (e) {}
  // Big screens (or a low display scale): the whole sign-in page is scaled up as one piece, so it fills the screen the
  // same way it does on a 1080p monitor instead of leaving empty space around it.
  const siFit = () => { const el = document.querySelector('.pg-si2'); if (!el) { removeEventListener('resize', siFit); return; }
    // The browser's own zoom (Ctrl + / −) still works on top: it's read from how the window's size compares with the page's
    // and left out of the fit, so zooming in still makes things bigger. (outerWidth is in screen pixels, innerWidth in page pixels.)
    const r = outerWidth && innerWidth ? outerWidth / innerWidth : 1, steps = [.25, .33, .5, .67, .75, .8, .9, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3, 4, 5],
      bz = steps.find(v => Math.abs(r - v) / v < .025) || 1;
    const W = innerWidth * bz, H = innerHeight * bz, z = innerWidth > 920 && W > 920 ? Math.max(1, Math.min(W / 1900, H / 930)) : 1, z2 = z < 1.03 ? 1 : Math.round(z * 100) / 100;
    el.style.zoom = z2 === 1 ? '' : z2; el.style.setProperty('--VW', (innerWidth / z2) + 'px'); el.style.setProperty('--VH', (innerHeight / z2) + 'px'); };
  siFit(); addEventListener('resize', siFit);
  // Errors and the "check your email" note show in the box just above the bottom divider (where "You've been signed
  // out" appears), replacing it; the hint line under the email field stays as it is.
  const msg = (t, ok) => { const card = document.querySelector('.pg-signin'); if (!card) return; let m = card.querySelector('.pg-kicked');
    if (!m) { m = document.createElement('p'); m.className = 'pg-kicked'; const ctl = card.querySelector('.si2-ctl') || card; ctl.appendChild(m); }
    m.classList.toggle('ok', !!ok); m.innerHTML = t; if (m.animate && !PG_CALM) m.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' }); };
  document.getElementById('si-g').onclick = async () => { const pr = new firebase.auth.GoogleAuthProvider(); pr.setCustomParameters({ prompt: 'select_account' });
    // Google's window opens centred on this browser window (Firebase centres it on the screen, which on a second monitor or a
    // scaled display can land it off to one side)
    const wo = window.open; window.open = function (u, n, f) { try { f = String(f || ''); const w = Number((/width=(\d+)/.exec(f) || [])[1]) || 500, h = Number((/height=(\d+)/.exec(f) || [])[1]) || 600;
        const l = Math.round(window.screenX + Math.max(0, (window.outerWidth - w) / 2)), t = Math.round(window.screenY + Math.max(0, (window.outerHeight - h) / 2));
        f = f.replace(/left=-?\d+/, 'left=' + l).replace(/top=-?\d+/, 'top=' + t); if (!/left=/.test(f)) f += ',left=' + l + ',top=' + t; } catch (x) {} return wo.call(window, u, n, f); };
    setTimeout(() => { window.open = wo; }, 1500);
    try { const r = await auth.signInWithPopup(pr); if (window.PG_TEST) try { sessionStorage.setItem('pg-si-ok', JSON.stringify({ t: Date.now(), e: r && r.user && r.user.email })); } catch (x) {} pgGo(null); } catch (e) { window.open = wo; const c = (e && e.code) || '';
      // closing Google's window (or opening it twice) just leaves you here; only a browser that blocks the window goes over to Google's page instead
      if (/popup-closed-by-user|cancelled-popup-request|user-cancelled/.test(c)) return;
      if (/popup-blocked|operation-not-supported/.test(c)) { auth.signInWithRedirect(pr); return; }
      msg('Couldn\'t sign in: ' + escH((e && e.message) || e)); } };
  document.getElementById('si-f').onsubmit = async e => { e.preventDefault(); const em = document.getElementById('si-e').value.trim().toLowerCase(); if (!em) return;
    try { await auth.sendSignInLinkToEmail(em, { url: location.origin + location.pathname, handleCodeInApp: true }); try { localStorage.setItem('dnd-signin-email', em); localStorage.setItem('dnd-signin-back', location.href); } catch (x) {}
      msg(`<b>Check your email</b> (${escH(em)}) for a sign-in link and open it on this device. If it isn't there in a minute, look in Spam.`, true); } catch (x) { msg('Couldn\'t send the link: ' + escH((x && x.message) || x)); } };
}

// ================= The hub, and the admin section =================
function hub(fs, auth, G, ctx) {
  const { EMAIL, IS_ADMIN, IS_OWNER, user, signOut, ME, page } = ctx; let ADMINS = ctx.ADMINS || [];
  const OPEN = 'dnd-hub-open:' + G;
  const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const ago = t => { if (!t) return ''; const s = (Date.now() - t) / 1000; return s < 60 ? 'just now' : s < 3600 ? Math.floor(s / 60) + 'm ago' : s < 86400 ? Math.floor(s / 3600) + 'h ago' : Math.floor(s / 86400) + 'd ago'; };
  const day = t => t ? new Date(t).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' }) : '';
  const base = location.pathname, HUB = URLS.hub(G), ADMIN_URL = URLS.admin(G); window.PG_HUBU = HUB;
  const ADMIN = page === 'admin';
  document.title = ADMIN ? 'Admin — Adventurer’s Tome' : 'Adventurer’s Tome';
  { const keep = document.getElementById('pg-load'); [...document.body.childNodes].forEach(n => { if (n !== keep) n.remove(); }); // the loading screen stays put (and keeps fading) while the page is swapped in under it
    document.body.insertAdjacentHTML('afterbegin', '<div id="hub"></div><div id="hub-modal" class="hub-modal"></div><div id="hub-toast" class="hub-toast" role="status" aria-live="polite"></div>'); }
  document.body.className = 'hubbody' + (ADMIN ? ' adminbody' : '');
  const root = document.getElementById('hub'), modal = document.getElementById('hub-modal');
  // One window replacing another (a button in one opening the next, or closing one and opening another straight away):
  // the old card fades out where it was while the new one comes in. The same window redrawn doesn't animate again.
  (() => { const P = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML'), seen = new MutationObserver(() => {}); seen.observe(modal, { attributes: true, attributeFilter: ['class'], attributeOldValue: true });
    const keyOf = h => { h = String(h || ''); const b = h.match(/<h[23]\b[^>]*>([\s\S]*?)<\/h[23]>/i), a = h.match(/^\s*<[a-z0-9]+\b[^>]*?\bid="([^"]+)"/i); return (b ? b[1].replace(/<[^>]+>/g, '').trim() : '') || (a ? '#' + a[1] : ''); };
    let key = '';
    Object.defineProperty(modal, 'innerHTML', { configurable: true, get() { return P.get.call(this); }, set(v) {
      const recs = seen.takeRecords(), on = modal.classList.contains('on') && !modal.classList.contains('closing');
      const just = !modal.classList.contains('on') && recs.some(r => (' ' + (r.oldValue || '') + ' ').includes(' on '));
      const k = keyOf(v), card = modal.querySelector(':scope > .hub-card:not(.hm-ghost)'), calm = PG_CALM || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
      let ghost = null, st = 0, same = (on || just) && key && k === key;
      if ((on || just) && card && !same && !calm) { if (just) modal.classList.add('on'); const r = card.getBoundingClientRect(); st = card.scrollTop; if (just) modal.classList.remove('on');
        if (r.width) { ghost = card.cloneNode(true); ghost.classList.add('hm-ghost'); ghost.removeAttribute('id'); ghost.querySelectorAll('[id]').forEach(x => x.removeAttribute('id')); ghost.setAttribute('aria-hidden', 'true'); ghost.inert = true;
          Object.assign(ghost.style, { position: 'fixed', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', maxHeight: 'none', margin: '0', translate: 'none' }); } }
      key = k; P.set.call(this, v);
      if (ghost) { modal.appendChild(ghost); // (after the new window, so anything looking for the window finds the real one first; it's drawn behind it)
        if (st) queueMicrotask(() => { ghost.scrollTop = st; }); setTimeout(() => ghost.remove(), 260); }
      else if (same && modal.classList.contains('on') && modal.getAnimations) [...modal.children].forEach(x => x.getAnimations().forEach(an => { try { an.finish(); } catch (e) {} })); } }); })();
  if (TOUCH && !document.documentElement.classList.contains('pg-touch')) { document.documentElement.classList.add('pg-touch'); noHover(); }
  // no pinch-zooming the characters page (it should feel like an app, not a web page)
  if (TOUCH && !window.PG_NOZOOM) { window.PG_NOZOOM = true; ['gesturestart', 'gesturechange'].forEach(t => document.addEventListener(t, e => { if (!document.body.classList.contains('adminbody') && !e.target.closest('.hub-modal')) e.preventDefault(); }, { passive: false })); }
  let chars = [], open = {}, view = ['shared', 'parties'].includes(ctx.view) ? ctx.view : 'mine';
  // The lobby's tabs, left to right.
  const VIEWS = ['mine', 'parties', 'shared'], vi = v => Math.max(0, VIEWS.indexOf(v));
  try { open = JSON.parse(ls.get(OPEN) || '{}'); } catch (e) {}
  const toast = t => { const el = document.getElementById('hub-toast'); el.textContent = t; el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 2600); };
  const usersCol = fs.collection('users'), charsCol = fs.collection('groups/' + G + '/chars'), sheets = fs.collection('sheets');
  const FV = firebase.firestore.FieldValue;
  // Names come from each account's own record, looked up only when needed and remembered for this visit.
  const UC = {}, NAMES = {};
  const remember = (em, u) => { UC[em] = Promise.resolve(u); if (u && u.name) NAMES[em] = u.name; };
  const userDoc = em => UC[em] || (UC[em] = usersCol.doc(em).get().then(x => { const d = x.exists ? x.data() : null; if (d && d.name) NAMES[em] = d.name; return d; }, () => null));
  const nameOf = em => em === NOBODY ? 'No owner' : NAMES[em] || em;
  const needNames = ems => Promise.all([...new Set(ems.filter(Boolean))].map(userDoc));
  if (ME) remember(EMAIL, ME);
  const myName = () => NAMES[EMAIL] || user.displayName || EMAIL.split('@')[0];
  addEventListener('pg-myname', e => { const nm = e.detail.name; NAMES[EMAIL] = nm; remember(EMAIL, Object.assign({}, ME || {}, { name: nm })); if (typeof chars !== 'undefined') chars.filter(isMine).forEach(c => { if (c.player === nm) return; c.player = nm; charsCol.doc(c.id).set({ player: nm }, { merge: true }).catch(() => {}); }); try { draw(); } catch (x) {} });
  const isMine = c => (c.owner || '') === EMAIL;
  // Your name (shown on your characters as the player, and to the people you share with): the pencil beside it.
  function renameMe() {
    modal.innerHTML = `<div class="hub-card"><h2>Your name</h2><p class="hub-hint">Shown on your characters as the player, and to people you share them with.</p>
      <form id="rn-f" class="who-f"><input id="rn-n" maxlength="40" autocomplete="name" value="${esc(myName())}" required></form>
      <div class="row"><button class="btn ghost" id="rn-x">Cancel</button><button class="btn gold" id="rn-ok">Save</button></div></div>`;
    modal.classList.add('on'); const inp = modal.querySelector('#rn-n'); setTimeout(() => { inp.focus(); inp.select(); }, 30);
    const save = async () => { const nm = inp.value.replace(/\s+/g, ' ').trim().slice(0, 40); if (!nm) { toast('Type a name.'); return; } if (nm === myName()) { close(); return; }
      try { await usersCol.doc(EMAIL).update({ name: nm, nameLower: nm.toLowerCase(), keys: searchKeys(nm, EMAIL.split('@')[0], EMAIL) }); }
      catch (x) { toast(x && x.code === 'permission-denied' ? 'Changing your name isn’t switched on yet.' : 'Couldn’t save your name: ' + (x.message || x)); return; }
      NAMES[EMAIL] = nm; if (ME) ME.name = nm; pgLog('rename_user', { target: EMAIL, tName: nm, detail: 'changed their own name' });
      chars.filter(isMine).forEach(c => { c.player = nm; charsCol.doc(c.id).set({ player: nm }, { merge: true }).catch(() => {}); });
      close(); toast('Name changed to ' + nm + '.'); draw(); };
    modal.querySelector('#rn-f').onsubmit = e => { e.preventDefault(); save(); }; modal.querySelector('#rn-ok').onclick = save; modal.querySelector('#rn-x').onclick = close; }
  const close = () => modal.classList.remove('on');
  const pic = c => c.thumb ? `<img class="hc-pic" src="${esc(c.thumb)}" alt=""${accStyle(c)}>` : `<span class="hc-pic hc-nopic"${accStyle(c)}>${esc(initials(c.name || '?'))}</span>`;
  // The wordmark: a gold d20 crest beside "Adventurer's" in spaced small caps over a large serif "Tome".
  const shareIcon = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>';
  // Icons for the ⋯ menus (same line style as the old row buttons).
  const mi = d => `<svg class="mi" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const MI = { pin: mi('<path d="M9 3h6l-1 6 4 4H6l4-4z"/><path d="M12 13v8"/>'), unpin: mi('<path d="M9 3h6l-1 6 4 4H6l4-4z"/><path d="M12 13v8"/><path d="M3 3l18 18"/>'), share: shareIcon.replace(/width="\d+"/, 'width="16"').replace(/height="\d+"/, 'height="16"').replace('<svg', '<svg class="mi"'),
    move: mi('<circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M16 11h6M19 8l3 3-3 3"/>'), leave: mi('<path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4"/><path d="M10 17l-5-5 5-5M5 12h11"/>'),
    del: mi('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'), copy: mi('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a1 1 0 0 1 1-1h10"/>'),
    exp: mi('<path d="M12 4v11M7 10l5 5 5-5"/><path d="M5 19h14"/>'), tok: mi('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="10" r="2.6"/><path d="M7.5 17.5c1-2.2 2.6-3.2 4.5-3.2s3.5 1 4.5 3.2"/>') };

  // ----- actions on one character (used by the hub's menus and the admin section) -----
  // A character's saved sheet, put back together (big sheets are split across a few documents).
  async function sheetText(id) { const m = await sheets.doc(id).get(); if (!m.exists) throw new Error('That character couldn’t be found.'); const d = m.data(); let str = d.data || ''; const n = Number(d.n) || 1;
    for (let k = 1; k < n; k++) { const p = await sheets.doc(id + '_p' + k).get(); str += (p.exists && p.data().data) || ''; } return { str, main: d }; }
  const newId = () => { const a = new Uint8Array(18); crypto.getRandomValues(a); return btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const chunks = (str, size = 900000) => { const out = []; for (let i = 0; i < str.length; i += size) out.push(str.slice(i, i + size)); return out.length ? out : ['']; };
  const clip = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));
  // Make a copy: a new character of your own with everything the original has (yours or one shared with you).
  async function copyChar(c) { toast('Copying ' + (c.name || 'the character') + '…');
    try { const { str, main } = await sheetText(c.id), st = JSON.parse(str), now = Date.now(), id = newId();
      const nm = ((st.name || c.name || 'Character') + ' (copy)').slice(0, 60); st.name = nm; st.id = newId(); st.player = myName(); st.savedAt = now;
      const parts = chunks(JSON.stringify(st)), acc = { owner: EMAIL, viewers: [], editors: [] };
      for (let k = 1; k < parts.length; k++) await sheets.doc(id + '_p' + k).set(Object.assign({ savedAt: now, data: parts[k] }, acc));
      await sheets.doc(id).set(Object.assign({ v: 2, savedAt: now, tab: main.tab || 'x', n: parts.length, data: parts[0], g: G }, acc));
      const sum = clip({ owner: EMAIL, name: nm, player: myName(), race: c.race, cls: c.cls, level: c.level, thumb: c.thumb || '', keys: searchKeys(nm), viewers: [], editors: [], createdAt: now, updatedAt: now, by: myName() });
      await charsCol.doc(id).set(sum); pgLog('create', { target: id, tName: nm, detail: 'copy of ' + (c.name || 'a character') });
      if (view !== 'mine') switchView('mine'); toast('Made a copy: ' + nm + '.'); }
    catch (x) { toast('Couldn’t copy it: ' + (x.message || x)); } }
  // Export: the character as one stand-alone .html file that opens in any browser, no account needed.
  async function exportChar(c) { toast('Preparing ' + (c.name || 'the character') + '…');
    try { const [{ str }, tpl] = await Promise.all([sheetText(c.id), fetch(window.PG_ASSETS.blank).then(r => { if (!r.ok) throw new Error('couldn’t load the sheet file'); return r.text(); })]);
      const open = '<script id="sheet-data" type="application/json">', a = tpl.indexOf(open), b = tpl.indexOf('</' + 'script>', a); if (a < 0 || b < 0) throw new Error('bad sheet file');
      const out = tpl.slice(0, a + open.length) + str.replace(/</g, '\\u003c') + tpl.slice(b);
      const fname = (c.name || 'character').replace(/[^\w-]+/g, '_') + '_' + new Date().toISOString().slice(0, 10) + '_sheet.html';
      const el = document.createElement('a'); el.href = URL.createObjectURL(new Blob([out], { type: 'text/html' })); el.download = fname; document.body.appendChild(el); el.click(); setTimeout(() => { URL.revokeObjectURL(el.href); el.remove(); }, 1500);
      toast('Downloaded ' + fname + '.'); }
    catch (x) { toast('Couldn’t export it: ' + (x.message || x)); } }
  // Download token: a round picture of the character for a virtual tabletop, ringed in the sheet's accent colour.
  // Download token: a window to make the character's token the way you want it (the same choices as the DM's Desk token
  // maker): the portrait (or another picture) dragged and zoomed into place, the border's colour, width and shine, round
  // or square, and the size. Works with a finger too (drag, pinch to zoom). Nothing is uploaded.
  const TKC = [['Gold', '#c9962b'], ['Silver', '#aab3bd'], ['Bronze', '#a0612f'], ['Crimson', '#a8262a'], ['Royal blue', '#2c5fa8'], ['Forest', '#2f7a43'], ['Violet', '#6d45a8'], ['Obsidian', '#26262b'], ['Bone', '#e9e2d0']];
  async function tokenChar(c) {
    let st = {}; try { st = JSON.parse((await sheetText(c.id)).str); } catch (e) {}
    const acc = /^#[0-9a-f]{6}$/i.test((st.theme || {}).accent || '') ? st.theme.accent.toLowerCase() : '', name = st.name || c.name || 'character';
    const T = { im: null, z: 1, x: 0, y: 0, color: acc || '#c9962b', bw: 2.5, shade: true, shape: 'round', size: 512 };
    const cols = (acc && !TKC.some(([, v]) => v === acc) ? [['Their colour', acc]] : []).concat(TKC);
    const hex = h => { const n = parseInt(String(h).replace('#', ''), 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; }, mix = (h, t, a) => `rgb(${hex(h).map(v => Math.round(v + ((t === 'w' ? 255 : 0) - v) * a)).join(',')})`;
    const path = (g, N, inset, add) => { if (!add) g.beginPath(); const s0 = Math.max(0, N - 2 * inset), half = s0 / 2;
      if (T.shape === 'round') { const rr = Math.max(0, N / 2 - inset); g.moveTo(N / 2 + rr, N / 2); g.arc(N / 2, N / 2, rr, 0, Math.PI * 2); g.closePath(); return; }
      const r = Math.max(0, Math.min(half, N * .09 - inset * .6)), a = inset, b = inset + s0; g.moveTo(a + r, a); g.lineTo(b - r, a); g.arcTo(b, a, b, a + r, r); g.lineTo(b, b - r); g.arcTo(b, b, b - r, b, r); g.lineTo(a + r, b); g.arcTo(a, b, a, b - r, r); g.lineTo(a, a + r); g.arcTo(a, a, a + r, a, r); g.closePath(); };
    const clampXY = () => { if (!T.im) return; const W = T.im.naturalWidth, H = T.im.naturalHeight, k = Math.max(1 / W, 1 / H) * T.z, mx = Math.max(0, (W * k - 1) / 2), my = Math.max(0, (H * k - 1) / 2); T.x = Math.max(-mx, Math.min(mx, T.x)); T.y = Math.max(-my, Math.min(my, T.y)); };
    const draw = (g, N) => { g.clearRect(0, 0, N, N); const b = T.bw / 100 * N, D = N - 2 * b;
      g.save(); path(g, N, b); g.clip();
      if (T.im) { clampXY(); const W = T.im.naturalWidth, H = T.im.naturalHeight, k = Math.max(D / W, D / H) * T.z, dw = W * k, dh = H * k; g.imageSmoothingQuality = 'high'; g.drawImage(T.im, N / 2 - dw / 2 + T.x * D, N / 2 - dh / 2 + T.y * D, dw, dh); }
      else { g.fillStyle = '#1f2a44'; g.fillRect(0, 0, N, N); g.fillStyle = '#f3e7c6'; g.font = `800 ${Math.round(N * .37)}px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(name).split(/\s+/).slice(0, 2).map(w => w[0] || '').join('').toUpperCase(), N / 2, N / 2 + N * .02); }
      g.restore(); if (b <= 0) return;
      g.save(); path(g, N, 0); path(g, N, b, true);
      if (T.shade) { const gr = g.createLinearGradient(0, 0, N * .35, N); gr.addColorStop(0, mix(T.color, 'w', .45)); gr.addColorStop(.38, T.color); gr.addColorStop(.62, mix(T.color, 'b', .28)); gr.addColorStop(.82, mix(T.color, 'w', .18)); gr.addColorStop(1, mix(T.color, 'b', .4)); g.fillStyle = gr; } else g.fillStyle = T.color;
      g.fill('evenodd'); g.restore();
      if (T.shade) { const lw = Math.max(1, N * .006); g.save(); g.lineWidth = lw; g.strokeStyle = 'rgba(0,0,0,.45)'; path(g, N, b + lw / 2); g.stroke(); g.strokeStyle = 'rgba(0,0,0,.35)'; path(g, N, lw / 2); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.28)'; path(g, N, lw * 1.6); g.stroke(); g.restore(); } };
    const seg = (k, opts) => `<div class="pa-seg tk-seg">${opts.map(([v, t]) => `<button type="button" data-tk="${k}" data-v="${v}" class="${String(T[k]) === String(v) ? 'on' : ''}">${t}</button>`).join('')}</div>`;
    modal.innerHTML = `<div class="hub-card wide tk-card"><h2>${esc(name)}’s token</h2>
      <div class="tk-grid"><div class="tk-left"><div class="tk-box" id="tk-box"><canvas id="tk-c" tabindex="0" aria-label="Token preview. Drag to move the picture, scroll or pinch to zoom."></canvas></div>
        <div class="tk-zoom"><span>Zoom</span><input type="range" id="tk-z" min="1" max="5" step="0.01" value="1" aria-label="Zoom"><button type="button" class="btn ghost sm" id="tk-reset">Reset</button></div>
        <p class="hub-hint tk-hint">Drag the picture to move it. Scroll or pinch to zoom.</p></div>
      <div class="tk-ctl">
        <label class="pa-fld"><span>Picture</span><div class="tk-row"><button type="button" class="btn ghost sm" id="tk-pick">Choose another picture</button>${st.portrait || c.thumb ? '<button type="button" class="btn ghost sm" id="tk-port">Use the portrait</button>' : ''}</div><input type="file" id="tk-f" accept="image/*" hidden></label>
        <div class="pa-fld"><span>Border colour</span><div class="tk-sws">${cols.map(([n, v]) => `<button type="button" class="tk-sw" data-col="${v}" style="--c:${v}" title="${esc(n)}" aria-label="${esc(n)}"></button>`).join('')}<label class="tk-sw tk-cus" title="Any colour"><input type="color" id="tk-col" value="${T.color}" aria-label="Any colour"></label></div></div>
        <div class="pa-fld"><span>Border width</span><div class="tk-row"><input type="range" id="tk-bw" min="0" max="14" step="0.5" value="${T.bw}" aria-label="Border width"><output id="tk-bwo"></output></div></div>
        <label class="tk-chk"><input type="checkbox" id="tk-shade" checked> Metal shine on the border</label>
        <div class="pa-fld"><span>Shape</span>${seg('shape', [['round', 'Round'], ['square', 'Square']])}</div>
        <div class="pa-fld"><span>Download size</span>${seg('size', [[256, '256px'], [512, '512px'], [1024, '1024px']])}</div>
      </div></div>
      <div class="row"><button class="btn ghost" id="tk-x">Close</button><button class="btn gold" id="tk-dl">Download PNG</button></div></div>`;
    modal.classList.add('on'); const $m = q => modal.querySelector(q), cv = $m('#tk-c');
    const redraw = () => { if (!cv.isConnected) return; const px = Math.round(cv.clientWidth * (devicePixelRatio || 1)); if (px && cv.width !== px) cv.width = cv.height = px; draw(cv.getContext('2d'), cv.width); };
    const sync = () => { modal.querySelectorAll('.tk-sw[data-col]').forEach(b => { const on = b.dataset.col === T.color; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
      const cus = $m('.tk-cus'), custom = !cols.some(([, v]) => v === T.color); cus.classList.toggle('on', custom); cus.style.setProperty('--c', custom ? T.color : 'transparent');
      modal.querySelectorAll('[data-tk]').forEach(b => b.classList.toggle('on', String(T[b.dataset.tk]) === b.dataset.v)); $m('#tk-box').classList.toggle('sq', T.shape === 'square');
      $m('#tk-bwo').textContent = T.bw ? T.bw.toFixed(1) + '%' : 'None'; $m('#tk-z').value = T.z;
      modal.querySelectorAll('.tk-card input[type=range]').forEach(r => r.style.setProperty('--p', ((+r.value - +r.min) / (+r.max - +r.min || 1) * 100) + '%')); redraw(); };
    const zoom = nz => { nz = Math.max(1, Math.min(5, nz)); T.x *= nz / T.z; T.y *= nz / T.z; T.z = nz; sync(); };
    const load = src => new Promise(res => { if (!src) return res(); const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => { T.im = im; T.z = 1; T.x = T.y = 0; sync(); res(); }; im.onerror = () => { toast('Couldn’t open that picture.'); res(); }; im.src = src; });
    const portrait = st.portrait || c.thumb || ''; load(portrait).then(sync);
    $m('#tk-x').onclick = close;
    $m('#tk-pick').onclick = () => $m('#tk-f').click(); $m('#tk-f').onchange = e => { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (f) load(URL.createObjectURL(f)); };
    if ($m('#tk-port')) $m('#tk-port').onclick = () => load(portrait);
    $m('#tk-reset').onclick = () => { T.z = 1; T.x = T.y = 0; sync(); };
    modal.querySelectorAll('.tk-sw[data-col]').forEach(b => b.onclick = () => { T.color = b.dataset.col; sync(); });
    $m('#tk-col').oninput = e => { T.color = e.target.value; sync(); };
    $m('#tk-bw').oninput = e => { T.bw = +e.target.value; sync(); }; $m('#tk-z').oninput = e => zoom(+e.target.value);
    $m('#tk-shade').onchange = e => { T.shade = e.target.checked; redraw(); };
    modal.querySelectorAll('[data-tk]').forEach(b => b.onclick = () => { T[b.dataset.tk] = b.dataset.tk === 'size' ? +b.dataset.v : b.dataset.v; sync(); });
    // drag to move, wheel or pinch to zoom, arrow keys to nudge
    const inner = () => cv.clientWidth * (1 - 2 * T.bw / 100) || 1, pts = new Map(); let last = null, pinch = 0;
    cv.addEventListener('wheel', e => { e.preventDefault(); zoom(T.z * Math.exp(-e.deltaY * .0015)); }, { passive: false });
    cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); last = [e.clientX, e.clientY]; if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); } cv.classList.add('drag'); });
    cv.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(T.z * d / pinch); pinch = d; return; }
      if (!last) return; T.x += (e.clientX - last[0]) / inner(); T.y += (e.clientY - last[1]) / inner(); last = [e.clientX, e.clientY]; redraw(); });
    const up = e => { pts.delete(e.pointerId); pinch = 0; last = [...pts.values()][0] || null; if (!pts.size) cv.classList.remove('drag'); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('keydown', e => { const k = .02, m = { ArrowLeft: [-k, 0], ArrowRight: [k, 0], ArrowUp: [0, -k], ArrowDown: [0, k] }[e.key]; if (m) { e.preventDefault(); T.x += m[0]; T.y += m[1]; redraw(); } else if (e.key === '+' || e.key === '=') zoom(T.z * 1.1); else if (e.key === '-') zoom(T.z / 1.1); });
    if (window.ResizeObserver) new ResizeObserver(redraw).observe(cv);
    $m('#tk-dl').onclick = () => { const out = document.createElement('canvas'); out.width = out.height = T.size; try { draw(out.getContext('2d'), T.size); } catch (e) {}
      out.toBlob(bl => { if (!bl) return toast('Couldn’t make the token (the picture may be from a site that doesn’t allow it). Try choosing the picture from your device.'); const fname = String(name).replace(/[^\w-]+/g, '_') + '_token.png', el = document.createElement('a'); el.href = URL.createObjectURL(bl); el.download = fname; document.body.appendChild(el); el.click(); setTimeout(() => { URL.revokeObjectURL(el.href); el.remove(); }, 1500); toast('Downloaded ' + fname + '.'); }, 'image/png'); };
    sync();
  }
  // View-only link: a copy of the sheet anyone can open without signing in, kept up to date as it's edited.
  const pubCol = fs.collection('pub'), pubURL = t => location.origin + (PRETTY ? '/view/' + t : location.pathname + '?pv=' + t);
  async function pubOn(c) { const { str, main } = await sheetText(c.id); const t = main.pub || newId().slice(0, 22), parts = chunks(str), now = Number(main.savedAt) || Date.now();
    for (let k = 1; k < parts.length; k++) await pubCol.doc(t + '_p' + k).set({ c: c.id, savedAt: now, data: parts[k] });
    await pubCol.doc(t).set({ c: c.id, savedAt: now, n: parts.length, data: parts[0], v: 2, tab: String(main.tab || 'x') });
    if (main.pub !== t) await sheets.doc(c.id).update({ pub: t }); charsCol.doc(c.id).set({ pub: true }, { merge: true }).catch(() => {}); return t; }
  async function pubOff(c, t) { const m = await pubCol.doc(t).get().catch(() => null), n = Number(m && m.exists && m.data().n) || 1;
    await sheets.doc(c.id).update({ pub: firebase.firestore.FieldValue.delete() }); charsCol.doc(c.id).set({ pub: false }, { merge: true }).catch(() => {}); for (let k = 1; k < n; k++) await pubCol.doc(t + '_p' + k).delete().catch(() => {}); await pubCol.doc(t).delete().catch(() => {}); }
  // Who else can open a character: everyone in "viewers" can look; those also in "editors" can change it.
  async function setAccess(c, V, E) {
    const acc = { viewers: V, editors: E.filter(x => V.includes(x)) };
    const s0 = await sheets.doc(c.id).get(); const n = Number(s0.exists && s0.data().n) || 1;
    await sheets.doc(c.id).update(acc); for (let k = 1; k < n; k++) await sheets.doc(c.id + '_p' + k).update(acc).catch(() => {});
    await charsCol.doc(c.id).set(acc, { merge: true });
    const V0 = c.viewers || [], E0 = c.editors || [], nm = c.name || '';
    acc.viewers.filter(x => !V0.includes(x)).forEach(x => pgLog('share', { target: c.id, tName: nm, detail: x + (acc.editors.includes(x) ? ' (can edit)' : ' (view only)') }));
    V0.filter(x => !acc.viewers.includes(x)).forEach(x => pgLog('unshare', { target: c.id, tName: nm, detail: x }));
    acc.viewers.filter(x => V0.includes(x) && E0.includes(x) !== acc.editors.includes(x)).forEach(x => pgLog('access', { target: c.id, tName: nm, detail: x + (acc.editors.includes(x) ? ' can now edit' : ' is now view only') }));
    Object.assign(c, acc);
  }
  // Take a character off its owner: it leaves their lobby and only admins see it (they can give it to someone again).
  function unownChar(c, after) {
    modal.innerHTML = `<div class="hub-card"><h2>Remove ${esc(c.name || 'this character')}’s owner?</h2><p class="hub-hint">${esc(nameOf(c.owner || '') || 'Its owner')} won’t see it anymore unless it’s shared with them. It stays in Admin → Characters, where you can give it to someone again.</p>
      <div class="row"><button class="btn ghost" id="uo-x">Cancel</button><button class="btn red" id="uo-ok">Remove owner</button></div></div>`;
    modal.classList.add('on'); modal.querySelector('#uo-x').onclick = close;
    modal.querySelector('#uo-ok').onclick = async e => { e.target.disabled = true; if (await giveTo(c, NOBODY)) { close(); if (after) after(); } else e.target.disabled = false; };
  }
  async function giveTo(c, o) {
    try { if (o !== NOBODY) await userDoc(o); const s = await sheets.doc(c.id).get(); const n = Number(s.exists && s.data().n) || 1; await sheets.doc(c.id).update({ owner: o }); for (let k = 1; k < n; k++) await sheets.doc(c.id + '_p' + k).update({ owner: o }).catch(() => {});
      const pl = o === NOBODY ? '' : nameOf(o); await charsCol.doc(c.id).set({ owner: o, player: pl, playerSet: Date.now() }, { merge: true }); c.owner = o; c.player = pl; toast(o === NOBODY ? (c.name || 'It') + ' has no owner now.' : 'Moved to ' + nameOf(o) + '.'); pgLog('give', { target: c.id, tName: c.name, detail: o === NOBODY ? 'removed its owner' : 'to ' + o }); return true; } catch (x) { toast('Couldn\'t move it: ' + (x.message || x)); return false; } }
  function shareChar(c, back) {
    let V = [...(c.viewers || [])], E = [...(c.editors || [])], PUB = '', pubBusy = false;
    // The view-only link section updates in place (the rest of the window isn't redrawn, so nothing flashes).
    const paintPub = anim => { const box = modal.querySelector('.sh-pub'); if (!box) return;
      box.innerHTML = `<label class="sh-pub-t"><input type="checkbox" id="sh-pub"${PUB ? ' checked' : ''}${pubBusy ? ' disabled' : ''}><span><b>View-only link</b><small>${pubBusy ? (PUB ? 'Turning the link off…' : 'Making the link…') : 'Anyone with the link can look at this character without signing in. It stays up to date as it changes.'}</small></span></label>
        ${PUB && !pubBusy ? `<div class="sh-pub-row"><input readonly id="sh-pub-u" value="${esc(pubURL(PUB))}"><button class="btn" id="sh-pub-c">Copy link</button></div>` : ''}`;
      const row = box.querySelector('.sh-pub-row'); if (anim && row && row.animate && !PG_CALM) row.animate([{ opacity: 0, transform: 'translateY(-4px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'ease-out' });
      box.querySelector('#sh-pub').onchange = async e => { const on = e.target.checked; pubBusy = true; paintPub(false);
        try { if (on) { PUB = await pubOn(c); pgLog('share', { target: c.id, tName: c.name || '', detail: 'view-only link turned on' }); toast('View-only link is on.'); }
          else { await pubOff(c, PUB); PUB = ''; pgLog('unshare', { target: c.id, tName: c.name || '', detail: 'view-only link turned off' }); toast('View-only link turned off — the old link no longer works.'); } }
        catch (x) { toast(x && x.code === 'permission-denied' ? 'View-only links aren’t switched on yet.' : 'Couldn’t change the link: ' + (x.message || x)); }
        pubBusy = false; paintPub(on && !!PUB); };
      const cp = box.querySelector('#sh-pub-c'); if (cp) cp.onclick = async () => { const u = box.querySelector('#sh-pub-u'); try { await navigator.clipboard.writeText(u.value); cp.textContent = 'Copied'; } catch (x) { u.select(); cp.textContent = 'Selected'; } setTimeout(() => { cp.textContent = 'Copy link'; }, 1600); }; };
    const paint = () => {
      const html = `<h2>Share ${esc(c.name || 'this character')}</h2><p class="hub-hint">They’ll find it under “Shared with me” after signing in with that email.</p>
        <div class="pl-list">${V.map(em => `<div class="pl-row"><span class="sh-who">${NAMES[em] ? `<b>${esc(NAMES[em])}</b> ` : ''}<span>${esc(em)}</span></span><select data-acc="${esc(em)}"><option value="view">Can view</option><option value="edit"${E.includes(em) ? ' selected' : ''}>Can edit</option></select><button class="linkbtn" data-rm="${esc(em)}">remove</button></div>`).join('') || '<p class="hub-hint">Not shared with anyone yet.</p>'}</div>
        <form id="sh-f" class="who-f pl-f sh-f"><input id="sh-e" type="email" placeholder="Their email address" autocomplete="off" required><select id="sh-a"><option value="view">Can view</option><option value="edit">Can edit</option></select><button class="btn gold">Share</button></form>
        <div class="sh-pub"></div>
        <button class="btn ghost" id="sh-x">Done</button>`;
      // already open: swap what's inside the window rather than the window itself, so it doesn't pop in again
      const card0 = modal.classList.contains('on') && modal.querySelector('.hub-card.sh-card'); if (card0) card0.innerHTML = html; else modal.innerHTML = `<div class="hub-card wide sh-card">${html}</div>`;
      modal.classList.add('on');
      paintPub(false);
      const save = async (nv, ne, msg) => { try { await setAccess(c, nv, ne); V = c.viewers; E = c.editors; if (msg) toast(msg); paint(); if (back && back.refresh) back.refresh(); } catch (x) { toast('Couldn\'t change sharing: ' + (x.message || x)); } };
      peoplePicker(modal.querySelector('#sh-e'));
      modal.querySelector('#sh-f').onsubmit = e => { e.preventDefault(); const em = modal.querySelector('#sh-e').value.trim().toLowerCase();
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { toast('Type an email address.'); return; } if (em === c.owner) { toast('That’s the owner.'); return; }
        const ed = modal.querySelector('#sh-a').value === 'edit'; save([...V.filter(x => x !== em), em], ed ? [...E.filter(x => x !== em), em] : E.filter(x => x !== em), 'Shared with ' + nameOf(em) + '.'); };
      modal.querySelectorAll('[data-acc]').forEach(sel => sel.onchange = () => { const em = sel.dataset.acc; save(V, sel.value === 'edit' ? [...E.filter(x => x !== em), em] : E.filter(x => x !== em)); });
      modal.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { const em = b.dataset.rm; save(V.filter(x => x !== em), E.filter(x => x !== em), 'Stopped sharing with ' + nameOf(em) + '.'); });
      modal.querySelector('#sh-x').onclick = () => { close(); if (back) back(); };
    };
    Promise.all([IS_ADMIN ? needNames(V) : null, sheets.doc(c.id).get().then(d => { PUB = (d.exists && d.data().pub) || ''; }, () => {})]).then(paint);
  }
  // Admins typing an email (sharing, giving a character away…): suggestions by name or email as they type; picking one fills it in.
  function peoplePicker(inp, onPick) { if (!IS_ADMIN || !inp) return; let box = null, items = [], k = -1, t = null;
    const shut = () => { if (box) { box.remove(); box = null; } items = []; k = -1; };
    const place = () => { if (!box) return; const r = inp.getBoundingClientRect(); box.style.left = r.left + 'px'; box.style.top = (r.bottom + 4) + 'px'; box.style.width = Math.max(240, r.width) + 'px'; };
    const paint = () => { if (!items.length) return shut(); if (!box) { box = document.createElement('div'); box.className = 'pp-sug'; document.body.appendChild(box); }
      box.innerHTML = items.map((u, j) => `<button type="button" data-j="${j}"${j === k ? ' class="on"' : ''}>${esc(u.name || u.id)}<small>${esc(u.id)}</small></button>`).join(''); place();
      box.querySelectorAll('[data-j]').forEach(b => b.onmousedown = e => { e.preventDefault(); pick(items[Number(b.dataset.j)]); }); };
    const pick = u => { inp.value = u.id; shut(); if (onPick) onPick(u.id); };
    inp.setAttribute('autocomplete', 'off'); inp.type = 'text'; inp.placeholder = 'Their name or email';
    inp.addEventListener('input', () => { clearTimeout(t); const q = inp.value.trim(); if (q.length < 1) return shut(); t = setTimeout(async () => { try { const r = await findUsers(q); items = r.docs.map(d => Object.assign({ id: d.id }, d.data())).slice(0, 8); k = -1; if (document.activeElement === inp) paint(); } catch (e) { shut(); } }, 160); });
    inp.addEventListener('keydown', e => { if (!box) return; if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); k = (k + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; paint(); } else if (e.key === 'Enter' && k >= 0) { e.preventDefault(); pick(items[k]); } else if (e.key === 'Escape') shut(); });
    inp.addEventListener('blur', () => setTimeout(shut, 120)); addEventListener('scroll', place, { passive: true, capture: true }); }
  // Admins: find an account by name or email (one indexed lookup however many accounts there are).
  async function findUsers(q, after) { q = String(q || '').trim().toLowerCase().slice(0, 24);
    let qq = q ? usersCol.where('keys', 'array-contains', q).limit(25) : usersCol.orderBy('createdAt', 'desc').limit(25); if (after) qq = qq.startAfter(after);
    const r = await qq.get(); r.docs.forEach(d => remember(d.id, d.data())); return r; }
  function pickUser(title, hint, done) {
    modal.innerHTML = `<div class="hub-card wide"><h2>${esc(title)}</h2><p class="hub-hint">${esc(hint)}</p><input id="pu-q" class="ad-search" placeholder="Search by name or email" autocomplete="off"><div class="pl-list" id="pu-l"></div><button class="btn ghost" id="pu-x">Cancel</button></div>`;
    modal.classList.add('on'); const q = modal.querySelector('#pu-q'), l = modal.querySelector('#pu-l'); let t = null;
    const show = async () => { const v = q.value.trim().toLowerCase(); try { const r = await findUsers(v); const rows = r.docs.map(d => [d.id, d.data().name]);
        if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v) && !rows.some(x => x[0] === v)) rows.push([v, '']);
        l.innerHTML = rows.map(([em, n]) => `<button class="pl-row pu-row" data-pu="${esc(em)}"><b>${esc(n || 'No account yet')}</b><span>${esc(em)}</span></button>`).join('') || '<p class="hub-hint">Nobody matches.</p>';
        l.querySelectorAll('[data-pu]').forEach(b => b.onclick = () => { close(); done(b.dataset.pu); }); } catch (x) { l.innerHTML = `<p class="hub-hint">Couldn't search (${esc(x.code || x.message || x)}).</p>`; } };
    q.oninput = () => { clearTimeout(t); t = setTimeout(show, 250); }; modal.querySelector('#pu-x').onclick = close; q.focus(); show();
  }
  function moveChar(c, after) { pickUser('Give ' + (c.name || 'this character') + ' to…', 'They’ll own it; the current owner won’t be able to open it anymore unless it’s shared with them.', async o => { if (o && o !== c.owner && await giveTo(c, o) && after) after(); }); }

  // Relinquish access: takes you off this character's share list — nothing else about the character changes.
  function leaveChar(c, after) {
    modal.innerHTML = `<div class="hub-card"><h2>Relinquish access to ${esc(c.name || 'this character')}?</h2><p class="hub-hint">It's no longer shared with you, so it leaves your “Shared with me” list. ${esc(c.player || 'Its owner')} can share it with you again.</p>
      <div class="row"><button class="btn ghost" id="lv-x">Cancel</button><button class="btn red" id="lv-ok">Relinquish access</button></div></div>`;
    modal.classList.add('on'); modal.querySelector('#lv-x').onclick = close;
    modal.querySelector('#lv-ok').onclick = async e => { e.target.disabled = true;
      const acc = { viewers: (c.viewers || []).filter(x => x !== EMAIL), editors: (c.editors || []).filter(x => x !== EMAIL) };
      try { const s0 = await sheets.doc(c.id).get(); const n = Number(s0.exists && s0.data().n) || 1;
        // a character in a party leaves it first, so its card doesn't stay behind on the party page
        { const pid = clean((s0.exists && s0.data().party) || c.party || ''); if (pid) await ptyLeave(fs, EMAIL, pid, c.id, { owner: c.owner, asMgr: (c.owner || '') !== EMAIL, admin: !!adm }).catch(e => console.warn('party leave', e)); }
        for (let k = 1; k < n; k++) await sheets.doc(c.id + '_p' + k).update(acc).catch(() => {});
        await charsCol.doc(c.id).set(acc, { merge: true }); await sheets.doc(c.id).update(acc);
        Object.assign(c, acc); if (!IS_ADMIN) chars = chars.filter(x => x.id !== c.id); toast('You no longer have access to ' + (c.name || 'that character') + '.'); pgLog('leave', { target: c.id, tName: c.name }); close(); if (after) after(); }
      catch (x) { e.target.disabled = false; toast(x && x.code === 'permission-denied' ? 'Couldn’t do that yet — the new database rules need publishing.' : 'Couldn’t do that: ' + ((x && x.message) || x)); } };
  }
  // Deleting is for the owner (or an admin), never for people it's only shared with. It's permanent, so they type the
  // character's name to confirm.
  // Only the owner can delete a character from the lobby (editors can't, admins included); admins can from the admin panel.
  const canDelete = (c, adm) => (c.owner || '') === EMAIL || (adm && IS_ADMIN);
  function deleteChar(c, after, adm) {
    if (!canDelete(c, adm)) return;
    const want = String(c.name || '').trim() || 'DELETE';
    modal.innerHTML = `<div class="hub-card"><h2>Delete ${esc(c.name || 'this character')}?</h2>
      <p class="hub-hint">This permanently deletes the character${(c.viewers || []).length ? ', including for everyone it’s shared with' : ''}. It can’t be undone.</p>
      <label class="del-l">Type <b>${esc(want)}</b> to confirm<input id="del-q" class="ad-search" autocomplete="off" spellcheck="false"></label>
      <div class="row"><button class="btn ghost" id="del-x">Cancel</button><button class="btn red" id="del-ok" disabled>Delete forever</button></div></div>`;
    modal.classList.add('on'); const q = modal.querySelector('#del-q'), ok = modal.querySelector('#del-ok');
    const match = () => q.value.trim().toLowerCase() === want.toLowerCase();
    q.oninput = () => { ok.disabled = !match(); }; q.onkeydown = e => { if (e.key === 'Enter' && match()) ok.click(); }; q.focus();
    modal.querySelector('#del-x').onclick = close;
    ok.onclick = async () => { if (!match()) return; ok.disabled = true; ok.textContent = 'Deleting…';
      try { const s0 = await sheets.doc(c.id).get(); const n = Number(s0.exists && s0.data().n) || 1;
        for (const pth of new Set([c.path, ...(c.paths || [])])) if (pth && !pth.includes('/')) await fs.collection('slugs').doc(pth).delete().catch(() => {});
        for (let k = 1; k < n; k++) await sheets.doc(c.id + '_p' + k).delete().catch(() => {});
        if (s0.exists) await sheets.doc(c.id).delete(); await charsCol.doc(c.id).delete(); pgLog('delete', { target: c.id, tName: c.name, detail: c.owner && c.owner !== EMAIL ? 'owned by ' + c.owner : '' });
        ['dnd-pages-cache:', 'dnd-sheet-ui:'].forEach(k => { try { localStorage.removeItem(k + c.id); } catch (e) {} });
        chars = chars.filter(x => x.id !== c.id); close(); toast((c.name || 'The character') + ' was deleted.'); if (after) after(); }
      catch (x) { ok.textContent = 'Delete forever'; ok.disabled = false; toast(x && x.code === 'permission-denied' ? 'Only the owner (or an admin) can delete it — if you are, the new database rules still need publishing.' : 'Couldn\'t delete it: ' + ((x && x.message) || x)); } };
  }
  document.addEventListener('click', e => { if (e.target === modal) close(); });

  // Parties: the strip on the characters page, a party's own page, invite links and the admin list.
  let PM_ = null; const PMx = () => PM_ || (PM_ = partyModule({ fs, EMAIL, IS_ADMIN, modal, toast, esc, close, root, G, chars: () => chars, nameOf, needNames, myName, pic, peoplePicker, myAva: () => myAva(), signOut }));
  // ================= Hub: my characters and the ones shared with me =================
  function createChar() { pgGo(URLS.newChar(G)); }
  // Your picture: your initials (on a colour you can pick), one of your characters, or an image you upload.
  const myAva = () => { const a = avaOf(ME), ch = picModeOf(ME) === 'char' && ME.picChar && chars.find(c => c.id === ME.picChar && isMine(c)); if (ch && ch.thumb) a.pic = ch.thumb; return a; };
  // An uploaded image is shrunk to a small square here before saving. A transparent background is kept (as PNG) and the
  // whole image fits inside; otherwise it's cropped to fill the circle.
  const prepPic = (file, keep, re) => (re ? pgRecrop(keep, file, { shape: 'circle', size: 192, title: 'Adjust picture' }) : pgCrop(file, { shape: 'circle', size: 192, title: 'Edit picture', keep })).then(r => { if (!r) throw Object.assign(new Error(''), { cancel: true }); return { img: r.url, clear: r.clear }; });
  const prepPic0 = file => new Promise((res, rej) => { const url = URL.createObjectURL(file), im = new Image();
    im.onerror = () => { URL.revokeObjectURL(url); rej(new Error('That file isn’t an image this browser can open.')); };
    im.onload = () => { URL.revokeObjectURL(url); const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height; if (!w || !h) return rej(new Error('That image looks empty.'));
      const t = document.createElement('canvas'); t.width = t.height = 64; const tc = t.getContext('2d'); tc.drawImage(im, 0, 0, 64, 64); const px = tc.getImageData(0, 0, 64, 64).data;
      let clear = false; for (let i = 3; i < px.length; i += 4) if (px[i] < 235) { clear = true; break; }
      const draw = S => { const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), k = clear ? Math.min(S / w, S / h) : Math.max(S / w, S / h);
        x.imageSmoothingQuality = 'high'; x.drawImage(im, (S - w * k) / 2, (S - h * k) / 2, w * k, h * k); return clear ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', .86); };
      let img = draw(192); if (img.length > 260000) img = draw(128); res({ img, clear }); };
    im.src = url; });
  // Choose a picture — your own, or (for an admin) someone else's: who = { em, name, rec, list, after }.
  function pickPic(who) { const SELF = !who, EM = SELF ? EMAIL : who.em, R = SELF ? ME : (who.rec || {}), NM = SELF ? myName() : (who.name || who.em);
    const mine = (who ? who.list : chars.filter(isMine)).sort((a, b) => (a.createdAt || a.updatedAt || 0) - (b.createdAt || b.updatedAt || 0));
    const GP = (R && R.gpic) || '', st = { mode: picModeOf(R), color: okColor(R && R.picColor), char: (R && R.picChar) || '', img: R && !R.picChar ? (R.pic || '') : '', clear: !!(R && R.picClear) }; if (st.mode === 'google' && !GP) st.mode = 'initials';
    const auto = `hsl(${hueOf(EM)}, 42%, 32%)`; const KEEP = 'avatar:' + EM;
    const ico = { google: '<svg viewBox="0 0 48 48" width="16" height="16"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.1C12.5 13.1 17.8 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z"/><path fill="#FBBC05" d="M10.6 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.2 0-11.5-4.2-13.4-9.9l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg>',
      initials: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19l4.5-12h1L14 19M5.8 15h6.4"/><path d="M15 12.5c.8-1 2-1.5 3-1.2 1.5.4 2 1.8 2 3.2V19M20 15.5c-2 0-4.5.2-4.5 2s2.2 1.8 4.5-.3"/></svg>',
      char: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8"/></svg>',
      upload: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></svg>' };
    modal.innerHTML = `<div class="hub-card wide pp"><h2>${SELF ? 'Your picture' : 'Picture for ' + esc(NM)}</h2>
      <div class="pp-head"><span class="pp-prev"></span><div class="pp-who"><b>${esc(NM)}</b><small>${SELF ? 'Shows beside your name, and to others when you’re viewing a shared sheet together.' : 'Shows beside their name everywhere on the site.'}</small></div></div>
      <div class="pp-tabs${GP ? ' four' : ''}" role="tablist">${(GP ? [['google', 'Google']] : []).concat([['initials', 'Initials'], ['char', 'Character'], ['upload', 'Upload']]).map(([m, t]) => `<button role="tab" data-m="${m}">${ico[m]}${t}</button>`).join('')}</div>
      ${GP ? `<div class="pp-pane" data-p="google"><p class="pp-note pp-gnote">Your Google account picture. If you change it on Google, it updates here the next time you sign in.</p></div>` : ''}
      <div class="pp-pane" data-p="initials"><p class="pp-lbl">Background colour</p><div class="pp-sw">
        <button class="pp-c" data-c="" style="background:${auto}" title="Automatic"><span>A</span></button>${PG_SWATCH.map(c => `<button class="pp-c" data-c="${c}" style="background:${c}" title="${c}"></button>`).join('')}
        <label class="pp-c pp-cust" title="Pick any colour"><input type="color" value="${st.color || '#c9962b'}"><span>+</span></label></div></div>
      <div class="pp-pane" data-p="char">${mine.length ? `<div class="pp-grid">${mine.map(c => `<button class="pp-opt" data-pp="${esc(c.id)}"${c.thumb ? '' : ' disabled title="This character has no portrait yet"'}><span class="pp-img">${avaHTML(c.name, c.id, c.thumb)}</span><b>${esc(c.name || 'Unnamed')}</b><small>${esc(c.thumb ? (c.cls || '') : 'No portrait yet')}</small></button>`).join('')}</div>` : '<p class="hub-hint pp-empty">You don’t have any characters yet — make one and its portrait can be your picture.</p>'}</div>
      <div class="pp-pane" data-p="upload"><label class="pp-drop"><input type="file" accept="image/*" hidden><span class="pp-dz-i">${ico.upload}</span><b>Choose an image</b><small>or drag one here</small></label>
        <p class="pp-note">Tip: a PNG with a transparent background shows just the image — no circle or border around it.</p><p class="pp-err" hidden></p></div>
      <div class="row pp-foot"><button class="btn pp-adj" type="button" hidden><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M18 22V8a2 2 0 0 0-2-2H2"/></svg>Adjust crop</button><button class="btn ghost" id="pp-x">Cancel</button><button class="btn" id="pp-ok">Save</button></div></div>`;
    modal.classList.add('on');
    const $ = q => modal.querySelector(q), $$ = q => modal.querySelectorAll(q);
    const pick = () => st.mode === 'google' ? GP : st.mode === 'char' ? ((mine.find(c => c.id === st.char) || {}).thumb || '') : st.mode === 'upload' ? st.img : '';
    const paint = () => { const pic = pick();
      $('.pp-prev').innerHTML = avaHTML(NM, EM, pic, '', '', { color: st.color, clear: st.mode === 'upload' && st.clear });
      $$('.pp-tabs [data-m]').forEach(b => { const on = b.dataset.m === st.mode; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
      // the highlight slides to the chosen tab and that tab's page fades in from the side it came from
      { const bar = $('.pp-tabs'), on = $('.pp-tabs [data-m].on'); let ind = bar.querySelector('.pp-ind'); const first = !ind; if (!ind) { ind = document.createElement('span'); ind.className = 'pp-ind'; ind.setAttribute('aria-hidden', 'true'); bar.prepend(ind); }
        if (on) { ind.style.transition = first ? 'none' : ''; ind.style.transform = `translate(${on.offsetLeft}px, ${on.offsetTop}px)`; ind.style.width = on.offsetWidth + 'px'; ind.style.height = on.offsetHeight + 'px'; if (first) requestAnimationFrame(() => { ind.style.transition = ''; }); } }
      { const order = [...$$('.pp-tabs [data-m]')].map(b => b.dataset.m), was = paint.last; $$('.pp-pane').forEach(p => { const show = p.dataset.p === st.mode; p.hidden = !show;
        if (show && was && was !== st.mode && p.animate && !PG_CALM) p.animate([{ opacity: 0, transform: `translateX(${order.indexOf(st.mode) > order.indexOf(was) ? 16 : -16}px)` }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.22,.9,.24,1)' }); });
        paint.last = st.mode; }
      $$('.pp-c[data-c]').forEach(b => b.classList.toggle('on', b.dataset.c === st.color));
      const cu = $('.pp-cust'); cu.classList.toggle('on', !!st.color && !PG_SWATCH.includes(st.color)); if (cu.classList.contains('on')) cu.style.background = st.color; else cu.style.background = '';
      $$('[data-pp]').forEach(b => b.classList.toggle('on', st.mode === 'char' && b.dataset.pp === st.char));
      $('.pp-adj').hidden = !(st.mode === 'upload' && st.img); const dz = $('.pp-drop'); dz.classList.toggle('has', !!st.img); dz.querySelector('b').textContent = st.img ? 'Choose a different image' : 'Choose an image';
      $('#pp-ok').disabled = (st.mode === 'char' && !pick()) || (st.mode === 'upload' && !st.img); };
    $$('.pp-tabs [data-m]').forEach(b => b.onclick = () => { st.mode = b.dataset.m; if (st.mode === 'char' && !st.char) { const f = mine.find(c => c.thumb); if (f) st.char = f.id; } paint(); });
    $$('.pp-c[data-c]').forEach(b => b.onclick = () => { st.color = b.dataset.c; paint(); });
    const ci = $('.pp-cust input'); ci.oninput = () => { st.color = okColor(ci.value); paint(); };
    $$('[data-pp]').forEach(b => b.onclick = () => { st.char = b.dataset.pp; paint(); });
    const err = $('.pp-err'), take = async f => { err.hidden = true; if (!f) return; if (!/^image\//.test(f.type || 'image/')) { err.textContent = 'That isn’t an image file.'; err.hidden = false; return; }
      if (f.size > 15e6) { err.textContent = 'That image is too big (over 15 MB).'; err.hidden = false; return; }
      try { const r = await prepPic(f, KEEP); st.img = r.img; st.clear = r.clear; paint(); } catch (x) { if (x && x.cancel) return; err.textContent = x.message || String(x); err.hidden = false; } };
    const fi = $('.pp-drop input'); fi.onchange = () => { take(fi.files[0]); fi.value = ''; };
    // Adjust crop: re-open the cropper on the original image (kept on this device when it was uploaded), or on the picture itself.
    $('.pp-adj').onclick = async () => { err.hidden = true; try { const r = await prepPic(st.img, KEEP, true); st.img = r.img; st.clear = r.clear; paint(); } catch (x) { if (x && x.cancel) return; err.textContent = x.message || String(x); err.hidden = false; } };
    const dz = $('.pp-drop'); ['dragenter', 'dragover'].forEach(t => dz.addEventListener(t, e => { e.preventDefault(); dz.classList.add('over'); }));
    ['dragleave', 'drop'].forEach(t => dz.addEventListener(t, () => dz.classList.remove('over'))); dz.addEventListener('drop', e => { e.preventDefault(); take(e.dataTransfer.files[0]); });
    $('#pp-x').onclick = close;
    $('#pp-ok').onclick = async () => { const ok = $('#pp-ok'); ok.disabled = true; ok.textContent = 'Saving…';
      const upd = st.mode === 'char' ? { picMode: 'char', picChar: st.char, pic: pick(), picClear: false, picColor: st.color } : st.mode === 'upload' ? { picMode: 'upload', picChar: '', pic: st.img, picClear: !!st.clear, picColor: st.color } : { picMode: st.mode === 'google' ? 'google' : 'initials', picChar: '', pic: '', picClear: false, picColor: st.color };
      try { await usersCol.doc(EM).update(upd); Object.assign(R || {}, upd); close(); if (SELF) { draw(); toast('Your picture is saved.'); pgLog('picture', { detail: upd.picMode }); } else { pgLog('user_picture', { target: EM, tName: NM, detail: upd.picMode }); toast('Picture changed for ' + NM + '.'); if (who.after) who.after(); } }
      catch (x) { ok.disabled = false; ok.textContent = 'Save'; toast(x && x.code === 'permission-denied' ? 'Couldn’t save it yet — the new database rules need publishing.' : 'Couldn’t save it: ' + ((x && x.message) || x)); } };
    paint();
  }
  // ----- What's new: short updates, in the lobby's top bar on a computer and as a card above Create character on a phone -----
  // Admins post them (Admin → What's new). The ones switched into the rotation take turns, fading from one to the next;
  // hovering (or touching) pauses it, and the arrows, dots or a swipe flip through by hand. "See all updates" lists every one.
  const NEWS = { items: [], every: 8, on: false, subs: new Set() };
  const newsSort = (a, b) => ((a.ord != null ? a.ord : 1e9) - (b.ord != null ? b.ord : 1e9)) || ((b.at || 0) - (a.at || 0));
  // The last updates seen are kept on this device and shown straight away next time (then refreshed), so the lobby
  // doesn't open without them and then jump when they arrive.
  const NEWS_LS = 'pg-news-cache';
  try { const c = JSON.parse(localStorage.getItem(NEWS_LS) || 'null'); if (c && Array.isArray(c.items)) { NEWS.items = c.items.sort(newsSort); NEWS.every = c.every || 8; NEWS.loaded = true; } } catch (e) {}
  const newsKeep = () => { try { localStorage.setItem(NEWS_LS, JSON.stringify({ every: NEWS.every, items: NEWS.items.map(n => ({ id: n.id, t: n.t, d: n.d, link: n.link, badge: n.badge, rot: n.rot, ord: n.ord, at: n.at })) })); } catch (e) {} };
  function newsStart() { if (NEWS.on) return; NEWS.on = true; const tell = () => NEWS.subs.forEach(f => { try { f(); } catch (e) {} });
    fs.collection('news').onSnapshot(qs => { NEWS.items = qs.docs.map(d => Object.assign({ id: d.id }, d.data())).sort(newsSort); NEWS.loaded = true; newsKeep(); tell(); }, () => { NEWS.loaded = true; tell(); });
    fs.collection('config').doc('news').onSnapshot(d => { NEWS.every = Math.max(4, Math.min(60, Number(d.exists && d.data().every) || 8)); newsKeep(); tell(); }, () => {}); }
  const NSEEN_LS = 'pg-newsseen';
  const newsSeen = () => { try { return new Set(JSON.parse(localStorage.getItem(NSEEN_LS) || '[]')); } catch (e) { return new Set(); } };
  const newsSee = id => { try { const s = newsSeen(); if (s.has(id)) return; s.add(id); localStorage.setItem(NSEEN_LS, JSON.stringify([...s].slice(-200))); } catch (e) {} };
  const newsLink = n => /^https?:\/\/\S+$/i.test(n.link || '') ? `<a class="wn-link" href="${esc(n.link)}" target="_blank" rel="noopener">Read more</a>` : '';
  const newsItemHTML = (n, fresh) => `<b class="wn-t"><span class="wn-tt">${esc(n.t || '')}</span>${fresh ? '<em class="wn-new">New</em>' : ''}</b><div class="wn-d">${(window.pgMarkHTML || esc)(n.d || '')}</div>${newsLink(n)}`;
  // Every update, newest first, in a window.
  function newsAll(list) { const L = (list || NEWS.items).slice().sort((a, b) => (b.at || 0) - (a.at || 0)); L.forEach(n => newsSee(n.id));
    modal.innerHTML = `<div class="hub-card wide wn-allc"><h2>What’s new</h2>${L.length ? L.map(n => `<div class="wn-allit"><small>${n.at ? esc(new Date(n.at).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })) : ''}</small>${newsItemHTML(n, false)}</div>`).join('') : '<p class="hub-hint">Nothing posted yet.</p>'}<button class="btn ghost" id="wn-x">Close</button></div>`;
    modal.classList.add('on'); modal.querySelector('#wn-x').onclick = close; }
  // Puts the rotating updates into `el`: kind 'bar' (computer top bar) or 'card' (phone). `src` (the admin preview) gives
  // its own updates and timing instead of the live ones.
  function newsMount(el, kind, src) { if (!el) return null;
    const get = () => src ? src() : { items: NEWS.items.filter(n => n.rot), every: NEWS.every, all: NEWS.items };
    let i = 0, T = null, paused = false, key = '', seenT = null; const S = { el };
    const dots = n => n > 1 ? `<span class="wn-dots" role="tablist">${Array.from({ length: n }, (_, k) => `<button type="button" class="${k === i ? 'on' : ''}" data-k="${k}" aria-label="Update ${k + 1} of ${n}"></button>`).join('')}</span>` : '';
    const paintItem = () => { const g = get(), L = g.items; if (!L.length) return; i = ((i % L.length) + L.length) % L.length; const n = L[i], seen = newsSeen(), it = el.querySelector('.wn-it');
      const stk = it && it.querySelector('.wn-stk'), dl = el.querySelector('.wn-dots');
      if (stk && stk.children.length === L.length && (L.length < 2 || (dl && dl.children.length === L.length))) {
        // same updates: just move "current" along, so the dots slide (and jiggle) instead of being redrawn
        [...stk.children].forEach((o, k) => { const on = k === i; o.classList.toggle('on', on); o.toggleAttribute('inert', !on); if (on) o.removeAttribute('aria-hidden'); else o.setAttribute('aria-hidden', 'true'); });
        if (dl) [...dl.children].forEach((b, k) => b.classList.toggle('on', k === i));
      } else {
        // every update in the rotation sits in the same spot (only the current one shows), so the box is always as tall as the longest and never changes size
        if (it) it.innerHTML = `<div class="wn-stk">${L.map((m, k) => `<div class="wn-one${k === i ? ' on' : ''}"${k === i ? '' : ' aria-hidden="true" inert'}>${newsItemHTML(m, m.badge && !seen.has(m.id))}</div>`).join('')}</div>` + (kind === 'bar' ? dots(L.length) : '');
        if (kind === 'card') { const d = el.querySelector('.wn-ch .wn-dots'); if (d) d.outerHTML = dots(L.length) || '<span class="wn-dots"></span>'; }
        el.querySelectorAll('.wn-dots button').forEach(b => b.onclick = e => { e.stopPropagation(); go(Number(b.dataset.k) - i); });
      }
      fit(); clearTimeout(seenT); if (!src) seenT = setTimeout(() => newsSee(n.id), 4000); };
    // the box keeps one size; an update with a lot to say gets a smaller paragraph (never a smaller headline) so it still fits
    const fit = () => { const stk = el.querySelector('.wn-stk'); if (kind === 'card' || !stk || !stk.offsetParent) return; const H = parseFloat(getComputedStyle(stk).minHeight) || 0; if (!H) return;
      stk.querySelectorAll('.wn-one').forEach(o => { const d = o.querySelector('.wn-d'); if (!d) return; d.style.fontSize = ''; let fs = parseFloat(getComputedStyle(d).fontSize);
        while (o.offsetHeight > H + 0.5 && fs > 11) { fs = Math.max(11, fs - 0.5); d.style.fontSize = fs + 'px'; } }); };
    let fitW = 0; new ResizeObserver(() => { const w = el.clientWidth; if (w && w !== fitW) { fitW = w; fit(); } }).observe(el);
    const fade = f => { const it = el.querySelector('.wn-stk'); if (!it || PG_CALM) { f(); return; } it.classList.add('wn-out'); setTimeout(() => { f(); it.classList.remove('wn-out'); }, 260); };
    const dotsTo = k => el.querySelectorAll('.wn-dots button').forEach((b, j) => b.classList.toggle('on', j === k));
    const go = d => { const L = get().items; if (L.length < 2 || !d) return; if (kind === 'card') { slide(d); tick(); return; } i += d; dotsTo(((i % L.length) + L.length) % L.length); fade(() => paintItem()); tick(); };
    // Phone card: updates slide sideways like a carousel; a swipe drags the current one with your finger and the next one comes in beside it
    let sliding = false;
    const parts = () => { const stk = el.querySelector('.wn-stk'); return stk ? { stk, ones: [...stk.children], W: stk.clientWidth + 16 } : null; };
    const place = (o, x, anim) => { o.style.transition = anim ? 'transform .3s cubic-bezier(.22,.8,.3,1)' : 'none'; o.style.transform = `translateX(${x}px)`; o.style.visibility = 'visible'; };
    const clear = ones => ones.forEach(o => { o.style.transition = ''; o.style.transform = ''; o.style.visibility = ''; });
    const finish = (P, d) => { setTimeout(() => { clear(P.ones); if (d) { i += d; paintItem(); } sliding = false; }, 310); };
    const slide = d => { const P = parts(), L = get().items; if (!P || sliding) return; const n = L.length, cur = P.ones[i], nb = P.ones[(((i + d) % n) + n) % n]; if (!cur || !nb || cur === nb) return;
      if (PG_CALM) { i += d; paintItem(); return; } sliding = true; dotsTo((((i + d) % n) + n) % n);
      place(cur, 0); place(nb, d * P.W); void nb.offsetWidth; place(cur, -d * P.W, true); place(nb, 0, true); finish(P, d); };
    let drag = null, swiped = false;
    const dragStart = e => { if (kind !== 'card' || sliding || get().items.length < 2) return; const t = e.touches[0]; drag = { x: t.clientX, y: t.clientY, dx: 0, on: false, nb: null }; paused = true; };
    const dragMove = e => { if (!drag) return; const t = e.touches[0], dx = t.clientX - drag.x, dy = t.clientY - drag.y;
      if (!drag.on) { if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { drag = null; return; } if (Math.abs(dx) < 8) return; drag.on = true; }
      if (e.cancelable) e.preventDefault(); const P = parts(), n = get().items.length; if (!P) return; const d = dx < 0 ? 1 : -1, nb = P.ones[(((i + d) % n) + n) % n];
      if (drag.nb && drag.nb !== nb && drag.nb !== P.ones[i]) clear([drag.nb]); drag.nb = nb; drag.d = d; drag.dx = dx; place(P.ones[i], dx); if (nb !== P.ones[i]) place(nb, dx + d * P.W); };
    const dragEnd = () => { paused = false; if (!drag) return; const g = drag; drag = null; if (!g.on) return; swiped = true; setTimeout(() => { swiped = false; }, 60);
      const P = parts(), n = get().items.length; if (!P) return; const cur = P.ones[i], nb = g.nb, go_ = Math.abs(g.dx) > Math.min(60, P.W * .2);
      sliding = true; if (go_) { dotsTo((((i + g.d) % n) + n) % n); place(cur, -g.d * P.W, true); place(nb, 0, true); finish(P, g.d); tick(); }
      else { place(cur, 0, true); if (nb && nb !== cur) place(nb, g.d * P.W, true); finish(P, 0); } };
    const tick = () => { clearTimeout(T); const g = get(); if (g.items.length < 2) return; T = setTimeout(() => { if (!paused && !document.hidden && el.isConnected) go(1); else tick(); }, g.every * 1000); };
    const paint = () => { const g = get(), L = g.items; const k = JSON.stringify([L.map(n => [n.id, n.t, n.d, n.badge, n.link]), g.every]);
      if (!src && !NEWS.loaded) { if (el.querySelector('.wn-sk')) return; el.hidden = false; key = '';
        const ln = '<span class="skl" style="width:34%"></span><span class="skl" style="width:78%"></span><span class="skl" style="width:56%"></span>';
        el.innerHTML = kind === 'bar' ? `<div class="wn wn-bar wn-sk" aria-busy="true"><div class="wn-lab"><b>What’s new</b><span class="wn-all" style="visibility:hidden">See all updates</span></div><div class="wn-strip">${ln}</div></div>`
          : `<div class="wn wn-card wn-sk" aria-busy="true"><div class="wn-ch"><b>What’s new</b></div><div class="wn-it">${ln}</div></div>`; return; }
      if (!L.length) { el.innerHTML = ''; el.hidden = true; key = k; clearTimeout(T); return; } el.hidden = false; if (k === key && el.querySelector('.wn-it')) return; key = k;
      const allB = `<button type="button" class="wn-all">${kind === 'bar' ? 'See all updates' : 'See all'}</button>`;
      el.innerHTML = kind === 'bar' ? `<div class="wn wn-bar"><div class="wn-lab"><b>What’s new</b>${allB}</div><div class="wn-strip"><button type="button" class="wn-ar" data-d="-1" aria-label="Previous update"${L.length < 2 ? ' hidden' : ''}>‹</button><div class="wn-it" aria-live="polite"></div><button type="button" class="wn-ar" data-d="1" aria-label="Next update"${L.length < 2 ? ' hidden' : ''}>›</button></div></div>`
        : `<div class="wn wn-card"><div class="wn-ch"><b>What’s new</b><span class="wn-dots"></span>${allB}</div><div class="wn-it" aria-live="polite"></div></div>`;
      el.querySelectorAll('.wn-ar').forEach(b => b.onclick = () => go(Number(b.dataset.d)));
      el.querySelector('.wn-all').onclick = () => newsAll(g.all || L);
      const box = el.querySelector('.wn'); box.addEventListener('mouseenter', () => { paused = true; }); box.addEventListener('mouseleave', () => { paused = false; });
      box.addEventListener('focusin', () => { paused = true; }); box.addEventListener('focusout', () => { paused = false; });
      if (kind === 'card') { const it = box.querySelector('.wn-it'); it.addEventListener('touchstart', dragStart, { passive: true }); it.addEventListener('touchmove', dragMove, { passive: false });
        it.addEventListener('touchend', dragEnd); it.addEventListener('touchcancel', dragEnd);
        // tapping the update (not a link in it) opens it in full
        it.addEventListener('click', e => { if (swiped || e.target.closest('a, button')) return; newsAll(g.all || L); }); }
      paintItem(); tick(); };
    S.paint = paint; S.stop = () => { clearTimeout(T); clearTimeout(seenT); NEWS.subs.delete(paint); };
    if (!src) { newsStart(); NEWS.subs.add(paint); } paint(); return S; }

  // (the admin pages share the picture tools above, so they branch off only here)
  if (ADMIN) return adminSection();
  function card(c) {
    const acc = (c.editors || []).includes(EMAIL) ? '<span class="hc-acc edit">Can edit</span>' : '<span class="hc-acc">View only</span>';
    return `<div class="hc${c.pin && isMine(c) ? ' pinned' : ''}"><a class="hc-main" href="${esc(URLS.char(c))}">${pic(c)}
      <span class="hc-txt"><b>${esc(c.name || 'Unnamed character')}</b><span class="pty-sub2">${[c.race, c.cls].filter(Boolean).map(x => `<i>${esc(x)}</i>`).join('') || '<i>New character</i>'}</span>
      <small>${c.updatedAt ? 'Updated ' + ago(c.updatedAt) + (c.by ? ' by ' + esc(c.by) : '') : ''}</small>${acc}</span></a>
      ${(() => { const inList = (c.viewers || []).includes(EMAIL) && !isMine(c), it = [];
        if (IS_ADMIN) it.push(['share', 'Share…'], ['move', 'Give to another player']);
        it.push(['copy', 'Make a copy'], ['exp', 'Export'], ['tok', 'Download token']);
        if (inList) it.push(['leave', 'Relinquish access', 'hc-del']); // (red, like Delete: it takes the character away from you)
        if (canDelete(c)) it.push(['del', 'Delete character…', 'hc-del']);
        return it.length ? `<div class="hc-menu"><button class="hc-dots" aria-label="More">⋯</button><div class="hc-list">${it.map(([a, t, k]) => `<button data-a="${a}" data-id="${esc(c.id)}"${k ? ` class="${k}"` : ''}>${MI[a]}${t}</button>`).join('')}</div></div>` : ''; })()}</div>`;
  }
  const shareNote = c => { const n = (c.viewers || []).length; return n ? `<i class="hc-shn">Shared with ${n}</i>` : ''; };
  // Pinned first; then each player's own order (drag to change), then most recently updated.
  const ord = (a, b) => (!!b.pin - !!a.pin) || ((a.order != null ? a.order : 1e9) - (b.order != null ? b.order : 1e9)) || ((b.updatedAt || 0) - (a.updatedAt || 0));
  function row(c) {
    return `<div class="hr${c.pin ? ' pinned' : ''}" data-id="${esc(c.id)}" data-pin="${c.pin ? 1 : 0}"><span class="hr-grip" title="Drag to reorder" aria-label="Drag to reorder">⠿</span>
      <a class="hr-main" href="${esc(URLS.char(c))}">${pic(c)}
      <span class="hc-txt"><b>${esc(c.name || 'Unnamed character')}</b><span class="pty-sub2">${[c.race, c.cls].filter(Boolean).map(x => `<i>${esc(x)}</i>`).join('') || '<i>New character</i>'}</span>
      <small>${shareNote(c)}${c.updatedAt ? 'Updated ' + ago(c.updatedAt) + (c.by ? ' by ' + esc(c.by) : '') : ''}</small></span></a>
      <div class="hc-menu hr-menu"><button class="hc-dots" aria-label="More options for ${esc(c.name || 'this character')}">⋯</button><div class="hc-list">
        <button data-a="pin" data-id="${esc(c.id)}">${c.pin ? MI.unpin + 'Unpin' : MI.pin + 'Pin'}</button><button data-a="share" data-id="${esc(c.id)}">${MI.share}Share…</button><button data-a="copy" data-id="${esc(c.id)}">${MI.copy}Make a copy</button><button data-a="exp" data-id="${esc(c.id)}">${MI.exp}Export</button><button data-a="tok" data-id="${esc(c.id)}">${MI.tok}Download token</button>${canDelete(c) ? `<button data-a="del" data-id="${esc(c.id)}" class="hc-del">${MI.del}Delete character…</button>` : ''}</div></div></div>`;
  }
  async function saveOrder(ids) { await Promise.all(ids.map((id, i) => { const c = chars.find(x => x.id === id); if (c && c.order === i) return null; if (c) c.order = i; return charsCol.doc(id).set({ order: i }, { merge: true }); })); }
  async function togglePin(id) { const c = chars.find(x => x.id === id); if (!c) return; const mine = chars.filter(isMine);
    const pin = !c.pin, same = mine.filter(x => !!x.pin === pin && x.id !== id).map(x => x.order != null ? x.order : 0);
    const order = pin ? (same.length ? Math.max(...same) + 1 : 0) : (same.length ? Math.min(...same) - 1 : 0);
    c.pin = pin; c.order = order; draw(); await charsCol.doc(id).set({ pin, order }, { merge: true }); toast(pin ? 'Pinned to the top.' : 'Unpinned.'); }
  // Drag a row by its grip (mouse or touch): it lifts and follows the pointer, a gap shows where it lands, the rest slide.
  // Pinned rows only move among pinned rows, the rest among the rest.
  let RD = null;
  const slide = (rows, mutate) => { const before = new Map(rows.map(x => { const b = x.getBoundingClientRect(); return [x, [b.left, b.top]]; })); mutate();
    rows.forEach(x => { const b = x.getBoundingClientRect(), [l0, t0] = before.get(x), dx = l0 - b.left, dy = t0 - b.top; if (!dx && !dy) return; x.style.transition = 'none'; x.style.transform = `translate(${dx}px, ${dy}px)`; requestAnimationFrame(() => { x.style.transition = 'transform .18s ease'; x.style.transform = ''; }); }); };
  // The row itself stays in the list (invisible, holding its place) while a copy of it follows the finger on top of the
  // page. The copy lives outside the sliding lists, so scrolling or the lists' own movement can't make it jump.
  document.addEventListener('pointerdown', e => { const g = e.target.closest && e.target.closest('.hr-grip'); if (!g || e.button > 0) return; const r = g.closest('.hr'); e.preventDefault();
    const b = r.getBoundingClientRect(), gh = r.cloneNode(true); gh.classList.add('hr-ghost', 'drag'); gh.removeAttribute('data-id');
    Object.assign(gh.style, { position: 'fixed', left: b.left + 'px', top: b.top + 'px', width: b.width + 'px', height: b.height + 'px', margin: 0, zIndex: 60, pointerEvents: 'none', transition: 'none', willChange: 'top' });
    // (a tile's copy sits in its own little tile box, so it keeps the tile look while it's carried)
    const inTiles = !!r.closest('.hd2-main'), wrap = inTiles ? Object.assign(document.createElement('div'), { className: 'hd2-main hd2-ghostwrap' }) : null;
    if (wrap) { wrap.appendChild(gh); document.body.appendChild(wrap); } else document.body.appendChild(gh); r.classList.add('hr-hold');
    const sibs = [...r.parentElement.querySelectorAll(':scope > .hr')].filter(x => x.dataset.pin === r.dataset.pin && !x.classList.contains('hd-hide') && x.offsetParent), tops = new Set(sibs.map(x => Math.round(x.getBoundingClientRect().top))), lefts = new Set(sibs.map(x => Math.round(x.getBoundingClientRect().left)));
    RD = { r, gh, wrap, pin: r.dataset.pin, list: r.parentElement, dy: e.clientY - b.top, y: e.clientY, dx: e.clientX - b.left, x: e.clientX, grid: getComputedStyle(r.parentElement).display === 'grid', raf: 0, oneRow: tops.size <= 1, oneCol: lefts.size <= 1 }; document.body.classList.add('hdragging'); try { g.setPointerCapture(e.pointerId); } catch (x) {} });
  const dragStep = () => { const d = RD; if (!d) return; d.raf = 0;
    // the carried copy stays inside its own list (characters with characters, parties with parties)
    const lr = d.list.getBoundingClientRect(), gw = d.gh.offsetWidth, gh_ = d.gh.offsetHeight, cl = (v, a, b) => Math.max(a, Math.min(b, v));
    // (with only one row there's nowhere to go up or down, so the copy stays level with it; with more rows it can move
    // between them, just inside the list)
    d.gh.style.top = (d.oneRow ? d.r.getBoundingClientRect().top : cl(d.y - d.dy, lr.top, lr.bottom - gh_)) + 'px';
    const rows = [...d.list.querySelectorAll(':scope > .hr')], peers = rows.filter(x => x !== d.r && x.dataset.pin === d.pin && !x.classList.contains('hd-hide'));
    // tiles (on a computer): the ghost follows the pointer both ways, and the tile it's over makes room
    if (d.grid) { d.gh.style.left = (d.oneCol ? d.r.getBoundingClientRect().left : cl(d.x - d.dx, lr.left, lr.right - gw)) + 'px'; const px = cl(d.x, lr.left + 1, lr.right - 1), py = cl(d.y, lr.top + 1, lr.bottom - 1), over = peers.find(x => { const bb = x.getBoundingClientRect(); return px >= bb.left && px <= bb.right && py >= bb.top && py <= bb.bottom; });
      if (over && Date.now() - (d.mt || 0) > 200) { d.mt = Date.now(); const a = rows.indexOf(d.r), o = rows.indexOf(over); slide(rows.filter(x => x !== d.r), () => o > a ? over.after(d.r) : over.before(d.r)); } }
    else if (peers.length) { const mid = d.y - d.dy + d.gh.offsetHeight / 2, tgt = peers.find(x => { const bb = x.getBoundingClientRect(); return mid < bb.top + bb.height / 2; });
      const last = peers[peers.length - 1];
      if (tgt ? d.r.nextElementSibling !== tgt : last.nextElementSibling !== d.r) slide(rows.filter(x => x !== d.r), () => tgt ? tgt.before(d.r) : last.after(d.r)); }
    const sc = d.list.closest('.hub-scroll'), sr = sc ? sc.getBoundingClientRect() : { top: 0, bottom: innerHeight }, edge = 70, by = y => sc ? sc.scrollBy(0, y) : scrollBy(0, y);
    if (d.y < sr.top + edge) { by(-8); d.raf = requestAnimationFrame(dragStep); } else if (d.y > sr.bottom - edge) { by(8); d.raf = requestAnimationFrame(dragStep); } };
  document.addEventListener('pointermove', e => { if (!RD) return; e.preventDefault(); RD.y = e.clientY; RD.x = e.clientX; if (!RD.raf) RD.raf = requestAnimationFrame(dragStep); }, { passive: false });
  const endDrag = () => { if (!RD) return; const d = RD; RD = null; if (d.raf) cancelAnimationFrame(d.raf); const pb = d.r.getBoundingClientRect();
    d.gh.style.transition = 'top .16s ease, left .16s ease, box-shadow .16s, transform .16s'; d.gh.style.top = pb.top + 'px'; d.gh.style.left = pb.left + 'px'; d.gh.classList.remove('drag');
    setTimeout(() => { (d.wrap || d.gh).remove(); d.r.classList.remove('hr-hold'); document.body.classList.remove('hdragging');
      const all = [...d.list.querySelectorAll(':scope > .hr')]; if (d.r.dataset.party) return PMx().saveOrder(all.filter(x => x.dataset.party).map(x => x.dataset.id)); saveOrder(all.filter(x => x.dataset.pin === '1').map(x => x.dataset.id)).then(() => saveOrder(all.filter(x => x.dataset.pin !== '1').map(x => x.dataset.id))); }, 170); };
  document.addEventListener('pointerup', endDrag); document.addEventListener('pointercancel', endDrag);

  // My characters ⇄ Shared characters. Both lists sit side by side in a track: on a phone the track slides (and follows
  // your finger when you swipe), on a computer the other list fades in. The switch only shows once something has
  // been shared with you.
  let VIEW_IND = null, SH_LOADED = false;
  const slideMode = () => TOUCH || innerWidth <= 884;
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  function placeInd(anim, frac) {
    const bar = root.querySelector('.hub-seg'), ind = bar && bar.querySelector('.hv-ind'), btns = bar ? [...bar.querySelectorAll('[data-view]')] : []; if (!ind || btns.length < 2) return;
    const f = frac != null ? frac : vi(view), k0 = Math.max(0, Math.min(btns.length - 2, Math.floor(f))), t = f - k0;
    const br = bar.getBoundingClientRect(), r0 = btns[k0].getBoundingClientRect(), r1 = btns[k0 + 1].getBoundingClientRect();
    const x = (r0.left - br.left) + (r1.left - r0.left) * t, w = r0.width + (r1.width - r0.width) * t;
    ind.style.transition = anim && !calm() ? '' : 'none'; ind.style.transform = `translateX(${x}px)`; ind.style.width = w + 'px';
    btns.forEach((b, k) => b.classList.toggle('on', Math.round(f) === k));
  }
  function placeTrack(anim, dx) {
    const tr = root.querySelector('.hub-track'); if (!tr) return; const idx = vi(view);
    tr.classList.toggle('slide', slideMode()); tr.classList.toggle('fade', !slideMode());
    const panes = tr.querySelectorAll('.hub-pane'); panes.forEach((p, k) => p.classList.toggle('on', k === idx));
    if (!slideMode()) { tr.style.transform = ''; return; }
    tr.style.transition = anim && !calm() ? 'transform .34s cubic-bezier(.22,.9,.24,1)' : 'none';
    tr.style.transform = `translate3d(calc(${-idx * 100}% + ${dx || 0}px), 0, 0)`;
    if (dx == null) { clearTimeout(tr._t); const off = () => { let y = null; panes.forEach((p, k) => { if (k === idx && p._y != null) y = p._y; p._y = null; /* (every list, not just the one landing: one left marked as "getting ready" skipped its placeholders next time and stayed hidden while it slid in) */ p.style.transform = ''; p.classList.toggle('hp-off', k !== idx); unclamp(p); if (k !== idx) paneSkel(p, true); else paneReveal(p); }); if (y != null) scrollTo(0, y); };
      tr._off = off; if (anim && !calm()) tr._t = setTimeout(() => { tr._t = 0; tr._off = null; off(); }, 360); else { tr._off = null; off(); } }
  }
  // A new swipe or tap can arrive before the last slide has landed. Finish the old landing first, so its clean-up never
  // hides the list now coming in.
  function settle() { const tr = root.querySelector('.hub-track'); if (!tr || !tr._off) return; clearTimeout(tr._t); const f = tr._off; tr._t = 0; tr._off = null; f(); }
  // While the lists slide, the one leaving is trimmed to what's on screen, so the page's height settles at the start of
  // the slide (hidden in the motion) instead of jumping once it lands.
  const clampPane = p => { if (!p) return; p.style.maxHeight = Math.max(0, innerHeight - p.getBoundingClientRect().top) + 'px'; p.style.overflow = 'hidden'; };
  const unclamp = p => { if (p) { p.style.maxHeight = ''; p.style.overflow = ''; } };
  // Each list remembers where you'd scrolled to. While sliding, the incoming list is shifted so it already shows that
  // spot; when it lands the shift is swapped for the real scroll in the same frame, so nothing jumps or flashes.
  const VSCROLL = { mine: 0, parties: 0, shared: 0 };
  const padBot = () => parseFloat(getComputedStyle(root).paddingBottom) || 0;
  // Phones: a list sliding in shows grey placeholders first, then its real rows fade in once it has landed.
  // (the list can be redrawn mid-slide when new data arrives, so how long its placeholders stay up is kept by name and put back after a redraw)
  const SKU = {};
  // Every time a list slides in it shows placeholders first. When its rows are already drawn, each placeholder is cut
  // to the exact size and spot of the row it stands for (picture, name and details lines where the real ones are), so
  // when the real rows fade in nothing moves. A list not drawn yet gets plain placeholder rows.
  const ROWQ = '.hr, .hc, .pty-row, .hub-folder > summary, .hub-empty';
  function ghostHTML(p) { const pr = p.getBoundingClientRect(); if (!pr.height) return '';
    return [...p.querySelectorAll(ROWQ)].filter(r => !r.closest('.hp-sk') && (r.matches('details > summary') || !r.closest('details:not([open])')) && (!r.checkVisibility || r.checkVisibility()))  /* (cards in a folded-up folder aren't on screen: no placeholders for them) */.map(r => { const b = r.getBoundingClientRect(); if (!b.height || b.top - pr.top > innerHeight * 1.5) return '';
      const at = `left:${(b.left - pr.left).toFixed(1)}px;top:${(b.top - pr.top).toFixed(1)}px;width:${b.width.toFixed(1)}px;height:${b.height.toFixed(1)}px`;
      if (r.matches('.hub-folder > summary, .hub-empty')) return `<div class="hp-g hp-gl" style="${at}"><span class="skl" style="width:${r.matches('.hub-empty') ? 70 : 34}%"></span></div>`;
      const pic = r.querySelector('.hc-pic, .hr-pic, .pg-ava, .hc-ini, .pty-pic, img, .hp-pic'), pb = pic && pic.getBoundingClientRect(), cs = getComputedStyle(r);
      const pa = pb && pb.width ? `<span class="skl hp-gp" style="left:${(pb.left - b.left).toFixed(1)}px;top:${(pb.top - b.top).toFixed(1)}px;width:${pb.width.toFixed(1)}px;height:${pb.height.toFixed(1)}px;border-radius:${getComputedStyle(pic).borderRadius}"></span>` : '';
      const col = !!(pb && pb.width && Math.abs((pb.left + pb.right) / 2 - (b.left + b.right) / 2) < 14), tx = pb && pb.width && !col ? pb.right - b.left + 12 : 16, ty = col && pb && pb.width ? pb.bottom - b.top + 10 : b.height / 2 - 14;
      return `<div class="hp-g" style="${at};border-radius:${cs.borderRadius}">${pa}<span class="skl hp-g1" style="left:${col ? 'calc(50% - 25%)' : tx + 'px'};top:${ty.toFixed(1)}px;width:${col ? 50 : 42}%"></span><span class="skl hp-g2" style="left:${col ? 'calc(50% - 17%)' : tx + 'px'};top:${(ty + 20).toFixed(1)}px;width:${col ? 34 : 28}%"></span></div>`; }).join(''); }
  function paneSkel(p, keep) { if (!p || !slideMode() || calm()) return;
    const old = p.querySelector(':scope > .hp-sk'), shown = !p.classList.contains('hp-off') && p.getBoundingClientRect().height > 0;
    if (keep && !shown) { if (old) old.remove(); p.classList.remove('hp-skel'); return; } // (drawn again as it starts to slide in)
    if (!keep) SKU[p.dataset.pane] = Date.now() + 620;
    if (old) { clearTimeout(p._skT); clearTimeout(p._skR); if (old.classList.contains('out')) { old.style.transition = 'none'; old.classList.remove('out'); void old.offsetWidth; old.style.transition = ''; } p.classList.remove('hp-reveal'); } // (swiped back while its rows were fading in: placeholders again, fully)
    if (old && old.dataset.g) { p.classList.add('hp-skel'); return; }
    const g = shown ? ghostHTML(p) : '', sk = old || document.createElement('div');
    sk.className = 'hp-sk' + (g ? ' hp-sk-g' : ''); sk.setAttribute('aria-hidden', 'true'); sk.classList.remove('out');
    if (g) { sk.dataset.g = 1; sk.innerHTML = g; } else { delete sk.dataset.g; sk.innerHTML = SKEL.rows(Math.max(1, Math.min(6, p.querySelectorAll('.hc, .hr, .pty-row, .hub-folder').length || 3))); }
    if (!old) p.appendChild(sk); p.classList.add('hp-skel'); } // (added last: put first, it would take the list's "first item" spacing and nudge the rows down)
  function paneReveal(p, now) { if (!p) return; const sk = p.querySelector(':scope > .hp-sk'); if (!sk) return; clearTimeout(p._skT);
    const go = () => { p.classList.remove('hp-skel'); p.classList.add('hp-reveal'); sk.classList.add('out'); clearTimeout(p._skR); p._skR = setTimeout(() => { sk.remove(); p.classList.remove('hp-reveal'); }, 260); };
    if (now) { delete SKU[p.dataset.pane]; sk.remove(); p.classList.remove('hp-skel'); } else p._skT = setTimeout(() => { delete SKU[p.dataset.pane]; go(); }, Math.max(220, (SKU[p.dataset.pane] || 0) - Date.now())); }
  function skelRestore() { const tr = root.querySelector('.hub-track'); if (!tr) return; tr.querySelectorAll('.hub-pane').forEach(p => { if (!p.classList.contains('on')) paneSkel(p, true); else if ((SKU[p.dataset.pane] || 0) > Date.now()) { paneSkel(p, true); paneReveal(p); } }); }
  function prepIn(p) { if (!p || p._y != null) return; p.classList.remove('hp-off'); unclamp(p); paneSkel(p);
    const top = p.getBoundingClientRect().top + scrollY, max = Math.max(0, top + p.offsetHeight + padBot() - innerHeight);
    p._y = Math.min(VSCROLL[p.dataset.pane] || 0, max); p.style.transform = scrollY - p._y ? `translateY(${scrollY - p._y}px)` : ''; }
  addEventListener('scroll', () => { root.querySelectorAll('.hub-pane').forEach(p => { if (p._y != null) p.style.transform = scrollY - p._y ? `translateY(${scrollY - p._y}px)` : ''; }); }, { passive: true });
  // The gold button beside the tabs makes whatever the tab lists: a character, or (on Parties) a party.
  function newBtn() { const nb = root.querySelector('#hub-new'); if (!nb) return; const pty = view === 'parties', t = nb.querySelector('.hn-txt b');
    const to = pty ? 'New party' : 'Create character';
    // (the words morph from one to the other: the old ones blur and fade out, the new ones blur in, and the button eases to its new width)
    // (compared with where it's heading, not what it shows mid-fade, so a quick back-and-forth still ends on the right words)
    if (t && (t._to || t.textContent) !== to) { const quiet = calm() || !t.textContent || !t.animate; t._to = to;
      if (quiet) { if (t._mo) { t._mo.cancel(); t._mo = null; } t.textContent = to; t.style.opacity = ''; }
      else { const w0 = nb.getBoundingClientRect().width; if (t._mo) { t._mo.onfinish = null; t._mo.cancel(); } const out = t.animate([{ opacity: 1, filter: 'blur(0)', transform: 'none' }, { opacity: 0, filter: 'blur(4px)', transform: 'translateY(-3px)' }], { duration: 120, easing: 'ease-in', fill: 'forwards' }); t._mo = out;
        // (the + takes part too: it blurs and turns a quarter while the words change, and settles as they arrive)
        { const pl = nb.querySelector('.hn-plus svg'); if (pl && pl.animate) pl.animate([{ opacity: 1, filter: 'blur(0)', transform: 'rotate(0) scale(1)' }, { opacity: .35, filter: 'blur(2px)', transform: 'rotate(45deg) scale(.8)', offset: .4 }, { opacity: 1, filter: 'blur(0)', transform: 'rotate(90deg) scale(1)' }], { duration: 340, easing: 'cubic-bezier(.3,.7,.3,1)' }); }
        out.onfinish = () => { const pb = nb.querySelector('.hn-plus'), x0 = pb ? pb.getBoundingClientRect().left : 0; t.textContent = to; const w1 = nb.getBoundingClientRect().width;
          if (Math.abs(w1 - w0) > 1 && nb.animate) nb.animate([{ width: w0 + 'px' }, { width: w1 + 'px' }], { duration: 220, easing: 'cubic-bezier(.2,.8,.3,1)' });
          // (when the button stays the same width — full width on a phone — the centred words still change length: the + glides over instead of jumping)
          if (pb && pb.animate) { const dx = x0 - pb.getBoundingClientRect().left; if (Math.abs(dx) > 1) pb.animate([{ transform: `translateX(${dx}px)` }, { transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.2,.8,.3,1)' }); }
          t._mo = t.animate([{ opacity: 0, filter: 'blur(4px)', transform: 'translateY(3px)' }, { opacity: 1, filter: 'blur(0)', transform: 'none' }], { duration: 200, easing: 'ease-out', fill: 'forwards' }); }; } }
    nb.onclick = () => pty ? PMx().newParty() : createChar(); }
  function switchView(v) { if (v === view) return; settle(); setTimeout(newBtn, 0); const out0 = root.querySelector('.hub-pane.on'); VSCROLL[view] = scrollY; view = v; history.replaceState(null, '', view === 'mine' ? URLS.hub(G) : URLS[view](G));
    const tr = root.querySelector('.hub-track'); if (!tr) return draw();
    const inP = tr.querySelector(`.hub-pane[data-pane="${v}"]`);
    if (!slideMode()) { tr.querySelectorAll('.hub-pane').forEach(p => { p.classList.remove('hp-off'); p.style.transform = ''; p._y = null; }); placeInd(true); placeTrack(false); scrollTo(0, VSCROLL[v] || 0); dispatchEvent(new Event('hub-view'));
      if (inP && !calm()) { inP.classList.remove('fadein'); void inP.offsetWidth; inP.classList.add('fadein'); } return; }
    { const a = vi(view), b = [...tr.querySelectorAll('.hub-pane')].indexOf(out0); tr.querySelectorAll('.hub-pane').forEach((p, k) => { if (p !== out0 && k >= Math.min(a, b) && k <= Math.max(a, b)) { prepIn(p); paneSkel(p); } }); } // (a jump past a list slides that one by too)
    clampPane(out0);
    placeInd(true); placeTrack(true); dispatchEvent(new Event('hub-view'));
  }
  addEventListener('resize', () => { placeInd(false); placeTrack(false); });
  // Phones: swipe sideways anywhere below the top to flip between the two lists.
  if (TOUCH) { let sw = null;
    document.addEventListener('touchstart', e => { const tr = root.querySelector('.hub-track'); if (!tr || !e.target.closest || e.target.closest('.hub-head, .hub-modal, .hub-toast, .pg-ct') || document.body.classList.contains('adminbody') || RD || e.touches.length > 1 || e.target.closest('.hr-grip, .hc-list, input, textarea')) return;
      sw = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now(), lock: null, dx: 0, tr, w: tr.getBoundingClientRect().width || innerWidth }; }, { passive: true });
    document.addEventListener('touchmove', e => { if (!sw) return; let dx = e.touches[0].clientX - sw.x; const dy = e.touches[0].clientY - sw.y;
      if (!sw.lock) { if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return; sw.lock = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'; if (sw.lock === 'x') { const mid = sw.tr._off != null, m0 = mid ? new DOMMatrix(getComputedStyle(sw.tr).transform).m41 : 0; settle();
          if (mid) { const off = m0 + vi(view) * sw.w; sw.x -= off; placeTrack(false, dx + off); }
          VSCROLL[view] = scrollY; [VIEWS[vi(view) - 1], VIEWS[vi(view) + 1]].filter(Boolean).forEach(n => prepIn(sw.tr.querySelector(`.hub-pane[data-pane="${n}"]`))); dx = e.touches[0].clientX - sw.x; } }
      if (sw.lock !== 'x') return; e.preventDefault();
      const can = (dx < 0 && vi(view) < VIEWS.length - 1) || (dx > 0 && vi(view) > 0); sw.dx = can ? Math.max(-sw.w, Math.min(sw.w, dx)) : dx / (3 + Math.abs(dx) / 60);
      sw.last = { dx, t: Date.now() };
      if (!sw.raf) sw.raf = requestAnimationFrame(() => { if (!sw) return; sw.raf = 0; placeTrack(false, sw.dx); placeInd(false, Math.max(0, Math.min(VIEWS.length - 1, vi(view) - sw.dx / sw.w))); }); }, { passive: false });
    const end = () => { if (!sw) return; const s = sw; sw = null; if (s.raf) cancelAnimationFrame(s.raf); if (s.lock !== 'x') return;
      const v = Math.abs(s.dx) / Math.max(1, Date.now() - s.t), go = ((s.dx < 0 && vi(view) < VIEWS.length - 1) || (s.dx > 0 && vi(view) > 0)) && (Math.abs(s.dx) > s.w * .3 || v > .45);
      if (go) switchView(VIEWS[vi(view) + (s.dx < 0 ? 1 : -1)]); else { placeInd(true); placeTrack(true); const tr = root.querySelector('.hub-track'); if (tr) tr.querySelectorAll('.hub-pane:not(.on)').forEach(p => { p._y = null; paneSkel(p, true); }); } };
    document.addEventListener('touchend', end); document.addEventListener('touchcancel', end); }
  function draw() {
    if (page === 'party' || page === 'join') { if (PM_) PM_.refresh(); return; }
    const SH = view === 'shared', mine = chars.filter(isMine), shared = chars.filter(c => !isMine(c)), groups = {};
    shared.forEach(c => { const k = NAMES[c.owner] || (c.player || '').trim() || c.owner || 'No player yet'; (groups[k] = groups[k] || []).push(c); });
    const keys = Object.keys(groups).sort((a, b) => a.localeCompare(b));
    const byName = (a, b) => (a.name || '').localeCompare(b.name || '');
    const noList = k => { try { return !lists[k]; } catch (e) { return true; } }; // (draw can run before the lists exist)
    const sharedHTML = keys.length ? keys.map(k => { const isOpen = open[k] != null ? open[k] : true; return `<details class="hub-folder" data-k="${esc(k)}" ${isOpen ? 'open' : ''}><summary><span class="hf-caret">▸</span><span class="hf-name">${esc(k)}</span><span class="hf-n">${groups[k].length}</span></summary>
        <div class="hf-body">${groups[k].sort(byName).map(card).join('')}</div></details>`; }).join('')
        : !SH_LOADED && noList('shared') ? SKEL.rows(3) : `<p class="hub-empty">Nothing has been shared with you yet. When another player shares a character with ${esc(EMAIL)}, it shows up here.</p>`;
    const mineHTML = noList('mine') && !mine.length ? SKEL.rows(4) : mine.length ? `<div class="hl">${mine.sort(ord).map(row).join('')}</div>` : `<p class="hub-empty">You don’t have any characters yet — create one, or ask whoever has yours to give it to you.</p>`;
    // On a computer the three lists sit one under another as tiles (no tabs); on a phone they keep their tabs.
    const D = deskMode(); DRAWN_DESK = D;
    const idx = vi(view), pane = (k, html) => `<div class="hub-pane${D || idx === vi(k) ? ' on' : ' hp-off'}" data-pane="${k}">${html}</div>`, tab = (k, t, n) => `<button role="tab" class="${idx === vi(k) ? 'on' : ''}" data-view="${k}">${t} <span class="hv-n">${n}</span></button>`;
    const seg = `<div class="hub-seg" role="tablist"><span class="hv-ind" aria-hidden="true"></span>${tab('mine', '<span class="tl-lg">My characters</span><span class="tl-sm">Own</span>', mine.length)}${tab('parties', 'Parties', PMx().count())}${tab('shared', '<span class="tl-lg">Shared with me</span><span class="tl-sm">Shared</span>', shared.length)}</div>`;
    const plusI = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
    const foldB = k => `<button type="button" class="hd-fold" data-fold="${k}" aria-expanded="${FOLD[k] ? 'false' : 'true'}" aria-label="${FOLD[k] ? 'Show' : 'Hide'} this list"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>`;
    const sec = (k, title, n, act, body, foot) => `<section class="hd-sec${FOLD[k] ? ' folded' : ''}" data-sec="${k}"><div class="hd-h"><h2>${title}</h2><span class="hd-n">${n}</span><span class="hd-acts">${act || ''}${foldB(k)}</span></div><div class="hd-body">${pane(k, body)}${foot || ''}</div></section>`;
    const body = D ? sec('mine', 'Your characters', noList('mine') && !mine.length ? '' : mine.length, `<button type="button" class="hd-act gold" id="hd-newc">${plusI}Create character</button>`, mineHTML, `<div class="hd-foot"><button type="button" class="hd-more" data-more="mine" hidden></button>${mine.length > 1 ? '<small class="hd-hint">Drag a character to change the order.</small>' : noList('mine') ? '<small class="hd-hint" style="visibility:hidden">Drag a character to change the order.</small>' : ''}</div>`)
        + sec('parties', 'Parties', PMx().loaded && !PMx().loaded() && !PMx().count() ? '' : PMx().count(), `<button type="button" class="hd-act" id="hd-newp">${plusI}New party</button>`, PMx().paneHTML(), '<p class="hd-join">Got an invite link? <button type="button" class="hd-joinb" id="hd-join">Paste it to join a party</button></p>')
        + sec('shared', 'Shared with me', !SH_LOADED && noList('shared') && !shared.length ? '' : shared.length, '', sharedHTML)
      : `<div class="hub-track">${pane('mine', mineHTML)}${pane('parties', PMx().paneHTML())}${pane('shared', sharedHTML)}</div>`;
    const ava = (a => avaHTML(myName(), EMAIL, a.pic, '', '', a))(myAva());
    const acct = `<button type="button" class="hub-acct" id="me-acct" aria-haspopup="menu" aria-expanded="false" title="Your account">${ava}${D ? `<span class="ha-txt"><b>${esc(myName())}</b><small>${esc(EMAIL)}</small></span><svg class="ha-chev" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>` : ''}</button>`;
    const keepLogo = root.querySelector('.hub-logo'), keepWn = root.querySelector('#hub-wn');
    root.classList.toggle('hd2', D); document.body.classList.toggle('hd2body', D);
    root.innerHTML = D ? `<div class="hub-head hd2-head"><header class="hub-top">${logoHTML()}<div id="hub-wn" class="hd2-wn" data-kind="bar"></div><div class="hub-side">${acct}</div></header></div><main class="hub-list hd2-main">${body}</main>`
      : `<div class="hub-head"><header class="hub-top">${logoHTML()}<div class="hub-side">${acct}</div></header>
      <nav class="hub-views" aria-label="Your lists">${seg}${a2hsHTML()}<div id="hub-wn" class="hm-wn" data-kind="card"></div><button class="hub-new" id="hub-new"><span class="hn-plus" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></span><span class="hn-txt"><b>Create character</b></span></button></nav>
      </div><main class="hub-list">${body}</main>`;
    if (keepLogo) { const n = root.querySelector('.hub-logo'); if (n) n.replaceWith(keepLogo); }
    // the What's new box carries on where it was (same update showing, same timer) instead of starting over on every redraw
    { const n = root.querySelector('#hub-wn'); if (keepWn && n && keepWn.dataset.kind === n.dataset.kind) n.replaceWith(keepWn); else { if (WN) WN.stop(); WN = newsMount(n, n.dataset.kind); } }
    PMx().wirePane();
    if (D) { root.querySelector('#hd-newc').onclick = createChar; root.querySelector('#hd-newp').onclick = () => PMx().newParty(); root.querySelector('#hd-join').onclick = joinByLink;
      root.querySelectorAll('[data-fold]').forEach(b => b.onclick = () => { const k = b.dataset.fold; FOLD[k] = !FOLD[k]; ls.set(FOLD_LS, JSON.stringify(FOLD)); const s = b.closest('.hd-sec'), bd = s.querySelector('.hd-body'); b.setAttribute('aria-expanded', FOLD[k] ? 'false' : 'true'); b.setAttribute('aria-label', (FOLD[k] ? 'Show' : 'Hide') + ' this list');
        // the list folds up (or opens) smoothly rather than vanishing
        if (bd.getAnimations) bd.getAnimations().forEach(x => x.cancel());
        if (PG_CALM || !bd.animate) { s.classList.toggle('folded', !!FOLD[k]); if (!FOLD[k]) tileFit(s); return; }
        const ease = 'cubic-bezier(.3,.7,.2,1)';
        if (FOLD[k]) { const h = bd.offsetHeight; bd.style.overflow = 'hidden'; s.classList.add('folding'); const mb = -(parseFloat(getComputedStyle(s.querySelector('.hd-h')).marginBottom) || 0), an = bd.animate([{ height: h + 'px', opacity: 1, marginTop: '0px' }, { height: '0px', opacity: 0, marginTop: mb + 'px' }], { duration: 260, easing: ease });
          an.onfinish = () => { bd.style.overflow = ''; s.classList.remove('folding'); s.classList.add('folded'); }; }
        else { s.classList.remove('folded'); tileFit(s); const h = bd.offsetHeight; bd.style.overflow = 'hidden'; const mb = -(parseFloat(getComputedStyle(s.querySelector('.hd-h')).marginBottom) || 0), an = bd.animate([{ height: '0px', opacity: 0, marginTop: mb + 'px' }, { height: h + 'px', opacity: 1, marginTop: '0px' }], { duration: 300, easing: ease }); an.onfinish = an.oncancel = () => { bd.style.overflow = ''; }; } });
      root.querySelectorAll('[data-more]').forEach(b => b.onclick = () => { MORE[b.dataset.more] = !MORE[b.dataset.more]; tileCaps(); });
      tileFit(root); tileCaps(); }
    else { newBtn(); wireA2HS(root); root.querySelectorAll('[data-view]').forEach(b => b.onclick = () => switchView(b.dataset.view)); placeInd(false); placeTrack(false); skelRestore(); }
    root.querySelector('#me-acct').onclick = e => { e.stopPropagation(); acctMenu(e.currentTarget, D); };
    // Folders of shared characters fold and unfold smoothly instead of snapping. Nothing is re-laid out while it moves
    // (on iPhones, re-laying out every frame made the headings below shiver as their text snapped from pixel to pixel):
    // the folder is opened or shut once, then everything below it glides from where it was to where it now belongs,
    // and the folder's cards are wiped in or out in step. Folding one near the bottom of the page scrolls up with it.
    const followers = d => { const out = [], stop = d.closest('.hub-pane') || root, top = d.getBoundingClientRect().top; let n = d; while (n && n !== stop && n !== document.body) { let x = n.nextElementSibling; while (x) { const r = x.getBoundingClientRect(); if (r.height && r.top >= top) out.push(x); x = x.nextElementSibling; } n = n.parentElement; } return out; }; // (only what's below it: on a phone the other lists sit beside it, not under it)
    // The headings and cards below slide on the graphics chip (so the motion keeps up with 120 Hz screens) while the
    // folder's own cards fade: gone before anything slides over them when folding, and only showing once the way is
    // clear when unfolding. How far things move is measured from the page itself (folded and unfolded), so they land
    // exactly where they belong, without a pixel's hop at either end.
    const FOLD_EASE = 'cubic-bezier(.25,.8,.25,1)';
    root.querySelectorAll('details.hub-folder > summary').forEach(sm => sm.addEventListener('click', e => {
      const d = sm.parentElement, body = d.querySelector(':scope > .hf-body'); if (!body || !body.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      e.preventDefault(); if (d._fold) d._fold.finish();
      const closing = d.open, dur = closing ? 280 : 320, fol = followers(d);
      // how far everything below moves: the page measured both ways, back to back before anything is drawn
      // (the cards' exact height, fractions of a pixel included: the folder's own spacing doesn't change when it folds)
      if (!closing) d.open = true; const dy = (closing ? -1 : 1) * body.getBoundingClientRect().height; if (!closing) d.open = false; // negative when folding
      const se = document.scrollingElement || document.documentElement, cap = closing ? Math.max(0, se.scrollHeight + dy - innerHeight) : 0, sc = closing && scrollY > cap ? { from: scrollY, to: cap } : null;
      if (closing) d.classList.add('hf-closing'); else d.open = true;
      const anims = []; let done = false;
      const end = () => { if (done) return; done = true; if (closing) d.open = false; d.classList.remove('hf-closing'); anims.forEach(a => { try { a.cancel(); } catch (x) {} }); body.style.opacity = body.style.visibility = ''; if (sc) scrollTo(0, sc.to); d._fold = null; };
      const go = (el, kf, o) => { try { anims.push(el.animate(kf, Object.assign({ duration: dur, easing: FOLD_EASE, fill: 'both' }, o))); } catch (x) {} };
      // (the folder's cards fade by plain style changes each frame: Safari doesn't draw the animation engine's fade on
      // what's inside a folder, and the cards showed under the headings sliding over them)
      const fade = k => { const o = closing ? Math.max(0, 1 - k / .38) : Math.max(0, Math.min(1, (k - .45) / .55)); body.style.opacity = o; body.style.visibility = o > 0 ? '' : 'hidden'; };
      fade(0); { const t0 = performance.now(), f = now => { if (done) return; const k = Math.min(1, (now - t0) / dur); fade(k); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }
      if (closing) {
        fol.forEach(x => go(x, [{ transform: 'translate3d(0,0,0)' }, { transform: `translate3d(0,${dy}px,0)` }])); }
      else {
        fol.forEach(x => go(x, [{ transform: `translate3d(0,${-dy}px,0)` }, { transform: 'translate3d(0,0,0)' }])); }
      if (sc) { const t0 = performance.now(), ease = t => 1 - Math.pow(1 - t, 3), step = now => { if (done) return; const k = Math.min(1, (now - t0) / dur); scrollTo(0, sc.from + (sc.to - sc.from) * ease(k)); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }
      d._fold = { finish: end };
      if (anims.length) Promise.all(anims.map(a => a.finished)).then(end, () => {}); else end();
    }));
    root.querySelectorAll('details.hub-folder').forEach(d => d.addEventListener('toggle', () => { open[d.dataset.k] = d.open; ls.set(OPEN, JSON.stringify(open)); if (d.open && D) tileFit(d); }));
    root.querySelectorAll('.hc-dots').forEach(b => b.onclick = e => { e.stopPropagation(); const w = b.parentElement, on = !w.classList.contains('on'); root.querySelectorAll('.hc-menu.on').forEach(x => x.classList.remove('on')); w.classList.toggle('on', on); });
    root.querySelectorAll('.hc-list [data-a]').forEach(b => b.onclick = () => { const c = chars.find(x => x.id === b.dataset.id); b.closest('.hc-menu').classList.remove('on'); if (!c) return;
      if (b.dataset.a === 'share') shareChar(c); if (b.dataset.a === 'move') moveChar(c, draw); if (b.dataset.a === 'leave') leaveChar(c, draw); if (b.dataset.a === 'pin') togglePin(c.id); if (b.dataset.a === 'del') deleteChar(c, draw); if (b.dataset.a === 'copy') copyChar(c); if (b.dataset.a === 'exp') exportChar(c); if (b.dataset.a === 'tok') tokenChar(c); });
  }
  // ----- lobby pieces used by draw() -----
  let DRAWN_DESK = null, WN = null;
  const deskMode = () => !TOUCH && innerWidth > 900;
  addEventListener('resize', () => { if (page !== 'hub' || ADMIN) return; if (DRAWN_DESK !== null && deskMode() !== DRAWN_DESK) draw(); else if (DRAWN_DESK) { clearTimeout(tileCaps.t); tileCaps.t = setTimeout(() => { tileFit(root); tileCaps(); }, 120); } });
  const FOLD_LS = 'pg-hubfold:' + EMAIL, FOLD = (() => { try { return JSON.parse(localStorage.getItem(FOLD_LS) || '{}') || {}; } catch (e) { return {}; } })(), MORE = {};
  // Every tile is the same size: a long name shrinks to fit on one line (down to 12px, and only past that wraps).
  function tileFit(scope) { (scope || root).querySelectorAll('.hd2-main .hr .hc-txt > b, .hd2-main .hc .hc-txt > b').forEach(b => { if (!b.offsetParent) return; b.style.fontSize = ''; b.classList.remove('wrap');
      let fs = parseFloat(getComputedStyle(b).fontSize), n = 0; while (b.scrollWidth > b.clientWidth + 1 && fs > 12 && n++ < 40) { fs -= .5; b.style.fontSize = fs + 'px'; }
      if (b.scrollWidth > b.clientWidth + 1) b.classList.add('wrap'); }); }
  // Long lists show two rows; "Show all" opens the rest (and "Show fewer" folds them back).
  function tileCaps() { root.querySelectorAll('.hd-sec').forEach(s => { const k = s.dataset.sec, hl = s.querySelector('.hub-pane > .hl, #hub-parties > .hl'), b = s.querySelector('[data-more]'); if (!hl) { if (b) b.hidden = true; return; }
      const tiles = [...hl.children].filter(x => x.matches('.hr, .hc')), cols = Math.max(1, getComputedStyle(hl).gridTemplateColumns.split(' ').filter(Boolean).length), cap = cols * 2, over = tiles.length > cap;
      tiles.forEach((t, i) => t.classList.toggle('hd-hide', over && !MORE[k] && i >= cap)); if (b) { b.hidden = !over; b.textContent = MORE[k] ? 'Show fewer' : 'Show all ' + tiles.length + (k === 'mine' ? ' characters' : ''); }
      if (MORE[k]) tileFit(s); }); }
  // Joining with an invite link someone sent: paste it (or just its code) and go to that party's join steps.
  function joinByLink() {
    modal.innerHTML = `<div class="hub-card"><h2>Join a party</h2><p class="hub-hint">Paste the invite link your Dungeon Master sent you.</p><form id="jl-f" class="who-f"><input id="jl-u" autocomplete="off" placeholder="https://…" required></form><p class="hub-hint" id="jl-e" hidden></p>
      <div class="row"><button class="btn ghost" id="jl-x">Cancel</button><button class="btn gold" id="jl-ok">Join</button></div></div>`;
    modal.classList.add('on'); const inp = modal.querySelector('#jl-u'), err = modal.querySelector('#jl-e'); setTimeout(() => inp.focus(), 30);
    const goJ = () => { const v = inp.value.trim(), m = /(?:\/join\/|[?&]join=|workers\.dev\/)([A-Za-z0-9_-]{6,64})\b/.exec(v) || /^([A-Za-z0-9_-]{6,64})$/.exec(v);
      if (!m) { err.textContent = 'That doesn’t look like an invite link. It should end in the party’s code, like …/join/AbC123xyz.'; err.hidden = false; return; }
      close(); pgGo(PRETTY ? '/join/' + m[1] : LEG + '?join=' + m[1]); };
    modal.querySelector('#jl-f').onsubmit = e => { e.preventDefault(); goJ(); }; modal.querySelector('#jl-ok').onclick = goJ; modal.querySelector('#jl-x').onclick = close; }
  // Your account: the picture (and on a computer your name and email) opens a menu: a drop-down on a computer, a panel
  // from the bottom on a phone.
  window.pgAcctMenu = (b, d) => acctMenu(b, d);
  function acctMenu(btn, desk) { const ex = document.querySelector('.ha-menu'); if (ex) { ex._shut(); return; }
    const I = d => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
    const items = [['pic', 'Change picture', I('<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M21 17l-5-5-9 7"/>')], ['name', 'Change name', I('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>')],
      ['theme', pgDark() ? 'Light mode' : 'Dark mode', I(pgDark() ? '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>' : '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>')]];
    const inAdm = document.body.classList.contains('adminbody');
    if (inAdm || document.querySelector('.pw')) items.unshift(['lobby', 'Back to the lobby', I('<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>')]);
    if (!inAdm && IS_ADMIN) items.push(['admin', 'Admin panel', I('<path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>')]);
    items.push(['contact', 'Contact Adventurer’s Tome', I('<path d="M4 4h16v12H8l-4 4z"/>')]); if (window.pgBugReport) items.push(['bugs', 'Bugs, ideas & feedback', BUG_SVG]);
    const OS = pgOtherSite(); if (window.PG_TEST || IS_OWNER) items.push(['site', OS.label, PG_SITE_IC]);
    const m = document.createElement('div'); m.className = 'ha-menu' + (desk ? ' ha-drop' : ' ha-sheet') + (desk && inAdm ? ' ha-up' : ''); m.setAttribute('role', 'menu');
    const who = desk ? '' : `<div class="ha-who">${(a => avaHTML(myName(), EMAIL, a.pic, '', '', a))(myAva())}<div><b>${esc(myName())}</b><small>${esc(EMAIL)}</small></div></div>`;
    const HREF = { lobby: HUB, admin: ADMIN_URL, site: OS.url }; // (places you go to are real links, so a middle-click or Ctrl-click opens them in a new tab)
    m.innerHTML = `${desk ? '' : '<div class="ha-grab" aria-hidden="true"></div>'}${who}<div class="ha-items">${items.map(([k, t, ic]) => HREF[k] ? `<a role="menuitem" data-ha="${k}" href="${esc(HREF[k])}">${ic}<span>${t}</span></a>` : `<button type="button" role="menuitem" data-ha="${k}">${ic}<span>${t}</span></button>`).join('')}</div><button type="button" role="menuitem" class="ha-out" data-ha="out">${I('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>')}<span>Sign out</span></button>`;
    const dim = desk ? null : Object.assign(document.createElement('div'), { className: 'ha-dim' });
    const shut = () => { document.removeEventListener('click', away, true); document.removeEventListener('keydown', esc_); btn.setAttribute('aria-expanded', 'false'); btn.classList.remove('open'); m.classList.add('out'); if (dim) dim.classList.add('out'); setTimeout(() => { m.remove(); if (dim) dim.remove(); }, PG_CALM ? 0 : 200); };
    m._shut = shut; const away = e => { if (!m.contains(e.target) && !btn.contains(e.target)) shut(); }, esc_ = e => { if (e.key === 'Escape') { shut(); btn.focus(); } };
    if (desk) btn.parentElement.appendChild(m); else { document.body.appendChild(dim); document.body.appendChild(m); dim.onclick = shut; }
    btn.setAttribute('aria-expanded', 'true'); btn.classList.add('open'); setTimeout(() => { document.addEventListener('click', away, true); document.addEventListener('keydown', esc_); const f = m.querySelector('[data-ha]'); if (f) f.focus({ preventScroll: true }); }, 0);
    m.querySelectorAll('a[data-ha]').forEach(a => a.addEventListener('auxclick', () => shut()));
    m.querySelectorAll('[data-ha]').forEach(b => b.onclick = e => { if (b.tagName === 'A' && (e.ctrlKey || e.metaKey || e.shiftKey || e.button)) { shut(); return; } if (b.tagName === 'A') e.preventDefault(); const k = b.dataset.ha; shut();
      if (k === 'site') { location.href = OS.url; return; }
      if (k === 'pic') pickPic(); if (k === 'name') renameMe(); if (k === 'admin') pgGo(ADMIN_URL); if (k === 'lobby') pgGo(HUB); if (k === 'contact') pgContact(); if (k === 'bugs') setTimeout(() => window.pgBugReport && window.pgBugReport(), 0); if (k === 'out') signOut();
      if (k === 'theme') { const next = pgDark() ? 'light' : 'dark', de = document.documentElement, f = () => { de.setAttribute('data-pgtheme', next); try { localStorage.setItem('pg-theme', next); } catch (x) {} };
        if (!PG_CALM && document.startViewTransition) document.startViewTransition(f); else f(); } }); }
  wireDie(root);
  document.addEventListener('click', () => root.querySelectorAll('.hc-menu.on').forEach(x => x.classList.remove('on')));
  // On a computer the page's own scrollbar is hidden; a slim gold one (like phone view's) sits just right of the list instead.
  if (!TOUCH && page !== 'admin') (() => {
    const sb = document.createElement('div'); sb.className = 'hub-sb'; sb.hidden = true; sb.innerHTML = '<div class="pgph-th"></div>'; document.body.appendChild(sb); const th = sb.firstElementChild;
    const paint = () => { if (document.body.classList.contains('adminbody')) { sb.hidden = true; return; }
      const de = document.documentElement, max = de.scrollHeight - innerHeight, head = document.querySelector('.hub-head'), col = document.querySelector('.hub-head > .hub-views') || document.querySelector('.hd2-head > .hub-top'), snug = col && col.matches('.hd2-head > .hub-top');
      if (max < 2 || !head || !col) { sb.hidden = true; return; } sb.hidden = false;
      const top = (snug ? col : head).getBoundingClientRect().bottom + 14, bot = 16, H = Math.max(40, innerHeight - top - bot);
      sb.style.top = top + 'px'; sb.style.height = H + 'px'; sb.style.left = Math.min(innerWidth - 14, col.getBoundingClientRect().right + (snug ? 8 : 14)) + 'px';
      const h = Math.max(28, H * innerHeight / de.scrollHeight); th.style.height = h + 'px'; th.style.top = ((H - h) * (scrollY / max)) + 'px'; };
    addEventListener('scroll', paint, { passive: true }); addEventListener('resize', paint); new MutationObserver(() => requestAnimationFrame(paint)).observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'open'] }); setTimeout(paint, 50);
    addEventListener('hub-view', () => { paint(); setTimeout(paint, 380); });
    th.addEventListener('pointerdown', e => { e.preventDefault(); th.classList.add('drag'); th.setPointerCapture(e.pointerId);
      const y0 = e.clientY, s0 = scrollY, k = (document.documentElement.scrollHeight - innerHeight) / Math.max(1, sb.clientHeight - th.offsetHeight);
      const mv = ev => scrollTo(0, s0 + (ev.clientY - y0) * k), up = () => { th.classList.remove('drag'); th.removeEventListener('pointermove', mv); th.removeEventListener('pointerup', up); th.removeEventListener('pointercancel', up); };
      th.addEventListener('pointermove', mv); th.addEventListener('pointerup', up); th.addEventListener('pointercancel', up); });
    sb.addEventListener('pointerdown', e => { if (e.target !== sb) return; scrollBy({ top: (e.clientY < th.getBoundingClientRect().top ? -1 : 1) * innerHeight * .8, behavior: 'smooth' }); });
  })();
  if (page === 'party') PMx().partyPage(ctx.party); else if (page === 'join') PMx().joinPage(ctx.join); else draw();
  // Everyone — admins too — sees their own characters plus the ones shared with them. Admins find the rest in Admin.
  const LISTS_LS = 'pg-hublists:' + EMAIL;
  const lists = (() => { try { const c = JSON.parse(localStorage.getItem(LISTS_LS) || 'null'); return c && c.mine ? c : {}; } catch (e) { return {}; } })();
  let listsT = null; const keepLists = () => { clearTimeout(listsT); listsT = setTimeout(() => { try { let v = JSON.stringify({ mine: lists.mine || [], shared: lists.shared || [] }); if (v.length > 1500000) return; localStorage.setItem(LISTS_LS, v); } catch (e) {} }, 1000); };
  const readyNow = () => { if (window.pgReady && lists.mine && lists.shared && page !== 'party' && page !== 'join' && !ADMIN) window.pgReady(); };
  const merge = () => { const m = new Map(); Object.values(lists).forEach(l => l.forEach(c => { if (!c.npc) m.set(c.id, c); })); chars = [...m.values()]; /* party NPCs live on their party page only */ if (!RD) draw();
    accFix(chars.filter(c => (isMine(c) || IS_ADMIN || (c.editors || []).includes(EMAIL)) && !('acc' in c)));
    if (IS_ADMIN) needNames(chars.filter(c => !isMine(c)).map(c => c.owner)).then(() => { if (!RD) draw(); });
    if (ME && ME.picChar) { const ch = chars.find(c => c.id === ME.picChar); if (ch && (ch.thumb || '') !== (ME.pic || '')) { ME.pic = ch.thumb || ''; usersCol.doc(EMAIL).update({ pic: ME.pic }).catch(() => {}); } } };
  // Characters saved before picture frames took the sheet's colour have no colour on their list entry (so they show the
  // default gold until the sheet is opened again): read it from the saved sheet once and fill it in.
  const ACCFIX = new Set(); async function accFix(list) { for (const c of list) { if (ACCFIX.has(c.id)) continue; ACCFIX.add(c.id);
    try { const { str } = await sheetText(c.id); const th = (JSON.parse(str) || {}).theme || {}; const acc = /^#[0-9a-f]{6}$/i.test(th.accent || '') ? th.accent : '';
      await charsCol.doc(c.id).update({ acc }); } catch (e) {} } }
  const failed = e => { root.innerHTML = `<p class="hub-empty">Couldn't load the character list (${esc(e.code || e.message || e)}).<br><br>Signed in as ${esc(EMAIL)} · <button class="linkbtn" onclick="pgSignOut()">Sign out</button></p>`; console.error(e); };
  const watch = (k, q) => q.onSnapshot(qs => { lists[k] = qs.docs.map(d => Object.assign({ id: d.id }, d.data())); if (k === 'shared') SH_LOADED = true; merge(); keepLists(); readyNow(); }, e => { if (window.pgReady) window.pgReady(); failed(e); });
  if (lists.mine) { SH_LOADED = true; merge(); readyNow(); }
  watch('mine', charsCol.where('owner', '==', EMAIL)); watch('shared', charsCol.where('viewers', 'array-contains', EMAIL));
  setInterval(() => { if (!RD) draw(); }, 60000);

  // ================= Admin section (its own page: ?g=…&admin=1) =================
  function adminSection() {
    setTimeout(() => { if (window.pgReady) window.pgReady(); }, 1500); // at the latest
    if (!window.PG_NF) { window.PG_NF = 1; document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-newfor]'); if (b) pgGo(URLS.newChar(G, b.dataset.newfor, nameOf(b.dataset.newfor))); }); }
    const UREF = usersCol.doc(EMAIL); let CHECKED = Number(ME && ME.checkedAt) || 0;
    // Who the owner is (their record says so) and who's left out of notice numbers (config/quiet) — both from the database.
    const cfgCol = fs.collection('config'), OWNERS = new Set(IS_OWNER ? [EMAIL] : []); let QUIET = new Set();
    const ownerEm = em => OWNERS.has(em) || !!((US[em] || {}).owner), seeOwners = list => list.forEach(u => { if (u && u.owner) OWNERS.add(u.id); });
    const quietP = cfgCol.doc('quiet').get().then(d => { QUIET = new Set(((d.exists && d.data().emails) || []).map(x => String(x).toLowerCase())); }, () => {});
    quietP.then(() => { if (TAB === 'users') paintUsers(); });
    const UF0 = { role: '', act: '', joined: '', ext: '' };
    const T0 = ctx.tab === 'characters' ? 'chars' : ctx.tab; let TAB = ['users', 'chars', 'parties', 'new', 'audit', 'bugs', 'notice', 'welcome', 'news', 'landing'].includes(T0) ? T0 : 'users'; if (T0 === 'admins') UF0.role = 'admin';
    const CH = {}, US = {}; // characters and accounts on screen
    let NEWN = null, BUGN = 0;
    const setTab = t => { TAB = t; history.replaceState(null, '', URLS.admin(G, t === 'chars' ? 'characters' : t)); frame(); };
    const ic = {
      audit: '<path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
      users: '<path d="M16 19v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1"/><circle cx="9" cy="7" r="3.5"/><path d="M22 19v-1a4 4 0 0 0-3-3.9M16 3.5a3.5 3.5 0 0 1 0 7"/>',
      chars: '<path d="M4 4h11a3 3 0 0 1 3 3v13H7a3 3 0 0 1-3-3z"/><path d="M4 17a3 3 0 0 1 3-3h11"/><path d="M8 8h6"/>',
      parties: '<circle cx="8" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><path d="M2.5 20c.6-3.3 2.8-5.5 5.5-5.5s4.9 2.2 5.5 5.5M10.5 20c.6-3.3 2.8-5.5 5.5-5.5s4.9 2.2 5.5 5.5"/>',
      admins: '<path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
      bugs: '<path d="M9 7.5V6a3 3 0 0 1 6 0v1.5"/><rect x="7" y="7.5" width="10" height="12.5" rx="5"/><path d="M12 11v9M3.5 13H7M17 13h3.5M4.5 8l2.6 1.8M19.5 8l-2.6 1.8M4.5 19.5l2.8-2M19.5 19.5l-2.8-2"/>',
      welcome: '<path d="M4 11.5 12 5l8 6.5V20a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z"/>',
      notice: '<path d="M3 10v4a1 1 0 0 0 1 1h3l6 4V5L7 9H4a1 1 0 0 0-1 1z"/><path d="M17 8.5a5 5 0 0 1 0 7M19.8 6a8.5 8.5 0 0 1 0 12"/>',
      new: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',
      news: '<path d="M4 4h16v12H8l-4 4z"/><path d="M8 9h8M8 12h5"/>',
      landing: '<rect x="2.5" y="5" width="19" height="14" rx="3"/><path d="M10 9.2v5.6l4.8-2.8z"/>',
      search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>' };
    const svg = (k, n = 18) => `<svg viewBox="0 0 24 24" width="${n}" height="${n}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ic[k]}</svg>`;
    const PAGES = { users: ['Users', 'Everyone who has signed in, most recently active first. Search or filter by role, activity or when they joined; rename someone, make them an admin, or look at their characters.'],
      chars: ['Characters', 'Every character on the site, newest activity first. Search or filter by player, sharing or last update; share any of them with yourself, or open, share, move or delete them.'],
      parties: ['Parties', 'Every party on the site, most recently active first. Change who the DM is, add or remove co-DMs, choose which ones show in your own list, or open or delete any of them.'],
      admins: ['Admins', 'Admins can open and edit every character, manage users and see new accounts.'],
      new: ['New', 'Accounts and characters that appeared since you last marked this as read.'],
      bugs: ['Bugs & feedback', 'Tickets: bug reports, feature requests, feedback and help requests people send with the bug button (on a sheet, the DM’s Desk, or in Contact). Open one to move it along (To do, In progress, Possibly fixed, Done or Won’t do) and to reply; its sender gets a note each time, and can reply back.'],
      welcome: ['Welcome', 'What every new account sees the first time it signs in. If a notice is out, a Next button takes them on to it. Off until you turn it on.'],
      landing: ['Landing video', 'The video beside the sign-in card on the front page, and the picture that shows in its place while it loads. Paste a YouTube link and upload a thumbnail; the front page uses them straight away.'],
      news: ['What’s new', 'Short updates for everyone’s lobby: in the top bar on a computer, and as a card above Create character on a phone. Post them here, then choose which ones take turns in the bar; “See all updates” lists every one.'],
      notice: ['Notice', 'A message to everyone: it pops up once for every account, from “Adventurer’s Tome” (nobody sees who sent it), right away if they have the site open, otherwise the next time they do.'],
      audit: ['Audit log', 'Everything people have done on the site: sign-ins, characters opened, created, edited, shared and deleted, and admin actions. Search, or filter by date, person or activity; tap an event for its details. Events are kept for 7 days.'] };
    // avatar: initials on a colour picked from the name, so the same person always looks the same
    const hue = t => [...String(t || '?')].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 360, 7);
    const ava = (name, em) => { const ini = String(name || em || '?').split(/[\s@._-]+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('') || '?';
      const a = (em && PICS[em]) || {}; return `<span class="adm-ava${a.pic ? ' has-pic' : ''}${a.clear ? ' clear' : ''}" title="${esc(name || em || '')}" data-em="${esc(em || '')}" style="${a.pic ? '' : avaStyle(a, em || name)}">${a.pic ? `<img src="${esc(a.pic)}" alt="">` : esc(ini)}</span>`; };
    // Each person's picture as they set it (initials and colour, a character, or an upload) — looked up once per visit.
    const PICS = {}, PICQ = {};
    const picFor = em => PICQ[em] || (PICQ[em] = userDoc(em).then(u => PICS[em] = avaOf(u), () => PICS[em] = {}));
    const fillPics = () => root.querySelectorAll('.adm-ava[data-em]:not([data-f])').forEach(el => { const em = el.dataset.em; el.dataset.f = 1; if (!em) return; picFor(em).then(a => { if (!el.isConnected || !a) return;
      if (a.pic) { el.classList.add('has-pic'); el.classList.toggle('clear', !!a.clear); el.removeAttribute('style'); el.innerHTML = `<img src="${esc(a.pic)}" alt="">`; } else if (a.color) { el.style.background = a.color; el.style.color = inkOn(a.color); } }); });
    // on a phone each table row becomes a small card; every value carries its column's name so it still reads clearly
    const labelCells = () => root.querySelectorAll('table.adm-t:not([data-l])').forEach(t => { t.dataset.l = 1; const hs = [...t.querySelectorAll('thead th')].map(th => th.textContent.trim());
      t.querySelectorAll('tbody > tr').forEach(tr => [...tr.children].forEach((td, i) => { if (hs[i] && !td.dataset.l) td.dataset.l = hs[i]; })); });
    new MutationObserver(() => { fillPics(); labelCells(); }).observe(root, { childList: true, subtree: true });
    const roleOf = em => ownerEm(em) ? ['Owner', 'r-own'] : ADMINS.includes(em) ? ['Admin', 'r-adm'] : ['Member', 'r-mem'];
    const when = t => t ? `<span class="adm-when" title="${esc(new Date(t).toLocaleString())}">${esc(day(t))}</span>` : '<span class="adm-dim">—</span>';
    // an icon beside each menu item
    const ami = d => `<svg class="ami" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
    const AMI = {
      open: ami('<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'),
      share: ami('<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>'),
      give: ami('<circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M16 11h6M19 8l3 3-3 3"/>'),
      unown: ami('<circle cx="10" cy="8" r="3.5"/><path d="M4 20c0-3.3 2.7-6 6-6 1.5 0 2.9.6 4 1.5"/><path d="M16 16l5 5M21 16l-5 5"/>'),
      del: ami('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'),
      delacct: ami('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'),
      msg: ami('<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>'),
      welcome: ami('<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>'),
      renotice: ami('<path d="M3 11v2a1 1 0 0 0 1 1h3l5 4V6L7 10H4a1 1 0 0 0-1 1z"/><path d="M16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/>'),
      hidewel: ami('<path d="M20 6L9 17l-5-5"/>'), hidenotice: ami('<path d="M20 6L9 17l-5-5"/>'),
      quiet: ami('<path d="M5 12h14"/><path d="M12 5v14" opacity=".35"/><circle cx="12" cy="12" r="9"/>'),
      reload: ami('<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>'),
      extnag: ami('<path d="M20 7l-8-4-8 4v10l8 4 8-4z"/><path d="M12 8v5"/><path d="M12 16.5v.01"/>'), appclear: ami('<rect x="7" y="2.5" width="10" height="19" rx="2.2"/><path d="M10 9l4 4M14 9l-4 4"/>'), extnagoff: ami('<path d="M20 7l-8-4-8 4v10l8 4 8-4z"/><path d="M8 12l3 3 5-6"/>'),
      rename: ami('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/>'),
      pic: ami('<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 8"/>'),
      newfor: ami('<path d="M12 5v14M5 12h14"/>'), add: ami('<path d="M12 5v14M5 12h14"/>'),
      mkadmin: ami('<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/><path d="M9 12l2 2 4-4"/>'),
      unadmin: ami('<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/><path d="M9.5 9.5l5 5M14.5 9.5l-5 5"/>'),
      signout: ami('<path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4"/><path d="M10 17l5-5-5-5M15 12H4"/>'),
      unblock: ami('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.5-2"/>'),
      dm: ami('<path d="M3 8l4 4 5-7 5 7 4-4-2 11H5z"/>'),
      codm: ami('<circle cx="8.5" cy="10" r="3.2"/><path d="M2 21v-.6A4.6 4.6 0 0 1 6.6 15.8h3.8A4.6 4.6 0 0 1 15 20.4v.6"/><path d="M13.5 11l1.2-7 3.3 3.2L21.3 4l1.2 7z"/>'),
      editset: ami('<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>'),
      chatclear: ami('<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/><path d="M9.5 9.5l5 5M14.5 9.5l-5 5"/>') };
    const kebab = items => `<div class="adm-mwrap"><button class="adm-kebab" aria-label="More actions">⋯</button><div class="adm-mlist">${items.map(([k, t, id, cls, href]) => `<button data-mi="${k}" data-id="${esc(id)}"${href ? ` data-href="${esc(href)}"` : ''}${cls ? ` class="${cls}"` : ''}>${AMI[k] || ami('')}${t}</button>`).join('')}</div></div>`;

    const PANES = {}; let PREV_TAB = '';
    // Phones: the tabs sit at the bottom of the screen like the sheet's tab bar (same height setting), with a highlight
    // that slides between tabs and can be dragged along the bar.
    const PHONE = matchMedia('(max-width: 1000px)');
    let NAV_PREV = null, NAV_KEY = null, NAV_RECTS = null;
    try { const v = localStorage.getItem('dnd-tablift'); document.documentElement.style.setProperty('--tablift', (v != null && v !== '' ? Number(v) || 0 : 0) + 'px'); } catch (e) { document.documentElement.style.setProperty('--tablift', STANDALONE ? '24px' : '0px'); }
    function navPost() {
      const nv = root.querySelector('.adm-nav'), side = root.querySelector('.adm-side'); if (!nv || !side) return;
      pgPill(PHONE.matches ? () => [...nv.querySelectorAll('.adm-ni')].map(b => ({ k: b.dataset.tab, b, on: b.classList.contains('on'), ic: (b.querySelector('svg') || {}).outerHTML || '', label: (b.querySelector('span') || {}).textContent || b.dataset.tab, badge: (b.querySelector('.adm-badge') || {}).textContent || '' })) : null);
      if (PHONE.matches) { if (nv.parentElement !== root) { root.appendChild(nv); NAV_RECTS = null; } }
      else if (nv.parentElement !== side) { side.insertBefore(nv, side.querySelector('.adm-foot')); NAV_RECTS = null; }
      let ind = nv.querySelector('.adm-ind'), fresh = !ind; if (!ind) { ind = document.createElement('span'); ind.className = 'adm-ind'; ind.setAttribute('aria-hidden', 'true'); nv.prepend(ind); }
      const on = nv.querySelector('.adm-ni.on'); if (!on) { ind.style.display = 'none'; return; } ind.style.display = '';
      // where each tab sits in the list is measured once (and again after a resize), not on every switch
      if (!NAV_RECTS || !NAV_RECTS[TAB]) { const nr = nv.getBoundingClientRect(); NAV_RECTS = {}; nv.querySelectorAll('.adm-ni').forEach(b => { const r = b.getBoundingClientRect(); NAV_RECTS[b.dataset.tab] = { x: r.left - nr.left + nv.scrollLeft, y: r.top - nr.top + nv.scrollTop, w: r.width, h: r.height }; }); }
      const to = NAV_RECTS[TAB];
      const set = p => { ind.style.transform = `translate(${p.x}px, ${p.y}px)`; ind.style.width = p.w + 'px'; ind.style.height = p.h + 'px'; };
      const anim = NAV_PREV && NAV_KEY && NAV_KEY !== TAB && !matchMedia('(prefers-reduced-motion: reduce)').matches;
      // (a highlight that's already showing just slides on; only a brand new one has to be put at the old spot first)
      if (anim && !fresh) { ind.style.transition = ''; set(to); }
      else { ind.style.transition = 'none'; if (anim) { set(NAV_PREV); void ind.offsetWidth; ind.style.transition = ''; set(to); } else set(to); }
      NAV_PREV = to; NAV_KEY = TAB;
    }
    PHONE.addEventListener && PHONE.addEventListener('change', () => { NAV_PREV = null; NAV_KEY = null; NAV_RECTS = null; navPost(); });
    addEventListener('resize', () => { NAV_RECTS = null; clearTimeout(navPost.t); navPost.t = setTimeout(() => { NAV_PREV = null; navPost(); }, 120); });
    addEventListener('resize', () => { NAV_KEY = TAB; NAV_PREV = null; navPost(); });
    {
      let drag = null, eat = false;
      const navEl = () => root.querySelector('.adm-nav');
      const tabAt = x => [...(navEl() || document).querySelectorAll('.adm-ni')].find(t => { const r = t.getBoundingClientRect(); return x >= r.left && x <= r.right; });
      root.addEventListener('pointerdown', e => { if (!PHONE.matches || !e.isPrimary || !e.target.closest('.adm-nav .adm-ni')) return; drag = { id: e.pointerId, x0: e.clientX, on: false, hov: null }; });
      root.addEventListener('pointermove', e => {
        if (!drag || e.pointerId !== drag.id) return; const nv = navEl(), ind = nv && nv.querySelector('.adm-ind'), cur = nv && nv.querySelector('.adm-ni.on'); if (!ind || !cur) return;
        if (!drag.on) { if (Math.abs(e.clientX - drag.x0) < 8) return; drag.on = true; nv.classList.add('ndrag'); try { nv.setPointerCapture(e.pointerId); } catch (x) {} }
        const nr = nv.getBoundingClientRect(), r = cur.getBoundingClientRect(), w = r.width, x = Math.max(4, Math.min(e.clientX - nr.left - w / 2, nr.width - w - 4));
        ind.style.transition = 'none'; ind.style.transform = `translate(${x}px, ${r.top - nr.top}px)`; drag.pos = { x, y: r.top - nr.top, w, h: r.height };
        const t = tabAt(e.clientX); if (t !== drag.hov) { if (drag.hov) drag.hov.classList.remove('nhov'); if (t) { t.classList.add('nhov'); try { navigator.vibrate && navigator.vibrate(4); } catch (x) {} } drag.hov = t; }
      });
      const end = e => {
        if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; const nv = navEl(); if (nv) nv.classList.remove('ndrag'); if (!d.on) return;
        if (d.hov) d.hov.classList.remove('nhov'); eat = true; setTimeout(() => { eat = false; }, 400);
        const t = e.type === 'pointercancel' ? null : tabAt(e.clientX); NAV_PREV = d.pos || NAV_PREV;
        if (t && t.dataset.tab !== TAB) setTab(t.dataset.tab); else { NAV_KEY = '~drag'; navPost(); }
      };
      root.addEventListener('pointerup', end); root.addEventListener('pointercancel', end);
      root.addEventListener('click', e => { if (eat && e.target.closest('.adm-nav')) { e.preventDefault(); e.stopPropagation(); } }, true);
    }
    // a tap on the bottom tabs never also lands on the page that appears under the finger (iPhone stray clicks)
    { let at = 0; const inNav = e => e.target.closest && e.target.closest('.adm-nav');
      addEventListener('pointerup', e => { if (PHONE.matches && inNav(e)) at = Date.now(); }, true);
      ['click', 'mousedown', 'touchend', 'pointerdown'].forEach(t => addEventListener(t, e => { if (Date.now() - at < 350 && !inNav(e)) { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); } }, { capture: true, passive: false })); }
    if (!TOUCH && !document.querySelector('.pg-sb')) sheetScrollbar();
    // A tab switches straight away (its highlight, title and skeleton, or the page as it was last time), and its
    // content is built a moment later, once that has been drawn. Clicking on to another tab first skips it.
    let RUN = 0;
    const later = fn => { const id = ++RUN, k = TAB; requestAnimationFrame(() => setTimeout(() => { if (id !== RUN || TAB !== k) return; const b = B(); if (b) b.dataset.loaded = '1'; fn(); }, 0)); };
    function frame() { frame0(); navPost(); }
    function frame0() {
      const nav = (k, label) => `<button class="adm-ni${TAB === k ? ' on' : ''}" data-tab="${k}">${svg(k)}<span>${label}</span>${k === 'new' && NEWN ? `<b class="adm-badge">${NEWN}</b>` : k === 'bugs' && BUGN ? `<b class="adm-badge">${BUGN}</b>` : ''}</button>`;
      const [title, desc] = PAGES[TAB];
      const navHTML = `<div class="adm-sec">Manage</div>${nav('users', 'Users')}${nav('chars', 'Characters')}${nav('parties', 'Parties')}<div class="adm-sec">Activity</div>${nav('audit', 'Audit log')}${nav('new', 'New')}${nav('bugs', 'Bugs &amp; feedback')}<div class="adm-sec">Announce</div>${nav('notice', 'Notice')}${nav('welcome', 'Welcome')}${nav('news', 'What’s new')}${nav('landing', 'Landing video')}`;
      // Switching tabs only swaps the page on the right: the sidebar (and where its tab strip is scrolled to on a phone) stays put.
      const nv0 = root.querySelector('.adm-nav');
      if (nv0) {
        // (nothing here asks the browser where things are, so a switch never makes it lay out the whole page first)
        const y0 = scrollY, w0 = (root.querySelector('#ad-body') || {}).clientWidth || 0; if (y0) scrollTo(0, 0);
        const navKey = navHTML.replace(/adm-ni on"/g, 'adm-ni"');
        if (nv0.dataset.html === navKey) nv0.querySelectorAll('.adm-ni').forEach(b => b.classList.toggle('on', b.dataset.tab === TAB));
        else { const x = PHONE.matches ? nv0.scrollLeft : 0; nv0.innerHTML = navHTML; nv0.dataset.html = navKey; NAV_RECTS = null; if (x) nv0.scrollLeft = x; }
        root.querySelector('.adm-head h1').textContent = title; root.querySelector('.adm-head p').textContent = desc;
        // Each tab's page is kept once it has loaded, so going back to it is instant (its own actions refresh it as needed).
        const curB = root.querySelector('#ad-body'), curH = root.querySelector('#adm-hact'), again = PREV_TAB === TAB;
        if (PREV_TAB && !again) { if (curB.dataset.loaded) PANES[PREV_TAB] = { b: curB, h: curH, y: y0 }; else delete PANES[PREV_TAB]; }
        const kept = !again && PANES[TAB];
        if (kept) { curB.replaceWith(kept.b); curH.replaceWith(kept.h); PREV_TAB = TAB; nv0.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => setTab(b.dataset.tab));
          // …and quietly brings it up to date behind the scenes
          later(({ new: () => tabNew(), users: () => paintUsers(), chars: () => paintChars(), parties: () => tabParties(), audit: () => paintAudit(), notice: () => tabNotice(), welcome: () => tabWelcome(), news: () => tabNews(), landing: () => tabLanding(), bugs: () => paintBugs() })[TAB]); return; }
        const nb = document.createElement('section'); nb.id = 'ad-body'; nb.className = 'adm-body'; nb.dataset.w = w0; nb.innerHTML = `<div class="sk-auto" data-k="${pgAdmSkel(TAB)}" data-n="6"></div>`;
        const nh = document.createElement('div'); nh.id = 'adm-hact'; nh.className = 'adm-hact';
        curB.replaceWith(nb); curH.replaceWith(nh); pgSkelFill(); delete PANES[TAB]; PREV_TAB = TAB;
        nv0.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => setTab(b.dataset.tab));
        if (PHONE.matches) requestAnimationFrame(() => { const on = nv0.querySelector('.adm-ni.on'); if (!on) return; const r = on.getBoundingClientRect(), nr = nv0.getBoundingClientRect(); if (r.left < nr.left || r.right > nr.right) nv0.scrollBy({ left: r.left < nr.left ? r.left - nr.left - 12 : r.right - nr.right + 12, behavior: 'smooth' }); });
        later(({ new: tabNew, users: tabUsers, chars: tabChars, parties: tabParties, audit: tabAudit, notice: tabNotice, welcome: tabWelcome, news: tabNews, landing: tabLanding, bugs: tabBugs })[TAB]); return; }
      const keepLogo = root.querySelector('.hub-logo');
      root.innerHTML = `<div class="adm"><aside class="adm-side">
          <div class="adm-brand">${logoHTML()}</div>
          <nav class="adm-nav">${navHTML}</nav>
          <div class="adm-foot adm-acctw"><button type="button" class="hub-acct adm-acct" id="adm-acct" aria-haspopup="menu" aria-expanded="false" title="Your account">${(a => avaHTML(myName(), EMAIL, a.pic, '', '', a))(avaOf(ME))}<span class="ha-txt"><b>${esc(myName())}</b><small>${esc(EMAIL)}</small></span><svg class="ha-chev" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg></button></div></aside>
        <main class="adm-main"><header class="adm-head"><div><h1>${esc(title)}</h1><p>${esc(desc)}</p></div><div class="adm-hact" id="adm-hact"></div></header>
          <section id="ad-body" class="adm-body"><div class="sk-auto" data-k="${pgAdmSkel(TAB)}" data-n="6"></div></section></main></div>`;
      if (keepLogo) { const n = root.querySelector('.hub-logo'); if (n) n.replaceWith(keepLogo); }
      PREV_TAB = TAB; pgSkelFill();
      root.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => setTab(b.dataset.tab));
      { const o = root.querySelector('#adm-acct'); if (o) o.onclick = e => { e.stopPropagation(); acctMenu(o, matchMedia('(min-width: 1001px)').matches); }; }
      later(({ new: tabNew, users: tabUsers, chars: tabChars, parties: tabParties, audit: tabAudit, notice: tabNotice, welcome: tabWelcome, news: tabNews, landing: tabLanding, bugs: tabBugs })[TAB]);
    }
    const B = () => root.querySelector('#ad-body'), HA = () => root.querySelector('#adm-hact');
    // ⋯ menus float above everything (moved to the top of the page while open), so a table never grows a scrollbar for them.
    let MENU = null;
    // (each ⋯ keeps hold of its own list, so opening it again while it's still fading out just brings it back)
    const closeAdmMenus = () => { const m = MENU; if (!m) return; MENU = null; m.w.classList.remove('on'); const l = m.l; l.classList.add('closing'); l.classList.remove('on');
      clearTimeout(l._ct); l._ct = setTimeout(() => { l._ct = 0; l.classList.remove('closing', 'portal'); l.style.left = l.style.top = ''; l.querySelectorAll('.adm-ctxonly').forEach(x => x.remove()); if (m.w.isConnected) m.w.appendChild(l); else l.remove(); if (MENU_PENDING) { const f = MENU_PENDING; MENU_PENDING = null; f(); } }, PG_CALM ? 0 : 130); };
    // opens a row's ⋯ menu under its button, or at the pointer (right-click)
    const openAdmMenu = (w, at) => { const k = w.querySelector('.adm-kebab'), l = w._l || w.querySelector('.adm-mlist'); if (!k || !l) return; w._l = l;
      if (MENU) { const m = MENU; closeAdmMenus(); if (m.w === w) { clearTimeout(l._ct); l._ct = 0; } }
      clearTimeout(l._ct); l._ct = 0; l.classList.remove('closing'); l.querySelectorAll('.adm-ctxonly').forEach(x => x.remove());
      if (at && at.href) { const o = document.createElement('button'); o.className = 'adm-ctxonly'; o.innerHTML = ami('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18"/><path d="M12 13v4M10 15h4"/>') + 'Open in a new tab'; o.onclick = () => { closeAdmMenus(); window.open(at.href, '_blank', 'noopener'); }; l.prepend(o); }
      document.body.appendChild(l); l.classList.add('portal', 'on'); w.classList.add('on'); MENU = { w, l };
      const mw = l.offsetWidth, mh = l.offsetHeight;
      if (at) { l.style.left = Math.max(8, Math.min(at.x, innerWidth - mw - 8)) + 'px'; l.style.top = Math.max(8, at.y + mh > innerHeight - 8 ? at.y - mh : at.y) + 'px'; return; }
      const r = k.getBoundingClientRect();
      l.style.left = Math.max(8, Math.min(r.right - mw, innerWidth - mw - 8)) + 'px';
      l.style.top = (r.bottom + 4 + mh > innerHeight - 8 && r.top - 4 - mh > 8 ? r.top - 4 - mh : Math.min(r.bottom + 4, innerHeight - mh - 8)) + 'px'; };
    // the page a row stands for (characters and parties), for middle-click and "Open in a new tab"
    const rowHref = tr => { const w = tr && tr.querySelector(':scope > td .adm-mwrap'), l = w && (w._l || w.querySelector('.adm-mlist')), o = l && l.querySelector('[data-mi="open"][data-href]'); return o ? o.dataset.href : ''; };
    let MENU_PENDING = null, WIN_WAIT = 0; const whenMenusClosed = f => { if (MENU) MENU_PENDING = f; else if (document.querySelector('.hub-modal.on')) { clearTimeout(WIN_WAIT); WIN_WAIT = setTimeout(() => whenMenusClosed(f), 400); } else f(); }; // a window is open: redraw once it closes
    document.addEventListener('click', e => { if (!document.body.classList.contains('adminbody')) return; const k = e.target.closest && e.target.closest('.adm-kebab');
      if (!k) { if (MENU && !(e.target.closest && e.target.closest('.adm-mlist.portal') && !e.target.closest('[data-mi], .adm-ctxonly'))) closeAdmMenus(); return; }
      const w = k.parentElement; if (MENU && MENU.w === w && !MENU.at) return closeAdmMenus(); openAdmMenu(w); });
    // right-click a row for its menu (not in text boxes, where the usual copy and paste menu is more use)
    document.addEventListener('contextmenu', e => { if (!document.body.classList.contains('adminbody') || !e.target.closest) return;
      if (e.target.closest('.adm-mlist.portal')) return e.preventDefault();
      const tr = e.target.closest('.adm-t tbody tr'); if (!tr || e.target.closest('input, textarea, select, [contenteditable]')) return; const w = tr.querySelector(':scope > td .adm-mwrap'); if (!w) return;
      e.preventDefault(); openAdmMenu(w, { x: e.clientX, y: e.clientY, href: rowHref(tr) }); if (MENU) MENU.at = true; });
    // middle-click a character or party row (or its name) to open it in a new tab
    document.addEventListener('mousedown', e => { if (e.button === 1 && document.body.classList.contains('adminbody') && e.target.closest && e.target.closest('.adm-t tbody tr') && !e.target.closest('a[href]')) e.preventDefault(); });
    document.addEventListener('auxclick', e => { if (e.button !== 1 || !document.body.classList.contains('adminbody') || !e.target.closest || e.target.closest('a[href], .adm-mlist')) return;
      const tr = e.target.closest('.adm-t tbody tr'), h = rowHref(tr); if (!h) return; e.preventDefault(); window.open(h, '_blank', 'noopener'); });
    addEventListener('scroll', () => { if (MENU) closeAdmMenus(); }, { passive: true, capture: true }); addEventListener('resize', () => { if (MENU) closeAdmMenus(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && MENU) closeAdmMenus(); });

    // ----- characters as table rows -----
    const myAccess = c => isMine(c) ? 'own' : (c.editors || []).includes(EMAIL) ? 'edit' : (c.viewers || []).includes(EMAIL) ? 'view' : '';
    const ctable = (list, showOwner = true, empty = 'No characters yet.') => list.length ? `<div class="adm-tw"><table class="adm-t ch-t"><thead><tr><th>Character</th>${showOwner ? '<th>Owner</th>' : ''}<th>Shared with you</th><th>Updated</th><th>Created</th><th></th></tr></thead><tbody>${list.map(c => crow(c, showOwner)).join('')}</tbody></table></div>` : `<p class="adm-empty">${empty}</p>`;
    function crow(c, showOwner) { CH[c.id] = c; const a = myAccess(c);
      return `<tr><td><a class="adm-char" href="${esc(URLS.char(c))}">${pic(c)}<span><b>${esc(c.name || 'Unnamed character')}</b><small>${esc([c.race, c.cls].filter(Boolean).join(' · ') || 'New character')}</small></span></a></td>
        ${showOwner ? `<td>${c.owner === NOBODY ? '<span class="adm-tag">No owner</span>' : `<span class="adm-who">${ava(nameOf(c.owner || ''), c.owner)}<span>${esc(nameOf(c.owner || '') || '—')}</span></span>`}</td>` : ''}
        <td>${a === 'own' ? '<span class="adm-tag r-own">Yours</span>' : `<select class="adm-sel" data-me="${esc(c.id)}" aria-label="Shared with you"><option value="">Not shared</option><option value="view"${a === 'view' ? ' selected' : ''}>Can view</option><option value="edit"${a === 'edit' ? ' selected' : ''}>Can edit</option></select>`}</td>
        <td>${when(c.updatedAt)}</td><td>${when(c.createdAt)}</td>
        <td class="adm-act">${kebab([['open', 'Open', c.id, '', URLS.char(c)], ['share', 'Share…', c.id], ['give', c.owner === NOBODY ? 'Give to a player…' : 'Give to another player…', c.id]].concat(c.owner === NOBODY ? [] : [['unown', 'Remove its owner…', c.id]], [['del', 'Delete character…', c.id, 'danger']]))}</td></tr>`; }
    function wire(el, redo) {
      el.querySelectorAll('[data-me]').forEach(sl => sl.onchange = async () => { const c = CH[sl.dataset.me]; if (!c) return; const v = sl.value;
        const V = (c.viewers || []).filter(x => x !== EMAIL), E = (c.editors || []).filter(x => x !== EMAIL);
        try { await setAccess(c, v ? [...V, EMAIL] : V, v === 'edit' ? [...E, EMAIL] : E); toast(v ? (c.name || 'It') + ' is shared with you (' + (v === 'edit' ? 'can edit' : 'view only') + ').' : 'Stopped sharing ' + (c.name || 'it') + ' with you.'); }
        catch (x) { toast('Couldn\'t change it: ' + (x.message || x)); sl.value = myAccess(c) === 'own' ? '' : myAccess(c); } });
      el.querySelectorAll('[data-mi]').forEach(b => b.onclick = () => { const c = CH[b.dataset.id]; closeAdmMenus(); if (!c) return;
        ({ open: () => { pgGo(URLS.char(c)); }, share: () => shareChar(c, Object.assign(() => {}, { refresh: redo })), give: () => moveChar(c, redo), unown: () => unownChar(c, redo), del: () => deleteChar(c, redo, true) })[b.dataset.mi](); });
    }
    const docs = r => r.docs.map(d => Object.assign({ id: d.id }, d.data()));
    const failMsg = x => `<p class="adm-empty">Couldn't load this (${esc((x && (x.code || x.message)) || x)}).</p>`;
    const toolbar = (id, ph, val, count) => `<div class="adm-tool"><label class="adm-search">${svg('search', 16)}<input id="${id}" placeholder="${esc(ph)}" value="${esc(val)}" autocomplete="off"></label><span class="adm-count" id="${id}-n">${count || ''}</span></div>`;

    // --- New --- (redrawn by itself when accounts or characters change while it's open)
    let NEWT = null; const newSoon = () => { clearTimeout(NEWT); NEWT = setTimeout(() => { if (TAB === 'new' && !MENU) tabNew(); }, 1500); };
    async function tabNew() {
      const el = B();
      try {
        const [ur, cr] = await Promise.all([usersCol.where('createdAt', '>', CHECKED).orderBy('createdAt', 'desc').limit(50).get(), charsCol.where('createdAt', '>', CHECKED).orderBy('createdAt', 'desc').limit(100).get()]);
        const us = docs(ur); us.forEach(u => remember(u.id, u));
        const fresh = new Set(us.map(u => u.id)), byUser = {};
        await Promise.all(us.map(async u => { byUser[u.id] = docs(await charsCol.where('owner', '==', u.id).limit(50).get()); }));
        const others = docs(cr).filter(c => !fresh.has(c.owner)); await needNames(others.map(c => c.owner));
        const n = us.length + others.length; if (NEWN !== n) { NEWN = n; const t = root.querySelector('[data-tab="new"]'); if (t) { const bd = t.querySelector('.adm-badge'); if (n && !bd) t.insertAdjacentHTML('beforeend', `<b class="adm-badge">${n}</b>`); else if (bd) n ? (bd.textContent = n) : bd.remove(); } }
        HA().innerHTML = n ? '<button class="adm-btn primary" id="ad-seen">Mark as read</button>' : '';
        const nchars = us.reduce((a, u) => a + byUser[u.id].length, 0) + others.length;
        el.innerHTML = `<div class="adm-stats"><div class="adm-stat"><small>New accounts</small><b>${us.length}${us.length === 50 ? '+' : ''}</b></div><div class="adm-stat"><small>New characters</small><b>${nchars}</b></div></div>
          <h2 class="adm-h2">New accounts</h2>
          ${us.length ? `<div class="adm-tw"><table class="adm-t"><thead><tr><th>Name</th><th>Email</th><th>Joined</th><th>Characters</th></tr></thead><tbody>${us.map(u => `<tr><td><span class="adm-who">${ava(u.name, u.id)}<b>${esc(u.name || u.id)}</b></span></td><td class="adm-mail">${esc(u.id)}</td><td>${esc(ago(u.createdAt))}</td><td>${byUser[u.id].length}</td></tr>
            ${byUser[u.id].length ? `<tr class="adm-subrow"><td colspan="4">${ctable(byUser[u.id], false)}</td></tr>` : ''}`).join('')}</tbody></table></div>` : '<p class="adm-empty">No new accounts.</p>'}
          <h2 class="adm-h2">New characters from existing players</h2>${ctable(others, true, 'None.')}`;
        wire(el, tabNew);
        const sb = HA().querySelector('#ad-seen'); if (sb) sb.onclick = async () => { const t = Date.now(); try { await UREF.update({ checkedAt: t }); CHECKED = t; NEWN = 0; toast('Marked as read.'); frame(); } catch (x) { toast('Couldn\'t save that: ' + (x.message || x)); } };
      } catch (x) { el.innerHTML = failMsg(x); }
    }

    // --- Users: everyone, live (a new sign-up or someone coming online shows up without a refresh) ---
    let UQ = '', UROWS = [], ULIVE = null, UOPEN = new Set(); const UF = UF0, UCH = {};
    const ONLINE = 4 * 60000, isOn = u => u.seenAt && Date.now() - u.seenAt < ONLINE;
    // Online people keep their places: whoever comes online joins the bottom of the online group, and only moves again
    // after going offline and coming back.
    const ONR = window.PG_ONRANK || (window.PG_ONRANK = { n: 0, r: {} });
    const onRank = u => { if (!isOn(u)) { delete ONR.r[u.id]; return 0; } if (ONR.r[u.id] == null) ONR.r[u.id] = ++ONR.n; return ONR.r[u.id]; };
    // Filter dropdowns: a pill ("Role", or "Role: Admins ×" once set) that opens a panel with a search box (for long
    // lists), a checklist and "Clear selection". The real <select> stays hidden underneath and gets the changes, so each
    // filter's own handler works as before. o.multi: pick several. Options are [value, label]: '' is "no filter" (not
    // listed), 'g:Name' starts a group, and o.solo values can't be picked along with the others.
    const DD_X = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg>';
    const DD_V = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
    const DD_CB = on => `<span class="au-cb${on ? ' on' : ''}" aria-hidden="true">${on ? '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' : ''}</span>`;
    const fsel = (id, label, opts, val, o = {}) => { const vals = (Array.isArray(val) ? val : [val]).filter(v => v !== '' && v != null);
      return `<div class="adm-fsel au-pw dd${vals.length ? ' on' : ''}"><button type="button" class="dd-b" aria-haspopup="listbox" aria-expanded="false"><span class="dd-l">${label}</span></button><select id="${id}" hidden${o.multi ? ' multiple' : ''} data-label="${label}">${o.multi ? '' : `<option value=""${vals.length ? '' : ' selected'}></option>`}${opts.filter(([v]) => v !== '').map(([v, t]) => `<option value="${v}"${String(v).startsWith('g:') ? ' data-g disabled' : ''}${(o.solo || []).includes(v) ? ' data-solo' : ''}${vals.includes(v) ? ' selected' : ''}>${t}</option>`).join('')}</select></div>`; };
    // Long lists draw the first rows only (a table of a thousand rows makes every filter click stall), with a button for more.
    const SHOWN = {}, capR = (k, rows) => rows.slice(0, SHOWN[k] || 150), moreR = (k, rows) => rows.length > (SHOWN[k] || 150) ? `<button class="adm-btn adm-more" data-more="${k}">Show more <span class="adm-dim">(${(rows.length - (SHOWN[k] || 150)).toLocaleString()} left)</span></button>` : '';
    root.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-more]'); if (!b) return; const k = b.dataset.more; SHOWN[k] = (SHOWN[k] || 150) + 300; ({ au: () => paintAudit(), us: () => paintUsers(), ch: () => paintChars(), pt: () => window.__admPaintParties && window.__admPaintParties() })[k](); });
    const ddVals = sl => [...sl.options].filter(x => x.selected && x.dataset.g == null && x.value !== '').map(x => x.value);
    const ddPill = w => { const sl = w.querySelector('select'), b = w.querySelector('.dd-b'); if (!sl || !b) return; /* (only the filter menus: other things can carry the class too) */ const on = [...sl.options].filter(x => x.selected && x.dataset.g == null && x.value !== '');
      w.classList.toggle('on', !!on.length);
      b.innerHTML = `<span class="dd-l">${esc(sl.dataset.label)}${on.length ? ':' : ''}</span>${on.length ? `<b>${esc(on[0].textContent.trim())}${on.length > 1 ? ` +${on.length - 1}` : ''}</b><span class="dd-x" role="button" aria-label="Clear ${esc(sl.dataset.label)}" title="Clear">${DD_X}</span>` : `<span class="dd-c">${DD_V}</span>`}`; };
    const ddFire = sl => { Object.keys(SHOWN).forEach(k => delete SHOWN[k]); sl.dispatchEvent(new Event('change')); };
    function ddClose() { document.querySelectorAll('.adm-filters.dd-up').forEach(x => x.classList.remove('dd-up')); document.querySelectorAll('.dd .au-pop').forEach(p => { const w = p.closest('.dd'); p.remove(); if (w) { w.classList.remove('open'); w.querySelector('.dd-b').setAttribute('aria-expanded', 'false'); } }); }
    function ddOpen(w) { ddClose(); const sl = w.querySelector('select'), multi = sl.multiple, opts = [...sl.options].filter(x => x.value !== ''), items = opts.filter(x => x.dataset.g == null);
      const pop = document.createElement('div'); pop.className = 'au-pop dd-pop'; pop.setAttribute('role', 'listbox'); if (multi) pop.setAttribute('aria-multiselectable', 'true');
      pop.innerHTML = `${items.length > 6 ? `<div class="au-psearch"><input placeholder="Search" autocomplete="off" aria-label="Search ${esc(sl.dataset.label)}">${svg('search', 15)}</div>` : ''}<div class="au-opts"></div><div class="au-pfoot"><button class="au-plink" data-x>Clear selection</button><span class="adm-dim"></span></div>`;
      w.appendChild(pop); w.classList.add('open'); { const fl = w.closest('.adm-filters'); if (fl) fl.classList.add('dd-up'); } w.querySelector('.dd-b').setAttribute('aria-expanded', 'true');
      { const pr = pop.getBoundingClientRect(), wr = w.getBoundingClientRect(), vw = document.documentElement.clientWidth, mg = 8; // (keep it on the screen: slid left or right as needed, still hanging from its pill)
        let x = 0; if (pr.right > vw - mg) x = vw - mg - pr.right; if (pr.left + x < mg) x = mg - pr.left; if (x) pop.style.left = (pr.left + x - wr.left) + 'px'; }

      const list = pop.querySelector('.au-opts'), inp = pop.querySelector('input'), cnt = pop.querySelector('.au-pfoot .adm-dim'), clr = pop.querySelector('[data-x]');
      const groupOf = g => { const r = []; for (let i = opts.indexOf(g) + 1; i < opts.length && opts[i].dataset.g == null; i++) r.push(opts[i]); return r; };
      const headOf = x => { for (let i = opts.indexOf(x) - 1; i >= 0; i--) if (opts[i].dataset.g != null) return opts[i]; return null; };
      const changed = () => { ddPill(w); ddFire(sl); draw(); };
      const draw = () => { const f = inp ? inp.value.trim().toLowerCase() : '', has = x => x && x.textContent.toLowerCase().includes(f), hit = x => !f || has(x) || has(headOf(x)); let html = '', shown = 0;
        opts.forEach((x, i) => { if (x.dataset.g != null) { if (!groupOf(x).some(hit)) return; const all = groupOf(x).every(k => k.selected);
            html += `<div class="au-pg"><span>${esc(x.textContent.trim())}</span>${multi ? `<button class="au-plink" data-grp="${i}">${all ? 'None' : 'All'}</button>` : ''}</div>`; return; }
          if (!hit(x)) return; shown++; html += `<button class="au-opt${x.dataset.solo != null ? ' dd-solo' : ''}" role="option" aria-selected="${x.selected}" data-i="${i}">${DD_CB(x.selected)}<span class="au-ot"><span>${esc(x.textContent.trim())}</span></span></button>`; });
        list.innerHTML = html || `<p class="au-none">Nothing matches “${esc(inp ? inp.value : '')}”.</p>`;
        cnt.textContent = shown + ' of ' + items.length; clr.disabled = !ddVals(sl).length;
        list.querySelectorAll('[data-i]').forEach(b => b.onclick = e => { e.stopPropagation(); const x = opts[+b.dataset.i];
          if (!multi) { const was = x.selected; opts.forEach(y => { y.selected = false; }); x.selected = !was; ddPill(w); ddClose(); ddFire(sl); w.querySelector('.dd-b').focus(); return; }
          x.selected = !x.selected; if (x.selected) opts.forEach(y => { if (y !== x && (x.dataset.solo != null || y.dataset.solo != null)) y.selected = false; }); changed(); });
        list.querySelectorAll('[data-grp]').forEach(b => b.onclick = e => { e.stopPropagation(); const kids = groupOf(opts[+b.dataset.grp]), all = kids.every(k => k.selected); kids.forEach(k => { k.selected = !all; }); if (!all) opts.forEach(y => { if (y.dataset.solo != null) y.selected = false; }); changed(); }); };
      clr.onclick = e => { e.stopPropagation(); opts.forEach(y => { y.selected = false; }); changed(); if (!multi) ddClose(); };
      if (inp) { inp.oninput = draw; if (!TOUCH) inp.focus(); }
      pop.addEventListener('click', e => e.stopPropagation()); draw();
      { const pill = document.getElementById('pgpill'), pb = pill && pill.getClientRects().length ? pill.getBoundingClientRect().top : innerHeight, floor = Math.min(innerHeight, pb) - 12; // (above the floating page switcher on phones)
        const pr = pop.getBoundingClientRect(), room = floor - pr.top; if (room < pr.height) { if (room >= 220) pop.style.setProperty('max-height', room + 'px', 'important'); else { pop.style.setProperty('max-height', Math.min(pr.height, innerHeight * .6) + 'px', 'important'); const b = pop.getBoundingClientRect().bottom; if (b > floor) scrollBy({ top: b - floor, behavior: 'smooth' }); } } } }  /* (fits on the screen below its pill) */
    // (each pill gets its look as it lands on the page)
    new MutationObserver(() => root.querySelectorAll('.dd:not([data-p])').forEach(w => { w.dataset.p = 1; ddPill(w); })).observe(root, { childList: true, subtree: true });
    root.addEventListener('click', e => { const w = e.target.closest && e.target.closest('.dd'); if (!w || e.target.closest('.au-pop')) return;
      if (e.target.closest('.dd-x')) { e.stopPropagation(); const sl = w.querySelector('select'); [...sl.options].forEach(y => { y.selected = false; }); ddClose(); ddPill(w); ddFire(sl); return; }
      if (e.target.closest('.dd-b')) { e.stopPropagation(); if (w.querySelector('.au-pop')) ddClose(); else ddOpen(w); } });
    document.addEventListener('click', e => { if (!e.target.closest || !e.target.closest('.dd')) ddClose(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.querySelector('.dd .au-pop')) { const w = document.querySelector('.dd.open'); ddClose(); if (w) w.querySelector('.dd-b').focus(); } });
    async function tabUsers() {
      const el = B(); HA().innerHTML = '';
      el.innerHTML = `<div class="adm-filters">${toolbar('ad-uq', 'Search by name or email', UQ)}<div class="adm-fsels">
          ${fsel('uf-role', 'Role', [['', 'Anyone'], ['owner', 'Owner'], ['admin', 'Admins'], ['member', 'Members'], ['blocked', 'Blocked']], UF.role)}
          ${fsel('uf-act', 'Active', [['', 'Any time'], ['on', 'Online'], ['1', 'Today'], ['7', 'This week'], ['30', 'This month'], ['old', 'Not in 30+ days']], UF.act)}
          ${fsel('uf-join', 'Joined', [['', 'Any time'], ['7', 'Past week'], ['30', 'Past month']], UF.joined)}
          ${fsel('uf-ext', 'Extension', [['yes', 'Installed'], ['no', 'Not installed']], UF.ext)}
          ${fsel('uf-app', 'Home screen', [['yes', 'Added'], ['no', 'Not added']], UF.app)}</div></div><div id="ad-ul"><div class="sk-auto" data-k="adm-users-t"></div></div>`;
      const q = el.querySelector('#ad-uq'); let t = null; q.oninput = () => { clearTimeout(t); t = setTimeout(() => { UQ = q.value; paintUsers(); }, 150); }; if (!UQ && !TOUCH) q.focus();
      [['uf-role', 'role'], ['uf-act', 'act'], ['uf-join', 'joined'], ['uf-ext', 'ext'], ['uf-app', 'app']].forEach(([id, k]) => { const sl = el.querySelector('#' + id); sl.onchange = () => { UF[k] = sl.value; paintUsers(); }; });
      if (!ULIVE) ULIVE = usersCol.limit(1000).onSnapshot(qs => { UROWS = docs(qs); UROWS.forEach(u => { US[u.id] = u; remember(u.id, u); }); if (APEOPLE) APEOPLE = UROWS.slice().sort((a, b) => (a.name || a.id).localeCompare(b.name || b.id));
        if (TAB === 'users') paintUsers(); if (TAB === 'new' && qs.docChanges().some(ch => ch.type !== 'modified')) newSoon(); }, x => { const l = B().querySelector('#ad-ul'); if (l) l.innerHTML = failMsg(x); });
      else paintUsers();
    }
    setInterval(() => { if (TAB === 'users' && !document.hidden) paintUsers(); }, 30000); // "Online now" comes and goes with time too
    const roleKey = u => u.banned ? 'blocked' : ownerEm(u.id) ? 'owner' : ADMINS.includes(u.id) ? 'admin' : 'member';
    function paintUsers() { if (window.pgReady && (typeof UROWS === 'undefined' || UROWS.length || AROWS.length)) setTimeout(window.pgReady, 60);
      const l = B() && B().querySelector('#ad-ul'); if (!l) return; if (MENU || document.querySelector('.hub-modal.on')) return whenMenusClosed(paintUsers);
      const q = UQ.trim().toLowerCase(), now = Date.now(), dayN = n => now - n * 864e5;
      UROWS.forEach(u => { if (!isOn(u)) delete ONR.r[u.id]; });
      UROWS.filter(u => isOn(u) && ONR.r[u.id] == null).sort((a, b) => ONR.n ? (a.seenAt || 0) - (b.seenAt || 0) : String(a.name || a.id).localeCompare(String(b.name || b.id))).forEach(u => { ONR.r[u.id] = ++ONR.n; });
      const rows = UROWS.filter(u => (!q || (String(u.name || '') + ' ' + u.id).toLowerCase().includes(q))
          && (!UF.role || roleKey(u) === UF.role || (UF.role === 'admin' && roleKey(u) === 'owner'))
          && (!UF.act || (UF.act === 'on' ? isOn(u) : UF.act === 'old' ? !(u.seenAt > dayN(30)) : u.seenAt > dayN(Number(UF.act))))
          && (!UF.joined || u.createdAt > dayN(Number(UF.joined)))
          && (!UF.ext || (UF.ext === 'yes') === !!u.ext)
          && (!UF.app || (UF.app === 'yes') === !!(u.pwaPhone || u.pwaPc)))
        .sort((a, b) => (isOn(b) - isOn(a)) || (isOn(a) ? onRank(a) - onRank(b) : ((b.seenAt || 0) - (a.seenAt || 0))) || String(a.name || a.id).localeCompare(String(b.name || b.id)));
      const cnt = B().querySelector('#ad-uq-n'); if (cnt) cnt.textContent = rows.length + ' of ' + UROWS.length + ' user' + (UROWS.length === 1 ? '' : 's') + (UROWS.filter(isOn).length ? ' · ' + UROWS.filter(isOn).length + ' online' : '');
      // Which kind of device they're on: a computer, a phone, or both at once (each beats its own time).
      const IC_PC = '<svg class="adm-dev" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="1.6"/><path d="M8 20h8M12 16v4"/></svg>';
      const IC_PH = '<svg class="adm-dev" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="7" y="2.5" width="10" height="19" rx="2.2"/><path d="M11 18.5h2"/></svg>';
      const devs = u => { const now = Date.now(), pc = u.seenPc && now - u.seenPc < ONLINE, ph = u.seenPhone && now - u.seenPhone < ONLINE; return pc || ph ? [pc && [IC_PC, 'a computer'], ph && [IC_PH, 'a phone or tablet']].filter(Boolean) : null; };
      const devHTML = u => { const d = devs(u); return d ? `<span class="adm-devs">${d.map(x => x[0]).join('')}</span>` : ''; }, devTxt = u => { const d = devs(u); return d ? ' On ' + d.map(x => x[1]).join(' and ') + '.' : ''; };
      const seen = u => isOn(u) ? (u.seenFg && Date.now() - u.seenFg > ONLINE ? `<span class="adm-online bg" title="Idle: has Adventurer’s Tome open in a tab, but hasn’t had it on screen for a few minutes (another tab or app is in front, or the window is minimised). After 15 minutes like this they show as offline.${devTxt(u)}"><i></i><b>Idle</b>${devHTML(u)}</span>` : `<span class="adm-online" title="Has Adventurer’s Tome open and on screen right now.${devTxt(u)}"><i></i><b>Online</b>${devHTML(u)}</span>`) : u.seenAt ? esc(ago(u.seenAt)) : '<span class="adm-dim">—</span>';
      // Home screen: they've opened the site from an icon on their home screen (it can't be told until they open it that way)
      const appCell = u => { const ph = Number(u.pwaPhone) || 0, pc = Number(u.pwaPc) || 0; if (!ph && !pc) return '<span class="adm-dim">—</span>';
        const where = ph && pc ? 'mobile + computer' : ph ? 'mobile' : 'computer', last = Math.max(ph, pc);
        return `<span class="adm-tag app-on" title="${ph ? 'Opened from the icon on their phone or tablet’s home screen' : ''}${ph && pc ? '; ' : ''}${pc ? 'Installed as an app on a computer (Chrome or Edge “Install app”) and opened from it' : ''} — last ${esc(ago(last))}">Added · ${esc(where)}</span>`; };
      const extCell = u => (u.ext ? `<span class="adm-tag ext-on${u.extInst === 'development' || u.extInst === 'two copies' ? ' ext-dev' : ''}" title="Roll20 companion extension seen ${esc(ago(u.extAt || 0))}${u.extInst === 'development' ? ' — a developer copy (loaded by hand)' : u.extInst === 'normal' ? ' — from the store' : u.extInst === 'two copies' ? ' — the store version, plus an old hand-loaded copy that still answers (rolls can post twice)' : ''}">Installed${/^[\d.]+$/.test(u.ext) ? ' · v' + esc(u.ext) : ''}${u.extInst === 'development' ? ' · dev' : u.extInst === 'two copies' ? ' · + old copy' : ''}</span>` : '<span class="adm-dim">—</span>') + (u.extNag ? ' <span class="adm-tag ext-nag" title="Asked to switch to the store version">Prompt on</span>' : '');
      l.innerHTML = rows.length ? `<div class="adm-tw"><table class="adm-t us-t"><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Joined</th><th>Last active</th><th>Extension</th><th>Home screen</th><th></th><th></th></tr></thead><tbody>${capR('us', rows).map(u => { const [rl, rc] = u.banned ? ['Blocked', 'r-blk'] : roleOf(u.id), open = UOPEN.has(u.id);
          return `<tr data-u="${esc(u.id)}"><td><span class="adm-who">${ava(u.name, u.id)}<span class="us-nm"><b>${esc(u.name || '—')}</b><small class="us-em">${esc(u.id)}</small></span></span></td><td class="adm-mail" title="${esc(u.id)}">${esc(u.id)}</td><td><span class="adm-tag ${rc}">${rl}</span></td><td>${when(u.createdAt)}</td><td>${seen(u)}</td><td>${extCell(u)}</td><td class="us-app">${appCell(u)}</td>
            <td><button class="adm-btn sm" data-uc="${esc(u.id)}">Characters ${open ? '▾' : '▸'}</button></td><td class="adm-act">${kebab(userMenu(u))}</td></tr>
            <tr class="adm-subrow" data-sub="${esc(u.id)}"${open ? '' : ' hidden'}><td colspan="9"></td></tr>`; }).join('')}</tbody></table></div>${moreR('us', rows)}`
        : `<p class="adm-empty">${UROWS.length ? 'Nobody matches these filters.' : 'No accounts yet.'}</p>`;
      const fill = async (em, cell, fresh) => { const show = cs => { cell.innerHTML = ctable(cs, false) + `<button class="adm-btn sm" data-newfor="${esc(em)}">＋ New character for ${esc(nameOf(em))}</button>`; wire(cell, () => fill(em, cell, true)); };
        if (UCH[em] && !fresh) return show(UCH[em]); cell.innerHTML = '<div class="sk-auto" data-k="adm-chars-t" data-n="2"></div>';
        try { UCH[em] = docs(await charsCol.where('owner', '==', em).limit(100).get()).sort((x, y) => (y.updatedAt || 0) - (x.updatedAt || 0)); if (cell.isConnected) show(UCH[em]); } catch (x) { cell.innerHTML = failMsg(x); } };
      l.querySelectorAll('tr.adm-subrow:not([hidden])').forEach(sub => fill(sub.dataset.sub, sub.firstElementChild));
      l.querySelectorAll('[data-uc]').forEach(b => b.onclick = () => { const em = b.dataset.uc, sub = l.querySelector(`[data-sub="${CSS.escape(em)}"]`); if (!sub) return;
        if (UOPEN.has(em)) { UOPEN.delete(em); sub.hidden = true; b.textContent = 'Characters ▸'; return; } UOPEN.add(em); sub.hidden = false; b.textContent = 'Characters ▾'; fill(em, sub.firstElementChild, true); });
      l.querySelectorAll('[data-mi]').forEach(b => b.onclick = () => userMenuDo(b));
    }
    const tabUsersList = () => paintUsers();
    // --- Managing someone's account: picture, sign out everywhere, block, delete ---
    const ask = (title, text, okLabel, danger, confirmText) => new Promise(res => {
      modal.innerHTML = `<div class="hub-card"><h2>${title}</h2><p class="hub-hint">${text}</p>${confirmText ? `<label class="del-l">Type <b>${esc(confirmText)}</b> to confirm<input id="ak-q" class="ad-search" autocomplete="off" spellcheck="false"></label>` : ''}
        <div class="row"><button class="btn ghost" id="ak-x">Cancel</button><button class="btn ${danger ? 'red' : 'gold'}" id="ak-ok"${confirmText ? ' disabled' : ''}>${okLabel}</button></div></div>`;
      modal.classList.add('on'); const ok = modal.querySelector('#ak-ok'), q = modal.querySelector('#ak-q');
      if (q) { q.oninput = () => { ok.disabled = q.value.trim().toLowerCase() !== confirmText.toLowerCase(); }; q.focus(); }
      modal.querySelector('#ak-x').onclick = () => { close(); res(null); }; ok.onclick = () => { const extra = {}; modal.querySelectorAll('input[type=checkbox]').forEach(c => { extra[c.id] = c.checked; }); close(); res(extra); }; });
    // declining a bug report / request: an optional reason that its sender sees in their note
    const askReason = x => new Promise(res => {
      modal.innerHTML = `<div class="hub-card"><h2>Won’t do this?</h2><p class="hub-hint"><b>${esc(x.sum || '')}</b><br>${esc(x.byName || x.by || 'They')} will get a note saying it won’t be done. Add a reason if you want them to know why.</p>
        <textarea id="ak-why" class="ad-search" rows="4" maxlength="500" placeholder="Reason (optional), e.g. That’s how the rules work in 2024"></textarea>
        <div class="row"><button class="btn ghost" id="ak-x">Cancel</button><button class="btn red" id="ak-ok">Won’t do</button></div></div>`;
      modal.classList.add('on'); const t = modal.querySelector('#ak-why'); setTimeout(() => t.focus(), 30);
      modal.querySelector('#ak-x').onclick = () => { close(); res(null); }; modal.querySelector('#ak-ok').onclick = () => { const v = t.value.trim().slice(0, 500); close(); res(v); }; });
    const wipeChar = async c => { const s0 = await sheets.doc(c.id).get().catch(() => null); const n = Number(s0 && s0.exists && s0.data().n) || 1;
      for (const pth of new Set([c.path, ...(c.paths || [])])) if (pth && !pth.includes('/')) await fs.collection('slugs').doc(pth).delete().catch(() => {});
      for (let k = 1; k < n; k++) await sheets.doc(c.id + '_p' + k).delete().catch(() => {});
      if (s0 && s0.exists) await sheets.doc(c.id).delete().catch(() => {}); await charsCol.doc(c.id).delete().catch(() => {}); };
    // --- Someone's settings, seen as they see them on one of their devices, and changed for them ---
    // Each device keeps what its Settings showed for each of their characters (users/<email>/devs, written by the sheet):
    // live while it's open there, as it was left once it's closed. Changes go to that device's "cmds" list; an open
    // sheet puts them in straight away, a closed one the next time it's opened on that device. They aren't told.
    async function editSettings(em) { const nm = nameOf(em);
      modal.innerHTML = `<div class="hub-card es-card"><h2>${esc(nm)}’s settings</h2><div class="es-l"><div class="sk-auto" data-k="adm-chars-t" data-n="2"></div></div><div class="row"><button class="btn ghost" id="es-x">Close</button></div></div>`;
      modal.classList.add('on'); modal.querySelector('#es-x').onclick = close; const box = modal.querySelector('.es-l');
      let cs = [], ds = []; try { [cs, ds] = await Promise.all([charsCol.where('owner', '==', em).limit(100).get().then(docs), usersCol.doc(em).collection('devs').get().then(q => q.docs.map(d => Object.assign({ id: d.id, ref: d.ref }, d.data())))]); }
      catch (x) { box.innerHTML = failMsg(x); return; }
      if (!box.isConnected) return; const live = d => d.open && Date.now() - (Number(d.at) || 0) < 9e4;
      const KIND = { phone: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="7" y="2.5" width="10" height="19" rx="2.2"/><path d="M11 18.5h2"/></svg>', tablet: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="2.5" width="16" height="19" rx="2.2"/><path d="M11 18.5h2"/></svg>', computer: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="1.6"/><path d="M8 20h8M12 16v4"/></svg>' };
      const byC = {}; ds.forEach(d => { (byC[d.c] = byC[d.c] || []).push(d); }); Object.keys(byC).forEach(id => { if (!cs.some(c => c.id === id)) cs.push({ id, name: byC[id][0].cn }); }); // (one that isn't in this group's list)
      Object.values(byC).forEach(l => l.sort((a, b) => live(b) - live(a) || (Number(b.at) || 0) - (Number(a.at) || 0)));
      cs.sort((a, b) => ((byC[b.id] || []).some(live) - (byC[a.id] || []).some(live)) || (Math.max(0, ...(byC[b.id] || []).map(d => Number(d.at) || 0)) - Math.max(0, ...(byC[a.id] || []).map(d => Number(d.at) || 0))) || (b.updatedAt || 0) - (a.updatedAt || 0));
      const PEND = {}; await Promise.all(cs.filter(c => !(byC[c.id] || []).length).map(c => usersCol.doc(em).collection('devs').doc('first_' + c.id).collection('cmds').get().then(q => { PEND[c.id] = q.size; }).catch(() => {})));
      if (!box.isConnected) return;
      box.innerHTML = cs.length ? cs.map(c => { const l = byC[c.id] || [];
        return `<div class="es-c"><div class="es-cn"><b>${esc(c.name || 'Unnamed character')}</b><small>${esc([c.race, c.cls].filter(Boolean).join(' · '))}${c.level ? ' · level ' + esc(c.level) : ''}</small></div>
          <div class="es-ds">${l.length ? l.map(d => `<button class="es-d${live(d) ? ' on' : ''}" data-dv="${esc(d.id)}">${KIND[d.kind] || KIND.computer}<span><b>${esc(devName(d))}</b><small>${live(d) ? '<i></i>Open now · live' : 'Last open ' + esc(ago(Number(d.at) || 0))}</small></span><span class="es-go">Edit</span></button>`).join('')
            : `<button class="es-d first" data-first="${esc(c.id)}"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/></svg><span><b>Its first opening</b><small>${PEND[c.id] ? PEND[c.id] + ' change' + (PEND[c.id] === 1 ? '' : 's') + ' waiting · ' : ''}Not opened yet: set what they’ll see the first time</small></span><span class="es-go">Edit</span></button>`}</div></div>`; }).join('')
        : '<p class="adm-empty">No characters.</p>';
      box.querySelectorAll('[data-first]').forEach(b => b.onclick = async () => { const c = cs.find(x => x.id === b.dataset.first); if (!c) return; b.disabled = true;
        const ref = usersCol.doc(em).collection('devs').doc('first_' + c.id); let pending = []; try { pending = (await ref.collection('cmds').orderBy('at').get()).docs.map(x => x.data()); } catch (e) {}
        close(); asView(em, c, { id: 'first_' + c.id, ref, c: c.id, cn: c.name, snap: '{}', dev: 'its first opening', first: true }, pending); });
      box.querySelectorAll('[data-dv]').forEach(b => b.onclick = () => { const d = ds.find(x => x.id === b.dataset.dv), c = cs.find(x => x.id === d.c); close(); asView(em, c || { id: d.c, name: d.cn }, d); }); }
    const devName = d => String((d && d.dev) || 'a device').replace(/^(\w+) on an? /, '$1 on ');
    // Their settings for one character on one device, as a Settings window over this page (the window is that device's
    // sheet in a see-through frame, so every option, value and phone-only setting is theirs). Changes go to the device:
    // straight away if it's open there, otherwise the next time it opens. Closing the window closes it.
    function asView(em, c, d, pending) { const nm = nameOf(em), cn = c.name || d.cn || 'their character'; let snap = {}; try { snap = JSON.parse(d.snap || '{}') || {}; } catch (e) {}
      const v = document.createElement('div'); v.className = 'asv simple'; v.setAttribute('role', 'dialog'); v.setAttribute('aria-label', cn + '’s Settings');
      v.innerHTML = `<div class="asv-wait"><span></span></div><iframe title="${esc(cn)}’s Settings" allowtransparency="true"></iframe>`;
      document.body.appendChild(v); const fr = v.querySelector('iframe'); fr.style.colorScheme = getComputedStyle(document.documentElement).colorScheme || 'normal';
      fr.onload = () => setTimeout(() => v.classList.add('ready'), 250);
      // what was changed goes in the activity log (only admins see it), a few seconds after the last change
      let LOG = [], logT = null; const flushLog = () => { clearTimeout(logT); logT = null; if (!LOG.length) return; const k = [...new Set(LOG)]; LOG = [];
        pgLog('user_settings', { target: em, tName: nm, detail: cn + ' on ' + (d.dev || 'a device') + ': ' + k.slice(0, 20).join(', ') + (k.length > 20 ? ', …' : '') }); };
      const cmds = d.ref.collection('cmds');
      window.PG_AS = { snap, simple: true, pending: pending || [], close: () => shut(),
        send: m => { m = JSON.parse(JSON.stringify(m || {})); /* (made in the frame: copied into this page's own objects, or the database turns it down) */ const o = { at: Date.now(), by: EMAIL }; if (m.set && Object.keys(m.set).length) o.set = m.set; if (m.del && m.del.length) o.del = m.del; if (m.ls) o.ls = m.ls; if (!o.set && !o.del && !o.ls) return;
          cmds.add(o).catch(x => toast('Couldn’t change that: ' + (x && x.code === 'permission-denied' ? 'the new database rules need publishing' : (x && x.message) || x)));
          LOG.push(...Object.keys(o.set || {}), ...(o.del || []), ...Object.keys(o.ls || {}).map(() => 'tab bar position')); clearTimeout(logT); logT = setTimeout(flushLog, 4000); } };
      const un = d.first ? () => {} : d.ref.onSnapshot(s => { if (!s.exists) return; const n = s.data(); Object.assign(d, n); let sn = null; try { sn = JSON.parse(n.snap || '{}'); } catch (e) {}
        if (sn && n.snap !== JSON.stringify(window.PG_AS.snap)) { window.PG_AS.snap = sn; try { fr.contentWindow.pgAsSnap && fr.contentWindow.pgAsSnap(sn); } catch (e) {} } }, () => {});
      const key = e => { if (e.key === 'Escape') shut(); }; document.addEventListener('keydown', key);
      let gone = false; function shut() { if (gone) return; gone = true; flushLog(); un(); document.removeEventListener('keydown', key); v.classList.add('out'); setTimeout(() => { v.remove(); if (!document.querySelector('.asv')) delete window.PG_AS; }, 180); }
      v.addEventListener('click', e => { if (e.target === v) shut(); });
      fr.src = (PRETTY ? '/c/' + encodeURIComponent(c.id) : LEG + '?c=' + encodeURIComponent(c.id)) + (PRETTY ? '?' : '&') + 'pgas=1';
      pgLog('user_settings_view', { target: em, tName: nm, detail: cn + ' on ' + (d.dev || 'a device') }); }
    // a user's ⋯ menu (Users table, and right-clicking someone in the audit log)
    function userMenu(u) { return [['editset', 'Edit their settings…', u.id], ['msg', 'Send a message…', u.id], ['welcome', 'Show welcome message again', u.id], ['renotice', 'Show the notice again', u.id], ['hidewel', 'Mark the welcome message seen', u.id], ['hidenotice', 'Mark the current notice seen', u.id], ['quiet', QUIET.has(u.id) ? 'Count in notice numbers' : 'Leave out of notice numbers', u.id], ['reload', 'Refresh their page', u.id], u.extNag ? ['extnagoff', 'Stop the extension switch prompt', u.id] : ['extnag', 'Ask them to switch to the store extension', u.id], ...((u.pwaPhone || u.pwaPc) ? [['appclear', 'Clear Home screen', u.id]] : []), ['rename', 'Rename…', u.id], ['pic', 'Change picture…', u.id], ['newfor', 'New character for them', u.id]].concat(IS_OWNER && !ownerEm(u.id) ? [ADMINS.includes(u.id) ? ['unadmin', 'Remove admin', u.id] : ['mkadmin', 'Make admin', u.id]] : [], ownerEm(u.id) || u.id === EMAIL ? [] : [['signout', 'Sign out everywhere', u.id]].concat(u.banned ? [['unblock', 'Unblock', u.id]] : [], [['delacct', 'Delete account…', u.id, 'danger']])); }
    async function userMenuDo(b) { const em = b.dataset.id; closeAdmMenus();
        if (b.dataset.mi === 'mkadmin' || b.dataset.mi === 'unadmin') { const add = b.dataset.mi === 'mkadmin', cfg = fs.collection('config').doc('admins');
          if (add && !await ask('Make ' + esc(nameOf(em)) + ' an admin?', 'They’ll be able to open and change every character, manage users and see the audit log.', 'Make admin')) return;
          cfg.set({ emails: add ? FV.arrayUnion(em) : FV.arrayRemove(em) }, { merge: true }).then(() => { ADMINS = add ? [...new Set(ADMINS.concat(em))] : ADMINS.filter(x => x !== em); toast(nameOf(em) + (add ? ' is now an admin.' : ' is no longer an admin.')); pgLog(add ? 'admin_add' : 'admin_remove', { target: em, tName: nameOf(em) }); paintUsers(); }, x => toast('Couldn’t change that: ' + (x.message || x))); return; }
        if (b.dataset.mi === 'newfor') pgGo(URLS.newChar(G, em, nameOf(em))); else if (b.dataset.mi === 'rename') renameUser(em); else userAction(b.dataset.mi, em); }
    // right-click a person in the audit log: their user menu, right there
    document.addEventListener('contextmenu', e => { if (!document.body.classList.contains('adminbody') || !e.target.closest) return; const who = e.target.closest('[data-uem]'); if (!who) return;
      const em = who.dataset.uem; if (!em || !/@/.test(em)) return; e.preventDefault(); e.stopPropagation(); closeAdmMenus();
      const u = (typeof UROWS !== 'undefined' && UROWS.find(x => x.id === em)) || { id: em }; document.querySelectorAll('.adm-mwrap.uctx').forEach(x => x.remove());
      const w = document.createElement('div'); w.className = 'adm-mwrap uctx'; w.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;overflow:hidden'; w.innerHTML = kebab(userMenu(u)).replace(/^<div class="adm-mwrap">|<\/div>$/g, '');
      document.body.appendChild(w); (w.querySelector('.adm-mlist') || w).querySelectorAll('[data-mi]').forEach(b => b.onclick = () => userMenuDo(b));
      const nm = document.createElement('div'); nm.className = 'uctx-h'; nm.textContent = nameOf(em); const l = w.querySelector('.adm-mlist'); if (l) l.prepend(nm);
      openAdmMenu(w, { x: e.clientX, y: e.clientY }); if (MENU) MENU.at = true; }, true);
    async function userAction(act, em) {
      const u = US[em] || { id: em }, nm = u.name || em, ref = usersCol.doc(em), done = () => { delete PICS[em]; delete PICQ[em]; tabUsersList(); };
      try {
        if (act === 'editset') { editSettings(em); return; }
        if (act === 'quiet') { const on = !QUIET.has(em); await cfgCol.doc('quiet').set({ emails: on ? FV.arrayUnion(em) : FV.arrayRemove(em) }, { merge: true }); on ? QUIET.add(em) : QUIET.delete(em);
          toast(nm + (on ? ' is left out of' : ' is counted in') + ' notice and welcome numbers.'); done(); return; }
        if (act === 'welcome') { await ref.update({ welcomeSeen: FV.delete(), welcomeReset: Date.now(), welcomeRevoked: FV.delete() }); pgLog('welcome_reset', { target: em, tName: nm }); toast(nm + ' will see the welcome message again' + (await cfgCol.doc('welcome').get().then(d => d.exists && d.data().on, () => true) ? '.' : ' once you turn it on (Notice tab).')); return; }
        // the notice that's out pops up for them again (also on a device where they've already closed it)
        if (act === 'renotice') { const n = await cfgCol.doc('notice').get().then(d => d.exists ? d.data() : null, () => null); if (!n || !n.id || !n.text) { toast('There’s no notice out right now.'); return; }
          const m = Object.assign({ id: n.id, text: n.text, at: n.at || Date.now(), anon: true, rs: Date.now() }, n.w ? { w: n.w } : {});
          await ref.update({ notice: m, noticeSeen: FV.delete(), noticeRevoked: FV.delete() }); pgLog('notice_resend', { target: em, tName: nm }); toast(nm + ' will see the notice again' + (US[em] && US[em].seenAt && Date.now() - US[em].seenAt < 4 * 60000 ? ' right away.' : ' the next time they open Adventurer’s Tome.')); return; }
        // count this person as having seen the welcome message / the notice that's out (it closes if it's open on their screen)
        if (act === 'hidewel') { await ref.update({ welcomeSeen: Date.now() }); pgLog('welcome_mark_seen', { target: em, tName: nm }); toast(nm + ' is marked as having seen the welcome message.'); done(); return; }
        if (act === 'hidenotice') { const n = await cfgCol.doc('notice').get().then(d => d.exists ? d.data() : null, () => null); if (!n || !n.id) { toast('There’s no notice out right now.'); return; }
          await ref.update({ noticeSeen: n.id }); pgLog('notice_mark_seen', { target: em, tName: nm, detail: n.text }); toast(nm + ' is marked as having seen the current notice. (“Show the notice again” undoes it.)'); return; }
        // the "switch to the official Roll20 extension" window, sent by hand: it shows on their pages (once a day if they put it off) until they're on the store copy or it's stopped here
        // forget that they've added the site to their home screen (it's noted again the next time they open it from the icon)
        if (act === 'appclear') { await ref.update({ pwaPhone: FV.delete(), pwaPc: FV.delete() }); delete u.pwaPhone; delete u.pwaPc; pgLog('user_appclear', { target: em, tName: nm }); toast('Cleared Home screen for ' + nm + '.'); done(); return; }
        if (act === 'extnag' || act === 'extnagoff') { const on = act === 'extnag'; await ref.update({ extNag: on ? Date.now() : 0 }); u.extNag = on ? Date.now() : 0; pgLog(on ? 'user_extnag' : 'user_extnag_off', { target: em, tName: nm });
          toast(on ? nm + ' will be asked to switch to the store version of the Roll20 extension' + (u.seenAt && Date.now() - u.seenAt < 4 * 60000 ? ' — it pops up now.' : ' next time they open the site.') : 'Stopped the extension prompt for ' + nm + '.'); done(); return; }
        if (act === 'reload') { await ref.update({ reloadAt: Date.now() }); toast(nm + '’s open pages will refresh now.'); pgLog('user_reload', { target: em, tName: nm }); return; }
        if (act === 'msg') { const last = u.msg && u.msg.text ? `<p class="hub-hint pm-last">Last message (${esc(new Date(u.msg.at || 0).toLocaleString())}) · ${u.msgSeen && u.msgSeen === u.msg.id ? '<b>seen</b>' : 'not seen yet'}:<br>“${esc(String(u.msg.text).slice(0, 200))}${String(u.msg.text).length > 200 ? '…' : ''}”</p>` : '';
          modal.innerHTML = `<div class="hub-card"><h2>Message ${esc(nm)}</h2><p class="hub-hint">It pops up for them on Adventurer’s Tome: right away if they have it open, otherwise the next time they do. They see it once.</p>${last}
            <textarea id="pm-t" class="ad-search pm-t" rows="5" placeholder="Your message"></textarea><label class="pm-anon"><input type="checkbox" id="pm-anon"><span><b>Send anonymously</b><small>It shows as from “Adventurer’s Tome”</small></span></label><div class="row"><button class="btn ghost" id="pm-x">Cancel</button><button class="btn gold" id="pm-ok" disabled>Send</button></div></div>`;
          modal.classList.add('on'); const ta = modal.querySelector('#pm-t'), ok = modal.querySelector('#pm-ok'); ta.focus(); ta.oninput = () => { ok.disabled = !ta.value.trim(); }; modal.querySelector('#pm-x').onclick = close;
          ok.onclick = async () => { const text = ta.value.trim().slice(0, 200000); if (!text) return; ok.disabled = true; ok.textContent = 'Sending…';
            const anon = modal.querySelector('#pm-anon').checked; // anonymous: nothing on their side says who sent it (the audit log still does)
            const m = Object.assign({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), text, at: Date.now() }, anon ? { anon: true } : { from: EMAIL, fromName: String((ME && ME.name) || EMAIL) });
            try { await ref.update({ msg: m }); u.msg = m; US[em] = u; close(); toast((anon ? 'Anonymous message' : 'Message') + ' sent to ' + nm + '.'); pgLog('message', { target: em, tName: nm, detail: (anon ? '(anonymous) ' : '') + text }); }
            catch (x) { ok.disabled = false; ok.textContent = 'Send'; toast('Couldn’t send it: ' + ((x && x.message) || x)); } };
          return; }
        if (act === 'pic') { const list = docs(await charsCol.where('owner', '==', em).limit(100).get()).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0)); pickPic({ em, name: nm, rec: u, list, after: done }); return; }
        if (act === 'signout') { if (!await ask('Sign ' + esc(nm) + ' out everywhere?', 'They’re signed out on every device right away and have to sign in again. Nothing else changes.', 'Sign out everywhere')) return;
          await ref.update({ revokedAt: Date.now() }); u.revokedAt = Date.now(); pgLog('user_signout', { target: em, tName: nm }); toast(nm + ' was signed out everywhere.'); return; }
        if (act === 'unblock') { await ref.update({ banned: false }); u.banned = false; pgLog('user_unblock', { target: em, tName: nm }); toast(nm + ' is unblocked.'); done(); return; }
        if (act === 'delacct') {
          const theirs = docs(await charsCol.where('owner', '==', em).limit(200).get());
          const r = await ask('Delete ' + esc(nm) + '’s account?', `This removes their account record and signs them out everywhere. They could sign in again later and start fresh.
            <label class="ak-c"><input type="checkbox" id="wipe" ${theirs.length ? 'checked' : 'disabled'}> Also delete their ${theirs.length} character${theirs.length === 1 ? '' : 's'}${theirs.length ? ' (can’t be undone)' : ''}</label>`, 'Delete account', true, em);
          if (!r) return; toast('Deleting…');
          if (r.wipe) for (const c of theirs) await wipeChar(c);
          if (r.block) await ref.set({ email: em, name: nm, nameLower: nm.toLowerCase(), keys: searchKeys(nm, em.split('@')[0], em), banned: true, revokedAt: Date.now(), createdAt: u.createdAt || Date.now() });
          else { await ref.update({ revokedAt: Date.now() }).catch(() => {}); await ref.delete(); }
          pgLog('user_delete', { target: em, tName: nm, detail: [r.wipe ? 'deleted ' + theirs.length + ' character' + (theirs.length === 1 ? '' : 's') : 'kept their characters', r.block ? 'blocked' : ''].filter(Boolean).join(', ') });
          UROWS = r.block ? UROWS : UROWS.filter(x => x.id !== em); toast(nm + '’s account was deleted.'); done(); }
      } catch (x) { toast('Couldn’t do that: ' + ((x && (x.code === 'permission-denied' ? 'the new database rules need publishing' : x.message)) || x)); }
    }

    // --- Audit log ---
    const ACTS = { signin: 'Signed in', account: 'Created their account', signout: 'Signed out', open: 'Opened', create: 'Created', edit: 'Edited', delete: 'Deleted', give: 'Gave away', remove: 'Removed from the lists',
      share: 'Shared', unshare: 'Stopped sharing', access: 'Changed access to', leave: 'Gave up access to', picture: 'Changed their picture',
      audit_clear: 'Cleared the audit log', rename_user: 'Renamed', admin_add: 'Made an admin:', admin_remove: 'Removed admin:', user_picture: 'Changed the picture of', user_signout: 'Signed out everywhere:', user_block: 'Blocked', user_unblock: 'Unblocked', user_delete: 'Deleted the account of', message: 'Sent a message to', notice: 'Sent a notice to', news_post: 'Posted to What’s new:', news_edit: 'Edited a What’s new update:', news_remove: 'Removed a What’s new update:', news_rot: 'Changed the What’s new rotation:', notice_revoke: 'Revoked the notice to', notice_revoke_one: 'Kept the notice from', notice_restore_one: 'Gave the notice back to', welcome_revoke_one: 'Kept the welcome message from', welcome_restore_one: 'Gave the welcome message back to', notice_mark_seen: 'Marked the notice seen for', welcome_mark_seen: 'Marked the welcome message seen for', notice_edit: 'Edited the notice to', notice_resend: 'Re-sent the notice to', welcome: 'Saved the welcome message for', welcome_off: 'Turned off the welcome message for', welcome_reset: 'Reset the welcome message for', user_reload: 'Refreshed the pages of', online: 'Came online', offline: 'Went offline',
      party_create: 'Created the party', party_codm: 'Changed the co-DMs of', party_delete: 'Deleted the party', party_chat_clear: 'Cleared the chat of', party_add: 'Added a character to', party_npc: 'Added an NPC to', desk_open: 'Opened the DM’s Desk', party_hb: 'Added a homebrew item to', party_join: 'Joined the party', party_leave: 'Left the party', party_remove: 'Took a character out of', party_invite: 'Invited someone to', party_send: 'Used party actions in', party_access: 'Changed their access to', party_dm: 'Handed over', ext_install: 'Installed the Roll20 extension', pwa_add: 'Added Adventurer’s Tome to their home screen', ext_update: 'Updated the Roll20 extension', user_extnag: 'Asked to switch to the store Roll20 extension:', user_extnag_off: 'Stopped the extension prompt for', user_appclear: 'Cleared Home screen for', user_settings: 'Changed the settings of', user_settings_view: 'Looked at the settings of' };
    const AGROUPS = [['Signing in', ['signin', 'online', 'offline', 'account', 'signout']], ['Parties', ['party_create', 'party_delete', 'party_add', 'party_npc', 'party_join', 'party_leave', 'party_remove', 'party_invite', 'party_send', 'party_access', 'party_dm', 'party_codm', 'party_chat_clear', 'desk_open', 'party_hb']], ['Characters', ['open', 'create', 'edit', 'delete', 'give', 'remove']], ['Sharing', ['share', 'unshare', 'access', 'leave']], ['Pictures', ['picture', 'user_picture']], ['Roll20 extension', ['ext_install', 'ext_update']], ['Home screen', ['pwa_add']], ['Admin', ['audit_clear', 'rename_user', 'admin_add', 'admin_remove', 'user_signout', 'user_block', 'user_unblock', 'user_delete', 'message', 'notice', 'notice_resend', 'notice_revoke', 'notice_revoke_one', 'notice_restore_one', 'notice_mark_seen', 'notice_edit', 'welcome', 'welcome_off', 'welcome_reset', 'welcome_revoke_one', 'welcome_restore_one', 'welcome_mark_seen', 'news_post', 'news_edit', 'news_remove', 'news_rot', 'user_reload', 'user_extnag', 'user_extnag_off', 'user_appclear', 'user_settings', 'user_settings_view']]];
    const CHAR_ACTS = new Set(['open', 'create', 'edit', 'delete', 'give', 'remove', 'share', 'unshare', 'access', 'leave']);
    let AF = { who: [], act: [], q: '', from: '', to: '', range: '' }, AROWS, AOPEN = {} = [], ALAST = null, AFULL = false, APEOPLE = null;
    const auditCol = fs.collection('audit');
    // The log only keeps the past week: opening the admin page clears out anything older (the rules allow admins to
    // delete only events more than 7 days old). Runs once per visit, in the background.
    if (!window.PG_AUPRUNE) { window.PG_AUPRUNE = 1; (async () => { try { for (let i = 0; i < 20; i++) {
      const snap = await auditCol.where('at', '<', Date.now() - 7 * 864e5 - 6e4).limit(400).get(); if (snap.empty) break;
      const bt = fs.batch(); snap.docs.forEach(d => bt.delete(d.ref)); await bt.commit(); if (snap.size < 400) break; } } catch (e) {} })(); }
    // Modelled on the Atlassian admin audit log: one search box, a row of filter pills, then a dense table of
    // Date · Actor · Activity where each row opens to show the full details.
    const AU_RANGES = [['', 'Any time'], ['1', 'Past 24 hours'], ['3', 'Past 3 days'], ['7', 'Past 7 days'], ['custom', 'Custom range…']];
    const auRange = () => AF.range === 'custom' ? [dayMs(AF.from), dayMs(AF.to, true)] : AF.range ? [Date.now() - Number(AF.range) * 864e5, 0] : [0, 0];
    // Filter pills open a dropdown with its own search box and a checklist, as in Atlassian's admin.
    const auOn = () => !!(AF.range || AF.who.length || AF.act.length || AF.q);
    const chev = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
    const pName = em => (APEOPLE.find(u => u.id === em) || {}).name || NAMES[em] || em;
    const actLabel = k => ACTS[k].replace(/:$/, '');
    let ALIVE = null;
    async function tabAudit() {
      const el = B(); HA().innerHTML = '<button class="adm-btn" id="au-wipe" title="Delete every event in the log">Clear log</button>';
      HA().querySelector('#au-wipe').onclick = async () => {
        if (!await ask('Clear the audit log?', 'Every event in the log is deleted for good. A single entry saying you cleared it is left behind.', 'Clear log', true)) return;
        const b = HA().querySelector('#au-wipe'); if (b) { b.disabled = true; b.textContent = 'Clearing…'; }
        let n = 0; try { for (let i = 0; i < 200; i++) { const snap = await auditCol.limit(400).get(); if (snap.empty) break; const bt = fs.batch(); snap.docs.forEach(d => bt.delete(d.ref)); await bt.commit(); n += snap.size; if (snap.size < 400) break; }
          if (window.pgLog) pgLog('audit_clear', { detail: n + ' event' + (n === 1 ? '' : 's') }); toast('Audit log cleared.'); }
        catch (x) { toast('Couldn\'t clear the log: ' + (x.message || x)); }
        const b2 = HA().querySelector('#au-wipe'); if (b2) { b2.disabled = false; b2.textContent = 'Clear log'; } };
      if (!APEOPLE) { try { APEOPLE = docs(await usersCol.limit(500).get()).sort((a, b) => (a.name || a.id).localeCompare(b.name || b.id)); APEOPLE.forEach(u => remember(u.id, u)); } catch (e) { APEOPLE = []; } }
      el.innerHTML = `<div class="adm-filters">${toolbar('au-q', 'Search activity, people or characters', AF.q)}<div class="adm-fsels" id="au-sels"></div></div><div id="au-l"><div class="sk-auto" data-k="adm-audit-t"></div></div>`;
      paintAuSels();
      let t = null; const q = el.querySelector('#au-q');
      q.oninput = () => { clearTimeout(t); t = setTimeout(() => { AF.q = q.value; paintAudit(); }, 150); };
      // The log is live: new events slide in as they happen (it only keeps the past week, so all of it is here).
      if (!ALIVE) ALIVE = auditCol.orderBy('at', 'desc').limit(1500).onSnapshot(qs => { AROWS = docs(qs); AFULL = false; if (TAB === 'audit') paintAudit(); needNames(AROWS.map(e => e.by)).then(() => { if (TAB === 'audit') paintAudit(); }, () => {}); }, x => { const l = B().querySelector('#au-l'); if (l) l.innerHTML = failMsg(x); });
      else paintAudit();
    }
    function paintAuSels() { const box = B() && B().querySelector('#au-sels'); if (!box) return;
      const seen = new Set((AROWS || []).map(e => e.by)), people = (APEOPLE || []).filter(u => seen.has(u.id) || AF.who.includes(u.id));
      (AROWS || []).forEach(e => { if (!people.some(u => u.id === e.by)) people.push({ id: e.by, name: actorName(e) }); });
      people.sort((a, b) => String(a.name || a.id).localeCompare(String(b.name || b.id)));
      const actOpts = [['all', 'Everything, with online / offline']].concat(AGROUPS.flatMap(([g, ks]) => [['g:' + esc(g), esc(g)]].concat(ks.map(a => [a, esc(actLabel(a))]))));
      box.innerHTML = fsel('au-range', 'Date', AU_RANGES.filter(r => r[0] !== 'custom').map(([v, t]) => [v, esc(t)]), AF.range === 'custom' ? '' : AF.range)
        + fsel('au-who', 'Actor', people.map(u => [esc(u.id), esc(u.name || u.id)]), AF.who, { multi: true })
        + fsel('au-act', 'Activity', actOpts, AF.all ? ['all'] : AF.act, { multi: true, solo: ['all'] });
      const on = (id, f) => { const sl = box.querySelector('#' + id); sl.onchange = () => { f(sl.value); paintAudit(); }; };
      on('au-range', v => { AF.range = v; }); { const w = box.querySelector('#au-who'); w.onchange = () => { AF.who = ddVals(w); paintAudit(); }; }
      { const a = box.querySelector('#au-act'); a.onchange = () => { const v = ddVals(a); AF.all = v.includes('all'); AF.act = v.filter(x => x !== 'all'); paintAudit(); }; } }
    function paintPills() {
      const box = B().querySelector('#au-pills'); if (!box) return;
      const lab = { range: AF.range === 'custom' ? (AF.from || AF.to ? [AF.from || '…', AF.to || '…'].join(' – ') : 'Custom') : (AU_RANGES.find(r => r[0] === AF.range) || AU_RANGES[0])[1],
        who: !AF.who.length ? 'Everyone' : AF.who.length === 1 ? pName(AF.who[0]) : AF.who.length + ' people',
        act: !AF.act.length ? 'All' : AF.act.length === 1 ? actLabel(AF.act[0]) : AF.act.length + ' activities' };
      const on = { range: !!AF.range, who: !!AF.who.length, act: !!AF.act.length };
      box.innerHTML = [['range', 'Date'], ['who', 'Actor'], ['act', 'Activity']].map(([k, l]) => `<div class="au-pw"><button class="au-pill${on[k] ? ' on' : ''}" data-pop="${k}" aria-haspopup="true"><span class="au-pl">${l}:</span> <b>${esc(lab[k])}</b>${chev}</button></div>`).join('')
        + (auOn() ? '<button class="au-clr" id="au-clr">Clear filters</button>' : '');
      box.querySelectorAll('[data-pop]').forEach(b => b.onclick = e => { e.stopPropagation(); const open = b.parentElement.querySelector('.au-pop'); closePops(); if (!open) openPop(b.dataset.pop, b.parentElement); });
      const c = box.querySelector('#au-clr'); if (c) c.onclick = () => { const refetch = AF.who.length || AF.range; AF = { who: [], act: [], q: '', from: '', to: '', range: '' }; const q = B().querySelector('#au-q'); if (q) q.value = '';
        paintPills(); paintAudit(); };
    }
    let POP_DIRTY = false;
    function closePops() { const was = root.querySelector('.au-pop'); root.querySelectorAll('.au-pop').forEach(p => p.remove()); root.querySelectorAll('.au-pill.open').forEach(p => p.classList.remove('open'));
      if (was && POP_DIRTY) { POP_DIRTY = false; paintAudit(); } }
    document.addEventListener('click', e => { if (!e.target.closest || !e.target.closest('.au-pw')) closePops(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closePops(); });
    function openPop(k, wrap) {
      const pop = document.createElement('div'); pop.className = 'au-pop'; pop.setAttribute('role', 'dialog'); wrap.appendChild(pop); wrap.querySelector('.au-pill').classList.add('open');
      const check = (on) => `<span class="au-cb${on ? ' on' : ''}" aria-hidden="true">${on ? '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' : ''}</span>`;
      const radio = on => `<span class="au-rb${on ? ' on' : ''}" aria-hidden="true"></span>`;
      const refresh = () => { paintPills(); const nw = B().querySelector(`.au-pill[data-pop="${k}"]`); if (nw) { nw.classList.add('open'); nw.parentElement.appendChild(pop); } };
      if (k === 'range') {
        const draw = () => { pop.innerHTML = `<div class="au-ph">Date range</div><div class="au-opts">${AU_RANGES.map(([v, t]) => `<button class="au-opt" data-v="${v}">${radio(AF.range === v)}<span>${esc(t)}</span></button>`).join('')}</div>
          ${AF.range === 'custom' ? `<div class="au-pdates"><label><span>From</span><input type="date" id="au-from" value="${esc(AF.from)}"></label><label><span>To</span><input type="date" id="au-to" value="${esc(AF.to)}"></label></div>` : ''}`;
          pop.querySelectorAll('.au-opt').forEach(b => b.onclick = e => { e.stopPropagation(); AF.range = b.dataset.v; POP_DIRTY = true; refresh(); draw(); if (AF.range !== 'custom') closePops(); });
          ['from', 'to'].forEach(f => { const inp = pop.querySelector('#au-' + f); if (inp) inp.onchange = () => { AF[f] = inp.value; POP_DIRTY = true; refresh(); }; }); };
        draw(); return;
      }
      const isWho = k === 'who', sel = AF[k];
      const items = isWho ? APEOPLE.map(u => ({ v: u.id, t: u.name || u.id, sub: u.name ? u.id : '', em: u.id })) : AGROUPS.flatMap(([g, ks]) => ks.map(a => ({ v: a, t: actLabel(a), g })));
      pop.innerHTML = `<div class="au-psearch">${svg('search', 15)}<input placeholder="${isWho ? 'Search people' : 'Search activities'}" autocomplete="off"></div><div class="au-opts"></div>
        <div class="au-pfoot"><span class="adm-dim"></span><button class="au-plink" data-x>Clear</button></div>`;
      const list = pop.querySelector('.au-opts'), inp = pop.querySelector('input'), foot = pop.querySelector('.au-pfoot .adm-dim');
      const draw = () => { const f = inp.value.trim().toLowerCase(), hit = items.filter(o => !f || (o.t + ' ' + (o.sub || '') + ' ' + (o.g || '')).toLowerCase().includes(f)); let g0 = null;
        list.innerHTML = hit.length ? hit.map(o => { const head = !isWho && o.g !== g0 ? (g0 = o.g, `<div class="au-pg"><span>${esc(o.g)}</span><button class="au-plink" data-g="${esc(o.g)}">${AGROUPS.find(x => x[0] === o.g)[1].every(a => sel.includes(a)) ? 'None' : 'All'}</button></div>`) : '';
          return head + `<button class="au-opt" data-v="${esc(o.v)}">${check(sel.includes(o.v))}${isWho ? ava(o.t, o.em) : ''}<span class="au-ot"><span>${esc(o.t)}</span>${o.sub ? `<small>${esc(o.sub)}</small>` : ''}</span></button>`; }).join('') : `<p class="au-none">No ${isWho ? 'people' : 'activities'} match “${esc(inp.value)}”.</p>`;
        foot.textContent = sel.length ? sel.length + ' selected' : (isWho ? 'Everyone' : 'All activities');
        list.querySelectorAll('.au-opt').forEach(b => b.onclick = e => { e.stopPropagation(); const v = b.dataset.v, i = sel.indexOf(v); if (i >= 0) sel.splice(i, 1); else sel.push(v); after(); });
        list.querySelectorAll('[data-g]').forEach(b => b.onclick = e => { e.stopPropagation(); const ks = AGROUPS.find(x => x[0] === b.dataset.g)[1], all = ks.every(a => sel.includes(a)); ks.forEach(a => { const i = sel.indexOf(a); if (all && i >= 0) sel.splice(i, 1); if (!all && i < 0) sel.push(a); }); after(); }); };
      const after = () => { if (isWho) POP_DIRTY = true; else paintAudit(); refresh(); draw(); };
      pop.querySelector('[data-x]').onclick = e => { e.stopPropagation(); sel.splice(0); after(); };
      inp.oninput = draw; pop.addEventListener('click', e => e.stopPropagation()); draw();
      if (!matchMedia('(pointer: coarse)').matches) inp.focus();
    }
    const dayMs = (d, end) => { if (!d) return 0; const t = new Date(d + 'T00:00:00').getTime(); return end ? t + 864e5 - 1 : t; };
    const tabAuditList = () => paintAudit();
    function auFiltered() {
      const [from, to] = auRange(), qq = AF.q.trim().toLowerCase();
      // (coming online and going offline happen all the time, so they're left out unless asked for)
      return AROWS.filter(e => (AF.act.length ? AF.act.includes(e.act) : AF.all || (e.act !== 'online' && e.act !== 'offline')) && (!AF.who.length || AF.who.includes(e.by)) && (!from || e.at >= from) && (!to || e.at <= to)
        && (!qq || [actorName(e), e.byName, e.by, e.tName, e.target, e.detail, ACTS[e.act]].some(x => String(x || '').toLowerCase().includes(qq))));
    }
    function actorName(e) { return (US[e.by] && US[e.by].name) || NAMES[e.by] || e.byName || e.by; } // (their name now: a rename shows on older entries too)
    function paintAudit() { if (window.pgReady && (typeof UROWS === 'undefined' || UROWS.length || AROWS.length)) setTimeout(window.pgReady, 60);
      const l = B() && B().querySelector('#au-l'); if (!l || !AROWS) return;
      const rows = auFiltered();
      const what = e => { const lab = esc(ACTS[e.act] || e.act); if (!e.target) return lab;
        if (CHAR_ACTS.has(e.act)) return e.act === 'delete' || e.act === 'remove' ? `${lab} <b>${esc(e.tName || 'a character')}</b>` : `${lab} <a href="${esc(URLS.byId(e.target))}">${esc(e.tName || 'a character')}</a>`;
        return `${lab} <b>${esc(e.tName || e.target)}</b>`; };
      const dt = t => { const d = new Date(t); return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric' }) + ', ' + d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }); };
      const ago = t => { const m = Math.round((Date.now() - t) / 6e4); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' hr ago' : Math.round(m / 1440) + ' d ago'; };
      const grpOf = a => (AGROUPS.find(([, ks]) => ks.includes(a)) || ['Other'])[0];
      // details in plain words: party actions by name, picture kinds spelled out, email addresses shown as people's names
      const KIND = { hit: 'Damage', heal: 'Healing', temp: 'Temporary HP', cond: 'A condition', cure: 'Ended a condition', note: 'A message', give: 'An item', item: 'An item', coins: 'Coins', help: 'Help', stab: 'Stabilize', spell: 'A spell', ability: 'An ability', save: 'A saving throw', dmg: 'Damage' };
      const PICM = { google: 'their Google picture', initials: 'their initials', upload: 'an uploaded picture', char: 'a character’s portrait' };
      const nice = e => { let d = String(e.detail || ''); if (!d) return '';
        if (e.act === 'party_send') d = d.replace(/^(\w+)\s*→\s*/, (m, k) => (KIND[k] || (k[0].toUpperCase() + k.slice(1))) + ' for ');
        if (e.act === 'picture' || e.act === 'user_picture') d = 'Now using ' + (PICM[d] || d);
        if (e.act === 'party_dm') d = d.replace(/^DM is now /, 'New DM: ');
        d = d.replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, em => NAMES[em] || em); return d[0].toUpperCase() + d.slice(1); };
      const det = e => `<dl class="au-dl"><dt>Date</dt><dd>${esc(new Date(e.at).toLocaleString())}</dd><dt>Actor</dt><dd data-uem="${esc(e.by || '')}">${esc(actorName(e) || '—')} <span class="adm-dim">${esc(e.by)}</span></dd>
          <dt>Activity</dt><dd>${esc(ACTS[e.act] || e.act)} <span class="au-cat">${esc(grpOf(e.act))}</span></dd>${e.target ? `<dt>${CHAR_ACTS.has(e.act) ? 'Character' : 'Target'}</dt><dd${!CHAR_ACTS.has(e.act) && /@/.test(e.target) ? ` data-uem="${esc(e.target)}"` : ''}>${CHAR_ACTS.has(e.act) && e.act !== 'delete' && e.act !== 'remove' ? `<a href="${esc(URLS.byId(e.target))}">${esc(e.tName || e.target)}</a>` : esc(e.tName || e.target)}</dd>` : ''}
          ${e.detail ? `<dt>Details</dt><dd class="au-dd">${esc(nice(e))}</dd>` : ''}<dt>Event ID</dt><dd class="adm-dim au-id">${esc(e.id)}</dd></dl>`;
      const cnt = B().querySelector('#au-q-n'); if (cnt) cnt.textContent = rows.length + ' of ' + AROWS.length + ' event' + (AROWS.length === 1 ? '' : 's');
      if (!B().querySelector('#au-sels .au-pop')) paintAuSels();
      l.innerHTML = rows.length ? `<div class="adm-tw"><table class="adm-t au-t2"><thead><tr><th>Date</th><th>Actor</th><th>Activity</th><th>Category</th><th></th></tr></thead><tbody>${capR('au', rows).map(e => `<tr class="au-r${AOPEN[e.id] ? ' open' : ''}" data-id="${esc(e.id)}" tabindex="0" aria-expanded="${!!AOPEN[e.id]}">
          <td class="au-c-d"><span title="${esc(new Date(e.at).toLocaleString())}">${esc(ago(e.at))}</span><small>${esc(dt(e.at))}</small></td>
          <td><span class="adm-who" data-uem="${esc(e.by || "")}">${ava(actorName(e), e.by)}<b>${esc(actorName(e))}</b></span></td>
          <td class="au-c-w"><div class="au-what">${what(e)}</div>${e.detail ? `<div class="au-sub">${esc(nice(e))}</div>` : ''}</td>
          <td><span class="adm-tag au-cat">${esc(grpOf(e.act))}</span></td>
          <td class="au-c-x"><button class="adm-btn sm" tabindex="-1">Details ${AOPEN[e.id] ? '▾' : '▸'}</button></td></tr>
          ${AOPEN[e.id] ? `<tr class="adm-subrow au-x"><td colspan="5">${det(e)}</td></tr>` : ''}`).join('')}</tbody></table></div>${moreR('au', rows)}` : `<p class="adm-empty">${AROWS.length ? 'No activity matches these filters.' : 'No activity yet.'}</p>`;
      const mb = l.querySelector('#au-more'); if (mb) mb.onclick = () => tabAuditList(true);
      l.querySelectorAll('tr.au-r').forEach(tr => { const tog = e => { if (e.target.closest('a')) return; AOPEN[tr.dataset.id] = !AOPEN[tr.dataset.id]; paintAudit(); };
        tr.onclick = tog; tr.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tog(e); } }; });
    }

    function renameUser(em) {
      const u = US[em] || {}; modal.innerHTML = `<div class="hub-card"><h2>Rename ${esc(u.name || em)}</h2><p class="hub-hint">This is the name shown for them everywhere.</p>
        <input id="rn-q" class="ad-search" maxlength="60" value="${esc(u.name || '')}"><div class="row"><button class="btn ghost" id="rn-x">Cancel</button><button class="btn gold" id="rn-ok">Save</button></div></div>`;
      modal.classList.add('on'); const q = modal.querySelector('#rn-q'); q.focus(); q.select(); modal.querySelector('#rn-x').onclick = close;
      const go = async () => { const n = q.value.trim().slice(0, 60); if (!n) return; close();
        try { await usersCol.doc(em).update({ name: n, nameLower: n.toLowerCase(), keys: searchKeys(n, em.split('@')[0], em) }); remember(em, Object.assign({}, u, { name: n })); US[em] = Object.assign({}, u, { name: n });
          toast('Renamed to ' + n + '.'); pgLog('rename_user', { target: em, tName: n, detail: 'was ' + (u.name || em) }); UROWS = UROWS.map(x => x.id === em ? Object.assign({}, x, { name: n }) : x); tabUsersList(); } catch (x) { toast('Couldn\'t rename: ' + (x.message || x)); } };
      modal.querySelector('#rn-ok').onclick = go; q.onkeydown = e => { if (e.key === 'Enter') go(); };
    }

    // --- Characters ---
    // --- Characters: every character, live, with filters ---
    let CQ = '', CROWS = [], CLIVE = null; const CF = { owner: '', share: '', upd: '' };
    async function tabChars() {
      const el = B(); HA().innerHTML = '<button class="adm-btn primary" id="ad-newc" title="A character with no owner: only admins see it">Create character</button>';
      HA().querySelector('#ad-newc').onclick = () => pgGo(URLS.newChar(G, NOBODY, ''));
      el.innerHTML = `<div class="adm-filters">${toolbar('ad-cq', 'Search by character, race, class or player', CQ)}<div class="adm-fsels" id="cf-sels"></div></div><div id="ad-cl"><div class="sk-auto" data-k="adm-chars-t"></div></div>`;
      const q = el.querySelector('#ad-cq'); let t = null; q.oninput = () => { clearTimeout(t); t = setTimeout(() => { CQ = q.value; paintChars(); }, 150); };
      if (!CLIVE) CLIVE = charsCol.limit(2000).onSnapshot(async qs => { CROWS = docs(qs); await needNames(CROWS.map(c => c.owner)); if (TAB === 'chars') paintChars(); if (TAB === 'new' && qs.docChanges().some(ch => ch.type !== 'modified')) newSoon(); },
        x => { const l = B().querySelector('#ad-cl'); if (l) l.innerHTML = failMsg(x); });
      else paintChars();
    }
    function paintCharSels() { const box = B() && B().querySelector('#cf-sels'); if (!box || box.querySelector('.au-pop')) return;
      const owners = [...new Set(CROWS.map(c => c.owner).filter(Boolean))].sort((a, b) => nameOf(a).localeCompare(nameOf(b)));
      box.innerHTML = fsel('cf-owner', 'Player', [['', 'Anyone']].concat(owners.map(o => [esc(o), esc(nameOf(o))])), CF.owner)
        + fsel('cf-share', 'Sharing', [['', 'Any'], ['shared', 'Shared'], ['private', 'Not shared'], ['me', 'Shared with me'], ['link', 'Has a view-only link']], CF.share)
        + fsel('cf-upd', 'Updated', [['', 'Any time'], ['1', 'Today'], ['7', 'This week'], ['30', 'This month'], ['old', 'Not in 30+ days']], CF.upd);
      [['cf-owner', 'owner'], ['cf-share', 'share'], ['cf-upd', 'upd']].forEach(([id, k]) => { const sl = box.querySelector('#' + id); sl.onchange = () => { CF[k] = sl.value; paintChars(); }; }); }
    function paintChars() {
      const l = B() && B().querySelector('#ad-cl'); if (!l) return; if (MENU || document.querySelector('.hub-modal.on')) return whenMenusClosed(paintChars);
      paintCharSels();
      const q = CQ.trim().toLowerCase(), now = Date.now(), dayN = n => now - n * 864e5;
      const rows = CROWS.filter(c => (!q || [c.name, c.race, c.cls, c.player, nameOf(c.owner || ''), c.owner].some(x => String(x || '').toLowerCase().includes(q)))
          && (!CF.owner || c.owner === CF.owner)
          && (!CF.share || (CF.share === 'shared' ? (c.viewers || []).length : CF.share === 'private' ? !(c.viewers || []).length : CF.share === 'me' ? (c.viewers || []).includes(EMAIL) : !!c.pub))
          && (!CF.upd || (CF.upd === 'old' ? !(c.updatedAt > dayN(30)) : c.updatedAt > dayN(Number(CF.upd)))))
        .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
      const cnt = B().querySelector('#ad-cq-n'); if (cnt) cnt.textContent = rows.length + ' of ' + CROWS.length + ' character' + (CROWS.length === 1 ? '' : 's');
      l.innerHTML = ctable(capR('ch', rows), true, CROWS.length ? 'No characters match these filters.' : 'No characters yet.') + moreR('ch', rows);
      wire(l, () => paintChars());
    }
    const tabCharsList = () => paintChars();
    // --- Parties ---
    const PQ = { v: '' };
    // --- Notice: the same pop-up as "Send a message…", always from “Adventurer’s Tome”, to every account. One is out at a time:
    // a new one replaces it for anyone who hasn't seen it yet, and Revoke takes it back. Every notice is kept in the log.
    const noticesCol = fs.collection('notices'), FV = firebase.firestore.FieldValue;
    const NT_W = [[480, 'Narrow'], [720, 'Normal'], [960, 'Wide'], [1200, 'Extra wide']], ntWSel = (id, cur) => `<select class="adm-sel" id="${id}">${NT_W.map(([v, l]) => `<option value="${v}"${v === (Number(cur) || 720) ? ' selected' : ''}>${l}</option>`).join('')}</select>`;
    const NT_FMT = '<p class="adm-note nt-fmt">**bold** · *italic* · <code># Heading</code> on its own line · <code>-</code> for a list · web addresses become links · a YouTube or Vimeo link on its own line plays as a video</p>';
    const NT_VID = id => `<button class="adm-btn" type="button" data-addvid="${id}"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-3px;margin-right:5px"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9.5v5l4.5-2.5z" fill="currentColor"/></svg>Add video</button>`;
    // Add video: paste a YouTube or Vimeo link; it goes in on its own line where the cursor is
    const wireVid = root => root.querySelectorAll('[data-addvid]').forEach(b => b.onclick = () => { const ta = root.querySelector('#' + b.dataset.addvid); if (!ta) return; const at = ta.selectionStart, end = ta.selectionEnd;
      const back = modal.innerHTML, wasOn = modal.classList.contains('on');
      modal.innerHTML = `<div class="hub-card"><h2>Add a video</h2><p class="hub-hint">Paste a YouTube or Vimeo link. It plays right inside the message.</p>
        <input id="av-u" class="ad-search" type="url" placeholder="https://www.youtube.com/watch?v=…" autocomplete="off"><p class="adm-note" id="av-e" hidden>That isn’t a YouTube or Vimeo video link.</p>
        <div class="pgm-vid av-pv" id="av-pv" hidden></div>
        <div class="row"><button class="btn ghost" id="av-x">Cancel</button><button class="btn gold" id="av-ok" disabled>Add video</button></div></div>`;
      modal.classList.add('on'); const u = modal.querySelector('#av-u'), ok = modal.querySelector('#av-ok'), er = modal.querySelector('#av-e'), pv = modal.querySelector('#av-pv'); setTimeout(() => u.focus(), 30);
      const shut = () => { if (wasOn) modal.innerHTML = back; else close(); };
      u.oninput = () => { const v = u.value.trim(), h = v && window.pgVideoHTML(v); ok.disabled = !h; er.hidden = !v || !!h; pv.hidden = !h; if (h && pv.dataset.u !== v) { pv.dataset.u = v; pv.innerHTML = h.replace(/^<div class="pgm-vid">|<\/div>$/g, ''); } };
      u.onkeydown = e => { if (e.key === 'Enter' && !ok.disabled) ok.click(); };
      modal.querySelector('#av-x').onclick = shut;
      ok.onclick = () => { const v = u.value.trim(), t = ta.value, pre = t.slice(0, at), post = t.slice(end);
        const ins = (pre && !pre.endsWith('\n') ? '\n' : '') + v + (post.startsWith('\n') ? '' : '\n');
        ta.value = pre + ins + post; shut(); ta.focus(); const c = (pre + ins).length; ta.setSelectionRange(c, c); ta.dispatchEvent(new Event('input', { bubbles: true })); }; });
    // the welcome message new accounts start with until one is saved
    const WELCOME0 = 'Hey, glad you\'re here!\n\nThis is where your D&D characters live. Make a character, keep everything on one sheet, and play from your computer or your phone.\n\n# What you can do\n- **Make a character** step by step. It walks you through everything\n- **Roll from your sheet.** Tap any attack, skill or save to roll it\n- **Spells, items and HP** are all tracked for you, rests and level ups too\n- **Share your character** with friends or your DM so they can look at it or help edit it\n- **Join a party** with your group. Heal each other, cast spells on each other and hand over loot\n- **Use Roll20?** Get the Roll20 extension in Settings → Dice and your rolls go straight into your game\n\n# Getting started\nHit **Create character** in the lobby and you\'re off. If your DM sent you a party invite link, open it and pick your character to join.\n\nHave fun!';
    const copyText = async (t, b) => { try { await navigator.clipboard.writeText(t); } catch (e) { const x = document.createElement('textarea'); x.value = t; x.style.position = 'fixed'; x.style.opacity = '0'; document.body.appendChild(x); x.select(); try { document.execCommand('copy'); } catch (e2) {} x.remove(); }
      if (b) { const t0 = b.textContent; b.textContent = 'Copied'; setTimeout(() => { b.textContent = t0; }, 1500); } };
    // You, the owner and anyone set to "Leave out of notice numbers" (Users ⋯ menu; kept in the database, not the code)
    // still get notices and the welcome, but aren't counted in "goes to" / "seen by" or listed.
    const counted = em => { em = String(em || '').toLowerCase(); return em !== EMAIL && !ownerEm(em) && !QUIET.has(em); };
    // "Who's seen it": a window listing who has (and, if given, who hasn't yet) — for notices and the welcome message
    // rv (optional): { seen: async em => …, unseen: async em => … } puts "Mark seen" on everyone still waiting for it (they won't be
    // shown it) and "Mark unseen" on everyone who's seen it (they're shown it again).
    const whoSeen = (all, text, who, not, note, rv) => { who = who && who.filter(counted); not = not && not.filter(counted); const byId = Object.fromEntries(all.map(u => [u.id, u])); all.forEach(u => { if (!PICS[u.id]) PICS[u.id] = avaOf(u); }); // (their pictures)
      const list = (ids, btn) => ids.map(id => byId[id] || { id }).sort((a, b) => String(a.name || a.id).localeCompare(String(b.name || b.id))).map(u => `<div class="nt-sl-row">${ava(u.name, u.id)}<span><b>${esc(u.name || u.id)}</b><small>${esc(u.id)}</small></span>${btn ? `<button class="adm-btn sm nt-sl-act" data-slact="${btn}" data-em="${esc(u.id)}">${btn === 'rv' ? 'Mark seen' : 'Mark unseen'}</button>` : ''}</div>`).join('');
      modal.innerHTML = `<div class="hub-card nt-sl"><h2>Who’s seen it</h2><p class="hub-hint">“${esc(String(text || '').slice(0, 120))}${String(text || '').length > 120 ? '…' : ''}”</p>
        ${who ? `<h3 class="pw-h4">Seen (${who.length})</h3>${who.length ? `<div class="nt-sl-wrap"><div class="nt-sl-list">${list(who, rv && 'un')}</div></div>` : '<p class="hub-hint">Nobody yet.</p>'}` : `<p class="hub-hint">${esc(note || '')}</p>`}
        ${not ? `<h3 class="pw-h4">Not seen yet (${not.length})</h3>${not.length ? `<div class="nt-sl-wrap"><div class="nt-sl-list">${list(not, rv && 'rv')}</div></div>` : '<p class="hub-hint">Everyone’s seen it.</p>'}` : ''}
        <div class="row"><button class="btn gold" id="sl-x">Close</button></div></div>`;
      modal.classList.add('on'); modal.querySelector('#sl-x').onclick = () => { close(); if (rv && rv.changed && rv.after) rv.after(); };
      // Mark one person as having seen it (it closes on their screen if it's open), or as not having seen it (they're shown it again)
      modal.querySelectorAll('[data-slact]').forEach(b => b.onclick = async () => { const em = b.dataset.em, nm = (byId[em] && byId[em].name) || em, mk = b.dataset.slact === 'rv'; b.disabled = true;
        try { await (mk ? rv.seen : rv.unseen)(em); } catch (x) { b.disabled = false; return toast('Couldn’t change it: ' + ((x && x.message) || x)); }
        rv.changed = true; if (mk) { not = (not || []).filter(x => x !== em); who = (who || []).concat([em]); } else { who = (who || []).filter(x => x !== em); not = (not || []).concat([em]); }
        toast(mk ? `${nm} is marked as having seen it.` : `${nm} will be shown it again.`); const sc = [...modal.querySelectorAll('.nt-sl-list')].map(l => l.scrollTop);
        whoSeen(all, text, who, not, note, rv); [...modal.querySelectorAll('.nt-sl-list')].forEach((l, i) => { l.scrollTop = sc[i] || 0; }); });
      // shadows at the top / bottom of a list while there's more to scroll that way
      modal.querySelectorAll('.nt-sl-list').forEach(l => { const w = l.parentElement, shade = () => { w.classList.toggle('sc-t', l.scrollTop > 2); w.classList.toggle('sc-b', l.scrollTop + l.clientHeight < l.scrollHeight - 2); w.classList.toggle('sc-can', l.scrollHeight > l.clientHeight + 2); }; l.addEventListener('scroll', shade, { passive: true }); shade(); }); };
    // --- Landing video: the front page's tour video and its thumbnail (config/landing, readable by anyone) ---
    async function tabLanding() {
      const el = B(); HA().innerHTML = ''; let cur = null;
      try { const d = await cfgCol.doc('landing').get(); cur = d.exists ? d.data() : null; } catch (x) { el.innerHTML = failMsg(x); return; }
      const st = { video: (cur && cur.video) || SIGNIN_VIDEO, poster: (cur && cur.poster) || '' };
      const ytId = v => { v = String(v || '').trim(); const m = v.match(/(?:youtu\.be\/|[?&]v=|\/embed\/|\/shorts\/|\/live\/)([\w-]{11})/) || v.match(/^([\w-]{11})$/); return m ? m[1] : ''; };
      const fail = (x, what) => toast('Couldn’t ' + what + ': ' + ((x && (x.code === 'permission-denied' ? 'the new database rules need publishing' : x.message)) || x));
      const paint = () => { el.innerHTML = `<p class="adm-note">${cur && (cur.video || cur.poster) ? `Last changed by ${esc(cur.byName || cur.by || 'an admin')}${cur.at ? ' on ' + esc(new Date(cur.at).toLocaleDateString()) : ''}.` : 'The front page is using the built-in video and thumbnail.'}</p><p class="adm-note">Link previews of the site (Discord, messages and so on) pick up the new video and thumbnail within about 15 minutes. Apps that already showed a preview may keep their old one for a while.</p>
        <div class="ld-grid">
          <section class="ld-box"><h3>Video</h3><label class="ld-l">YouTube link<input id="ld-v" class="ad-search" value="https://youtu.be/${esc(st.video)}" placeholder="https://youtu.be/…" autocomplete="off"></label><p class="ld-err" id="ld-verr" hidden>That doesn’t look like a YouTube link.</p>
            <div class="ld-frame"><iframe src="https://www.youtube-nocookie.com/embed/${esc(st.video)}?rel=0" title="Video preview" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div></section>
          <section class="ld-box"><h3>Thumbnail</h3><p class="ld-l">Shows where the video goes until it loads. A 16:9 picture works best.</p>
            <div class="ld-poster${st.poster ? ' has' : ''}" style="${st.poster ? `background-image:url(${esc(st.poster)})` : 'background-image:url(/si-poster.jpg)'}"><span>${st.poster ? '' : 'Built-in thumbnail'}</span></div>
            <div class="row"><label class="adm-btn">Upload a picture<input type="file" id="ld-f" accept="image/*" hidden></label>${st.poster ? '<button class="adm-btn" id="ld-px">Use the built-in one</button>' : ''}</div></section>
        </div>
        <div class="row ld-acts"><a class="adm-btn" href="/login?preview=1" target="_blank" rel="noopener">See the front page</a>${cur && (cur.video || cur.poster) ? '<button class="adm-btn" id="ld-reset">Reset both</button>' : ''}<button class="adm-btn primary" id="ld-ok">Save</button></div>`;
        const vi = el.querySelector('#ld-v'), fr = el.querySelector('.ld-frame iframe'), er = el.querySelector('#ld-verr');
        vi.oninput = () => { const id = ytId(vi.value); er.hidden = !!id || !vi.value.trim(); if (id && id !== st.video) { st.video = id; fr.src = `https://www.youtube-nocookie.com/embed/${id}?rel=0`; } };
        el.querySelector('#ld-f').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { st.poster = await ldShrink(f); paint(); } catch (x) { toast('Couldn’t use that picture: ' + ((x && x.message) || x)); } };
        const px = el.querySelector('#ld-px'); if (px) px.onclick = () => { st.poster = ''; paint(); };
        const rs = el.querySelector('#ld-reset'); if (rs) rs.onclick = async () => { if (!(await ask('Reset the landing video?', 'The front page goes back to the built-in video and thumbnail.', 'Reset'))) return; try { await cfgCol.doc('landing').delete(); pgLog('landing', { target: 'everyone', tName: 'everyone', detail: 'reset to the built-in video' }); toast('The front page is back to the built-in video.'); tabLanding(); } catch (x) { fail(x, 'reset it'); } };
        el.querySelector('#ld-ok').onclick = async e => { const id = ytId(vi.value); if (!id) { er.hidden = false; vi.focus(); return; } const b = e.currentTarget; b.disabled = true; b.textContent = 'Saving…';
          const v = { video: id, poster: st.poster || '', at: Date.now(), by: EMAIL, byName: String((ME && ME.name) || EMAIL) };
          try { await cfgCol.doc('landing').set(v); cur = v; pgLog('landing', { target: 'everyone', tName: 'everyone', detail: 'video ' + id + (st.poster ? ', new thumbnail' : '') }); toast('Saved. The front page uses it now.'); paint(); } catch (x) { b.disabled = false; b.textContent = 'Save'; fail(x, 'save it'); } }; };
      paint();
    }
    // a thumbnail small enough to keep in the database (16:9, at most 1280 wide, JPEG)
    const ldShrink = f => new Promise((res, rej) => { if (!/^image\//.test(f.type || 'image/')) return rej(new Error('that isn’t an image')); const u = URL.createObjectURL(f), im = new Image();
      im.onerror = () => { URL.revokeObjectURL(u); rej(new Error('this browser can’t open it')); };
      im.onload = () => { URL.revokeObjectURL(u); const W = 1280, H = 720, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), k = Math.max(W / im.naturalWidth, H / im.naturalHeight);
        x.imageSmoothingQuality = 'high'; x.drawImage(im, (W - im.naturalWidth * k) / 2, (H - im.naturalHeight * k) / 2, im.naturalWidth * k, im.naturalHeight * k);
        let q = .85, out = c.toDataURL('image/jpeg', q); while (out.length > 700000 && q > .4) { q -= .1; out = c.toDataURL('image/jpeg', q); } res(out); };
      im.src = u; });
    // --- What's new: post short updates for the lobby, and choose which ones take turns in its top bar ---
    async function tabNews() {
      const el = B(); HA().innerHTML = ''; const NC = fs.collection('news'), CFG = cfgCol.doc('news'); let items = [], every = 8;
      try { const [qs, c] = await Promise.all([NC.get(), CFG.get().catch(() => null)]); items = qs.docs.map(d => Object.assign({ id: d.id }, d.data())).sort(newsSort); every = Math.max(4, Number(c && c.exists && c.data().every) || 8); } catch (x) { el.innerHTML = failMsg(x); return; }
      const rot = () => items.filter(n => n.rot), fail = (x, what) => toast('Couldn’t ' + what + ': ' + ((x && (x.code === 'permission-denied' ? 'the new database rules need publishing' : x.message)) || x));
      const secs = [4, 6, 8, 12, 20, 30];
      const nextLine = () => { const R = rot(); return !R.length ? 'Nothing is in the rotation, so the lobby doesn’t show What’s new. Switch one on below.' : R.length === 1 ? 'Only one update is in the rotation, so it stays put.' : `Fades from one to the next every ${every} seconds: ${R.map(n => '“' + esc(n.t) + '”').join(', then ')}.`; };
      const rowHTML = n => `<div class="nw-it" data-id="${esc(n.id)}"><span class="nw-grip" title="Drag to reorder" aria-label="Drag to reorder">⠿</span><div class="nw-tx"><b>${esc(n.t)}${n.badge ? '<em class="wn-new">New</em>' : ''}</b><div class="wn-d">${(window.pgMarkHTML || esc)(n.d || '')}</div>
        <small>${esc(n.byName || n.by || '')}${n.at ? ' · ' + esc(new Date(n.at).toLocaleDateString()) : ''}${n.link ? ' · links to ' + esc(n.link) : ''}</small></div>
        <span class="nw-acts"><label class="nw-rot${n.rot ? ' on' : ''}"><input type="checkbox" data-rot="${esc(n.id)}"${n.rot ? ' checked' : ''}><span class="nw-sw" aria-hidden="true"></span>In rotation</label><button class="adm-btn" data-ed="${esc(n.id)}">Edit</button><button class="adm-btn" data-rm="${esc(n.id)}">Remove</button></span></div>`;
      const form = (n, id) => `<div class="nw-f" id="${id}"><input class="ad-search" data-f="t" maxlength="200" placeholder="Headline, e.g. “Import from D&amp;D Beyond”" value="${esc((n && n.t) || '')}">
        <textarea class="ad-search pm-t" data-f="d" rows="4" maxlength="4000" placeholder="A line or two about it">${esc((n && n.d) || '')}</textarea><p class="adm-note nt-fmt">**bold** · *italic* · <code>-</code> for a list · web addresses become links</p>
        <input class="ad-search" data-f="link" maxlength="500" placeholder="Optional: a web address for “Read more” (https://…)" value="${esc((n && n.link) || '')}">
        <div class="row nw-opts"><label class="nw-ck"><input type="checkbox" data-f="badge"${!n || n.badge ? ' checked' : ''}> Show the New tag</label>${n ? '' : '<label class="nw-ck"><input type="checkbox" data-f="rot" checked> Put it in the rotation</label>'}<span class="nw-sp"></span>${n ? '<button class="adm-btn" data-f="x">Cancel</button>' : ''}<button class="adm-btn primary" data-f="ok"${n ? '' : ' disabled'}>${n ? 'Save changes' : 'Post to What’s new'}</button></div></div>`;
      const read = box => { const v = k => box.querySelector(`[data-f="${k}"]`); const link = v('link').value.trim();
        return { t: v('t').value.replace(/\s+/g, ' ').trim().slice(0, 200), d: v('d').value.trim().slice(0, 4000), link: /^https?:\/\/\S+$/i.test(link) ? link : '', badLink: !!link && !/^https?:\/\/\S+$/i.test(link), badge: v('badge').checked, rot: v('rot') ? v('rot').checked : undefined }; };
      el.innerHTML = `<h3 class="nt-h">How it looks in the lobby right now</h3>
        <div class="nwp"><div class="nwp-d"><div class="nwp-cap">On a computer, in the top bar</div><div class="nwp-scale"><div class="nwp-bar"><span class="nwp-logo"></span><div class="hd2-wn" id="nwp-bar"></div><span class="nwp-me">${(a => avaHTML(myName(), EMAIL, a.pic, '', '', a))(avaOf(ME))}<span><b>${esc(myName())}</b><small>${esc(EMAIL)}</small></span></span></div></div></div>
          <div class="nwp-m"><div class="nwp-cap">On a phone</div><div id="nwp-card"></div></div></div>
        <h3 class="nt-h">New update</h3>${form(null, 'nw-new')}
        <h3 class="nt-h">Posted</h3>
        <div class="nw-rotbar"><b>${rot().length} in rotation</b><label>Change every <select class="adm-sel" id="nw-every">${secs.map(s => `<option value="${s}"${s === every ? ' selected' : ''}>${s} seconds</option>`).join('')}</select></label><span class="adm-dim">The lobby pauses while someone points at it; the arrows, dots or a swipe still flip through by hand. “See all updates” lists every one, in or out of the rotation.</span></div>
        <div class="nw-list" id="nw-list">${items.length ? items.map(rowHTML).join('') : '<p class="adm-dim">Nothing posted yet.</p>'}</div>`;
      { const lg = root.querySelector('.adm-brand .hub-logo'), s = el.querySelector('.nwp-logo'); if (lg && s) s.appendChild(lg.cloneNode(true)); }
      const src = () => ({ items: rot(), every, all: items });
      if (tabNews.pv) tabNews.pv.forEach(p => p && p.stop()); tabNews.pv = [newsMount(el.querySelector('#nwp-bar'), 'bar', src), newsMount(el.querySelector('#nwp-card'), 'card', src)];
      { const sc = el.querySelector('.nwp-scale'), bar = sc && sc.querySelector('.nwp-bar'); if (sc && bar) { const fitPv = () => {}; fitPv(); new ResizeObserver(fitPv).observe(sc); new ResizeObserver(fitPv).observe(bar); } }
      const repaint = () => { tabNews.pv.forEach(p => p && p.paint()); el.querySelector('.nw-rotbar b').textContent = rot().length + ' in rotation'; };
      // posting
      const nb = el.querySelector('#nw-new'), ok = nb.querySelector('[data-f="ok"]'); const chk = () => { ok.disabled = !nb.querySelector('[data-f="t"]').value.trim(); }; nb.querySelector('[data-f="t"]').oninput = chk;
      ok.onclick = async () => { const v = read(nb); if (!v.t) return; if (v.badLink) return toast('The link needs to start with https://'); ok.disabled = true;
        const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6), ord = items.length ? Math.min(...items.map(n => n.ord != null ? n.ord : 0)) - 1 : 0;
        try { await NC.doc(id).set({ t: v.t, d: v.d, link: v.link, badge: v.badge, rot: !!v.rot, ord, at: Date.now(), by: EMAIL, byName: String((ME && ME.name) || EMAIL) }); pgLog('news_post', { target: 'everyone', tName: 'everyone', detail: v.t }); toast('Posted to What’s new.'); }
        catch (x) { ok.disabled = false; return fail(x, 'post it'); } if (TAB === 'news') tabNews(); };
      // the rotation, how often it changes, editing, removing
      el.querySelector('#nw-every').onchange = async e => { const s = Number(e.target.value); try { await CFG.set({ every: s }, { merge: true }); every = s; repaint(); toast('Updates now change every ' + s + ' seconds.'); } catch (x) { fail(x, 'save that'); } };
      el.querySelectorAll('[data-rot]').forEach(c => c.onchange = async () => { const n = items.find(x => x.id === c.dataset.rot); if (!n) return; const on = c.checked;
        try { await NC.doc(n.id).update({ rot: on }); n.rot = on; c.closest('.nw-rot').classList.toggle('on', on); repaint(); pgLog('news_rot', { target: 'everyone', tName: 'everyone', detail: (on ? 'into the rotation: ' : 'out of the rotation: ') + n.t }); } catch (x) { c.checked = !on; fail(x, 'change that'); } });
      el.querySelectorAll('[data-rm]').forEach(b => b.onclick = async () => { const n = items.find(x => x.id === b.dataset.rm); if (!n) return;
        if (!await ask('Remove this update?', `“${esc(n.t)}” comes off What’s new for everyone.`, 'Remove', true)) return;
        try { await NC.doc(n.id).delete(); pgLog('news_remove', { target: 'everyone', tName: 'everyone', detail: n.t }); toast('Removed.'); } catch (x) { return fail(x, 'remove it'); } if (TAB === 'news') tabNews(); });
      el.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => { const n = items.find(x => x.id === b.dataset.ed), row = b.closest('.nw-it'); if (!n) return;
        const w = document.createElement('div'); w.innerHTML = form(n, 'nw-ed'); const box = w.firstElementChild; row.replaceWith(box); box.querySelector('[data-f="t"]').focus();
        box.querySelector('[data-f="x"]').onclick = () => tabNews();
        box.querySelector('[data-f="ok"]').onclick = async e => { const v = read(box); if (!v.t) return toast('The headline can’t be empty.'); if (v.badLink) return toast('The link needs to start with https://'); e.currentTarget.disabled = true;
          try { await NC.doc(n.id).update({ t: v.t, d: v.d, link: v.link, badge: v.badge, editedAt: Date.now() }); pgLog('news_edit', { target: 'everyone', tName: 'everyone', detail: v.t }); toast('Saved.'); } catch (x) { e.currentTarget.disabled = false; return fail(x, 'save it'); } if (TAB === 'news') tabNews(); }; });
      // drag to reorder (the order the rotation goes in, and the order they're listed here)
      // Drag by the grip, the same way characters move in the lobby: the row lifts and follows the pointer (mouse or
      // finger), its place stays open as a gap, the others slide out of the way, and the page scrolls near the edges.
      const list = el.querySelector('#nw-list'); if (!list) return;
      const saveOrd = async () => { const ids = [...list.querySelectorAll(':scope > .nw-it')].map(x => x.dataset.id);
        const ch = ids.map((id, i) => [items.find(x => x.id === id), i]).filter(([n, i]) => n && n.ord !== i); if (!ch.length) return;
        try { const bt = fs.batch(); ch.forEach(([n, i]) => { n.ord = i; bt.update(NC.doc(n.id), { ord: i }); }); await bt.commit(); items.sort(newsSort); repaint(); } catch (x) { fail(x, 'save the order'); } };
      const slideN = (rows, mutate) => { const before = new Map(rows.map(x => [x, x.getBoundingClientRect().top])); mutate();
        rows.forEach(x => { const dy = before.get(x) - x.getBoundingClientRect().top; if (!dy) return; x.style.transition = 'none'; x.style.transform = `translateY(${dy}px)`; requestAnimationFrame(() => { x.style.transition = 'transform .18s ease'; x.style.transform = ''; }); }); };
      const scroller = n => { for (let p = n.parentElement; p && p !== document.body; p = p.parentElement) { const s = getComputedStyle(p).overflowY; if ((s === 'auto' || s === 'scroll') && p.scrollHeight > p.clientHeight) return p; } return null; };
      let ND = null;
      const step = () => { const d = ND; if (!d) return; d.raf = 0; const lr = list.getBoundingClientRect(), h = d.gh.offsetHeight;
        d.gh.style.top = Math.max(lr.top - 6, Math.min(lr.bottom - h + 6, d.y - d.dy)) + 'px';
        const rows = [...list.querySelectorAll(':scope > .nw-it')], peers = rows.filter(x => x !== d.r);
        if (peers.length) { const mid = d.y - d.dy + h / 2, tgt = peers.find(x => { const bb = x.getBoundingClientRect(); return mid < bb.top + bb.height / 2; }), last = peers[peers.length - 1];
          if (tgt ? d.r.nextElementSibling !== tgt : last.nextElementSibling !== d.r) slideN(peers, () => tgt ? tgt.before(d.r) : last.after(d.r)); }
        const sr = d.sc ? d.sc.getBoundingClientRect() : { top: 0, bottom: innerHeight }, by = v => d.sc ? d.sc.scrollBy(0, v) : scrollBy(0, v);
        if (d.y < sr.top + 70) { by(-8); d.raf = requestAnimationFrame(step); } else if (d.y > sr.bottom - 70) { by(8); d.raf = requestAnimationFrame(step); } };
      const move = e => { if (!ND) return; e.preventDefault(); ND.y = e.clientY; if (!ND.raf) ND.raf = requestAnimationFrame(step); };
      const end = () => { if (!ND) return; const d = ND; ND = null; if (d.raf) cancelAnimationFrame(d.raf); removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end);
        const pb = d.r.getBoundingClientRect(); d.gh.style.transition = 'top .16s ease, box-shadow .16s'; d.gh.style.top = pb.top + 'px'; d.gh.classList.remove('lift');
        setTimeout(() => { d.gh.remove(); d.r.classList.remove('nw-hold'); document.body.classList.remove('nwdragging'); saveOrd(); }, 170); };
      list.addEventListener('pointerdown', e => { const g = e.target.closest('.nw-grip'); if (!g || e.button > 0 || ND) return; const r = g.closest('.nw-it'); e.preventDefault();
        const b = r.getBoundingClientRect(), gh = r.cloneNode(true); gh.classList.add('nw-ghost', 'lift'); gh.removeAttribute('data-id');
        Object.assign(gh.style, { position: 'fixed', left: b.left + 'px', top: b.top + 'px', width: b.width + 'px', height: b.height + 'px', margin: 0, zIndex: 60, pointerEvents: 'none', boxSizing: 'border-box' });
        document.body.appendChild(gh); r.classList.add('nw-hold'); document.body.classList.add('nwdragging');
        ND = { r, gh, dy: e.clientY - b.top, y: e.clientY, raf: 0, sc: scroller(list) };
        addEventListener('pointermove', move, { passive: false }); addEventListener('pointerup', end); addEventListener('pointercancel', end); });
    }
    async function tabNotice() {
      const el = B(); HA().innerHTML = ''; let all = [], log = [];
      try { [all, log] = await Promise.all([usersCol.limit(2000).get().then(docs), noticesCol.orderBy('at', 'desc').limit(200).get().then(docs), quietP]); } catch (x) { el.innerHTML = failMsg(x); return; } seeOwners(all);
      const live = log.find(n => !n.endedAt) || null;
      const ppl = all.filter(u => counted(u.id)), seenWho = n => ppl.filter(u => u.noticeSeen === n.id).map(u => u.id), seenOf = n => seenWho(n).length,
        // how many it went to, not counting you or the Claude account (older notices counted everyone; they're adjusted)
        sentOf = n => !n.endedAt ? ppl.length /* the live notice reaches everyone, including accounts made after it went out */ : n.counted ? (n.sent || 0) : Math.max(0, (n.sent || 0) - (all.length - ppl.length)), seenPast = n => n.seenBy ? n.seenBy.filter(counted).length : (n.seen || 0), gotOf = n => all.filter(u => u.notice && u.notice.id === n.id);
      const stat = n => n.endedAt ? n.ended === 'revoked' ? 'Revoked' : 'Replaced' : 'Live';
      const row = n => `<tr><td>${when(n.at)}</td><td class="nt-txt">${esc(String(n.text || '').slice(0, 240))}${String(n.text || '').length > 240 ? '…' : ''}</td><td>${esc(n.byName || n.by || '')}</td><td><button class="linkbtn nt-seen" data-ntseen="${esc(n.id)}" title="Who’s seen it">${n.endedAt ? seenPast(n) : seenOf(n)} / ${sentOf(n)}</button></td><td><span class="adm-tag">${stat(n)}</span>${n.endedAt ? `<small class="adm-dim"> ${when(n.endedAt)}</small>` : ''}</td><td class="nt-acts"><button class="adm-btn sm" data-ntpv="${esc(n.id)}">Preview</button><button class="adm-btn sm" data-ntcp="${esc(n.id)}">Copy</button></td></tr>`;
      el.innerHTML = `<div class="adm-stats"><div class="adm-stat"><small>Goes to</small><b>${ppl.length}</b><span class="adm-statu">${ppl.length === 1 ? 'account' : 'accounts'}</span></div>${live ? `<button class="adm-stat nt-seenstat" data-ntseen="${esc(live.id)}" title="Who’s seen it"><small>Current notice seen by</small><b>${seenOf(live)} / ${sentOf(live)}</b></button>` : ''}</div>
        ${live ? `<div id="nt-cur"><p class="adm-note"><b>Current notice</b> (sent ${esc(new Date(live.at).toLocaleString())}${live.editedAt ? ', edited ' + esc(new Date(live.editedAt).toLocaleString()) : ''}):<br>“${esc(String(live.text).slice(0, 400))}${String(live.text).length > 400 ? '…' : ''}”</p><div class="row"><button class="adm-btn" id="nt-ed">Edit</button><button class="adm-btn" id="nt-rv">Revoke it</button></div></div>` : '<p class="adm-note">No notice is out right now.</p>'}
        <h3 class="nt-h">New notice</h3><textarea id="nt-t" class="ad-search pm-t" rows="7" placeholder="Your notice"></textarea>${NT_FMT}
        ${live ? '<p class="adm-note">Sending it replaces the current notice for anyone who hasn’t seen it yet.</p>' : ''}<div class="row"><label class="nt-wl">Window width ${ntWSel('nt-w')}</label><button class="adm-btn" id="nt-pv" disabled>Preview</button><button class="adm-btn primary" id="nt-ok" disabled>Send to everyone</button></div>
        <h3 class="nt-h">Past notices</h3>${log.length ? `<div class="adm-tw"><table class="adm-t nt-t"><thead><tr><th>Sent</th><th>Notice</th><th>By</th><th>Seen</th><th>Status</th><th></th></tr></thead><tbody>${log.map(row).join('')}</tbody></table></div>` : '<p class="adm-dim">None yet.</p>'}`;
      // ends the live notice: takes it off everyone who still holds it, and keeps how many saw it
      const end = async (n, how) => { const hold = gotOf(n);
        for (let i = 0; i < hold.length; i += 400) { const bt = fs.batch(); hold.slice(i, i + 400).forEach(u => bt.update(usersCol.doc(u.id), { notice: FV.delete() })); await bt.commit(); }
        await noticesCol.doc(n.id).update({ endedAt: Date.now(), ended: how, seen: seenOf(n), seenBy: seenWho(n) }); if (how === 'revoked') await cfgCol.doc('notice').delete(); };
      const ta = el.querySelector('#nt-t'), ok = el.querySelector('#nt-ok'), pv = el.querySelector('#nt-pv'); ta.oninput = () => { ok.disabled = pv.disabled = !ta.value.trim(); }; wireVid(el);
      pv.onclick = () => { const text = ta.value.trim().slice(0, 200000); if (text) window.pgPreview({ text, at: Date.now(), anon: true, w: Number(el.querySelector('#nt-w').value) }, 'notice'); };
      el.querySelectorAll('[data-ntpv]').forEach(b => b.onclick = () => { const n = log.find(x => x.id === b.dataset.ntpv); if (n) window.pgPreview({ text: n.text, at: n.at, anon: true, w: n.w }, 'notice'); });
      // Copy: the notice exactly as it was typed (formatting marks and all), ready to paste back in or anywhere else
      el.querySelectorAll('[data-ntcp]').forEach(b => b.onclick = () => { const n = log.find(x => x.id === b.dataset.ntcp); if (n) copyText(String(n.text || ''), b); });
      // Edit the notice that's out: anyone who hasn't seen it yet gets the new version; anyone who has isn't shown it again
      const ed = el.querySelector('#nt-ed');
      if (ed) ed.onclick = () => { const box = el.querySelector('#nt-cur');
        box.innerHTML = `<p class="adm-note"><b>Edit the current notice.</b> People who’ve already seen it won’t see it again; everyone who hasn’t gets this version.</p>
          <textarea id="ne-t" class="ad-search pm-t" rows="9">${esc(live.text || '')}</textarea>${NT_FMT}
          <div class="row"><label class="nt-wl">Window width ${ntWSel('ne-w', live.w)}</label><button class="adm-btn" id="ne-x">Cancel</button><button class="adm-btn" id="ne-pv">Preview</button><button class="adm-btn primary" id="ne-ok">Save changes</button></div>`;
        wireVid(box); const et = box.querySelector('#ne-t'), ev = () => ({ text: et.value.trim().slice(0, 200000), w: Number(box.querySelector('#ne-w').value) || 720 }); et.focus();
        box.querySelector('#ne-x').onclick = () => tabNotice();
        box.querySelector('#ne-pv').onclick = () => { const v = ev(); if (v.text) window.pgPreview({ text: v.text, at: live.at, anon: true, w: v.w }, 'notice'); };
        box.querySelector('#ne-ok').onclick = async e => { const v = ev(), b = e.currentTarget; if (!v.text) return toast('The notice can’t be empty.'); b.disabled = true;
          const m = { id: live.id, text: v.text, at: live.at, anon: true, w: v.w }, unseen = gotOf(live).filter(u => u.noticeSeen !== live.id);
          try { await noticesCol.doc(live.id).update({ text: v.text, w: v.w, editedAt: Date.now() }); await cfgCol.doc('notice').set(m);
            for (let i = 0; i < unseen.length; i += 400) { const bt = fs.batch(); unseen.slice(i, i + 400).forEach(u => bt.update(usersCol.doc(u.id), { notice: m })); await bt.commit(); }
            pgLog('notice_edit', { target: 'everyone', tName: 'everyone', detail: v.text }); toast('Notice updated for the ' + unseen.length + ' who haven’t seen it yet.'); }
          catch (x) { b.disabled = false; return toast('Couldn’t save it: ' + ((x && (x.code === 'permission-denied' ? 'the new database rules need publishing' : x.message)) || x)); }
          if (TAB === 'notice') tabNotice(); }; };
      // Who's seen a notice (and, while it's out, who hasn't yet)
      el.querySelectorAll('[data-ntseen]').forEach(b => b.onclick = () => { const n = log.find(x => x.id === b.dataset.ntseen); if (!n) return;
        const who = n.endedAt ? n.seenBy : seenWho(n);
        const m = { id: n.id, text: n.text, at: n.at, anon: true, w: n.w };
        const rv = n.endedAt ? null : { after: () => { if (TAB === 'notice') tabNotice(); },
          seen: async em => { await usersCol.doc(em).update({ noticeSeen: n.id }); const u = all.find(x => x.id === em); if (u) u.noticeSeen = n.id; pgLog('notice_mark_seen', { target: em, tName: (u && u.name) || em, detail: n.text }); },
          unseen: async em => { await usersCol.doc(em).update({ notice: Object.assign({}, m, { rs: Date.now() }), noticeSeen: FV.delete() }); const u = all.find(x => x.id === em); if (u) delete u.noticeSeen; pgLog('notice_resend', { target: em, tName: (u && u.name) || em }); } };
        whoSeen(all, n.text, who, n.endedAt ? null : ppl.map(u => u.id).filter(id => !(who || []).includes(id)), who ? '' : 'This notice ended before the list of who saw it was kept: ' + seenPast(n) + ' people saw it.', rv); });
      const rv = el.querySelector('#nt-rv');
      if (rv) rv.onclick = async () => { if (!await ask('Revoke this notice?', 'It disappears for everyone who hasn’t seen it yet (and closes if it’s on their screen). It stays in the log.', 'Revoke', true)) return;
        rv.disabled = true; try { await end(live, 'revoked'); pgLog('notice_revoke', { target: 'everyone', tName: 'everyone', detail: live.text }); toast('Notice revoked.'); } catch (x) { toast('Couldn’t revoke it: ' + ((x && (x.code === 'permission-denied' ? 'the new database rules need publishing' : x.message)) || x)); } if (TAB === 'notice') tabNotice(); };
      ok.onclick = async () => { const text = ta.value.trim().slice(0, 200000); if (!text) return;
        if (!await ask('Send this notice to everyone?', `It pops up once for all ${ppl.length} accounts, from “Adventurer’s Tome”.${live ? ' It replaces the current notice for anyone who hasn’t seen it.' : ''}`, 'Send to everyone')) return;
        ok.disabled = true; ok.textContent = 'Sending…';
        const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6), m = { id, text, at: Date.now(), anon: true, w: Number(el.querySelector('#nt-w').value) || 720 };
        try { await noticesCol.doc(id).set({ text, w: m.w, at: m.at, by: EMAIL, byName: String((ME && ME.name) || EMAIL), sent: ppl.length, counted: true });
          if (live) await noticesCol.doc(live.id).update({ endedAt: Date.now(), ended: 'replaced', seen: seenOf(live), seenBy: seenWho(live) });
          await cfgCol.doc('notice').set(m); /* the one that's out, for accounts made after it was sent (shown after the welcome) */
          for (let i = 0; i < all.length; i += 400) { const bt = fs.batch(); all.slice(i, i + 400).forEach(u => bt.update(usersCol.doc(u.id), u.id === EMAIL ? { notice: m, noticeSeen: id } : { notice: m })); /* (the sender has seen it) */ await bt.commit(); }
          pgLog('notice', { target: 'everyone', tName: 'everyone', detail: text }); toast('Notice sent to ' + ppl.length + ' accounts.'); }
        catch (x) { ok.disabled = false; ok.textContent = 'Send to everyone'; toast('Couldn’t send it: ' + ((x && (x.code === 'permission-denied' ? 'the new database rules need publishing' : x.message)) || x)); return; }
        if (TAB === 'notice') tabNotice(); };
    }
    // --- Tickets (bug reports, feature requests, feedback, help), like a simple Jira: each has a number of its type's own (BUG-12, FEAT-3, FDBK-1, HELP-7), a type and a
    // status (To do → In progress → Possibly fixed → Done, or Won't do), a history of every change, and a thread you and
    // its sender both write in. The list filters and searches; clicking one opens its page. ---
    const bugsAdm = fs.collection('bugs'), bugSeqA = fs.collection('config').doc('bugseq'); let BROWS = null, BLIVE = null, BCHECKED = Number(ME && ME.bugsCheckedAt) || 0; // (new = sent or answered since you last looked)
    const BF = { st: 'open', ty: '', q: '' }; const BSEL = new Set(); let BBULK = false; let BTID = '', BEVOFF = null, BEVS = [], BNUMFAIL = null, BNUMMING = false, BDRAFT = {}, BPICS = [], BPBUSY = 0;
    const tNew = b => (Number(b.rAt || b.at) || 0) > Math.max(Number(b.aSeen) || 0, BCHECKED);
    const tUpd = b => Math.max(Number(b.upd) || 0, Number(b.rAt) || 0, Number(b.at) || 0);
    const tyChipA = b => `<span class="pgt-ty" data-ty="${PGT.ty(b)}">${PGT.ICON[PGT.ty(b)]}${PGT.TY[PGT.ty(b)]}</span>`, stChipA = (s, txt) => `<span class="pgt-st" data-st="${s}">${txt || PGT.ST[s]}</span>`;
    const bugBadge = () => { const t = root.querySelector('[data-tab="bugs"]'); if (!t) return; const bd = t.querySelector('.adm-badge'); if (BUGN && !bd) t.insertAdjacentHTML('beforeend', `<b class="adm-badge">${BUGN}</b>`); else if (bd) BUGN ? (bd.textContent = BUGN) : bd.remove(); };
    const bugsLive = () => { if (!BLIVE) BLIVE = bugsAdm.orderBy('at', 'desc').limit(500).onSnapshot(qs => { BROWS = docs(qs); BUGN = BROWS.filter(tNew).length; bugBadge(); numberOld(); if (TAB === 'bugs') paintBugs();
      Promise.all([...new Set(BROWS.map(b => b.by))].filter(em => em && !PICS[em]).map(picFor)).then(n => { if (n.length && TAB === 'bugs') paintBugs(); }); }, x => { const l = B() && B().querySelector('#bg-l'); if (l) l.innerHTML = failMsg(x); }); };
    // Reports sent before tickets had numbers (or while the database couldn't hand one out) get the next numbers for their
    // type, oldest first, and their status in the new names (Open → To do, Fixed → Done, Declined → Won't do).
    async function numberOld() { if (BNUMMING || !BROWS) return; const L = BROWS.filter(b => !b.num).sort((a, b) => (a.at || 0) - (b.at || 0)); if (!L.length) return; BNUMMING = true;
      try { for (const b of L) await fs.runTransaction(async tx => { const s = await tx.get(bugSeqA), d = await tx.get(bugsAdm.doc(b.id)); if (!d.exists || d.data().num) return; const ty = PGT.ty(d.data()), n = (s.exists ? Number(s.data()[ty]) || 0 : 0) + 1;
          tx.set(bugSeqA, { [ty]: n }, { merge: true }); tx.update(bugsAdm.doc(b.id), { num: n, status: PGT.st(b), type: ty }); }); BNUMFAIL = null; }
      catch (x) { console.warn('ticket numbers', x); BNUMFAIL = x; if (TAB === 'bugs') paintBugs(); } BNUMMING = false; }
    setInterval(() => { if (BNUMFAIL && !document.hidden) numberOld(); }, 60000); // (the rules may have been published since)
    const browserOf = ua => { ua = String(ua || ''); const b = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : ''; return [b, /iPhone|iPad|Android/.test(ua) ? 'phone' : ''].filter(Boolean).join(' · '); };
    function tabBugs() { const el = B(); HA().innerHTML = ''; bugsLive(); if (BNUMFAIL) numberOld();
      el.innerHTML = `<div class="adm-filters">${toolbar('bg-q', 'Search tickets: BUG-12, words, a name or an email', BF.q)}<div class="adm-fsels">
          ${fsel('bg-st', 'Status', [['', 'Open (not done)'], ['todo', PGT.ST.todo], ['progress', PGT.ST.progress], ['maybe', PGT.ST.maybe], ['done', PGT.ST.done], ['wont', PGT.ST.wont], ['all', 'Any status']], BF.st === 'open' ? '' : BF.st)}
          ${fsel('bg-ty', 'Type', [['', 'Any type'], ['bug', PGT.TY.bug], ['feature', PGT.TY.feature], ['feedback', PGT.TY.feedback], ['help', PGT.TY.help]], BF.ty)}</div></div><div id="bg-l"><div class="sk-auto" data-k="adm-bugs-t"></div></div>`;
      const q = el.querySelector('#bg-q'); let t = null; q.oninput = () => { clearTimeout(t); t = setTimeout(() => { BF.q = q.value; paintBugs(); }, 150); };
      el.querySelector('#bg-st').onchange = e => { BF.st = e.target.value || 'open'; paintBugs(); }; el.querySelector('#bg-ty').onchange = e => { BF.ty = e.target.value; paintBugs(); };
      if (BROWS) paintBugs(); }
    // A ticket's attachments, as blob URLs (never the stored string itself as a link): pictures shown, anything else downloaded.
    const bugAtt = id => window.pgBugFiles(bugsAdm.doc(id));
    // Download for Claude: one zip with every open ticket written out in reports.txt (number, type, status, summary,
    // details, who, when, where, and its thread) and all their attachments as files, named so the text points to them.
    const crcT = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
    const crc32 = u => { let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i++) c = crcT[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
    // a plain zip (files stored as they are — pictures are already compressed)
    function zipOf(files) { const enc = new TextEncoder(), parts = [], cen = []; let off = 0; const d = new Date(), dt = ((d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1)), dd = (((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate());
      files.forEach(f => { const nm = enc.encode(f.name), data = f.data, crc = crc32(data), h = new DataView(new ArrayBuffer(30));
        [[0, 0x04034b50, 4], [4, 20, 2], [6, 0x0800, 2], [8, 0, 2], [10, dt, 2], [12, dd, 2], [14, crc, 4], [18, data.length, 4], [22, data.length, 4], [26, nm.length, 2], [28, 0, 2]].forEach(([o, v, n]) => n === 4 ? h.setUint32(o, v, true) : h.setUint16(o, v, true));
        const c = new DataView(new ArrayBuffer(46)); [[0, 0x02014b50, 4], [4, 20, 2], [6, 20, 2], [8, 0x0800, 2], [10, 0, 2], [12, dt, 2], [14, dd, 2], [16, crc, 4], [20, data.length, 4], [24, data.length, 4], [28, nm.length, 2], [30, 0, 2], [32, 0, 2], [34, 0, 2], [36, 0, 2], [38, 0, 4], [42, off, 4]].forEach(([o, v, n]) => n === 4 ? c.setUint32(o, v, true) : c.setUint16(o, v, true));
        parts.push(h, nm, data); cen.push(c, nm); off += 30 + nm.length + data.length; });
      const csz = cen.reduce((t, x) => t + x.byteLength, 0), e = new DataView(new ArrayBuffer(22)); [[0, 0x06054b50, 4], [8, files.length, 2], [10, files.length, 2], [12, csz, 4], [16, off, 4]].forEach(([o, v, n]) => n === 4 ? e.setUint32(o, v, true) : e.setUint16(o, v, true));
      return new Blob([...parts, ...cen, e], { type: 'application/zip' }); }
    const dataBytes = d => { const k = d.indexOf(','), bin = atob(d.slice(k + 1)), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; };
    async function bugZip(btn) {
      const rows = BROWS.filter(b => !PGT.closed(b)).slice().sort((a, b) => (a.num || 1e9) - (b.num || 1e9) || (a.at || 0) - (b.at || 0)); if (!rows.length) return;
      btn.disabled = true; const t0 = btn.textContent; btn.textContent = 'Packing…';
      try { const day = t => t ? new Date(t).toLocaleString(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '';
        const files = [], lines = [];
        for (let i = 0; i < rows.length; i++) { const b = rows[i], tag = PGT.key(b) || 'report-' + (i + 1), att = b.files ? await bugAtt(b.id) : [], names = [];
          for (let k = 0; k < att.length; k++) { const f = att[k], ext = (String(f.name).match(/\.([a-z0-9]{1,5})$/i) || [, f.img ? 'png' : 'bin'])[1].toLowerCase();
            try { const data = new Uint8Array(await f.blob.arrayBuffer()); const nm = `${tag}-${f.img ? 'picture' : 'file'}-${k + 1}.${ext}`; files.push({ name: nm, data }); names.push(nm); } catch (x) {} }
          const evs = await bugsAdm.doc(b.id).collection('events').orderBy('at').get().then(qs => qs.docs.map(d => d.data()), () => []); const thread = [];
          evs.forEach((e, j) => { if (e.kind === 'status') thread.push(`   - ${day(e.at)} ${e.name || 'Admin'} moved it to ${PGT.ST[e.to] || e.to}${e.text ? ': ' + e.text : ''}`);
            else if (e.kind === 'check') thread.push(`   - ${day(e.at)} ${b.byName || 'The sender'} said ${e.text === 'works' ? 'the fix works' : 'it is STILL BROKEN'}`);
            else if (e.kind === 'comment') { const pn = []; (e.pics || []).forEach((p, k) => { try { const nm = `${tag}-reply-${j + 1}-picture-${k + 1}.${(String(p.data).match(/^data:image\/(\w+)/) || [, 'png'])[1].replace('jpeg', 'jpg')}`; files.push({ name: nm, data: dataBytes(p.data) }); pn.push(nm); } catch (x) {} });
              thread.push(`   - ${day(e.at)} ${e.admin ? (e.name || 'Admin') + ' (team)' : (e.name || b.byName || 'The sender')}: ${String(e.text || '').replace(/\n/g, '\n     ')}${pn.length ? ` [${pn.join(', ')}]` : ''}`); } });
          lines.push([`${tag} · ${PGT.TY[PGT.ty(b)]} · ${PGT.ST[PGT.st(b)]}${PGT.st(b) === 'maybe' && b.check && (b.checkAt || 0) >= (b.maybeAt || 0) ? (b.check === 'works' ? ' (they say it works now)' : ' (they say it is STILL BROKEN)') : ''}`, `   ${b.sum || '(no summary)'}`, b.desc ? '   ' + String(b.desc).replace(/\n/g, '\n   ') : '', `   From: ${b.byName || b.by || 'someone'}${b.by && b.byName ? ` (${b.by})` : ''} · ${day(b.at)}`,
            `   Where: ${[b.ch, b.where, browserOf(b.ua)].filter(Boolean).join(' · ') || '—'}`, b.ua ? `   Browser: ${b.ua}` : '', names.length ? `   Attached: ${names.join(', ')}` : b.files ? '   (its attachments didn\'t come through)' : '', thread.length ? '   Thread:\n' + thread.join('\n') : ''].filter(Boolean).join('\n')); }
        const txt = `Open tickets from Adventurer's Tome — ${rows.length} ticket${rows.length === 1 ? '' : 's'}, downloaded ${day(Date.now())}\n\n` + lines.join('\n\n') + '\n';
        files.unshift({ name: 'reports.txt', data: new TextEncoder().encode(txt) });
        const a = document.createElement('a'), u = URL.createObjectURL(zipOf(files)); a.href = u; a.download = `bug-reports-${new Date().toISOString().slice(0, 10)}.zip`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
        toast(`Downloaded ${rows.length} open ticket${rows.length === 1 ? '' : 's'}${files.length > 1 ? ` with ${files.length - 1} attachment${files.length === 2 ? '' : 's'}` : ''} — attach the zip to Claude.`);
      } catch (x) { toast('Couldn\'t make the zip: ' + (x && x.message || x)); }
      btn.disabled = false; btn.textContent = t0; }
    const rulesMsg = () => `<div class="tq-warn"><b>Tickets couldn’t be given numbers yet.</b> ${BNUMFAIL && BNUMFAIL.code === 'permission-denied' ? 'Publish the new database rules (<code>firestore.rules</code> in the repo), then reload this page.' : 'It’ll try again in a minute.'} <small class="adm-dim">(${esc((BNUMFAIL && (BNUMFAIL.code || BNUMFAIL.message)) || '')})</small></div>`;
    function paintBugs() { const l = B() && B().querySelector('#bg-l'); if (!l || !BROWS) return; if (TAB === 'bugs' && BTID) paintTicketA(); else if (BTID) tqClose();
      if (TAB === 'bugs') { const nOpen = BROWS.filter(b => !PGT.closed(b)).length;
        HA().innerHTML = (nOpen ? `<button class="adm-btn" id="bg-copy" title="Download every open ticket with its details, thread and attachments as one zip, to attach to Claude">Download ${nOpen} open for Claude</button>` : '') + (BUGN ? '<button class="adm-btn primary" id="bg-seen">Mark all as read</button>' : '');
        const cb = HA().querySelector('#bg-copy'); if (cb) cb.onclick = () => bugZip(cb); const sb = HA().querySelector('#bg-seen');
        if (sb) sb.onclick = async () => { const t = Date.now(); try { await UREF.update({ bugsCheckedAt: t }); BCHECKED = t; BUGN = 0; bugBadge(); paintBugs(); toast('Marked as read.'); } catch (x) { toast('Couldn\'t save that: ' + (x.message || x)); } }; }
      const q = BF.q.trim().toLowerCase(), rows = BROWS.filter(b => { const s = PGT.st(b); if (BF.st === 'open' ? PGT.closed(b) : BF.st !== 'all' && s !== BF.st) return false; if (BF.ty && PGT.ty(b) !== BF.ty) return false;
        return !q || [PGT.key(b), b.sum, b.desc, b.byName, b.by].some(v => String(v || '').toLowerCase().includes(q)); }).sort((a, b) => tUpd(b) - tUpd(a));
      const cnt = B().querySelector('#bg-q-n'); if (cnt) cnt.textContent = rows.length + (rows.length === 1 ? ' ticket' : ' tickets');
      const vis = new Set(rows.map(b => b.id)); [...BSEL].forEach(id => vis.has(id) || BSEL.delete(id)); const nSel = BSEL.size, allOn = rows.length && nSel === rows.length;
      const bar = rows.length ? `<div class="tq-bulk${nSel ? ' on' : ''}"><label class="tq-all"><input type="checkbox" id="tq-all"${allOn ? ' checked' : ''}${BBULK ? ' disabled' : ''}><span>${BBULK ? 'Changing…' : nSel ? `${nSel} selected` : 'Select all'}</span></label>${nSel && !BBULK ? `<span class="tq-bk-l">Set status</span><span class="tq-bk-b">${['todo', 'progress', 'maybe', 'done', 'wont'].map(k => `<button type="button" class="adm-btn" data-bst="${k}">${PGT.ST[k]}</button>`).join('')}</span><button type="button" class="tq-bk-x" id="tq-none">Clear</button>` : ''}</div>` : '';
      l.innerHTML = (BNUMFAIL ? rulesMsg() : '') + bar + (rows.length ? `<div class="adm-tw"><table class="adm-t tq-t"><thead><tr><th class="tq-sel" aria-label="Select"></th><th>Ticket</th><th>Type</th><th>Summary</th><th>From</th><th>Status</th><th>Updated</th></tr></thead><tbody>${rows.map(b => { const s = PGT.st(b), chk = s === 'maybe' && b.check && (b.checkAt || 0) >= (b.maybeAt || 0) ? b.check : '';
          return `<tr class="tq-row${tNew(b) ? ' new' : ''}${BSEL.has(b.id) ? ' sel' : ''}" data-tid="${esc(b.id)}" tabindex="0"><td class="tq-sel"><input type="checkbox" aria-label="Select ${esc(PGT.key(b) || 'ticket')}"${BSEL.has(b.id) ? ' checked' : ''}${BBULK ? ' disabled' : ''}></td><td class="tq-k"><span class="pgt-key">${esc(PGT.key(b) || '—')}</span></td><td>${tyChipA(b)}</td>
          <td class="bg-txt">${tNew(b) ? `<span class="adm-tag bg-new">${(Number(b.rAt) || 0) > (Number(b.at) || 0) ? 'New reply' : 'New'}</span> ` : ''}<b>${esc(b.sum)}</b>${chk ? `<div class="bg-check ${chk === 'works' ? 'ok' : 'bad'}">${chk === 'works' ? 'They say it works now' : 'They say it’s still broken'}</div>` : ''}</td>
          <td><span class="adm-who">${ava(b.byName, b.by)}<span><b>${esc(b.byName || b.by)}</b><small class="adm-mail">${esc(b.by)}</small></span></span></td><td>${stChipA(s)}</td><td>${when(tUpd(b))}</td></tr>`; }).join('')}</tbody></table></div>`
        : `<p class="adm-empty">${BROWS.length ? 'No tickets match.' : 'No tickets yet.'}</p>`);
      l.querySelectorAll('.tq-row').forEach(tr => { const go = () => { BTID = tr.dataset.tid; paintTicketA(); }; tr.onclick = e => { if (e.target.closest('.tq-sel')) { if (BBULK) return; const id = tr.dataset.tid; BSEL.has(id) ? BSEL.delete(id) : BSEL.add(id); paintBugs(); return; } if (!e.target.closest('a')) go(); }; tr.onkeydown = e => { if (e.key === 'Enter' && !e.target.closest('.tq-sel')) go(); }; });
      const ca = l.querySelector('#tq-all'); if (ca) ca.indeterminate = !!nSel && !allOn; if (ca) ca.onchange = () => { if (ca.checked) rows.forEach(b => BSEL.add(b.id)); else BSEL.clear(); paintBugs(); };
      const cn = l.querySelector('#tq-none'); if (cn) cn.onclick = () => { BSEL.clear(); paintBugs(); };
      l.querySelectorAll('[data-bst]').forEach(bt => bt.onclick = () => bulkStatus(bt.dataset.bst)); }
    // Several tickets to one status at once: each changes exactly as it would on its own page (its reporter gets the
    // same note, its history the same entry). Won't do asks for one reason, used for all of them.
    async function bulkStatus(to) { const L = BROWS.filter(b => BSEL.has(b.id) && PGT.st(b) !== to); if (!L.length) { BSEL.clear(); paintBugs(); toast(`They’re already ${PGT.ST[to]}.`); return; }
      let why = ''; if (to === 'wont') { why = await askReason({ sum: L.length === 1 ? L[0].sum : `${L.length} tickets`, byName: L.length === 1 ? (L[0].byName || L[0].by) : 'Each reporter' }); if (why === null) return; }
      BBULK = true; paintBugs(); let ok = 0, bad = null;
      for (const b of L) { try { await tkStatus(b, to, { why, quiet: true }); ok++; } catch (y) { bad = y; } }
      BBULK = false; BSEL.clear(); paintBugs();
      toast(bad ? `Changed ${ok} of ${L.length}. The rest failed: ` + ((bad.code === 'permission-denied' ? 'the new database rules need publishing' : bad.message) || bad) : `${ok} ticket${ok === 1 ? '' : 's'} now ${PGT.ST[to]}. ${ok === 1 ? 'The reporter gets' : 'Each reporter gets'} a note${to === 'maybe' ? ' asking whether it works now' : ''}.`); }
    // ---- one ticket's page ----
    const FLOW = { todo: [['progress', 'Start progress', 'primary'], ['maybe', 'Possibly fixed'], ['done', 'Done'], ['wont', 'Won’t do']], progress: [['maybe', 'Possibly fixed', 'primary'], ['done', 'Done'], ['todo', 'Back to To do'], ['wont', 'Won’t do']],
      maybe: [['done', 'Done', 'primary'], ['progress', 'Back to In progress'], ['wont', 'Won’t do']], done: [['todo', 'Reopen']], wont: [['todo', 'Reopen']] };
    const tkName = () => String(myName() || EMAIL).slice(0, 60);
    async function tkStatus(b, to, o = {}) { const from = PGT.st(b); let why = o.why || '';
      if (to === 'wont' && o.why == null) { why = await askReason(b); if (why === null) return; }
      const t = Date.now(), up = { status: to, upd: t, aSeen: t, seen: false, note: { k: 'status', to } };
      if (to === 'maybe') Object.assign(up, { maybeAt: t, maybeBy: EMAIL, check: FV.delete(), checkAt: FV.delete() }); if (to === 'done') Object.assign(up, { fixedAt: t, fixedBy: EMAIL }); if (to === 'wont') Object.assign(up, { declinedAt: t, declinedBy: EMAIL, reason: why });
      if (to === 'todo') Object.assign(up, { reason: FV.delete() });
      if (o.quiet) { await bugsAdm.doc(b.id).update(up); bugsAdm.doc(b.id).collection('events').add({ at: t, by: EMAIL, name: tkName(), admin: true, kind: 'status', from, to, text: why || '' }).catch(() => {}); return; }
      try { await bugsAdm.doc(b.id).update(up); bugsAdm.doc(b.id).collection('events').add({ at: t, by: EMAIL, name: tkName(), admin: true, kind: 'status', from, to, text: why || '' }).catch(() => {});
        toast(`${PGT.key(b) || 'Ticket'} is now ${PGT.ST[to]}. ${b.byName || b.by || 'They'} will get a note${to === 'maybe' ? ' asking whether it works now' : ''}.`); }
      catch (y) { toast('Couldn’t do that: ' + ((y && (y.code === 'permission-denied' ? 'the new database rules need publishing' : y.message)) || y)); } }
    // A ticket opens in a window over the list, laid out like a Jira issue: its key at the top, the title, "Key details"
    // (who raised it, from where, the description and attachments), then Activity (history and replies, with a reply
    // box); on the right, the status button and a Details panel, with when it was created and updated underneath.
    const tqClose = () => { BTID = ''; if (BEVOFF) { BEVOFF(); BEVOFF = null; } const w = document.querySelector('.tq-win'); if (w) { w.classList.add('out'); setTimeout(() => w.remove(), 160); } document.removeEventListener('keydown', tqKey, true); };
    // the reporter picker's state while it's open (it survives the window redrawing as the ticket updates)
    let RPK = null;
    const tqKey = e => { if (e.key === 'Escape' && CED) { e.preventDefault(); e.stopPropagation(); CED = null; paintTicketA(); return; }
      if (e.key === 'Escape' && EDT) { e.preventDefault(); e.stopPropagation(); EDT = null; paintTicketA(); return; }
      if (e.key === 'Escape' && RPK) { e.preventDefault(); e.stopPropagation(); RPK = null; paintTicketA(); return; }
      if (e.key === 'Escape' && !document.querySelector('.hub-modal.on, .bg-view')) { const m = document.querySelector('.tq-stmenu:not([hidden])'); if (m) { m.hidden = true; e.stopPropagation(); return; } e.stopPropagation(); tqClose(); } };
    const IC = d => `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
    function rpkRows(b) { if (!RPK.rows) return '<p class="tq-rpk-m">Searching…</p>'; if (!RPK.rows.length) return '<p class="tq-rpk-m">No one matches.</p>';
      return RPK.rows.map(([em, nm], k) => `<button type="button" role="option" tabindex="-1" class="tq-rpk-o${k === RPK.hi ? ' hi' : ''}" data-em="${esc(em)}" data-nm="${esc(nm || '')}" aria-selected="${k === RPK.hi}">${ava(nm, em)}<span><b>${esc(nm || em.split('@')[0])}</b><small>${esc(em)}</small></span>${em === b.by ? '<svg class="tq-rpk-ok" viewBox="0 0 24 24" aria-label="Current reporter"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' : ''}</button>`).join(''); }
    async function rpkFind(q) { const me = RPK; if (!me) return; const v = String(q || '').trim().toLowerCase(); let rows = [];
      try { const r = await findUsers(v); rows = r.docs.map(d => [d.id, String(d.data().name || '')]); } catch (e) { rows = []; }
      if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v) && !rows.some(x => x[0] === v)) rows.push([v, '']);
      const b = BROWS.find(x => x.id === me.tid); if (b && !v && b.by) { const cur = rows.find(x => x[0] === b.by) || [b.by, b.byName || '']; rows = [cur].concat(rows.filter(x => x[0] !== b.by)); } // (the current one first when nothing's typed)
      if (RPK !== me || me.q.trim().toLowerCase() !== v) return; me.rows = rows.slice(0, 25); me.hi = Math.max(0, Math.min(me.hi, me.rows.length - 1)); paintTicketA(); }
    // which Activity tab is showing, and the summary or description being edited (kept while the window redraws)
    let BTAB = 'c', EDT = null, CED = null, CDEL = null, CDELT = null;
    // which sections are folded away (kept for next time)
    const FOLD = (() => { try { return JSON.parse(localStorage.getItem('pg-tq-fold') || '{}') || {}; } catch (e) { return {}; } })();
    // Editing a comment: it's replaced by a copy with the new words (same time, same person), marked edited.
    async function cedSave(b) { if (!CED) return; const e0 = BEVS.find(x => x.id === CED.id), v = CED.v.replace(/\s+$/, '').slice(0, 10000); CED = null;
      if (!e0 || v === (e0.text || '') || (!v && !(e0.pics || []).length)) return paintTicketA();
      const col = bugsAdm.doc(b.id).collection('events'), nu = Object.assign({}, e0, { text: v, edAt: Date.now(), edBy: EMAIL }); delete nu.id;
      try { await col.add(nu); await col.doc(e0.id).delete(); } catch (y) { toast('Couldn’t save that: ' + (y.message || y)); paintTicketA(); } }
    async function cDelete(b, id) { CDEL = null; try { await bugsAdm.doc(b.id).collection('events').doc(id).delete(); } catch (y) { toast('Couldn’t delete it: ' + (y.message || y)); paintTicketA(); } }
    async function edSave(b) { if (!EDT) return; const f = EDT.f, v = f === 'sum' ? EDT.v.replace(/\s+/g, ' ').trim().slice(0, 120) : EDT.v.replace(/\s+$/, '').slice(0, 20000), old = f === 'sum' ? (b.sum || '') : (b.desc || '');
      if (f === 'sum' && !v) return toast('The summary can’t be empty.');
      EDT = null; if (v === old) return paintTicketA(); const t = Date.now(); b[f] = v; paintTicketA();
      try { await bugsAdm.doc(b.id).update({ [f]: v, upd: t, aSeen: t });
        bugsAdm.doc(b.id).collection('events').add({ at: t, by: EMAIL, name: tkName(), admin: true, kind: 'edit', field: f, from: f === 'sum' ? old.slice(0, 120) : '' }).catch(() => {}); }
      catch (y) { b[f] = old; paintTicketA(); toast('Couldn’t save that: ' + (y.message || y)); } }
    async function rpkPick(b, em, nm) { em = String(em || '').trim().toLowerCase(); RPK = null; if (!em || em === b.by) return paintTicketA();
      nm = String(nm || nameOf(em) || em.split('@')[0]).slice(0, 60); const t = Date.now(), old = { by: b.by, byName: b.byName }; Object.assign(b, { by: em, byName: nm }); paintTicketA();
      try { await bugsAdm.doc(b.id).update({ by: em, byName: nm, upd: t, aSeen: t });
        bugsAdm.doc(b.id).collection('events').add({ at: t, by: EMAIL, name: tkName(), admin: true, kind: 'reporter', from: old.by || '', to: em, text: `${old.byName || old.by || 'someone'} → ${nm}` }).catch(() => {}); }
      catch (y) { Object.assign(b, old); paintTicketA(); toast('Couldn’t change the reporter: ' + (y.message || y)); } }
    function paintTicketA() {
      const b = BROWS.find(x => x.id === BTID); let w = document.querySelector('.tq-win');
      if (!b) { if (w) tqClose(); return; }
      if (!w) { w = document.createElement('div'); w.className = 'tq-win'; w.innerHTML = '<div class="tq-card" role="dialog" aria-modal="true" aria-label="Ticket"></div>'; document.body.appendChild(w);
        w.addEventListener('mousedown', e => { if (e.target === w) tqClose(); }); document.addEventListener('keydown', tqKey, true); }
      const card = w.querySelector('.tq-card');
      if (!BEVOFF || BEVOFF.id !== b.id) { if (BEVOFF) BEVOFF(); BEVS = []; BPICS = []; const off = bugsAdm.doc(b.id).collection('events').orderBy('at').onSnapshot(qs => { BEVS = qs.docs.map(d => Object.assign({ id: d.id }, d.data())); if (TAB === 'bugs' && BTID === b.id) paintTicketA(); }, () => {}); BEVOFF = () => off(); BEVOFF.id = b.id;
        if (tNew(b)) bugsAdm.doc(b.id).update({ aSeen: Date.now() }).catch(() => {}); }
      const s = PGT.st(b), ta0 = card.querySelector('.tq-reply textarea'), foc = ta0 && document.activeElement === ta0 ? [ta0.selectionStart, ta0.selectionEnd] : null; if (ta0) BDRAFT[b.id] = ta0.value;
      const sc = card.querySelector('.tq-left'), y = sc ? sc.scrollTop : 0, chk = s === 'maybe' && b.check && (b.checkAt || 0) >= (b.maybeAt || 0) ? b.check : '';
      const long = t => t ? new Date(Number(t)).toLocaleString(undefined, { month: 'long', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '—';
      const ev = e => { const at = PGT.day(e.at, true);
        if (e.kind === 'status') return `<li class="pgt-ev sys">${esc(e.name || 'An admin')} moved it ${e.from ? `from ${stChipA(e.from)} ` : ''}to ${stChipA(e.to)}<small>${at}</small>${e.text ? `<div class="pgt-msg">${esc(e.text)}</div>` : ''}</li>`;
        if (e.kind === 'type') return `<li class="pgt-ev sys">${esc(e.name || 'An admin')} changed it to ${PGT.TY[e.to] || esc(e.to)}${e.text ? ` (${esc(e.text)})` : ''}<small>${at}</small></li>`;
        if (e.kind === 'edit') return `<li class="pgt-ev sys">${esc(e.name || 'An admin')} ${e.field === 'desc' ? 'updated the description' : `changed the summary${e.from ? ` from “${esc(e.from)}”` : ''}`}<small>${at}</small></li>`;
        if (e.kind === 'reporter') return `<li class="pgt-ev sys">${esc(e.name || 'An admin')} changed the reporter (${esc(e.text || e.to || '')})<small>${at}</small></li>`;
        if (e.kind === 'check') return `<li class="pgt-ev sys ${e.text === 'works' ? 'ok' : 'bad'}">${esc(e.name || b.byName || 'The sender')} said ${e.text === 'works' ? 'the fix works' : 'it’s still broken'}<small>${at}</small></li>`;
        const ced = CED && CED.id === e.id, del = CDEL === e.id;
        return `<li class="pgt-ev pgt-chat${e.admin ? ' team' : ''}${ced ? ' editing' : ''}" data-cev="${esc(e.id)}">${ava(e.name, e.by)}<div class="pgt-who"><b>${esc(e.name || e.by || '')}</b>${e.own || ownerEm(e.by) || (IS_OWNER && e.by === EMAIL) ? TOME_BADGE : e.admin ? '<i class="pgt-team">Team</i>' : ''}<small>${at}${e.edAt ? ' <i class="pgt-edited" title="Edited ' + esc(PGT.day(e.edAt, true)) + '">(edited)</i>' : ''}</small></div>
          ${ced ? '' : `<div class="pgt-cacts">${del ? `<button type="button" class="pgt-cdel go" data-cdel="${esc(e.id)}">Delete?</button>` : `<button type="button" class="pgt-ca" data-cedit="${esc(e.id)}" title="Edit" aria-label="Edit comment">${IC('<path d="M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4"/>')}</button><button type="button" class="pgt-ca bad" data-cdel="${esc(e.id)}" title="Delete" aria-label="Delete comment">${IC('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>')}</button>`}</div>`}
          ${ced ? `<div class="pgt-cedit"><textarea rows="2" maxlength="10000" aria-label="Edit comment">${esc(CED.v)}</textarea><small>Enter to save · Shift+Enter for a new line · Esc to cancel</small><div class="pgt-cebar"><button type="button" class="adm-btn primary" data-cesave>Save</button><button type="button" class="adm-btn" data-cecancel>Cancel</button></div></div>` : e.text ? `<div class="pgt-msg">${esc(e.text)}</div>` : ''}${(e.pics || []).length ? `<div class="pgt-pics">${e.pics.map((p, i) => `<button type="button" class="pgt-pic" data-ev="${esc(e.id)}" data-i="${i}"><img src="${esc(p.data)}" alt=""></button>`).join('')}</div>` : ''}</li>`; };
      const isC = e => !e.kind || e.kind === 'comment', EC = BEVS.filter(isC), EH = BEVS.filter(e => !isC(e));
      if (CED) { const ct = card.querySelector('.pgt-cedit textarea'); if (ct) { CED.v = ct.value; CED.sel = document.activeElement === ct ? [ct.selectionStart, ct.selectionEnd] : null; } }
      if (EDT && EDT.tid === b.id) { const fi = card.querySelector('.tq-title-in, .tq-desc-in'); if (fi) { EDT.v = fi.value; EDT.sel = document.activeElement === fi ? [fi.selectionStart, fi.selectionEnd] : null; } }
      const where = !b.where ? '<span class="adm-dim">—</span>' : /^\/(?![\/\\])/.test(b.where) ? `<a href="${esc(b.where || '/')}" target="_blank" rel="noopener">${esc(b.where || '/')}</a>` : esc(b.where || '—');
      card.innerHTML = `${BNUMFAIL ? rulesMsg() : ''}<header class="tq-bar"><span class="tq-key"><span class="pgt-ty" data-ty="${PGT.ty(b)}" title="${PGT.TY[PGT.ty(b)]}">${PGT.ICON[PGT.ty(b)]}</span>${esc(PGT.key(b) || 'No number yet')}</span>
          <span class="tq-acts"><button type="button" class="tq-ib tq-copy" title="Copy the ticket's number and summary" aria-label="Copy">${IC('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>')}</button><button type="button" class="tq-ib tq-del" title="Delete ticket" aria-label="Delete ticket">${IC('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>')}</button><button type="button" class="tq-ib tq-x" title="Close (Esc)" aria-label="Close">${IC('<path d="M6 6l12 12M18 6 6 18"/>')}</button></span></header>
        <div class="tq-cols"><div class="tq-left">
          ${EDT && EDT.tid === b.id && EDT.f === 'sum' ? `<div class="tq-edit tq-edsum"><textarea class="tq-title-in" rows="1" maxlength="120" aria-label="Summary">${esc(EDT.v)}</textarea><div class="tq-ebtns"><button type="button" class="tq-eok" aria-label="Save">${IC('<path d="M5 12.5l4.5 4.5L19 7.5"/>')}</button><button type="button" class="tq-eno" aria-label="Cancel">${IC('<path d="M6 6l12 12M18 6 6 18"/>')}</button></div></div>`
            : `<h2 class="tq-title tq-ed" data-ed="sum" role="button" tabindex="0" title="Click to edit">${esc(b.sum || '')}</h2>`}
          <section class="tq-sec${FOLD.key ? ' shut' : ''}"><h3 class="tq-sh" data-fold="key" role="button" tabindex="0" aria-expanded="${!FOLD.key}">${IC('<path d="m6 9 6 6 6-6"/>')}Key details</h3><div class="tq-box">
            <div class="tq-raised">${ava(b.byName, b.by)}<div><b>${esc(b.byName || b.by || 'Someone')}</b> raised this ${esc(PGT.TY[PGT.ty(b)].toLowerCase())}${b.ch ? ` from <b>${esc(b.ch)}</b>` : ''}<div class="tq-sub">${esc(b.by || '')} · ${where}${browserOf(b.ua) ? ' · ' + esc(browserOf(b.ua)) : ''}</div></div></div>
            ${chk ? `<div class="tq-chk ${chk === 'works' ? 'ok' : 'bad'}">${chk === 'works' ? 'They say the fix works.' : 'They say it’s still broken.'} <small>${PGT.day(b.checkAt, true)}</small></div>` : s === 'maybe' ? '<div class="tq-chk wait">Waiting for them to say whether the fix works.</div>' : ''}
            ${s === 'wont' && b.reason ? `<div class="tq-chk">Reason given: ${esc(b.reason)}</div>` : ''}
            <div class="tq-lbl">Description</div>${EDT && EDT.tid === b.id && EDT.f === 'desc' ? `<div class="tq-edit tq-eddesc"><textarea class="tq-desc-in" rows="5" maxlength="20000" aria-label="Description">${esc(EDT.v)}</textarea><div class="tq-ebar"><button type="button" class="adm-btn primary tq-eok">Save</button><button type="button" class="adm-btn tq-eno">Cancel</button></div></div>`
              : `<div class="tq-desc tq-ed${b.desc ? '' : ' adm-dim'}" data-ed="desc" role="button" tabindex="0" title="Click to edit">${b.desc ? esc(b.desc) : 'Add a description…'}</div>`}
            ${b.files ? `<div class="tq-lbl">Attachments</div><div class="pgt-atts" data-bgatt="${esc(b.id)}"><small class="adm-dim">Loading…</small></div>` : ''}</div></section>
          <section class="tq-sec${FOLD.act ? ' shut' : ''}"><h3 class="tq-sh" data-fold="act" role="button" tabindex="0" aria-expanded="${!FOLD.act}">${IC('<path d="m6 9 6 6 6-6"/>')}Activity</h3><div class="pgt-tabs" role="tablist" aria-label="Activity"><button type="button" role="tab" data-atab="c" aria-selected="${BTAB === 'c'}" class="${BTAB === 'c' ? 'on' : ''}">Comments<span>${EC.length}</span></button><button type="button" role="tab" data-atab="h" aria-selected="${BTAB === 'h'}" class="${BTAB === 'h' ? 'on' : ''}">History<span>${EH.length + 1}</span></button></div>
            <div class="pgt-pane"${BTAB === 'c' ? '' : ' hidden'}><ul class="pgt-evs">${EC.slice().reverse().map(ev).join('') || '<li class="pgt-ev sys adm-dim">No comments yet.</li>'}</ul>
            <div class="tq-reply pgt-reply"><textarea rows="3" maxlength="10000" placeholder="Reply to ${esc(b.byName || b.by || 'them')}… (they get a note)"></textarea><div class="pgt-rpics"></div><div class="pgt-rrow"><button type="button" class="pgt-rpic">${IC('<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>')}Upload</button><input type="file" accept="image/*" multiple hidden><button type="button" class="adm-btn primary pgt-send" disabled>Reply</button></div></div></div>
            <div class="pgt-pane"${BTAB === 'h' ? '' : ' hidden'}><ul class="pgt-evs">${EH.slice().reverse().map(ev).join('')}<li class="pgt-ev sys">${esc(b.byName || b.by || 'Someone')} sent it<small>${PGT.day(b.at, true)}</small></li></ul></div></section>
        </div><aside class="tq-right">
          <div class="tq-strow"><div class="tq-stwrap"><button type="button" class="tq-stbtn" data-st="${s}" aria-haspopup="menu">${PGT.ST[s]}${IC('<path d="m6 9 6 6 6-6"/>')}</button>
            <div class="tq-stmenu" role="menu" hidden>${FLOW[s].map(([to, n]) => `<button type="button" role="menuitem" data-to="${to}"><span class="pgt-st" data-st="${to}">${PGT.ST[to]}</span></button>`).join('')}</div></div></div>
          <div class="tq-panel${FOLD.det ? ' shut' : ''}"><h3 class="tq-ph" data-fold="det" role="button" tabindex="0" aria-expanded="${!FOLD.det}">${IC('<path d="m6 9 6 6 6-6"/>')}Details</h3>
            <div class="tq-f tq-repf"><small id="tq-repl">Reporter</small>${RPK && RPK.tid === b.id
              ? `<div class="tq-rpk"><label class="tq-rpk-in"${RPK.h ? ` style="height:${RPK.h}px"` : ''}>${ava(b.byName, b.by)}<input type="text" role="combobox" aria-expanded="true" aria-controls="tq-rpk-l" aria-labelledby="tq-repl" autocomplete="off" spellcheck="false" placeholder="Search people" value="${esc(RPK.q)}"></label><div class="tq-rpk-l" id="tq-rpk-l" role="listbox">${rpkRows(b)}</div></div>`
              : `<button type="button" class="tq-repv" aria-label="Reporter: ${esc(b.byName || b.by)}. Change">${ava(b.byName, b.by)}<span title="${esc(b.by)}"><b>${esc(b.byName || b.by)}</b><small>${esc(b.by).replace('@', '<wbr>@')}</small></span><svg class="tq-pen" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4"/></svg></button>`}</div>
            <div class="tq-f"><small>Type</small><label class="tq-tysel">${PGT.ICON[PGT.ty(b)]}<select aria-label="Type">${Object.entries(PGT.TY).map(([k, n]) => `<option value="${k}"${k === PGT.ty(b) ? ' selected' : ''}>${n}</option>`).join('')}</select></label></div>
            <div class="tq-f"><small>Status</small><span><button type="button" class="tq-stchip" aria-haspopup="menu" title="Change status">${stChipA(s)}</button></span></div>
            <div class="tq-f"><small>Sent from</small><span>${b.ch ? esc(b.ch) + '<br>' : ''}${where}</span></div>
            <div class="tq-f"><small>Browser</small>${browserOf(b.ua) ? `<span title="${esc(b.ua)}">${esc(browserOf(b.ua))}</span>` : '<span class="adm-dim">—</span>'}</div></div>
          <div class="tq-dates">Created ${esc(long(b.at))}<br>Updated ${esc(long(tUpd(b)))}</div></aside></div>`;
      const l2 = card.querySelector('.tq-left'); if (l2) l2.scrollTop = y;
      card.querySelector('.tq-x').onclick = tqClose;
      card.querySelector('.tq-copy').onclick = () => { const t = `${PGT.key(b) ? PGT.key(b) + ': ' : ''}${b.sum || ''}`; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('Copied: ' + t), () => toast(t)); };
      const sb = card.querySelector('.tq-stbtn'), sm = card.querySelector('.tq-stmenu'); sb.onclick = e => { e.stopPropagation(); sm.hidden = !sm.hidden; };
      { const sc2 = card.querySelector('.tq-stchip'); if (sc2) sc2.onclick = e => { e.stopPropagation(); sm.hidden = false; sb.scrollIntoView({ block: 'nearest' }); const f = sm.querySelector('button'); if (f) f.focus(); }; }
      card.querySelectorAll('[data-atab]').forEach(t => t.onclick = () => { BTAB = t.dataset.atab; paintTicketA(); });
      card.querySelectorAll('[data-fold]').forEach(h => { const go = () => { const k = h.dataset.fold; FOLD[k] = !FOLD[k]; try { localStorage.setItem('pg-tq-fold', JSON.stringify(FOLD)); } catch (e) {} paintTicketA(); };
        h.onclick = go; h.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }; });
      card.querySelectorAll('[data-cedit]').forEach(x => x.onclick = () => { const e = BEVS.find(z => z.id === x.dataset.cedit); if (!e) return; CDEL = null; CED = { id: e.id, v: e.text || '', sel: null }; paintTicketA(); });
      card.querySelectorAll('[data-cdel]').forEach(x => x.onclick = () => { const id = x.dataset.cdel; clearTimeout(CDELT);
        if (CDEL === id) return cDelete(b, id); CDEL = id; paintTicketA(); CDELT = setTimeout(() => { if (CDEL === id) { CDEL = null; paintTicketA(); } }, 4000); });
      { const ct = card.querySelector('.pgt-cedit textarea'); if (ct) { const grow = () => { ct.style.height = 'auto'; ct.style.height = Math.min(ct.scrollHeight + 4, 360) + 'px'; }; grow();
          if (document.activeElement !== ct) { ct.focus(); const p = CED.sel || [ct.value.length, ct.value.length]; ct.setSelectionRange(p[0], p[1]); }
          ct.oninput = () => { CED.v = ct.value; grow(); };
          ct.onkeydown = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); CED = null; paintTicketA(); } else if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); cedSave(b); } };
          card.querySelector('[data-cesave]').onclick = () => cedSave(b); card.querySelector('[data-cecancel]').onclick = () => { CED = null; paintTicketA(); }; } }
      // Summary and description: click to edit in place (Enter or Save keeps it, Esc or Cancel drops it)
      card.querySelectorAll('[data-ed]').forEach(el => { const go = () => { EDT = { tid: b.id, f: el.dataset.ed, v: el.dataset.ed === 'sum' ? (b.sum || '') : (b.desc || ''), sel: null }; paintTicketA(); };
        el.onclick = e => { if (!e.target.closest('a')) go(); }; el.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }; });
      { const fi = card.querySelector('.tq-title-in, .tq-desc-in'); if (fi) { if (document.activeElement !== fi) { fi.focus(); const p = EDT.sel || [fi.value.length, fi.value.length]; fi.setSelectionRange(p[0], p[1]); }
          // (both grow to fit, so nothing is cut off; the summary is one line of text, so Enter saves it)
          const one = fi.classList.contains('tq-title-in'), grow = () => { fi.style.height = 'auto'; fi.style.height = Math.min(fi.scrollHeight + 4, one ? 300 : 420) + 'px'; }; grow(); fi.oninput = () => { if (one && /\n/.test(fi.value)) fi.value = fi.value.replace(/\n+/g, ' '); EDT.v = fi.value; grow(); };
          fi.onkeydown = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); EDT = null; paintTicketA(); } else if (e.key === 'Enter' && (one || e.ctrlKey || e.metaKey)) { e.preventDefault(); edSave(b); } };
          card.querySelector('.tq-eok').onclick = () => edSave(b); card.querySelector('.tq-eno').onclick = () => { EDT = null; paintTicketA(); }; } }
      card.onclick = e => { if (!e.target.closest('.tq-stwrap')) sm.hidden = true; if (RPK && !e.target.closest('.tq-rpk, .tq-repv')) { RPK = null; paintTicketA(); } };
      sm.querySelectorAll('[data-to]').forEach(x => x.onclick = () => { sm.hidden = true; sb.disabled = true; tkStatus(b, x.dataset.to).then(() => { sb.disabled = false; }); });
      // (changing the type moves it to that type's numbers: BUG-7 becomes FEAT-3, say; the history keeps the old number)
      card.querySelector('.tq-tysel select').onchange = async e => { const to = e.target.value, from = PGT.ty(b), k0 = PGT.key(b); if (to === from) return; let k1 = '';
        try { const t = Date.now(); await fs.runTransaction(async tx => { const s1 = await tx.get(bugSeqA), up = { type: to, upd: t };
            if (b.num) { const n = (s1.exists ? Number(s1.data()[to]) || 0 : 0) + 1; tx.set(bugSeqA, { [to]: n }, { merge: true }); up.num = n; k1 = PGT.PFX[to] + '-' + n; } tx.update(bugsAdm.doc(b.id), up); });
          bugsAdm.doc(b.id).collection('events').add({ at: t, by: EMAIL, name: tkName(), admin: true, kind: 'type', from, to, text: k0 && k1 ? k0 + ' → ' + k1 : '' }).catch(() => {});
          toast(`It’s a ${PGT.TY[to]} now${k1 ? ', ' + k1 : ''}.`); } catch (y) { toast('Couldn’t change it: ' + (y.message || y)); e.target.value = from; } };
      // The reporter field, like Jira's: click it and it turns into a search box with a list of people under it; pick one and
      // it's saved (the ticket moves to their list of tickets, and its notes go to them from now on).
      { const rv = card.querySelector('.tq-repv'); if (rv) rv.onclick = e => { e.stopPropagation(); RPK = { tid: b.id, q: '', rows: null, hi: 0, h: rv.offsetHeight }; paintTicketA(); rpkFind(''); }; }
      { const box = card.querySelector('.tq-rpk'); if (box) { const inp = box.querySelector('input'), list = box.querySelector('.tq-rpk-l');
        if (document.activeElement !== inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
        const opts = () => [...list.querySelectorAll('[data-em]')], mark = () => opts().forEach((o, k) => { o.classList.toggle('hi', k === RPK.hi); o.setAttribute('aria-selected', k === RPK.hi); if (k === RPK.hi) o.scrollIntoView({ block: 'nearest' }); });
        mark(); let t = null;
        inp.oninput = () => { RPK.q = inp.value; RPK.hi = 0; clearTimeout(t); t = setTimeout(() => rpkFind(inp.value), 200); };
        inp.onkeydown = e => { const n = opts().length;
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (n) { RPK.hi = (RPK.hi + (e.key === 'ArrowDown' ? 1 : n - 1)) % n; mark(); } }
          else if (e.key === 'Enter') { e.preventDefault(); const o = opts()[RPK.hi]; if (o) rpkPick(b, o.dataset.em, o.dataset.nm); }
          else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); RPK = null; paintTicketA(); }
          else if (e.key === 'Tab') { RPK = null; setTimeout(paintTicketA); } };
        list.onmousedown = e => e.preventDefault(); // (keeps the search box focused while picking)
        opts().forEach((o, k) => { o.onclick = () => rpkPick(b, o.dataset.em, o.dataset.nm); o.onmousemove = () => { if (RPK.hi !== k) { RPK.hi = k; mark(); } }; }); } }
      card.querySelector('.tq-del').onclick = async () => { if (!await ask('Delete this ticket?', esc((PGT.key(b) ? PGT.key(b) + ': ' : '') + (b.sum || '')), 'Delete', true)) return;
        for (const sub of ['files', 'events']) { const q = await bugsAdm.doc(b.id).collection(sub).get().catch(() => null); if (q) for (const d of q.docs) await d.ref.delete().catch(() => {}); }
        await bugsAdm.doc(b.id).delete(); tqClose(); toast('Ticket deleted.'); };
      card.querySelectorAll('.pgt-pic[data-ev]').forEach(p => p.onclick = () => { const e = BEVS.find(x => x.id === p.dataset.ev), f = e && e.pics[Number(p.dataset.i)]; if (f) window.pgBugView(f.data, f.name || 'picture'); });
      const at = card.querySelector('[data-bgatt]'); if (at) bugAtt(b.id).then(fs1 => { if (!at.isConnected) return; at.innerHTML = fs1.length ? fs1.map((f, i) => f.img ? `<button type="button" class="pgt-pic" data-f="${i}"><img src="${f.url}" alt="${esc(f.name)}"></button>` : `<button type="button" class="pgt-file" data-f="${i}">📎 ${esc(f.name)} <small>${esc(f.kb)}</small></button>`).join('') : '<small class="adm-dim">The attachments didn’t come through.</small>';
        at.querySelectorAll('[data-f]').forEach(x => x.onclick = () => { const f = fs1[Number(x.dataset.f)]; if (f.img) window.pgBugView(f.url, f.name); else { const a = document.createElement('a'); a.href = f.url; a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); } }); });
      // replying (with up to 3 pictures, pasted, dropped or picked)
      const ta = card.querySelector('.tq-reply textarea'), send = card.querySelector('.pgt-send'), pin = card.querySelector('.tq-reply input[type=file]'), pw = card.querySelector('.pgt-rpics');
      ta.value = BDRAFT[b.id] || ''; const can = () => { send.disabled = BPBUSY > 0 || (!ta.value.trim() && !BPICS.length); }; ta.oninput = () => { BDRAFT[b.id] = ta.value; can(); };
      const draw = () => { pw.innerHTML = BPICS.map((p, i) => `<span class="pgt-rp"><img src="${p.data}" alt=""><button type="button" data-i="${i}" aria-label="Remove picture">✕</button></span>`).join('') + (BPBUSY ? '<span class="pgt-rp wait">…</span>' : ''); pw.querySelectorAll('[data-i]').forEach(x => x.onclick = () => { BPICS.splice(Number(x.dataset.i), 1); draw(); }); card.querySelector('.pgt-rpic').hidden = BPICS.length + BPBUSY >= 3; can(); };
      const add = async list => { const fs0 = [...list].filter(f => f && /^image\//.test(f.type)).slice(0, Math.max(0, 3 - BPICS.length - BPBUSY)); if (!fs0.length) return; BPBUSY += fs0.length; draw();
        for (const f of fs0) { try { BPICS.push(Object.assign({ name: String(f.name || 'picture').slice(0, 120) }, await window.pgShrinkPic(f))); } catch (x) { toast('Couldn’t add that picture.'); } BPBUSY--; if (BTID === b.id && pw.isConnected) draw(); } };
      card.querySelector('.pgt-rpic').onclick = () => pin.click(); pin.onchange = () => { add(pin.files); pin.value = ''; };
      ta.addEventListener('paste', e => { const fs1 = [...((e.clipboardData && e.clipboardData.files) || [])].filter(f => /^image\//.test(f.type)); if (fs1.length) { e.preventDefault(); add(fs1); } });
      const rp = card.querySelector('.tq-reply'); rp.addEventListener('dragover', e => { e.preventDefault(); }); rp.addEventListener('drop', e => { e.preventDefault(); add((e.dataTransfer && e.dataTransfer.files) || []); });
      draw(); if (foc) { ta.focus({ preventScroll: true }); try { ta.setSelectionRange(foc[0], foc[1]); } catch (e) {} }
      send.onclick = async () => { const text = ta.value.trim().slice(0, 10000), pics = BPICS.slice(); if (!text && !pics.length) return; send.disabled = true; send.textContent = 'Sending…'; const t = Date.now(), keep = ta.value; BDRAFT[b.id] = ''; ta.value = ''; BPICS = [];
        try { const me = myAva(); await bugsAdm.doc(b.id).collection('events').add({ at: t, by: EMAIL, name: tkName(), admin: true, kind: 'comment', ava: { pic: me.pic || '', color: me.color || '', clear: !!me.clear }, own: !!IS_OWNER, text, pics: pics.map(p => ({ name: p.name, data: p.data, w: p.w, h: p.h })) });
          await bugsAdm.doc(b.id).update({ upd: t, aSeen: t, seen: false, note: { k: 'comment', text: text.slice(0, 140) || 'Sent a picture' } }); toast(`Replied. ${b.byName || b.by || 'They'} will get a note.`); }
        catch (y) { BDRAFT[b.id] = keep; BPICS = pics; toast('Couldn’t send that: ' + ((y && (y.code === 'permission-denied' ? 'the new database rules need publishing' : y.message)) || y)); }
        send.textContent = 'Reply'; paintTicketA(); }; }
    setTimeout(bugsLive, 1200); // the new count shows on the tab from any admin page
    // --- Welcome: the message every new account sees the first time it signs in (then the current notice, with Next) ---
    async function tabWelcome() {
      const el = B(); HA().innerHTML = ''; let all = [], wel = null, live = null;
      try { [all, wel, live] = await Promise.all([usersCol.limit(2000).get().then(docs), cfgCol.doc('welcome').get().then(d => d.exists ? d.data() : null, () => null), cfgCol.doc('notice').get().then(d => d.exists ? d.data() : null, () => null)]); } catch (x) { el.innerHTML = failMsg(x); return; } await quietP; seeOwners(all);
      el.innerHTML = `<div class="adm-stats"><div class="adm-stat"><small>Status</small><b>${wel && wel.on ? 'On' : 'Off'}</b></div><button class="adm-stat nt-seenstat" id="wl-seen" title="Who’s seen it"><small>Seen by</small><b>${all.filter(u => u.welcomeSeen && counted(u.id)).length}</b></button></div>
        <p class="adm-note">${wel && wel.on ? `New accounts see this the first time they sign in${live ? ', then the current notice (with a Next button)' : ''}.` : 'Nothing is shown yet. Edit the message below, check it with Preview, then <b>Save and turn on</b>.'}</p>
        <textarea id="wl-t" class="ad-search pm-t" rows="12" placeholder="Welcome message">${esc((wel && wel.text) || WELCOME0)}</textarea>${NT_FMT}
        <div class="row"><label class="nt-wl">Window width ${ntWSel('wl-w', wel && wel.w)}</label><button class="adm-btn" id="wl-pv">Preview</button><button class="adm-btn" id="wl-cp">Copy</button>${wel && wel.on ? '<button class="adm-btn" id="wl-off">Turn off</button>' : ''}<button class="adm-btn primary" id="wl-ok">${wel && wel.on ? 'Save changes' : 'Save and turn on'}</button></div>`;
      // the first-time welcome: one shared message (config/welcome) that every new account reads on its first sign-in
      wireVid(el); const wt = el.querySelector('#wl-t'), wv = () => ({ text: wt.value.trim().slice(0, 200000), w: Number(el.querySelector('#wl-w').value) || 720 }), fail = x => toast('Couldn’t save it: ' + ((x && (x.code === 'permission-denied' ? 'the new database rules need publishing' : x.message)) || x));
      el.querySelector('#wl-pv').onclick = () => { const v = wv(); if (v.text) window.pgPreviewWelcome(Object.assign({ at: Date.now(), anon: true }, v), live ? { text: live.text, at: live.at, anon: true, w: live.w } : null); };
      el.querySelector('#wl-cp').onclick = e => copyText(wt.value, e.currentTarget);
      // seen: everyone marked seen; not yet: accounts it's waiting for (made since it was turned on, or shown again to them)
      const wlWaits = u => !u.welcomeSeen && u.id !== EMAIL && (u.welcomeReset || (Number(u.createdAt) >= Number(wel.since || 0) && Number(u.createdAt) > Date.now() - 30 * 864e5));
      el.querySelector('#wl-seen').onclick = () => whoSeen(all, (wel && wel.text) || wt.value, all.filter(u => u.welcomeSeen).map(u => u.id),
        wel && wel.on ? all.filter(wlWaits).map(u => u.id) : null, '',
        { after: () => { if (TAB === 'welcome') tabWelcome(); }, seen: async em => { const t = Date.now(); await usersCol.doc(em).update({ welcomeSeen: t }); const u = all.find(x => x.id === em); if (u) u.welcomeSeen = t; pgLog('welcome_mark_seen', { target: em, tName: (u && u.name) || em }); },
          unseen: async em => { const t = Date.now(); await usersCol.doc(em).update({ welcomeSeen: FV.delete(), welcomeReset: t, welcomeRevoked: FV.delete() }); const u = all.find(x => x.id === em); if (u) { delete u.welcomeSeen; u.welcomeReset = t; } pgLog('welcome_reset', { target: em, tName: (u && u.name) || em }); } });
      el.querySelector('#wl-ok').onclick = async e => { const v = wv(), b = e.currentTarget; if (!v.text) return toast('Write the welcome message first.'); b.disabled = true;
        try { await cfgCol.doc('welcome').set(Object.assign(v, { on: true, at: Date.now(), by: EMAIL, since: (wel && wel.since) || Date.now() })); pgLog('welcome', { target: 'new accounts', tName: 'new accounts', detail: v.text }); toast(wel && wel.on ? 'Welcome message saved.' : 'Welcome message is on: new accounts will see it.'); }
        catch (x) { b.disabled = false; return fail(x); } if (TAB === 'welcome') tabWelcome(); };
      { const off = el.querySelector('#wl-off'); if (off) off.onclick = async () => { if (!await ask('Turn the welcome message off?', 'New accounts won’t see it. The text stays here for next time.', 'Turn off')) return;
        try { await cfgCol.doc('welcome').update({ on: false }); pgLog('welcome_off', { target: 'new accounts', tName: 'new accounts' }); toast('Welcome message is off.'); } catch (x) { return fail(x); } if (TAB === 'welcome') tabWelcome(); }; }
    }
    const tabParties = () => PMx().adminTab(B, { HA, toolbar, failMsg, ava, when, kebab, PQ, fsel, ddVals, capR, moreR, closeMenus: closeAdmMenus, isTab: () => TAB === 'parties', busy: () => !!(MENU || document.querySelector('.hub-modal.on')), later: whenMenusClosed });
    // keep New fresh: listen for accounts and characters even when that tab is opened first
    const ensureLive = () => { if (!ULIVE) ULIVE = usersCol.limit(1000).onSnapshot(qs => { UROWS = docs(qs); UROWS.forEach(u => { US[u.id] = u; remember(u.id, u); }); if (TAB === 'users') paintUsers(); if (TAB === 'new' && qs.docChanges().some(ch => ch.type !== 'modified')) newSoon(); }, () => {});
      if (!CLIVE) CLIVE = charsCol.limit(2000).onSnapshot(async qs => { CROWS = docs(qs); await needNames(CROWS.map(c => c.owner)); if (TAB === 'chars') paintChars(); if (TAB === 'new' && qs.docChanges().some(ch => ch.type !== 'modified')) newSoon(); }, () => {}); };
    setTimeout(ensureLive, 1500);
    frame(); wireDie(root);
    root.addEventListener('click', e => { if (e.target.closest && e.target.closest('.hl-txt')) pgGo(HUB); });
    // the count on "New" shows even while you're on another section
    if (TAB !== 'new') Promise.all([usersCol.where('createdAt', '>', CHECKED).limit(51).get(), charsCol.where('createdAt', '>', CHECKED).limit(101).get()]).then(([u, c]) => { const fresh = new Set(u.docs.map(d => d.id)); NEWN = u.size + c.docs.filter(d => !fresh.has(d.data().owner)).length; const t = root.querySelector('[data-tab="new"]'); if (t && NEWN && !t.querySelector('.adm-badge')) t.insertAdjacentHTML('beforeend', `<b class="adm-badge">${NEWN}</b>`); }, () => {});
  }

}

// ================= Parties =================
// A party is a DM (whoever made it — an admin or the DM can hand it to someone else), the characters in it, and a link
// that brings players in. Players join with their own characters (an existing one, or a new one made from the link),
// see each other's HP and conditions, and hand items over or cast spells on each other from their sheets. The DM (and
// any co-DMs) can open every sheet in the party and send damage, healing, loot and conditions to anyone in it.
const PTY_CONDS = ['Blinded', 'Charmed', 'Deafened', 'Frightened', 'Grappled', 'Incapacitated', 'Invisible', 'Paralyzed', 'Petrified', 'Poisoned', 'Prone', 'Restrained', 'Stunned', 'Unconscious'];
const PTY_CI = { Blinded: '◌', Charmed: '♥', Deafened: '◎', Frightened: '!', Grappled: '✊', Incapacitated: '✕', Invisible: '◇', Paralyzed: '❚❚', Petrified: '▣', Poisoned: '☠', Prone: '↧', Restrained: '⛓', Stunned: '✶', Unconscious: 'z' };
// (bludgeoning, piercing and slashing also come "(magical)": a magical weapon gets past resistance to nonmagical attacks)
const PTY_DMG = ['acid', 'bludgeoning', 'bludgeoning (magical)', 'cold', 'fire', 'force', 'lightning', 'necrotic', 'piercing', 'piercing (magical)', 'poison', 'psychic', 'radiant', 'slashing', 'slashing (magical)', 'thunder'];
const ptyCode = () => { const a = new Uint8Array(12); crypto.getRandomValues(a); return btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
// Every document of a character (big ones are split in parts) says which party it's in, so the DM can open all of it.
// Co-DMs share their DM's Desk. The party's own desk (sessions, notes) is open to its co-DMs by the party itself; the DM's
// creatures, note pictures and desk items are shared by all of the DM's desks, so they're open to everyone listed in
// deskshare/{dm}.codms: every co-DM of any party that DM runs. Kept up to date by the DM's desk and the admin's Co-DMs list.
async function pgDeskShare(fs, dm, admin) {
  try { const PC = fs.collection('parties'), qs = await (admin ? PC.where('dm', '==', dm) : PC.where('people', 'array-contains', dm)).get();
    const set = new Set(); qs.docs.forEach(d => { const p = d.data(); if (p.dm === dm) (p.mgrs || []).forEach(m => { if (m && m !== dm) set.add(m); }); });
    const codms = [...set].sort(), ref = fs.collection('deskshare').doc(dm), cur = await ref.get().catch(() => null), had = cur && cur.exists ? cur.data().codms || [] : null;
    if (had ? JSON.stringify(had) === JSON.stringify(codms) : !codms.length) return;
    await ref.set({ codms, at: Date.now() });
  } catch (e) { console.warn('desk share', e); } }
async function ptySetSheetParty(fs, c, pid) {
  const sh = fs.collection('sheets'), v = pid ? { party: pid } : { party: firebase.firestore.FieldValue.delete() };
  const s0 = await sh.doc(c).get(); if (!s0.exists) return; const n = Number(s0.data().n) || 1;
  await sh.doc(c).update(v); for (let k = 1; k < n; k++) await sh.doc(c + '_p' + k).update(v).catch(() => {});
}
// Take a character out of its party (its owner leaving, or the DM removing it).
async function ptyLeave(fs, EMAIL, pid, c, opts = {}) {
  const ref = fs.collection('parties').doc(pid), FV = firebase.firestore.FieldValue;
  let pd = null; try { const s = await ref.get(); pd = s.exists ? s.data() : null; } catch (e) {}
  if (pd && (pd.chars || []).includes(c)) {
    await ptyRevokeId(fs, c, null);
    let owner = opts.owner || '';
    try { const cd = await ref.collection('cards').doc(c).get(); if (cd.exists) { owner = owner || cd.data().owner || ''; await cd.ref.delete(); } } catch (e) {}
    const cards = await ref.collection('cards').get().catch(() => null), others = cards ? cards.docs.filter(d => d.id !== c && d.data().owner === owner).length : 1;
    const keep = !owner || others > 0 || owner === pd.dm || (pd.mgrs || []).includes(owner);
    const upd = { chars: FV.arrayRemove(c), updatedAt: Date.now() };
    if (!keep) upd.people = FV.arrayRemove(owner);
    if (!opts.asMgr) upd.gone = c;
    await ref.update(upd);
  }
  if (!opts.asMgr || opts.admin) await ptySetSheetParty(fs, c, '').catch(() => {});
}
// Bring a character into a party: with the party's link (token), an email invitation, or as its DM. A character is in
// one party at a time, so joining another moves it.
// A character in a party is shared with its DM and co-DMs (can edit), as if its owner had shared it, and the share is
// taken back when it leaves the party. What the party granted is remembered on the sheet (pshare: added as viewer and
// editor; pedit: was already a viewer, made an editor) so leaving never takes away a share the player made themselves.
// Done by whoever is at hand: the owner's browser (joining, leaving, opening the sheet), or the DM's (opening the party
// page or the sheet gives them their own share; removing a character takes the party's shares back).
function ptyMgrsOf(pd) { return pd ? [...new Set([pd.dm].concat(pd.mgrs || []).filter(Boolean))] : []; }
async function ptyAccess(fs, c, d, upd) {
  const sh = fs.collection('sheets'), n = Number(d.n) || 1, acc = {}; if (upd.viewers) acc.viewers = upd.viewers; acc.editors = upd.editors;
  for (let k = 1; k < n; k++) await sh.doc(c + '_p' + k).update(acc).catch(() => {});
  if (d.g) await fs.collection("groups/" + d.g + "/chars").doc(c).update(acc).catch(() => {});
  await sh.doc(c).update(upd);
}
async function ptyGrant(fs, c, d, who) {
  if (!d) return []; const V = d.viewers || [], E = d.editors || [];
  const add = (who || []).filter(m => m && m !== d.owner && !E.includes(m)); if (!add.length) return [];
  const FV = firebase.firestore.FieldValue, full = add.filter(m => !V.includes(m)), up = add.filter(m => V.includes(m));
  const upd = { viewers: FV.arrayUnion(...add), editors: FV.arrayUnion(...add) }; if (full.length) upd.pshare = FV.arrayUnion(...full); if (up.length) upd.pedit = FV.arrayUnion(...up);
  await ptyAccess(fs, c, d, upd); return add;
}
// who: the people to take back (only shares the party made are ever taken); null = all of them
async function ptyRevoke(fs, c, d, who) {
  if (!d) return []; const ps = (d.pshare || []).filter(m => !who || who.includes(m)), pe = (d.pedit || []).filter(m => !who || who.includes(m)); if (!ps.length && !pe.length) return [];
  const FV = firebase.firestore.FieldValue, upd = { editors: FV.arrayRemove(...ps, ...pe) }; if (ps.length) { upd.viewers = FV.arrayRemove(...ps); upd.pshare = FV.arrayRemove(...ps); } if (pe.length) upd.pedit = FV.arrayRemove(...pe);
  await ptyAccess(fs, c, d, upd); return ps.concat(pe);
}
async function ptyRevokeId(fs, c, who) { try { const s = await fs.collection('sheets').doc(c).get(); if (s.exists) return await ptyRevoke(fs, c, s.data(), who); } catch (e) { console.warn('unshare', e); } return []; }
async function ptyJoin(fs, EMAIL, pid, c, token, card) {
  const ref = fs.collection('parties').doc(pid), FV = firebase.firestore.FieldValue;
  const s0 = await fs.collection('sheets').doc(c).get(); const old = s0.exists ? s0.data().party || '' : '';
  if (old && old !== pid) await ptyLeave(fs, EMAIL, old, c).catch(() => {});
  // joining with a link that's for a set number of players: count this one, and the last one turns the link off
  let iv = null; if (token) { try { const d = await fs.collection('invites').doc(token).get(); iv = d.exists ? d.data() : null; } catch (e) {} }
  const last = iv && Number(iv.max) > 0 && Number(iv.used || 0) + 1 >= Number(iv.max);
  // (a link for a set number of players counts this one in the same write, so it can't be skipped)
  const jv = Object.assign({ chars: FV.arrayUnion(c), people: FV.arrayUnion(EMAIL), invited: FV.arrayRemove(EMAIL), via: token || '', updatedAt: Date.now() }, last ? { inv: '' } : {});
  if (iv && Number(iv.max) > 0) { const bt = fs.batch(); bt.update(ref, jv); bt.update(fs.collection('invites').doc(token), { used: FV.increment(1) }); await bt.commit(); }
  else await ref.update(jv);
  await ptySetSheetParty(fs, c, pid);
  if (card) await ref.collection('cards').doc(c).set(Object.assign({ owner: EMAIL, at: Date.now() }, card), { merge: true }).catch(() => {});
  try { const pd = await ref.get(), sd = await fs.collection('sheets').doc(c).get(); if (pd.exists && sd.exists && sd.data().owner === EMAIL) await ptyGrant(fs, c, sd.data(), ptyMgrsOf(pd.data())); } catch (e) {}
}
// ----- What's sent between party members -----
// Each thing sent has its own id (ref). The character's open sheet picks it up and applies it; when nobody has that sheet
// open, the sender's browser applies it to the saved character itself (anything that needs the player — a saving
// throw, a rest, a new form — waits for them). Every applied thing remembers exactly what it changed (ptyGot), so the
// sender's Undo can take it back later even if the character has changed since.
const ptyClone = o => o == null ? o : JSON.parse(JSON.stringify(o));
function ptySnap(st) { const h = st.hp || {}; return { hp: Number(h.cur) || 0, temp: Number(h.temp) || 0, death: ptyClone(st.death || { s: 0, f: 0 }), conds: (st.conditions || []).slice(), exh: Number(st.exhaustion) || 0, insp: Number(st.insp) || 0,
  cur: ptyClone(st.currency || {}), fx: ptyClone(st.effects || []), items: (st.inventory || []).map(it => [it.id, Number(it.qty) || 1]), form: ptyClone(st.form || null) }; }
function ptyDiff(b, st) { const a = ptySnap(st), r = {};
  if (a.hp !== b.hp) r.hp = a.hp - b.hp; if (a.temp !== b.temp) r.temp = [b.temp, a.temp];
  if (JSON.stringify(a.death) !== JSON.stringify(b.death)) r.death = b.death;
  const add = a.conds.filter(c => !b.conds.includes(c)), rm = b.conds.filter(c => !a.conds.includes(c)); if (add.length) r.addC = add; if (rm.length) r.rmC = rm;
  if (a.exh !== b.exh) r.exh = a.exh - b.exh; if (a.insp !== b.insp) r.insp = a.insp - b.insp;
  const cur = {}; ['cp', 'sp', 'ep', 'gp', 'pp'].forEach(k => { const d = (Number(a.cur[k]) || 0) - (Number(b.cur[k]) || 0); if (d) cur[k] = d; }); if (Object.keys(cur).length) r.cur = cur;
  const bj = new Map(b.fx.map(e => [e.name, JSON.stringify(e)])), aj = new Map(a.fx.map(e => [e.name, JSON.stringify(e)]));
  const addF = a.fx.filter(e => bj.get(e.name) !== aj.get(e.name)).map(e => e.name), rmF = b.fx.filter(e => aj.get(e.name) !== bj.get(e.name)); if (addF.length) r.addF = addF; if (rmF.length) r.rmF = rmF;
  const bi = new Map(b.items), items = []; a.items.forEach(([id, q]) => { const was = bi.get(id); if (was == null) items.push([id, q]); else if (q > was) items.push([id, q - was]); }); if (items.length) r.items = items;
  if (JSON.stringify(a.form) !== JSON.stringify(b.form)) r.form = [b.form];
  return r; }
function ptyRevert(st, r) {
  st.hp = st.hp || {}; if (r.hp) st.hp.cur = Math.max(0, (Number(st.hp.cur) || 0) - r.hp); if (r.temp && Number(st.hp.temp) === r.temp[1]) st.hp.temp = r.temp[0];
  if (r.death) st.death = r.death;
  st.conditions = (st.conditions || []).filter(c => !(r.addC || []).includes(c)).concat((r.rmC || []).filter(c => !(st.conditions || []).includes(c)));
  if (r.exh) st.exhaustion = Math.max(0, (Number(st.exhaustion) || 0) - r.exh); if (r.insp) st.insp = Math.max(0, (Number(st.insp) || 0) - r.insp);
  if (r.cur) { st.currency = st.currency || {}; Object.keys(r.cur).forEach(k => { st.currency[k] = Math.max(0, (Number(st.currency[k]) || 0) - r.cur[k]); }); }
  st.effects = (st.effects || []).filter(e => !(r.addF || []).includes(e.name)).concat((r.rmF || []).filter(e => !(st.effects || []).some(x => x.name === e.name)));
  (r.items || []).forEach(([id, q]) => { const it = (st.inventory || []).find(x => x.id === id); if (!it) return; it.qty = (Number(it.qty) || 1) - q; if (it.qty <= 0) { st.inventory = st.inventory.filter(x => x !== it); st.attacks = (st.attacks || []).filter(a => a.item !== id); } });
  if (r.form) st.form = r.form[0];
}
// Knocked out / incapacitated while nobody has the sheet open: the same things the sheet does itself (PHB) — concentration,
// Dodge and Bladesong end; knocked unconscious also ends Rage (and what lasts until the rage ends) and leaves you prone.
function ptyKO(st, c) {
  if (st.form) return;
  const fx = st.effects || []; let keep = fx.filter(e => !/^bladesong$/i.test(e.name));
  if (st.concentration) { keep = keep.filter(e => !e.conc); st.concentration = ''; }
  st.conditions = (st.conditions || []).filter(x => x !== 'Dodging');
  if (c === 'Unconscious') { keep = keep.filter(e => e.name !== 'Rage' && !e.rage); st.conditions = st.conditions.filter(x => x !== 'Raging'); if (!st.conditions.includes('Prone')) st.conditions.push('Prone'); }
  st.effects = keep; }
// Applied to a saved character nobody has open. Returns what to say, or null when it has to wait for the player.
function ptyApplyState(st, m, card) {
  const d = m.data || {}, who = m.fromName || 'Someone', why = d.why || who, maxhp = Number(card && card.maxhp) || 1e9;
  st.hp = st.hp || { cur: 0, base: 0, adj: 0, temp: 0 }; st.conditions = st.conditions || []; st.effects = st.effects || []; st.inventory = st.inventory || []; st.currency = st.currency || {};
  const up = () => { if (Number(st.hp.cur) > 0) { st.conditions = st.conditions.filter(c => c !== 'Unconscious'); st.death = { s: 0, f: 0 }; } };
  const nid = () => Math.random().toString(36).slice(2, 10);
  switch (m.kind) {
    case 'heal': { const b = Number(st.hp.cur) || 0; st.hp.cur = d.amt === 'max' ? maxhp : Math.min(maxhp, b + (Number(d.amt) || 0)); if (b <= 0) up(); return `Healed ${st.hp.cur - b} HP (${why})`; }
    case 'temp': { const v = Number(d.amt) || 0; if (v > (Number(st.hp.temp) || 0)) st.hp.temp = v; return `${v} temporary HP (${why})`; }
    case 'damage': { let n = Number(d.amt) || 0; const t = Number(st.hp.temp) || 0, a = Math.min(t, n); st.hp.temp = t - a; n -= a; const b = Number(st.hp.cur) || 0; st.hp.cur = Math.max(0, b - n);
      if (b > 0 && st.hp.cur === 0) { if (!st.conditions.includes('Unconscious')) st.conditions.push('Unconscious'); ptyKO(st, 'Unconscious'); } return `Took ${Number(d.amt) || 0} damage (${why})`; }
    case 'effect': { const fx = Object.assign({}, d.fx || {}); if (!fx.name) return ''; fx.from = fx.from || who; delete fx.conc;
      if (fx.wpn) { const at = (st.attacks || []).find(a => a.item && st.inventory.some(it => it.id === a.item && it.equipped && it.weapon)) || (st.attacks || []).find(a => a.item); if (at) fx.item = at.item; delete fx.wpn; }
      const old = st.effects.find(e => e.name === fx.name); if (old && old.maxHp) st.hp.cur = Math.max(0, st.hp.cur - Number(old.maxHp));
      st.effects = st.effects.filter(e => e.name !== fx.name).concat([fx]); if (fx.maxHp) st.hp.cur = (Number(st.hp.cur) || 0) + Number(fx.maxHp);
      if (fx.buff && fx.buff.tempN && Number(fx.buff.tempN) > (Number(st.hp.temp) || 0)) st.hp.temp = Number(fx.buff.tempN); return `${fx.name} from ${who}`; }
    case 'end': { const gone = st.effects.filter(e => e.src && e.src.c === m.from && e.src.n === d.n); if (!gone.length) return '';
      gone.forEach(e => { if (e.maxHp) st.hp.cur = Math.min(st.hp.cur, maxhp - Number(e.maxHp)); (e.conds || []).forEach(c => { st.conditions = st.conditions.filter(x => x !== c); }); });
      st.effects = st.effects.filter(e => !gone.includes(e)); if (st.form && gone.some(e => e.name === st.form.effect)) st.form = null; return `${d.n} ended`; }
    case 'cure': { const done = []; (d.conds || []).forEach(c => { if (st.conditions.includes(c)) { st.conditions = st.conditions.filter(x => x !== c); done.push(c); } });
      if (d.exh) { const b = Number(st.exhaustion) || 0; st.exhaustion = Math.max(0, Math.min(6, b + Number(d.exh))); if (b !== st.exhaustion) done.push('exhaustion ' + b + ' → ' + st.exhaustion); }
      if (d.curse) st.effects = st.effects.filter(e => { const c = (e.buff && e.buff.curse) || /curse|hex/i.test(e.name); if (c) done.push(e.name); return !c; });
      (d.fx || []).forEach(n => { if (st.effects.some(e => e.name === n)) { st.effects = st.effects.filter(e => e.name !== n); done.push(n); } });
      st.effects = st.effects.filter(e => !(e.conds && e.conds.length && !e.conds.some(c => st.conditions.includes(c))));
      return done.length ? `Ended ${done.join(', ')} (${why})` : ''; }
    case 'cond': { if (!d.cond) return ''; if (!st.conditions.includes(d.cond)) { st.conditions.push(d.cond); if (/^(Incapacitated|Paralyzed|Petrified|Stunned|Unconscious)$/.test(d.cond)) ptyKO(st, d.cond); } if (Number(d.rounds)) { st.condTurns = st.condTurns || {}; st.condTurns[d.cond] = Number(d.rounds); } return `${d.cond} (${why})`; }
    case 'revive': { st.hp.cur = Math.max(Number(st.hp.cur) || 0, d.hp === 'max' ? maxhp : Math.max(1, Number(d.hp) || 1)); st.death = { s: 0, f: 0 }; st.conditions = st.conditions.filter(c => c !== 'Unconscious'); return `Brought back with ${st.hp.cur} HP (${why})`; }
    case 'stabilize': { if ((Number(st.hp.cur) || 0) > 0) return ''; st.death = { s: 3, f: Math.min(2, Number((st.death || {}).f) || 0) }; return `Stabilized (${why})`; }
    case 'item': case 'loot': { const it = m.kind === 'item' ? Object.assign({}, d.item || {}) : { name: String(d.name || 'Item'), qty: Math.max(1, Number(d.qty) || 1), weight: 0, notes: d.notes || '', ptyLoot: String(d.name || '') };
      if (!it.name) return ''; it.id = nid(); it.equipped = false; it.ptyNew = true; st.inventory.push(it); return `Received ${Number(it.qty) > 1 ? it.qty + ' × ' : ''}${it.name} from ${who}`; }
    case 'coins': { const got = []; ['cp', 'sp', 'ep', 'gp', 'pp'].forEach(k => { const v = Math.max(0, Number(d[k]) || 0); if (v) { st.currency[k] = (Number(st.currency[k]) || 0) + v; got.push(v + ' ' + k); } }); return got.length ? `Received ${got.join(', ')} from ${who}` : ''; }
    case 'inspire': { st.insp = Math.min(st.settings && st.settings.inspMany ? 1e9 : 1, (Number(st.insp) || 0) + 1); return `Inspiration from ${who}`; }
    case 'note': return String(d.text || '');
    case 'undo': { const g = (st.ptyGot || []).find(x => x.ref === d.ref); if (!g) return ''; ptyRevert(st, g.rev); st.ptyGot = st.ptyGot.filter(x => x !== g); return `${who} took back: ${g.text || 'something they sent'}`; }
  }
  return null; // a saving throw, an attack, a rest or a new form: waits for the player
}
// Nobody picked it up: apply it to the saved character (all its documents at once, so nothing is half-written).
async function ptyDeliverClosed(fs, pid, to, ref, EMAIL, kind) {
  const sh = fs.collection('sheets'), ib = sh.doc(to).collection('inbox').doc(ref);
  // only the DM's changes are applied to a closed sheet; anything from another player waits for them to accept it
  if (!['note', 'end'].includes(kind)) { try { const pd = await fs.collection('parties').doc(pid).get(); if (!pd.exists || (pd.data().dm !== EMAIL && !(pd.data().mgrs || []).includes(EMAIL))) return; } catch (e) { return; } }
  let card = null; try { const c = await fs.collection('parties').doc(pid).collection('cards').doc(to).get(); card = c.exists ? c.data() : null; } catch (e) {}
  let after = null, mDelta = 0; const fxMax = st => (st.effects || []).reduce((t, e) => t + (e.ally || e.self === false ? 0 : Number(e.maxHp) || 0), 0);
  try { await fs.runTransaction(async tx => { const m0 = await tx.get(ib); if (!m0.exists) return; const m = m0.data(); let data = {}; try { data = JSON.parse(m.data || '{}'); } catch (e) {}
    const main = await tx.get(sh.doc(to)); if (!main.exists) return; const md = main.data(), n = Number(md.n) || 1, parts = [];
    for (let k = 1; k < n; k++) { const p = await tx.get(sh.doc(to + '_p' + k)); if (!p.exists || Number(p.data().savedAt) !== Number(md.savedAt)) return; parts.push(p.data().data || ''); }
    let st; try { st = JSON.parse((md.data || '') + parts.join('')); } catch (e) { return; }
    const msg = { kind: m.kind, data, from: m.from || '', fromName: m.fromName || '' }, before = ptySnap(st), m0x = fxMax(st), text = ptyApplyState(st, msg, card);
    if (text === null) return; // the player has to do this one
    if (text && m.kind !== 'undo') st.ptyGot = (st.ptyGot || []).concat([{ ref, rev: ptyDiff(before, st), text }]).slice(-80);
    if (text) { st.ptyLog = [{ at: Date.now(), dir: 'in', who: m.fromName || '', text }].concat(st.ptyLog || []).slice(0, 60); st.ptyNews = (st.ptyNews || []).concat([{ who: m.fromName || '', text }]).slice(-30); }
    const at = Date.now(); st.savedAt = at; const str = JSON.stringify(st), out = []; for (let i = 0; i < str.length; i += 180000) out.push(str.slice(i, i + 180000));
    if (out.length > n) return; // it would need a new part: leave it for the player's own sheet
    for (let k = 1; k < n; k++) tx.update(sh.doc(to + '_p' + k), { savedAt: at, data: out[k] || '' });
    tx.update(sh.doc(to), { savedAt: at, data: out[0], tab: 'party', n: Math.max(1, out.length) }); tx.delete(ib);
    after = st; mDelta = fxMax(st) - m0x; }); } catch (e) { console.warn('party delivery', e); return; }
  if (after && card) { const h = after.hp || {}; fs.collection('parties').doc(pid).collection('cards').doc(to).set({ hp: Number(h.cur) || 0, temp: Number(h.temp) || 0, conds: (after.conditions || []).filter(c => c !== 'Concentrating'), exh: Number(after.exhaustion) || 0,
    fx: (after.effects || []).filter(e => !e.ally && e.self !== false).map(e => e.name).slice(0, 14), maxhp: Number(card.maxhp || 0) + mDelta, stable: (Number(h.cur) || 0) <= 0 && Number((after.death || {}).s) >= 3, at: Date.now() }, { merge: true }).catch(() => {}); }
}
// Send something to a character. If its sheet doesn't pick it up within a few seconds, it's applied to the saved copy.
function ptySend(fs, EMAIL, pid, to, kind, data, from, fromName, ref) {
  ref = ref || fs.collection('x').doc().id;
  return fs.collection('sheets').doc(to).collection('inbox').doc(ref).set({ p: pid, ref, from: from || '', fromName: String(fromName || '').slice(0, 80), by: EMAIL, at: Date.now(), kind, data: JSON.stringify(data || {}) })
    .then(() => { if (!(data && data.ask)) setTimeout(() => ptyDeliverClosed(fs, pid, to, ref, EMAIL, kind), 5000); return ref; }); // (ask-first ones wait for the player)
}
// Take back something sent: still waiting → simply removed; already applied → the character undoes exactly what it changed.
async function ptyRecall(fs, EMAIL, pid, to, ref, from, fromName) {
  const ib = fs.collection('sheets').doc(to).collection('inbox').doc(ref);
  try { const x = await ib.get(); if (x.exists) { await ib.delete(); return 'pulled'; } } catch (e) {}
  await ptySend(fs, EMAIL, pid, to, 'undo', { ref }, from, fromName); return 'undone';
}

const ptyDtLabel = t => t;
// how a damage type lands on a character, from the resistances their card shares (the same rule as their own sheet)
function pgDefTag(d, type) { if (!d) return ''; type = String(type || '').toLowerCase(); if (!type) return ''; const magical = /\(magical\)/.test(type); type = type.replace(/\s*\(magical\)/, '').trim();
  const hits = k => !(magical && /non-?magical|aren['’]t (?:silvered|adamantine|magical)/.test(k)), has = arr => (arr || []).filter(hits).some(k => /^all damage/.test(k) ? !new RegExp('except[^.]*\\b' + type + '\\b').test(k) : k.includes(type));
  const vul = (d.v || []).filter(hits).some(k => k.includes(type)), w = has(d.i) ? 'immune' : has(d.r) ? (vul ? 'resistant and vulnerable' : 'resistant') : vul ? 'vulnerable' : '';
  const k = { immune: 'imm', resistant: 'res', vulnerable: 'vul' }[w] || (w ? 'mix' : ''); return k ? ` data-tag="${k}" title="${w}"` : ''; }
const PTY_DT = ['Acid', 'Bludgeoning', 'Bludgeoning (magical)', 'Cold', 'Fire', 'Force', 'Lightning', 'Necrotic', 'Piercing', 'Piercing (magical)', 'Poison', 'Psychic', 'Radiant', 'Slashing', 'Slashing (magical)', 'Thunder'];
function partyModule(H) {
  const { fs, EMAIL, IS_ADMIN, modal, toast, esc, close, root, G } = H;
  const FV = firebase.firestore.FieldValue, PC = fs.collection('parties'), IC = fs.collection('invites');
  // Whoever makes a party is its DM (an admin can hand it to someone else from the admin panel).
  // Who runs a party: its DM and any co-DM. An admin is treated like everyone else here (admins add characters and
  // co-DMs from the admin panel).
  const isMgr = p => !!p && (p.dm === EMAIL || (p.mgrs || []).includes(EMAIL));
  const canRun = p => isMgr(p);
  const myChars = () => H.chars().filter(c => (c.owner || '') === EMAIL);
  const dmLabel = p => p.dm === EMAIL ? 'You' : (p.dmName || H.nameOf(p.dm) || p.dm);
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  const MI2 = d => `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const IC_PARTY = MI2('<circle cx="8" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><path d="M2.5 20c.6-3.3 2.8-5.5 5.5-5.5s4.9 2.2 5.5 5.5M10.5 20c.6-3.3 2.8-5.5 5.5-5.5s4.9 2.2 5.5 5.5"/>');
  const IC_CROWN = MI2('<path d="M3 8l4 4 5-7 5 7 4-4-2 11H5z"/>');
  let MINE = [], INVS = [], LOADED = false;
  // Your own order of the Parties tab (drag a row by its grip, like characters): kept on your account, and in this
  // browser so it's right straight away.
  const PORD_LS = 'pg-pord:' + EMAIL; let PORD = (() => { try { return JSON.parse(localStorage.getItem(PORD_LS) || '[]'); } catch (e) { return []; } })();
  const saveOrder = ids => { PORD = ids; try { localStorage.setItem(PORD_LS, JSON.stringify(ids)); } catch (e) {} fs.collection('users').doc(EMAIL).update({ partyOrder: ids }).catch(() => {}); };
  const listen = () => {
    fs.collection('users').doc(EMAIL).get().then(d => { const o = d.exists && d.data().partyOrder; if (Array.isArray(o) && JSON.stringify(o) !== JSON.stringify(PORD)) { PORD = o; try { localStorage.setItem(PORD_LS, JSON.stringify(o)); } catch (e) {} paintStrip(); } }, () => {});
    PC.where('people', 'array-contains', EMAIL).onSnapshot(qs => { MINE = qs.docs.map(d => Object.assign({ id: d.id }, d.data())); LOADED = true; paintStrip(); }, e => { console.warn('parties', e); LOADED = true; paintStrip(); });
    PC.where('invited', 'array-contains', EMAIL).onSnapshot(qs => { INVS = qs.docs.map(d => Object.assign({ id: d.id }, d.data())); paintStrip(); }, () => {});
  };

  // ----- the Parties tab in the lobby (rows look like the character rows) -----
  const ago = t => { if (!t) return ''; const x = (Date.now() - t) / 1000; return x < 60 ? 'just now' : x < 3600 ? Math.floor(x / 60) + 'm ago' : x < 86400 ? Math.floor(x / 3600) + 'h ago' : Math.floor(x / 86400) + 'd ago'; };
  const ptyPic = p => p && p.pic ? `<img class="hc-pic pty-pic" src="${esc(p.pic)}" alt="">` : `<span class="hc-pic hc-nopic pty-pic${p && isMgr(p) ? ' dm' : ''}">${p && isMgr(p) ? IC_CROWN : IC_PARTY}</span>`;
  function paneHTML() {
    const inv = INVS.filter(p => !MINE.some(m => m.id === p.id));
    const oi = id => { const i = PORD.indexOf(id); return i < 0 ? -1 : i; };
    const rows = MINE.slice().sort((a, b) => { const x = oi(a.id), y = oi(b.id); return x < 0 && y < 0 ? (b.updatedAt || 0) - (a.updatedAt || 0) : x < 0 ? -1 : y < 0 ? 1 : x - y; }).map(p => { const n = (p.chars || []).length, role = p.dm === EMAIL ? 'You’re the DM' : 'DM ' + dmLabel(p);
      return `<div class="hr" data-id="${esc(p.id)}" data-pin="0" data-party="1"><span class="hr-grip" title="Drag to reorder" aria-label="Drag to reorder">⠿</span><a class="hr-main" href="${esc(URLS.party(p.id, p.name))}">${ptyPic(p)}<span class="hc-txt"><b>${esc(p.name || 'Unnamed party')}</b><span class="pty-sub2"><i>${esc(role)}</i><i>${plural(n, 'character')}</i></span><small>${p.updatedAt ? 'Updated ' + ago(p.updatedAt) : ''}</small></span></a>${ptyMenu(p)}</div>`; }).join('');
    // An invitation opens the party's join steps (where you can also turn it down).
    const invs = inv.map(p => `<div class="hr pty-inviterow"><a class="hr-main" href="${esc(URLS.party(p.id, p.name))}">${ptyPic(p)}<span class="hc-txt"><b>${esc(p.name || 'A party')}</b><span>${esc(p.dmName || p.dm)} invited you to join</span><small>Open it to choose a character, or decline</small></span><span class="pty-invtag">Invitation</span></a></div>`).join('');
    return `<div id="hub-parties">${invs || rows ? `<div class="hl">${invs}${rows}</div>` : LOADED ? '<p class="hub-empty">Running a game? Make a party with <b>New party</b>: you’re its DM, and you get a link to send your players. Their characters join it, and you all see each other in one place.</p>' : SKEL.rows(2)}
</div>`;
  }
  const count = () => MINE.length + INVS.filter(p => !MINE.some(m => m.id === p.id)).length;
  function paintStrip() { const el = root.querySelector('#hub-parties'); if (!el) return; if (document.body.classList.contains('hdragging')) { clearTimeout(paintStrip.t); paintStrip.t = setTimeout(paintStrip, 400); return; } el.outerHTML = paneHTML(); wirePane();
    const n = root.querySelector('.hub-seg [data-view="parties"] span'); if (n) n.textContent = count(); const hn = root.querySelector('[data-sec=parties] .hd-n'); if (hn) hn.textContent = count(); }
  function wirePane() { const el = root.querySelector('#hub-parties'); if (!el) return;
    el.querySelectorAll('.hc-dots').forEach(b => b.onclick = e => { e.preventDefault(); e.stopPropagation(); const w = b.parentElement, o = !w.classList.contains('on'); document.querySelectorAll('.hc-menu.on').forEach(x => x.classList.remove('on')); w.classList.toggle('on', o); });
    el.querySelectorAll('.hc-list [data-pa]').forEach(b => b.onclick = e => { e.preventDefault(); e.stopPropagation(); b.closest('.hc-menu').classList.remove('on', 'pt'); const p = MINE.find(x => x.id === b.dataset.id); if (p) ptyMenuAct(b.dataset.pa, p); });
  }
  // A party tile's ⋯ menu (and right-click): the DM can open its page, copy the invite link or delete it; a player can leave.
  const pmi = d => `<svg class="mi" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const PMI = { open: pmi('<path d="M4 6h16M4 12h16M4 18h10"/>'), link: pmi('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'), leave: pmi('<path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4"/><path d="M10 17l-5-5 5-5M5 12h11"/>'), del: pmi('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>') };
  function ptyMenu(p) {
    const dm = isMgr(p), it = [['open', dm ? 'Open the DM’s Desk' : 'Open the party', PMI.open]];
    if (dm && p.inv) it.push(['link', 'Copy the invite link', PMI.link]);
    if (p.dm === EMAIL) it.push(['del', 'Delete party…', PMI.del, 'hc-del']); else it.push(['leave', 'Leave the party…', PMI.leave, 'hc-del']);
    return `<div class="hc-menu hr-menu"><button class="hc-dots" aria-label="More options for ${esc(p.name || 'this party')}">⋯</button><div class="hc-list">${it.map(([a, t, ic, k]) => `<button data-pa="${a}" data-id="${esc(p.id)}"${k ? ` class="${k}"` : ''}>${ic}${t}</button>`).join('')}</div></div>`;
  }
  function ptyMenuAct(a, p) {
    if (a === 'open') return pgGo(URLS.party(p.id, p.name));
    if (a === 'link') { const u = URLS.join(p.inv); (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(() => toast('Invite link copied.'), () => toast('Your invite link: ' + u)); return; }
    if (a === 'del') return deleteParty(p, () => { MINE = MINE.filter(x => x.id !== p.id); paintStrip(); });
    if (a === 'leave') { const mine = (p.chars || []).filter(id => H.chars().some(c => c.id === id && c.owner === EMAIL));
      confirmBox(`Leave ${esc(p.name || 'the party')}?`, `${mine.length > 1 ? 'Your characters leave' : mine.length ? 'Your character leaves' : 'It comes off your list and'} the party. The DM can invite you again.`.replace('and the party', 'you leave the party'), 'Leave', async () => {
        try { for (const id of mine) await ptyLeave(fs, EMAIL, p.id, id, { owner: EMAIL }); if (!mine.length) await PC.doc(p.id).update({ people: FV.arrayRemove(EMAIL), invited: FV.arrayRemove(EMAIL), updatedAt: Date.now() }); }
        catch (x) { return fail(x, 'leave'); }
        try { localStorage.removeItem(PKEY(p.id)); } catch (e) {} pgLog('party_leave', { target: p.id, tName: p.name }); MINE = MINE.filter(x => x.id !== p.id); paintStrip(); toast('You left ' + (p.name || 'the party') + '.'); }); }
  }

  // ----- pages: laid out like the character creation screen -----
  // The lobby's header (logo, who's signed in, a way back), a title with its steps or sections as pills, one card with a
  // gold top edge, and the buttons along the bottom. Making a party and joining one go step by step; a party's own page
  // uses the same pills as sections.
  const headHTML = () => { const a = H.myAva(), nm = H.myName();
    // the lobby's top panel: logo, and your account (its menu has the way back, contact and sign out)
    return `<div class="wzh pwh2"><header class="hub-top" role="none">${logoHTML()}<div class="hub-side"><button type="button" class="hub-acct pw-acct" aria-haspopup="menu" aria-expanded="false" title="Your account">${avaHTML(nm, EMAIL, a.pic, '', '', a)}<span class="ha-txt"><b>${esc(nm)}</b><small>${esc(EMAIL)}</small></span><svg class="ha-chev" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button></div></header></div>`; };
  // steps: [[key, label]]; seq = numbered steps you go through in order (later ones can't be clicked yet).
  function shell({ title, sub, steps, on, body, foot, seq, inBody, bare, noReady, stat }) {
    const idx = Math.max(0, (steps || []).findIndex(s => s[0] === on));
    const pills = steps && steps.length > 1 ? `<div class="pw-steps" role="tablist">${steps.map(([k, t], i) => `<button class="pw-step${k === on ? ' on' : ''}${seq && i < idx ? ' done' : ''}" role="tab" aria-selected="${k === on}" data-pstep="${k}"${seq && i > idx ? ' disabled' : ''}>${seq ? (i + 1) + '. ' : ''}${esc(t)}</button>`).join('')}</div>` : '';
    // inBody: the title sits at the top of the card itself (a party's page)
    // (and its buttons sit beside the title rather than along the bottom)
    if (inBody) { body = `<div class="pw-intitle"><div class="pw-itt"><h2>${title}</h2>${sub ? `<p class="pw-sub">${sub}</p>` : ''}</div>${foot ? `<div class="pw-hacts">${foot}</div>` : ''}</div>${body}`; title = ''; sub = ''; foot = ''; }
    root.innerHTML = `<div role="main" class="pw${seq ? ' seq' : ''}${inBody ? ' inbody' : ''}${bare ? ' bare' : ''}${stat ? ' stat' : ''}">${headHTML()}<div class="pw-head">${title ? `<h2>${title}</h2>` : ''}${sub ? `<p class="pw-sub">${sub}</p>` : ''}${pills}${seq && steps ? `<div class="pw-now">Step ${idx + 1} of ${steps.length}<b>${esc(steps[idx][1])}</b></div>` : ''}</div>
      <div class="pw-body">${body}</div>${foot ? `<div class="pw-foot">${foot}</div>` : ''}</div>`;
    wireDie(root); if (window.pgReady && !noReady && !/Loading the party|Opening the invitation/.test(body)) window.pgReady();
    const out = root.querySelector('[data-pw="out"]'); if (out) out.onclick = () => H.signOut();
    const ac = root.querySelector('.pw-acct'); if (ac && window.pgAcctMenu) ac.onclick = e => { e.stopPropagation(); window.pgAcctMenu(ac, !TOUCH && innerWidth > 900); };
    const back = root.querySelector('.wzh-back'); if (back) back.onclick = e => { e.preventDefault(); pgGo(URLS.parties(G)); };
    return root.querySelector('.pw-body');
  }
  // (a party or invite that can't be opened gets the site's status card, on its own under the top bar)
  const note = (icon, h, text, btns) => pgStatusHTML({ icon, title: h, text, btns });
  const goHub = `<a class="pg-st-btn gold" href="${esc(URLS.hub(G))}">Go back to the lobby</a>`;
  const charRow = (c, act, label) => `<button class="pl-row pty-prow" data-${act}="${esc(c.id)}">${H.pic(c)}<span class="pty-ct"><b>${esc(c.name || 'Unnamed character')}</b><small>${esc([c.race, c.cls].filter(Boolean).join(' · ') || 'New character')}</small></span><span class="pty-go">${label}</span></button>`;
  const cardOf = c => ({ name: c.name || '', race: c.race || '', cls: c.cls || '', level: c.level || 0, thumb: c.thumb || '', player: H.myName(), path: c.path || '' });
  // A character made from here (or from an invite link) joins the party as soon as it's saved.
  const makeFor = (p, token) => { try { sessionStorage.setItem('pg-join', JSON.stringify({ p: p.id, t: token || '', name: p.name || '', at: Date.now() })); } catch (e) {} pgGo(URLS.newChar(G)); };

  // ----- making a party: 1. its name and picture, 2. adding characters -----
  function newPage() {
    document.title = 'New party — Adventurer’s Tome';
    const steps = [['name', 'Name'], ['add', 'Add characters']];
    let made = null, pic = '', nm0 = '';
    const step1 = () => {
      shell({ title: 'Create a party', steps, on: 'name', seq: true,
        body: `<h3>Name</h3><p class="hub-hint">You’ll be its DM: you see everyone’s HP, AC and conditions, open their sheets, and send them damage, healing and loot.</p>
          <form id="np-f" class="pw-form"><label class="pw-fld"><span>Party name</span><input id="np-n" maxlength="60" placeholder="e.g. The Lost Mine crew" autocomplete="off" required value="${esc(nm0)}"></label></form>
          <div class="pw-picrow">${partyPicHTML({ pic }, true)}<button class="btn" id="np-pic" type="button">${pic ? 'Change picture' : 'Add a picture'}</button><span class="hub-hint">Optional. It shows on the party and in everyone’s list.</span></div>`,
        foot: `<a class="btn" href="${esc(URLS.parties(G))}" id="np-x">Cancel</a><span class="grow"></span><button class="btn gold" id="np-ok">Create party</button>` });
      const inp = root.querySelector('#np-n'); setTimeout(() => inp.focus(), 30);
      root.querySelector('#np-x').onclick = e => { e.preventDefault(); pgGo(URLS.parties(G)); };
      const choose = async () => { nm0 = inp.value; const v = await pickPic(); if (v) { pic = v; step1(); } };
      root.querySelector('#np-pic').onclick = choose; root.querySelector('#pt-pic').onclick = choose;
      const go = async () => { const nm = inp.value.replace(/\s+/g, ' ').trim().slice(0, 60); if (!nm) { toast('Give the party a name.'); inp.focus(); return; }
        const ok = root.querySelector('#np-ok'); ok.disabled = true; ok.textContent = 'Creating…';
        const ref = PC.doc(), now = Date.now();
        try { await ref.set(Object.assign({ name: nm, dm: EMAIL, dmName: H.myName(), by: EMAIL, createdAt: now, updatedAt: now, chars: [], people: [EMAIL], mgrs: [], invited: [], inv: '', via: '', gone: '' }, pic ? { pic } : {}));
          pgLog('party_create', { target: ref.id, tName: nm }); made = { id: ref.id, name: nm, inv: '', invited: [], chars: [], dm: EMAIL }; history.replaceState(null, '', URLS.party(ref.id, nm)); step2(); }
        catch (x) { ok.disabled = false; ok.textContent = 'Create party'; fail(x, 'create it'); } };
      root.querySelector('#np-f').onsubmit = e => { e.preventDefault(); go(); }; root.querySelector('#np-ok').onclick = go;
    };
    const step2 = () => {
      const el = shell({ title: esc(made.name), steps, on: 'add', seq: true, body: `<h3>Add characters</h3>${addHTML(made)}`,
        foot: `<span class="grow"></span><button class="btn gold" id="np-open">Open the party</button>` });
      wireAdd(el, made);
      root.querySelector('#np-open').onclick = () => pgGo(URLS.party(made.id, made.name));
      root.querySelectorAll('[data-pstep="name"]').forEach(b => b.disabled = true); // already made: rename it on its page
    };
    step1();
  }

  // ----- joining (an invite link, or an email invitation): 1. the invitation, 2. which character -----
  async function joinPage(token) {
    document.title = 'Join a party — Adventurer’s Tome';
    shell({ title: 'Join a party', body: '<p class="hub-hint">Opening the invitation…</p>' });
    let inv = null; try { const d = await IC.doc(token).get(); inv = d.exists ? d.data() : null; } catch (e) {}
    if (!inv) return shell({ title: '', bare: true, stat: true, body: note('link', 'This invite link doesn’t work', 'It may have been replaced or turned off. Ask your DM for a new link.', goHub) });
    let p = null; try { const d = await PC.doc(inv.p).get(); p = d.exists ? Object.assign({ id: d.id }, d.data()) : null; } catch (e) {}
    if (Number(inv.max) > 0 && Number(inv.used) >= Number(inv.max) && !(p && (p.people || []).includes(EMAIL))) return shell({ title: '', bare: true, stat: true, body: note('link', 'This invite link has been used up', `It was for ${Number(inv.max)} player${Number(inv.max) > 1 ? 's' : ''}, and they’ve all joined. Ask your DM for a new link.`, goHub) });
    joinFlow(p || { id: inv.p, name: inv.name, dm: inv.dm, dmName: inv.dmName, chars: [], pic: inv.pic || '', n: Number(inv.n) || 0 }, token, p && (p.people || []).includes(EMAIL) && (p.chars || []).length > 0);
  }
  // The invitation itself: the party's crest, its name and DM, and what being in it means.
  const inviteCard = (p, already) => { const n = (p.chars || []).length || Number(p.n) || 0, dm = p.dmName || p.dm || '';
    const ck = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
    return `<div class="pj-card"><div class="pj-glow" aria-hidden="true"></div>
      <div class="pj-seal${p.pic ? ' pic' : ''}">${p.pic ? `<img src="${esc(p.pic)}" alt="">` : IC_PARTY}</div>
      <div class="pj-kicker">${already ? 'You’re already in' : 'You’re invited to join'}</div>
      <h2 class="pj-name">${esc(p.name || 'a party')}</h2>
      <div class="pj-meta">${dm ? `<span>Dungeon Master <b>${esc(dm)}</b></span>` : ''}${n ? `<span>${n} adventurer${n === 1 ? '' : 's'} so far</span>` : ''}</div>
      <div class="pj-rule" aria-hidden="true"><span></span>${IC_PARTY}<span></span></div>
      <ul class="pj-perks"><li>${ck}See each other’s HP, AC and conditions, live</li><li>${ck}Hand over items and cast spells on each other from your sheets</li><li>${ck}Share homebrew items with the whole party</li><li>${ck}Your DM can open every character sheet in the party</li></ul>
    </div>`; };
  function joinFlow(p, token, already) {
    const steps = [['inv', 'Invitation'], ['char', 'Choose a character']], nm = esc(p.name || 'a party');
    // the invitation on its own (no card behind it), with its two buttons right under it
    const step1 = () => { shell({ title: 'Join ' + nm, steps, on: 'inv', seq: true, bare: true,
        body: `${inviteCard(p, already)}<div class="pj-btns">${already ? `<a class="btn" href="${esc(URLS.party(p.id, p.name))}">Open the party</a>` : `<button class="btn" id="pj-no">${token ? 'Not now' : 'Decline'}</button>`}<button class="btn gold" id="pj-next">${already ? 'Bring another character' : 'Accept invitation'}</button></div>` });
      const no = root.querySelector('#pj-no'); if (no) no.onclick = async () => { if (!token) { no.disabled = true; try { await PC.doc(p.id).update({ invited: FV.arrayRemove(EMAIL) }); toast('Invitation declined.'); } catch (x) { no.disabled = false; return fail(x, 'decline it'); } } pgGo(URLS.parties(G)); };
      root.querySelector('#pj-next').onclick = step2; };
    const step2 = () => {
      const mine = myChars().filter(c => !(p.chars || []).includes(c.id)).sort((a, b) => (a.name || '').localeCompare(b.name || ''));
      const el = shell({ title: 'Join ' + nm, steps, on: 'char', seq: true,
        body: `<h3>Choose a character</h3><p class="hub-hint">Bring a character you already have, or make a new one: it joins the party as soon as it’s made. A character is in one party at a time, so one that’s in another party moves here.</p>
          ${mine.length ? `<div class="pl-list pty-pick">${mine.map(c => charRow(c, 'pc', 'Bring')).join('')}</div>` : '<p class="hub-hint">You don’t have any characters yet.</p>'}`,
        foot: `<button class="btn" id="pj-back">Back</button><span class="grow"></span><button class="btn gold" id="pj-new">+ Make a new character</button>` });
      root.querySelector('#pj-back').onclick = step1; root.querySelector('#pj-new').onclick = () => makeFor(p, token);
      root.querySelectorAll('[data-pstep="inv"]').forEach(b => b.onclick = step1);
      el.querySelectorAll('[data-pc]').forEach(b => b.onclick = async () => { const c = mine.find(x => x.id === b.dataset.pc); if (!c) return; root.querySelectorAll('.pw button').forEach(x => x.disabled = true); b.querySelector('.pty-go').textContent = 'Joining…';
        try { await ptyJoin(fs, EMAIL, p.id, c.id, token, cardOf(c)); pgLog('party_join', { target: p.id, tName: p.name, detail: c.name || '' }); toast((c.name || 'Your character') + ' joined ' + (p.name || 'the party') + '.'); pgGo(URLS.party(p.id, p.name)); }
        catch (x) { root.querySelectorAll('.pw button').forEach(y => y.disabled = false); b.querySelector('.pty-go').textContent = 'Bring'; toast(x && x.code === 'permission-denied' ? 'Couldn’t join — the link may have been turned off. Ask your DM for a new one.' : 'Couldn’t join: ' + ((x && x.message) || x)); } });
    };
    step1();
  }

  // ----- a party's own page: Characters, then (for whoever runs it) Invite players and Who runs it -----
  let CLOADED = false, LEAVING = false, P = null, PLOADED = false, PLIVE = false, CARDS = {}, PID = '', unP = null, unC = null, SEC = 'chars', JOINING = false;
  // Cards saved before picture frames took the sheet's colour have none: the DM (or the card's own player) fills it in
  // once from the saved sheet, so every frame matches its sheet without waiting for that sheet to be opened.
  const CACCFIX = new Set(); const cardAccFix = async pid => { const mgr = P && (P.dm === EMAIL || (P.mgrs || []).includes(EMAIL));
    for (const [cid, c] of Object.entries(CARDS)) { if ('acc' in c || CACCFIX.has(cid) || !(mgr || c.owner === EMAIL)) continue; CACCFIX.add(cid);
      try { const sh = fs.collection('sheets'), m = await sh.doc(cid).get(); if (!m.exists) continue; const d = m.data(); let str = d.data || '';
        for (let k = 1; k < (Number(d.n) || 1); k++) { const pp = await sh.doc(cid + '_p' + k).get(); str += (pp.exists && pp.data().data) || ''; }
        const th = (JSON.parse(str) || {}).theme || {}; await PC.doc(pid).collection('cards').doc(cid).set({ acc: /^#[0-9a-f]{6}$/i.test(th.accent || '') ? th.accent : '' }, { merge: true }); } catch (e) {} } };
  // /party/shattered-skies: the name in the address is matched against the parties you're in (or invited to); the
  // party's id works too (older links).
  async function resolveParty(x) {
    try { const d = await PC.doc(x).get(); if (d.exists) return x; } catch (e) {}
    const match = docs => { const m = docs.filter(d => partySlug(d.data().name) === x).sort((a, b) => (b.data().updatedAt || 0) - (a.data().updatedAt || 0)); return m[0] ? m[0].id : ''; };
    for (const q of [PC.where('people', 'array-contains', EMAIL), PC.where('invited', 'array-contains', EMAIL)].concat(IS_ADMIN ? [PC] : [])) { try { const r = match((await q.get()).docs); if (r) return r; } catch (e) {} }
    return '';
  }
  // The party, its cards and each character's live summary are kept in this browser too, so the page opens filled in
  // instead of drawing empty and catching up.
  const PKEY = id => 'pg-party:' + EMAIL + ':' + id, SLUGKEY = 'pg-pslug:' + EMAIL;
  const pcGet = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  let pkT = null; const partyKeep = () => { clearTimeout(pkT); pkT = setTimeout(() => { if (!P || !PID) return; const live = {}; Object.keys(LIVE).forEach(k => { const x = Object.assign({}, LIVE[k]); delete x.hb; live[k] = x; });
    const cards = {}; Object.keys(CARDS).forEach(k => { const x = Object.assign({}, CARDS[k]); delete x.hb; cards[k] = x; });
    let v = JSON.stringify({ P, cards, live }); if (v.length > 400000) v = JSON.stringify({ P, cards: {}, live: {} }); try { localStorage.setItem(PKEY(PID), v); const sl = pcGet(SLUGKEY) || {}; sl[partySlug(P.name)] = PID; localStorage.setItem(SLUGKEY, JSON.stringify(sl)); } catch (e) {} }, 800); };
  async function partyPage(pid) {
    if (pid === 'new') return newPage();
    document.title = 'Party — Adventurer’s Tome';
    const known = (pcGet(SLUGKEY) || {})[pid] || pid, cached = pcGet(PKEY(known));
    if (cached && cached.P) { PID = known; P = cached.P; CARDS = cached.cards || {}; Object.assign(LIVE, cached.live || {}); PLOADED = true; CLOADED = true; paint(); }
    else shell({ title: 'Party', body: '<div class="sk-auto" data-k="cards" data-n="4"></div><span hidden>Loading the party</span>' });
    const id = cached && cached.P ? known : await resolveParty(pid);
    if (!id) return shell({ title: '', bare: true, stat: true, body: note('party', 'You’re not in this party', 'Only its players and DM can open it. If you were invited, the invitation is on your Parties tab.', goHub) });
    PID = id;
    unP = PC.doc(id).onSnapshot(d => { PLOADED = true; PLIVE = true; P = d.exists ? Object.assign({ id: d.id }, d.data()) : null;
        if (P) { document.title = (P.name || 'Party') + ' — Adventurer’s Tome'; if (PRETTY && location.pathname !== URLS.party(P.id, P.name)) history.replaceState(null, '', URLS.party(P.id, P.name)); }
        paint(); partyKeep(); grantMine(P); },
      () => { PLOADED = true; P = null; try { localStorage.removeItem(PKEY(id)); if (window.PG_DMPARTY_KEY) localStorage.removeItem(window.PG_DMPARTY_KEY); } catch (e) {} if (window.PG_DESKED && !LEAVING) { location.reload(); return; } if (LEAVING) return; shell({ title: '', bare: true, stat: true, body: note('party', 'You’re not in this party', 'Only its players and DM can open it. If you were invited, the invitation is on your Parties tab.', goHub) }); });
    unC = PC.doc(id).collection('cards').onSnapshot(qs => { CARDS = {}; qs.docs.forEach(d => CARDS[d.id] = d.data()); CLOADED = true; paint(); partyKeep(); cardAccFix(id); }, () => { CLOADED = true; paint(); });
  }
  const statusOf = c => c.dead ? ['Dead', 'dead'] : c.stable ? ['Stable at 0 HP', 'down'] : (Number(c.maxhp) && Number(c.hp) <= 0) ? ['Down — death saves', 'down'] : null;
  // The same HP ring as on the sheet: gold for HP (red when low), blue after it for temp HP.
  const ring = (cur, max, tmp) => { max = Math.max(1, Number(max) || 0); cur = Math.max(0, Math.min(Number(cur) || 0, max)); tmp = Math.max(0, Number(tmp) || 0);
    const r = 52, C = 2 * Math.PI * r, tot = Math.max(max, cur + tmp), x = C * cur / tot, y = C * tmp / tot;
    return `<svg viewBox="0 0 120 120" aria-hidden="true"><circle class="rt" cx="60" cy="60" r="${r}"/><circle class="rf${cur / max <= .35 ? ' low' : ''}" cx="60" cy="60" r="${r}" stroke-dasharray="${x} ${C}"/>${tmp ? `<circle class="rtmp" cx="60" cy="60" r="${r}" stroke-dasharray="${y} ${C}" stroke-dashoffset="${-x}"/>` : ''}</svg>`; };
  const hrefOf = (id, c) => /^[\w-]+(\/[\w-]+)?$/.test(String(c.path || '')) ? (c.path.includes('/') ? '/' + c.path : '/character/' + c.path) : URLS.byId(id); // (a card's path is written by its player: only a plain address on this site)
  // A character in the party: picture, name and class, the HP ring, AC / speed / passive Perception, and what's on it.
  const PM_IC = { dmg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/><path d="M12.5 7.5 10.5 11l3 2-2 3.5"/></svg>',
    heal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/><path d="M12 9.5v6M9 12.5h6"/></svg>',
    temp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6z"/><path d="M12 9v6M9 12h6"/></svg>' };
  // A character's card, laid out like the cards in a sheet's Party tab: who, HP (with quick damage/heal for the DM),
  // AC/speed/level, what's on them, and its actions along the bottom.
  function memberCard(id) {
    // open: yours, one you run the party for, or one that's been shared with you
    const c = cardFor(id), mine = c.owner === EMAIL, run = canRun(P), dmMe = !!actor(), st = statusOf(c), open = mine || run || H.chars().some(x => x.id === id && (x.owner === EMAIL || (x.viewers || []).includes(EMAIL) || (x.editors || []).includes(EMAIL))), max = Number(c.maxhp) || 0, cur = Number(c.hp) || 0;
    const on = [].concat(st ? [st[0]] : [], c.conds || [], Number(c.exh) ? ['Exhaustion ' + Number(c.exh)] : [], c.conc ? ['Concentrating: ' + c.conc] : [], c.fx || []);
    const menu = [dmMe ? ['send', 'Damage, heal or give…'] : null, open ? ['open', 'Open sheet'] : null, run || mine ? ['rm', mine && !run ? 'Leave the party' : 'Remove from the party'] : null].filter(Boolean);
    const pmi = d => `<svg class="mi" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
    const PMI = { send: pmi('<path d="M12 21s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.6-7 10-7 10z"/><path d="M12 9v6M9 12h6"/>'), open: pmi('<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'), rm: pmi('<path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4"/><path d="M10 17l-5-5 5-5M5 12h11"/>') };
    const dots = (cls) => `<div class="hc-menu ${cls}"><button class="hc-dots" aria-label="More for ${esc(c.name || 'this character')}">⋯</button><div class="hc-list">${menu.map(([a, t]) => `<button data-pm="${a}" data-id="${esc(id)}"${a === 'rm' ? ' class="hc-del"' : ''}>${PMI[a] || ''}${t}</button>`).join('')}</div></div>`;
    const pic = c.thumb ? `<img class="pm-pic" src="${esc(c.thumb)}" alt=""${accStyle(c)}>` : `<span class="pm-pic pm-nopic"${accStyle(c)}>${esc(initials(c.name || '?'))}</span>`;
    const nl = String(c.name || '').length, who = `<span class="pm-txt"><b class="${nl > 26 ? 'n3' : nl > 17 ? 'n2' : ''}" title="${esc(c.name || '')}">${esc(c.name || 'A character')}</b>${c.npc ? `<small><span class="pm-npc">NPC</span></small>` : c.player || c.owner ? `<small>${esc(c.player || H.nameOf(c.owner))}${mine ? ' (you)' : ''}</small>` : ''}</span>`;
    // a player looking at the party: no controls — the HP ring with AC / speed / level / passive in a 2 × 2 grid beside it
    const grid = `<div class="pm-csts pm-quad">${[['AC', c.ac || '—'], ['Speed', c.speed || '—'], ['Level', c.level || '—'], ['Passive', c.pp || '—']].map(([k, v]) => `<span><small>${k}</small><b>${esc(String(v))}</b></span>`).join('')}</div>`;
    const hp = max ? `<div class="pm-hp"><span class="pty-ring" title="${cur} of ${max} HP${Number(c.temp) ? ' (+' + c.temp + ' temporary)' : ''}"><span class="ring-svg">${ring(c.hp, max, c.temp)}</span><b>${cur}</b><small>of ${max}</small>${Number(c.temp) ? `<em class="pm-tmp">+${Number(c.temp)}</em>` : ''}</span>
        ${dmMe ? `<div class="pm-hpq"><select class="pm-qt sel-dmg" id="pmqt-${esc(id)}" aria-label="Damage type for ${esc(c.name || 'them')}" title="Damage type: their resistances and immunities apply"><option value="">Any</option>${PTY_DT.map(t => `<option value="${t.toLowerCase()}"${pgDefTag(c.def, t)}>${ptyDtLabel(t)}</option>`).join('')}</select><input class="pm-q" id="pmq-${esc(id)}" autocomplete="off" placeholder="Amount" aria-label="Amount for ${esc(c.name || 'them')}: -20 (or 20) for damage, +20 to heal, then Enter">
          <div class="pm-hpb"><button class="pm-hb dmg" data-q="dmg" data-id="${esc(id)}" title="Damage" aria-label="Damage">${PM_IC.dmg}</button><button class="pm-hb heal" data-q="heal" data-id="${esc(id)}" title="Heal" aria-label="Heal">${PM_IC.heal}</button><button class="pm-hb tmp" data-q="temp" data-id="${esc(id)}" title="Temporary HP" aria-label="Temporary HP">${PM_IC.temp}</button></div></div>` : grid}</div>` : '';
    const stats = [!max && c.hp != null ? ['HP', c.hp] : null, ['AC', c.ac || '—'], c.speed ? ['Speed', c.speed] : null, c.level ? ['Level', c.level] : null, c.pp ? ['Passive', c.pp] : null].filter(Boolean);
    return `<div class="pm${st ? ' ' + st[1] : ''}" data-cid="${esc(id)}">
      <div class="pm-top">${open ? `<a class="pm-main" href="${esc(hrefOf(id, c))}">${pic}${who}</a>` : `<span class="pm-main">${pic}${who}</span>`}${!run && open && menu.length ? dots('pm-tr') : ''}</div>
      ${hp}${dmMe || !max ? `<div class="pm-csts">${stats.map(([k, v]) => `<span><small>${k}</small><b>${esc(String(v))}</b></span>`).join('')}</div>` : ''}
      ${on.length ? `<div class="pm-on">${on.map(t => `<span>${esc(t)}</span>`).join('')}</div>` : ''}
      ${run ? `<div class="pm-foot">${dmMe ? `<button class="btn gold sm" data-pm="send" data-id="${esc(id)}">Actions…</button>` : ''}${open ? `<a class="btn sm" href="${esc(hrefOf(id, c))}">Open sheet</a>` : ''}<span class="grow"></span>${menu.length ? dots('up') : ''}</div>` : ''}</div>`;
  }
  // Who can do things to characters from this page, and how it's sent: the DM (straight onto the sheet) or an admin;
  // anyone else with a character in the party asks — it pops up on that player's sheet for them to say yes or no.
  // Only whoever runs the party (the DM, a co-DM, an admin) acts from here; players do things from their own sheets.
  // Everything sent from this page asks first, like a change from another player does.
  const actor = () => { if (!P) return null; if (P.dm === EMAIL) return { from: '', name: H.myName() + ' (DM)', why: 'The DM', dm: true };
    if (isMgr(P)) return { from: '', name: H.myName() + ' (co-DM)', why: H.myName(), dm: true }; return null; };
  const sentMsg = (a, msg) => msg + ' — they’ll be asked to accept it.';
  // Quick damage / heal / temp HP on a card.
  async function quickHP(b) {
    const id = b.dataset.id, k = b.dataset.q, inp = root.querySelector('#pmq-' + CSS.escape(id)), n = Math.max(0, Math.floor(Math.abs(Number(String(inp && inp.value || '').trim().replace(/[−–]/g, '-').replace(/^\+/, ''))) || 0));
    if (!n) { toast('Type an amount first.'); if (inp) inp.focus(); return; }
    const a = actor(); if (!a) return; const nm = (CARDS[id] || {}).name || 'them';
    const tsel = root.querySelector('#pmqt-' + CSS.escape(id)), dt = k === 'dmg' && tsel ? tsel.value : '';
    const [kind, data, msg] = k === 'dmg' ? ['hit', Object.assign({ dmg: n, why: a.why, ask: true }, dt ? { type: dt } : {}), `${n}${dt ? ' ' + dt : ''} damage to ${nm}`] : k === 'heal' ? ['heal', { amt: n, why: a.why, ask: true }, `Healed ${nm} ${n} HP`] : ['temp', { amt: n, why: a.why, ask: true }, `Gave ${nm} ${n} temp HP`];
    b.disabled = true; try { await ptySend(fs, EMAIL, PID, id, kind, data, a.from, a.name); if (inp) inp.value = ''; if (tsel) tsel.value = ''; toast(sentMsg(a, msg)); pgLog('party_send', { target: PID, tName: P.name, detail: kind + ' → ' + nm }); } catch (x) { fail(x, 'send it'); } finally { b.disabled = false; }
  }
  function paint() { if (typeof toPaint === 'function') setTimeout(toPaint, 0);
    // a party you run (as its DM or a co-DM) opens as its DM's Desk — the DM's own desk, notes and all; a player gets the party page
    if (P && PLOADED && (P.dm === EMAIL || (P.mgrs || []).includes(EMAIL)) && window.pgDeskHost && !window.PG_DESKED) window.pgDeskHost(P);
    // no longer running it (taken off as co-DM, or the party was handed on): back to the plain party page, without the cached
    // copy that still says you run it
    if (window.PG_DESKED && PLIVE && P && P.dm !== EMAIL && !(P.mgrs || []).includes(EMAIL)) { try { localStorage.removeItem(PKEY(P.id)); if (window.PG_DMPARTY_KEY) localStorage.removeItem(window.PG_DMPARTY_KEY); } catch (e) {} location.reload(); return; }
    if (!PLOADED || JOINING || LEAVING) return;
    // not while the DM is typing an amount on a card (it'd be wiped); it catches up a moment later
    { const ae = document.activeElement; if (ae && ae.classList && (ae.classList.contains('pm-q') && ae.value || ae.classList.contains('pm-qt'))) { clearTimeout(paint.t); paint.t = setTimeout(paint, 900); return; } }
    if (!P) return shell({ title: '', bare: true, stat: true, body: note('gone', 'This party doesn’t exist anymore', 'Its DM may have deleted it.', goHub) });
    if (modal.classList.contains('on') && modal.querySelector('.pty-keep')) return;
    const run = canRun(P), ids = (P.chars || []).slice(), inParty = (P.people || []).includes(EMAIL);
    // Invited by email and not in it yet: the invitation, step by step.
    if (!inParty && !run && (P.invited || []).includes(EMAIL)) { JOINING = true; return joinFlow(P, '', false); }
    if (!inParty && !run) return shell({ title: '', bare: true, stat: true, body: note('party', 'You’re not in this party', IS_ADMIN ? 'Only its players and DM can open it. As an admin you can add characters or make yourself a co-DM from the admin panel’s Parties tab.' : 'Only its players and DM can open it. If you were invited, the invitation is on your Parties tab.', goHub) });
    repairCards(ids); watchSheets(ids);
    const mineIn = ids.filter(id => (CARDS[id] || {}).owner === EMAIL);
    const sub = `${IC_CROWN} DM <b>${esc(dmLabel(P))}</b> · ${plural(ids.length, 'character')}`;
    const title = `${partyPicHTML(P, run)}<span class="pw-tt">${esc(P.name || 'Unnamed party')}</span>${run ? ` <button class="hp-rename" id="pt-ren" title="Rename the party" aria-label="Rename the party"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg></button>` : ''}`;
    const adminNote = '';
    const invited = run && (P.invited || []).length ? `<h3 class="pw-h4">Invited</h3><div class="pl-list">${P.invited.map(em => `<div class="pl-row pty-invrow"><span class="pty-invwho"><b>${esc(H.nameOf(em))}</b><small>${H.nameOf(em) !== em ? esc(em) + ' · ' : ''}hasn’t answered yet</small></span><button class="linkbtn" data-uninv="${esc(em)}">Cancel</button></div>`).join('')}</div>` : '';
    const body = `${adminNote}
      ${ids.length ? `<div class="pm-grid">${ids.map(memberCard).join('')}</div>` : `<p class="pw-empty">No characters yet.${P.dm === EMAIL ? ' Use <b>Add characters</b> to bring some in.' : ''}</p>`}${invited}`;
    const foot = run ? `${P.dm === EMAIL ? '<button class="btn red" id="pt-del"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px;margin-right:6px"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6"/></svg><span class="pw-lg">Delete party…</span><span class="pw-sm">Delete</span></button>' : ''}<span class="grow"></span>${P.dm === EMAIL ? '<button class="btn" id="pt-add"><span class="pw-lg">Add characters</span><span class="pw-sm">Add</span></button>' : ''}${run && PRETTY ? '<button class="btn" id="pt-desk" title="Open the DM’s Desk for this party (new tab)"><span class="pw-lg">DM’s Desk</span><span class="pw-sm">Desk</span></button>' : ''}${ids.length && actor() ? '<button class="btn" id="pt-turn" title="Initiative tracker"><span class="pw-lg">Turn order</span><span class="pw-sm">Turns</span></button>' : ''}${ids.length && actor() ? '<button class="btn gold" id="pt-all"><span class="pw-lg">Party actions…</span><span class="pw-sm">Actions</span></button>' : ''}`
      : mineIn.length ? `<button class="btn" id="pt-leave">Leave the party</button><span class="grow"></span>` : inParty ? '<button class="btn" id="pt-off">Remove it from my list</button>' : '';
    const el = shell({ title, sub, body, foot, inBody: true, noReady: true });
    wirePage(el); if (window.pgReady && (CLOADED || ids.length === 0)) window.pgReady();
    if (run && P.inv) invCard(P.inv, Object.assign({}, P, { id: PID })); // (keeps the link's preview card up to date)
  }
  // A party's picture (or its icon). The DM taps it to change it.
  const partyPicHTML = (p, edit) => `<${edit ? 'button' : 'span'} class="pw-ppic${p.pic ? '' : ' none'}"${edit ? ` id="pt-pic" title="${p.pic ? 'Change the party’s picture' : 'Add a picture for the party'}" aria-label="Party picture"` : ''}>${p.pic ? `<img src="${esc(p.pic)}" alt="">` : IC_PARTY}${edit ? '<span class="pw-pedit" aria-hidden="true">✎</span>' : ''}</${edit ? 'button' : 'span'}>`;
  // Pick an image and make a small square picture of it (kept with the party, so it shows everywhere straight away).
  const pickPic = keep => new Promise(res => { const f = document.createElement('input'); f.type = 'file'; f.accept = 'image/*';
    f.onchange = () => { const file = f.files && f.files[0]; if (!file) return res(''); pgCrop(file, { shape: 'square', size: 256, title: 'Party picture', keep }).then(r => res(r ? r.url : ''), e => { toast(e.message || 'That file isn’t an image this browser can open.'); res(''); }); };
    f.click(); });
  // Live from each character's saved sheet: every save carries a summary (pcard) — HP, AC, speed, conditions — so the
  // cards change the moment a player's sheet does, open or not. Whichever is newer wins: the sheet, or its party card
  // (which is also updated when something sent to a closed sheet is applied).
  const LIVE = {}, unS = {}; let liveT = null;
  // The DM or a co-DM looking at their party: every character in it is shared with them (can edit) if it isn't yet.
  const GRANTED = {};
  function grantMine(p) { if (!p || !canRun(p)) return; (p.chars || []).forEach(id => { if (GRANTED[id]) return; GRANTED[id] = 1;
    fs.collection('sheets').doc(id).get().then(sn => { const d = sn.exists ? sn.data() : null; if (d && d.party === p.id && d.owner !== EMAIL && !(d.editors || []).includes(EMAIL)) return ptyGrant(fs, id, d, [EMAIL]); }).catch(e => console.warn('party share', e)); }); }
  function watchSheets(ids) {
    ids.forEach(id => { if (unS[id]) return; unS[id] = fs.collection('sheets').doc(id).onSnapshot(async sn => { const d = sn.exists ? sn.data() : null;
      const l = d && await sheetLive(fs, id, d); if (!l) return;
      const same = JSON.stringify(LIVE[id]) === JSON.stringify(l); LIVE[id] = l; if (!same) { clearTimeout(liveT); liveT = setTimeout(paint, 150); partyKeep(); } }, () => {}); });
    Object.keys(unS).forEach(id => { if (!ids.includes(id)) { unS[id](); delete unS[id]; delete LIVE[id]; } });
  }
  const cardFor = id => { const c = CARDS[id] || {}, l = LIVE[id]; if (!l) return c; return Number(l.at) >= Number(c.at || 0) ? Object.assign({}, c, l) : Object.assign({}, l, c); };
  // A character's card is written by its own sheet. One that was added before its sheet had been opened is filled in
  // from the summary its sheet saves along with it (HP, AC, speed…), so it never shows up blank.
  const REPAIRED = new Set();
  function repairCards(ids) {
    ids.filter(id => !REPAIRED.has(id) && !Number((CARDS[id] || {}).maxhp)).forEach(async id => { REPAIRED.add(id);
      try { const s = await fs.collection('sheets').doc(id).get(); const d = s.exists ? s.data() : null; if (!d) return;
        let pc = null; try { pc = d.pcard ? JSON.parse(d.pcard) : null; } catch (e) {}
        if (!pc) { let st = null; try { st = Number(d.n || 1) === 1 ? JSON.parse(d.data || '{}') : null; } catch (e) {} if (st && st.hp) pc = { name: st.name || '', hp: Number(st.hp.cur) || 0, temp: Number(st.hp.temp) || 0, conds: (st.conditions || []).filter(c => c !== 'Concentrating') }; }
        if (!pc) return; const upd = Object.assign({ owner: d.owner || '' }, pc, { at: Date.now() });
        CARDS[id] = Object.assign({}, CARDS[id] || {}, upd); paint();
        await PC.doc(PID).collection('cards').doc(id).set(upd, { merge: true }).catch(() => {}); } catch (e) {} });
  }
  // ----- The party's invite link: /join/shattered-skies-k3x9q. Anyone with it can bring a character in. -----
  // The invitation (invites/<code>) carries what the join page shows before you're in: name, DM, picture, how many.
  const invOf = p => ({ p: p.id, name: p.name || '', dm: p.dm || '', dmName: p.dmName || '', at: Date.now(), n: (p.chars || []).length, pic: p.pic || '' });
  // (merged, so how many players a link is for, and how many have used it, stay put when the party's name or picture changes)
  const invPut = async (code, p, extra) => { const o = Object.assign(invOf(p), extra || {}); try { await IC.doc(code).set(o, { merge: true }); } catch (x) { if (!(x && x.code === 'permission-denied')) throw x; delete o.n; delete o.pic; await IC.doc(code).set(o, { merge: true }); } };
  // How many players an invite link is for (0 = anyone), and how many have joined with it.
  const INVUSE = {}; const invUse = code => INVUSE[code] ? Promise.resolve(INVUSE[code]) : IC.doc(code).get().then(d => (INVUSE[code] = d.exists ? { max: Number(d.data().max) || 0, used: Number(d.data().used) || 0 } : { max: 0, used: 0 }), () => ({ max: 0, used: 0 }));
  const invMaxSel = (v) => `<select id="pt-lmax" class="pty-lmax" aria-label="How many players the link is for"><option value="0"${!v ? ' selected' : ''}>any number of players</option>${[1, 2, 3, 4, 5, 6, 7, 8].map(n => `<option value="${n}"${v === n ? ' selected' : ''}>${n} player${n > 1 ? 's' : ''}</option>`).join('')}</select>`;
  // the invite panel as a picture, for the link's preview card (redrawn when the party's name, picture or size changes)
  const invCardKey = p => ['png6', p.name || '', (p.pic || '').length, (p.chars || []).length, p.dmName || ''].join('|');
  const invCard = async (code, p, loud) => { try { const k = invCardKey(p); let was = null; try { was = localStorage.getItem('pg-invcard:' + code); } catch (e) {} if (was === k) return; const img = await pgInviteImage(p);
    // A sharp PNG is bigger than one Firestore document holds, so the rest of it goes in invcard/<code>/part/<i>.
    const PART = 880000, bits = []; for (let i = 0; i < img.length; i += PART) bits.push(img.slice(i, i + PART)); const D = fs.collection('invcard').doc(code);
    await D.set({ p: p.id, name: String(p.name || '').slice(0, 200), dmName: String(p.dmName || p.dm || '').slice(0, 200), n: (p.chars || []).length, img: bits[0], k: bits.length, at: Date.now() });
    for (let i = 1; i < bits.length; i++) await D.collection('part').doc(String(i)).set({ img: bits[i] }); try { localStorage.setItem('pg-invcard:' + code, k); } catch (e) {} } catch (e) { console.warn('invite card', e); if (loud || !invCard.told) { invCard.told = true; toast('The invite link works, but its preview picture couldn’t be saved: ' + ((e && (e.code || e.message)) || e)); } } };
  const invSync = p => { if (p && p.inv) { invPut(p.inv, p).catch(() => {}); invCard(p.inv, p); } };
  const invNew = async (p, max) => { const r = Array.from(crypto.getRandomValues(new Uint8Array(5)), b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');
    const code = (partySlug(p.name) || 'party').slice(0, 40) + '-' + r, old = p.inv; max = Math.max(0, Math.min(50, Math.floor(Number(max) || 0)));
    // (the party names its link before the link's picture is saved: only the current link may have one)
    await invPut(code, p, { max, used: 0 }); INVUSE[code] = { max, used: 0 }; await PC.doc(p.id).update({ inv: code, updatedAt: Date.now() }); await invCard(code, Object.assign({}, p, { inv: code }), true); if (old) { IC.doc(old).delete().catch(() => {}); { const D = fs.collection('invcard').doc(old); Promise.all([1, 2, 3, 4, 5].map(i => D.collection('part').doc(String(i)).delete().catch(() => {}))).then(() => D.delete()).catch(() => {}); } } p.inv = code; return code; };
  const invLinkHTML = p => `<div class="pty-link${p.inv ? '' : ' off'}">
      <span class="pty-link-ic" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg></span>
      ${p.inv ? `<span class="pty-link-t"><b>Invite link</b><code title="${esc(URLS.join(p.inv))}">${esc(URLS.join(p.inv).replace(/^https?:\/\//, ''))}</code></span>
        <span class="pty-link-b">${navigator.share ? '<button class="btn" id="pt-lshare">Share…</button>' : ''}<button class="btn gold" id="pt-lcopy">Copy link</button></span>`
      : `<span class="pty-link-t"><b>Invite link</b><small>Anyone you send it to can pick a character (or make one) and join.</small></span><span class="pty-link-b"><button class="btn gold" id="pt-lmake">Create link</button></span>`}
    </div><p class="hub-hint pty-link-h">${p.inv ? `<span id="pt-luse">${INVUSE[p.inv] ? invUseTxt(INVUSE[p.inv]) : 'Anyone with the link can join.'}</span> <button class="linkbtn" id="pt-lnew">Make a new link</button> for ${invMaxSel(0)} (this one stops working).` : `The link is for ${invMaxSel(0)}: once that many have joined with it, it stops working.`}</p>`;
  const invUseTxt = u => !u.max ? 'Anyone with the link can join.' : u.used >= u.max ? `Used up: ${u.max} of ${u.max} joined.` : `For ${u.max} player${u.max > 1 ? 's' : ''}: ${u.used ? u.used + ' joined, ' : ''}${u.max - u.used} spot${u.max - u.used > 1 ? 's' : ''} left.`;
  function wireLink(box, p) {
    const redraw = () => { const w = box.querySelector('.pty-linkw'); if (w) { w.innerHTML = invLinkHTML(p); wireLink(box, p); } };
    const mk = box.querySelector('#pt-lmake'); if (mk) mk.onclick = async () => { mk.disabled = true; mk.textContent = 'Creating…'; try { await invNew(p, (box.querySelector('#pt-lmax') || {}).value); redraw(); } catch (x) { mk.disabled = false; mk.textContent = 'Create link'; fail(x, 'make a link'); } };
    if (p.inv) invUse(p.inv).then(u => { const el = box.querySelector('#pt-luse'); if (el) el.textContent = invUseTxt(u); });
    const cp = box.querySelector('#pt-lcopy'); if (cp) cp.onclick = async () => { const u = URLS.join(p.inv); try { await navigator.clipboard.writeText(u); } catch (e) { const r = document.createRange(); r.selectNodeContents(box.querySelector('.pty-link code')); const sl = getSelection(); sl.removeAllRanges(); sl.addRange(r); }
      cp.textContent = 'Copied!'; cp.classList.add('ok'); setTimeout(() => { cp.textContent = 'Copy link'; cp.classList.remove('ok'); }, 1800); };
    const sh = box.querySelector('#pt-lshare'); if (sh) sh.onclick = () => navigator.share({ title: 'Join ' + (p.name || 'my party'), text: 'Join ' + (p.name || 'my party') + ' on Adventurer’s Tome', url: URLS.join(p.inv) }).catch(() => {});
    const nw = box.querySelector('#pt-lnew'); if (nw) nw.onclick = () => { const mx = (box.querySelector('#pt-lmax') || {}).value; confirmBox('Make a new invite link?', 'The current link stops working. Anyone who already joined stays in the party.', 'Make a new link', async () => { await invNew(p, mx); toast('New link made. The old one no longer works.'); setTimeout(() => box === modal ? addDialog() : redraw(), 0); }); };
  }

  // ----- Add characters: ones you can see (shared with you, or your own), or ask someone by email -----
  function addHTML(p) {
    const ids = p.chars || [], have = c => ids.includes(c.id);
    const list = H.chars().filter(c => !have(c)).sort((a, b) => (a.owner === EMAIL ? 0 : 1) - (b.owner === EMAIL ? 0 : 1) || String(a.name || '').localeCompare(String(b.name || '')));
    const row = c => `<button class="pl-row pty-prow" data-add="${esc(c.id)}" data-q="${esc((String(c.name || '') + ' ' + (c.owner !== EMAIL ? H.nameOf(c.owner) : '')).toLowerCase())}">${H.pic(c)}<span class="pty-ct"><b>${esc(c.name || 'Unnamed character')}</b><small>${esc([[c.race, c.cls].filter(Boolean).join(' · ') || 'New character', c.owner !== EMAIL ? H.nameOf(c.owner) : 'Yours'].filter(Boolean).join(' · '))}</small></span><span class="pty-go">Add</span></button>`;
    return `<p class="hub-hint">Add one of your characters or one that’s been shared with you, or invite players with the link or by email: they choose which character to bring (or make a new one) when they accept.</p>
      <h3 class="pw-h4">Characters</h3>${list.length > 6 ? '<input id="pt-acq" class="ad-search pty-acq" type="search" placeholder="Search characters or players" autocomplete="off">' : ''}${list.length ? `<div class="pl-list pty-pick">${list.map(row).join('')}</div>` : '<p class="hub-hint">No characters to add yet: make one, or ask a player to share theirs with you.</p>'}
      <h3 class="pw-h4">Invite players</h3><div class="pty-linkw">${invLinkHTML(p)}</div>
      <form id="pt-inv-f" class="who-f pl-f sh-f pty-invf"><input id="pt-inv-e" type="email" placeholder="Or invite by email address" autocomplete="off" required><button class="btn gold">Invite</button></form>
      <div class="pty-invl">${(p.invited || []).map(em => `<span class="pty-invd">${esc(em)} <small>invited</small></span>`).join('')}</div>`;
  }
  function wireAdd(box, p) {
    wireLink(box, p);
    const aq = box.querySelector('#pt-acq'); if (aq) aq.oninput = () => { const q = aq.value.trim().toLowerCase(); box.querySelectorAll('.pty-pick [data-add]').forEach(r => { r.hidden = !!q && !r.dataset.q.includes(q); }); };
    H.peoplePicker(box.querySelector('#pt-inv-e'));
    box.querySelector('#pt-inv-f').onsubmit = async e => { e.preventDefault(); const inp = box.querySelector('#pt-inv-e'), em = inp.value.trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { toast('Type an email address.'); return; }
      if ((p.invited || []).includes(em)) { toast(em + ' is already invited.'); return; }
      try { await PC.doc(p.id).update({ invited: FV.arrayUnion(em), updatedAt: Date.now() }); pgLog('party_invite', { target: p.id, tName: p.name, detail: em }); p.invited = (p.invited || []).concat([em]); inp.value = '';
        const l = box.querySelector('.pty-invl'); if (l) l.insertAdjacentHTML('beforeend', `<span class="pty-invd">${esc(em)} <small>invited</small></span>`); toast('Invited ' + em + '. They’ll see it on their characters page.'); } catch (x) { fail(x, 'invite them'); } };
    box.querySelectorAll('[data-add]').forEach(b => b.onclick = async () => { const c = H.chars().find(x => x.id === b.dataset.add); if (!c) return; b.disabled = true; const g = b.querySelector('.pty-go'); g.textContent = 'Adding…';
      try { await addChar(c, p); p.chars = (p.chars || []).concat([c.id]); g.textContent = 'Added'; } catch (x) { b.disabled = false; g.textContent = 'Add'; fail(x, 'add it'); } });
  }
  const IC_NPC = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/><path d="M17 3l1.2 2.4L21 6l-2 1.8.5 2.7L17 9.2l-2.5 1.3.5-2.7L13 6l2.8-.6z" fill="currentColor" stroke="none"/></svg>';
  function addDialog() {
    modal.innerHTML = `<div class="hub-card wide pty-keep pty-addc"><h2>Add characters</h2>${addHTML(P)}<div class="pty-npc"><span class="pty-npc-ic" aria-hidden="true">${IC_NPC}</span><div><b>Make an NPC</b><small>Built like any character, but it lives on this party page only: everyone in the party sees its card, it isn’t in anyone’s character list, and only you can open it.</small></div><button class="btn" id="ac-npc">Make an NPC</button></div><div class="row"><button class="btn gold" id="ac-x">Done</button></div></div>`;
    modal.classList.add('on'); wireAdd(modal, P);
    modal.querySelector('#ac-npc').onclick = () => { try { sessionStorage.setItem('pg-join', JSON.stringify({ p: PID, t: '', name: P.name || '', at: Date.now(), npc: true })); } catch (e) {} pgGo(URLS.newChar(G)); };
    modal.querySelector('#ac-x').onclick = () => { close(); paint(); };
  }
  // Bring a character in: your own joins straight away; someone else's is added by the DM, and its sheet learns which
  // party it's in the next time its player opens it.
  async function addChar(c, p) {
    if (c.owner === EMAIL) return ptyJoin(fs, EMAIL, p.id, c.id, p.inv || '', cardOf(c));
    let pc = null; try { const s = await fs.collection('sheets').doc(c.id).get(); pc = s.exists && s.data().pcard ? JSON.parse(s.data().pcard) : null; } catch (e) {}
    await PC.doc(p.id).update({ chars: FV.arrayUnion(c.id), people: FV.arrayUnion(c.owner), invited: FV.arrayRemove(c.owner), updatedAt: Date.now() });
    await PC.doc(p.id).collection('cards').doc(c.id).set(Object.assign({ owner: c.owner, name: c.name || '', race: c.race || '', cls: c.cls || '', level: c.level || 0, thumb: c.thumb || '', player: H.nameOf(c.owner || ''), path: c.path || '' }, pc || {}, { at: Date.now() }), { merge: true }).catch(() => {});
    if ((c.editors || []).includes(EMAIL)) await ptySetSheetParty(fs, c.id, p.id).catch(() => {});
    pgLog('party_add', { target: p.id, tName: p.name, detail: c.name || c.id });
  }
  const fail = (x, what) => toast(x && x.code === 'permission-denied' ? 'You can’t do that in this party.' : 'Couldn’t ' + what + ': ' + ((x && x.message) || x));
  // ----- Turn order: the DM's initiative tracker, a small window like Roll20's. Every character in the party is in it;
  // the DM types the numbers, or they fill in by themselves when a player rolls initiative on their sheet (any dice mode
  // where the sheet sees the total). Kept on this device per party; the top row is whose turn it is. -----
  const TKEY = () => 'pg-turn:' + PID;
  let TO = null, unI = null, INIT = {};
  const toLoad = () => { let t = null; try { t = JSON.parse(localStorage.getItem(TKEY()) || 'null'); } catch (e) {} t = t && typeof t === 'object' ? t : {};
    return { rows: Array.isArray(t.rows) ? t.rows : [], round: Number(t.round) || 1, cut: Number(t.cut) || 0, x: t.x, y: t.y, h: t.h, open: !!t.open, min: !!t.min }; };
  // The players see the same turn order on their sheets while the DM has it open: the DM's copy is mirrored to the party
  // (names and initiative only — a monster's HP and AC stay with the DM). Players fill in their own initiative.
  let toSyncT = null, toLastSent = '';
  const toMirror = () => { clearTimeout(toSyncT); toSyncT = setTimeout(() => { if (!TO || !PID || !P || !canRun(P)) return;
    const num = v => v === '' || v == null || isNaN(Number(v)) ? '' : Number(v);
    const rows = TO.rows.slice(0, 60).map(r => r.custom ? { k: 'x', id: String(r.id).slice(0, 40), name: r.reveal ? String(r.name || '').slice(0, 60) : '', pic: r.reveal && okPic(r.pic) ? r.pic : '', v: num(r.v), down: !!(Number(r.maxhp) && r.hp !== '' && r.hp != null && Number(r.hp) <= 0) } : { k: 'c', id: String(r.id).slice(0, 40), v: num(r.v) });
    const body = { open: !!TO.open, round: Number(TO.round) || 1, rows }, key = JSON.stringify(body); if (key === toLastSent) return; toLastSent = key;
    PC.doc(PID).collection('turn').doc('now').set(Object.assign(body, { at: Date.now(), by: EMAIL })).catch(() => { toLastSent = ''; }); }, 250); };
  let TO_SELF = false; const toSave = () => { if (!TO) return; try { localStorage.setItem(TKEY(), JSON.stringify(TO)); } catch (e) {} toMirror(); TO_SELF = true; try { window.dispatchEvent(new StorageEvent('storage', { key: TKEY() })); } catch (e) {} TO_SELF = false; }; // (tells the DM's Desk in this same page)
  // Brings the list in line with the party: new characters added (at the bottom), departed ones dropped; fills rolls.
  function toSync() {
    if (!TO || !P) return false; let ch = false; const ids = P.chars || [];
    TO.rows = TO.rows.filter(r => { const keep = r.custom || ids.includes(r.id); if (!keep) ch = true; return keep; });
    ids.forEach(id => { if (!TO.rows.some(r => r.id === id)) { TO.rows.push({ id, v: '', at: 0 }); ch = true; } });
    TO.rows.forEach(r => { const i = !r.custom && INIT[r.id]; if (i && Number(i.at) > Math.max(Number(r.at) || 0, TO.cut) && typeof i.v === 'number') { r.v = i.v; r.at = Number(i.at); r.fresh = Date.now(); ch = true; } });
    return ch;
  }
  function initWatch() {
    if (unI || !PID || !actor()) return;
    unI = PC.doc(PID).collection('init').onSnapshot(qs => { const was = INIT; INIT = {}; qs.docs.forEach(d => INIT[d.id] = d.data());
      if (!TO) TO = toLoad(); const got = qs.docChanges().filter(x => x.type !== 'removed' && Number(x.doc.data().at) > TO.cut && (!was[x.doc.id] || was[x.doc.id].at !== x.doc.data().at));
      if (toSync()) { toSave(); toPaint(); if (got.length && !document.getElementById('towin')) { const d = got[0].doc.data(); toast(`${d.n || 'A player'} rolled ${Number(d.v)} for initiative. It’s in your Turn order.`); } } }, () => {});
  }
  // HP and AC under each name: a party member's come live from their sheet; someone added by hand (or sent from the
  // DM's Desk) keeps them here, and the DM can tap the HP to change it (−7 / +5 / a new number).
  const okPic = u => typeof u === 'string' && u.length <= 24000 && /^data:image\/(svg\+xml|png|jpe?g|webp)[;,]/.test(u);
  const toVitals = (r, c) => { const hp = r.custom ? r.hp : c.hp, max = Number(r.custom ? r.maxhp : c.maxhp) || 0, tmp = r.custom ? 0 : Number(c.temp) || 0, ac = r.custom ? r.ac : c.ac;
    const has = v => v !== '' && v != null && !isNaN(Number(v)), pct = has(hp) && max ? Math.max(0, Math.min(1, Number(hp) / max)) : null;
    const tone = pct == null ? '' : Number(hp) <= 0 ? ' out' : pct <= .25 ? ' low' : pct <= .5 ? ' mid' : '';
    const hpTxt = `<span>${has(hp) ? `${Math.max(Number(hp), 0)}${max ? `<i>/${max}</i>` : ''}${tmp ? `<em>+${tmp}</em>` : ''}` : '—'}</span>`;
    const hpEl = r.custom ? `<button class="to-hp${tone}" data-hp="${esc(r.id)}" title="Change HP">${TO_ICON.heart}${hpTxt}</button>` : `<span class="to-hp${tone}" title="Hit points">${TO_ICON.heart}${hpTxt}</span>`;
    const acEl = r.custom ? `<button class="to-ac" data-ac="${esc(r.id)}" title="Change AC">${TO_ICON.shield}${has(ac) ? esc(String(ac)) : '—'}</button>` : `<span class="to-ac" title="Armor class">${TO_ICON.shield}${has(ac) ? esc(String(ac)) : '—'}</span>`;
    return `<span class="to-vit">${hpEl}${acEl}</span>`; };
  const toRowHTML = (r, i) => { const c = r.custom ? { name: r.name } : cardFor(r.id), nm = c.name || 'Unnamed';
    const pic = r.custom && okPic(r.pic) ? `<img class="to-pic to-tok" src="${esc(r.pic)}" alt="">` : r.custom ? `<span class="to-pic to-np">${esc(initials(nm))}</span>` : c.thumb ? `<img class="to-pic" src="${esc(c.thumb)}" alt=""${accStyle(c)}>` : `<span class="to-pic to-np"${accStyle(c)}>${esc(initials(nm))}</span>`;
    const down = (r.custom ? r.hp !== '' && r.hp != null && Number(r.hp) <= 0 && Number(r.maxhp) : Number(c.maxhp) && Number(c.hp) <= 0);
    return `<li class="to-row${i === 0 ? ' cur' : ''}${down ? ' down' : ''}${r.fresh && Date.now() - r.fresh < 4000 ? ' fresh' : ''}" data-i="${i}"><button class="to-rm" data-x="${i}" title="Take ${esc(nm)} off the list" aria-label="Remove ${esc(nm)} from the turn order">${pic}<span class="to-rmx" aria-hidden="true">✕</span></button><span class="to-who"><span class="to-nm" title="${esc(nm)}">${esc(nm)}</span>${toVitals(r, c).replace(/<\/span>$/, '') + (r.custom ? `<button class="to-eye${r.reveal ? ' on' : ''}" data-eye="${esc(r.id)}" title="${r.reveal ? 'Players see its name — tap to hide it' : 'Players see no name or picture — tap to show them'}" aria-label="${r.reveal ? 'Hide its name from players' : 'Show its name to players'}" aria-pressed="${!!r.reveal}">${r.reveal ? TO_ICON.eye : TO_ICON.eyeOff}</button>` : '') + '</span>'}</span><input class="to-v" data-i="${i}" inputmode="numeric" placeholder="–" value="${esc(String(r.v ?? ''))}" aria-label="Initiative for ${esc(nm)}"></li>`; };
  function toPaint() {
    const w = document.getElementById('towin'); if (!w || !TO) return;
    const ae = document.activeElement; if (ae && ae.classList.contains('to-v') && w.contains(ae)) { clearTimeout(toPaint.t); toPaint.t = setTimeout(toPaint, 700); return; }
    w.querySelector('.to-list').innerHTML = TO.rows.length ? TO.rows.map(toRowHTML).join('') : '<li class="to-empty">No one yet.</li>';
    w.querySelector('.to-cnt b').textContent = TO.rows.length; w.querySelector('.to-rnd b').textContent = TO.round; w.classList.toggle('min', !!TO.min);
    const mb = w.querySelector('.to-min'); mb.title = TO.min ? 'Show the list' : 'Shrink to the title bar'; mb.setAttribute('aria-label', mb.title); mb.setAttribute('aria-expanded', String(!TO.min));
    w.querySelectorAll('.to-v').forEach(x => { x.onchange = () => { const r = TO.rows[+x.dataset.i]; if (!r) return; const t = x.value.trim(); r.v = t === '' ? '' : (isNaN(Number(t)) ? t : Number(t)); r.at = Date.now(); toSave(); };
      x.onfocus = () => x.select();
      x.onkeydown = e => { if (e.key === 'Enter') { x.blur(); const n = w.querySelector(`.to-v[data-i="${+x.dataset.i + 1}"]`); if (n) n.focus(); } }; });
    w.querySelectorAll('[data-x]').forEach(b => b.onclick = () => { TO.rows.splice(+b.dataset.x, 1); toSave(); toPaint(); });
    w.querySelectorAll('[data-eye]').forEach(b => b.onclick = () => { const r = TO.rows.find(x => x.id === b.dataset.eye); if (!r) return; r.reveal = !r.reveal; toSave(); toPaint(); });
    w.querySelectorAll('[data-hp]').forEach(b => b.onclick = () => { const r = TO.rows.find(x => x.id === b.dataset.hp); if (r) toEditNum(r, 'hp', b); });
    w.querySelectorAll('[data-ac]').forEach(b => b.onclick = () => { const r = TO.rows.find(x => x.id === b.dataset.ac); if (r) toEditNum(r, 'ac', b); });
  }
  // Tapping a hand-added row's HP or AC turns it into a little box: "-7" takes damage, "+5" heals, a plain number sets it.
  function toEditNum(r, k, btn) {
    const inp = document.createElement('input'); inp.className = 'to-ed'; inp.inputMode = 'text'; inp.value = ''; inp.placeholder = k === 'hp' ? (r.hp !== '' && r.hp != null ? `${r.hp} → −7 / +5` : 'HP') : String(r.ac ?? 'AC');
    inp.setAttribute('aria-label', k === 'hp' ? 'Damage (−7), healing (+5) or new HP' : 'New AC'); btn.replaceWith(inp); inp.focus();
    let done = false; const fin = ok => { if (done) return; done = true; const t = inp.value.trim().replace(/[−–]/g, '-');
      if (ok && t) { const n = Number(t.replace(/^\+/, '')); if (!isNaN(n)) { if (k === 'hp') { const cur = Number(r.hp) || 0, max = Number(r.maxhp) || 0; let v = /^[+-]/.test(t) ? cur + n : n; v = Math.max(0, max && /^\+/.test(t) ? Math.min(max, v) : v); r.hp = v; if (!max || v > max) r.maxhp = Math.max(max, v); } else r.ac = n; r.hpAt = Date.now(); toSave(); } }
      toPaint(); };
    inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); fin(true); } if (e.key === 'Escape') { e.stopPropagation(); fin(false); } }; inp.onblur = () => fin(true);
  }
  // "Add someone…": type one in, or pick creatures and NPCs saved in your DM's Desk (their HP then stays in sync with it).
  function toAddDialog(mode) {
    const fld = (id, lbl, ph, num) => `<label class="to-af"><span>${lbl}</span><input id="${id}" ${num ? 'inputmode="numeric"' : ''} placeholder="${ph}" maxlength="${num ? 4 : 60}" autocomplete="off"></label>`;
    const desk = mode === 'desk';
    modal.innerHTML = `<div class="hub-card${desk ? ' wide' : ''}"><h2>Add to the turn order</h2><div class="to-amode" role="tablist"><button role="tab" data-am="new" aria-selected="${!desk}" class="${desk ? '' : 'on'}">Someone new</button><button role="tab" data-am="desk" aria-selected="${desk}" class="${desk ? 'on' : ''}">From your DM’s Desk</button></div>
      ${desk ? '<div class="to-dk" id="ta-dk"><p class="hub-hint">Loading your desk…</p></div>' : `<form id="ta-f" class="who-f to-addf">${fld('ta-n', 'Name', 'e.g. Goblin boss')}<div class="to-arow">${fld('ta-i', 'Initiative', '–', 1)}${fld('ta-h', 'HP', '–', 1)}${fld('ta-a', 'AC', '–', 1)}</div><p class="hub-hint">Only the name is needed. Tap HP or AC in the list later to change them.</p><button type="submit" hidden></button></form>`}
      <div class="row"><button class="btn ghost" id="ta-x">Cancel</button><button class="btn gold" id="ta-ok"${desk ? ' disabled' : ''}>Add</button></div></div>`;
    modal.classList.add('on'); const $m = s => modal.querySelector(s);
    modal.querySelectorAll('[data-am]').forEach(b => b.onclick = () => { if ((b.dataset.am === 'desk') !== desk) toAddDialog(b.dataset.am); });
    $m('#ta-x').onclick = close;
    if (!desk) {
      setTimeout(() => $m('#ta-n').focus(), 30);
      const num = s => { const t = $m(s).value.trim(); return t === '' || isNaN(Number(t)) ? '' : Number(t); };
      const go = () => { const name = $m('#ta-n').value.replace(/\s+/g, ' ').trim().slice(0, 60); if (!name) return $m('#ta-n').focus(); const hp = num('#ta-h');
        TO.rows.push({ custom: true, id: 'x' + Date.now().toString(36), name, v: num('#ta-i'), at: Date.now(), hp, maxhp: hp, ac: num('#ta-a') }); toSave(); toPaint(); close(); };
      $m('#ta-f').onsubmit = e => { e.preventDefault(); go(); }; $m('#ta-ok').onclick = go; return;
    }
    const box = $m('#ta-dk'), picked = new Map(); let items = [];
    const n = v => Number(v) || 0, sg = v => (v >= 0 ? '+' : '') + v;
    fs.collection('desks').doc((P && P.dm) || EMAIL).collection('party').doc(PID).collection('sessions').get().then(qs => { // (this party's own DM's Desk, shared with its co-DMs)
      if (!box.isConnected) return;
      const ses = qs.docs.map(d => d.data() && d.data().data).filter(x => x && x.id).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
      items = []; const html = ses.map(se => { const rows = [];
        (se.groups || []).forEach(g => (g.list || []).forEach(x => { if (!x || !x.iid) return; const k = items.push({ kind: 'c', x, se }) - 1; const on = TO.rows.some(r => r.desk === x.iid);
          rows.push(`<label class="to-dkr${on ? ' in' : ''}"><input type="checkbox" data-k="${k}"${on ? ' disabled' : ''}><span class="to-dkn"><b>${esc(x.name || 'Creature')}</b><small>${g.name && (se.groups || []).length > 1 ? esc(g.name) + ' · ' : ''}${on ? 'already in the turn order' : `HP ${n(x.hp)}/${n(x.max)} · AC ${n(x.ac) || '—'}${x.ini != null ? ' · init ' + sg(n(x.ini)) : ''}`}</small></span></label>`); }));
        (se.cards || []).filter(c => c && c.kind === 'npc' && c.npc && c.npc.name && !(se.groups || []).some(g => (g.list || []).some(x => x.name === c.npc.name))).forEach(c => { const k = items.push({ kind: 'n', c, se }) - 1;
          rows.push(`<label class="to-dkr"><input type="checkbox" data-k="${k}"><span class="to-dkn"><b>${esc(c.npc.name)}</b><small>NPC${c.npc.occupation ? ' · ' + esc(c.npc.occupation) : ''} · no stat block</small></span></label>`); });
        return rows.length ? `<details class="to-dks" open><summary>${esc(se.title || 'Encounter')}<small>${rows.length}</small></summary>${rows.join('')}</details>` : ''; }).join('');
      box.innerHTML = html ? `<p class="hub-hint">Pick who joins the fight. Their initiative is rolled for them; damage you deal here or in the desk stays in sync.</p><div class="to-dkl">${html}</div>` : `<p class="hub-hint">Nothing saved in your DM’s Desk yet. Add creatures or NPCs to an encounter there first.</p>${PRETTY ? `<p><a class="btn" href="/desk?for=${encodeURIComponent(PID)}" target="_blank">Open the DM’s Desk</a></p>` : ''}`;
      box.querySelectorAll('[data-k]').forEach(c => c.onchange = () => { if (c.checked) picked.set(c.dataset.k, items[+c.dataset.k]); else picked.delete(c.dataset.k); const ok = $m('#ta-ok'); ok.disabled = !picked.size; ok.textContent = picked.size > 1 ? `Add ${picked.size}` : 'Add'; });
    }, x => { if (box.isConnected) box.innerHTML = `<p class="hub-hint">${x && x.code === 'permission-denied' ? 'Your DM’s Desk can’t be read yet: the site’s database rules need the DM’s Desk update.' : 'Couldn’t load your DM’s Desk. Check your connection and try again.'}</p>`; });
    $m('#ta-ok').onclick = () => { if (!picked.size) return; const now = Date.now(), d20 = () => 1 + Math.floor(Math.random() * 20), got = [];
      picked.forEach(it => { if (it.kind === 'c') { const x = it.x, v = d20() + n(x.ini); TO.rows.push({ custom: true, id: 'd' + now.toString(36) + Math.random().toString(36).slice(2, 6), name: x.name || 'Creature', v, at: now, hp: n(x.hp), maxhp: n(x.max), ac: n(x.ac) || '', desk: x.iid, hpAt: n(x.hpAt) || now, pic: okPic(x.pic) ? x.pic : '' }); got.push(`${x.name} ${v}`); }
        else { const v = d20(); TO.rows.push({ custom: true, id: 'x' + now.toString(36) + Math.random().toString(36).slice(2, 6), name: it.c.npc.name, v, at: now, hp: '', maxhp: '', ac: '' }); got.push(`${it.c.npc.name} ${v}`); } });
      toSave(); toPaint(); close(); toast('Rolled initiative: ' + got.join(' · ')); };
  }
  // The DM's Desk (another tab) adds and updates rows in the same saved list.
  window.addEventListener('storage', e => { if (TO_SELF || !PID || e.key !== TKEY()) return; if (!TO) TO = toLoad(); const keep = { x: TO.x, y: TO.y, h: TO.h, open: TO.open, min: TO.min }; TO = Object.assign(toLoad(), keep); toSync(); toPaint(); toMirror(); });
  const TO_ICON = { eye: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>', eyeOff: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3l18 18M10.6 5.1A9.9 9.9 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6C3.9 8.4 2 12 2 12s3.6 7 10 7a9.6 9.6 0 0 0 4.4-1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>', heart: '<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.1 0 3.6 1.2 5.3 3.1 1.7-1.9 3.2-3.1 5.3-3.1 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z"/></svg>', shield: '<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true"><path d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5l-8-3z"/></svg>', sort: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6h10M4 12h7M4 18h4"/><path d="M18 5v14M15 16l3 3 3-3"/></svg>',
    gear: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3h.1a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8v.1a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
    left: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
    right: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>' };
  window.pgTurnOrder = show => turnOrder(show == null ? !document.getElementById('towin') : !!show);
  // (the Desk's dice roller folds the turn order down to its title bar on a phone, one sheet at a time)
  window.pgTurnFold = () => { if (document.getElementById('towin') && TO && !TO.min) { TO.min = true; toSave(); toPaint(); } };
  function turnOrder(show) {
    if (!actor()) return; if (!TO) TO = toLoad(); toSync();
    let w = document.getElementById('towin'); if (w) { if (!show) { w.id = ''; w.classList.add('closing'); setTimeout(() => w.remove(), PG_CALM ? 0 : 240); TO.open = false; toSave(); } return; }
    // (a phone shows one sheet at a time: opening the turn order puts the dice roller away)
    const drAway = () => { if (innerWidth <= 640) { const x = document.querySelector('.drwin:not(.closing) .dr-x'); if (x) x.click(); } }; drAway();
    w = document.createElement('div'); w.id = 'towin'; w.className = 'towin'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-label', 'Turn order');
    w.innerHTML = `<div class="to-hd"><span class="to-tt">Turn Order</span><button class="to-min" data-to="min">—</button><button class="to-c" title="Close" aria-label="Close">✕</button></div>
      <div class="to-body"><div class="to-sub"><span class="to-cnt">Count: <b>0</b></span><span class="to-rnd">Round <b>1</b></span><button class="to-ib" data-to="sort" title="Sort highest first" aria-label="Sort highest first">${TO_ICON.sort}</button></div>
      <ol class="to-list"></ol>
      <div class="to-ft"><button class="to-nav" data-to="prev" title="Previous turn" aria-label="Previous turn">${TO_ICON.left}</button>
        <span class="to-gw"><button class="to-ib to-gear" data-to="menu" title="More" aria-label="More" aria-haspopup="menu" aria-expanded="false">${TO_ICON.gear}</button>
          <span class="to-menu" role="menu" hidden><button role="menuitem" data-to="add">Add someone…</button><button role="menuitem" data-to="players">Add the players</button><button role="menuitem" data-to="sort">Sort highest first</button><button role="menuitem" data-to="reveal">Show all names to players</button><button role="menuitem" data-to="conceal">Hide all names from players</button><button role="menuitem" data-to="clear">Start a new fight</button></span></span>
        <button class="to-nav to-next" data-to="next" title="Next turn" aria-label="Next turn">${TO_ICON.right}</button></div></div>`;
    document.body.appendChild(w);
    const vw = innerWidth, vh = innerHeight, W = Math.min(260, vw - 16);
    if (TO.h && innerWidth > 884) w.style.height = Math.max(240, Math.min(vh - 16, TO.h)) + 'px';
    w.style.left = Math.max(8, Math.min(vw - W - 8, TO.x != null ? TO.x : vw - W - 24)) + 'px'; w.style.top = Math.max(8, Math.min(vh - 120, TO.y != null ? TO.y : 90)) + 'px';
    TO.open = true; toSave(); toPaint();
    // remembers its height after you drag the corner to resize it
    if (window.ResizeObserver) { let rt = null; new ResizeObserver(() => { if (TO.min || innerWidth <= 884 || !w.isConnected) return; clearTimeout(rt); rt = setTimeout(() => { const h = w.getBoundingClientRect().height; if (h > 100) { TO.h = Math.round(h); toSave(); } }, 300); }).observe(w); }
    // drag by the title bar
    const hd = w.querySelector('.to-hd'); hd.onpointerdown = e => { if (e.target.closest('button')) return; e.preventDefault();
      if (innerWidth <= 884) { const y0 = e.clientY; hd.setPointerCapture(e.pointerId); hd.onpointermove = m => { w.style.transform = `translateY(${Math.max(0, m.clientY - y0)}px)`; };
        hd.onpointerup = m => { hd.onpointermove = hd.onpointerup = null; if (m.clientY - y0 > 70) turnOrder(false); else w.style.transform = ''; }; return; }
      const r = w.getBoundingClientRect(), ox = e.clientX - r.left, oy = e.clientY - r.top; hd.setPointerCapture(e.pointerId); w.classList.add('drag');
      hd.onpointermove = m => { const x = Math.max(0, Math.min(innerWidth - r.width, m.clientX - ox)), y = Math.max(0, Math.min(innerHeight - 40, m.clientY - oy)); w.style.left = x + 'px'; w.style.top = y + 'px'; };
      hd.onpointerup = () => { hd.onpointermove = hd.onpointerup = null; w.classList.remove('drag'); TO.x = parseFloat(w.style.left); TO.y = parseFloat(w.style.top); toSave(); }; };
    w.querySelector('.to-c').onclick = () => turnOrder(false);
    const menu = w.querySelector('.to-menu'), gear = w.querySelector('.to-gear'), menuOpen = o => { menu.hidden = !o; gear.setAttribute('aria-expanded', String(o)); };
    document.addEventListener('pointerdown', e => { if (!menu.hidden && !e.target.closest('.to-gw')) menuOpen(false); });
    w.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { menuOpen(false); gear.focus(); } });
    w.querySelectorAll('[data-to]').forEach(b => b.onclick = () => { const a = b.dataset.to; document.activeElement && document.activeElement.blur && document.activeElement.blur();
      if (a === 'menu') return menuOpen(menu.hidden);
      menuOpen(false);
      if (a === 'min') { TO.min = !TO.min; if (!TO.min && innerWidth <= 640) { const x = document.querySelector('.drwin:not(.closing) .dr-x'); if (x) x.click(); } if (!TO.min && TO.h && innerWidth > 884) w.style.height = TO.h + 'px'; else if (TO.min) w.style.height = ''; toSave(); return toPaint(); }
      // the round goes up each time the turn comes back round to whoever was on top after sorting
      const num = r => r.v === '' || isNaN(Number(r.v)) ? -Infinity : Number(r.v);
      if (a === 'sort') { TO.rows.sort((x, y) => num(y) - num(x)); TO.rows.forEach((r, i) => r.first = i === 0); }
      if ((a === 'next' || a === 'prev') && TO.rows.length && !TO.rows.some(r => r.first)) TO.rows[0].first = true;
      if (a === 'next' && TO.rows.length > 1) { TO.rows.push(TO.rows.shift()); if (TO.rows[0].first) TO.round++; }
      if (a === 'prev' && TO.rows.length > 1) { if (TO.rows[0].first) TO.round = Math.max(1, TO.round - 1); TO.rows.unshift(TO.rows.pop()); }
      if (a === 'add') return toAddDialog();
      if (a === 'players') { const ids = (P && P.chars) || []; let n = 0; ids.forEach(id => { if (!TO.rows.some(r => r.id === id)) { TO.rows.push({ id, v: '', at: 0 }); n++; } }); toast(n ? `Added ${n} player character${n === 1 ? '' : 's'}.` : 'All the players are already in the Turn order.'); }
      if (a === 'reveal' || a === 'conceal') TO.rows.forEach(r => { if (r.custom) r.reveal = a === 'reveal'; });
      if (a === 'clear') { TO.rows = TO.rows.filter(r => !r.custom).map(r => ({ id: r.id, v: '', at: 0 })); TO.round = 1; TO.cut = Date.now(); Object.keys(INIT).forEach(id => PC.doc(PID).collection('init').doc(id).delete().catch(() => {})); }
      toSave(); toPaint(); });
  }
  function wirePage(el) {
    const $1 = s => root.querySelector(s), on = (s, f) => { const b = $1(s); if (b) b.onclick = f; };
    on('#pt-ren', () => askText('Rename the party', P.name || '', 60, async v => { await PC.doc(PID).update({ name: v, updatedAt: Date.now() }); invSync(Object.assign({}, P, { id: PID, name: v })); }));
    on('#pt-pic', async () => { const k = 'party:' + PID, cur = P.pic;
      const pic = cur ? await new Promise(res => picChoice(cur, () => pgRecrop(k, cur, { shape: 'square', size: 256, title: 'Party picture' }).then(r => res(r ? r.url : ''), () => res('')), () => pickPic(k).then(res), { title: 'Party picture' })) : await pickPic(k); if (!pic) return; try { await PC.doc(PID).update({ pic, updatedAt: Date.now() }); invSync(Object.assign({}, P, { id: PID, pic })); toast('Picture updated.'); } catch (x) { fail(x, 'save the picture'); } });
    on('#pt-add', () => addDialog());
    on('#pt-all', () => sendDialog(null));
    on('#pt-turn', () => turnOrder(!document.getElementById('towin')));
    on('#pt-desk', () => { window.open('/desk?for=' + encodeURIComponent(PID), '_blank'); });
    initWatch(); if (TO && document.getElementById('towin') && toSync()) { toSave(); toPaint(); }
    el.querySelectorAll('[data-uninv]').forEach(b => b.onclick = async () => { const em = b.dataset.uninv; try { await PC.doc(PID).update({ invited: FV.arrayRemove(em) }); } catch (x) { fail(x, 'cancel it'); } });
    on('#pt-leave', () => { const mine = (P.chars || []).filter(id => (CARDS[id] || {}).owner === EMAIL), pid = PID, pnm = P.name || ''; confirmBox(`Leave ${esc(pnm || 'the party')}?`, `${mine.length > 1 ? 'Your characters leave' : 'Your character leaves'} the party. The DM can invite you again.`, 'Leave', async () => { LEAVING = true; try { for (const id of mine) await ptyLeave(fs, EMAIL, pid, id, { owner: EMAIL }); } catch (x) { LEAVING = false; throw x; } try { localStorage.removeItem(PKEY(pid)); } catch (e) {} pgLog('party_leave', { target: pid, tName: pnm }); close(); toast('You left ' + (pnm || 'the party') + '.'); pgGo(URLS.parties(G)); }); });
    on('#pt-off', async () => { try { await PC.doc(PID).update({ people: FV.arrayRemove(EMAIL), invited: FV.arrayRemove(EMAIL), updatedAt: Date.now() }); pgGo(URLS.parties(G)); } catch (x) { fail(x, 'do that'); } });
    on('#pt-del', () => deleteParty(P, () => pgGo(URLS.parties(G))));
    el.querySelectorAll('.hc-dots').forEach(b => b.onclick = e => { e.stopPropagation(); const w = b.parentElement, o = !w.classList.contains('on'); el.querySelectorAll('.hc-menu.on').forEach(x => x.classList.remove('on')); w.classList.toggle('on', o); });
    el.querySelectorAll('[data-q]').forEach(b => b.onclick = () => quickHP(b));
    el.querySelectorAll('.pm-q').forEach(x => x.onkeydown = e => { if (e.key === 'Enter') { const b = x.closest('.pm').querySelector(/^\s*\+/.test(x.value) ? '[data-q=heal]' : '[data-q=dmg]'); if (b) quickHP(b); } }); // ("+20" heals, "-20" or "20" is damage)
    el.querySelectorAll('[data-pm]').forEach(b => b.onclick = () => { const id = b.dataset.id, c = CARDS[id] || {}; const m = b.closest('.hc-menu'); if (m) m.classList.remove('on');
      if (b.dataset.pm === 'send') sendDialog(id);
      if (b.dataset.pm === 'open') pgGo(hrefOf(id, c));
      if (b.dataset.pm === 'rm') { const self = c.owner === EMAIL && !canRun(P), pid = PID, pnm = P.name || '', lastMine = self && (P.chars || []).filter(x => (CARDS[x] || {}).owner === EMAIL).length <= 1;
        confirmBox(self ? `Leave ${esc(pnm || 'the party')}?` : `Remove ${esc(c.name || 'this character')}?`, 'It leaves the party: the others no longer see it, and nothing more can be sent to it. The character isn’t deleted.', self ? 'Leave' : 'Remove',
        async () => { if (lastMine) LEAVING = true; try { await ptyLeave(fs, EMAIL, pid, id, { owner: c.owner, asMgr: c.owner !== EMAIL }); } catch (x) { LEAVING = false; throw x; } pgLog('party_remove', { target: pid, tName: pnm, detail: c.name || id }); if (c.npc && G) fs.collection('groups/' + G + '/chars').doc(id).set({ npc: FV.delete() }, { merge: true }).catch(() => {}); close(); toast((c.name || 'The character') + ' left the party.'); if (lastMine) { try { localStorage.removeItem(PKEY(pid)); } catch (e) {} pgGo(URLS.parties(G)); } }); } });
  }
  function askText(title, val, max, save) {
    modal.innerHTML = `<div class="hub-card"><h2>${esc(title)}</h2><form id="at-f" class="who-f"><input id="at-n" maxlength="${max}" value="${esc(val)}" required></form><div class="row"><button class="btn ghost" id="at-x">Cancel</button><button class="btn gold" id="at-ok">Save</button></div></div>`;
    modal.classList.add('on'); const inp = modal.querySelector('#at-n'); setTimeout(() => { inp.focus(); inp.select(); }, 30);
    const go = async () => { const v = inp.value.replace(/\s+/g, ' ').trim().slice(0, max); if (!v) return; try { await save(v); close(); } catch (x) { fail(x, 'save it'); } };
    modal.querySelector('#at-f').onsubmit = e => { e.preventDefault(); go(); }; modal.querySelector('#at-ok').onclick = go; modal.querySelector('#at-x').onclick = close;
  }
  function confirmBox(title, text, label, go) {
    modal.innerHTML = `<div class="hub-card"><h2>${title}</h2><p class="hub-hint">${esc(text)}</p><div class="row"><button class="btn ghost" id="cb-x">Cancel</button><button class="btn red" id="cb-ok">${esc(label)}</button></div></div>`;
    modal.classList.add('on'); modal.querySelector('#cb-x').onclick = close;
    modal.querySelector('#cb-ok').onclick = async e => { e.target.disabled = true; try { await go(); close(); } catch (x) { e.target.disabled = false; fail(x, 'do that'); } };
  }
  // Admins: hand a party to a different DM (an account's email; admins get suggestions as they type).
  function changeDM(p) {
    modal.innerHTML = `<div class="hub-card"><h2>Change the DM</h2><p class="hub-hint">${esc(p.name || 'The party')} is run by ${esc(p.dmName || H.nameOf(p.dm) || p.dm)}. The new DM sees every character in it and can send them things.</p>
      <form id="dm-f" class="who-f pl-f sh-f"><input id="dm-e" type="email" placeholder="Their name or email" autocomplete="off" required><button class="btn gold">Make DM</button></form><button class="btn ghost" id="dm-x">Cancel</button></div>`;
    modal.classList.add('on'); H.peoplePicker(modal.querySelector('#dm-e')); modal.querySelector('#dm-x').onclick = close; setTimeout(() => modal.querySelector('#dm-e').focus(), 30);
    modal.querySelector('#dm-f').onsubmit = async e => { e.preventDefault(); const em = modal.querySelector('#dm-e').value.trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { toast('Type an email address.'); return; }
      const nm = H.nameOf(em) === em ? '' : H.nameOf(em);
      try { const oldM = ptyMgrsOf(p); await PC.doc(p.id).update({ dm: em, dmName: nm, people: FV.arrayUnion(em), mgrs: [], updatedAt: Date.now() });
        for (const c of p.chars || []) { await ptyRevokeId(fs, c, oldM.filter(m => m !== em)); try { const sn = await fs.collection('sheets').doc(c).get(); if (sn.exists && sn.data().party === p.id) await ptyGrant(fs, c, sn.data(), [em]); } catch (x) {} }
        invSync(Object.assign({}, p, { dm: em, dmName: nm }));
        pgLog('party_dm', { target: p.id, tName: p.name, detail: 'DM is now ' + em }); close(); toast((nm || em) + ' is now the DM of ' + (p.name || 'the party') + '.'); } catch (x) { fail(x, 'change the DM'); } };
  }
  // Admins: a party's co-DMs (they run it alongside the DM: open every sheet, send things, and their DM's Desk hosts it
  // too). Only added or taken off from here.
  function manageCoDMs(p0) {
    const draw = () => { const p = AROWS.find(x => x.id === p0.id) || p0, list = (p.mgrs || []).filter(m => m !== p.dm);
      modal.innerHTML = `<div class="hub-card"><h2>Co-DMs</h2><p class="hub-hint">Co-DMs run ${esc(p.name || 'the party')} alongside its DM, ${esc(p.dmName || H.nameOf(p.dm) || p.dm)}: they can open every character in it and send damage, healing, loot and conditions. They don’t see the players’ chat.</p>
        ${list.length ? `<ul class="cdm-l">${list.map(m => `<li><span><b>${esc(H.nameOf(m) === m ? m.split('@')[0] : H.nameOf(m))}</b><small>${esc(m)}</small></span><button class="btn ghost cdm-rm" data-em="${esc(m)}">Remove</button></li>`).join('')}</ul>` : '<p class="hub-hint cdm-none">No co-DMs yet.</p>'}
        <form id="cdm-f" class="who-f pl-f sh-f"><input id="cdm-e" type="email" placeholder="Their name or email" autocomplete="off" required><button class="btn gold">Add co-DM</button></form><div class="row"><button class="btn ghost" id="cdm-x">Done</button></div></div>`;
      modal.classList.add('on'); H.peoplePicker(modal.querySelector('#cdm-e')); modal.querySelector('#cdm-x').onclick = close; setTimeout(() => { const i = modal.querySelector('#cdm-e'); if (i) i.focus(); }, 30);
      modal.querySelector('#cdm-f').onsubmit = async e => { e.preventDefault(); const em = modal.querySelector('#cdm-e').value.trim().toLowerCase();
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { toast('Type an email address.'); return; }
        if (em === p.dm) { toast((H.nameOf(em) || em) + ' is already the DM.'); return; }
        if ((p.mgrs || []).includes(em)) { toast((H.nameOf(em) || em) + ' is already a co-DM.'); return; }
        try { await PC.doc(p.id).update({ mgrs: FV.arrayUnion(em), people: FV.arrayUnion(em), invited: FV.arrayRemove(em), updatedAt: Date.now() }); p.mgrs = (p.mgrs || []).concat(em);
          for (const c of p.chars || []) { try { const sn = await fs.collection('sheets').doc(c).get(); if (sn.exists && sn.data().party === p.id) await ptyGrant(fs, c, sn.data(), [em]); } catch (x) {} }
          pgLog('party_codm', { target: p.id, tName: p.name, detail: 'made ' + em + ' a co-DM' }); pgDeskShare(fs, p.dm, true); toast((H.nameOf(em) === em ? em : H.nameOf(em)) + ' is now a co-DM of ' + (p.name || 'the party') + '.'); draw(); } catch (x) { fail(x, 'add the co-DM'); } };
      modal.querySelectorAll('.cdm-rm').forEach(b => b.onclick = async () => { const em = b.dataset.em; b.disabled = true;
        // (they stay in the party's list only if they also play a character in it)
        let plays = false; try { const cs = await PC.doc(p.id).collection('cards').get(); plays = cs.docs.some(d => d.data().owner === em); } catch (x) {}
        try { await PC.doc(p.id).update(Object.assign({ mgrs: FV.arrayRemove(em), updatedAt: Date.now() }, plays ? {} : { people: FV.arrayRemove(em) })); p.mgrs = (p.mgrs || []).filter(x => x !== em);
          if (em !== p.dm) for (const c of p.chars || []) await ptyRevokeId(fs, c, [em]);
          pgLog('party_codm', { target: p.id, tName: p.name, detail: 'took ' + em + ' off as co-DM' }); pgDeskShare(fs, p.dm, true); toast((H.nameOf(em) === em ? em : H.nameOf(em)) + ' is no longer a co-DM.'); draw(); } catch (x) { b.disabled = false; fail(x, 'remove the co-DM'); } }); };
    draw();
  }
  // Clear a party's chat and whispers: the players' sheets delete everything sent before now (nobody here reads it).
  function clearPartyChat(p) { confirmBox('Clear ' + esc(p.name || 'this party') + '’s chat?', 'Every chat message and whisper sent so far disappears for all of its players. It can’t be undone.', 'Clear chat', async () => {
    try { await fs.collection('parties').doc(p.id).update({ chatClear: Date.now() }); pgLog('party_chat_clear', { target: p.id, tName: p.name }); toast((p.name || 'The party') + '’s chat was cleared.'); } catch (x) { toast('Couldn’t clear the chat: ' + ((x && (x.code || x.message)) || x)); } }); }
  function deleteParty(p, after) {
    confirmBox(`Delete ${esc(p.name || 'this party')}?`, 'The party is gone for everyone in it. The characters aren’t deleted — they just aren’t in a party anymore.', 'Delete party', async () => {
      const ref = PC.doc(p.id), cs = await ref.collection('cards').get().catch(() => null);
      if (cs) for (const d of cs.docs) await d.ref.delete().catch(() => {});
      for (const c of p.chars || []) await ptyRevokeId(fs, c, null); // the party's shares go with it
      if (IS_ADMIN) for (const c of p.chars || []) await ptySetSheetParty(fs, c, '').catch(() => {});
      if (p.inv) await IC.doc(p.inv).delete().catch(() => {});
      await ref.delete(); pgLog('party_delete', { target: p.id, tName: p.name }); toast((p.name || 'The party') + ' was deleted.'); if (after) after(); });
  }

  // ----- the DM sends something to one character, or to everyone -----
  // Loot comes from the same lists as the sheet's Add an item (loaded only when needed).
  let DNDP = null; const loadDND = () => DNDP || (DNDP = window.DND && window.DND.gear ? Promise.resolve() : fetch(window.PG_ASSETS.data).then(r => r.text()).then(t => { const s = document.createElement('script'); s.textContent = t; document.body.appendChild(s); }).catch(() => {}));
  const lootList = () => { const D = window.DND || {}, out = []; (D.weapons || []).forEach(w => out.push([w[0], 'Weapon'])); (D.armor || []).forEach(a => out.push([a[0], 'Armor'])); (D.gear || []).forEach(g => out.push([g[0], 'Gear'])); (D.magic || []).forEach(m => { if (!/^(Weapon|Armor|Shield|Ammunition) \+\d$/.test(m[0])) out.push([m[0], (m[3] || 'magic') + ' magic item']); }); return out; };
  // ----- Party actions: the DM picks who (everyone, or some), what, and the details -----
  const SI = d => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const PA_KINDS = [
    ['dmg', 'Damage', SI('<path d="M14.5 17.5L3 6V3h3l11.5 11.5"/><path d="M13 19l6-6M16 16l4 4M19 21l2-2"/>')],
    ['heal', 'Heal', SI('<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z"/><path d="M12 9v6M9 12h6"/>')],
    ['temp', 'Temp HP', SI('<path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z"/><path d="M12 9v6M9 12h6"/>')],
    ['save', 'Saving throw', SI('<path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>')],
    ['cond', 'Condition', SI('<circle cx="12" cy="12" r="9"/><path d="M8 15s1.5-2 4-2 4 2 4 2M9 9h.01M15 9h.01"/>')],
    ['loot', 'Give item', SI('<path d="M20 12v9H4v-9M2 7h20v5H2zM12 21V7M12 7H7.5a2.5 2.5 0 1 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 1 0 0-5C13 2 12 7 12 7z"/>')],
    ['coins', 'Give coins', SI('<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>')],
    ['insp', 'Inspiration', SI('<path d="M12 2l3 6.5 7 .8-5.2 4.8 1.4 7L12 17.6 5.8 21l1.4-7L2 9.3l7-.8z"/>')],
    ['rest', 'Rest', SI('<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>')],
    ['msg', 'Message', SI('<path d="M4 5h16v11H8l-4 4z"/>')]];
  function sendDialog(id) {
    const all = (P.chars || []).slice(); let sel = new Set(id ? [id] : all), kind = 'dmg';
    const F = { n: '', type: '', save: 'DEX', dc: '', half: true, sdmg: '', why: '', conds: [], exh: '0', cmode: 'add', rounds: '', item: '', qty: 1, note: '', coins: {}, split: true, rest: 'short', msg: '' };
    const nm = i => (CARDS[i] || {}).name || 'A character';
    const whoTxt = () => { const n = sel.size; return n === all.length && n > 1 ? 'everyone' : n === 1 ? nm([...sel][0]) : n + ' characters'; };
    const goTxt = () => { const n = Number(F.n) || 0, w = whoTxt(); return { dmg: n ? `Deal ${n} damage to ${w}` : `Damage ${w}`, heal: F.n === 'max' ? `Heal ${w} to full` : n ? `Heal ${w} ${n} HP` : `Heal ${w}`, temp: n ? `Give ${w} ${n} temp HP` : `Give ${w} temp HP`, cond: F.conds.length ? `${F.cmode === 'rm' ? 'Remove' : 'Add'} ${F.conds.length > 2 ? F.conds.length + ' conditions' : F.conds.join(' and ')}${F.exh !== '0' ? ' + exhaustion' : ''}` : F.exh !== '0' ? `Change ${w}’s exhaustion` : `${F.cmode === 'rm' ? 'Remove' : 'Add'} conditions`, save: `Ask ${w} for a ${F.save} save${Number(F.dc) ? ' (DC ' + Number(F.dc) + ')' : ''}`, loot: `Give ${w} ${F.item ? (Number(F.qty) > 1 ? F.qty + ' × ' : '') + F.item : 'an item'}`, coins: `Give ${w} coins`, insp: `Give ${w} Inspiration`, rest: `Ask ${w} for a ${F.rest} rest`, msg: `Send to ${w}` }[kind]; };
    const chip = i => { const c = cardFor(i); return `<button class="pa-who${sel.has(i) ? ' on' : ''}" data-who="${esc(i)}" aria-pressed="${sel.has(i)}">${c.thumb ? `<img src="${esc(c.thumb)}" alt=""${accStyle(c)}>` : `<span class="pa-ini">${esc(initials(c.name || '?'))}</span>`}<span class="pa-wt"><b>${esc(c.name || 'A character')}</b>${Number(c.maxhp) ? `<small>${Number(c.hp) || 0}/${c.maxhp} HP</small>` : ''}</span></button>`; };
    const seg = (key, opts) => `<div class="pa-seg">${opts.map(([v, t]) => `<button class="${String(F[key]) === String(v) ? 'on' : ''}" data-f="${key}" data-v="${esc(v)}">${esc(t)}</button>`).join('')}</div>`;
    const field = (lbl, html, cls) => `<label class="pa-fld${cls ? ' ' + cls : ''}"><span>${lbl}</span>${html}</label>`;
    const inp = (key, o = {}) => { const h = `<input class="pa-in${o.num ? ' num' : ''}" data-in="${key}" value="${esc(F[key] === 'max' ? '' : F[key])}"${o.num ? ' type="number" min="0" inputmode="numeric"' : ''}${o.ph ? ` placeholder="${esc(o.ph)}"` : ''}${o.list ? ` list="${o.list}"` : ''}${o.max ? ` maxlength="${o.max}"` : ''}>`; return o.num ? pgStepper(h) : h; };
    const form = () => {
      if (kind === 'dmg') return `<div class="pa-row">${field('Amount', inp('n', { num: 1, ph: '0' }), 'sm')}${field('Damage type', `<select class="pa-in sel-dmg" data-in="type"><option value="">Any</option>${PTY_DMG.map(t => `<option value="${t}"${F.type === t ? ' selected' : ''}${sel.size === 1 ? pgDefTag(cardFor([...sel][0]).def, t) : ''}>${ptyDtLabel(t)}</option>`).join('')}</select>`)}</div>
        ${field('What hit them <em>(they see this)</em>', inp('why', { ph: 'e.g. Falling rocks', max: 80 }))}<p class="pa-note">${F.save ? 'Each player rolls the save on their sheet; the damage lands once they have.' : 'It’s taken off their HP straight away (after temp HP, resistances and immunities).'}</p>`;
      if (kind === 'heal') return `<div class="pa-row">${field('Amount', inp('n', { num: 1, ph: '0' }), 'sm')}<button class="btn${F.n === 'max' ? ' gold' : ''} pa-full" data-f="n" data-v="max">To full HP</button></div>${field('From what <em>(optional)</em>', inp('why', { ph: 'e.g. A night at the temple', max: 80 }))}`;
      if (kind === 'temp') return `${field('Temporary HP', inp('n', { num: 1, ph: '0' }), 'sm')}${field('From what <em>(optional)</em>', inp('why', { ph: 'e.g. Inspiring speech', max: 80 }))}<p class="pa-note">Temporary HP don’t stack: anyone who already has more keeps theirs.</p>`;
      if (kind === 'save') return `${field('Ability', seg('save', [['STR', 'STR'], ['DEX', 'DEX'], ['CON', 'CON'], ['INT', 'INT'], ['WIS', 'WIS'], ['CHA', 'CHA']]))}
        <div class="pa-row">${field('DC', inp('dc', { num: 1, ph: '15' }), 'sm')}${field('What it’s for <em>(they see this)</em>', inp('why', { ph: 'e.g. Collapsing bridge', max: 80 }))}</div>
        <div class="pa-row">${field('Damage if they fail <em>(optional)</em>', inp('sdmg', { num: 1, ph: '0' }), 'sm')}${Number(F.sdmg) ? field('Damage type', `<select class="pa-in sel-dmg" data-in="type"><option value="">Any</option>${PTY_DMG.map(t => `<option value="${t}"${F.type === t ? ' selected' : ''}${sel.size === 1 ? pgDefTag(cardFor([...sel][0]).def, t) : ''}>${ptyDtLabel(t)}</option>`).join('')}</select>`) : ''}</div>
        ${Number(F.sdmg) ? `<label class="pa-chk"><input type="checkbox" data-in="half"${F.half ? ' checked' : ''}> Half damage on a success</label>` : ''}
        <p class="pa-note">Each player rolls on their sheet and is told straight away whether they made it.</p>`;
      if (kind === 'cond') return `${field('Add or remove', seg('cmode', [['add', 'Add'], ['rm', 'Remove']]))}
        <div class="pa-cchips">${PTY_CONDS.map(c => `<button class="pa-cchip${F.conds.includes(c) ? ' on' : ''}" data-cc="${c}" aria-pressed="${F.conds.includes(c)}"><span class="ci">${PTY_CI[c] || '•'}</span>${c}</button>`).join('')}</div>
        ${field('Exhaustion', seg('exh', [['0', 'No change'], ['1', '+1 level'], ['-1', '−1 level']]))}
        ${F.cmode === 'add' && F.conds.length ? `<div class="pa-row">${field('For how many rounds <em>(optional)</em>', inp('rounds', { num: 1, ph: 'until removed' }), 'sm')}${field('Why <em>(optional)</em>', inp('why', { ph: 'e.g. Spider bite', max: 80 }))}</div>` : ''}`;
      if (kind === 'loot') return `${field('Item', inp('item', { ph: 'Search the item lists, or type your own', list: 'pa-ql', max: 120 }))}<datalist id="pa-ql"></datalist>
        <div class="pa-row">${field('How many', inp('qty', { num: 1 }), 'sm')}${field('Notes <em>(optional)</em>', inp('note', { ph: 'e.g. Engraved with a raven', max: 300 }))}</div><p class="pa-note">Items from the lists arrive with their stats (weapons, armor, magic items); anything else arrives as a custom item. ${sel.size > 1 ? 'Each of them gets this many.' : ''}</p>`;
      if (kind === 'coins') return `<div class="pa-coins">${['pp', 'gp', 'ep', 'sp', 'cp'].map(c => `<label class="pa-fld"><span>${c.toUpperCase()}</span>${pgStepper(`<input class="pa-in num" data-coin="${c}" type="number" min="0" inputmode="numeric" placeholder="0" value="${esc(F.coins[c] || '')}">`)}</label>`).join('')}</div>
        ${sel.size > 1 ? `${field('How', seg('split', [[true, 'Split it between them'], [false, 'Each gets this much']]))}` : ''}`;
      if (kind === 'insp') return `<p class="pa-note big">${sel.size > 1 ? 'Each of them gets' : 'They get'} Inspiration: advantage on one attack roll, saving throw or ability check of their choice.</p>`;
      if (kind === 'rest') return `${field('Which rest', seg('rest', [['short', 'Short rest'], ['long', 'Long rest']]))}<p class="pa-note">It pops up on their sheet with a button to take it, so they still choose hit dice, spells and the rest.</p>`;
      return `${field('Message', `<textarea class="pa-in" data-in="msg" rows="3" maxlength="500" placeholder="It pops up on their sheet">${esc(F.msg)}</textarea>`)}`;
    };
    // The window is drawn once; choosing who, what or an option only redraws the part that changed (no flashing).
    let built = false, lastKind = null;
    const paintD = () => {
      if (!built || !modal.querySelector('.hub-card.pa')) { built = true;
        modal.innerHTML = `<div class="hub-card wide pty-keep pa"><h2>Party actions</h2>
          <div class="pa-body"><div class="pa-h">Who</div><div class="pa-whos"></div><div class="pa-h">What</div><div class="pa-kinds"></div><div class="pa-form"></div></div>
          <div class="row pa-foot"><button class="btn ghost" id="sd-x">Close</button><button class="btn gold" id="sd-go"></button></div></div>`;
        modal.classList.add('on'); const card = modal.querySelector('.pa');
        card.querySelector('#sd-x').onclick = () => { close(); paint(); };
        card.querySelector('#sd-go').onclick = go;
        card.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !card.contains(b)) return;
          if (b.dataset.who) { const w = b.dataset.who; if (w === '*') sel = sel.size === all.length ? new Set() : new Set(all); else sel.has(w) ? sel.delete(w) : sel.add(w); paintD(); }
          else if (b.dataset.kind) { kind = b.dataset.kind; if (kind !== 'heal' && F.n === 'max') F.n = ''; paintD(); }
          else if (b.dataset.cc) { const c = b.dataset.cc; F.conds = F.conds.includes(c) ? F.conds.filter(x => x !== c) : F.conds.concat([c]); paintD(); }
          else if (b.dataset.f) { const k = b.dataset.f, v = b.dataset.v; F[k] = v === 'true' ? true : v === 'false' ? false : v; paintD(); } });
        card.addEventListener('input', e => { const x = e.target;
          if (x.dataset.in) { F[x.dataset.in] = x.type === 'checkbox' ? x.checked : x.value; goBtn(); }
          else if (x.dataset.coin) F.coins[x.dataset.coin] = x.value; });
        card.addEventListener('change', e => { const x = e.target; if (x.dataset.in) { F[x.dataset.in] = x.type === 'checkbox' ? x.checked : x.value; if (x.type === 'checkbox' || x.tagName === 'SELECT') paintD(); else goBtn(); } });
      }
      const card = modal.querySelector('.pa');
      card.querySelector('.pa-whos').innerHTML = `${all.length > 1 ? `<button class="pa-who all${sel.size === all.length ? ' on' : ''}" data-who="*"><span class="pa-ini">${IC_PARTY}</span><span class="pa-wt"><b>Everyone</b><small>${plural(all.length, 'character')}</small></span></button>` : ''}${all.map(chip).join('')}`;
      card.querySelector('.pa-kinds').innerHTML = PA_KINDS.map(([k, t, ic]) => `<button class="pa-kind${kind === k ? ' on' : ''}" data-kind="${k}">${ic}<span>${t}</span></button>`).join('');
      // the form keeps whatever box you're typing in: it's only redrawn when what it shows changes
      const fh = form(), fb = card.querySelector('.pa-form');
      if (fb.dataset.h !== fh) { const a = document.activeElement, key = a && fb.contains(a) && (a.dataset.in || a.dataset.coin); fb.innerHTML = fh; fb.dataset.h = fh;
        const back = key && fb.querySelector(`[data-in="${key}"], [data-coin="${key}"]`); if (back) back.focus(); }
      if (kind === 'loot') loadDND().then(() => { const dl = card.querySelector('#pa-ql'); if (dl && !dl.options.length) dl.innerHTML = lootList().map(([n, t]) => `<option value="${esc(n)}">${esc(t)}</option>`).join(''); });
      if (kind !== lastKind) { lastKind = kind; const first = fb.querySelector('input:not([type=checkbox]), textarea'); if (first && !TOUCH) first.focus(); }
      goBtn();
    };
    const goBtn = () => { const g = modal.querySelector('#sd-go'); if (g && !g.dataset.busy) { g.textContent = goTxt(); g.disabled = !sel.size; } };
    const go = () => { const ids = all.filter(i => sel.has(i)); if (!ids.length) return toast('Choose who it’s for.');
      const n = Math.max(0, Math.floor(Number(F.n) || 0)), why = String(F.why || '').trim(), by = why || (actor() || {}).why || 'The DM';
      if (kind === 'dmg') { if (!n) return toast('Type how much damage.'); return send(ids, ['hit', { dmg: n, type: F.type, why: by }]); }
      if (kind === 'save') { const dc = Math.floor(Number(F.dc) || 0), dmg = Math.max(0, Math.floor(Number(F.sdmg) || 0)); if (!dc) return toast('Type the DC.'); return send(ids, ['hit', { dmg, type: dmg ? F.type : '', why: by, save: F.save, dc, half: dmg ? !!F.half : false, saveOnly: !dmg }]); }
      if (kind === 'heal') return F.n === 'max' ? send(ids, ['heal', { amt: 'max', why: by }]) : n ? send(ids, ['heal', { amt: n, why: by }]) : toast('Type how much to heal, or choose To full HP.');
      if (kind === 'temp') return n ? send(ids, ['temp', { amt: n, why: by }]) : toast('Type how many temporary HP.');
      if (kind === 'cond') { const ex = Number(F.exh) || 0; if (!F.conds.length && !ex) return toast('Pick a condition (or an exhaustion change).');
        return send(ids, F.cmode === 'rm' || !F.conds.length ? ['cure', { conds: F.cmode === 'rm' ? F.conds.slice() : [], exh: ex, why: by }] : ['cond', { conds: F.conds.slice(), cond: F.conds[0], exh: ex, rounds: Number(F.rounds) || 0, why: by }]); }
      if (kind === 'loot') { const it = String(F.item || '').trim().slice(0, 120); if (!it) return toast('Pick or type an item.'); return send(ids, ['loot', { name: it, qty: Math.max(1, Math.floor(Number(F.qty) || 1)), notes: String(F.note || '').trim() }]); }
      if (kind === 'coins') { const c = {}; Object.keys(F.coins).forEach(k => { const x = Math.max(0, Math.floor(Number(F.coins[k]) || 0)); if (x) c[k] = x; }); if (!Object.keys(c).length) return toast('Type some coins.'); return send(ids, ['coins', c], ids.length > 1 && F.split); }
      if (kind === 'insp') return send(ids, ['inspire', {}]);
      if (kind === 'rest') return send(ids, ['rest', { kind: F.rest }]);
      const m = String(F.msg || '').trim(); if (!m) return toast('Type a message.'); return send(ids, ['note', { text: m }]); };
    const send = async (ids, [k, data], split) => {
      const b = modal.querySelector('#sd-go'); if (b) { b.disabled = true; b.dataset.busy = '1'; b.textContent = 'Sending…'; } let ok = 0;
      for (let j = 0; j < ids.length; j++) { let d = data;
        if (split) { d = {}; Object.keys(data).forEach(c => { const each = Math.floor(data[c] / ids.length), rest = data[c] - each * ids.length, x = each + (j === 0 ? rest : 0); if (x) d[c] = x; }); if (!Object.keys(d).length) continue; }
        const a = actor(); if (!a) break; try { await ptySend(fs, EMAIL, PID, ids[j], k, Object.assign({}, d, { ask: true }), a.from, a.name); ok++; } catch (x) { console.warn(x); } }
      if (b) { delete b.dataset.busy; goBtn(); }
      if (ok) { close(); paint(); toast(sentMsg(actor(), `Sent to ${ok === 1 ? nm(ids[0]) : plural(ok, 'character')}`)); pgLog('party_send', { target: PID, tName: P.name, detail: k + ' → ' + whoTxt() }); } else toast('Couldn’t send it — check your connection.');
    };
    paintD();
  }

  // ----- admin: every party, and whether it's in your own list -----
  let AROWS = [], ALIVE = null;
  // Keep every DM's co-DM desk list right (it's what lets co-DMs reach the DM's creatures and note pictures), once per
  // admin visit: catches co-DMs added before the rules allowed it, or who stepped down on their own.
  let SHARED_DONE = false; const deskShareAll = rows => { if (SHARED_DONE || !rows.length) return; SHARED_DONE = true; const by = {};
    rows.forEach(p => { if (!p.dm) return; const s = by[p.dm] = by[p.dm] || new Set(); (p.mgrs || []).forEach(m => { if (m && m !== p.dm) s.add(m); }); });
    Object.entries(by).forEach(async ([dm, set]) => { const codms = [...set].sort(), ref = fs.collection('deskshare').doc(dm);
      try { const cur = await ref.get(), had = cur.exists ? cur.data().codms || [] : null; if (had ? JSON.stringify(had) === JSON.stringify(codms) : !codms.length) return; await ref.set({ codms, at: Date.now() }); } catch (e) { console.warn('desk share', dm, e); } }); };
  // Admins: put any character on the site in a party (it moves out of any party it's in now). Its owner is added to
  // the party, the character is shared with the DM, and its sheet learns which party it's in.
  function adminAddChar(p) {
    const lib = fs.collection('groups/' + G + '/chars');
    modal.innerHTML = `<div class="hub-card wide pty-keep"><h2>Add a character to ${esc(p.name || 'the party')}</h2><p class="hub-hint">Any character on the site. It moves here from any party it’s in now.</p><input id="aa-q" class="ad-search" placeholder="Search by character name" autocomplete="off"><div class="pl-list pty-pick" id="aa-l"></div><div class="row"><button class="btn gold" id="aa-x">Done</button></div></div>`;
    modal.classList.add('on'); const q = modal.querySelector('#aa-q'), l = modal.querySelector('#aa-l'); let t = null;
    const show = async () => { const v = q.value.trim().toLowerCase().slice(0, 24);
      try { const r = await (v ? lib.where('keys', 'array-contains', v).limit(30) : lib.orderBy('updatedAt', 'desc').limit(30)).get();
        const rows = r.docs.map(d => Object.assign({ id: d.id }, d.data())).filter(c => !(p.chars || []).includes(c.id)); await H.needNames(rows.map(c => c.owner));
        l.innerHTML = rows.map(c => `<button class="pl-row pty-prow" data-aa="${esc(c.id)}">${H.pic(c)}<span class="pty-ct"><b>${esc(c.name || 'Unnamed character')}</b><small>${esc([[c.race, c.cls].filter(Boolean).join(' · '), H.nameOf(c.owner || '')].filter(Boolean).join(' · '))}</small></span><span class="pty-go">Add</span></button>`).join('') || '<p class="hub-hint">Nothing matches.</p>';
        l.querySelectorAll('[data-aa]').forEach(b => b.onclick = async () => { const c = rows.find(x => x.id === b.dataset.aa); if (!c) return; b.disabled = true; const g = b.querySelector('.pty-go'); g.textContent = 'Adding…';
          try { const sh = await fs.collection('sheets').doc(c.id).get(), sd = sh.exists ? sh.data() : {}; const old = sd.party || '';
            if (old && old !== p.id) await ptyLeave(fs, EMAIL, old, c.id, { owner: c.owner, asMgr: true }).catch(() => {});
            let pc = null; try { pc = sd.pcard ? JSON.parse(sd.pcard) : null; } catch (e) {}
            await PC.doc(p.id).update({ chars: FV.arrayUnion(c.id), people: FV.arrayUnion(c.owner), invited: FV.arrayRemove(c.owner), updatedAt: Date.now() });
            await PC.doc(p.id).collection('cards').doc(c.id).set(Object.assign({ owner: c.owner, name: c.name || '', race: c.race || '', cls: c.cls || '', level: c.level || 0, thumb: c.thumb || '', player: H.nameOf(c.owner || ''), path: c.path || '' }, pc || {}, { at: Date.now() }), { merge: true }).catch(() => {});
            await ptySetSheetParty(fs, c.id, p.id).catch(() => {});
            await ptyGrant(fs, c.id, Object.assign({ g: G }, sd), ptyMgrsOf(p)).catch(() => {});
            p.chars = (p.chars || []).concat([c.id]); g.textContent = 'Added'; pgLog('party_add', { target: p.id, tName: p.name, detail: c.name || c.id }); }
          catch (x) { b.disabled = false; g.textContent = 'Add'; fail(x, 'add it'); } }); } catch (x) { l.innerHTML = '<p class="hub-hint">Couldn’t search: ' + esc(x.message || x) + '</p>'; } };
    q.oninput = () => { clearTimeout(t); t = setTimeout(show, 200); }; show(); setTimeout(() => q.focus(), 30);
    modal.querySelector('#aa-x').onclick = close;
  }
  function adminTab(B, A) {
    const el = B(); A.HA().innerHTML = '';
    el.innerHTML = `<div class="adm-filters">${A.toolbar('ad-pq', 'Search by party, DM or character', A.PQ.v)}<div class="adm-fsels" id="pf-sels"></div></div><div id="ad-pl"><div class="sk-auto" data-k="adm-parties-t"></div></div>`;
    const q = el.querySelector('#ad-pq'); let t = null; q.oninput = () => { clearTimeout(t); t = setTimeout(() => { A.PQ.v = q.value; adminPaint(B, A); }, 150); };
    if (!ALIVE) ALIVE = PC.limit(1000).onSnapshot(async qs => { AROWS = qs.docs.map(d => Object.assign({ id: d.id }, d.data())); deskShareAll(AROWS); await H.needNames(AROWS.map(p => p.dm)); if (A.isTab()) adminPaint(B, A); }, x => { const l = B().querySelector('#ad-pl'); if (l) l.innerHTML = A.failMsg(x); });
    else adminPaint(B, A);
  }
  // Admin filters: DM (any of several), how many characters, your own access, and when it was last used.
  const PF = { dm: [], size: '', acc: '', upd: '' };
  function adminSels(B, A) { const box = B() && B().querySelector('#pf-sels'); if (!box || box.querySelector('.au-pop')) return;
    const dms = [...new Set(AROWS.map(p => p.dm).filter(Boolean))].sort((a, b) => H.nameOf(a).localeCompare(H.nameOf(b)));
    box.innerHTML = A.fsel('pf-dm', 'DM', dms.map(d => [esc(d), esc(H.nameOf(d))]), PF.dm, { multi: true })
      + A.fsel('pf-size', 'Characters', [['0', 'None yet'], ['s', '1 to 3'], ['m', '4 to 6'], ['l', '7 or more']], PF.size)
      + A.fsel('pf-acc', 'My access', [['dm', 'I’m the DM'], ['codm', 'Co-DM'], ['view', 'In my list'], ['none', 'None']], PF.acc)
      + A.fsel('pf-upd', 'Updated', [['1', 'Today'], ['7', 'This week'], ['30', 'This month'], ['old', 'Not in 30+ days']], PF.upd);
    const dm = box.querySelector('#pf-dm'); dm.onchange = () => { PF.dm = A.ddVals(dm); adminPaint(B, A); };
    [['pf-size', 'size'], ['pf-acc', 'acc'], ['pf-upd', 'upd']].forEach(([id, k]) => { const sl = box.querySelector('#' + id); sl.onchange = () => { PF[k] = sl.value; adminPaint(B, A); }; }); }
  const accessOf = p => p.dm === EMAIL ? 'dm' : (p.mgrs || []).includes(EMAIL) ? 'codm' : (p.people || []).includes(EMAIL) ? 'view' : '';
  function adminPaint(B, A) {
    const l = B() && B().querySelector('#ad-pl'); if (!l) return; if (A.busy()) return A.later(() => adminPaint(B, A));
    const qv = String(A.PQ.v || '').trim().toLowerCase();
    window.__admPaintParties = () => adminPaint(B, A); adminSels(B, A);
    const now = Date.now(), n = p => (p.chars || []).length, upd = p => p.updatedAt || p.createdAt || 0;
    const rows = AROWS.filter(p => (!qv || [p.name, p.dmName, H.nameOf(p.dm), p.dm].some(x => String(x || '').toLowerCase().includes(qv)))
        && (!PF.dm.length || PF.dm.includes(p.dm))
        && (!PF.size || (PF.size === '0' ? n(p) === 0 : PF.size === 's' ? n(p) >= 1 && n(p) <= 3 : PF.size === 'm' ? n(p) >= 4 && n(p) <= 6 : n(p) >= 7))
        && (!PF.acc || (accessOf(p) || 'none') === PF.acc)
        && (!PF.upd || (PF.upd === 'old' ? upd(p) < now - 30 * 864e5 : upd(p) >= now - Number(PF.upd) * 864e5)))
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    const cnt = B().querySelector('#ad-pq-n'); if (cnt) cnt.textContent = rows.length + ' of ' + plural(AROWS.length, 'party').replace('partys', 'parties');
    l.innerHTML = rows.length ? `<div class="adm-tw"><table class="adm-t pt-t"><thead><tr><th>Party</th><th>DM</th><th>Characters</th><th>My access</th><th>Updated</th><th>Created</th><th></th></tr></thead><tbody>${A.capR('pt', rows).map(p => { const a = accessOf(p);
      return `<tr><td><a class="adm-char" href="${esc(URLS.party(p.id, p.name))}">${p.pic ? `<img class="hc-pic pty-admic" src="${esc(p.pic)}" alt="">` : `<span class="hc-pic hc-nopic pty-admic">${IC_PARTY}</span>`}<span><b>${esc(p.name || 'Unnamed party')}</b><small>${(p.invited || []).length ? plural(p.invited.length, 'invitation') + ' open' : plural((p.people || []).length, 'person').replace('persons', 'people')}</small></span></a></td>
        <td><button class="adm-who adm-dmbtn" data-pdm="${esc(p.id)}" title="Change the DM">${A.ava(H.nameOf(p.dm || ''), p.dm)}<span>${esc(p.dmName || H.nameOf(p.dm || '') || '—')}</span></button></td><td>${(p.chars || []).length}</td>
        <td>${a === 'dm' ? '<span class="adm-tag r-own">You’re the DM</span>' : `<select class="adm-sel" data-pacc="${esc(p.id)}" aria-label="My access"><option value="">None</option><option value="view"${a === 'view' ? ' selected' : ''}>In my list</option><option value="codm"${a === 'codm' ? ' selected' : ''}>Co-DM</option></select>`}</td>
        <td>${A.when(p.updatedAt)}</td><td>${A.when(p.createdAt)}</td><td class="adm-act">${A.kebab([['open', 'Open', p.id, '', URLS.party(p.id, p.name)], ['add', 'Add a character…', p.id], ['dm', 'Change DM…', p.id], ['codm', 'Co-DMs…', p.id], ['chatclear', 'Clear party chat…', p.id], ['del', 'Delete party…', p.id, 'danger']])}</td></tr>`; }).join('')}</tbody></table></div>${A.moreR('pt', rows)}` : `<p class="adm-empty">${AROWS.length ? 'No parties match these filters.' : 'No parties yet.'}</p>`;
    l.querySelectorAll('[data-pacc]').forEach(sl => sl.onchange = async () => { const v = sl.value, ref = PC.doc(sl.dataset.pacc), p = AROWS.find(x => x.id === sl.dataset.pacc);
      try { await ref.update(v === 'codm' ? { people: FV.arrayUnion(EMAIL), mgrs: FV.arrayUnion(EMAIL) } : v ? { people: FV.arrayUnion(EMAIL), mgrs: FV.arrayRemove(EMAIL) } : { people: FV.arrayRemove(EMAIL), mgrs: FV.arrayRemove(EMAIL) });
        toast(v === 'codm' ? 'You’re now a co-DM of ' + (p.name || 'the party') + '.' : (p.name || 'The party') + (v ? ' is in your list.' : ' is out of your list.')); pgLog('party_access', { target: p.id, tName: p.name, detail: v === 'codm' ? 'made themselves co-DM' : v ? 'added it to their list' : 'took it off their list' }); }
      catch (x) { fail(x, 'change it'); sl.value = accessOf(p) === 'dm' ? '' : accessOf(p); } });
    l.querySelectorAll('[data-pdm]').forEach(b => b.onclick = () => { const p = AROWS.find(x => x.id === b.dataset.pdm); if (p) changeDM(p); });
    l.querySelectorAll('[data-mi]').forEach(b => b.onclick = () => { const p = AROWS.find(x => x.id === b.dataset.id); A.closeMenus(); if (!p) return; if (b.dataset.mi === 'open') pgGo(URLS.party(p.id, p.name)); if (b.dataset.mi === 'dm') changeDM(p); if (b.dataset.mi === 'codm') manageCoDMs(p); if (b.dataset.mi === 'add') adminAddChar(p); if (b.dataset.mi === 'chatclear') clearPartyChat(p); if (b.dataset.mi === 'del') deleteParty(p, () => adminPaint(B, A)); });
  }

  listen();
  return { saveOrder, paneHTML, count, loaded: () => LOADED, wirePane, partyPage, joinPage, adminTab, refresh: () => paint(), newParty: () => pgGo(URLS.party('new')) };
}
// ================= Window stacking =================
// Desktop: whichever window you click or tab into comes to the front. Floating windows (dice roller, party chat,
// turn order) trade places with pop-up windows (the sheet's windows and the lobby's) without lifting those pop-ups
// over their own menus and tips.
(() => {
  const FLOAT = '.drwin, .pcwin, .towin', POP = '#modal.open, .modal-bg.open, .hub-modal.on, .pg-out', H = document.documentElement;
  const front = w => {
    if (!w || H.classList.contains('mobile') || matchMedia('(max-width: 640px)').matches) return;
    if (w.matches(FLOAT)) {
      const fl = [...document.querySelectorAll(FLOAT)].filter(x => x !== w).sort((a, b) => (+a.style.zIndex || 0) - (+b.style.zIndex || 0));
      fl.push(w); fl.forEach((x, i) => { x.style.zIndex = String(9001 + i); });
      H.classList.add('wfloat-front'); H.classList.remove('wpop-front');
    } else { H.classList.add('wpop-front'); H.classList.remove('wfloat-front'); }
  };
  const winOf = t => t && t.closest ? t.closest(FLOAT + ', ' + POP) : null;
  // Pressing the button that opened a window again closes it (site pop-ups; the sheet's own windows do this in app4.js)
  let lastSig = null, lastT = 0;
  const sigOf = el => el.id ? '#' + el.id : Object.keys(el.dataset).length ? 'd:' + JSON.stringify(el.dataset) : 'c:' + el.className + '|' + el.textContent.trim().slice(0, 40);
  const by = w => { if (lastSig && Date.now() - lastT < 1500) w.__by = lastSig; };
  const shut = w => { const c = w.querySelector(':scope > .pg-out-card, :scope > .hub-card:not(.hm-ghost)') || w, x = c.querySelector(':scope > .mw-head .mw-x'); if (x) return x.click();
    const no = c.querySelector('.pg-out-no') || [...c.querySelectorAll('button')].find(b => /^(cancel|close|not now|done|no)$/i.test(b.textContent.trim()));
    if (no) return no.click(); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); if (w.classList.contains('hub-modal')) w.classList.remove('on'); };
  addEventListener('click', e => {
    // (the release of a press that already opened the window is not a second press)
    if (e.isTrusted && e.detail !== 0 && window.__pgEating && window.__pgEating()) return;
    const b = e.target.closest && e.target.closest('button, a, [role=button], [data-act]');
    if (!b || b.closest(FLOAT + ', .pg-out, .hub-modal, #modal, #pg-msg')) { lastSig = null; return; }
    const sig = sigOf(b), open = [...document.querySelectorAll('.pg-out, .hub-modal.on')].find(w => w.__by === sig && !w.classList.contains('closing'));
    if (open) { e.stopImmediatePropagation(); e.preventDefault(); shut(open); lastSig = null; return; }
    lastSig = sig; lastT = Date.now();
  }, true);
  addEventListener('pointerdown', e => front(winOf(e.target)), true);
  addEventListener('focusin', e => front(winOf(e.target)), true);
  // a window that has just opened starts in front
  const seen = new WeakSet();
  new MutationObserver(ms => { for (const m of ms) {
    if (m.type === 'childList') m.addedNodes.forEach(n => { if (n.nodeType === 1 && n.matches(FLOAT + ', .pg-out')) { front(n); by(n); } });
    else { const t = m.target; if (t.matches && t.matches('.modal-bg.open, .hub-modal.on')) { if (!seen.has(t)) { seen.add(t); front(t); by(t); } } else if (t.classList) seen.delete(t); }
  }
    if (H.classList.contains('wpop-front') && !document.querySelector('.modal-bg.open:not(.closing), .hub-modal.on:not(.closing), .pg-out:not(.closing)')) H.classList.remove('wpop-front');
  }).observe(document.body || document.documentElement, { childList: true, attributes: true, attributeFilter: ['class'], subtree: true });
})();

// The logo goes back to the lobby from every page that shows it (in the lobby itself, its die still rolls); middle-click opens a new tab
(() => { const LOGO = '.hub-logo, .dk-brand'; /* (on the DM's Desk the whole name, die and title, takes you back) */
  const away = () => document.body && !document.body.classList.contains('hubbody') || !!document.querySelector('#wizard.open, .pw, .adm, #pg-desk');
  const go = (e, tab) => { const l = e.target.closest && e.target.closest(LOGO); if (!l || !window.PG_HUBU || !away()) return; e.preventDefault(); e.stopImmediatePropagation(); if (tab || e.ctrlKey || e.metaKey) window.open(window.PG_HUBU, '_blank'); else pgGo(window.PG_HUBU); };
  document.addEventListener('click', e => go(e, false), true);
  // (a middle press on it would start the browser's scroll-anywhere mode instead, and then no click ever comes)
  document.addEventListener('mousedown', e => { if (e.button === 1 && e.target.closest && e.target.closest(LOGO) && window.PG_HUBU && away()) e.preventDefault(); }, true);
  document.addEventListener('auxclick', e => { if (e.button === 1) go(e, true); }, true);
  document.addEventListener('mouseover', e => { const l = e.target.closest && e.target.closest(LOGO); if (l && away()) { l.style.cursor = 'pointer'; l.title = 'Back to the lobby'; } }, true);
})();

// Right-click a character, party or member tile: its ⋯ menu opens right where you clicked (with "Open in a new tab" for
// tiles that link somewhere). The ⋯ button still opens it in its usual spot.
(() => { if (window.__pgTileCtx) return; window.__pgTileCtx = 1;
  const TILE = '.hr, .hc, .pm';
  document.addEventListener('contextmenu', e => {
    if (e.shiftKey || !e.target.closest || e.target.closest('input, textarea, [contenteditable]')) return;
    const t = e.target.closest(TILE); if (!t) return; const m = t.querySelector('.hc-menu'); if (!m || !t.contains(m)) return;
    e.preventDefault();
    // (another open menu goes at once, like the system's own menus, so two never show together; one already open here
    // pops in again at the new spot)
    document.querySelectorAll('.hc-menu.on, .hc-menu.closing').forEach(x => { if (x === m) return; x._nofade = 1; clearTimeout(x._fc); x.classList.remove('on', 'pt', 'closing'); x.querySelectorAll('.hc-ctxonly').forEach(y => y.remove()); });
    if (m.classList.contains('on')) { m.classList.remove('on', 'closing'); void m.offsetWidth; }
    const list = m.querySelector('.hc-list'); if (!list) return;
    list.querySelectorAll('.hc-ctxonly').forEach(x => x.remove());
    const a = t.querySelector('a[href]'); if (a) { const nb = document.createElement('button'); nb.className = 'hc-ctxonly'; nb.type = 'button'; nb.innerHTML = '<svg class="mi" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>Open in a new tab'; nb.onclick = ev => { ev.stopPropagation(); m.classList.remove('on', 'pt'); window.open(a.href, '_blank', 'noopener'); }; list.prepend(nb); }
    m.classList.add('on', 'pt'); m.style.setProperty('--px', e.clientX + 'px'); m.style.setProperty('--py', e.clientY + 'px');
    requestAnimationFrame(() => { const r = list.getBoundingClientRect(); m.style.setProperty('--px', Math.max(8, Math.min(e.clientX, innerWidth - r.width - 8)) + 'px'); m.style.setProperty('--py', Math.max(8, Math.min(e.clientY, innerHeight - r.height - 8)) + 'px'); });
  });
  // the ⋯ button (or anything that closes the menu) puts it back in its usual spot
  // (an "Open in a new tab" added for a right-click stays while the menu fades out, and goes once it has)
  const dropCtx = m => { clearTimeout(m._cx); m._cx = setTimeout(() => { if (!m.classList.contains('on')) m.querySelectorAll('.hc-ctxonly').forEach(x => x.remove()); }, 260); };
  document.addEventListener('pointerdown', e => { const d = e.target.closest && e.target.closest('.hc-dots'); { const dm = d && d.closest('.hc-menu'); if (dm) { clearTimeout(dm._cx); dm.querySelectorAll('.hc-ctxonly').forEach(x => x.remove()); } } // (the ⋯ menu never has the right-click-only item)
  document.querySelectorAll('.hc-menu.pt').forEach(m => { if (d && m.contains(d)) { m.classList.remove('pt'); m.querySelectorAll('.hc-ctxonly').forEach(x => x.remove()); } else if (!m.contains(e.target)) { m.classList.remove('on', 'pt'); dropCtx(m); } }); }, true);
  addEventListener('scroll', () => document.querySelectorAll('.hc-menu.pt').forEach(m => m.classList.remove('on', 'pt')), true);
})();
// Password managers (Proton Pass, 1Password, Bitwarden, LastPass, Dashlane…) shouldn't offer to fill search boxes and
// other fields on the site: only the sign-in email box and real password boxes are left to them.
(function () {
  const keep = el => el.id === 'si-e' || el.type === 'password' || el.closest('#si-f, form.who-f');
  const tag = el => { if (el.dataset.pmx || keep(el)) return; el.dataset.pmx = '1';
    if (!el.hasAttribute('autocomplete')) el.setAttribute('autocomplete', 'off');
    el.setAttribute('data-protonpass-ignore', 'true'); el.setAttribute('data-1p-ignore', ''); el.setAttribute('data-lpignore', 'true'); el.setAttribute('data-bwignore', 'true'); el.setAttribute('data-form-type', 'other'); };
  const scan = n => { if (!n || n.nodeType !== 1) return; if (n.matches('input, textarea')) tag(n); n.querySelectorAll && n.querySelectorAll('input:not([data-pmx]), textarea:not([data-pmx])').forEach(tag); };
  const go = () => { scan(document.body); new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(scan))).observe(document.body, { childList: true, subtree: true }); };
  if (document.body) go(); else document.addEventListener('DOMContentLoaded', go);
})();
// Buttons act the moment the mouse button goes down, not when it's let go. (Touch screens keep acting on release, so a
// swipe that starts on a button still scrolls. Ctrl/Shift/⌘ clicks, drag handles and anything that already handles its
// own press are left as they were.) The click the browser sends on release is then dropped, so nothing happens twice.
// Wherever a loading skeleton (the grey shimmering placeholders) gives way to the real thing, the real thing fades in
// instead of popping in: lobby lists, admin tables, the DM's Desk, windows, everywhere.
(() => { if (window.__pgSkFade) return; window.__pgSkFade = 1;
  const SK = '.sk-auto, .sk-wrap, .sk-cards, .sk-snap, .sk-tw, .sk-filters, .wn-sk, .hp-sk, [aria-busy="true"]';
  const isSk = n => n.nodeType === 1 && (n.matches(SK) || !!n.querySelector('.skl'));
  const still = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  // (a list is often drawn two or three times in a row as its data settles: the redraws carry on the same fade rather
  // than starting it again, so it doesn't flicker)
  const fade = (n, t0) => { const el = performance.now() - t0; n.style.animationDelay = el > 16 ? -Math.round(el) + 'ms' : ''; n.classList.remove('pg-skin'); void n.offsetWidth; n.classList.add('pg-skin');
    n.addEventListener('animationend', () => { n.classList.remove('pg-skin'); n.style.animationDelay = ''; }, { once: true }); };
  const go = () => new MutationObserver(ms => { if (still()) return; const now = performance.now();
      ms.forEach(m => { if (m.type === 'childList' && [...m.removedNodes].some(isSk)) m.target.__skAt = now; });
      ms.forEach(m => { const t0 = m.target.__skAt; if (!t0 || now - t0 > 280) return; m.addedNodes.forEach(n => { if (n.nodeType !== 1 || !n.isConnected || isSk(n) || n.closest('.hp-reveal')) return; fade(n, t0); }); });
    }).observe(document.body, { childList: true, subtree: true });
  if (document.body) go(); else document.addEventListener('DOMContentLoaded', go);
})();

// As the loading screen lifts off the lobby, its panels (the header, then each section) fade up one after another
// instead of all being there at once underneath it.
function pgRevealPanels() { try { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; } catch (e) {}
  const ps = [...document.querySelectorAll('#hub > .hub-head, #hub .hd-sec, #hub > .hub-list:not(.hd2-main)')].filter(x => x.getClientRects().length);
  ps.forEach((x, k) => { x.style.animationDelay = Math.min(k, 6) * 70 + 'ms'; x.classList.remove('pg-panin'); void x.offsetWidth; x.classList.add('pg-panin');
    x.addEventListener('animationend', () => { x.classList.remove('pg-panin'); x.style.animationDelay = ''; }, { once: true }); }); }
// Dropdowns on a computer open the site's own list (like the admin filters) instead of the browser's plain one: the
// options as rows, the current one ticked. The real <select> keeps the value and gets the change, so everything else
// works as before. (Damage type boxes everywhere: sheets, party pages and the DM's Desk.)
(function () { if (window.__pgSelPop) return; window.__pgSelPop = 1;
  const isDmg = sel => sel && sel.tagName === 'SELECT' && !sel.multiple && !(sel.size > 1) && !sel.hidden && !sel.classList.contains('sp-native') && !sel.closest('.adm-fsel');
  const TICK = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  let open = null;
  const close = back => { if (!open) return; const { pop, sel } = open; open = null; pop.classList.add('out'); setTimeout(() => pop.remove(), 120); sel.classList.remove('sp-open'); if (back) sel.focus(); };
  const pick = (sel, v) => { if (sel.value !== v) { sel.value = v; sel.dispatchEvent(new Event('input', { bubbles: true })); sel.dispatchEvent(new Event('change', { bubbles: true })); } close(true); };
  const show = sel => { close(); const r = sel.getBoundingClientRect(), pop = document.createElement('div'); pop.className = 'sel-pop'; pop.setAttribute('role', 'listbox');
    const ESC = t => t.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]), OPTS = [...sel.options];
    const opt = o => { const i = OPTS.indexOf(o); return o.hidden ? '' : `<button type="button" role="option" class="sp-o${o.selected ? ' on' : ''}${o.dataset.tag ? ' sp-t-' + o.dataset.tag : ''}" data-i="${i}" aria-selected="${o.selected}"${o.disabled ? ' disabled' : ''}><span>${o.dataset.tag ? `<i class="sp-tag" aria-hidden="true">${{ imm: '⊘', res: '½', vul: '×2', mix: '±' }[o.dataset.tag] || ''}</i>` : ''}${ESC(o.textContent)}${o.dataset.tag ? `<small class="sp-tagw">${{ imm: 'immune', res: 'resistant', vul: 'vulnerable', mix: 'resistant + vulnerable' }[o.dataset.tag] || ''}</small>` : ''}</span>${o.selected ? TICK : ''}</button>`; };
    pop.innerHTML = [...sel.children].map(c => c.tagName === 'OPTGROUP' ? (c.hidden ? '' : `<div class="sp-g" role="presentation">${ESC(c.label || '')}</div>` + [...c.children].map(opt).join('')) : c.tagName === 'OPTION' ? opt(c) : '').join('');
    Object.assign(pop.style, { width: 'max-content', minWidth: Math.max(r.width, 180) + 'px', maxWidth: Math.min(380, innerWidth - 16) + 'px' }); document.body.appendChild(pop); const w = pop.offsetWidth + 1, h = pop.offsetHeight, below = innerHeight - r.bottom - 10, up = below < Math.min(h, 240) && r.top > below;
    // (a list long enough to scroll gets room for its scrollbar, so no option wraps onto two lines)
    const mh = Math.max(160, Math.min(340, (up ? r.top : below) - 10)), ww = Math.min(innerWidth - 16, w + (h > mh ? 14 : 0));
    Object.assign(pop.style, { left: Math.max(8, Math.min(innerWidth - ww - 8, r.left)) + 'px', width: ww + 'px', maxHeight: mh + 'px' });
    pop.style.top = (up ? Math.max(8, r.top - 6 - Math.min(h, parseFloat(pop.style.maxHeight))) : r.bottom + 6) + 'px'; if (up) pop.classList.add('up');
    sel.classList.add('sp-open'); open = { pop, sel };
    pop.addEventListener('mousedown', e => e.preventDefault());
    pop.addEventListener('click', e => { const b = e.target.closest('.sp-o'); if (b && !b.disabled) pick(sel, sel.options[+b.dataset.i].value); });
    const on = pop.querySelector('.sp-o.on') || pop.querySelector('.sp-o'); if (on) { on.scrollIntoView({ block: 'nearest' }); on.focus({ preventScroll: true }); } };
  document.addEventListener('mousedown', e => { const s0 = e.target.closest && e.target.closest('select'), sel = isDmg(s0) ? s0 : null;
    if (open && !e.target.closest('.sel-pop')) { const was = open.sel; close(); if (sel === was) { e.preventDefault(); return; } }
    if (!sel || e.button !== 0 || sel.disabled || document.documentElement.classList.contains('mobile') || !matchMedia('(pointer: fine)').matches) return;
    e.preventDefault(); show(sel); }, true);
  document.addEventListener('keydown', e => { if (!open) return; const bs = [...open.pop.querySelectorAll('.sp-o:not([disabled])')], i = bs.indexOf(document.activeElement);
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const n = bs[Math.max(0, Math.min(bs.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))]; if (n) n.focus(); }
    else if (e.key === 'Tab') close();
    else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) { const k = e.key.toLowerCase(), from = Math.max(0, i + 1), hit = bs.slice(from).concat(bs.slice(0, from)).find(b => b.textContent.trim().toLowerCase().startsWith(k)); if (hit) { e.preventDefault(); hit.focus(); } } }, true);
  addEventListener('scroll', e => { if (open && !(e.target.closest && e.target.closest('.sel-pop'))) close(); }, true); addEventListener('resize', () => close()); addEventListener('blur', () => close());
})();
// Number boxes get the site's own up/down buttons instead of the browser's grey spinner arrows
const PG_CHEV = d => `<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
function pgStepper(input) { return `<span class="pg-numw">${input}<span class="pg-step"><button type="button" tabindex="-1" data-step="1" aria-label="One more">${PG_CHEV('M6 15l6-6 6 6')}</button><button type="button" tabindex="-1" data-step="-1" aria-label="One less">${PG_CHEV('M6 9l6 6 6-6')}</button></span></span>`; }
(function () { if (window.__pgStep) return; window.__pgStep = 1;
  document.addEventListener('mousedown', e => { if (e.target.closest && e.target.closest('.pg-step')) e.preventDefault(); }, true);
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('.pg-step [data-step]'); if (!b) return; e.preventDefault(); e.stopPropagation();
    const i = b.closest('.pg-numw').querySelector('input'); if (!i || i.disabled) return; const min = i.min !== '' ? Number(i.min) : -Infinity, max = i.max !== '' ? Number(i.max) : Infinity;
    i.value = String(Math.max(min, Math.min(max, (Number(i.value) || 0) + Number(b.dataset.step)))); i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); }, true); })();
// Boxes with a suggestion list (giving an item, picking a spell…) open the site's own list as you type, not the browser's
// plain black one: matches first by how the name starts, then anywhere in it; arrow keys and Enter pick, and anything
// not on the list can still be typed.
(function () { if (window.__pgDl) return; window.__pgDl = 1;
  let open = null, quiet = false;
  const ESC = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const adopt = i => { if (!i || i.tagName !== 'INPUT' || !i.hasAttribute('list')) return i && i.dataset && i.dataset.dl ? i : null; i.dataset.dl = i.getAttribute('list'); i.removeAttribute('list'); i.setAttribute('autocomplete', 'off'); i.setAttribute('role', 'combobox'); i.setAttribute('aria-autocomplete', 'list'); return i; };
  const items = i => { const dl = document.getElementById(i.dataset.dl); return dl ? [...dl.options].map(o => { const v = o.value || o.textContent, t = (o.label && o.label !== v ? o.label : o.textContent !== v ? o.textContent : '') || ''; return [v, t.trim()]; }).filter(x => x[0]) : []; };
  const close = () => { if (!open) return; const { pop, inp } = open; open = null; pop.classList.add('out'); setTimeout(() => pop.remove(), 120); inp.setAttribute('aria-expanded', 'false'); };
  const pick = v => { const i = open && open.inp; if (!i) return; close(); quiet = true; i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); quiet = false; };
  const mark = k => { if (!open) return; const bs = [...open.pop.querySelectorAll('.sp-o')]; if (!bs.length) return; open.act = (k + bs.length) % bs.length; bs.forEach((b, j) => b.classList.toggle('act', j === open.act)); bs[open.act].scrollIntoView({ block: 'nearest' }); };
  const show = i => { const q = i.value.trim().toLowerCase(), all = items(i); if (!all.length) return close();
    const st = [], mid = []; for (const x of all) { const n = x[0].toLowerCase(); if (!q || n.startsWith(q)) st.push(x); else if (n.includes(q) || x[1].toLowerCase().includes(q)) mid.push(x); }
    const hits = st.concat(mid).slice(0, 80); if (!hits.length || (hits.length === 1 && hits[0][0].toLowerCase() === q)) return close();
    let pop = open && open.inp === i ? open.pop : null; if (!pop) { close(); pop = document.createElement('div'); pop.className = 'sel-pop sp-dl'; pop.setAttribute('role', 'listbox'); document.body.appendChild(pop);
      pop.addEventListener('mousedown', e => e.preventDefault()); pop.addEventListener('click', e => { const b = e.target.closest('.sp-o'); if (b) pick(b.dataset.v); }); open = { pop, inp: i, act: -1 }; i.setAttribute('aria-expanded', 'true'); }
    pop.innerHTML = hits.map(([v, t]) => `<button type="button" tabindex="-1" role="option" class="sp-o" data-v="${ESC(v)}"><span>${ESC(v)}</span>${t ? `<small>${ESC(t)}</small>` : ''}</button>`).join(''); open.act = -1; pop.scrollTop = 0;
    const r = i.getBoundingClientRect(), below = innerHeight - r.bottom - 10, h = Math.min(pop.scrollHeight, 320), up = below < Math.min(h, 200) && r.top > below, mh = Math.max(140, Math.min(320, (up ? r.top : below) - 10));
    Object.assign(pop.style, { left: Math.max(8, Math.min(innerWidth - r.width - 8, r.left)) + 'px', width: Math.min(innerWidth - 16, Math.max(r.width, 220)) + 'px', maxHeight: mh + 'px', top: (up ? Math.max(8, r.top - 6 - Math.min(h, mh)) : r.bottom + 6) + 'px' }); pop.classList.toggle('up', up); };
  document.addEventListener('focusin', e => { const i = adopt(e.target); if (i) show(i); }, true);
  document.addEventListener('mousedown', e => { const i = adopt(e.target); if (i && document.activeElement === i && !open) show(i); else if (open && !e.target.closest('.sp-dl') && e.target !== open.inp) close(); }, true);
  document.addEventListener('input', e => { if (quiet) return; const i = adopt(e.target); if (i) show(i); }, true);
  document.addEventListener('focusout', e => { if (open && e.target === open.inp) setTimeout(() => { if (open && document.activeElement !== open.inp) close(); }, 0); }, true);
  document.addEventListener('keydown', e => { if (!open || e.target !== open.inp) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); mark(open.act < 0 && e.key === 'ArrowUp' ? -1 : open.act + (e.key === 'ArrowDown' ? 1 : -1)); }
    else if (e.key === 'Enter' && open.act >= 0) { e.preventDefault(); e.stopPropagation(); pick(open.pop.querySelectorAll('.sp-o')[open.act].dataset.v); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } else if (e.key === 'Tab') close(); }, true);
  addEventListener('scroll', e => { if (open && !(e.target.closest && e.target.closest('.sp-dl'))) { const i = open.inp; if (e.target.contains && e.target.contains(i)) show(i); } }, true); addEventListener('resize', () => close()); addEventListener('blur', () => close());
})();
// The front page and the lobby have big faint d20 outlines drifting slowly behind everything, like the tour video.
// One copy sits behind the page, one in the lobby's sticky top bar (which hides what scrolls under it) and one on the
// loading screen; they all drift in step with the clock, so nothing jumps when one takes over from another.
(() => { if (window.__pgBgd || !window.pgBgdMake) return; window.__pgBgd = 1;
  const want = () => !!document.body && pgBgdPage() && !document.body.matches('.deskbody, .dkhost'); let loadHad = !!window.PG_BGD_LOAD;
  const kid = (p, cls) => [...p.children].find(c => c.classList.contains('pg-bgd') && c.classList.contains(cls || 'pg-bgd') && (cls || !c.classList.contains('pg-bgd-hd')));
  const put = (p, on, cls, fade) => { if (!p) return; const k = kid(p, cls); if (on && !k) { const e = pgBgdMake(); if (cls) e.classList.add(cls); if (fade) e.classList.add('pg-bgd-in'); p.prepend(e); } else if (!on && k) k.remove(); }; // (never moved once in: moving it would restart its drift)
  const sync = () => { const w = want(); if (!document.body) return;
    // the loading screen keeps the dice it came in with (from the page before); one that came in plain only gets them
    // once this page's own content is drawn on it (the sign-in card), and then they fade in
    const L = document.getElementById('pg-load'); if (L && !L.classList.contains('pg-leave')) { const on = window.PG_BGD_LOAD || (w && !!L.querySelector('.pg-signin, .pg-msg')); put(L, on, '', on && !loadHad); if (on) loadHad = true; }
    put(document.body, w);
    put(document.querySelector('body.hubbody:not(.adminbody) :is(.hub-head, .wzh)'), w, 'pg-bgd-hd')
    put(document.querySelector('body > .wizard'), w, 'pg-bgd-wz'); }; // (the character creator draws over the whole page)
  window.pgBgdSync = sync;
  const go = () => { sync(); new MutationObserver(sync).observe(document.body, { attributes: true, attributeFilter: ['class'], childList: true, subtree: true }); addEventListener('popstate', () => setTimeout(sync)); };
  if (document.body) go(); else document.addEventListener('DOMContentLoaded', go);
})();
// ----- A developer copy of the Roll20 extension: ask them to switch to the official store version -----
// The extension says hi with how it was installed ('development' = loaded by hand from the download). Hand-loaded copies
// never update themselves and may carry unfinished changes, so this explains how to swap it for the store one.
(() => { if (window.__pgDevExt) return; window.__pgDevExt = 1;
  // Copies older than 1.4.5 don't say how they were installed (in Chrome-type browsers 1.4.2+ still show it on the page).
  // 1.4.5 was approved on the Chrome Web Store and Firefox Add-ons on Oct 30 2026; store copies update themselves (Chrome
  // within hours, Firefox within a day), so from Nov 1 a copy older than that which still can't say how it was installed is a hand-loaded one.
  const OLD_COPIES_ARE_DEV = Date.now() >= Date.parse('2026-11-01T20:00:00-05:00'), NEW = [1, 4, 5];
  const STORE = 'https://chromewebstore.google.com/detail/mgpepimfnfhagocgdbmmngiennbijgcd', AMO = 'https://addons.mozilla.org/en-US/firefox/addon/adventurers-tome-roll20/';
  const SNOOZE = 'pg-devext-later', esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const older = v => { const a = String(v || '0').split('.').map(Number); for (let i = 0; i < 3; i++) { if ((a[i] || 0) !== NEW[i]) return (a[i] || 0) < NEW[i]; } return false; };
  const browser = () => { const ua = navigator.userAgent || '', br = ((navigator.userAgentData && navigator.userAgentData.brands) || []).map(b => b.brand).join(' ');
    if (/Firefox\//.test(ua)) return { name: 'Firefox', ff: true, url: 'about:debugging#/runtime/this-firefox' };
    if (/Edg\//.test(ua) || /Edge/.test(br)) return { name: 'Microsoft Edge', url: 'edge://extensions', add: 'Get', extra: 'If Edge asks, click <b>Allow extensions from other stores</b> first.' };
    if (/OPR\//.test(ua) || /Opera/.test(br)) return { name: 'Opera', url: 'opera://extensions', add: 'Add to Opera' };
    if (navigator.brave || /Brave/.test(br)) return { name: 'Brave', url: 'brave://extensions', add: 'Add to Brave' };
    if (/Vivaldi/.test(ua)) return { name: 'Vivaldi', url: 'vivaldi://extensions', add: 'Add to Chrome' };
    return { name: 'Chrome', url: 'chrome://extensions', add: 'Add to Chrome' }; };
  let shown = null;
  function show(ver, two) {
    let snz = 0; try { snz = Number(localStorage.getItem(SNOOZE)) || 0; } catch (e) {} if (Date.now() < snz || shown || document.querySelector('.pg-devext')) return;
    const b = browser(), copy = (u) => `<button type="button" class="pgx-url" data-copy="${esc(u)}" title="Copy — browsers only open this page when you paste it into the address bar"><code>${esc(u)}</code><span aria-hidden="true">⧉</span></button>`;
    const steps = b.ff ? [
      `<b>Remove the developer copy.</b> Open ${copy(b.url)} (click to copy it, then paste it into the address bar). Under <b>Temporary Extensions</b>, find <b>Adventurer’s Tome ↔ Roll20</b> and click <b>Remove</b>. (Restarting Firefox also removes it.)`,
      `<b>Add the official one</b> from Firefox Add-ons: click <b>Add to Firefox</b>, then <b>Add</b>. It updates itself from then on and stays after Firefox restarts.<div class="pgx-go"><a class="pg-out-yes pgx-btn" href="${AMO}" target="_blank" rel="noopener">Open Firefox Add-ons</a></div>`,
      'Come back and <b>reload this page</b>. If you use Roll20, reload your Roll20 tab too.']
    : [
      `<b>Remove the developer copy.</b> Open ${copy(b.url)} (click to copy it, then paste it into the address bar). Find <b>Adventurer’s Tome ↔ Roll20</b> and click <b>Remove</b>. You can turn <b>Developer mode</b> off afterwards.`,
      `<b>Add the official one</b> from the Chrome Web Store: click <b>${esc(b.add)}</b>. It updates itself from then on.${b.extra ? ` <span class="pgx-hint">${b.extra}</span>` : ''}<div class="pgx-go"><a class="pg-out-yes pgx-btn" href="${STORE}" target="_blank" rel="noopener">Open the Chrome Web Store</a></div>`,
      'Come back and <b>reload this page</b>. If you use Roll20, reload your Roll20 tab too.'];
    const steps2 = two ? steps.filter((x, k) => k !== 1) : steps; /* (already has the official one) */
    const m = document.createElement('div'); m.className = 'pg-out pg-devext'; if (typeof pgOutFade === 'function') pgOutFade(m); shown = m; shown._two = two;
    m.innerHTML = `<div class="pg-out-card pgx-card" role="dialog" aria-modal="true" aria-labelledby="pgx-h"><h2 id="pgx-h">${two ? 'Remove the old Roll20 extension' : 'Switch to the official Roll20 extension'}</h2>
      <p class="pgx-warn"><span aria-hidden="true">⚠</span><span>${two ? `You have <b>two copies</b> of the Roll20 extension installed: the official one, and an old <b>developer copy</b>${ver ? ` (v${esc(ver)})` : ''} that still answers — so rolls can post twice. Remove the developer copy (step 1). ` : `You’re using a <b>developer copy</b> of the Roll20 extension${ver ? ` (v${esc(ver)})` : ''}.`}${two ? '' : ' Developer copies don’t update themselves and can have bugs — please switch to the official store version. It’s the same extension and keeps itself up to date.'}</span></p>
      <p class="pgx-sub">In ${esc(b.name)}, it takes ${two ? 'a few seconds' : 'about a minute'}:</p><ol class="pgx-steps">${steps2.map(x => `<li>${x}</li>`).join('')}</ol>
      <div class="pg-out-row"><button type="button" class="pg-out-no" data-k="later">Remind me tomorrow</button><button type="button" class="pg-out-yes" data-k="reload">I’ve switched — reload</button></div></div>`;
    m.addEventListener('click', e => { const t = e.target.closest('button'); if (!t) { if (e.target === m) close(true); return; }
      if (t.dataset.copy) { const u = t.dataset.copy; (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(() => { t.classList.add('ok'); const c = t.querySelector('span'); if (c) c.textContent = '✓ Copied'; setTimeout(() => { t.classList.remove('ok'); if (c) c.textContent = '⧉'; }, 1800); }, () => { const r = document.createRange(); r.selectNodeContents(t.querySelector('code')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }); return; }
      if (t.dataset.k === 'later') return close(true); if (t.dataset.k === 'reload') { t.disabled = true; return Promise.resolve(NAG && window.pgExtNagClear ? Promise.race([window.pgExtNagClear(), new Promise(r => setTimeout(r, 4000))]) : 0).then(() => location.reload()); } });
    document.body.appendChild(m);
  }
  function close(snooze) { if (snooze) try { localStorage.setItem(SNOOZE, String(Date.now() + 864e5)); } catch (e) {} if (shown) { shown.remove(); shown = null; } }
  addEventListener('message', e => { if (e.source !== window) return; const d = e.data; if (!d || d.__dnd20 !== 'hi' || d.dir !== 'toSheet' || d.version === 'mock') return;
    const inst = pgExtInst(d), cs = pgExtCopies(), two = cs.length > 1, old0 = two ? cs[cs.length - 1] : null;
    const dev = two || (inst ? inst === 'development' : (OLD_COPIES_ARE_DEV && older(d.version)));
    // (decided when it shows, so a store copy that answers a moment after an old one still gets the two-copies warning)
    if (dev) { const go = () => { const c2 = pgExtCopies(), t2 = c2.length > 1; if (!t2 && c2.length && c2[0].inst === 'normal') return; if (shown && t2 && !shown._two) close(false); show(t2 ? c2[c2.length - 1].v : d.version, t2); }; document.body ? setTimeout(go, 1200) : addEventListener('DOMContentLoaded', () => setTimeout(go, 1200)); }
    else if (shown && !two && (!NAG || inst === 'normal')) close(false); });
  // ask whichever copy is installed to say hi (it already does when the page opens, but this page may have missed it)
  const ask = () => window.postMessage({ __dnd20: 'hello', dir: 'toExt' }, '*'); if (document.readyState === 'loading') addEventListener('DOMContentLoaded', ask); else ask();
  // an admin sent it by hand (Admin → Users): shown whether or not the extension says how it was installed
  let NAG = 0, lastVer = ''; window.pgDevExtNag = n => { const was = NAG; NAG = n || 0; if (NAG && !was) { const go = () => show(lastVer); document.body ? setTimeout(go, 1500) : addEventListener('DOMContentLoaded', () => setTimeout(go, 1500)); } else if (!NAG && was && shown) close(false); };
  addEventListener('message', e => { if (e.source === window && e.data && e.data.__dnd20 === 'hi' && e.data.dir === 'toSheet') lastVer = String(e.data.version || ''); });
  window.pgDevExtTest = (v) => show(v || '1.4.4');
})();

// Windows that are only a pixel or two taller than their box (rounding) don't show a scroll bar that scrolls by a pixel
(() => { if (window.__pgNub) return; window.__pgNub = 1;
  const SEL = '#modal-body, .modal, .wz-body, .wz-box, .pgm-t, .pgm-card, .dk-modal, .dk-mcard, .dk .drwin, .dk-setx, .pw, .pw-body, .setx, .pa-body';
  const one = el => { const cs = getComputedStyle(el); if (!el.classList.contains('sc-nub') && !/auto|scroll/.test(cs.overflowY)) return; el.classList.remove('sc-nub'); const d = el.scrollHeight - el.clientHeight; if (d > 0 && d <= 3) { el.scrollTop = 0; el.classList.add('sc-nub'); } };
  const all = () => document.querySelectorAll(SEL).forEach(el => { try { one(el); } catch (e) {} });
  let raf = 0; const soon = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(all); };
  addEventListener('resize', soon); addEventListener('click', () => setTimeout(soon, 60), true); addEventListener('input', soon, true);
  new MutationObserver(soon).observe(document.documentElement, { childList: true, subtree: true }); setInterval(all, 1000); })();
