-- AirUP v37: everyone on the team sees only their own work, and the database makes sure of it.
-- Run once in Supabase: SQL Editor › New query › paste all of this › Run. Safe to run again.
-- Needs airup-v31-portal.sql and airup-v36-vendor.sql to have been run first.
--
--   Owner, co-founder   everything, exactly as before
--   Sales               quotations and rate card, plus the projects of their own clients
--   Everyone else       only the projects the owner assigned them to. Never quotations, the rate card,
--                       contract values, client invoices or client payments
--   HR                  people, attendance, leave and pay. No projects, no money
--
--   How: the studio's record (spaces.state) can be opened directly only by the owner and co-founders. Every other
--   member asks space_get(), which returns the part that belongs to them, and saves through space_put(), which
--   changes only that part and keeps everything else as it is. Personal notes and profile move to a private row.

-- ============ who is asking ============
-- O owner or co-founder, S sales, P project manager, D designer, U site supervisor, R procurement, H HR, C client
create or replace function public.role_letter(r text)
returns text language sql immutable as $$
  select case when x in ('owner', 'co-founder', 'cofounder') then 'O' when x like 'client%' then 'C' when x like 'sales%' then 'S' when x = 'hr' or x like 'hr %' or x like 'human %' then 'H'
    when x like '%project manager%' then 'P' when x like '%designer%' or x like '%architect%' then 'D' when x like 'procure%' or x like 'purchase%' then 'R' else 'U' end from (select lower(trim(coalesce(r, ''))) x) q;
$$;
create or replace function public.member_letter(sp uuid)
returns text language sql stable security definer set search_path = public as $$
  select case when exists (select 1 from spaces s where s.id = sp and s.owner = auth.uid()) then 'O' else (
    select public.role_letter(m.role) from space_members m where m.space_id = sp and m.user_id = auth.uid() limit 1) end;
$$;
revoke all on function public.member_letter(uuid) from public, anon;
grant execute on function public.member_letter(uuid) to authenticated;

create or replace function public.jarr(v jsonb) returns jsonb language sql immutable as $$ select case when jsonb_typeof(v) = 'array' then v else '[]'::jsonb end $$;
create or replace function public.jobj(v jsonb) returns jsonb language sql immutable as $$ select case when jsonb_typeof(v) = 'object' then v else '{}'::jsonb end $$;

-- the person this account is in the studio's team list
create or replace function public.member_key(st jsonb, letter text)
returns text language sql stable security definer set search_path = public as $$
  select coalesce((select p ->> 'key' from jsonb_array_elements(jarr(st -> 'extraPeople')) p, auth.users u
                    where u.id = auth.uid() and lower(p ->> 'email') = lower(u.email) and coalesce(jobj(st -> 'removed') ->> (p ->> 'key'), 'false') <> 'true' limit 1),
                  (select 'p' || (i ->> 'id') from jsonb_array_elements(jarr(st -> 'invites')) i, auth.users u where u.id = auth.uid() and lower(i ->> 'email') = lower(u.email) and coalesce(i ->> 'id', '') <> '' limit 1),
                  case letter when 'P' then 'as' when 'D' then 'sn' when 'H' then 'hr' when 'R' then 'dg' when 'U' then 'vk' when 'S' then 'sl' else '-' end);
$$;
revoke all on function public.member_key(jsonb, text) from public, anon, authenticated;

-- the projects this person may open: assigned to them, or (sales) started from a quotation of theirs, or (client) their own
create or replace function public.member_sites(st jsonb, letter text, me text)
returns text[] language sql immutable as $$
  select coalesce(array_agg(distinct x.sid), '{}') from (
    select t.key as sid from jsonb_each(jobj(st -> 'projTeam')) t where letter not in ('H', 'C') and jsonb_typeof(t.value -> me) = 'object' and coalesce(t.value -> me ->> 'off', '') = ''
    union all select q ->> 'siteId' from jsonb_array_elements(jarr(st -> 'quotes')) q where letter = 'S' and q ->> 'salesBy' = me and coalesce(q ->> 'siteId', '') <> ''
    union all select c.value from jsonb_each_text(jobj(st -> 'clientOf')) c where letter = 'C' and c.key = me
  ) x where x.sid is not null and coalesce(jobj(st -> 'killedSites') ->> x.sid, 'false') <> 'true';
$$;

