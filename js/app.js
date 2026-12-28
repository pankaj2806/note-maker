/* App wiring (loaded last): theme, global shortcuts, re-sync on focus, and startup. */
'use strict';

/* ---------- theme, shortcuts, external changes ---------- */
function applyTheme() {
  const t = localStorage.theme;
  if (t) document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme;
  if (!t && matchMedia('(prefers-color-scheme: dark)').matches) document.documentElement.dataset.theme = 'dark';
}
$('#theme').onclick = () => {
  const dark = document.documentElement.dataset.theme === 'dark';
  localStorage.theme = dark ? 'light' : 'dark'; applyTheme();
};
document.addEventListener('keydown', e => {
  const mod = e.metaKey || e.ctrlKey;
  if (mod && e.key === 's') { e.preventDefault(); saveNow(); }
  else if (mod && e.key === 'k') { e.preventDefault(); $('#search').focus(); $('#search').select(); }
  else if (mod && e.key === 'e') { e.preventDefault(); setMode({ edit: 'split', split: 'view', view: 'edit' }[state.mode]); }
  else if (e.altKey && e.code === 'KeyN') { e.preventDefault(); newNote(); }
  else if (e.key === 'Escape' && document.activeElement === $('#search')) { $('#search').value = ''; state.q = ''; renderList(); $('#search').blur(); }
});
let lastSync = 0;
window.addEventListener('focus', async () => {
  if (!state.root || Date.now() - lastSync < 3000) return;
  lastSync = Date.now();
  try { await load(); } catch (e) { console.warn(e); }
});

/* ---------- boot ---------- */
(async function boot() {
  applyTheme();
  if (!window.showDirectoryPicker) { $('#unsupported').classList.remove('hidden'); $('#pick').classList.add('hidden'); return; }
  const h = await kv.get('root');
  if (!h) return;
  if ((await h.queryPermission({ mode: 'readwrite' })) === 'granted') openRoot(h);
  else { state.pending = h; const b = $('#reopen'); b.textContent = `Reopen “${h.name}”`; b.classList.remove('hidden'); }
})();
