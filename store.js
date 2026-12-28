// A small document store on localStorage: collection/id -> plain object, with live updates.
const PRE = 'fwl:', COLS = ['days', 'weights', 'foods', 'settings'];
const merge = (a, b) => { const o = { ...a }; for (const k of Object.keys(b)) { if (k === '__proto__') continue; o[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) ? merge(o[k] || {}, b[k]) : b[k]; } return o; };

export function openStore(onFail) {
  const subs = [];
  let changed = () => {};
  const read = c => { try { return JSON.parse(localStorage.getItem(PRE + c)) || {}; } catch { return {}; } };
  const fire = c => subs.filter(s => s.c === c).forEach(s => s.f(snap(c)));
  const write = (c, all, quiet) => {
    try { localStorage.setItem(PRE + c, JSON.stringify(all)); } catch { onFail(); throw { code: 'quota_exceeded' }; }
    fire(c);
    if (!quiet) changed();
  };
  const snap = c => ({ docs: Object.entries(read(c)).map(([id, d]) => ({ id, data: () => d })) });
  addEventListener('storage', e => { if (e.key?.startsWith(PRE)) fire(e.key.slice(PRE.length)); });
  return {
    doc(path) {
      const [c, id] = path.split('/');
      return {
        async get() { const d = read(c)[id]; return { exists: !!d, data: () => d }; },
        async set(d) { write(c, { ...read(c), [id]: d }); },
        async update(d) { const all = read(c); if (!all[id]) throw { code: 'invalid_argument' }; all[id] = merge(all[id], d); write(c, all); },
        async delete() { const all = read(c); delete all[id]; write(c, all); },
      };
    },
    collection: c => ({ onSnapshot(f) { subs.push({ c, f }); f(snap(c)); } }),
    onChange(f) { changed = f; },
    // Adds what is missing here without touching what this device already has.
    loadUnder(data) { for (const c of COLS) { const add = data?.[c]; if (add && typeof add === 'object') write(c, merge(add, read(c)), true); } },
    dump: () => Object.fromEntries(COLS.map(c => [c, read(c)])),
    load(data) {
      let n = 0;
      for (const c of COLS) { const add = data?.[c]; if (!add || typeof add !== 'object') continue; n += Object.keys(add).length; write(c, merge(read(c), add)); }
      return n;
    },
  };
}
