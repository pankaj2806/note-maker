/* Sidebar: filtered, sorted note list and tag chips. */
'use strict';

/* ---------- list ---------- */
function sorted() { return state.notes.slice().sort((a, b) => b.mtime - a.mtime); }
function filtered() {
  const terms = state.q.toLowerCase().split(/\s+/).filter(Boolean);
  return sorted().filter(n => {
    if (state.tag && !tagsOf(n).includes(state.tag)) return false;
    if (!terms.length) return true;
    const hay = (n.name + '\n' + n.text).toLowerCase();
    return terms.every(t => hay.includes(t));
  });
}
function renderList() {
  const list = $('#list'), items = filtered();
  list.innerHTML = '';
  for (const n of items) {
    const el = document.createElement('div');
    el.className = 'item' + (n === state.cur ? ' sel' : '');
    const folder = n.parts.length > 1 ? n.parts.slice(0, -1).join('/') : '';
    el.innerHTML = `<div class="t"></div><div class="s"></div><div class="d"><span></span><span></span></div>`;
    el.querySelector('.t').textContent = title(n);
    el.querySelector('.s').textContent = snippet(n) || ' ';
    const d = el.querySelectorAll('.d span'); d[0].textContent = folder; d[1].textContent = fmtDate(n.mtime);
    el.onclick = () => selectNote(n);
    list.appendChild(el);
  }
  $('#count').textContent = `${items.length} of ${state.notes.length} notes`;
}
function renderTags() {
  const counts = {};
  state.notes.forEach(n => tagsOf(n).forEach(t => counts[t] = (counts[t] || 0) + 1));
  const box = $('#tags'); box.innerHTML = '';
  Object.keys(counts).sort().forEach(t => {
    const el = document.createElement('span');
    el.className = 'tag' + (state.tag === t ? ' on' : '');
    el.textContent = `#${t} ${counts[t]}`;
    el.onclick = () => { state.tag = state.tag === t ? null : t; renderTags(); renderList(); };
    box.appendChild(el);
  });
}
function renderAll(editorMode = 'keep') {
  renderTags(); renderList();
  if (state.cur) { showEditor(); if (editorMode === 'reset' || $('#editor').value !== state.cur.text) setEditor(); renderPreview(); }
  else showEmpty();
}
$('#search').oninput = e => { state.q = e.target.value; renderList(); };
