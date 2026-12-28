/* Vim key bindings for the editor (normal/insert/visual modes, operators, motions, text objects, : and / command line). */
'use strict';

/* ---------- vim key bindings ---------- */
const vim = (() => {
  const barEl = $('#vimbar'), modeEl = $('#vimmode'), keysEl = $('#vimkeys'), preEl = $('#vimprefix'),
        cmd = $('#vimcmd'), mirror = $('#mirror'), btn = $('#vimtoggle');
  const st = { on: localStorage.vim !== '0', mode: 'normal', cur: 0, anchor: 0, count: '', opCount: 0, op: null, wait: null, g: false,
    keys: [], reg: { text: '', line: false }, find: null, search: null, dot: null, dotOpen: false, replaying: false, fromV: false,
    insStart: 0, insLen: 0, want: null, msg: '', internal: false };
  const T = () => ed.value;
  const ls = i => i <= 0 ? 0 : T().lastIndexOf('\n', i - 1) + 1;
  const le = i => { const e = T().indexOf('\n', i); return e < 0 ? T().length : e; };
  const isV = () => st.mode === 'v' || st.mode === 'V';
  const wcls = (ch, big) => ch === undefined || /\s/.test(ch) ? 0 : big ? 1 : /[\p{L}\p{N}_]/u.test(ch) ? 1 : 2;
  const fnb = i => { const t = T(); let j = ls(i); while (t[j] === ' ' || t[j] === '\t') j++; return j; };
  const clamp = i => { const t = T(); i = Math.max(0, Math.min(i, t.length)); if (i > ls(i) && (i >= t.length || t[i] === '\n')) i--; return i; };
  const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const swapcase = s => s.replace(/./gs, ch => ch === ch.toUpperCase() ? ch.toLowerCase() : ch.toUpperCase());
  const pageLines = () => Math.max(4, Math.floor(ed.clientHeight / 23.1));

  function lines() { const t = T(), S = [0]; for (let i = 0; i < t.length; i++) if (t[i] === '\n') S.push(i + 1); return S; }
  function lineIdx(S, i) { let lo = 0, hi = S.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (S[m] <= i) lo = m; else hi = m - 1; } return lo; }
  function blank(S, k) { const t = T(); return !t.slice(S[k], k + 1 < S.length ? S[k + 1] - 1 : t.length).trim(); }

  /* --- UI --- */
  function flash(m) { st.msg = m; ui(); clearTimeout(st.mt); st.mt = setTimeout(() => { st.msg = ''; ui(); }, 2500); }
  function ui() {
    btn.classList.toggle('active', st.on);
    barEl.classList.toggle('hidden', !st.on);
    if (!st.on) return;
    modeEl.textContent = { normal: 'NORMAL', insert: 'INSERT', v: 'VISUAL', V: 'V-LINE' }[st.mode];
    modeEl.dataset.m = st.mode;
    keysEl.textContent = st.msg || st.keys.filter(k => k.length === 1).join('');
  }
  function reveal(pos) {
    if (!ed.offsetParent) return;
    mirror.innerHTML = esc(T().slice(0, pos)) + '<span id="mk">&#8203;</span>' + esc(T().slice(pos, le(pos)));
    const top = mirror.querySelector('#mk').offsetTop, lh = 23.1, view = ed.clientHeight;
    if (top < ed.scrollTop + 24) ed.scrollTop = Math.max(0, top - 24);
    else if (top + lh > ed.scrollTop + view - 60) ed.scrollTop = top + lh - view + 60;
    hlEl.scrollTop = ed.scrollTop;
  }
  function vRange() {
    const t = T(), lo = Math.min(st.anchor, st.cur), hi = Math.max(st.anchor, st.cur);
    return st.mode === 'V' ? { a: ls(lo), b: Math.min(le(hi) + 1, t.length), line: true } : { a: lo, b: Math.min(hi + 1, t.length), line: false };
  }
  function render() {
    ui();
    ed.classList.toggle('vim-n', st.on && st.mode !== 'insert');
    ed.classList.toggle('vim-v', st.on && isV());
    if (!st.on || st.mode === 'insert') return;
    const t = T(); st.cur = clamp(st.cur);
    let a, b, dir = 'forward';
    if (isV()) { st.anchor = Math.max(0, Math.min(st.anchor, t.length)); const r = vRange(); a = r.a; b = r.b; if (st.cur < st.anchor) dir = 'backward'; }
    else { a = st.cur; b = (t[a] !== undefined && t[a] !== '\n') ? a + 1 : a; }
    ed.setSelectionRange(a, b, dir);
    reveal(st.cur);
  }
  function cancelState() { st.count = ''; st.opCount = 0; st.op = null; st.wait = null; st.g = false; st.keys = []; ui(); }
  function finish(ch) {
    if (ch && !st.replaying && !st.fromV) { st.dot = { keys: st.keys.slice(), ins: '' }; st.dotOpen = st.mode === 'insert'; }
    st.count = ''; st.opCount = 0; st.op = null; st.wait = null; st.g = false; st.keys = []; st.want = null;
    render();
  }

  /* --- editing primitives --- */
  function replace(a, b, text) {
    st.internal = true; ed.focus(); ed.setSelectionRange(a, b);
    if (text) document.execCommand('insertText', false, text); else if (b > a) document.execCommand('delete');
    st.internal = false;
  }
  function yank(a, b, line) {
    let text = T().slice(a, b); if (line && !text.endsWith('\n')) text += '\n';
    st.reg = { text, line };
    try { navigator.clipboard?.writeText(text).catch(() => {}); } catch {}
  }
  function enterInsert(pos) {
    st.mode = 'insert'; ed.setSelectionRange(pos, pos); st.insStart = pos; st.insLen = T().length; ui();
  }
  function exitInsert() {
    const t = T();
    if (st.dotOpen && st.dot && !st.replaying) { const g = t.length - st.insLen; st.dot.ins = g > 0 ? t.slice(st.insStart, st.insStart + g) : ''; }
    st.dotOpen = false;
    const p = ed.selectionStart; st.cur = clamp(p > ls(p) ? p - 1 : p);
    st.mode = 'normal'; st.want = null; render();
  }
  function indent(a, b, right) {
    const t = T(), s = ls(a), e = le(Math.max(a, b - 1));
    const blk = t.slice(s, e).split('\n').map(l => right ? (l ? '  ' + l : l) : l.replace(/^( {1,2}|\t)/, '')).join('\n');
    replace(s, e, blk); st.cur = clamp(fnb(s));
  }
  function applyOp(op, a, b, line) {
    const t = T();
    if (op === 'y') { yank(a, b, line); st.cur = clamp(line ? (a < ls(st.cur) ? fnb(a) : st.cur) : a); return finish(false); }
    if (op === '>' || op === '<') { indent(a, b, op === '>'); return finish(true); }
    if (a === b && !line) { if (op === 'c') enterInsert(a); return finish(op === 'c'); }
    yank(a, b, line);
    if (op === 'd') {
      let aa = a; if (line && b >= t.length && a > 0 && !t.slice(a, b).endsWith('\n')) aa = a - 1;
      replace(aa, b, '');
      let p = Math.min(aa, T().length); if (line && p >= T().length && p > 0 && T()[p - 1] === '\n') p--;
      st.cur = clamp(line ? fnb(p) : aa); return finish(true);
    }
    const end = line && b > a && t[b - 1] === '\n' ? b - 1 : b;
    replace(a, end, ''); enterInsert(a); return finish(true);
  }
  function join(cnt) {
    for (let i = 0; i < cnt; i++) {
      const t = T(), e = le(st.cur); if (e >= t.length) break;
      let j = e + 1; while (t[j] === ' ' || t[j] === '\t') j++;
      const sep = (j >= t.length || t[j] === '\n' || t[j] === ')' || e === ls(e) || t[e - 1] === ' ') ? '' : ' ';
      replace(e, j, sep); st.cur = e;
    }
    st.cur = clamp(st.cur);
  }
  function paste(before, n) {
    const { text, line } = st.reg; if (!text) return finish(false);
    const t = T(), c = st.cur, body = text.repeat(n);
    if (line) {
      if (before) { const s = ls(c); replace(s, s, body); st.cur = clamp(fnb(s)); }
      else {
        const e = le(c);
        if (e >= t.length) { replace(t.length, t.length, '\n' + body.replace(/\n$/, '')); st.cur = clamp(fnb(e + 1)); }
        else { replace(e + 1, e + 1, body); st.cur = clamp(fnb(e + 1)); }
      }
    } else {
      const at = before || t[c] === undefined || t[c] === '\n' ? c : c + 1;
      replace(at, at, body); st.cur = clamp(at + body.length - 1);
    }
    finish(true);
  }
  function undo(redo) {
    st.internal = true; ed.focus(); document.execCommand(redo ? 'redo' : 'undo'); st.internal = false;
    st.cur = clamp(ed.selectionStart); cancelState(); render();
  }
  function repeatDot() {
    const d = st.dot; if (!d) return;
    st.replaying = true; cancelState();
    for (const k of d.keys) press(k);
    if (st.mode === 'insert') { if (d.ins) { ed.focus(); document.execCommand('insertText', false, d.ins); } exitInsert(); }
    st.replaying = false;
  }

  /* --- motions --- */
  function wFwd(i, big) {
    const t = T(), n = t.length, s = i; if (i >= n) return n;
    const c = wcls(t[i], big);
    if (c) while (i < n && wcls(t[i], big) === c) i++;
    while (i < n && wcls(t[i], big) === 0) { if (i > s && t[i] === '\n' && t[i - 1] === '\n') break; i++; }
    return i;
  }
  function wEnd(i, big, stay) {
    const t = T(), n = t.length; if (!stay) i++;
    while (i < n && wcls(t[i], big) === 0) i++;
    if (i >= n) return Math.max(0, n - 1);
    const c = wcls(t[i], big); while (i + 1 < n && wcls(t[i + 1], big) === c) i++;
    return i;
  }
  function wBack(i, big) {
    const t = T(); if (i <= 0) return 0; i--;
    while (i > 0 && wcls(t[i], big) === 0) { if (t[i] === '\n' && t[i - 1] === '\n') return i; i--; }
    const c = wcls(t[i], big); while (i > 0 && wcls(t[i - 1], big) === c) i--;
    return i;
  }
  function para(i, dir) {
    const S = lines(), last = S.length - 1; let k = lineIdx(S, i);
    if (dir > 0) { while (k <= last && blank(S, k)) k++; while (k <= last && !blank(S, k)) k++; return k > last ? T().length : S[k]; }
    while (k >= 0 && blank(S, k)) k--; while (k >= 0 && !blank(S, k)) k--; return k < 0 ? 0 : S[k];
  }
  function match(i) {
    const t = T(), pairs = { '(': ')', '[': ']', '{': '}', ')': '(', ']': '[', '}': '{' }, e = le(i);
    let p = i; while (p < e && !pairs[t[p]]) p++; if (p >= e) return null;
    const ch = t[p], tgt = pairs[ch], fwd = '([{'.includes(ch); let d = 0;
    if (fwd) { for (let j = p; j < t.length; j++) { if (t[j] === ch) d++; else if (t[j] === tgt && --d === 0) return j; } }
    else { for (let j = p; j >= 0; j--) { if (t[j] === ch) d++; else if (t[j] === tgt && --d === 0) return j; } }
    return null;
  }
  function vert(c, d) {
    const t = T(), S = lines(), k = lineIdx(S, c), k2 = Math.max(0, Math.min(S.length - 1, k + d));
    if (k2 === k) return null;
    const col = st.want ?? (c - S[k]), s = S[k2], e = k2 + 1 < S.length ? S[k2 + 1] - 1 : t.length;
    return { to: s + Math.min(col, Math.max(0, e - s - 1)), line: true, vert: true, col };
  }
  function findMotion(w, ch, n, rep) {
    const t = T(), c = st.cur, s = ls(c), e = le(c); let p = -1, cnt = n;
    if (w === 'f' || w === 't') {
      let from = c + 1; if (w === 't' && rep && t[c + 1] === ch) from = c + 2;
      for (let j = from; j < e; j++) if (t[j] === ch && --cnt === 0) { p = j; break; }
      if (p < 0) return null;
      if (w === 't') { if (p - 1 < c) return st.op ? null : { to: c }; return { to: p - 1, inc: true }; }
      return { to: p, inc: true };
    }
    let from = c - 1; if (w === 'T' && rep && t[c - 1] === ch) from = c - 2;
    for (let j = from; j >= s; j--) if (t[j] === ch && --cnt === 0) { p = j; break; }
    if (p < 0) return null;
    if (w === 'T') { if (p + 1 > c) return st.op ? null : { to: c }; return { to: p + 1 }; }
    return { to: p };
  }
  function searchMotion(dir, n) {
    const s = st.search; if (!s || !s.q) return null; const t = T(); let re;
    const flags = /[A-Z]/.test(s.q.replace(/\\[A-Za-z]/g, '')) ? 'gm' : 'gim';
    try { re = new RegExp(s.q, flags); } catch { re = new RegExp(escRe(s.q), flags); }
    const ms = [...t.matchAll(re)];
    if (!ms.length) { flash('Pattern not found: ' + s.q); return null; }
    let idx = st.cur;
    for (let i = 0; i < n; i++) {
      if (dir > 0) idx = (ms.find(m => m.index > idx) || ms[0]).index;
      else idx = ([...ms].reverse().find(m => m.index < idx) || ms[ms.length - 1]).index;
    }
    return { to: idx };
  }
  function wordAt(c) {
    const t = T(), s = ls(c), e = le(c); let a = c;
    while (a < e && wcls(t[a]) !== 1) a++; if (a >= e) return null;
    let b = a; while (a > s && wcls(t[a - 1]) === 1) a--; while (b < e && wcls(t[b]) === 1) b++;
    return t.slice(a, b);
  }
  function motionFor(k, n, hasN) {
    const t = T(), c = st.cur, big = k === 'W' || k === 'B' || k === 'E';
    switch (k) {
      case 'h': case 'Backspace': case 'ArrowLeft': return { to: Math.max(ls(c), c - n) };
      case 'l': case ' ': case 'ArrowRight': { const e = le(c); return { to: Math.min(c + n, (st.op || isV()) ? e : Math.max(e - 1, ls(c))) }; }
      case 'j': case 'ArrowDown': case 'C-n': return vert(c, n);
      case 'k': case 'ArrowUp': case 'C-p': return vert(c, -n);
      case 'Enter': case '+': { const m = vert(c, n); return m && { to: fnb(m.to), line: true }; }
      case '-': { const m = vert(c, -n); return m && { to: fnb(m.to), line: true }; }
      case '0': case 'Home': return { to: ls(c) };
      case '^': return { to: fnb(c) };
      case '$': case 'End': {
        let p = c; for (let i = 1; i < n; i++) { const e = le(p); if (e >= t.length) break; p = e + 1; }
        return { to: Math.max(le(p) - 1, ls(p)), inc: true };
      }
      case 'w': case 'W': {
        if (st.op === 'c' && wcls(t[c], big)) { let p = wEnd(c, big, true); for (let i = 1; i < n; i++) p = wEnd(p, big, false); return { to: p, inc: true }; }
        let p = c; for (let i = 0; i < n; i++) p = wFwd(p, big);
        if (st.op && t.slice(c, p).includes('\n')) p = c + t.slice(c, p).indexOf('\n');
        return { to: p };
      }
      case 'e': case 'E': { let p = c; for (let i = 0; i < n; i++) p = wEnd(p, big, false); return { to: p, inc: true }; }
      case 'b': case 'B': { let p = c; for (let i = 0; i < n; i++) p = wBack(p, big); return { to: p }; }
      case 'G': { const S = lines(); return { to: fnb(S[hasN ? Math.min(n, S.length) - 1 : S.length - 1]), line: true }; }
      case '{': { let p = c; for (let i = 0; i < n; i++) p = para(p, -1); return { to: p }; }
      case '}': { let p = c; for (let i = 0; i < n; i++) p = para(p, 1); return { to: p }; }
      case '%': { const p = match(c); return p == null ? null : { to: p, inc: true }; }
      case ';': case ',': {
        if (!st.find) return null; let w = st.find.w;
        if (k === ',') w = { f: 'F', F: 'f', t: 'T', T: 't' }[w];
        return findMotion(w, st.find.ch, n, true);
      }
      case 'n': return searchMotion(st.search?.dir || 1, n);
      case 'N': return searchMotion(-(st.search?.dir || 1), n);
      case '*': case '#': {
        const w = wordAt(c); if (!w) return null;
        st.search = { q: '\\b' + escRe(w) + '\\b', dir: k === '*' ? 1 : -1 }; return searchMotion(st.search.dir, n);
      }
      case 'C-d': return vert(c, Math.floor(pageLines() / 2));
      case 'C-u': return vert(c, -Math.floor(pageLines() / 2));
      case 'C-f': case 'PageDown': return vert(c, pageLines() - 2);
      case 'C-b': case 'PageUp': return vert(c, -(pageLines() - 2));
    }
    return null;
  }
  function doMotion(m) {
    if (!m) { cancelState(); return render(); }
    if (st.op) {
      const op = st.op, c = st.cur, t = T(); let a, b;
      if (m.line) { a = ls(Math.min(c, m.to)); b = Math.min(le(Math.max(c, m.to)) + 1, t.length); }
      else {
        a = Math.min(c, m.to); b = Math.max(c, m.to);
        if (m.inc && t[b] !== '\n' && b < t.length) b++;
      }
      st.op = null; return applyOp(op, a, b, !!m.line);
    }
    st.cur = isV() ? m.to : clamp(m.to); st.want = m.vert ? m.col : null;
    const keep = st.want; cancelState(); st.want = keep; render();
  }

  /* --- text objects --- */
  function wordObj(kind, big) {
    const t = T(), c = st.cur, s = ls(c), e = le(c); if (c >= e) return null;
    const cls = wcls(t[c], big); let a = c, b = c + 1;
    while (a > s && wcls(t[a - 1], big) === cls) a--; while (b < e && wcls(t[b], big) === cls) b++;
    if (kind === 'a') {
      if (cls) { let b2 = b; while (b2 < e && wcls(t[b2], big) === 0) b2++; if (b2 > b) b = b2; else while (a > s && wcls(t[a - 1], big) === 0) a--; }
      else { const c2 = wcls(t[b], big); if (c2) while (b < e && wcls(t[b], big) === c2) b++; }
    }
    return { a, b };
  }
  function quoteObj(kind, q) {
    const t = T(), s = ls(st.cur), e = le(st.cur), idx = [];
    for (let j = s; j < e; j++) if (t[j] === q && t[j - 1] !== '\\') idx.push(j);
    for (let k = 0; k + 1 < idx.length; k += 2) if (st.cur <= idx[k + 1]) return kind === 'i' ? { a: idx[k] + 1, b: idx[k + 1] } : { a: idx[k], b: idx[k + 1] + 1 };
    return null;
  }
  function bracketObj(kind, open, close) {
    const t = T(), c = st.cur; let d = 0, s = -1, e = -1;
    for (let j = c; j >= 0; j--) { if (t[j] === close && j !== c) d++; else if (t[j] === open) { if (d === 0) { s = j; break; } d--; } }
    if (s < 0) return null; d = 0;
    for (let j = s; j < t.length; j++) { if (t[j] === open) d++; else if (t[j] === close && --d === 0) { e = j; break; } }
    if (e < 0) return null;
    return kind === 'i' ? { a: s + 1, b: e } : { a: s, b: e + 1 };
  }
  function paraObj(kind) {
    const S = lines(), t = T(), last = S.length - 1, bl = x => blank(S, x); let k = lineIdx(S, st.cur);
    const isB = bl(k); let a = k, b = k;
    while (a > 0 && bl(a - 1) === isB) a--; while (b < last && bl(b + 1) === isB) b++;
    if (kind === 'a' && !isB) while (b < last && bl(b + 1)) b++;
    return { a: S[a], b: b < last ? S[b + 1] : t.length, line: true };
  }
  function objRange(kind, ch) {
    switch (ch) {
      case 'w': return wordObj(kind, false);
      case 'W': return wordObj(kind, true);
      case '"': case "'": case '`': return quoteObj(kind, ch);
      case '(': case ')': case 'b': return bracketObj(kind, '(', ')');
      case '[': case ']': return bracketObj(kind, '[', ']');
      case '{': case '}': case 'B': return bracketObj(kind, '{', '}');
      case '<': case '>': return bracketObj(kind, '<', '>');
      case 'p': return paraObj(kind);
    }
    return null;
  }

  /* --- command line (: / ?) --- */
  function openCmd(p) { cmd.dataset.p = p; cmd.value = ''; preEl.textContent = p; preEl.classList.remove('hidden'); cmd.classList.remove('hidden'); cmd.focus(); }
  function closeCmd() { cmd.classList.add('hidden'); preEl.classList.add('hidden'); ed.focus(); }
  function ex(s) {
    s = s.trim(); let m;
    if (!s) return render();
    if (/^(w|write|up|update|x)$/.test(s)) { saveNow(); flash('written'); }
    else if (/^(wq|wq!|q|q!|quit)$/.test(s)) { saveNow(); setMode('view'); }
    else if (/^\d+$/.test(s)) { const S = lines(); st.cur = clamp(fnb(S[Math.min(+s, S.length) - 1] || 0)); }
    else if (/^noh(lsearch)?$/.test(s)) { /* nothing to clear */ }
    else if ((m = s.match(/^(%?)s(.)(.*?)\2(.*?)(?:\2([gi]*))?$/))) {
      const fl = m[5] || '', t = T(), a = m[1] ? 0 : ls(st.cur), b = m[1] ? t.length : le(st.cur); let re;
      try { re = new RegExp(m[3], 'm' + (fl.includes('g') ? 'g' : '') + (fl.includes('i') ? 'i' : '')); } catch { flash('Bad pattern'); return render(); }
      const seg = t.slice(a, b), out = seg.replace(re, m[4]);
      if (out !== seg) { replace(a, b, out); st.cur = clamp(a); } else flash('Pattern not found: ' + m[3]);
    } else flash('Not an editor command: ' + s);
    render();
  }
  cmd.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'Escape' || (e.key === 'Backspace' && !cmd.value)) { e.preventDefault(); closeCmd(); cancelState(); render(); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      const p = cmd.dataset.p, v = cmd.value; closeCmd();
      if (p === ':') { cancelState(); ex(v); return; }
      const q = v || st.search?.q || '';
      if (!q) { cancelState(); return render(); }
      st.search = { q, dir: p === '/' ? 1 : -1 };
      doMotion(searchMotion(st.search.dir, (st.opCount || 1) * (parseInt(st.count) || 1)));
    }
  });

  /* --- key dispatch --- */
  function press(k) { if (st.mode !== 'insert') normalKey(k); }
  function gKey(k, n, hasN) {
    if (k === 'g') { const S = lines(); return doMotion({ to: fnb(S[hasN ? Math.min(n, S.length) - 1 : 0]), line: true }); }
    if (k === 'j') return doMotion(vert(st.cur, n));
    if (k === 'k') return doMotion(vert(st.cur, -n));
    cancelState(); render();
  }
  function withArg(w, k) {
    const n = (st.opCount || 1) * (parseInt(st.count) || 1), c = st.cur;
    if (k === 'Escape') { cancelState(); return render(); }
    if (['f', 't', 'F', 'T'].includes(w)) {
      if (k.length !== 1) { cancelState(); return render(); }
      st.find = { w, ch: k }; return doMotion(findMotion(w, k, n, false));
    }
    if (w === 'r') {
      if (k.length !== 1 || c + n > le(c)) { cancelState(); return render(); }
      replace(c, c + n, k.repeat(n)); st.cur = clamp(c + n - 1); return finish(true);
    }
    if (w === 'z') {
      if (ed.offsetParent) { mirror.innerHTML = esc(T().slice(0, c)) + '<span id="mk">&#8203;</span>'; const top = mirror.querySelector('#mk').offsetTop;
        if (k === 'z' || k === '.') ed.scrollTop = Math.max(0, top - ed.clientHeight / 2); else if (k === 't') ed.scrollTop = Math.max(0, top - 24); else if (k === 'b') ed.scrollTop = Math.max(0, top - ed.clientHeight + 60);
        hlEl.scrollTop = ed.scrollTop; }
      cancelState(); return render();
    }
    if (w === 'reg') return ui();
    if (w[0] === 'o') {
      const r = objRange(w[1], k);
      if (!r) { cancelState(); return render(); }
      if (st.op) { const op = st.op; st.op = null; return applyOp(op, r.a, r.b, !!r.line); }
      if (isV()) { st.anchor = r.a; st.cur = Math.max(r.a, r.b - 1); }
      cancelState(); render();
    }
  }
  function visualCmd(k) {
    const r = vRange(), op = { d: 'd', x: 'd', X: 'd', D: 'd', y: 'y', Y: 'y', c: 'c', s: 'c', C: 'c', S: 'c', '>': '>', '<': '<' }[k];
    if (k === 'v' || k === 'V') { st.mode = st.mode === k ? 'normal' : k; cancelState(); render(); return true; }
    if (k === 'o' || k === 'O') { [st.anchor, st.cur] = [st.cur, st.anchor]; cancelState(); render(); return true; }
    if (op) {
      const line = r.line || 'XDYCS'.includes(k), t = T();
      const a = line ? ls(r.a) : r.a, b = line ? Math.min(le(Math.max(r.b - 1, r.a)) + 1, t.length) : r.b;
      st.mode = 'normal'; st.fromV = true; applyOp(op, a, b, line); st.fromV = false; return true;
    }
    if (k === '~' || k === 'u' || k === 'U') {
      const s = T().slice(r.a, r.b), ns = k === 'u' ? s.toLowerCase() : k === 'U' ? s.toUpperCase() : swapcase(s);
      st.mode = 'normal'; replace(r.a, r.b, ns); st.cur = clamp(r.a); cancelState(); render(); return true;
    }
    if (k === 'J') {
      st.mode = 'normal'; st.cur = r.a; join(Math.max(1, T().slice(r.a, r.b).split('\n').length - 1)); cancelState(); render(); return true;
    }
    return false;
  }
  function command(k, n, hasN) {
    const t = T(), c = st.cur, S = () => Math.min(le(c) + 1, t.length);
    switch (k) {
      case 'i': enterInsert(c); break;
      case 'a': enterInsert(t[c] !== undefined && t[c] !== '\n' ? c + 1 : c); break;
      case 'I': enterInsert(fnb(c)); break;
      case 'A': enterInsert(le(c)); break;
      case 'o': { const e = le(c), ind = t.slice(ls(c), fnb(c)).replace(/[^ \t]/g, ''); replace(e, e, '\n' + ind); enterInsert(e + 1 + ind.length); break; }
      case 'O': { const s = ls(c), ind = t.slice(s, fnb(c)).replace(/[^ \t]/g, ''); replace(s, s, ind + '\n'); enterInsert(s + ind.length); break; }
      case 'x': case 'Delete': return applyOp('d', c, Math.min(c + n, le(c)), false), true;
      case 'X': return applyOp('d', Math.max(ls(c), c - n), c, false), true;
      case 's': return applyOp('c', c, Math.min(c + n, le(c)), false), true;
      case 'S': return applyOp('c', ls(c), S(), true), true;
      case 'D': return applyOp('d', c, le(c), false), true;
      case 'C': return applyOp('c', c, le(c), false), true;
      case 'Y': return applyOp('y', ls(c), S(), true), true;
      case 'p': return paste(false, n), true;
      case 'P': return paste(true, n), true;
      case 'u': return undo(false), true;
      case 'C-r': return undo(true), true;
      case 'J': join(Math.max(1, n - 1)); break;
      case 'r': st.wait = 'r'; ui(); return true;
      case '~': { const e = Math.min(c + n, le(c)); replace(c, e, swapcase(t.slice(c, e))); st.cur = clamp(e); break; }
      case '.': repeatDot(); cancelState(); render(); return true;
      case 'v': case 'V': st.mode = k; st.anchor = c; cancelState(); render(); return true;
      case ':': openCmd(':'); return true;
      case 'z': st.wait = 'z'; ui(); return true;
      case '"': st.wait = 'reg'; ui(); return true;
      case 'C-e': ed.scrollTop += 23.1 * n; hlEl.scrollTop = ed.scrollTop; return true;
      case 'C-y': ed.scrollTop -= 23.1 * n; hlEl.scrollTop = ed.scrollTop; return true;
      default: return false;
    }
    finish(true); return true;
  }
  function normalKey(k) {
    st.keys.push(k);
    if (st.wait) { const w = st.wait; st.wait = null; return withArg(w, k); }
    const vis = isV();
    if (k === 'Escape' || k === 'C-[') { if (vis) st.mode = 'normal'; cancelState(); render(); return; }
    if (/^[1-9]$/.test(k) || (k === '0' && st.count)) { st.count += k; return ui(); }
    const n = (st.opCount || 1) * (parseInt(st.count) || 1), hasN = !!(st.opCount || st.count);
    if (st.g) { st.g = false; return gKey(k, n, hasN); }
    if (vis && visualCmd(k)) return;
    if (!st.op && !vis && k.length === 1 && 'dcy<>'.includes(k)) { st.op = k; st.opCount = parseInt(st.count) || 0; st.count = ''; return ui(); }
    if (st.op && k === st.op) {
      const S = lines(), k0 = lineIdx(S, st.cur), k1 = Math.min(k0 + n - 1, S.length - 1), op = st.op; st.op = null;
      return applyOp(op, S[k0], k1 + 1 < S.length ? S[k1 + 1] : T().length, true);
    }
    if ((st.op || vis) && (k === 'i' || k === 'a')) { st.wait = 'o' + k; return ui(); }
    if (k.length === 1 && 'ftFT'.includes(k)) { st.wait = k; return ui(); }
    if (k === 'g') { st.g = true; return ui(); }
    if (k === '/' || k === '?') return openCmd(k);
    if (!st.op && !vis && command(k, n, hasN)) return;
    doMotion(motionFor(k, n, hasN));
  }
  const CTRL = ['d', 'u', 'r', 'f', 'b', 'e', 'y', 'n', 'p', '['];
  ed.addEventListener('keydown', e => {
    if (!st.on || e.isComposing) return;
    if (['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'Dead', 'Process'].includes(e.key)) return;
    if (e.metaKey || e.altKey || /^F\d+$/.test(e.key)) return;
    let k = e.key;
    if (e.ctrlKey) { if (!CTRL.includes(k.toLowerCase())) return; k = 'C-' + k.toLowerCase(); }
    if (st.mode === 'insert') {
      if (k === 'Escape' || k === 'C-[') { e.preventDefault(); e.stopImmediatePropagation(); exitInsert(); }
      return;
    }
    e.preventDefault(); e.stopImmediatePropagation();
    if (k === 'Tab') return;
    normalKey(k);
  }, true);
  ed.addEventListener('beforeinput', e => { if (st.on && st.mode !== 'insert' && !st.internal) e.preventDefault(); });
  ed.addEventListener('paste', e => { if (st.on && st.mode !== 'insert') { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  ed.addEventListener('mouseup', () => {
    if (!st.on || st.mode === 'insert') return;
    setTimeout(() => {
      const a = ed.selectionStart, b = ed.selectionEnd;
      if (b - a > 1) { st.mode = 'v'; st.anchor = a; st.cur = b - 1; } else { if (isV()) st.mode = 'normal'; st.cur = a; }
      cancelState(); render();
    }, 0);
  });
  ed.addEventListener('focus', () => { if (st.on && !st.internal) render(); });
  btn.onclick = () => api.toggle();

  const api = {
    reset() { st.mode = 'normal'; st.cur = 0; st.anchor = 0; cancelState(); render(); },
    insertAt(pos) { if (!st.on) return; enterInsert(pos); render(); },
    toggle() {
      st.on = !st.on; localStorage.vim = st.on ? '1' : '0'; st.mode = 'normal'; st.cur = clamp(ed.selectionStart);
      cancelState(); render(); ed.focus();
    },
  };
  ui();
  return api;
})();