-- ============ what each part of the record is, who reads it (r) and who changes it (w) ============
--   open  the whole value        site  one entry per project     task  one entry per task     rec   records that name their project
--   list  a list of such records room  a vendor's room           who   records that name a person   self  one entry per person   day  a day, then people
--   desk  the contracts desk: contractors and settings, plus the sites and contracts of the person's own projects
--   hide: fields taken out for these roles (and put back untouched when they save). "~ar" goes only while it still equals
--         "br", the rate copied from the quotation: a buying rate somebody has typed is not a secret
create or replace function public.access_rules()
returns table (k text, kind text, r text, w text, hide jsonb) language sql immutable as $$
  values
  ('quotes', 'open', 'S', 'S', null::jsonb), ('quoteDel', 'open', 'S', 'S', null), ('quoteGone', 'open', 'S', 'S', null), ('rateCard', 'open', 'S', 'S', null),
  ('quoteFmt', 'open', 'SPDURHC', 'S', null), ('brand', 'open', 'SPDURHC', '', null), ('bizInfo', 'open', 'SPR', '', '{"PR": ["bank", "acct", "ifsc", "upi"]}'),
  ('spaceName', 'open', 'SPDURHC', '', null), ('ownerName', 'open', 'SPDURHC', '', null), ('spaceReady', 'open', 'SPDURHC', '', null), ('seeded', 'open', 'SPDURHC', '', null),
  ('tier', 'open', 'SPDURHC', '', null), ('plans', 'open', 'SPDURHC', '', null), ('domain', 'open', 'SPDURHC', '', null), ('killedSites', 'site', 'SPDURC', '', null),
  ('access', 'open', 'SPDURHC', '', null), ('perfCfg', 'open', '', '', null),
  ('hubKey', 'open', 'S', '', null),      -- the name of the live channel on which SketchUp prices and quotations travel between the studio's own devices
  -- people
  ('extraPeople', 'open', 'SPDURH', '', '{"SPDUR": ["email"]}'), ('names', 'open', 'SPDURHC', '', null), ('roles', 'open', 'SPDURHC', '', null), ('removed', 'open', 'SPDURHC', '', null),
  ('phones', 'open', 'SPDURH', 'HP', null), ('invites', 'open', 'H', '', null), ('holidays', 'open', 'SPDURHC', 'H', null), ('hrInfo', 'self', 'SPDURH', 'H', null),
  ('rates', 'self', 'SPDURH', 'H', null), ('punches', 'day', 'SPDURH', 'SPDURH', null), ('leaves', 'who', 'SPDURH', 'SPDURH', null), ('events', 'who', 'SPDURH', 'SPDURH', null),
  ('claims', 'list', 'SPDURH', 'SPDURH', null), ('perfPub', 'self', 'H', '', null), ('projTeam', 'site', 'SPDURH', '', null),
  -- projects
  ('userSites', 'list', 'SPDURC', 'SPD', '{"PDURC": ["budget", "spent", "committed", "marginPct", "marginDelta"]}'), ('siteEdits', 'site', 'SPDURC', 'SP', null),
  ('siteScope', 'site', 'SPDURC', 'SP', '{"PDURC": ["value", "br", "ar", "rate", "cost", "amount", "qsig"]}'), ('siteStart', 'site', 'SPDURC', 'SP', null), ('projStart', 'site', 'SPDURC', 'SP', null),
  ('projInfo', 'site', 'SPDURC', 'SPDU', '{"PDURC": ["amt"]}'), ('clientInfo', 'site', 'SPDUR', 'SP', '{"PDUR": ["cost", "boq", "agree", "gstin", "state"], "UR": ["contact", "mail"]}'), ('clientOf', 'self', 'C', '', null),
  ('newTasks', 'list', 'SPDURC', 'SPDUR', null), ('taskEdits', 'task', 'SPDURC', 'SPDUR', null), ('taskSt', 'task', 'SPDURC', 'SPDUR', null), ('taskWho', 'task', 'SPDUR', 'SPDUR', null),
  ('taskDay', 'task', 'SPDURC', 'SPDUR', null), ('doneAt', 'task', 'SPDURC', 'SPDUR', null), ('subs', 'task', 'SPDUR', 'SPDUR', null), ('deleted', 'task', 'SPDURC', 'SPDUR', null),
  ('phaseEdits', 'site', 'SPDURC', 'SP', null), ('msEdits', 'site', 'SPDURC', 'SPD', null), ('msKilled', 'site', 'SPDURC', 'SP', null), ('msExtra', 'site', 'SPDURC', 'SPD', null),
  ('trEdits', 'site', 'SPDURC', 'SPU', '{"C": ["vendor"]}'), ('trKilled', 'site', 'SPDURC', 'SP', null), ('trExtra', 'site', 'SPDUR', 'SPU', null), ('signed', 'site', 'SPDURC', 'SPDU', null), ('signedAt', 'site', 'SPDURC', 'SPDU', null),
  ('dsItems', 'site', 'SPDURC', 'SPD', null), ('dsSigned', 'site', 'SPDURC', 'SPD', null), ('dsSignedAt', 'site', 'SPDURC', 'SPD', null), ('dsWho', 'site', 'SPDUR', 'P', null), ('dockets', 'site', 'SPDURC', 'PD', null),
  ('liveDelay', 'site', 'SPDURC', 'PU', null), ('liveCrew', 'site', 'SPDURC', 'PU', null), ('liveShared', 'site', 'SPDURC', 'P', null), ('briefEdits', 'site', 'PDUR', 'PDU', null), ('planEdits', 'site', 'PDUR', 'PDU', null),
  ('mppEdits', 'site', 'PR', 'PR', '{"PR": ["rate"]}'), ('aiSource', 'site', 'PDUR', 'PDUR', null), ('sendTo', 'site', 'PDUR', 'PDUR', null), ('plEdits', 'open', 'SPDUR', 'P', null), ('docEdits', 'open', 'SPR', 'P', null), ('cdesk', 'desk', 'PR', 'PR', null),
  ('costNames', 'site', 'PR', 'P', null), ('matRows', 'site', 'SPDUR', 'SPDUR', '{"DU": ["br", "ar", "rate"], "PR": ["br", "~ar", "~rate"]}'), ('matEdits', 'site', 'SPDUR', 'SPDUR', '{"DU": ["br", "ar", "rate"], "PR": ["br", "~ar", "~rate"]}'),
  ('units', 'site', 'SPDUR', 'SPDUR', null), ('siteFiles', 'site', 'SPDURC', 'SPDUR', null), ('siteImgs', 'site', 'SPDURC', 'SPDUR', null), ('feed', 'site', 'SPDURC', 'SPDURC', null),
  ('changeLog', 'site', 'SPDUR', 'SPDUR', null), ('signReqs', 'rec', 'SPDUR', 'SPDUR', null), ('savedDocs', 'site', 'SPDUR', 'SPDUR', null), ('celebrated', 'open', 'SPDURHC', '', null),
  -- money: buying for project managers and procurement; billing only for the owner (and sales on their own clients)
  ('money', 'site', 'SPR', 'SP', '{"PR": ["budget"]}'), ('pos', 'rec', 'PUR', 'PUR', '{"U": ["rate", "gst", "amount", "total"]}'), ('payments', 'rec', 'SPR', 'PR', null), ('invoices', 'rec', 'S', '', null),
  -- vendors
  ('vendors', 'open', 'PDUR', 'PDR', '{"U": ["token", "email"]}'), ('vrooms', 'rec', 'PDUR', 'PDR', '{"DU": ["pay"]}'), ('vsubs', 'room', 'PDUR', 'PDR', null), ('vmsgs', 'room', 'PDUR', 'PDR', null);
$$;

create or replace function public.hide_of(h jsonb, letter text)
returns text[] language sql immutable as $$ select array_agg(f.v) from jsonb_each(jobj(h)) e, jsonb_array_elements_text(e.value) f(v) where position(letter in e.key) > 0; $$;

-- may this person see this one record (rules inside a project: billing papers and money lines stay with the owner)
create or replace function public.rec_ok(k text, v jsonb, letter text, me text, st jsonb)
returns boolean language sql immutable as $$
  select case k
    when 'siteFiles' then letter = 'S' or (coalesce(v ->> 'folder', '') not like '00 %' and (letter in ('P', 'R') or coalesce(v ->> 'folder', '') not like '05 %') and (letter <> 'C' or coalesce(v ->> 'folder', '') similar to '(01|03|07) %'))
    when 'feed' then case when letter = 'C' then v ->> 'who' = me or coalesce(v ->> 'pub', '') <> '' or coalesce(v ->> 'from', '') like '%(client)'
                     when coalesce(v ->> 'm', '') = 'in' or coalesce(v ->> 'text', '') ~ '^(Invoice |Client says paid|Received ₹|Received Rs)' then letter = 'S'
                     when coalesce(v ->> 'm', '') = 'out' or coalesce(v ->> 'text', '') ~ '^(Paid ₹|Purchase order .*₹)' then letter in ('P', 'R') else true end
    when 'payments' then (coalesce(v ->> 'dir', 'out') = 'in') = (letter = 'S')      -- sales: what their client paid; buyers: what went out
    when 'savedDocs' then letter = 'S' or v ->> 'byKey' = me or coalesce(v ->> 'kind', '') in ('plan', 'changes', 'materials', 'brief', 'signoff', 'units') or (letter in ('P', 'R') and coalesce(v ->> 'kind', '') in ('po', 'template'))
    when 'claims' then letter in ('H', 'P') or v ->> 'who' = me or v ->> 'to' = case letter when 'D' then 'des' when 'U' then 'sup' when 'R' then 'proc' when 'S' then 'sales' else '-' end
    when 'leaves' then letter = 'H' or v ->> 'who' = me or (letter = 'P' and exists (select 1 from jsonb_each(jobj(st -> 'projTeam')) t      -- a project manager: the people on their projects
        where jsonb_typeof(t.value -> me) = 'object' and coalesce(t.value -> me ->> 'off', '') = '' and jsonb_typeof(t.value -> (v ->> 'who')) = 'object' and coalesce(t.value -> (v ->> 'who') ->> 'off', '') = ''))
    when 'events' then v ->> 'who' in (me, 'all') or v ->> 'by' = me
    when 'pay' then letter = 'H' and coalesce(jobj(st -> 'access') ->> 'hrPay', 'true') <> 'false'
    else true end;
$$;

-- the names this person's projects go by, for the contracts desk, which knows a site only by its name
create or replace function public.site_names(st jsonb, vis text[])
returns text[] language sql immutable as $$
  select coalesce(array_agg(distinct lower(trim(n))) filter (where coalesce(trim(n), '') <> ''), '{}') from (
    select unnest(array[x ->> 'name', x ->> 'short', jobj(st -> 'siteEdits') -> (x ->> 'id') ->> 'name', jobj(st -> 'siteEdits') -> (x ->> 'id') ->> 'short']) n
      from jsonb_array_elements(jarr(st -> 'userSites')) x where x ->> 'id' = any (vis)) q;
