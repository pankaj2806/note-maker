/* Markdown syntax highlighting for the editor (coloured backdrop behind the textarea). */
'use strict';

/* ---------- editor syntax highlighting ---------- */
const hlEl = $('#hl');
const INL = /(`+)[^`\n]*?\1|\*\*[^*\n]+\*\*|__[^_\n]+__|~~[^~\n]+~~|(?<![*\w])\*[^*\s][^*\n]*?\*(?!\*)|!?\[\[?[^\]\n]*\]\]?(?:\([^)\n]*\))?|(?<=^|\s)#[\p{L}][\p{L}\d_\/-]*|https?:\/\/[^\s<)]+/gu;
const sp = (c, t) => `<span class="k-${c}">${esc(t)}</span>`;
function hlInline(t) {
  let out = '', last = 0;
  for (const m of t.matchAll(INL)) {
    const x = m[0]; out += esc(t.slice(last, m.index)); last = m.index + x.length;
    const c = x[0] === '`' ? 'code' : x.startsWith('**') || x.startsWith('__') ? 'em' : x.startsWith('~~') ? 'del'
      : x[0] === '*' ? 'em' : x[0] === '#' ? 'tag' : x.startsWith('http') ? 'url' : 'link';
    out += sp(c, x);
  }
  return out + esc(t.slice(last));
}
function highlight(text) {
  const lines = text.split('\n'); let inFence = null, inFm = false, out = [];
  lines.forEach((l, i) => {
    if (i === 0 && /^---\s*$/.test(l)) { inFm = true; out.push(sp('fm', l)); return; }
    if (inFm) { out.push(sp('fm', l)); if (/^---\s*$/.test(l)) inFm = false; return; }
    if (inFence) { out.push(sp('code', l)); if (l.startsWith(inFence)) inFence = null; return; }
    let m;
    if ((m = l.match(/^(```|~~~)/))) { inFence = m[1]; out.push(sp('code', l)); return; }
    if (/^#{1,6}\s/.test(l)) { out.push(sp('h', l)); return; }
    if (/^\s{0,3}([-*_])(\s*\1){2,}\s*$/.test(l)) { out.push(sp('mark', l)); return; }
    if ((m = l.match(/^(\s*>[\s>]*)(.*)$/))) { out.push(sp('mark', m[1]) + `<span class="k-quote">${hlInline(m[2])}</span>`); return; }
    if ((m = l.match(/^(\s*(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s+)?)(.*)$/))) { out.push(sp('mark', m[1]) + hlInline(m[2])); return; }
    out.push(hlInline(l));
  });
  return out.join('\n') + '\n';
}
function refreshHl() { const w = (ed.value.match(/\S+/g) || []).length; $('#wc').textContent = `${w} words · ${Math.max(1, Math.round(w / 220))} min`; hlEl.innerHTML = highlight(ed.value); hlEl.scrollTop = ed.scrollTop; }
ed.addEventListener('scroll', () => { hlEl.scrollTop = ed.scrollTop; });
