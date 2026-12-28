/* Choosing, opening and re-opening the notes folder. */
'use strict';

/* ---------- open / pick folder ---------- */
async function openRoot(handle) {
  state.root = handle;
  await kv.set('root', handle);
  $('#folder-name').textContent = '📁 ' + handle.name;
  $('#sidebar').classList.remove('hidden');
  await load();
  if (!state.cur) { const s = sorted(); if (s.length) selectNote(s[0]); else showEmpty(); }
}
$('#pick').onclick = async () => {
  try { await openRoot(await showDirectoryPicker({ mode: 'readwrite', id: 'notes-app' })); } catch (e) { if (e.name !== 'AbortError') alert(e.message); }
};
$('#folder-name').onclick = $('#pick').onclick;
$('#reopen').onclick = async () => {
  const h = state.pending;
  if ((await h.requestPermission({ mode: 'readwrite' })) === 'granted') openRoot(h);
};