$$;
create or replace function public.desk_part(v jsonb, keep boolean, names text[], me text)
returns jsonb language plpgsql immutable as $$
declare g jsonb := jobj(v -> 'reg'); pj jsonb; iss jsonb; s jsonb; c int; w int;
begin
  select coalesce(jsonb_object_agg(e.key, e.value), '{}'::jsonb) into pj from jsonb_each(jobj(g -> 'projects')) e where coalesce(lower(trim(coalesce(e.value ->> 'name', ''))) = any (names) or e.value ->> 'by' = me, false) = keep;
  select coalesce(jsonb_object_agg(e.key, e.value), '{}'::jsonb) into iss from jsonb_each(jobj(g -> 'issued')) e where coalesce(lower(trim(coalesce(e.value ->> 'site', ''))) = any (names) or e.value ->> 'by' = me, false) = keep;
  if not keep then return jsonb_build_object('reg', jsonb_build_object('projects', pj, 'issued', iss)) || case when v ? 'draft' then jsonb_build_object('draft', v -> 'draft') else '{}'::jsonb end; end if;
  -- the next contract and work order numbers follow every contract of the studio, also those kept back
  select coalesce(max(case when e.value ->> 'contractNo' ~ '^[0-9]{1,7}$' then (e.value ->> 'contractNo')::int end), 0) + 1,
         coalesce(max(case when substr(e.value ->> 'woNo', 3, 2) = to_char(now(), 'YY') and substr(e.value ->> 'woNo', 5) ~ '^[0-9]{1,6}$' then substr(e.value ->> 'woNo', 5)::int end), 0) + 1 into c, w from jsonb_each(jobj(g -> 'issued')) e;
  s := jobj(v -> 'settings');
  if c > 1 or w > 1 then s := s || jsonb_build_object('nextContract', greatest(c, case when s ->> 'nextContract' ~ '^[0-9]{1,7}$' then (s ->> 'nextContract')::int else 0 end), 'nextWO', greatest(w, case when s ->> 'nextWO' ~ '^[0-9]{1,6}$' then (s ->> 'nextWO')::int else 0 end)); end if;
  return (v - 'draft' - 'reg') || case when s <> '{}'::jsonb then jsonb_build_object('settings', s) else '{}'::jsonb end || case when v ? 'reg' then jsonb_build_object('reg', g || jsonb_build_object('projects', pj, 'issued', iss)) else '{}'::jsonb end;
end $$;

-- one value split in two: the part this person sees (keep) or the part kept back from them (not keep). Whatever cannot be
-- judged (a record without the field that says whose it is) counts as kept back, so it is in exactly one of the two parts
create or replace function public.part(k text, kind text, v jsonb, keep boolean, vis text[], tasks text[], letter text, me text, st jsonb)
returns jsonb language plpgsql immutable as $$
begin
  if v is null then return null; end if;
  if kind = 'open' then return case when keep then v else null end; end if;
  if kind = 'desk' then return public.desk_part(jobj(v), keep, public.site_names(st, vis), me); end if;
  if kind in ('list', 'who') then
    return coalesce((select jsonb_agg(x.e order by x.i) from jsonb_array_elements(jarr(v)) with ordinality x(e, i)
      where coalesce((kind = 'who' or (k = 'claims' and letter = 'H') or coalesce(x.e ->> 'site', x.e ->> 'sid', x.e ->> 'id') = any (vis) or (k = 'claims' and x.e ->> 'who' = me)) and public.rec_ok(k, x.e, letter, me, st), false) = keep), '[]'::jsonb);
  end if;
  if kind = 'day' then                                  -- attendance: a day, then one entry per person
    return coalesce((select jsonb_object_agg(d.key, d.p) from (select e.key, coalesce((select jsonb_object_agg(q.key, q.value) from jsonb_each(jobj(e.value)) q where coalesce(letter = 'H' or q.key = me, false) = keep), case when keep then null else '{}'::jsonb end) p from jsonb_each(jobj(v)) e) d where d.p is not null), '{}'::jsonb);
  end if;
  return coalesce((select jsonb_object_agg(e.key, e.val) from (
    select x.key, case
      when kind = 'site' and jsonb_typeof(x.value) = 'array' and k in ('siteFiles', 'feed', 'savedDocs') and split_part(split_part(x.key, '~', 1), ':', 1) = any (vis)
        then coalesce((select jsonb_agg(y.e order by y.i) from jsonb_array_elements(x.value) with ordinality y(e, i) where coalesce(public.rec_ok(k, y.e, letter, me, st), false) = keep), case when keep then '[]'::jsonb end)
      when coalesce(case kind
          when 'site' then split_part(split_part(x.key, '~', 1), ':', 1) = any (vis) or (k = 'projTeam' and letter = 'H')
          when 'task' then split_part(x.key, ':', 1) = any (tasks)
          when 'rec'  then coalesce(x.value ->> 'sid', x.value ->> 'site', '') = any (vis) and public.rec_ok(k, x.value, letter, me, st)
          when 'room' then split_part(coalesce(x.value ->> 'rid', ''), '~', 1) = any (vis)
          when 'self' then x.key = me or (letter = 'H' and k <> 'rates') or (k = 'rates' and public.rec_ok('pay', x.value, letter, me, st))
          else false end, false) = keep then x.value end as val
    from jsonb_each(jobj(v)) x) e where e.val is not null), '{}'::jsonb);
end $$;

-- take the named fields out, at any depth
create or replace function public.j_hide(v jsonb, f text[])
returns jsonb language plpgsql immutable as $$
begin
  if f is null then return v; end if;
  if jsonb_typeof(v) = 'object' then return coalesce((select jsonb_object_agg(e.key, public.j_hide(e.value, f)) from jsonb_each(v) e
    where not (e.key = any (f)) and not (('~' || e.key) = any (f) and v ? 'br' and e.value = (v -> 'br'))), '{}'::jsonb); end if;
  if jsonb_typeof(v) = 'array' then return coalesce((select jsonb_agg(public.j_hide(x.e, f) order by x.i) from jsonb_array_elements(v) with ordinality x(e, i)), '[]'::jsonb); end if;
  return v;
end $$;

-- put those fields back from the stored copy after someone who cannot see them has saved
create or replace function public.j_back(neu jsonb, was jsonb, f text[])
returns jsonb language plpgsql immutable as $$
begin
  if f is null or was is null then return neu; end if;
  if jsonb_typeof(neu) = 'object' and jsonb_typeof(was) = 'object' then
    return coalesce((select jsonb_object_agg(e.key, public.j_back(e.value, was -> e.key, f)) from jsonb_each(neu) e where not (e.key = any (f))), '{}'::jsonb)
        || coalesce((select jsonb_object_agg(e.key, e.value) from jsonb_each(was) e where e.key = any (f) or (('~' || e.key) = any (f) and not (neu ? e.key))), '{}'::jsonb);
  end if;
  if jsonb_typeof(neu) = 'array' and jsonb_typeof(was) = 'array' then
    return coalesce((select jsonb_agg(public.j_back(x.v, coalesce(
        (select y.v from jsonb_array_elements(was) with ordinality y(v, i) where jsonb_typeof(x.v) = 'object' and jsonb_typeof(y.v) = 'object'
            and coalesce(x.v ->> 'id', x.v ->> 'key', x.v ->> 'k', x.v ->> 'item') is not null and coalesce(x.v ->> 'id', x.v ->> 'key', x.v ->> 'k', x.v ->> 'item') = coalesce(y.v ->> 'id', y.v ->> 'key', y.v ->> 'k', y.v ->> 'item')
            order by (y.i = x.i) desc, (coalesce(y.v ->> 'spec', '') = coalesce(x.v ->> 'spec', '')) desc, y.i limit 1),
        case when jsonb_array_length(neu) = jsonb_array_length(was) and coalesce(x.v ->> 'id', x.v ->> 'item') is null then was -> (x.i - 1)::int end), f) order by x.i) from jsonb_array_elements(neu) with ordinality x(v, i)), '[]'::jsonb);
  end if;
  return neu;
end $$;

-- a list without the items of another
create or replace function public.j_minus(was jsonb, hid jsonb)
returns jsonb language sql immutable as $$
  select coalesce(jsonb_agg(x.v order by x.i), '[]'::jsonb) from jsonb_array_elements(jarr(was)) with ordinality x(v, i) where not exists (select 1 from jsonb_array_elements(jarr(hid)) h(v) where h.v = x.v);
