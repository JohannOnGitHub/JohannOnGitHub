-- Ski Base (website): each signed-in user's records, private by row-level security,
-- and a private photo bucket with one folder per user. Applied to the project via MCP.
create table if not exists public.ski_records (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  collection text not null check (collection in ('profile','resorts','gear','clothing','days','trips')),
  id text not null check (length(id) between 1 and 120),
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, collection, id)
);
alter table public.ski_records enable row level security;
create policy "ski_records: read own" on public.ski_records for select to authenticated using ((select auth.uid()) = user_id);
create policy "ski_records: insert own" on public.ski_records for insert to authenticated with check ((select auth.uid()) = user_id and pg_column_size(data) < 200000);
create policy "ski_records: update own" on public.ski_records for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id and pg_column_size(data) < 200000);
create policy "ski_records: delete own" on public.ski_records for delete to authenticated using ((select auth.uid()) = user_id);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ski-photos', 'ski-photos', false, 2000000, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
create policy "ski-photos: read own" on storage.objects for select to authenticated
  using (bucket_id = 'ski-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "ski-photos: upload own" on storage.objects for insert to authenticated
  with check (bucket_id = 'ski-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "ski-photos: delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'ski-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
