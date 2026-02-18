const STORAGE_KEY = 'shuttlebus_wishlist';

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function save(ids) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  } catch { /* silent */ }
}

export function getAll() {
  return load();
}

export function has(productId) {
  return load().includes(Number(productId));
}

export function toggle(productId) {
  const id = Number(productId);
  const ids = load();
  const idx = ids.indexOf(id);
  if (idx === -1) {
    ids.push(id);
  } else {
    ids.splice(idx, 1);
  }
  save(ids);
  return idx === -1;
}

export function remove(productId) {
  const id = Number(productId);
  const ids = load().filter((v) => v !== id);
  save(ids);
}