$$;
create or replace function public.num0(t text) returns numeric language sql immutable as $$ select case when t ~ '^[0-9]{1,18}([.][0-9]+)?$' then t::numeric else 0 end $$;
-- messages have no id of their own: unchanged, they stay exactly as they were; else by time, and within one moment as stored
create or replace function public.j_feed(was jsonb, hid jsonb, mine jsonb)
returns jsonb language plpgsql immutable as $$
begin
  if public.j_minus(was, hid) = jarr(mine) then return was; end if;
  return coalesce((select jsonb_agg(z.v order by public.num0(z.v ->> 'at'), z.p, z.i) from (
    select x.v, 0 p, coalesce((select min(w.i) from jsonb_array_elements(jarr(was)) with ordinality w(v, i) where w.v = x.v), x.i) i from jsonb_array_elements(jarr(hid)) with ordinality x(v, i)
    union all select x.v, 1 p, x.i from jsonb_array_elements(jarr(mine)) with ordinality x(v, i)) z), '[]'::jsonb);
end $$;

-- a list put together again in its stored order: items kept back stay where they were, changed ones take their place, new ones go first or last
create or replace function public.j_list(was jsonb, hid jsonb, mine jsonb)
returns jsonb language plpgsql stable as $$
declare out jsonb;
begin
  if exists (select 1 from jsonb_array_elements(jarr(was) || jarr(mine)) x(v) where jsonb_typeof(x.v) <> 'object' or x.v ->> 'id' is null)
     or (select count(*) <> count(distinct x.v ->> 'id') from jsonb_array_elements(jarr(was)) x(v)) or (select count(*) <> count(distinct x.v ->> 'id') from jsonb_array_elements(jarr(mine)) x(v)) then
    -- not a list of records with their own id each: what did not change stays exactly as it was, else hidden ones first
    if public.j_minus(was, hid) = jarr(mine) then return was; end if;
    return jarr(hid) || jarr(mine);
  end if;
  with w as (select v, i, v ->> 'id' id from jsonb_array_elements(jarr(was)) with ordinality x(v, i)), h as (select distinct v ->> 'id' id from jsonb_array_elements(jarr(hid)) x(v)),
       m as (select distinct on (v ->> 'id') v, i, v ->> 'id' id from jsonb_array_elements(jarr(mine)) with ordinality x(v, i) order by v ->> 'id', i),
       f as (select min(m.i) i from m join w on w.id = m.id)
  select jsonb_agg(z.v order by z.p, z.i) into out from (
    select case when h.id is not null then w.v else m.v end v, 0 p, w.i from w left join h on h.id = w.id left join m on m.id = w.id where h.id is not null or m.id is not null
    union all
    select m.v, case when m.i < coalesce((select f.i from f), 0) then -1 else 1 end, m.i from m where not exists (select 1 from w where w.id = m.id)) z;
  return coalesce(out, '[]'::jsonb);
end $$;

create or replace function public.j_shape(neu jsonb, was jsonb)
returns jsonb language sql immutable as $$
  select case when jsonb_typeof(neu) = 'object' and jsonb_typeof(was) = 'object' then coalesce((select jsonb_object_agg(e.key,
      case when jsonb_typeof(was -> e.key) in ('array', 'object') and jsonb_typeof(e.value) <> jsonb_typeof(was -> e.key) and jsonb_typeof(e.value) <> 'null' then was -> e.key else e.value end) from jsonb_each(neu) e), '{}'::jsonb) else neu end;
$$;
-- records this person may change but not remove: put the missing ones back
create or replace function public.j_keep(mine jsonb, was jsonb)
returns jsonb language sql immutable as $$
  select jarr(mine) || coalesce((select jsonb_agg(w.v order by w.i) from jsonb_array_elements(jarr(was)) with ordinality w(v, i) where w.v ->> 'id' is not null and not exists (select 1 from jsonb_array_elements(jarr(mine)) m(v) where m.v ->> 'id' = w.v ->> 'id')), '[]'::jsonb);
$$;

-- who owns a client is the owner's decision: sales may take one that nobody has, not hand it on or take over another's
create or replace function public.j_sales(neu jsonb, was jsonb, me text)
returns jsonb language sql immutable as $$
  select coalesce(jsonb_agg(case when w.v is not null and coalesce(n.v ->> 'salesBy', '') <> coalesce(w.v ->> 'salesBy', '') and (coalesce(w.v ->> 'salesBy', '') <> '' or coalesce(n.v ->> 'salesBy', '') not in ('', me))
      then n.v || jsonb_build_object('salesBy', coalesce(w.v ->> 'salesBy', '')) else n.v end order by n.i), '[]'::jsonb)
    from jsonb_array_elements(jarr(neu)) with ordinality n(v, i) left join lateral (select x.v from jsonb_array_elements(jarr(was)) x(v) where x.v ->> 'id' = n.v ->> 'id' and jsonb_typeof(n.v) = 'object' limit 1) w on true;
$$;

-- what was kept back, plus what this person saved. Something they cannot see is never replaced by a record of theirs with the same id
create or replace function public.j_glue(k text, was jsonb, hid jsonb, mine jsonb)
returns jsonb language plpgsql stable as $$
begin
  if hid is null then return mine; end if;
  if k = 'cdesk' then
    return (jobj(mine) - 'draft' - 'settings') || (hid - 'reg') || case when mine ? 'settings' and ((jobj(mine -> 'settings') - 'nextContract' - 'nextWO') <> '{}'::jsonb or was ? 'settings') then jsonb_build_object('settings', (jobj(mine -> 'settings') - 'nextContract' - 'nextWO')
        || jsonb_strip_nulls(jsonb_build_object('nextContract', was -> 'settings' -> 'nextContract', 'nextWO', was -> 'settings' -> 'nextWO'))) else '{}'::jsonb end || case when mine ? 'reg' or was ? 'reg' then jsonb_build_object('reg', jobj(mine -> 'reg') || jsonb_build_object(
      'projects', jobj(mine -> 'reg' -> 'projects') || jobj(hid -> 'reg' -> 'projects'), 'issued', jobj(mine -> 'reg' -> 'issued') || jobj(hid -> 'reg' -> 'issued'))) else '{}'::jsonb end;
  end if;
  if jsonb_typeof(mine) = 'array' then return public.j_list(was, hid, mine); end if;
  return jobj(hid) || coalesce((select jsonb_object_agg(e.key, case
      when jsonb_typeof(hid -> e.key) = 'array' then case when jsonb_typeof(e.value) <> 'array' then hid -> e.key when k = 'feed'
          then public.j_feed(was -> e.key, hid -> e.key, e.value) else public.j_list(was -> e.key, hid -> e.key, e.value) end
      when k = 'punches' and jsonb_typeof(hid -> e.key) = 'object' then (hid -> e.key) || jobj(e.value)
      else e.value end) from jsonb_each(jobj(mine)) e where not (jobj(hid) ? e.key) or k in ('feed', 'siteFiles', 'savedDocs', 'punches')), '{}'::jsonb);
end $$;

