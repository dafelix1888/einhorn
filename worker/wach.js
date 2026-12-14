// Supabase wach halten (UNICORN-301, ADR-11): Das kostenlose Projekt pausiert nach etwa einer Woche ohne Abfrage.
// Zweiter Weg neben der GitHub Action „Supabase wach halten“ (.github/workflows/supabase-wach.yml):
// Der Zeitplan in karte.toml ruft einmal am Tag wachhalten() auf. Gleiche harmlose Abfrage wie dort
// (link_lesen mit einem Schlüssel, den es nicht gibt). URL und Schlüssel sind öffentlich (wie app/konto.js)
// und stehen in karte.toml unter [vars], keine Secrets.
export const WACH = { versuche: 3, pauseMs: 20000 };

export async function wachhalten(env, opt = {}) {
  const url = env && env.SUPABASE_URL, key = env && env.SUPABASE_KEY;
  if (!url || !key) { console.log('Wach-Abfrage: kein Server eingetragen, nichts zu tun.'); return { ok: true, leer: true }; }
  const versuche = opt.versuche || WACH.versuche, pauseMs = opt.pauseMs == null ? WACH.pauseMs : opt.pauseMs;
  const kopf = { apikey: key, 'Content-Type': 'application/json' };
  let letzter = '';
  for (let i = 1; i <= versuche; i++) {
    try {
      const r = await fetch(url + '/rest/v1/rpc/link_lesen', { method: 'POST', headers: kopf, body: JSON.stringify({ t: 'wachhalten0000000000000000' }) });
      if (r.status === 200) { console.log('Wach-Abfrage: Supabase antwortet (Versuch ' + i + ').'); return { ok: true, versuch: i }; }
      letzter = 'HTTP ' + r.status;
    } catch (e) { letzter = String((e && e.message) || e).slice(0, 120); }
    if (i < versuche && pauseMs) await new Promise((ja) => setTimeout(ja, pauseMs));
  }
  // Steht im Worker-Log. Ist Supabase noch erreichbar, zusätzlich in die Fehlertabelle (ADR-21), daraus wird ein Incident in PBIM.
  console.error('Wach-Abfrage: Supabase antwortet nicht (' + letzter + '). Ist das Projekt pausiert?');
  try {
    await fetch(url + '/rest/v1/rpc/fehler_melden', { method: 'POST', headers: kopf, body: JSON.stringify({
      seite: '/wach-abfrage', meldung: 'Wach-Abfrage: Supabase antwortet nicht (' + letzter + ')', quelle: 'worker/wach.js', zeile: 0, stapel: '', version: '', geraet: 'Cloudflare Worker' }) });
  } catch (e) { console.log('Melden nicht möglich: ' + ((e && e.message) || e)); }
  return { ok: false, grund: letzter };
}
