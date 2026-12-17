-- AirUP · Supabase schema
-- SQL Editor -> New query -> paste all of this -> Run. Safe to run more than once.
--
--   profiles       one row per signed-in person. This is your contact list.
--   spaces         one row per studio. `state` holds the whole app state as JSON.
--   space_members  who may open which space, and as what role.

-- ============ profiles ============
create table if not exists public.profiles (
  id         uuid primary key references auth.users on delete cascade,
  email      text,
  name       text,
  phone      text,
  city       text,
  studio     text,
  created_at timestamptz default now(),
  last_seen  timestamptz
);

alter table public.profiles enable row level security;

drop policy if exists "read own profile"   on public.profiles;
drop policy if exists "insert own profile" on public.profiles;
drop policy if exists "update own profile" on public.profiles;

create policy "read own profile"   on public.profiles for select using (auth.uid() = id);
create policy "insert own profile" on public.profiles for insert with check (auth.uid() = id);
create policy "update own profile" on public.profiles for update using (auth.uid() = id);

-- ============ spaces ============
create table if not exists public.spaces (
  id         uuid primary key default gen_random_uuid(),
  owner      uuid not null references auth.users on delete cascade,
  name       text,
  state      jsonb not null default '{}'::jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ============ space_members ============
-- Invites are addressed to an email before that person has an account, so
-- user_id stays null until they sign in and claim the row.
create table if not exists public.space_members (
  space_id   uuid not null references public.spaces on delete cascade,
  email      text not null,
  user_id    uuid references auth.users on delete set null,
  role       text not null default 'Site supervisor',
  invited_at timestamptz default now(),
  primary key (space_id, email)
);

-- security definer helpers: these read space_members without re-triggering its
-- own policies, which is what stops the two tables recursing into each other
create or replace function public.is_member(s uuid)
returns boolean language sql security definer set search_path = public as $$
  select exists (
    select 1 from space_members m where m.space_id = s and m.user_id = auth.uid()
  );
$$;

create or replace function public.can_write(s uuid)
returns boolean language sql security definer set search_path = public as $$
  select exists (
    select 1 from space_members m
    where m.space_id = s and m.user_id = auth.uid() and m.role <> 'Client'
  );
$$;

-- ============ policies: spaces ============
alter table public.spaces enable row level security;

drop policy if exists "members read space"   on public.spaces;
drop policy if exists "owner creates space"  on public.spaces;
drop policy if exists "writers update space" on public.spaces;

create policy "members read space"  on public.spaces for select using (owner = auth.uid() or public.is_member(id));
create policy "owner creates space" on public.spaces for insert with check (owner = auth.uid());

-- any member may write, including clients: posting in the project thread is
-- their one write. Who may add PEOPLE is restricted separately, below.
create policy "writers update space" on public.spaces for update using (owner = auth.uid() or public.is_member(id));

-- ============ policies: space_members ============
alter table public.space_members enable row level security;

drop policy if exists "read own membership" on public.space_members;
drop policy if exists "owner invites"       on public.space_members;
drop policy if exists "claim my invite"     on public.space_members;
drop policy if exists "owner removes"       on public.space_members;

create policy "read own membership" on public.space_members for select using (
  user_id = auth.uid()
  or lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  or exists (select 1 from public.spaces s where s.id = space_id and s.owner = auth.uid())
);

-- the owner, a co-founder or a PM can add a teammate; clients cannot
create policy "owner invites" on public.space_members for insert with check (
  exists (select 1 from public.spaces s where s.id = space_id and s.owner = auth.uid())
  or public.can_write(space_id)
);

-- lets an invited person attach their new account to the row addressed to them
create policy "claim my invite" on public.space_members for update using (
  lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  or exists (select 1 from public.spaces s where s.id = space_id and s.owner = auth.uid())
);

create policy "owner removes" on public.space_members for delete using (
  exists (select 1 from public.spaces s where s.id = space_id and s.owner = auth.uid())
);

-- ============ logins: who signed in, when, from where ============
-- Append-only. Insert-only from the app (no select policy), so only you read it.
create table if not exists public.logins (
  id        bigserial primary key,
  at        timestamptz default now(),
  user_id   uuid references auth.users on delete set null,
  email     text,
  name      text,
  avatar    text,
  provider  text,
  studio    text,
  referrer  text,
  page      text,
  language  text,
  platform  text,
  screen    text,
  tz        text,
  agent     text
);

create index if not exists logins_email_idx on public.logins (lower(email));
create index if not exists logins_at_idx    on public.logins (at desc);

alter table public.logins enable row level security;

drop policy if exists "signed in may add logins" on public.logins;
create policy "signed in may add logins" on public.logins for insert to authenticated with check (true);

-- ============ leads: your contact list ============
-- One row per person a registration brings in — the owner, each teammate and
-- the client — with the studio/firm name on every row. Insert-only from the
-- app: there is no select policy, so only you (dashboard / service role) read it.
create table if not exists public.leads (
  id            bigserial primary key,
  at            timestamptz default now(),
  user_id       uuid references auth.users on delete set null,
  kind          text,
  studio        text,
  name          text,
  email         text,
  phone         text,
  city          text,
  role          text,
  first_project text,
  plan          text,
  team_size     int,
  referrer      text,
  page          text
);

create index if not exists leads_email_idx  on public.leads (lower(email));
create index if not exists leads_studio_idx on public.leads (lower(studio));

alter table public.leads enable row level security;

drop policy if exists "signed in may add leads" on public.leads;
create policy "signed in may add leads" on public.leads for insert to authenticated with check (true);

-- ============ visits: every visit, screen and tap ============
-- Written straight from the page, logged in or not. Nobody can read it through
-- the app except the admin email below.
create table if not exists public.visits (
  id          bigserial primary key,
  at          timestamptz default now(),
  visitor     text,
  session     text,
  kind        text,      -- visit, screen, tap, action, signup, signin, checkout, leave
  name        text,
  screen      text,
  email       text,
  studio      text,
  role        text,
  data        jsonb,
  referrer    text,
  page        text,
  utm         text,
  device      text,
  platform    text,
  screen_size text,
  language    text,
  tz          text,
  agent       text
);
alter table public.visits add column if not exists ip text;
alter table public.visits add column if not exists country text;
alter table public.visits add column if not exists city text;
create index if not exists visits_at_idx      on public.visits (at desc);
create index if not exists visits_visitor_idx on public.visits (visitor);
create index if not exists visits_kind_idx    on public.visits (kind);

alter table public.visits enable row level security;
drop policy if exists "anyone may log visits" on public.visits;
create policy "anyone may log visits" on public.visits for insert to anon, authenticated with check (true);

-- >>> PUT YOUR OWN EMAIL HERE (the one you sign in to AirUP with) <<<
create or replace function public.is_admin()
returns boolean language sql stable as $$
  select lower(coalesce(auth.jwt() ->> 'email', '')) = any (array['you@gmail.com']);
$$;

drop policy if exists "admin reads visits"   on public.visits;
drop policy if exists "admin reads leads"    on public.leads;
drop policy if exists "admin reads logins"   on public.logins;
drop policy if exists "admin reads profiles" on public.profiles;
create policy "admin reads visits"   on public.visits   for select using (public.is_admin());
create policy "admin reads leads"    on public.leads    for select using (public.is_admin());
create policy "admin reads logins"   on public.logins   for select using (public.is_admin());
create policy "admin reads profiles" on public.profiles for select using (public.is_admin());

-- one row per visit, for reading in the Table Editor
create or replace view public.visitor_sessions with (security_invoker = true) as
  select session, visitor,
         min(at) as started, max(at) as last_seen,
         round(extract(epoch from max(at) - min(at)) / 60)::int as minutes,
         count(*) as events,
         max(email) as email, max(studio) as studio, max(device) as device, max(tz) as tz,
         max(ip) as ip, max(country) as country,
         max(referrer) filter (where kind = 'visit') as came_from,
         bool_or(kind = 'signup') as registered, bool_or(kind = 'checkout') as checkout, bool_or(kind = 'purchase') as bought
    from public.visits group by session, visitor;

-- ============ phone notifications ============
-- The database sends the alert, so no secret is ever in the web page.
-- ntfy (free): install the ntfy app, tap +, subscribe to the topic below.
-- Telegram (optional): fill telegram_token and telegram_chat as well.
create extension if not exists pg_net;

create table if not exists public.notify_settings (
  id             int primary key default 1,
  enabled        boolean default true,
  ntfy_topic     text,
  telegram_token text,
  telegram_chat  text,
  notify_kinds   text[] default array['visit', 'signup', 'signin', 'checkout', 'purchase']
);
alter table public.notify_settings enable row level security;   -- no policies: unreadable from the app

insert into public.notify_settings (id, ntfy_topic)
values (1, 'airup-ha63kyq4sqbbnf')
on conflict (id) do nothing;
update public.notify_settings set notify_kinds = array['visit', 'signup', 'signin', 'checkout', 'purchase'] where id = 1;

create or replace function public.notify_visit()
returns trigger language plpgsql security definer set search_path = public, extensions as $$
declare
  cfg   record;
  n     int;
  who   text;
  title text;
  body  text;
begin
  select * into cfg from notify_settings where id = 1;
  if cfg is null or not cfg.enabled or not (new.kind = any (cfg.notify_kinds)) then return new; end if;

  who := coalesce(nullif(new.email, ''), nullif(new.studio, ''), 'Visitor ' || right(coalesce(new.visitor, ''), 5));
  if new.kind = 'visit' then
    select count(*) into n from visits where visitor = new.visitor and kind = 'visit';
    title := case when n > 1 then 'Returning visitor (' || n || ' visits)' else 'New visitor on AirUP' end;
  elsif new.kind = 'signup'   then title := 'New registration';
  elsif new.kind = 'signin'   then title := 'Signed in';
  elsif new.kind = 'checkout' then title := 'Checkout started';
  elsif new.kind = 'purchase' then title := 'Book sold';
  else title := initcap(new.kind);
  end if;

  body := who || E'\n' || coalesce(new.name, '') ||
          E'\n' || coalesce(new.device, '') || ' · ' || coalesce(nullif(new.country, ''), new.tz, '') ||
          case when new.kind = 'visit' then E'\nFrom: ' || coalesce(new.referrer, 'direct') else '' end ||
          case when coalesce(new.utm, '') <> '' then E'\n' || new.utm else '' end ||
          E'\nScreen: ' || coalesce(new.screen, '');

  if coalesce(cfg.ntfy_topic, '') <> '' then
    perform net.http_post(
      url  := 'https://ntfy.sh',
      body := jsonb_build_object('topic', cfg.ntfy_topic, 'title', title, 'message', body,
                                 'tags', jsonb_build_array(case when new.kind = 'visit' then 'eyes' else 'bell' end),
                                 'click', 'https://airup.space')
    );
  end if;
  if coalesce(cfg.telegram_token, '') <> '' and coalesce(cfg.telegram_chat, '') <> '' then
    perform net.http_post(
      url  := 'https://api.telegram.org/bot' || cfg.telegram_token || '/sendMessage',
      body := jsonb_build_object('chat_id', cfg.telegram_chat, 'text', title || E'\n' || body)
    );
  end if;
  return new;
exception when others then
  return new;   -- a failed alert must never block the visit being saved
end;
$$;

-- IP and country come from the request itself, so the page never has to ask for them
create or replace function public.visits_stamp()
returns trigger language plpgsql security definer set search_path = public as $$
declare h json;
begin
  begin h := current_setting('request.headers', true)::json; exception when others then h := null; end;
  if h is not null then
    new.ip      := split_part(coalesce(h ->> 'x-forwarded-for', h ->> 'x-real-ip', ''), ',', 1);
    new.country := coalesce(h ->> 'cf-ipcountry', new.country);
    new.city    := coalesce(h ->> 'cf-ipcity', new.city);
  end if;
  return new;
end;
$$;
drop trigger if exists visits_stamp on public.visits;
create trigger visits_stamp before insert on public.visits
  for each row execute function public.visits_stamp();

drop trigger if exists visits_notify on public.visits;
create trigger visits_notify after insert on public.visits
  for each row execute function public.notify_visit();

-- ============ your contact list ============
--   select at, kind, studio, name, email, phone, city, role
--     from leads order by at desc;
--
--   -- de-duplicated mailing list, one row per address:
--   select distinct on (lower(email)) email, name, studio, phone, city, at
--     from leads where email is not null and email <> ''
--     order by lower(email), at desc;
--
--   -- every visit, newest first, with what they did:
--   select * from visitor_sessions order by started desc;
--   select at, kind, name, screen, email, device from visits where session = 'PASTE' order by at;
--
--   -- pause / resume phone alerts:
--   update notify_settings set enabled = false where id = 1;
--
--   -- every sign-in, newest first:
--   select at, email, name, provider, studio, platform, referrer
--     from logins order by at desc;
--
--   -- one row per person, with how often and how recently they come back:
--   select lower(email) as email, max(name) as name, count(*) as sign_ins,
--          min(at) as first_seen, max(at) as last_seen
--     from logins group by lower(email) order by last_seen desc;
--
--   -- everyone who has actually signed in:
--   select created_at, name, email, phone, city, studio
--     from profiles order by created_at desc;


-- ============ book access: verified purchases unlock books in the app ============
-- Only the Razorpay webhook (Edge Function, service role) can write purchases.
-- Each signed-in person can read their own; book files and text follow from that.
create table if not exists public.purchases (
  id         bigserial primary key,
  at         timestamptz default now(),
  payment_id text unique,
  email      text,
  contact    text,
  product    text,
  bundle     text,
  amount     numeric,
  source     text default 'razorpay'
);
create index if not exists purchases_email_idx on public.purchases (lower(email));
alter table public.purchases enable row level security;
drop policy if exists "buyer reads own purchases" on public.purchases;
create policy "buyer reads own purchases" on public.purchases for select using (
  lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')) or public.is_admin()
);

create or replace function public.owns_product(p text)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_admin() or exists (
    select 1 from purchases x where x.product = p and lower(x.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

-- the three manuals: Google Drive file ids, handed out only to buyers
create table if not exists public.book_files (
  product  text primary key,
  title    text,
  drive_id text
);
alter table public.book_files enable row level security;
drop policy if exists "buyers read their files" on public.book_files;
create policy "buyers read their files" on public.book_files for select using (public.owns_product(product));
insert into public.book_files (product, title, drive_id) values
  ('exsys',    'The Execution System', '1qlEAX7X3SmVQ_FGJhMv_I4Lywyz1RGuJ'),
  ('salespsy', 'The Sales Psychology', '1yMWBoeyeDQ248HxBye9i4E62MMdTLJC8'),
  ('scaling',  'The Scaling Systems',  '13z0BhPgDIUxMxZmtBCVVn6CfTPGp2KUO')
on conflict (product) do update set title = excluded.title, drive_id = excluded.drive_id;

-- the eight field guides: chapter text (loaded by books-content.sql)
create table if not exists public.book_content (
  product text,
  idx     int,
  body    jsonb,
  primary key (product, idx)
);
alter table public.book_content enable row level security;
drop policy if exists "buyers read their chapters" on public.book_content;
create policy "buyers read their chapters" on public.book_content for select using (public.owns_product(product));

--   -- grant a book by hand (a customer paid with a different email):
--   insert into purchases (payment_id, email, product, source) values ('manual-1', 'buyer@gmail.com', 'exsys', 'manual');
--   -- see sales:
--   select at, email, product, bundle, amount from purchases order by at desc;

-- ============ live team sync + shared site photos (Dec 2026) ============
-- Realtime: a save by one teammate reaches the others within a second.
alter publication supabase_realtime add table public.spaces;

-- Site photos and file previews: one private bucket, folders named by space id.
insert into storage.buckets (id, name, public) values ('airup-media', 'airup-media', false)
on conflict (id) do nothing;

drop policy if exists "space media read"   on storage.objects;
drop policy if exists "space media write"  on storage.objects;
drop policy if exists "space media delete" on storage.objects;
create policy "space media read" on storage.objects for select to authenticated
  using (bucket_id = 'airup-media' and public.is_member(((storage.foldername(name))[1])::uuid));
create policy "space media write" on storage.objects for insert to authenticated
  with check (bucket_id = 'airup-media' and public.is_member(((storage.foldername(name))[1])::uuid));
create policy "space media delete" on storage.objects for delete to authenticated
  using (bucket_id = 'airup-media' and public.is_member(((storage.foldername(name))[1])::uuid));