-- requests keep their status unless the person saving may decide it: nobody approves their own leave, expense or work
create or replace function public.j_status(k text, mine jsonb, old jsonb, letter text, me text)
returns jsonb language plpgsql immutable as $$
begin
  if k in ('leaves', 'claims') then
    return coalesce((select jsonb_agg(case when exists (select 1 from jsonb_array_elements(jarr(old)) y(e) where y.e = x.e) then x.e
        when x.e ->> 'who' = me or letter not in ('H', 'P') and not (k = 'claims' and x.e ->> 'who' <> me)
          then case when coalesce(x.e ->> 'status', '') in ('cancelled', 'withdrawn') then x.e else x.e || jsonb_build_object('status', coalesce((select y.e ->> 'status' from jsonb_array_elements(jarr(old)) y(e) where y.e ->> 'id' = x.e ->> 'id' and y.e ->> 'who' = x.e ->> 'who' limit 1), 'pending')) end
        else x.e end order by x.i) from jsonb_array_elements(jarr(mine)) with ordinality x(e, i)), '[]'::jsonb);
  end if;
  if k = 'signReqs' and letter not in ('P', 'S') then
    return coalesce((select jsonb_object_agg(e.key, case when coalesce(e.value ->> 'status', '') in ('approved', 'returned') and coalesce(jobj(old) -> e.key ->> 'status', '') <> e.value ->> 'status'
        then coalesce(jobj(old) -> e.key, e.value || '{"status":"pending"}'::jsonb) else e.value end) from jsonb_each(jobj(mine)) e), '{}'::jsonb);
  end if;
  -- a change order is approved or refused by the owner, sales or the project manager; the site may mark an approved one done
  if k = 'changeLog' and letter not in ('P', 'S') then
    return coalesce((select jsonb_object_agg(e.key, (select coalesce(jsonb_agg(case when exists (select 1 from jsonb_array_elements(jarr(jobj(old) -> e.key)) y(v) where y.v = x.v) then x.v
        when coalesce(x.v ->> 'status', '') in ('approved', 'rejected', 'done') and coalesce(o.v ->> 'status', 'requested') <> x.v ->> 'status' and not (x.v ->> 'status' = 'done' and coalesce(o.v ->> 'status', '') = 'approved')
        then coalesce(o.v, x.v || '{"status":"requested"}'::jsonb) else x.v end order by x.i), '[]'::jsonb)
      from jsonb_array_elements(jarr(e.value)) with ordinality x(v, i) left join lateral (select y.v from jsonb_array_elements(jarr(jobj(old) -> e.key)) y(v) where y.v ->> 'id' = x.v ->> 'id' limit 1) o on true)) from jsonb_each(jobj(mine)) e), '{}'::jsonb);
  end if;
  return mine;
end $$;

-- the project chat for a client: they write only as themselves, and cannot take out or change what the studio wrote
create or replace function public.j_cfeed(inc jsonb, old jsonb, me text)
returns jsonb language sql immutable as $$
  select coalesce(jsonb_object_agg(e.key, (select coalesce(jsonb_agg(z.v order by z.p, z.i), '[]'::jsonb) from (
      select y.v, 0 p, y.i from jsonb_array_elements(jarr(jobj(old) -> e.key)) with ordinality y(v, i)
        where coalesce(y.v ->> 'who' <> me, true) or exists (select 1 from jsonb_array_elements(jarr(e.value)) x(v) where x.v = y.v)
      union all
      select (x.v - 'pub' - 'from' - 'm' - 'act') || jsonb_build_object('who', me), 1, x.i from jsonb_array_elements(jarr(e.value)) with ordinality x(v, i)
        where jsonb_typeof(x.v) = 'object' and not exists (select 1 from jsonb_array_elements(jarr(jobj(old) -> e.key)) y(v)
          where y.v = x.v or (y.v ->> 'at' = x.v ->> 'at' and y.v ->> 'who' = x.v ->> 'who' and y.v ->> 'who' <> me))) z)), '{}'::jsonb)
  from jsonb_each(jobj(inc)) e;
$$;

-- vendors: how a vendor signs in opens every project they have with the studio. Someone who runs only some of those may
-- correct the name or phone, not the email; the private link and ending access stay with the owner
create or replace function public.j_vendors(inc jsonb, old jsonb, rooms jsonb, vis text[])
returns jsonb language sql immutable as $$
  select jobj(old) || coalesce((select jsonb_object_agg(e.key, case when jobj(old) ? e.key then
      case when jsonb_typeof(old -> e.key) <> 'object' then old -> e.key else (e.value - z.f) || coalesce((select jsonb_object_agg(o.key, o.value) from jsonb_each(old -> e.key) o where o.key = any (z.f)), '{}'::jsonb) end
      else e.value || '{"link": false}'::jsonb end)
    from jsonb_each(jobj(inc)) e cross join lateral (select case when exists (select 1 from jsonb_each(jobj(rooms)) r where r.value ->> 'vid' = e.key and coalesce(r.value ->> 'gone', 'false') <> 'true' and not coalesce(r.value ->> 'sid' = any (vis), false))
        then array['token', 'link', 'on', 'email', 'gone'] else array['token', 'link', 'on'] end f) z where jsonb_typeof(e.value) = 'object'), '{}'::jsonb);
$$;

-- the last purchase order number of each year, so the next one is right for someone who sees only some of them
create or replace function public.po_last(st jsonb)
returns jsonb language sql immutable as $$
  select coalesce(jsonb_object_agg(x.p, x.n), '{}'::jsonb) from (
    select regexp_replace(o.value ->> 'no', '/[0-9]+$', '') p, max((regexp_match(o.value ->> 'no', '/([0-9]{1,6})$'))[1]::int) n from jsonb_each(jobj(st -> 'pos')) o where o.value ->> 'no' ~ '/[0-9]{1,6}$' group by 1) x;
$$;

-- ============ reading ============
create or replace function public.space_view(st jsonb, letter text, me text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare vis text[]; tasks text[]; out jsonb; em text;
begin
  if letter = 'O' then return st; end if;
  vis := public.member_sites(st, letter, me);
  select coalesce(array_agg(t ->> 'id'), '{}') into tasks from jsonb_array_elements(jarr(st -> 'newTasks')) t where t ->> 'site' = any (vis);
  select jsonb_object_agg(q.k, case when position(letter in q.r) > 0
           then public.j_hide(coalesce(public.part(q.k, q.kind, st -> q.k, true, vis, tasks, letter, me, st), 'null'::jsonb), public.hide_of(q.hide, letter))
           else case jsonb_typeof(st -> q.k) when 'array' then '[]'::jsonb when 'object' then '{}'::jsonb else 'null'::jsonb end end)
    into out from public.access_rules() q where st ? q.k;
  if out ? 'planEdits' then out := jsonb_set(out, '{planEdits}', regexp_replace((out -> 'planEdits')::text, ' worth ₹[0-9,.]*[0-9]', '', 'g')::jsonb); end if;
  -- their own row in the team list keeps its email, so the app knows who they are
  select lower(email) into em from auth.users where id = auth.uid();
  if letter <> 'C' and not exists (select 1 from jsonb_array_elements(jarr(st -> 'extraPeople')) p where p ->> 'key' = me) then
    out := jsonb_set(coalesce(out, '{}'::jsonb), '{extraPeople}', jarr(out -> 'extraPeople') || coalesce((select jsonb_build_array(jsonb_build_object('key', me, 'name', i ->> 'name', 'role', i ->> 'role', 'email', em)) from jsonb_array_elements(jarr(st -> 'invites')) i where 'p' || (i ->> 'id') = me limit 1), '[]'::jsonb), true);
  end if;
  if letter = 'C' then
    out := jsonb_set(coalesce(out, '{}'::jsonb), '{extraPeople}', coalesce((select jsonb_agg(q.o) from (
        select jsonb_build_object('key', me, 'name', p ->> 'name', 'role', p ->> 'role', 'email', em) o from jsonb_array_elements(jarr(st -> 'extraPeople')) p where p ->> 'key' = me
        union all select jsonb_build_object('key', me, 'name', i ->> 'name', 'role', i ->> 'role', 'email', em) from jsonb_array_elements(jarr(st -> 'invites')) i where 'p' || (i ->> 'id') = me and not exists (select 1 from jsonb_array_elements(jarr(st -> 'extraPeople')) p where p ->> 'key' = me)
        union all select jsonb_build_object('key', p ->> 'key', 'name', p ->> 'name', 'role', p ->> 'role') from jsonb_array_elements(jarr(st -> 'extraPeople')) p
          where p ->> 'key' <> me and exists (select 1 from jsonb_each(jobj(out -> 'feed')) f, jsonb_array_elements(jarr(f.value)) m where m ->> 'who' = p ->> 'key')) q), '[]'::jsonb), true);
  end if;
  if letter not in ('H', 'C') and out ? 'extraPeople' then
    out := jsonb_set(out, '{extraPeople}', coalesce((select jsonb_agg(case when x.e ->> 'key' = me then x.e || jsonb_build_object('email', em) else x.e end order by x.i) from jsonb_array_elements(jarr(out -> 'extraPeople')) with ordinality x(e, i)), '[]'::jsonb));
  end if;
  return coalesce(out, '{}'::jsonb);
end $$;
revoke all on function public.space_view(jsonb, text, text) from public, anon, authenticated;

create or replace function public.space_get(sp uuid, since timestamptz default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare l text := public.member_letter(sp); s public.spaces;
begin
  if l is null then return null; end if;
  select * into s from public.spaces where id = sp; if not found then return null; end if;
  if since is not null and s.updated_at = since then return jsonb_build_object('same', true, 'letter', l, 'updated_at', s.updated_at); end if;
  return jsonb_build_object('id', s.id, 'name', s.name, 'letter', l, 'updated_at', s.updated_at, 'nos', case when l in ('P', 'R') then public.po_last(s.state) else '{}'::jsonb end, 'state', public.space_view(s.state, l, public.member_key(s.state, l)));
end $$;
revoke all on function public.space_get(uuid, timestamptz) from public, anon;
grant execute on function public.space_get(uuid, timestamptz) to authenticated;

-- every studio this account belongs to
create or replace function public.my_spaces()
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name, 'updated_at', s.updated_at, 'letter', public.member_letter(s.id),
           'q', case when public.member_letter(s.id) = 'O' then jsonb_array_length(jarr(s.state -> 'quotes')) else 0 end, 'u', jsonb_array_length(jarr(s.state -> 'userSites')))), '[]'::jsonb)
    from public.spaces s where s.owner = auth.uid() or exists (select 1 from public.space_members m where m.space_id = s.id and m.user_id = auth.uid());
