const STORAGE_KEY = 'shuttlebus_wishlist';

/** Normalize product id to string (UUID). No numeric coercion. */
function toId(productId) {
  if (productId === undefined || productId === null) return '';
  return String(productId).trim();
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((v) => (typeof v === 'number' ? String(v) : String(v).trim())).filter(Boolean);
  } catch {
    return [];
  }
}

function save(ids) {
  try {
    const strings = ids.map((v) => (typeof v === 'number' ? String(v) : String(v).trim())).filter(Boolean);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(strings));
  } catch { /* silent */ }
}

/** Returns array of wishlist product ids (strings). */
export function getAll() {
  return load();
}

export function has(productId) {
  const id = toId(productId);
  if (!id) return false;
  return load().includes(id);
}

export function toggle(productId) {
  const id = toId(productId);
  if (!id) return false;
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
  const id = toId(productId);
  if (!id) return;
  const ids = load().filter((v) => String(v) !== id);
  save(ids);
}
