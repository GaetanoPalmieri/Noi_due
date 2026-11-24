-- Noi Due 1.51.0 — spazio online per le foto (prodotti delle liste e, dalla 1.51, scontrini dei movimenti).
-- SERVE SOLO SE in Supabase › Storage NON c'è già un bucket chiamato "foto".
-- (Dalla 1.11 le foto dei prodotti usano già quel bucket: se le foto dei prodotti compaiono anche sull'altro telefono,
--  il bucket c'è e questo file NON va eseguito.)
-- Senza bucket l'app funziona lo stesso: lo scontrino resta solo sul telefono che l'ha fotografato.
-- Da incollare in Supabase › SQL Editor › New query › Run. Se lo esegui due volte non succede nulla.

-- 1) Il bucket, privato (le foto si leggono solo con l'accesso fatto nell'app)
insert into storage.buckets (id, name, public)
values ('foto', 'foto', false)
on conflict (id) do nothing;

-- 2) Regole: ognuno legge e scrive solo nella cartella della sua coppia (coppia/<id della coppia>/...)
do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'noidue foto: leggere') then
    create policy "noidue foto: leggere" on storage.objects for select to authenticated
      using (bucket_id = 'foto' and (storage.foldername(name))[1] = 'coppia'
             and (storage.foldername(name))[2] in (select couple_id::text from public.couple_members where user_id = auth.uid()));
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'noidue foto: caricare') then
    create policy "noidue foto: caricare" on storage.objects for insert to authenticated
      with check (bucket_id = 'foto' and (storage.foldername(name))[1] = 'coppia'
                  and (storage.foldername(name))[2] in (select couple_id::text from public.couple_members where user_id = auth.uid()));
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'noidue foto: sostituire') then
    create policy "noidue foto: sostituire" on storage.objects for update to authenticated
      using (bucket_id = 'foto' and (storage.foldername(name))[1] = 'coppia'
             and (storage.foldername(name))[2] in (select couple_id::text from public.couple_members where user_id = auth.uid()));
  end if;
end $$;

-- Per controllare: select id, public from storage.buckets where id = 'foto';
