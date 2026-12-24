-- Wächter (UNICORN-413): Lese-Ansicht für den Cloudflare Worker worker/waechter.js.
-- Supabase-Projekt „marketer“ (efdjomgubucdnvgtuqmp). Gibt nur diese Zahlen heraus, nichts anderes.
-- Aufgerufen mit dem öffentlichen Schlüssel (anon), darum security definer und nur lesend.
create or replace function public.waechter_stand()
returns jsonb
language sql
stable
security definer
set search_path to ''
as $$
  select jsonb_build_object(
    'jetzt', now(),
    'pause', betrieb.pausiert(),
    'letzter_lauf', (select max(l.ende) from betrieb.laeufe l),
    'laeufe_14h', (select count(*) from betrieb.laeufe l where l.ende > now() - interval '14 hours'),
    'fehlgeschlagen', coalesce((select jsonb_agg(jsonb_build_object('kampagne', s.kampagne, 'kanal', s.kanal, 'nr', s.nr) order by s.kampagne, s.nr)
       from betrieb.kampagnen_stand s where s.status = 'fehlgeschlagen' and s.kampagne <> 'probe-111'), '[]'::jsonb),
    'deckel_aktiv', coalesce((select now() >= g.deckel_ab from betrieb.grenzen g), false),
    'deckel_tag_mio', (select g.deckel_tag_mio from betrieb.grenzen g),
    'verbrauch_tag_mio', round(coalesce((select sum(l.gewichtet) from betrieb.laeufe l
       where l.ende >= date_trunc('day', now() at time zone 'Europe/Berlin') at time zone 'Europe/Berlin'), 0) / 1000000.0, 2)
  )
$$;
revoke all on function public.waechter_stand() from public;
grant execute on function public.waechter_stand() to anon, authenticated;
