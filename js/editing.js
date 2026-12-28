/* Typing behaviour: autosave, list continuation, shortcuts and pasting images. */
'use strict';

let saveTimer, listTimer, prevTimer;
function setStatus(s) { $('#status').textContent = s; }
ed.addEventListener('input', () => {
  const n = state.cur; if (!n) return;
  n.text = ed.value; n.dirty = true; setStatus('Unsaved…'); refreshHl();
  clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 700);
  clearTimeout(prevTimer); prevTimer = setTimeout(renderPreview, 120);
  clearTimeout(listTimer); listTimer = setTimeout(() => { renderTags(); renderList(); }, 400);
});
async function saveNow() {
  clearTimeout(saveTimer);
  const n = state.cur; if (!n || !n.dirty) return;
  setStatus('Saving…');
  try {
    const w = await n.handle.createWritable(); await w.write(n.text); await w.close();
    n.mtime = (await n.handle.getFile()).lastModified; n.dirty = false;
    if (n === state.cur) setStatus('Saved');
    renderList();
  } catch (e) { setStatus('Save failed!'); alert('Could not save: ' + e.message); }
}
window.addEventListener('beforeunload', e => { if (state.cur && state.cur.dirty) { e.preventDefault(); e.returnValue = ''; } });

function insert(text) { ed.focus(); document.execCommand('insertText', false, text); }
function wrap(mark) {
  const s = ed.selectionStart, e = ed.selectionEnd, sel = ed.value.slice(s, e);
  insert(mark + sel + mark);
  if (s === e) ed.setSelectionRange(s + mark.length, s + mark.length);
}
ed.addEventListener('keydown', e => {
  const mod = e.metaKey || e.ctrlKey;
  if (e.key === 'Tab') { e.preventDefault(); insert('  '); return; }
  if (mod && e.key === 'b') { e.preventDefault(); wrap('**'); return; }
  if (mod && e.key === 'i') { e.preventDefault(); wrap('*'); return; }
  if (e.key === 'Enter' && !e.shiftKey && !mod && ed.selectionStart === ed.selectionEnd) {
    const pos = ed.selectionStart, start = ed.value.lastIndexOf('\n', pos - 1) + 1;
    const line = ed.value.slice(start, pos);
    const m = line.match(/^(\s*)([-*+]|\d+\.)(\s+\[[ xX]\])?\s+/);
    if (!m) return;
    e.preventDefault();
    if (line.trim() === m[0].trim()) { ed.setSelectionRange(start, pos); document.execCommand('delete'); }
    else { const p = /\d/.test(m[2]) ? (parseInt(m[2]) + 1) + '.' : m[2]; insert('\n' + m[1] + p + (m[3] ? ' [ ]' : '') + ' '); }
  }
});
ed.addEventListener('paste', async e => {
  const f = [...(e.clipboardData?.files || [])].find(x => x.type.startsWith('image/'));
  if (!f) return;
  e.preventDefault();
  const dir = await state.root.getDirectoryHandle('attachments', { create: true });
  const name = `pasted-${Date.now()}.${f.type.split('/')[1].replace('jpeg', 'jpg').replace(/\+.*/, '')}`;
  const w = await (await dir.getFileHandle(name, { create: true })).createWritable(); await w.write(f); await w.close();
  insert(`![](@attachment/${name})`);
});
