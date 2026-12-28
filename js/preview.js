/* Preview pane: renders markdown, resolves images, wiki links and task checkboxes. */
'use strict';

/* ---------- preview ---------- */
async function fileAtPath(parts) {
  let dir = state.root;
  for (const p of parts.slice(0, -1)) dir = await dir.getDirectoryHandle(p);
  return (await dir.getFileHandle(parts[parts.length - 1])).getFile();
}
function resolvePath(src, note) {
  let s; try { s = decodeURIComponent(src); } catch { s = src; }
  if (s.startsWith('@attachment/')) return ['attachments', ...s.slice(12).split('/')];
  const stack = s.startsWith('/') ? [] : note.parts.slice(0, -1);
  for (const seg of s.split('/')) { if (seg === '..') stack.pop(); else if (seg && seg !== '.') stack.push(seg); }
  return stack;
}
function renderPreview() {
  const n = state.cur, box = $('#preview'); if (!n) return;
  const top = box.scrollTop;
  box.innerHTML = renderMarkdown(n.text);
  box.scrollTop = top;
  box.querySelectorAll('img[data-src]').forEach(async img => {
    const src = img.dataset.src;
    if (/^(https?:|data:|blob:)/i.test(src)) { img.src = src; return; }
    try {
      const parts = resolvePath(src, n), key = parts.join('/');
      if (!urlCache.has(key)) urlCache.set(key, URL.createObjectURL(await fileAtPath(parts)));
      img.src = urlCache.get(key);
    } catch { img.alt = '⚠ missing: ' + src; }
  });
  box.querySelectorAll('a.wiki').forEach(a => {
    if (!findByTitle(a.dataset.wiki)) a.classList.add('missing');
  });
}
const findByTitle = t => state.notes.find(n => title(n).toLowerCase() === t.toLowerCase() || n.name.replace(/\.(md|markdown)$/i, '').toLowerCase() === t.toLowerCase());
$('#preview').addEventListener('click', async e => {
  const a = e.target.closest('a.wiki');
  if (a) {
    e.preventDefault();
    const n = findByTitle(a.dataset.wiki);
    if (n) selectNote(n);
    else if (confirm(`Create note “${a.dataset.wiki}”?`)) {
      const dir = state.cur.dir, name = await uniqueName(dir, a.dataset.wiki.replace(/[\/\\:*?"<>|]/g, '-'));
      const w = await (await dir.getFileHandle(name, { create: true })).createWritable(); await w.write(`# ${a.dataset.wiki}\n\n`); await w.close();
      await saveNow(); await load([...state.cur.parts.slice(0, -1), name].join('/'));
    }
  }
});
$('#preview').addEventListener('change', e => {
  const cb = e.target; if (cb.type !== 'checkbox' || !state.cur) return;
  const lines = state.cur.text.split('\n'), idx = +cb.dataset.line;
  lines[idx] = lines[idx].replace(/\[( |x|X)\]/, cb.checked ? '[x]' : '[ ]');
  state.cur.text = lines.join('\n'); state.cur.dirty = true;
  ed.value = state.cur.text; refreshHl(); renderPreview(); setStatus('Unsaved…'); clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 300);
});
