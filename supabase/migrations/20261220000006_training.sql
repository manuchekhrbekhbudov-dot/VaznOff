-- VaznOff — Марҳилаи 2: тренировка
--   workouts          — тренировкаи як рӯз (нақша ҳангоми оғоз нигоҳ дошта мешавад)
--   exercise_logs     — ҳар машқи иҷрошуда: вазн, баҳо («Осон / Мӯътадил / Душвор»)
--   exercise_weights  — вазни ҷории ҳар машқ барои мизоҷ (таърих дар exercise_logs)

create type public.workout_status as enum ('planned', 'done', 'missed');
create type public.fatigue_level as enum ('low', 'medium', 'high');
create type public.exercise_rating as enum ('easy', 'ok', 'hard');
create type public.weight_source as enum ('auto', 'client', 'trainer');

alter table public.client_profiles
  add column deload_until date,                 -- ҳафтаи сабук (вазн 20% камтар) то ин сана
  add column deload_offered_on date,            -- охирин бор кай пешниҳод шуд
  add column level_offer public.fitness_level,  -- пешниҳоди баланд кардани сатҳ (мизоҷ тасдиқ мекунад)
  add column weight_test_started_on date;       -- оғози ҳафтаи санҷиши вазни гантел

create table public.workouts (
  id bigserial primary key,
  client_id uuid not null references public.profiles(id) on delete cascade,
  workout_date date not null,
  status public.workout_status not null default 'planned',
  plan jsonb not null default '{}',
  minutes_planned smallint,
  started_at timestamptz,
  finished_at timestamptz,
  fatigue public.fatigue_level,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (client_id, workout_date)
);
create index workouts_client_date on public.workouts (client_id, workout_date desc);
create trigger workouts_touch before update on public.workouts
  for each row execute function public.touch_updated_at();

create table public.exercise_logs (
  id bigserial primary key,
  client_id uuid not null references public.profiles(id) on delete cascade,
  workout_id bigint not null references public.workouts(id) on delete cascade,
  exercise_id int not null references public.exercises(id),
  log_date date not null,
  weight_kg numeric(5,1) check (weight_kg is null or weight_kg between 0.5 and 300),
  sets smallint check (sets is null or sets between 1 and 10),
  reps text,
  rating public.exercise_rating,
  failed_test boolean not null default false,   -- 12 такрорро бо техникаи дуруст натавонист
  created_at timestamptz not null default now(),
  unique (workout_id, exercise_id)
);
create index exercise_logs_client_ex on public.exercise_logs (client_id, exercise_id, log_date desc);

create table public.exercise_weights (
  client_id uuid not null references public.profiles(id) on delete cascade,
  exercise_id int not null references public.exercises(id) on delete cascade,
  weight_kg numeric(5,1) check (weight_kg is null or weight_kg between 0.5 and 300),
  reps_bonus smallint not null default 0 check (reps_bonus between -6 and 10),  -- барои машқҳои бе вазн
  set_by public.weight_source not null default 'auto',
  updated_at timestamptz not null default now(),
  primary key (client_id, exercise_id)
);
create trigger exercise_weights_touch before update on public.exercise_weights
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------
-- Ҳимоя: мизоҷ санаи тренировкаро иваз карда наметавонад ва «гузаронида шуд»-ро
-- худаш намегузорад (онро танҳо вазифаи шабона мегузорад).
-- ---------------------------------------------------------------
create or replace function public.guard_workouts()
returns trigger language plpgsql as $$
begin
  if public.is_admin() or auth.uid() is null then
    return new;
  end if;
  if tg_op = 'INSERT' then
    if new.status = 'missed' then
      raise exception 'Ин амал манъ аст';
    end if;
    return new;
  end if;
  if new.client_id <> old.client_id or new.workout_date <> old.workout_date then
    raise exception 'Санаи тренировкаро иваз кардан мумкин нест';
  end if;
  if new.status = 'missed' and old.status <> 'missed' then
    raise exception 'Ин амал манъ аст';
  end if;
  return new;
end $$;
create trigger workouts_guard before insert or update on public.workouts
  for each row execute function public.guard_workouts();

-- ---------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------
alter table public.workouts enable row level security;
alter table public.exercise_logs enable row level security;
alter table public.exercise_weights enable row level security;

create policy workouts_select on public.workouts for select using (
  client_id = auth.uid() or public.is_trainer_of(client_id) or public.is_admin());
create policy workouts_insert on public.workouts for insert to authenticated with check (
  client_id = auth.uid() and public.current_role_name() = 'client');
create policy workouts_update on public.workouts for update to authenticated
  using (client_id = auth.uid()) with check (client_id = auth.uid());

