// Nachgebautes Supabase für Klickwege mit Konto (UNICORN-348): Anmeldung mit Code 123456, Parties, Links und Wichtel je Nutzer.
// Ein Speicher für alle Geräte im selben Lauf, damit ein zweites Gerät den Stand findet.
// nachbau() → { url, db, route(context) }
module.exports = function nachbau() {
  const url = 'https://test.supabase.co';
  const db = { parties: {}, links: {}, wichtel: {} };
  const nutzer = req => { const a = req.headers()['authorization'] || ''; return a.startsWith('Bearer AT-') ? 'U-' + a.slice(10) : null; };
  async function mock(route) {
    const req = route.request(), u = new URL(req.url()), m = req.method(), me = nutzer(req);
    let body = null; try { body = req.postData() ? JSON.parse(req.postData()) : null; } catch (e) {}
    const j = (s, x) => route.fulfill({ status: s, contentType: 'application/json', body: x === undefined ? '' : JSON.stringify(x) });
    const sitzung = email => ({ access_token: 'AT-' + email, refresh_token: 'RT-' + email, expires_in: 3600, token_type: 'bearer', user: { id: 'U-' + email, email, created_at: '2026-12-01T00:00:00Z' } });
    if (u.pathname === '/auth/v1/otp') return j(200, {});
    if (u.pathname === '/auth/v1/verify') return body && body.token === '123456' ? j(200, sitzung(body.email)) : j(403, { msg: 'invalid' });
    if (u.pathname === '/auth/v1/token') { const e = String((body && body.refresh_token) || '').replace(/^RT-/, ''); return e ? j(200, sitzung(e)) : j(400, {}); }
    if (u.pathname === '/auth/v1/user') return me ? j(200, { id: me, email: me.slice(2) }) : j(401, {});
    if (u.pathname === '/auth/v1/logout') return j(204);
    if (u.pathname.startsWith('/rest/v1/rpc/')) return j(200, []);
    if (u.pathname.startsWith('/functions/')) return j(200, {});
    if (!me) return j(401, { message: 'permission denied' });
    const eq = k => { const v = u.searchParams.get(k); return v && v.startsWith('eq.') ? decodeURIComponent(v.slice(3)) : null; };
    if (u.pathname === '/rest/v1/parties') {
      if (m === 'POST') { for (const x of [].concat(body)) { const alt = db.parties[x.id]; if (alt && alt.owner !== me) return j(403, {}); db.parties[x.id] = { ...alt, ...x, owner: me, aktualisiert: new Date().toISOString() }; } return j(201); }
      if (m === 'GET') return j(200, Object.values(db.parties).filter(x => x.owner === me && (!eq('id') || x.id === eq('id'))));
      if (m === 'DELETE') { for (const k in db.parties) if (db.parties[k].owner === me && k === eq('id')) delete db.parties[k]; return j(204); }
    }
    if (u.pathname === '/rest/v1/links') {
      if (m === 'POST') { for (const l of [].concat(body)) db.links[l.token] = { ...l, owner: me }; return j(201); }
      if (m === 'GET') return j(200, Object.values(db.links).filter(l => l.owner === me));
      if (m === 'DELETE') { delete db.links[eq('token')]; return j(204); }
    }
    if (u.pathname === '/rest/v1/wichtel') {
      if (m === 'GET') return j(200, db.wichtel[me] ? [db.wichtel[me]] : []);
      if (m === 'POST') { db.wichtel[me] = { erinnern: false, ...db.wichtel[me], ...body, owner: me }; return j(201); }
      if (m === 'PATCH') { db.wichtel[me] = { ...db.wichtel[me], ...body }; return j(204); }
    }
    if (m === 'GET') return j(200, []);
    return j(201);
  }
  return { url, db, route: c => c.route(url + '/**', mock) };
};
