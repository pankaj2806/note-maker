/* Editor shell: showing/hiding the editor, selecting a note, view modes. */
'use strict';

/* ---------- editor ---------- */
const ed = $('#editor');
function showEmpty() {
  $('#welcome').classList.remove('hidden'); $('#toolbar').classList.add('hidden'); $('#panes').classList.add('hidden');
  $('#welcome-msg').textContent = state.root ? 'No note selected. Create one with “+ New”.' : 'Plain markdown files in a folder you choose. Nothing leaves your machine.';
  $('#pick').classList.toggle('hidden', !!state.root);
}
function showEditor() {
  $('#welcome').classList.add('hidden'); $('#toolbar').classList.remove('hidden'); $('#panes').classList.remove('hidden');
  setMode(state.mode);
}
function setEditor() {
  ed.value = state.cur.text; refreshHl(); vim.reset();
  $('#fname').value = state.cur.name.replace(/\.(md|markdown)$/i, '');
  setStatus('');
}
async function selectNote(n) {
  if (state.cur && state.cur.dirty) await saveNow();
  state.cur = n;
  renderList(); showEditor(); setEditor(); renderPreview();
  ed.scrollTop = 0; $('#preview').scrollTop = 0;
}
function setMode(m) {
  state.mode = m; localStorage.mode = m;
  $('#panes').className = m === 'split' ? '' : m;
  document.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('active', b.dataset.mode === m));
}
document.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => setMode(b.dataset.mode));
