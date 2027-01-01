-- Teil-Erstattung (UNICORN-489): Summe aller Erstattungen eines Kaufs in Cent. Erstattet Felix nur einen Teil, bleibt der
-- Kauf bezahlt und freigeschaltet; hier steht, wie viel schon zurückging, damit Marketer jede Erstattung genau einmal bekommt.
alter table public.kaeufe add column if not exists erstattet_betrag integer not null default 0 check (erstattet_betrag >= 0);
