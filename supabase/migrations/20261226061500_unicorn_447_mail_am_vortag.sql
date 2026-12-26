-- Erinnerung am Tag vor der Party (UNICORN-447, Auftrag von Felix, 26. Dezember): eine Mail an die Eltern, die feiern, mit
-- Link zu „Startklar“, damit Stimmen, Ton, GPS und Akku noch im WLAN geprüft sind. Einmal je Party und Partytag.
-- Nur mit eigenem Häkchen „Mail am Tag vor der Party“ (nie vorausgewählt), getrennt von der Mail nach der Party (UNICORN-254, LEG-3).
-- vortag_mail_seit = ob und seit wann es gesetzt ist (kommt beim Speichern der Party mit). In der Mail stehen keine Namen und
-- kein Tablet-Link mit Schlüssel. Rechtsgrundlage: Einwilligung (Datenschutz Abschnitt 2, „Mail am Tag vor der Party“).
alter table public.parties add column if not exists vortag_mail_seit timestamptz;
alter table public.parties add column if not exists vortag_erinnert_am timestamptz;
alter table public.parties add column if not exists vortag_abbestellt timestamptz;

create or replace function public.erinnerung_vor_party(nur uuid default null) returns integer
language plpgsql security definer set search_path = public as $$
declare
  schluessel text;
  r record;
  n int := 0;
  papier boolean;
  link text;
  tablet text;
  ab text;
  satz text;
  knopf text;
  zusatz text;
  morgen date := (now() at time zone 'Europe/Berlin')::date + 1;
begin
  select decrypted_secret into schluessel from vault.decrypted_secrets where name = 'brevo_api_key';
  if coalesce(btrim(schluessel), '') = '' then return 0; end if;
  for r in
    select p.id, p.thema, p.abmelde, p.party->>'material' as material, p.party->>'ort' as ort, u.email
    from public.parties p join auth.users u on u.id = p.owner
    where p.datum = morgen and p.vortag_erinnert_am is null and coalesce(u.email, '') <> ''
      and p.vortag_mail_seit is not null and p.vortag_abbestellt is null
      and (nur is null or p.id = nur)
    order by p.id
    limit 100   -- Brevo erlaubt 300 Mails am Tag, auch für Login-Codes und Wichtel-Mails
  loop
    begin
      -- Erst merken, dann schicken: lieber eine Mail zu wenig als zwei.
      update public.parties set vortag_erinnert_am = now() where id = r.id and vortag_erinnert_am is null;
      if not found then continue; end if;
      papier := coalesce(r.material, '') = 'papier';   -- „Auf Papier“ spielt ohne Tablet
      tablet := 'https://schatzweg.de/app/party.html?thema=' || r.thema
        || '&utm_source=mail&utm_medium=email&utm_campaign=erinnerung-vor-party';
      link := case when papier then tablet else 'https://schatzweg.de/app/bereit.html?thema=' || r.thema end;
      knopf := case when papier then 'Zur Party' else 'Tablet startklar machen' end;
      satz := case when papier
        then 'morgen ist eure Schatzsuche! Legt heute noch die gedruckten Blätter und das Material bereit. Was in welche Station kommt, steht in eurer Packliste.'
        else 'morgen ist eure Schatzsuche! Macht das Tablet heute noch startklar. Das dauert etwa fünf Minuten im WLAN: Stimmen herunterladen, Ton' || case when r.ort = 'drinnen' then '' else ', GPS' end || ' und Akku prüfen.' end;
      zusatz := 'Lest ihr diese Mail auf einem anderen Gerät als dem, auf dem die Kinder spielen? Dann schickt euch von der Party-Seite den Link fürs Tablet.';
      ab := 'https://schatzweg.de/app/abbestellen.html?p=' || r.abmelde;
      perform net.http_post(
        url := 'https://api.brevo.com/v3/smtp/email',
        body := jsonb_build_object(
          'sender', jsonb_build_object('name', 'Schatzweg', 'email', 'code@schatzweg.de'),
          'to', jsonb_build_array(jsonb_build_object('email', r.email, 'contactPixelTrackingConsent', false)),   -- nur anonym zählen (UNICORN-339)
          'subject', 'Morgen ist eure Schatzsuche',
          'textContent', 'Hallo,' || E'\n\n' || satz || E'\n\n'
            || knopf || ': ' || link || E'\n\n'
            || case when papier then '' else zusatz || E'\n' || 'Zur Party: ' || tablet || E'\n\n' end
            || 'Viel Spaß morgen!' || E'\n' || 'Schatzweg' || E'\n\n'
            || 'Diese Mail kommt nur einmal, weil ihr das Häkchen gesetzt habt.' || E'\n'
            || 'Keine Mails mehr: ' || ab,
          'htmlContent', '<div style="font-family:sans-serif;font-size:16px;line-height:1.5;max-width:520px">'
            || '<p>Hallo,</p><p>' || satz || '</p>'
            || '<p><a href="' || link || '" style="display:inline-block;background:#7b4bb7;color:#fff;padding:12px 18px;border-radius:10px;text-decoration:none">' || knopf || '</a></p>'
            || case when papier then '' else '<p>' || zusatz || ' <a href="' || tablet || '">Zur Party</a></p>' end
            || '<p>Viel Spaß morgen!<br>Schatzweg</p>'
            || '<p style="font-size:13px;color:#777">Diese Mail kommt nur einmal, weil ihr das Häkchen gesetzt habt. <a href="' || ab || '" style="color:#777">Keine Mails mehr</a></p></div>',
          'tags', jsonb_build_array('erinnerung-vor-party')),
        headers := jsonb_build_object('api-key', btrim(schluessel), 'Content-Type', 'application/json', 'accept', 'application/json'),
        timeout_milliseconds := 10000);
      n := n + 1;
    exception when others then
      null;   -- eine fehlerhafte Mail hält die anderen nicht auf
    end;
  end loop;
  return n;
end $$;
revoke all on function public.erinnerung_vor_party(uuid) from public, anon, authenticated;

-- „Keine Mails mehr“ gilt für beide Mails zur Party (vorher und nachher).
create or replace function public.party_abbestellen(t uuid) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  update public.parties set nachher_abbestellt = coalesce(nachher_abbestellt, now()), vortag_abbestellt = coalesce(vortag_abbestellt, now()) where abmelde = t;
  return found;
end $$;
revoke all on function public.party_abbestellen(uuid) from public;
grant execute on function public.party_abbestellen(uuid) to anon, authenticated;

-- Wer ein Häkchen selbst neu setzt (neuer Zeitpunkt), bekommt diese Mail wieder. Verschobene Party: am neuen Vortag kommt sie noch einmal.
create or replace function public.party_wieder_erinnern() returns trigger language plpgsql set search_path = public as $$
begin
  if new.nachher_mail_seit is not null and new.nachher_mail_seit is distinct from old.nachher_mail_seit then new.nachher_abbestellt := null; end if;
  if new.vortag_mail_seit is not null and new.vortag_mail_seit is distinct from old.vortag_mail_seit then new.vortag_abbestellt := null; end if;
  if new.datum is distinct from old.datum then new.vortag_erinnert_am := null; end if;
  return new;
end $$;

-- Täglich um 16:07 Uhr deutscher Zeit (15:07 UTC, Winterzeit; im Sommer 17:07 Uhr)
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'erinnerung-vor-party';
    perform cron.schedule('erinnerung-vor-party', '7 15 * * *', 'select public.erinnerung_vor_party()');
  end if;
end $$;
