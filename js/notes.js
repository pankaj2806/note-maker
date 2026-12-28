/* Note model: title/tag/snippet helpers, folder scanning and (re)loading notes. */
'use strict';

/* ---------- note helpers ---------- */
const FM = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/;
const stripQuotes = s => s.trim().replace(/^["']|["']$/g, '');
function title(n) {
  const fm = n.text.match(FM);
  if (fm) { const t = fm[1].match(/^title:\s*(.+)$/m); if (t) return stripQuotes(t[1]); }
  const h = n.text.replace(FM, '').match(/^#\s+(.+)$/m);
  return h ? h[1].trim() : n.name.replace(/\.(md|markdown)$/i, '');
}
function tagsOf(n) {
  const out = new Set();
  const fm = n.text.match(FM);
  if (fm) {
    const t = fm[1].match(/^tags:\s*\[?(.*?)\]?\s*$/m);
    if (t) t[1].split(',').map(stripQuotes).filter(Boolean).forEach(x => out.add(x));
  }
  const body = n.text.replace(FM, '').replace(/^(```|~~~)[\s\S]*?^\1/gm, '').replace(/`[^`\n]*`/g, '');
  for (const m of body.matchAll(/(?:^|\s)#([\p{L}][\p{L}\d_\/-]*)/gu)) out.add(m[1]);
  return [...out];
}
function snippet(n) {
  const body = n.text.replace(FM, '').replace(/^#.*$/m, '').replace(/[#>*`_\[\]-]/g, ' ').replace(/\s+/g, ' ').trim();
  return body.slice(0, 100);
}
const fmtDate = ms => {
  const d = new Date(ms), now = new Date();
  return d.toDateString() === now.toDateString()
    ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleDateString([], { year: d.getFullYear() === now.getFullYear() ? undefined : 'numeric', month: 'short', day: 'numeric' });
};

/* ---------- folder scanning ---------- */
async function scan(dir, parts, out) {
  for await (const [name, h] of dir.entries()) {
    if (name.startsWith('.')) continue;
    if (h.kind === 'directory') {
      if (name === 'node_modules' || name === 'attachments') continue;
      await scan(h, [...parts, name], out);
    } else if (/\.(md|markdown)$/i.test(name)) {
      const f = await h.getFile();
      out.push({ name, parts: [...parts, name], handle: h, dir, text: await f.text(), mtime: f.lastModified, dirty: false });
    }
  }
}
async function load(selectPath) {
  const out = [];
  await scan(state.root, [], out);
  const prev = state.cur;
  state.notes = out.map(n => {
    const old = state.notes.find(o => o.parts.join('/') === n.parts.join('/'));
    return old && old.dirty ? Object.assign(n, { text: old.text, dirty: true }) : n;
  });
  const key = selectPath || (prev && prev.parts.join('/'));
  state.cur = state.notes.find(n => n.parts.join('/') === key) || null;
  renderAll(prev && state.cur && prev.parts.join('/') === state.cur.parts.join('/') ? 'keep' : 'reset');
}
