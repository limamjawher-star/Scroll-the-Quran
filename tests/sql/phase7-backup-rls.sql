-- Run only in an isolated PostgreSQL test database with the synthetic auth fixture.
set role authenticated;
select set_config('request.jwt.claim.sub','11111111-1111-4111-8111-111111111111',false);
select set_config('request.jwt.claims','{"is_anonymous":false}',false);
insert into public.ayati_private_backups(user_id,revision,payload) values
('11111111-1111-4111-8111-111111111111','aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','{"format":"ayati-backup-v1","snapshot":{"schemaVersion":2}}');
do $$begin
 if (select count(*) from public.ayati_private_backups)<>1 then raise exception 'Owner cannot read';end if;
 begin
  insert into public.ayati_private_backups(user_id,payload) values ('22222222-2222-4222-8222-222222222222','{"format":"ayati-backup-v1","snapshot":{"schemaVersion":2}}');
  raise exception 'Cross-user insert accepted';
 exception when insufficient_privilege then null;end;
 begin
  update public.ayati_private_backups set user_id='22222222-2222-4222-8222-222222222222';
  raise exception 'Owner reassignment accepted';
 exception when insufficient_privilege then null;end;
 begin
  update public.ayati_private_backups set payload='{}';
  raise exception 'Invalid payload accepted';
 exception when check_violation then null;end;
end$$;
update public.ayati_private_backups set revision='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb' where revision='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
do $$declare n integer;begin
 if (select revision from public.ayati_private_backups) <> 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'::uuid then raise exception 'Owner revision update failed';end if;
 update public.ayati_private_backups set payload='{"format":"ayati-backup-v1","snapshot":{"schemaVersion":2}}' where revision='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
 get diagnostics n=row_count;
 if n<>0 then raise exception 'Stale revision updated';end if;
end$$;
select set_config('request.jwt.claim.sub','22222222-2222-4222-8222-222222222222',false);
do $$declare n integer;begin
 if exists(select 1 from public.ayati_private_backups) then raise exception 'Cross-user read';end if;
 update public.ayati_private_backups set revision=gen_random_uuid();
 get diagnostics n=row_count;if n<>0 then raise exception 'Cross-user update';end if;
 delete from public.ayati_private_backups;
 get diagnostics n=row_count;if n<>0 then raise exception 'Cross-user delete';end if;
end$$;
insert into public.ayati_private_backups(user_id,payload) values ('22222222-2222-4222-8222-222222222222','{"format":"ayati-backup-v1","snapshot":{"schemaVersion":2}}');
select set_config('request.jwt.claims','{"is_anonymous":true}',false);
do $$begin
 if exists(select 1 from public.ayati_private_backups) then raise exception 'Anonymous account can read';end if;
end$$;
select set_config('request.jwt.claims','{"is_anonymous":false}',false);
delete from public.ayati_private_backups where user_id='22222222-2222-4222-8222-222222222222';
do $$begin
 if exists(select 1 from public.ayati_private_backups) then raise exception 'Own deletion failed';end if;
end$$;
reset role;
set role anon;
do $$begin
 begin
  perform count(*) from public.ayati_private_backups;
  raise exception 'Unauthenticated read accepted';
 exception when insufficient_privilege then null;end;
end$$;
reset role;
delete from auth.users where id='11111111-1111-4111-8111-111111111111';
do $$begin
 if exists(select 1 from public.ayati_private_backups) then raise exception 'Cascade deletion failed';end if;
end$$;
select 'PASS: ownership, anonymous denial, revision guard, payload constraint, deletion and cascade' as result;
