-- Noi Due 1.51.0 — notifiche: budget superato (F6), preavviso spese fisse (F7), trigger più leggero (T9).
-- Da incollare in Supabase › SQL Editor › New query › Run (una volta sola; se lo esegui due volte non succede nulla).
-- PRIMA ripubblica la funzione notify-noidue con il file supabase/functions/notify-noidue/index.ts della 1.51.0
-- (vedi note_noidue/NOTE_1.51.0.txt). Non serve incollare nessuna password: la prende dal trigger già installato.
-- L'ordine non è pericoloso: la funzione nuova funziona anche con il trigger vecchio, e il trigger nuovo anche con
-- la funzione vecchia (manda gli stessi campi, solo meno dati).

-- 1) Interruttori per telefono (accesi di default) e "ultimo invio" del preavviso delle spese fisse
alter table public.push_subscriptions add column if not exists budget_alert boolean default true;
alter table public.push_subscriptions add column if not exists fixed_remind boolean default true;
alter table public.push_subscriptions add column if not exists last_fixed_sent text;

-- 2) T9 — Trigger più leggero.
--    Prima a ogni salvataggio il trigger mandava alla funzione TUTTI i dati della coppia due volte (prima e dopo), anche
--    quando cambiavano solo cose che non danno notifiche (preferiti, storico, data di salvataggio...).
--    Ora:
--      - se non sono cambiati né i movimenti né le liste, non manda niente;
--      - manda solo le parti che servono alle notifiche: coppia, conti, gruppi, categorie, i movimenti solo se sono
--        cambiati, le liste solo se sono cambiate (articoli + ultimi 80 acquisti e cose fatte, non tutto lo storico).
create or replace function public.noidue_tail(a jsonb, n int) returns jsonb
language sql immutable as $$
  select case when a is null or jsonb_typeof(a) <> 'array' then '[]'::jsonb
    else coalesce((select jsonb_agg(e order by i) from jsonb_array_elements(a) with ordinality t(e, i)
                   where i > jsonb_array_length(a) - n), '[]'::jsonb) end
$$;

create or replace function public.noidue_slim(d jsonb, with_tx boolean, with_lists boolean) returns jsonb
language sql immutable as $$
  select case when d is null then null else
    jsonb_build_object('couple', d->'couple', 'accounts', d->'accounts', 'groups', d->'groups', 'categories', d->'categories')
    || case when with_tx then jsonb_build_object('transactions', coalesce(d->'transactions', '[]'::jsonb)) else '{}'::jsonb end
    || case when with_lists then jsonb_build_object('lists', coalesce((
         select jsonb_agg(jsonb_build_object(
           'id', l->'id', 'name', l->'name', 'kind', l->'kind',
           'items', coalesce(l->'items', '[]'::jsonb),
           'purchases', public.noidue_tail(l->'purchases', 80),
           'doneLog', public.noidue_tail(l->'doneLog', 80)))
         from jsonb_array_elements(case when jsonb_typeof(d->'lists') = 'array' then d->'lists' else '[]'::jsonb end) l
       ), '[]'::jsonb)) else '{}'::jsonb end
  end
$$;

do $$
declare segreto text;
begin
  select substring(prosrc from '"x-noidue-secret":"([^"]+)"') into segreto
  from pg_proc where proname = 'noidue_notify_change';
  if segreto is null then
    raise exception 'Non trovo la password: le notifiche di Noi Due non sono installate (passo 2 della guida)';
  end if;

  execute format($f$
create or replace function public.noidue_notify_change() returns trigger as $body$
declare tx_changed boolean; lists_changed boolean;
begin
  if new.data is not distinct from old.data then return new; end if;
  tx_changed    := (old.data->'transactions') is distinct from (new.data->'transactions');
  lists_changed := (old.data->'lists') is distinct from (new.data->'lists');
  if not tx_changed and not lists_changed then return new; end if;
  perform net.http_post(
    url     := 'https://thdlzqhqdktbkpnplxdm.supabase.co/functions/v1/notify-noidue',
    headers := %L::jsonb,
    body    := jsonb_build_object('couple_id', new.couple_id, 'editor', new.updated_by_person, 'slim', true,
                 'old', public.noidue_slim(old.data, tx_changed, lists_changed),
                 'new', public.noidue_slim(new.data, tx_changed, lists_changed))
  );
  return new;
end;
$body$ language plpgsql security definer set search_path = public, extensions;
$f$, '{"Content-Type":"application/json","x-noidue-secret":"' || segreto || '"}');
end $$;

-- Il trigger (noidue_data_notify) resta quello di prima: usa la funzione appena aggiornata.
-- Per controllare che parta: fai una modifica nell'app, poi
--   select status_code, created from net._http_response order by created desc limit 5;
-- (200 = la funzione ha risposto).
--
-- PER TORNARE INDIETRO (trigger di prima, con tutti i dati): riesegui supabase/notifiche.sql dopo aver rimesso la
-- password al posto di INCOLLA_QUI_NOIDUE_TRIGGER_SECRET, oppure esegui questo:
--   do $$ declare s text; begin
--     select substring(prosrc from '"x-noidue-secret":"([^"]+)"') into s from pg_proc where proname='noidue_notify_change';
--     execute format($f$ create or replace function public.noidue_notify_change() returns trigger as $b$
--       begin if (new.data is distinct from old.data) then perform net.http_post(
--         url := 'https://thdlzqhqdktbkpnplxdm.supabase.co/functions/v1/notify-noidue', headers := %L::jsonb,
--         body := jsonb_build_object('couple_id', new.couple_id, 'editor', new.updated_by_person, 'old', old.data, 'new', new.data));
--       end if; return new; end; $b$ language plpgsql security definer set search_path = public, extensions; $f$,
--       '{"Content-Type":"application/json","x-noidue-secret":"' || s || '"}');
--   end $$;
