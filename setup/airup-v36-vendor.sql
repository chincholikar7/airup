-- AirUP v36: vendors (modular panel factories, carpenters, glass, stone ...) work inside AirUP.
-- Run once in Supabase: SQL Editor › New query › paste all of this › Run. Safe to run again.
-- Needs airup-v31-portal.sql (client portals) to have been run first.
--
--   1. A vendor signs in to AirUP with Google. The studio adds the vendor's email; the studio app
--      publishes a vendor-safe page for that email to portal_shares (data.kind = 'vendor'). It holds only
--      the projects shared with that vendor: drawings and specs the studio ticked, approvals, chat, steps
--      and the vendor's own payments. A vendor is never a studio member, because members receive the
--      whole studio (money, quotes, every client).
--   2. A private link without sign-in is an extra, off unless the studio turns it on (link_on).
--   3. What the vendor does arrives through portal_act with vendor-only kinds and lands in its own table,
--      vendor_actions. Client links keep their own kinds, table and limits exactly as before.
--   4. Storage: a vendor reads and adds files only in its own folder <space id>/vp/<token>/ of the
--      private airup-media bucket.

alter table public.portal_shares add column if not exists email   text;
alter table public.portal_shares add column if not exists link_on boolean not null default false;
create index if not exists portal_shares_email on public.portal_shares (lower(email));

-- may this caller use this vendor page: signed in with the invited (and confirmed) email, or the link is on
create or replace function public.vendor_ok(s public.portal_shares)
returns boolean language sql stable security definer set search_path = public as $$
  select not s.revoked and coalesce(s.data ->> 'kind', '') = 'vendor' and length(s.token) >= 24 and (
    s.link_on or (auth.uid() is not null and coalesce(s.email, '') <> '' and exists (
      select 1 from auth.users u where u.id = auth.uid() and u.email_confirmed_at is not null and lower(u.email) = lower(s.email))));
$$;
revoke all on function public.vendor_ok(public.portal_shares) from public, anon, authenticated;

-- ============ 1. Reading ============
-- client links as before; a vendor page only for its vendor
create or replace function public.portal_get(t text)
returns jsonb language sql stable security definer set search_path = public as $$
  select s.data || jsonb_build_object('updated_at', s.updated_at)
    from portal_shares s where s.token = t and not s.revoked and length(t) >= 24
     and (coalesce(s.data ->> 'kind', '') <> 'vendor' or public.vendor_ok(s));
$$;
revoke all on function public.portal_get(text) from public;
grant execute on function public.portal_get(text) to anon, authenticated;

-- every vendor page addressed to the signed-in email, from every studio that works with this vendor
create or replace function public.vendor_mine()
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('token', s.token, 'data', s.data || jsonb_build_object('updated_at', s.updated_at)) order by s.updated_at desc), '[]'::jsonb)
    from portal_shares s join auth.users u on u.id = auth.uid()
   where lower(s.email) = lower(u.email) and u.email_confirmed_at is not null and public.vendor_ok(s);
$$;
revoke all on function public.vendor_mine() from public, anon;
grant execute on function public.vendor_mine() to authenticated;

-- ============ 2. Acting ============
-- kept apart from portal_actions, so an app version that does not know vendors can never pick these up and drop them
create table if not exists public.vendor_actions (
  id       bigint generated always as identity primary key,
  token    text not null,
  space_id uuid not null references public.spaces on delete cascade,
  site_id  text not null,
  kind     text not null,
  payload  jsonb not null default '{}'::jsonb,
  at       timestamptz not null default now(),
  seen     boolean not null default false
);
create index if not exists vendor_actions_space on public.vendor_actions (space_id, seen, id);
create index if not exists vendor_actions_token on public.vendor_actions (token, id);
-- every action carries its own id (x), so one sent again after a lost connection is stored once
create unique index if not exists vendor_actions_once on public.vendor_actions (token, (payload ->> 'x')) where (payload ->> 'x') is not null;
alter table public.vendor_actions enable row level security;
revoke all on public.vendor_actions from anon, authenticated;
grant select on public.vendor_actions to authenticated;
grant update (seen) on public.vendor_actions to authenticated;   -- tick off, never rewrite
drop policy if exists "studio reads vendor actions" on public.vendor_actions;
drop policy if exists "studio marks vendor actions" on public.vendor_actions;
create policy "studio reads vendor actions" on public.vendor_actions for select
  using (exists (select 1 from public.spaces s where s.id = space_id and (s.owner = auth.uid() or public.can_write(s.id))));
