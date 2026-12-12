-- Exact normalized photo content is one source per uploader. Existing IDs stay intact.
alter table public.images add column if not exists source_hash text
  check (source_hash is null or source_hash ~ '^[a-f0-9]{64}$');
create unique index if not exists images_owner_source_hash
  on public.images (user_id, source_hash) where source_hash is not null;
grant insert (source_hash) on public.images to authenticated;
-- Keep image URLs, ownership and source identity immutable to ordinary users.
grant update (description) on public.images to authenticated;
create policy "Uploaders update own image descriptions"
  on public.images for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
