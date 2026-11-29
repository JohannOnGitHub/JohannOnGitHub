-- Ski Base feedback: users send messages (with up to 3 screenshots); only app admins read them.
create table if not exists public.app_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.app_admins enable row level security; -- no policies: not readable from the app

create or replace function public.is_app_admin() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.app_admins where user_id = (select auth.uid())) $$;
revoke all on function public.is_app_admin() from public, anon;
grant execute on function public.is_app_admin() to authenticated;

create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  email text,
  kind text not null check (kind in ('bug', 'idea', 'other')),
  message text not null check (length(message) between 1 and 5000),
  page text check (length(page) <= 200),
  device text check (length(device) <= 400),
  screenshots text[] not null default '{}' check (coalesce(array_length(screenshots, 1), 0) <= 3),
  status text not null default 'new' check (status in ('new', 'done')),
  created_at timestamptz not null default now()
);
create index if not exists feedback_created_idx on public.feedback (created_at desc);
create index if not exists feedback_user_idx on public.feedback (user_id);
alter table public.feedback enable row level security;
create policy "feedback: send own" on public.feedback for insert to authenticated
  with check ((select auth.uid()) = user_id and status = 'new');
create policy "feedback: read own or admin" on public.feedback for select to authenticated
  using ((select auth.uid()) = user_id or (select public.is_app_admin()));
create policy "feedback: admin updates" on public.feedback for update to authenticated
  using ((select public.is_app_admin())) with check ((select public.is_app_admin()));
create policy "feedback: admin deletes" on public.feedback for delete to authenticated
  using ((select public.is_app_admin()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ski-feedback', 'ski-feedback', false, 5000000, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
create policy "ski-feedback: upload own" on storage.objects for insert to authenticated
  with check (bucket_id = 'ski-feedback' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "ski-feedback: read own or admin" on storage.objects for select to authenticated
  using (bucket_id = 'ski-feedback' and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_app_admin())));
create policy "ski-feedback: admin deletes" on storage.objects for delete to authenticated
  using (bucket_id = 'ski-feedback' and (select public.is_app_admin()));
