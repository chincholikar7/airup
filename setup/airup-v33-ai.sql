-- AirUP v33: a daily AI allowance per person, so a busy launch cannot run up a bill.
-- Run once in Supabase: SQL Editor › New query › paste › Run. Safe to run again.
-- The AI function (ai-function-code.txt v2) calls ai_take() before every request.

create table if not exists public.ai_usage (
  user_id uuid not null references auth.users on delete cascade,
  day     date not null,
  calls   int  not null default 0,
  primary key (user_id, day)
);
alter table public.ai_usage enable row level security;
drop policy if exists "read own ai usage" on public.ai_usage;
create policy "read own ai usage" on public.ai_usage for select using (user_id = auth.uid());

-- counts one request for the signed-in person today (India time) and says whether it is within the limit
create or replace function public.ai_take(lim int)
returns jsonb language plpgsql security definer set search_path = public as $$
declare d date := (now() at time zone 'Asia/Kolkata')::date; n int;
begin
  if auth.uid() is null then return jsonb_build_object('ok', false, 'used', 0, 'limit', lim); end if;
  insert into public.ai_usage (user_id, day, calls) values (auth.uid(), d, 1)
    on conflict (user_id, day) do update set calls = public.ai_usage.calls + 1
    returning calls into n;
  if n > greatest(coalesce(lim, 0), 0) then
    update public.ai_usage set calls = calls - 1 where user_id = auth.uid() and day = d;
    return jsonb_build_object('ok', false, 'used', n - 1, 'limit', lim);
  end if;
  return jsonb_build_object('ok', true, 'used', n, 'limit', lim);
end $$;
revoke all on function public.ai_take(int) from public;
grant execute on function public.ai_take(int) to authenticated;
