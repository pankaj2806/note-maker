/* Minimal markdown to HTML renderer used by the preview. */
'use strict';

/* ---------- markdown rendering ---------- */
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
function inline(s) {
  const codes = [];
  s = s.replace(/(`+)([\s\S]*?[^`])\1(?!`)/g, (_, __, c) => { codes.push(c.trim()); return '\u0000' + (codes.length - 1) + '\u0000'; });
  s = esc(s);
  s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+&quot;[^&]*&quot;)?\)/g, (_, a, u) => `<img alt="${a}" data-src="${u}">`);
  s = s.replace(/\[\[([^\]]+)\]\]/g, (_, t) => `<a class="wiki" data-wiki="${t}">${t}</a>`);
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+&quot;[^&]*&quot;)?\)/g, (_, t, u) =>
    /^\s*javascript:/i.test(u) ? t : `<a href="${u}" target="_blank" rel="noopener">${t}</a>`);
  s = s.replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, '$1<a href="$2" target="_blank" rel="noopener">$2</a>');
  s = s.replace(/\*\*(.+?)\*\*|__(.+?)__/g, (_, a, b) => `<strong>${a || b}</strong>`)
       .replace(/~~(.+?)~~/g, '<del>$1</del>')
       .replace(/\*(?!\s)(.+?)\*/g, '<em>$1</em>')
       .replace(/(^|\W)_(?!\s)(.+?)_(?=\W|$)/g, '$1<em>$2</em>')
       .replace(/(^|\s)#([\p{L}][\p{L}\d_\/-]*)/gu, '$1<span class="hashtag">#$2</span>');
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${esc(codes[i])}</code>`);
}
const LIST = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;
const isTableSep = l => /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(l || '') && (l || '').includes('-');
const cells = l => l.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
const startsBlock = (l, next) => /^(```|~~~)/.test(l) || /^#{1,6}\s/.test(l) || /^\s{0,3}([-*_])(\s*\1){2,}\s*$/.test(l) ||
  /^\s*>/.test(l) || LIST.test(l) || (l.includes('|') && isTableSep(next));

function buildList(items) {
  let html = '', i = 0;
  while (i < items.length) {
    const base = items[i].indent, tag = items[i].ord ? 'ol' : 'ul';
    html += `<${tag}>`;
    while (i < items.length && items[i].indent >= base) {
      const it = items[i++], kids = [];
      while (i < items.length && items[i].indent > base) kids.push(items[i++]);
      const t = it.text.match(/^\[([ xX])\]\s+([\s\S]*)$/);
      if (t) {
        const done = t[1] !== ' ';
        html += `<li class="task${done ? ' done' : ''}"><input type="checkbox"${done ? ' checked' : ''}${it.line < 0 ? ' disabled' : ` data-line="${it.line}"`}><span>${inline(t[2])}</span>`;
      } else html += `<li>${inline(it.text)}`;
      html += (kids.length ? buildList(kids) : '') + '</li>';
    }
    html += `</${tag}>`;
  }
  return html;
}
function renderBlocks(lines, base) {
  let out = '', i = 0, m;
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }
    if ((m = l.match(/^(```|~~~)\s*([\w+-]*)/))) {
      let j = i + 1; const buf = [];
      while (j < lines.length && !lines[j].startsWith(m[1])) buf.push(lines[j++]);
      out += `<pre><code>${esc(buf.join('\n'))}</code></pre>`; i = j + 1; continue;
    }
    if ((m = l.match(/^(#{1,6})\s+(.*?)\s*#*\s*$/))) { out += `<h${m[1].length}>${inline(m[2])}</h${m[1].length}>`; i++; continue; }
    if (/^\s{0,3}([-*_])(\s*\1){2,}\s*$/.test(l)) { out += '<hr>'; i++; continue; }
    if (/^\s*>/.test(l)) {
      const buf = []; while (i < lines.length && /^\s*>/.test(lines[i])) buf.push(lines[i++].replace(/^\s*>\s?/, ''));
      out += `<blockquote>${renderBlocks(buf, -1)}</blockquote>`; continue;
    }
    if (l.includes('|') && isTableSep(lines[i + 1])) {
      const head = cells(l); let j = i + 2; let body = '';
      while (j < lines.length && lines[j].includes('|') && lines[j].trim()) body += '<tr>' + cells(lines[j++]).map(c => `<td>${inline(c)}</td>`).join('') + '</tr>';
      out += `<table><thead><tr>${head.map(c => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table>`; i = j; continue;
    }
    if (LIST.test(l)) {
      const items = [];
      while (i < lines.length) {
        const x = lines[i], lm = x.match(LIST);
        if (lm) items.push({ indent: lm[1].replace(/\t/g, '  ').length, ord: /\d/.test(lm[2]), text: lm[3], line: base < 0 ? -1 : base + i });
        else if (x.trim() && /^\s+/.test(x) && items.length) items[items.length - 1].text += ' ' + x.trim();
        else if (!x.trim() && i + 1 < lines.length && (LIST.test(lines[i + 1]))) { /* loose list gap */ }
        else break;
        i++;
      }
      out += buildList(items); continue;
    }
    const buf = [l]; i++;
    while (i < lines.length && lines[i].trim() && !startsBlock(lines[i], lines[i + 1])) buf.push(lines[i++]);
    out += `<p>${inline(buf.join('\n'))}</p>`;
  }
  return out;
}
function renderMarkdown(text) {
  const fm = text.match(FM);
  const body = fm ? text.slice(fm[0].length) : text;
  const offset = fm ? fm[0].split('\n').length - 1 : 0;
  return renderBlocks(body.split(/\r?\n/), offset);
}
