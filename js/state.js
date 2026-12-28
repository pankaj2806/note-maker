/* Shared globals (loaded first): DOM helper, app state, and IndexedDB storage for the folder handle. */
'use strict';

const $ = s => document.querySelector(s);
const state = { root: null, notes: [], cur: null, mode: localStorage.mode || 'split', tag: null, q: '' };
const urlCache = new Map();

/* ---------- persistence of the folder handle ---------- */
const idb = () => new Promise((res, rej) => {
  const r = indexedDB.open('notes-app', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('kv');
  r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
});
const kv = {
  async get(k) { const db = await idb(); return new Promise(r => { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => r(q.result); q.onerror = () => r(null); }); },
  async set(k, v) { const db = await idb(); return new Promise(r => { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = r; }); },
};