create policy exercise_logs_select on public.exercise_logs for select using (
  client_id = auth.uid() or public.is_trainer_of(client_id) or public.is_admin());
create policy exercise_logs_insert on public.exercise_logs for insert to authenticated with check (
  client_id = auth.uid()
  and exists (select 1 from public.workouts w where w.id = workout_id and w.client_id = auth.uid()));
create policy exercise_logs_update on public.exercise_logs for update to authenticated
  using (client_id = auth.uid()) with check (client_id = auth.uid());

-- Тренер вазнҳоро мебинад; тағйири вазн аз ҷониби тренер — дар Марҳилаи 5
create policy exercise_weights_select on public.exercise_weights for select using (
  client_id = auth.uid() or public.is_trainer_of(client_id) or public.is_admin());
create policy exercise_weights_insert on public.exercise_weights for insert to authenticated with check (
  client_id = auth.uid() and set_by <> 'trainer');
create policy exercise_weights_update on public.exercise_weights for update to authenticated
  using (client_id = auth.uid()) with check (client_id = auth.uid() and set_by <> 'trainer');

-- ---------------------------------------------------------------
-- Тренировкаҳои гузаронидашуда (вазифаи шабона)
--   1) рӯзи тренировкае, ки иҷро нашуд → status = 'missed' (дар экран сурх)
--   2) агар 3 рӯзи тренировка пай дар пай гузаронда шавад → паёми меҳрубон ба мизоҷ
--      ва хабар ба тренер (як бор барои ҳар силсила)
-- Тренировкаҳо ҷамъ намешаванд: барнома аз рӯзи навбатӣ муқаррарӣ идома меёбад.
-- ---------------------------------------------------------------
create or replace function public.mark_missed_workouts(p_day date)
returns int language plpgsql security definer set search_path = public as $$
declare
  c record;
  n int := 0;
  last3 public.workout_status[];
  trainer uuid;
begin
  for c in
    select cp.user_id, cp.training_days, p.full_name
    from public.client_profiles cp
    join public.profiles p on p.id = cp.user_id
    where p.status = 'active'
      and extract(isodow from p_day)::int = any (cp.training_days)
      and cp.created_at::date <= p_day
  loop
    insert into public.workouts (client_id, workout_date, status)
    values (c.user_id, p_day, 'missed')
    on conflict (client_id, workout_date) do update
      set status = 'missed'
      where public.workouts.status = 'planned';
    if found then n := n + 1; end if;

    -- охирин 3 рӯзи тренировка (то p_day)
    select array_agg(st order by d desc) into last3
    from (
      select d::date as d, coalesce(w.status, 'missed') as st
      from generate_series(p_day - 27, p_day, interval '1 day') d
      left join public.workouts w on w.client_id = c.user_id and w.workout_date = d::date
      where extract(isodow from d)::int = any (c.training_days)
        and d::date >= (select created_at::date from public.client_profiles where user_id = c.user_id)
      order by d desc
      limit 3
    ) t;

    if array_length(last3, 1) = 3 and last3 = array['missed','missed','missed']::public.workout_status[]
       and not exists (
         select 1 from public.notifications
         where user_id = c.user_id and kind = 'missed_3' and created_at > (p_day - 6)::timestamptz) then
      insert into public.notifications (user_id, kind, title, body)
      values (c.user_id, 'missed_3', 'Мо шуморо интизорем 💚',
        'Се тренировкаи охирин гузаронда шуд. Ҳеҷ гап не — имрӯз аз нав оғоз кунем! Ҳатто 20 дақиқа ҳам фоида дорад.');
      select trainer_id into trainer from public.trainer_clients
      where client_id = c.user_id and status = 'active' limit 1;
      if trainer is not null then
        insert into public.notifications (user_id, kind, title, body, data)
        values (trainer, 'client_missed_3', 'Мизоҷ 3 тренировкаро гузаронд',
          c.full_name || ' се тренировкаи охиринро иҷро накард. Шояд ба ӯ дастгирӣ лозим бошад.',
          jsonb_build_object('client_id', c.user_id));
      end if;
    end if;
  end loop;
  return n;
end $$;
revoke all on function public.mark_missed_workouts(date) from public, anon, authenticated;

-- Ҳар шаб соати 00:05 (Душанбе = UTC+5 → 19:05 UTC) рӯзи гузаштаро месанҷад
create extension if not exists pg_cron;
select cron.schedule(
  'vaznoff-missed-workouts',
  '5 19 * * *',
  $$select public.mark_missed_workouts((now() at time zone 'Asia/Dushanbe')::date - 1)$$
);
