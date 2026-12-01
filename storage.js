/* Persistence: one JSON object in localStorage under `skinmatch:v1`,
   diary photos in IndexedDB. Everything stays on this device. */

const KEY = 'skinmatch:v1';

export function defaultStore() {
  return {
    user: { name: '', createdAt: null },
    profile: null,
    routine: null,
    activePlan: null,
    log: {},
    checkins: {},
    favourites: [],
    shelf: [],
    shopping: [],
    history: [],
    settings: { amReminder: '08:00', pmReminder: '21:30', darkMode: false, notifications: false },
    onboarded: false,
  };
}

let storageWorks = true;

export function loadStore() {
  const base = defaultStore();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return base;
    const saved = JSON.parse(raw);
    return {
      ...base,
      ...saved,
      user: { ...base.user, ...(saved.user || {}) },
      settings: { ...base.settings, ...(saved.settings || {}) },
    };
  } catch {
    storageWorks = false;
    return base;
  }
}

export function saveStore(store) {
  try {
    localStorage.setItem(KEY, JSON.stringify(store));
    storageWorks = true;
  } catch {
    storageWorks = false;
  }
}

export function clearStore() {
  try { localStorage.removeItem(KEY); } catch { /* storage blocked – nothing to clear */ }
}

export const isStorageAvailable = () => storageWorks;

/* ---------- Photos (IndexedDB) ---------- */

const DB_NAME = 'skinmatch-photos';
const STORE = 'photos';

function openDb() {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) { reject(new Error('IndexedDB not available')); return; }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx(mode, fn) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const result = fn(t.objectStore(STORE));
    t.oncomplete = () => { db.close(); resolve(result?.result ?? result); };
    t.onerror = () => { db.close(); reject(t.error); };
  });
}

export const savePhoto = (id, blob) => tx('readwrite', (s) => s.put(blob, id)).then(() => id);
export const getPhoto = (id) => tx('readonly', (s) => s.get(id));
export const deletePhoto = (id) => tx('readwrite', (s) => s.delete(id));
export const clearPhotos = () => tx('readwrite', (s) => s.clear()).catch(() => {});

/** Shrinks a picked image to max 1080 px JPEG before storing it. */
export function resizeImage(file, max = 1080) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Could not read image'))), 'image/jpeg', 0.85);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not read image')); };
    img.src = url;
  });
}