$$;
revoke all on function public.my_spaces() from public, anon;
grant execute on function public.my_spaces() to authenticated;

-- ============ saving ============
create or replace function public.space_put(sp uuid, seen timestamptz, p jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare l text := public.member_letter(sp); s public.spaces; st jsonb; me text; vis text[]; tasks text[]; hidden_tasks text[]; q record; inc jsonb; old jsonb; hid jsonb; mine jsonb; seen_old jsonb; f text[]; at timestamptz;
begin
  if l is null or p is null or jsonb_typeof(p) <> 'object' or pg_column_size(p) > 20000000 then return jsonb_build_object('error', 'not allowed'); end if;
  select * into s from public.spaces where id = sp for update; if not found then return jsonb_build_object('error', 'not found'); end if;
  if seen is not null and s.updated_at <> seen then return jsonb_build_object('conflict', true, 'updated_at', s.updated_at); end if;
  st := s.state; me := public.member_key(st, l);
  if l = 'O' then
    st := p;
  else
    vis := public.member_sites(st, l, me);
    -- sales starts projects: a project that does not exist yet, made from a quotation, may be added
    if l = 'S' then
      vis := vis || coalesce((select array_agg(x ->> 'id') from jsonb_array_elements(jarr(p -> 'userSites')) x where coalesce(x ->> 'fromQuote', '') <> '' and x ->> 'id' is not null
               and not exists (select 1 from jsonb_array_elements(jarr(st -> 'userSites')) y where y ->> 'id' = x ->> 'id') and not (jobj(st -> 'killedSites') ? (x ->> 'id'))
               and exists (select 1 from jsonb_array_elements(jarr(st -> 'quotes')) z where z ->> 'id' = x ->> 'fromQuote')), '{}');
    end if;
    select coalesce(array_agg(t ->> 'id'), '{}') into hidden_tasks from jsonb_array_elements(jarr(st -> 'newTasks')) t where not coalesce(t ->> 'site' = any (vis), false);
    select coalesce(array_agg(distinct t ->> 'id'), '{}') into tasks from jsonb_array_elements(jarr(st -> 'newTasks') || jarr(p -> 'newTasks')) t where t ->> 'site' = any (vis) and not (t ->> 'id' = any (hidden_tasks));
    for q in select * from public.access_rules() r where position(l in r.w) > 0 loop
      inc := p -> q.k; if inc is null or jsonb_typeof(inc) = 'null' then continue; end if;
      if q.k = 'rates' and not public.rec_ok('pay', null, l, me, st) then continue; end if;
      old := st -> q.k; f := public.hide_of(q.hide, l);
      if old is not null and jsonb_typeof(old) <> 'null' and jsonb_typeof(old) <> jsonb_typeof(inc) then continue; end if;      -- never a different shape
      if q.k = 'vendors' then
        st := jsonb_set(st, array[q.k], public.j_vendors(inc, old, st -> 'vrooms', vis), true);
      elsif q.kind = 'open' then
        st := jsonb_set(st, array[q.k], case when q.k = 'quotes' then public.j_sales(public.j_keep(inc, old), old, me) else public.j_back(inc, old, f) end, true);
      else
        if q.k = 'feed' and l = 'C' then inc := public.j_cfeed(inc, old, me); end if;
        hid := public.part(q.k, q.kind, old, false, vis, tasks, l, me, st); mine := public.part(q.k, q.kind, inc, true, vis, tasks, l, me, st);
        seen_old := public.part(q.k, q.kind, old, true, vis, tasks, l, me, st);
        if q.kind <> 'desk' then mine := public.j_shape(mine, seen_old); end if;
        if f is not null then mine := public.j_back(mine, seen_old, f); end if;
        if q.k = 'userSites' then mine := public.j_keep(mine, seen_old); end if;
        if q.k in ('leaves', 'claims', 'signReqs', 'changeLog') then mine := public.j_status(q.k, mine, old, l, me); end if;
        st := jsonb_set(st, array[q.k], public.j_glue(q.k, old, hid, mine), true);
      end if;
    end loop;
  end if;
  if l not in ('O', 'C') and exists (select 1 from jsonb_array_elements(jarr(st -> 'extraPeople')) x where x ->> 'key' = me) then
    if jsonb_typeof(p -> 'names' -> me) = 'string' and trim(p -> 'names' ->> me) <> '' and p -> 'names' -> me is distinct from st -> 'names' -> me then st := jsonb_set(st, '{names}', jobj(st -> 'names') || jsonb_build_object(me, left(p -> 'names' ->> me, 80)), true); end if;
    if jsonb_typeof(p -> 'phones' -> me) = 'string' and p -> 'phones' -> me is distinct from st -> 'phones' -> me then st := jsonb_set(st, '{phones}', jobj(st -> 'phones') || jsonb_build_object(me, left(p -> 'phones' ->> me, 20)), true); end if;
  end if;
  if st is null or jsonb_typeof(st) <> 'object' then return jsonb_build_object('error', 'not saved'); end if;
  at := greatest(clock_timestamp(), s.updated_at + interval '1 millisecond'); at := date_trunc('milliseconds', at);
  if at <= s.updated_at then at := s.updated_at + interval '1 millisecond'; end if;
  update public.spaces set state = st, updated_at = at where id = sp;
  return jsonb_build_object('ok', true, 'updated_at', at, 'nos', case when l in ('P', 'R') then public.po_last(st) else '{}'::jsonb end, 'state', public.space_view(st, l, me));
end $$;
revoke all on function public.space_put(uuid, timestamptz, jsonb) from public, anon;
grant execute on function public.space_put(uuid, timestamptz, jsonb) to authenticated;

-- ============ the record itself: owner and co-founders only ============
drop policy if exists "members read space" on public.spaces;
drop policy if exists "writers update space" on public.spaces;
drop policy if exists "owners read space" on public.spaces;
drop policy if exists "owners update space" on public.spaces;
create policy "owners read space"   on public.spaces for select using (owner = auth.uid() or public.member_letter(id) = 'O');
create policy "owners update space" on public.spaces for update using (owner = auth.uid() or public.member_letter(id) = 'O');
-- an old copy of the app on a team member's phone must not make a second studio out of what it has cached
drop policy if exists "owner creates space" on public.spaces;
create policy "owner creates space" on public.spaces for insert with check (owner = auth.uid() and not exists (
  select 1 from public.space_members m where m.user_id = auth.uid() and lower(m.role) not in ('owner', 'co-founder')));
create or replace function public.space_new(nm text, st jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r public.spaces;
begin
  if auth.uid() is null then return null; end if;
  insert into public.spaces (owner, name, state) values (auth.uid(), left(nm, 200), coalesce(st, '{}'::jsonb)) returning * into r;
  return jsonb_build_object('id', r.id, 'updated_at', r.updated_at);
end $$;
revoke all on function public.space_new(text, jsonb) from public, anon;
grant execute on function public.space_new(text, jsonb) to authenticated;

-- a heartbeat every member may listen to: "something changed", without what
create table if not exists public.space_beat (space_id uuid primary key references public.spaces on delete cascade, at timestamptz not null default now());
alter table public.space_beat enable row level security;
revoke all on public.space_beat from anon, authenticated;
grant select on public.space_beat to authenticated;
drop policy if exists "members hear changes" on public.space_beat;
create policy "members hear changes" on public.space_beat for select using (public.member_letter(space_id) is not null);
create or replace function public.space_beat_now() returns trigger language plpgsql security definer set search_path = public as $$
begin insert into public.space_beat (space_id, at) values (new.id, new.updated_at) on conflict (space_id) do update set at = excluded.at; return new; end $$;
drop trigger if exists space_beat_now on public.spaces;
create trigger space_beat_now after insert or update on public.spaces for each row execute function public.space_beat_now();
insert into public.space_beat (space_id, at) select id, coalesce(updated_at, now()) from public.spaces on conflict do nothing;
do $$ begin if exists (select 1 from pg_publication where pubname = 'supabase_realtime') and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'space_beat') then alter publication supabase_realtime add table public.space_beat; end if; end $$;

-- ============ a copy of the studio as it was at the start of each of the last 7 days it was used ============
create table if not exists public.space_history (space_id uuid not null references public.spaces on delete cascade, day date not null, state jsonb not null, at timestamptz not null default now(), primary key (space_id, day));
alter table public.space_history enable row level security;
revoke all on public.space_history from anon, authenticated;
grant select on public.space_history to authenticated;
drop policy if exists "owners read history" on public.space_history;
create policy "owners read history" on public.space_history for select using (public.member_letter(space_id) = 'O');
create or replace function public.space_keep_day() returns trigger language plpgsql security definer set search_path = public as $$
declare d date := (now() at time zone 'Asia/Kolkata')::date;
begin
  if old.state is not null and not exists (select 1 from public.space_history h where h.space_id = old.id and h.day = d) then
    insert into public.space_history (space_id, day, state) values (old.id, d, old.state) on conflict do nothing;
    delete from public.space_history h where h.space_id = old.id and h.day < (select min(x.day) from (select day from public.space_history where space_id = old.id order by day desc limit 7) x);
  end if;
  return new;
end $$;
drop trigger if exists space_keep_day on public.spaces;
create trigger space_keep_day before update of state on public.spaces for each row execute function public.space_keep_day();
insert into public.space_history (space_id, day, state) select id, (now() at time zone 'Asia/Kolkata')::date, state from public.spaces where state is not null on conflict do nothing;

-- ============ the team list: only the owner decides who is what ============
create or replace function public.guard_members() returns trigger language plpgsql security definer set search_path = public as $$
declare sp uuid := coalesce(new.space_id, old.space_id); own boolean; boss boolean;
begin
  if auth.uid() is null then return coalesce(new, old); end if;             -- the SQL editor
  own := exists (select 1 from public.spaces s where s.id = sp and s.owner = auth.uid()); boss := own or public.member_letter(sp) = 'O';
  if tg_op = 'UPDATE' and new.space_id = old.space_id and lower(new.email) = lower(old.email) and new.role = old.role
     and (old.user_id is null and new.user_id = auth.uid() or old.user_id is not distinct from new.user_id) then return new; end if;      -- accepting an invitation
  if not boss then raise exception 'only the owner can change the team' using errcode = '42501'; end if;
  if tg_op = 'UPDATE' and (new.space_id <> old.space_id or (old.user_id is not null and new.user_id is distinct from old.user_id)) then raise exception 'not allowed' using errcode = '42501'; end if;
  -- owners and co-founders are made only by the studio's owner
  if not own and (lower(new.role) in ('owner', 'co-founder') or (tg_op = 'UPDATE' and lower(old.role) in ('owner', 'co-founder'))) and (tg_op = 'INSERT' or new.role <> old.role) then
    if tg_op = 'UPDATE' then new.role := old.role; return new; end if;
    if exists (select 1 from public.space_members m where m.space_id = sp and lower(m.email) = lower(new.email)) then return new; end if;      -- an upsert: the row is there, the update above decides
    raise exception 'only the owner can add a co-founder' using errcode = '42501'; end if;
  return new;
end $$;
drop trigger if exists guard_members on public.space_members;
create trigger guard_members before insert or update on public.space_members for each row execute function public.guard_members();
drop policy if exists "owner invites" on public.space_members;
create policy "owner invites" on public.space_members for insert with check (public.member_letter(space_id) = 'O');
drop policy if exists "claim my invite" on public.space_members;
create policy "claim my invite" on public.space_members for update using (
  lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')) or public.member_letter(space_id) = 'O');
drop policy if exists "read own membership" on public.space_members;
create policy "read own membership" on public.space_members for select using (
  user_id = auth.uid() or lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')) or public.member_letter(space_id) in ('O', 'H'));

-- ============ private to each person: notes, profile, reading ============
create table if not exists public.space_personal (
  space_id uuid not null references public.spaces on delete cascade, user_id uuid not null references auth.users on delete cascade,
  state jsonb not null default '{}'::jsonb, updated_at timestamptz not null default now(), primary key (space_id, user_id));
alter table public.space_personal enable row level security;
revoke all on public.space_personal from anon, authenticated;
grant select, insert, update, delete on public.space_personal to authenticated;
drop policy if exists "only me" on public.space_personal;
create policy "only me" on public.space_personal for all using (user_id = auth.uid()) with check (user_id = auth.uid() and public.member_letter(space_id) is not null);

-- ============ photos and files: only those in the person's own view ============
create or replace function public.my_media()
returns text[] language plpgsql stable security definer set search_path = public as $$
declare a text[] := '{}'; s record; l text; me text; vis text[]; red jsonb;
begin
  for s in select sp.id, sp.state from public.spaces sp join public.space_members m on m.space_id = sp.id and m.user_id = auth.uid() loop
    l := public.member_letter(s.id); if l is null or l = 'O' then continue; end if;
    me := public.member_key(s.state, l);
    -- only what can hold a file, and what decides whose it is: the rest of the record is not worth reading for a photo
    select jsonb_object_agg(e.key, e.value) into red from jsonb_each(s.state) e where e.key in ('projTeam', 'clientOf', 'killedSites', 'extraPeople', 'invites', 'removed', 'access') or (e.key = 'quotes' and l = 'S') or position('sb:' in e.value::text) > 0;
    a := a || coalesce((select array_agg(distinct x.m[1]) from regexp_matches(public.space_view(coalesce(red, '{}'::jsonb), l, me)::text, 'sb:([0-9a-f-]{36}/[A-Za-z0-9._/-]+)', 'g') x(m)), '{}');
    -- what a vendor of their projects has just sent, before it is part of the studio's record
    if l in ('P', 'D', 'R') then vis := public.member_sites(s.state, l, me);
      a := a || coalesce((select array_agg(distinct q.p) from public.vendor_actions v cross join lateral jsonb_array_elements(jarr(v.payload -> 'files')) f(e) cross join lateral (values (f.e ->> 'p'), (f.e ->> 't')) q(p)
        where v.space_id = s.id and v.kind in ('v_msg', 'v_file') and v.at > now() - interval '30 days' and starts_with(q.p, s.id::text || '/vp/' || v.token || '/') and split_part(coalesce(v.payload ->> 'room', ''), '~', 1) = any (vis)), '{}');
    end if;
  end loop; return a;
end $$;
revoke all on function public.my_media() from public, anon;
grant execute on function public.my_media() to authenticated;
create or replace function public.uuid_or_null(t text) returns uuid language plpgsql immutable as $$ begin return t::uuid; exception when others then return null; end $$;
drop policy if exists "space media read"   on storage.objects;
drop policy if exists "space media write"  on storage.objects;
drop policy if exists "space media delete" on storage.objects;
create or replace function public.my_upload(o jsonb) returns boolean language sql stable as $$ select auth.uid() is not null and auth.uid()::text in (o ->> 'owner_id', o ->> 'owner') $$;
create policy "space media read" on storage.objects for select to authenticated using (bucket_id = 'airup-media' and (
  public.member_letter(public.uuid_or_null((storage.foldername(name))[1])) = 'O'
  or (public.member_letter(public.uuid_or_null((storage.foldername(name))[1])) is not null and (public.my_upload(to_jsonb(objects)) or name = any ((select public.my_media())::text[])))));
create policy "space media write" on storage.objects for insert to authenticated with check (bucket_id = 'airup-media' and public.member_letter(public.uuid_or_null((storage.foldername(name))[1])) is not null);
create policy "space media delete" on storage.objects for delete to authenticated using (bucket_id = 'airup-media' and (
  public.member_letter(public.uuid_or_null((storage.foldername(name))[1])) = 'O'
  or (public.member_letter(public.uuid_or_null((storage.foldername(name))[1])) in ('P', 'D', 'U', 'R', 'S') and (public.my_upload(to_jsonb(objects)) or name = any ((select public.my_media())::text[])))));

-- ============ client portals and vendor pages ============
-- client portals carry invoices and amounts: owner and co-founders only. Vendor pages are updated through vendor_put,
-- which changes the caller's own projects and leaves the vendor's other projects (and hidden payments) as they are.
drop policy if exists "studio manages its portals" on public.portal_shares;
create policy "studio manages its portals" on public.portal_shares for all using (public.member_letter(space_id) = 'O') with check (public.member_letter(space_id) = 'O');
drop policy if exists "studio reads portal actions" on public.portal_actions;
drop policy if exists "studio marks portal actions" on public.portal_actions;
create policy "studio reads portal actions" on public.portal_actions for select using (public.member_letter(space_id) = 'O');
create policy "studio marks portal actions" on public.portal_actions for update using (public.member_letter(space_id) = 'O');

create or replace function public.my_sites(sp uuid)
returns text[] language plpgsql stable security definer set search_path = public as $$
declare l text := public.member_letter(sp); st jsonb;
begin if l is null then return '{}'; end if; select state into st from public.spaces where id = sp; return public.member_sites(st, l, public.member_key(st, l)); end $$;
revoke all on function public.my_sites(uuid) from public, anon;
grant execute on function public.my_sites(uuid) to authenticated;
drop policy if exists "studio reads vendor actions" on public.vendor_actions;
drop policy if exists "studio marks vendor actions" on public.vendor_actions;
create policy "studio reads vendor actions" on public.vendor_actions for select using (
  public.member_letter(space_id) = 'O' or (public.member_letter(space_id) in ('P', 'D', 'R') and (kind <> 'v_pay' or public.member_letter(space_id) <> 'D') and split_part(coalesce(payload ->> 'room', ''), '~', 1) = any (public.my_sites(space_id))));
create policy "studio marks vendor actions" on public.vendor_actions for update using (
  public.member_letter(space_id) = 'O' or (public.member_letter(space_id) in ('P', 'D', 'R') and (kind <> 'v_pay' or public.member_letter(space_id) <> 'D') and split_part(coalesce(payload ->> 'room', ''), '~', 1) = any (public.my_sites(space_id))));

create or replace function public.vendor_put(sp uuid, t text, em text, lk boolean, d jsonb)
returns boolean language plpgsql security definer set search_path = public as $$
declare l text := public.member_letter(sp); st jsonb; vis text[]; r public.portal_shares; have boolean; rooms jsonb; old jsonb;
begin
  if l is null or l not in ('O', 'P', 'D', 'R') or length(coalesce(t, '')) < 24 or coalesce(d ->> 'kind', '') <> 'vendor' or pg_column_size(d) > 8000000 then return false; end if;
  select * into r from public.portal_shares where token = t for update; have := found;
  if have and (r.space_id <> sp or coalesce(r.data ->> 'kind', '') <> 'vendor') then return false; end if;
  if l <> 'O' then
    select state into st from public.spaces where id = sp;
    if not exists (select 1 from jsonb_each(jobj(st -> 'vendors')) v where v.value ->> 'token' = t) then return false; end if;
    vis := public.member_sites(st, l, public.member_key(st, l)); old := case when have then jarr(r.data -> 'rooms') else '[]'::jsonb end;
    select coalesce(jsonb_agg(z.e), '[]'::jsonb) into rooms from (
      select o.e from jsonb_array_elements(old) o(e) where not (split_part(coalesce(o.e ->> 'id', ''), '~', 1) = any (vis))
      union all
      select case when l = 'D' then n.e || jsonb_build_object('pay', coalesce((select o.e -> 'pay' from jsonb_array_elements(old) o(e) where o.e ->> 'id' = n.e ->> 'id' limit 1), '{"amount":0,"paid":0,"due":0,"rows":[],"list":[],"pos":[]}'::jsonb)) else n.e end
        from jsonb_array_elements(jarr(d -> 'rooms')) n(e) where split_part(coalesce(n.e ->> 'id', ''), '~', 1) = any (vis)) z;
    d := jsonb_set(d, '{rooms}', rooms);
    if have then lk := r.link_on; if l = 'D' or exists (select 1 from jsonb_array_elements(old) o(e) where not (split_part(coalesce(o.e ->> 'id', ''), '~', 1) = any (vis))) then em := r.email; end if; else lk := false; end if;
    if have and r.revoked then return false; end if;
  end if;
  insert into public.portal_shares (token, space_id, site_id, data, revoked, updated_at, email, link_on) values (t, sp, 'vendor:' || right(t, 8), d, false, now(), lower(trim(em)), coalesce(lk, false))
    on conflict (token) do update set data = excluded.data, updated_at = excluded.updated_at, email = excluded.email, link_on = excluded.link_on, revoked = false;
  return true;
end $$;
revoke all on function public.vendor_put(uuid, text, text, boolean, jsonb) from public, anon;
grant execute on function public.vendor_put(uuid, text, text, boolean, jsonb) to authenticated;

-- the studio's record opens only by the two rules above: an older rule under another name would let the whole team read all of it
do $$ declare p record; begin
  for p in select policyname from pg_policies where schemaname = 'public' and tablename = 'spaces' and cmd in ('SELECT', 'UPDATE', 'ALL') and policyname not in ('owners read space', 'owners update space') loop
    execute format('drop policy %I on public.spaces', p.policyname);
  end loop;
end $$;

notify pgrst, 'reload schema';

-- done: the rules now in force, one line each
select tablename, policyname, cmd from pg_policies
 where (schemaname = 'public' and (tablename like 'space%' or tablename in ('portal_shares', 'portal_actions', 'vendor_actions'))) or (schemaname = 'storage' and tablename = 'objects') order by 1, 2;
