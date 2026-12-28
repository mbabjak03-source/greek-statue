// Optional: keeps a copy of the log in a private GitHub repository the person owns.
// Off until they connect one. The access key stays in this browser and is never part of the copy.
const KEY = 'fwl:gh', DIRTY = 'fwl:dirty', FILE = 'log.json', WAIT = 5000;
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; } };
const save = o => { o ? localStorage.setItem(KEY, JSON.stringify(o)) : localStorage.removeItem(KEY); };
const b64 = s => { let o = ''; for (const b of new TextEncoder().encode(s)) o += String.fromCharCode(b); return btoa(o); };
const fail = (message, code) => Object.assign(Error(message), { code });

async function api(token, path, { method = 'GET', body, raw } = {}) {
  let r;
  try {
    r = await fetch('https://api.github.com/repos/' + path, {
      method, cache: 'no-store', signal: AbortSignal.timeout(20000),
      headers: { Authorization: 'Bearer ' + token, Accept: raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', ...(body && { 'Content-Type': 'application/json' }) },
      body: body && JSON.stringify(body),
    });
  } catch { throw fail('GitHub could not be reached.', 'offline'); }
  if (r.status === 401) throw fail('GitHub no longer accepts the access key. It may have expired.', 'key');
  if (r.status === 403) throw fail('The access key may not write to that repository. It needs Contents: Read and write.', 'key');
  if (r.status === 404) return null;
  if (!r.ok) throw fail('GitHub answered with error ' + r.status + '.', r.status);
  return raw ? r.text() : r.json();
}

export function openSync(store, onState) {
  let timer, running = null;
  const state = () => read();

  async function copy(retry = true) {
    const c = read();
    if (!c) return;
    const stamp = localStorage.getItem(DIRTY); // stays set until the copy has arrived, in case the page closes
    try {
      const at = `${c.repo}/contents/${FILE}`, old = await api(c.token, at);
      // Written by another device, or by an earlier install: keep both sides, this device wins on the same entry.
      if (old && old.sha !== c.sha) {
        let b; try { b = JSON.parse(await api(c.token, at, { raw: true })); } catch (e) { if (e.code) throw e; throw fail(FILE + ' in that repository is not a log from this app, so it was left alone.', 'file'); }
        if (b?.app !== 'food-weight-log') throw fail(FILE + ' in that repository is not a log from this app, so it was left alone.', 'file');
        store.loadUnder(b.data);
      }
      const text = JSON.stringify({ app: 'food-weight-log', version: 1, data: store.dump() }, null, 1);
      const r = await api(c.token, at, { method: 'PUT', body: { message: 'Update log', content: b64(text), ...(old && { sha: old.sha }) } });
      if (!r) throw fail('That repository was not found, or the access key does not cover it.', 'key');
      const now = read();
      if (now?.repo === c.repo) save({ ...now, sha: r.content.sha, at: new Date().toISOString(), err: '' });
      if (localStorage.getItem(DIRTY) === stamp) localStorage.removeItem(DIRTY); else later();
    } catch (e) {
      if (retry && (e.code === 409 || e.code === 422)) return copy(false);
      if (!stamp) localStorage.setItem(DIRTY, '1');
      const now = read();
      if (now) save({ ...now, err: e.code === 'offline' ? '' : e.message });
      throw e;
    } finally { onState(read()); }
  }
  // One copy at a time.
  const run = () => running ||= copy().finally(() => { running = null; });
  const quiet = () => { clearTimeout(timer); if (read() && localStorage.getItem(DIRTY)) run().catch(() => {}); };
  const later = () => { clearTimeout(timer); timer = setTimeout(quiet, WAIT); };

  store.onChange(() => { if (read()) { localStorage.setItem(DIRTY, Date.now() + '-' + Math.random()); later(); } });
  addEventListener('online', quiet);
  addEventListener('visibilitychange', () => { if (document.hidden) quiet(); });
  quiet();

  return {
    state,
    async connect(repo, token) {
      repo = repo.trim().replace(/^https:\/\/github\.com\//, '').replace(/(\.git)?\/*$/, '');
      if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) throw fail('Write the repository as yourname/food-log-data.');
      const r = await api(token.trim(), repo);
      if (!r) throw fail('That repository was not found, or the access key does not cover it.');
      if (!r.private) throw fail('That repository is public, so anyone could read your log. Make it private first.');
      if (running) await running.catch(() => {});
      save({ repo: r.full_name, token: token.trim(), sha: '', at: '', err: '' });
      try { await run(); } catch (e) { save(null); onState(null); throw e; }
    },
    disconnect() { clearTimeout(timer); save(null); localStorage.removeItem(DIRTY); onState(null); },
  };
}
