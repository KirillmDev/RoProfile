-- Review-only deployment candidate. Tested on disposable PostgreSQL, not production.
begin;
create function public.valid_account_preferences(p jsonb) returns boolean
language sql immutable strict security invoker set search_path = ''
as $$
 select case when jsonb_typeof(p) <> 'object' then false
 when not (p ?& array['version','appearance','currency','favorites']) then false
 when p - array['version','appearance','currency','favorites'] <> '{}'::jsonb then false
 when p->'version' <> '1'::jsonb then false
 when jsonb_typeof(p->'appearance') <> 'object' then false
 when not ((p->'appearance') ?& array['theme','accent','motion','density','language']) then false
 when (p->'appearance') - array['theme','accent','motion','density','language'] <> '{}'::jsonb then false
 when jsonb_typeof(p->'favorites') <> 'array' then false
 else coalesce(
 octet_length(p::text) <= 8192
 and p->'appearance'->'theme' in ('"dark"'::jsonb,'"light"'::jsonb,'"system"'::jsonb)
 and p->'appearance'->'accent' in ('"blue"'::jsonb,'"violet"'::jsonb,'"teal"'::jsonb)
 and p->'appearance'->'motion' in ('"system"'::jsonb,'"on"'::jsonb,'"off"'::jsonb)
 and p->'appearance'->'density' in ('"comfortable"'::jsonb,'"compact"'::jsonb)
 and p->'appearance'->'language' in ('"en"'::jsonb,'"uk"'::jsonb,'"ru"'::jsonb)
 and jsonb_typeof(p->'currency')='string'
 and p->>'currency' = any(array['USD','EUR','UAH','GBP','PLN','CAD','AUD','JPY','CHF','CZK','SEK','NOK','DKK','BRL','INR','MXN','CNY','KRW','TRY','RON'])
 and jsonb_array_length(p->'favorites') <= 38
 and not exists(select 1 from jsonb_array_elements(p->'favorites') f(value)
   where jsonb_typeof(value)<>'string' or not ((value #>> '{}') = any(array['/explorer/profile/','/explorer/game/','/explorer/group/','/explorer/asset/','/explorer/limited/','/explorer/bundle/','/explorer/badge/','/explorer/gamepass/','/explorer/universe/','/tools/tax/','/tools/reversetax/','/tools/devex/','/tools/split/','/tools/revenue/','/tools/ugcprofit/','/studio/#json','/studio/#diff','/studio/#localization','/studio/#color','/studio/#uuid','/studio/#timestamp','/studio/#links','/studio/#luau','/trading/#history','/trading/#inventory','/trading/#compare','/trading/#trade','/trading/#resale','/trading/#watch','/trading/#journal','/playground/','/workspace/','/?tool=compare#lookup','/?tool=robux#lookup','/stats/','/commands/','/compare/','/api-docs/'])) )
 and (select count(distinct value) from jsonb_array_elements(p->'favorites') f(value))=jsonb_array_length(p->'favorites'), false) end
$$;
revoke all on function public.valid_account_preferences(jsonb) from public, anon;
grant execute on function public.valid_account_preferences(jsonb) to authenticated;
create table public.account_preferences (
 user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
 snapshot jsonb not null check (public.valid_account_preferences(snapshot)),
 revision uuid not null default gen_random_uuid(),
 updated_at timestamptz not null default clock_timestamp()
);
alter table public.account_preferences enable row level security;
revoke all on public.account_preferences from public, anon, authenticated;
grant select, delete on public.account_preferences to authenticated;
grant insert(snapshot), update(snapshot) on public.account_preferences to authenticated;
create policy preferences_read on public.account_preferences for select to authenticated using ((select auth.uid())=user_id);
create policy preferences_insert on public.account_preferences for insert to authenticated with check ((select auth.uid())=user_id);
create policy preferences_update on public.account_preferences for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy preferences_delete on public.account_preferences for delete to authenticated using ((select auth.uid())=user_id);
create function public.touch_account_preferences() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 new.revision := gen_random_uuid();
 new.updated_at := clock_timestamp();
 return new;
end
$$;
revoke all on function public.touch_account_preferences() from public, anon, authenticated;
create trigger account_preferences_revision before update on public.account_preferences for each row execute function public.touch_account_preferences();
commit;
