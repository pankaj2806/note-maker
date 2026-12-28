/* Creating, renaming and deleting (to .trash) notes. */
'use strict';

/* ---------- create / rename / delete ---------- */
async function uniqueName(dir, base) {
  for (let i = 0; ; i++) {
    const name = i ? `${base} ${i + 1}.md` : `${base}.md`;
    try { await dir.getFileHandle(name); } catch { return name; }
  }
}
async function newNote() {
  if (!state.root) return;
  if (state.cur) await saveNow();
  let dir = state.root, parts = [];
  if (state.cur && state.cur.parts.length > 1) { dir = state.cur.dir; parts = state.cur.parts.slice(0, -1); }
  else { try { dir = await state.root.getDirectoryHandle('notes'); parts = ['notes']; } catch {} }
  const name = await uniqueName(dir, 'Untitled');
  const text = '# \n\n';
  const h = await dir.getFileHandle(name, { create: true });
  const w = await h.createWritable(); await w.write(text); await w.close();
  state.q = ''; state.tag = null; $('#search').value = '';
  await load([...parts, name].join('/'));
  ed.focus(); ed.setSelectionRange(2, 2); vim.insertAt(2);
}
$('#new').onclick = newNote;

$('#fname').addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); if (e.key === 'Escape') { setEditor(); e.target.blur(); } });
$('#fname').addEventListener('change', async e => {
  const n = state.cur; if (!n) return;
  const base = e.target.value.trim().replace(/[\/\\:*?"<>|]/g, '-').replace(/\.(md|markdown)$/i, '');
  const name = base + '.md';
  if (!base || name === n.name) return setEditor();
  try { await n.dir.getFileHandle(name); alert('A note with that name already exists.'); return setEditor(); } catch {}
  await saveNow();
  const h = await n.dir.getFileHandle(name, { create: true });
  const w = await h.createWritable(); await w.write(n.text); await w.close();
  await n.dir.removeEntry(n.name);
  await load([...n.parts.slice(0, -1), name].join('/'));
});

$('#del').onclick = async () => {
  const n = state.cur; if (!n || !confirm(`Move “${title(n)}” to .trash?`)) return;
  clearTimeout(saveTimer); n.dirty = false;
  const trash = await state.root.getDirectoryHandle('.trash', { create: true });
  const name = await uniqueName(trash, n.name.replace(/\.(md|markdown)$/i, ''));
  const w = await (await trash.getFileHandle(name, { create: true })).createWritable(); await w.write(n.text); await w.close();
  await n.dir.removeEntry(n.name);
  state.cur = null; await load();
  if (!state.cur) { const s = sorted(); if (s.length) selectNote(s[0]); }
};
