-- AirUP v31: client portals, and clients can no longer change studio data.
-- Run once in Supabase: SQL Editor › New query › paste all of this › Run. Safe to run again.

-- ============ 1. Client portal snapshots ============
-- The studio app publishes a client-safe snapshot of one project (progress, photos, documents,
-- invoices, changes waiting for the client). No internal costs or margins are ever in it.
create table if not exists public.portal_shares (
  token      text primary key check (length(token) >= 24),
  space_id   uuid not null references public.spaces on delete cascade,
  site_id    text not null,
  data       jsonb not null default '{}'::jsonb,
  revoked    boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.portal_shares enable row level security;

drop policy if exists "studio manages its portals" on public.portal_shares;
create policy "studio manages its portals" on public.portal_shares for all
  using (exists (select 1 from public.spaces s where s.id = space_id and (s.owner = auth.uid() or public.can_write(s.id))))
  with check (exists (select 1 from public.spaces s where s.id = space_id and (s.owner = auth.uid() or public.can_write(s.id))));

-- the client's browser has no account: it reads one snapshot by its secret link, nothing else
create or replace function public.portal_get(t text)
returns jsonb language sql stable security definer set search_path = public as $$
  select data || jsonb_build_object('updated_at', updated_at)
    from portal_shares where token = t and not revoked and length(t) >= 24;
$$;
revoke all on function public.portal_get(text) from public;
grant execute on function public.portal_get(text) to anon, authenticated;

-- ============ 2. What the client does in the portal ============
-- approvals of changes, "I have paid" notes and messages land here; the studio app applies them
create table if not exists public.portal_actions (
  id       bigint generated always as identity primary key,
  token    text not null,
  space_id uuid not null references public.spaces on delete cascade,
  site_id  text not null,
  kind     text not null,
  payload  jsonb not null default '{}'::jsonb,
  at       timestamptz not null default now(),
  seen     boolean not null default false
);
create index if not exists portal_actions_space on public.portal_actions (space_id, seen);
alter table public.portal_actions enable row level security;

drop policy if exists "studio reads portal actions" on public.portal_actions;
drop policy if exists "studio marks portal actions" on public.portal_actions;
create policy "studio reads portal actions" on public.portal_actions for select
  using (exists (select 1 from public.spaces s where s.id = space_id and (s.owner = auth.uid() or public.can_write(s.id))));
create policy "studio marks portal actions" on public.portal_actions for update
  using (exists (select 1 from public.spaces s where s.id = space_id and (s.owner = auth.uid() or public.can_write(s.id))));

create or replace function public.portal_act(t text, k text, p jsonb)
returns boolean language plpgsql security definer set search_path = public as $$
declare sh public.portal_shares;
begin
  if k not in ('approve', 'reject', 'paid', 'message', 'seen') then return false; end if;
  if p is null or length(p::text) > 4000 then return false; end if;
  select * into sh from public.portal_shares where token = t and not revoked;
  if not found then return false; end if;
  -- a link can send at most 40 actions an hour
  if (select count(*) from public.portal_actions where token = t and at > now() - interval '1 hour') >= 40 then return false; end if;
  insert into public.portal_actions (token, space_id, site_id, kind, payload) values (t, sh.space_id, sh.site_id, k, p);
  return true;
end $$;
revoke all on function public.portal_act(text, text, jsonb) from public;
grant execute on function public.portal_act(text, text, jsonb) to anon, authenticated;

-- ============ 3. Clients who are members can only post in the project conversation ============
-- Before this, any member (clients included) could overwrite the whole studio. Now a client's
-- save keeps everything as it was except the project conversation (feed).
create or replace function public.spaces_guard()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return new; end if;                 -- the SQL editor and server jobs
  if new.owner is distinct from old.owner then raise exception 'The owner of a studio cannot be changed here'; end if;
  if old.owner = auth.uid() or public.can_write(old.id) then return new; end if;
  new.state := old.state || jsonb_build_object('feed', coalesce(new.state -> 'feed', old.state -> 'feed', '{}'::jsonb));
  new.name := old.name;
  return new;
end $$;
drop trigger if exists spaces_guard on public.spaces;
create trigger spaces_guard before update on public.spaces for each row execute function public.spaces_guard();
