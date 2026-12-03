-- Run only after the bootstrap and candidate schema in a disposable database.
\set ON_ERROR_STOP on
set role anon;
do $$ begin
 begin perform 1 from public.account_preferences; raise exception 'anonymous select unexpectedly allowed'; exception when insufficient_privilege then null; end;
 begin insert into public.account_preferences(snapshot) values ('{}'); raise exception 'anonymous insert unexpectedly allowed'; exception when insufficient_privilege then null; end;
end $$;
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',false);
do $$
declare
 s jsonb := '{"version":1,"appearance":{"theme":"dark","accent":"blue","motion":"system","density":"comfortable","language":"en"},"currency":"USD","favorites":["/tools/devex/"]}';
 r1 uuid; r2 uuid; n int;
begin
 insert into public.account_preferences(snapshot) values (s) returning revision into r1;
 if r1 is null then raise exception 'missing revision'; end if;
 if (select count(*) from public.account_preferences) <> 1 then raise exception 'owner read failed'; end if;
 begin insert into public.account_preferences(user_id,snapshot) values ('00000000-0000-4000-8000-000000000002',s); raise exception 'owner spoof allowed'; exception when insufficient_privilege then null; end;
 begin update public.account_preferences set revision=gen_random_uuid(); raise exception 'revision spoof allowed'; exception when insufficient_privilege then null; end;
 begin update public.account_preferences set snapshot=s||'{"token":"fake"}'; raise exception 'extra field allowed'; exception when check_violation then null; end;
 begin update public.account_preferences set snapshot=jsonb_set(s,'{favorites}','["/unknown/"]'); raise exception 'unknown tool allowed'; exception when check_violation then null; end;
 begin update public.account_preferences set snapshot=jsonb_set(s,'{favorites}','["/tools/devex/","/tools/devex/"]'); raise exception 'duplicate tool allowed'; exception when check_violation then null; end;
 begin update public.account_preferences set snapshot=jsonb_set(s,'{appearance,theme}','null'); raise exception 'invalid enum allowed'; exception when check_violation then null; end;
 begin update public.account_preferences set snapshot=jsonb_set(s,'{favorites}','{}'); raise exception 'invalid favorite type allowed'; exception when check_violation then null; end;
 update public.account_preferences set snapshot=jsonb_set(s,'{currency}','"EUR"') where revision=r1 returning revision into r2;
 if r2 is null or r2=r1 then raise exception 'revision did not change'; end if;
 update public.account_preferences set snapshot=s where revision=r1;
 get diagnostics n=row_count; if n<>0 then raise exception 'stale revision accepted'; end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',false);
do $$
declare s jsonb := '{"version":1,"appearance":{"theme":"light","accent":"teal","motion":"off","density":"compact","language":"uk"},"currency":"UAH","favorites":[]}'; n int;
begin
 if (select count(*) from public.account_preferences)<>0 then raise exception 'cross-account read allowed'; end if;
 update public.account_preferences set snapshot=s where user_id='00000000-0000-4000-8000-000000000001';
 get diagnostics n=row_count; if n<>0 then raise exception 'cross-account update allowed'; end if;
 delete from public.account_preferences where user_id='00000000-0000-4000-8000-000000000001';
 get diagnostics n=row_count; if n<>0 then raise exception 'cross-account delete allowed'; end if;
 insert into public.account_preferences(snapshot) values(s);
 if (select count(*) from public.account_preferences)<>1 then raise exception 'account isolation failed'; end if;
 delete from public.account_preferences;
 if (select count(*) from public.account_preferences)<>0 then raise exception 'owner deletion failed'; end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',false);
do $$ begin
 if (select snapshot->>'currency' from public.account_preferences)<>'EUR' then raise exception 'first account unexpectedly changed'; end if;
end $$;
reset role;
delete from auth.users where id='00000000-0000-4000-8000-000000000001';
do $$ begin if exists(select 1 from public.account_preferences) then raise exception 'account deletion cascade failed'; end if; end $$;
select 'PASS: anonymous access, ownership, validation, conditional updates, revisions and deletion' as result;
