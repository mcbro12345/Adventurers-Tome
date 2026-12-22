// Runs inside your Roll20 game. Types the roll into chat, waits for Roll20's result and reads the dice back.
(function () {
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const campaign = () => (document.title || '').replace(/\s*\|\s*Roll20.*$/i, '').trim() || 'Roll20 game';
  const speakingAs = () => { const s = $('#speakingas'); return s && s.selectedOptions[0] ? s.selectedOptions[0].textContent.trim() : ''; };
  const chatBox = () => $('#textchat-input textarea') || $('textarea[title*="chat" i]') || $('#textchat textarea');
  const sendBtn = () => $('#textchat-input button') || $('#textchat-input .btn');
  const log = () => $('#textchat .content') || $('#textchat') || document.body;
  const messages = () => $$('.message', log());
  // Speak as the character when Roll20 has one with that name.
  function speakAs(who) {
    const s = $('#speakingas'); if (!s || !who) return;
    const o = Array.from(s.options).find((x) => x.textContent.trim().toLowerCase() === String(who).trim().toLowerCase());
    if (o && s.value !== o.value) { s.value = o.value; s.dispatchEvent(new Event('change', { bubbles: true })); }
  }
  // "Rolling 2d20kh1+7 = (<span class=basicdiceroll>14</span>+<span class='basicdiceroll dropped'>3</span>)+7" → [[14, 3]]
  function parseDice(tip) {
    const groups = []; const re = /\(([^()]*)\)/g; let m;
    while ((m = re.exec(tip))) { const nums = (m[1].replace(/<[^>]*>/g, ' ').match(/\d+/g) || []).map(Number); if (nums.length) groups.push(nums); }
    return groups;
  }
  function readResult(msgEl) {
    const r = msgEl.querySelector('.inlinerollresult'); if (!r) return null;
    const total = parseInt((r.textContent || '').replace(/[^\d-]/g, ''), 10);
    const tip = r.getAttribute('original-title') || r.getAttribute('data-original-title') || r.getAttribute('title') || '';
    const dice = parseDice(tip.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"'));
    return isNaN(total) ? null : { total, dice: dice.length ? dice : undefined };
  }
  let chain = Promise.resolve();
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  // Chrome slows a background tab's timers to one tick a second or less, and the Roll20 tab is usually in the
  // background while you're on your sheet. So instead of timers, the chat is watched: the extension reacts the moment
  // Roll20 adds or updates a message (a timer is only the fallback).
  function watchChat(fn) { const ob = new MutationObserver(fn); try { ob.observe(log(), { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'title', 'original-title', 'data-original-title'] }); } catch (e) {} return ob; }
  // Post a line and wait until Roll20 shows it, so the next line lands after it (at most a moment if it never shows)
  function postShown(text, ms) {
    const n0 = messages().length; post(text);
    return new Promise((res) => { if (messages().length > n0) return res(); let done = false;
      const fin = () => { if (done) return; done = true; ob.disconnect(); clearTimeout(t); res(); };
      const ob = watchChat(() => { if (messages().length > n0) fin(); }), t = setTimeout(fin, ms || 400); });
  }
  function post(text) {
    const box = chatBox(); if (!box) return false;
    box.value = text; box.dispatchEvent(new Event('input', { bubbles: true }));
    const btn = sendBtn();
    if (btn) btn.click(); else box.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', keyCode: 13, which: 13, bubbles: true }));
    return true;
  }
  // Lines come from the sheet in the same style as its macros: an /em heading, a "****" spacer, then "**Label:** [[dice]]".
  // Only dice notation is allowed inside [[ ]]; everything else is plain chat text: no other / commands (whispers etc.),
  // no ! API commands or # macros, and no templates, ability calls or chat buttons — whatever page asked for it.
  const cleanDice = (x) => { const tr = /&\{tracker\}/.test(x); const d = x.replace(/&\{tracker\}/g, '').replace(/[^\ddkhl+\-\s{},]/gi, '').trim(); return '[[' + d + (tr ? ' &{tracker}' : '') + ']]'; };
  const cleanText = (t) => t.replace(/&\{/g, '& {').replace(/%\{/g, '% {').replace(/@\{/g, '@ {').replace(/\]\(/g, '] (');
  const cleanLine = (t) => { let s = String(t).replace(/[\r\n]+/g, ' ').slice(0, 500);
    if (/^\s*\//.test(s) && !/^\/em\s/.test(s)) s = s.replace(/^\s*\/+/, '');
    s = s.replace(/^\s*[!#]+/, '');
    return s.split(/(\[\[[^\]]*\]\])/).map((part) => /^\[\[/.test(part) ? cleanDice(part.slice(2, -2)) : cleanText(part)).join(''); };
  const cleanLines = (ls) => (Array.isArray(ls) ? ls : []).slice(0, 8).map(cleanLine);
  function roll(req) {
    const job = chain.then(() => new Promise(async (resolve) => {
      if (!chatBox()) return resolve({ error: "Couldn't find Roll20's chat box. Is the chat panel open?" });
      speakAs(req.who);
      const me = speakingAs().toLowerCase(), before = messages().length;
      let lines = Array.isArray(req.lines) && req.lines.length ? cleanLines(req.lines) : null;
      let key;
      if (lines) {
        const last = lines[lines.length - 1];
        key = last.replace(/\[\[.*$/, '').replace(/\*/g, '').replace(/:\s*$/, '').trim();
        for (let k = 0; k < lines.length; k++) { if (k < lines.length - 1) await postShown(lines[k]); else post(lines[k]); }
      } else {
        const name = String(req.label || 'Roll').replace(/[{}\[\]]/g, '');
        const expr = String(req.expr || '').replace(/[^\dd+\-khl ]/gi, '');
        key = name.slice(0, 40);
        post(`&{template:default} {{name=${name}}} {{Roll=[[${expr}]]}}`);
      }
      const started = Date.now(); let ended = false;
      const end = (v) => { if (ended) return; ended = true; ob.disconnect(); clearInterval(tick); resolve(v); };
      const check = () => {
        if (ended) return;
        const list = messages();
        for (let i = list.length - 1; i >= Math.max(0, before - 1) && i >= 0; i--) {
          const el = list[i]; if (el.__dnd20seen) continue;
          if (i >= before && (/\berror\b/.test(el.className) || /SyntaxError|error with your formula|could not parse/i.test(el.textContent)) && !el.__dnd20err) { el.__dnd20err = true; return end({ error: 'Roll20 rejected the roll: ' + el.textContent.trim().slice(0, 140) }); }
          if (key && !el.textContent.includes(key)) continue;
          // only our own message counts: another player could post a line with the same label
          const by = el.querySelector('.by'); if (by && me && by.textContent.replace(/:\s*$/, '').trim().toLowerCase() !== me) continue;
          const r = readResult(el); if (!r) continue;
          el.__dnd20seen = true; return end(r);
        }
        if (Date.now() - started > 20000) end({ error: 'Roll20 posted nothing back within 20 seconds.' });
      };
      const ob = watchChat(check), tick = setInterval(check, 250); check();
    }));
    chain = job.catch(() => {});
    return job;
  }
  // Where the tokens are: Roll20's own map data lives in the page itself, so roll20-main.js (which runs there) reads it.
  function tokens() {
    return new Promise((resolve) => {
      const id = 't' + Math.random().toString(36).slice(2);
      const on = (e) => { const d = e.data; if (e.source !== window || !d || d.__tomeTok !== 'ans' || d.id !== id) return; removeEventListener('message', on); clearTimeout(t); resolve(d.res || { error: 'no answer' }); };
      const t = setTimeout(() => { removeEventListener('message', on); resolve({ error: 'Reload the Roll20 tab once so the extension can read the map.' }); }, 3000);
      addEventListener('message', on); window.postMessage({ __tomeTok: 'ask', id }, '*');
    });
  }
  chrome.runtime.onMessage.addListener((msg, sender, send) => {
    if (msg.type === 'tokens') { tokens().then(send); return true; }
    if (msg.type === 'info') { send({ campaign: campaign(), player: speakingAs() }); return; }
    if (msg.type === 'roll') { roll(msg).then(send); return true; }
    if (msg.type === 'post') { chain = chain.then(async () => { speakAs(msg.who); const ls = cleanLines(msg.lines); for (let k = 0; k < ls.length; k++) await postShown(ls[k]); }).then(() => send({ ok: true }), (e) => send({ error: String(e) })); return true; }
  });
})();
