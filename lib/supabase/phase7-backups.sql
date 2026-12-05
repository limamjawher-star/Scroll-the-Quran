-- Phase 7A staging schema; apply only to a dedicated AYATI project after review.
-- Do not apply the older Phase 1 blueprint. No public or anonymous access.
begin;
create table public.ayati_private_backups (
  user_id uuid primary key references auth.users(id) on delete cascade,
  revision uuid not null default gen_random_uuid(),
  payload jsonb not null,
  updated_at timestamptz not null default now(),
  constraint ayati_backup_format check (
    jsonb_typeof(payload) = 'object'
    and payload->>'format' is not distinct from 'ayati-backup-v1'
    and jsonb_typeof(payload->'snapshot') is not distinct from 'object'
    and payload->'snapshot'->>'schemaVersion' is not distinct from '2'
    and octet_length(payload::text) <= 1048576
  )
);
alter table public.ayati_private_backups enable row level security;
alter table public.ayati_private_backups force row level security;
revoke all on public.ayati_private_backups from public, anon, authenticated;
grant select, delete on public.ayati_private_backups to authenticated;
grant insert (user_id, revision, payload), update (revision, payload) on public.ayati_private_backups to authenticated;
create policy ayati_backup_select on public.ayati_private_backups for select to authenticated
using ((select auth.uid()) = user_id and (select auth.jwt()->>'is_anonymous') is distinct from 'true');
create policy ayati_backup_insert on public.ayati_private_backups for insert to authenticated
with check ((select auth.uid()) = user_id and (select auth.jwt()->>'is_anonymous') is distinct from 'true');
create policy ayati_backup_update on public.ayati_private_backups for update to authenticated
using ((select auth.uid()) = user_id and (select auth.jwt()->>'is_anonymous') is distinct from 'true')
with check ((select auth.uid()) = user_id and (select auth.jwt()->>'is_anonymous') is distinct from 'true');
create policy ayati_backup_delete on public.ayati_private_backups for delete to authenticated
using ((select auth.uid()) = user_id and (select auth.jwt()->>'is_anonymous') is distinct from 'true');
create function public.ayati_backup_stamp() returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  new.updated_at := pg_catalog.now();
  return new;
end;
$$;
revoke all on function public.ayati_backup_stamp() from public, anon, authenticated;
create trigger ayati_backup_stamp before update on public.ayati_private_backups
for each row execute function public.ayati_backup_stamp();
commit;