create policy "studio marks vendor actions" on public.vendor_actions for update
  using (exists (select 1 from public.spaces s where s.id = space_id and (s.owner = auth.uid() or public.can_write(s.id))));

create or replace function public.portal_act(t text, k text, p jsonb)
returns boolean language plpgsql security definer set search_path = public as $$
declare sh public.portal_shares;
begin
  if p is null then return false; end if;
  select * into sh from public.portal_shares where token = t and not revoked and length(t) >= 24;
  if not found then return false; end if;
  if coalesce(sh.data ->> 'kind', '') = 'vendor' then
    if not public.vendor_ok(sh) then return false; end if;
    if k not in ('v_msg', 'v_file', 'v_decide', 'v_seen', 'v_step', 'v_date', 'v_pay') then return false; end if;
    if length(p::text) > 6000 then return false; end if;
    -- a vendor: at most 240 actions an hour
    if (select count(*) from public.vendor_actions where token = t and at > now() - interval '1 hour') >= 240 then return false; end if;
    insert into public.vendor_actions (token, space_id, site_id, kind, payload) values (t, sh.space_id, sh.site_id, k, p) on conflict do nothing;
    return true;
  end if;
  if k not in ('approve', 'reject', 'paid', 'message', 'seen') then return false; end if;
  if length(p::text) > 4000 then return false; end if;
  -- a client link: at most 40 actions an hour
  if (select count(*) from public.portal_actions where token = t and at > now() - interval '1 hour') >= 40 then return false; end if;
  insert into public.portal_actions (token, space_id, site_id, kind, payload) values (t, sh.space_id, sh.site_id, k, p);
  return true;
end $$;
revoke all on function public.portal_act(text, text, jsonb) from public;
grant execute on function public.portal_act(text, text, jsonb) to anon, authenticated;

-- a vendor reads back its own recent actions, so a message never seems lost while the studio app is closed
create or replace function public.vendor_feed(t text, after bigint default 0)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'kind', a.kind, 'payload', a.payload, 'at', a.at, 'seen', a.seen) order by a.id), '[]'::jsonb)
    from (select x.* from public.vendor_actions x
           where x.token = t and x.id > coalesce(after, 0) and x.at > now() - interval '14 days'
             and exists (select 1 from public.portal_shares s where s.token = t and public.vendor_ok(s))
           order by x.id desc limit 300) a;
$$;
revoke all on function public.vendor_feed(text, bigint) from public;
grant execute on function public.vendor_feed(text, bigint) to anon, authenticated;

-- ============ 3. Files ============
create or replace function public.vendor_folder_ok(sp text, t text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.portal_shares s where s.token = t and s.space_id::text = sp and public.vendor_ok(s));
$$;
revoke all on function public.vendor_folder_ok(text, text) from public;
grant execute on function public.vendor_folder_ok(text, text) to anon, authenticated;

drop policy if exists "vendor link reads its folder" on storage.objects;
drop policy if exists "vendor link adds to its folder" on storage.objects;
drop policy if exists "vendor reads its folder" on storage.objects;
drop policy if exists "vendor adds to its folder" on storage.objects;
create policy "vendor reads its folder" on storage.objects for select to anon, authenticated
  using (bucket_id = 'airup-media' and (storage.foldername(name))[2] = 'vp'
         and public.vendor_folder_ok((storage.foldername(name))[1], (storage.foldername(name))[3]));
create policy "vendor adds to its folder" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'airup-media' and (storage.foldername(name))[2] = 'vp'
              and public.vendor_folder_ok((storage.foldername(name))[1], (storage.foldername(name))[3]));

-- the app's REST layer picks up the new columns and functions at once
notify pgrst, 'reload schema';
