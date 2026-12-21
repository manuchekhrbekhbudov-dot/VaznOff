-- VaznOff — ҷадвалҳои пайгирӣ: вазн, андозаҳо, аксҳо, хоб/қадам, хӯрок, хабарҳо, AI, нишонҳо,
-- рамзҳои Telegram ва барқарории парол.
-- Ҷадвалҳои барномаи тренировка, меню, шаблонҳо ва тақвим дар марҳилаҳои 2, 3 ва 5 илова мешаванд.

-- ---------------------------------------------------------------
-- Вазн. Ҳам мизоҷ ва ҳам тренер менависанд; агар ҳар ду бошад, вазни тренер асосӣ аст.
-- ---------------------------------------------------------------
create table public.weight_logs (
  id bigserial primary key,
  client_id uuid not null references public.profiles(id) on delete cascade,
  log_date date not null,
  weight numeric(4,1) not null check (weight between 30 and 300),
  entered_by uuid references public.profiles(id) on delete set null,
  by_trainer boolean not null default false,
  created_at timestamptz not null default now(),
  unique (client_id, log_date, by_trainer)
);

create or replace view public.effective_weights with (security_invoker = true) as
select distinct on (client_id, log_date)
  client_id, log_date, weight, by_trainer
from public.weight_logs
order by client_id, log_date, by_trainer desc;

-- ---------------------------------------------------------------
-- Андозаҳо (см), ҳар 2 ҳафта
-- ---------------------------------------------------------------
create table public.measurements (
  id bigserial primary key,
  client_id uuid not null references public.profiles(id) on delete cascade,
  measured_on date not null,
  waist numeric(4,1) check (waist between 40 and 250),
  chest numeric(4,1) check (chest between 50 and 250),
  arm numeric(4,1) check (arm between 15 and 80),
  thigh numeric(4,1) check (thigh between 25 and 120),
  neck numeric(4,1) check (neck between 25 and 70),
  entered_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (client_id, measured_on),
  check (coalesce(waist, chest, arm, thigh, neck) is not null)
);

-- ---------------------------------------------------------------
-- Аксҳои «пеш ва баъд» — ТАНҲО худи мизоҷ. Тренер ва админ дастрасӣ надоранд.
-- ---------------------------------------------------------------
create table public.progress_photos (
  id bigserial primary key,
  client_id uuid not null references public.profiles(id) on delete cascade,
  taken_on date not null,
  front_path text,
  side_path text,
  created_at timestamptz not null default now(),
  check (coalesce(front_path, side_path) is not null)
);

-- ---------------------------------------------------------------
-- Хоб ва қадамҳо
-- ---------------------------------------------------------------
create table public.daily_metrics (
  client_id uuid not null references public.profiles(id) on delete cascade,
  day date not null,
  sleep_hours numeric(3,1) check (sleep_hours between 0 and 24),
  steps int check (steps between 0 and 100000),
  updated_at timestamptz not null default now(),
  primary key (client_id, day)
);
create trigger daily_metrics_touch before update on public.daily_metrics
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------
-- Хӯроки хӯрдашуда (рақамҳо ҳангоми сабт нусха мешаванд, то таърих иваз нашавад)
-- ---------------------------------------------------------------
create table public.food_logs (
  id bigserial primary key,
  client_id uuid not null references public.profiles(id) on delete cascade,
  eaten_on date not null,
  meal public.meal_type not null,
  food_id int references public.foods(id) on delete set null,
  custom_name text check (custom_name is null or char_length(custom_name) <= 120),
  portion_size text check (portion_size in ('small', 'medium', 'large', 'custom')),
  grams numeric(6,1) check (grams is null or grams between 1 and 3000),
  kcal numeric(6,1) not null check (kcal between 0 and 10000),
  protein numeric(5,1) check (protein between 0 and 1000),
  fat numeric(5,1) check (fat between 0 and 1000),
  carb numeric(5,1) check (carb between 0 and 1000),
  from_menu boolean not null default false,
  source text not null default 'web' check (source in ('web', 'telegram')),
  photo_path text,
  ai_estimate jsonb,
  ai_confirmed boolean,
  trainer_comment text check (trainer_comment is null or char_length(trainer_comment) <= 500),
  trainer_comment_at timestamptz,
  created_at timestamptz not null default now(),
  check (food_id is not null or custom_name is not null or photo_path is not null)
);
create index food_logs_client_day on public.food_logs (client_id, eaten_on);

-- Тренер танҳо шарҳ менависад
create or replace function public.guard_food_logs()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or public.is_admin() or auth.uid() = old.client_id then
    if auth.uid() = old.client_id and (new.trainer_comment is distinct from old.trainer_comment) then
      raise exception 'Шарҳро танҳо тренер менависад' using errcode = '42501';
    end if;
    return new;
  end if;
  if (to_jsonb(new) - array['trainer_comment','trainer_comment_at'])
     is distinct from (to_jsonb(old) - array['trainer_comment','trainer_comment_at']) then
    raise exception 'Тренер танҳо шарҳ навишта метавонад' using errcode = '42501';
  end if;
  new.trainer_comment_at := now();
  return new;
end $$;
create trigger food_logs_guard before update on public.food_logs
  for each row execute function public.guard_food_logs();

-- ---------------------------------------------------------------
-- Хабарҳо (зангӯлача). Сервер менависад; корбар мехонад ва «хондашуда» қайд мекунад.
-- ---------------------------------------------------------------
create table public.notifications (
  id bigserial primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null,
  title text not null,
  body text,
  data jsonb not null default '{}',
  read_at timestamptz,
  telegram_sent_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user on public.notifications (user_id, created_at desc);

create or replace function public.guard_notifications()
returns trigger language plpgsql as $$
begin
  if auth.uid() is not null and
     (to_jsonb(new) - 'read_at') is distinct from (to_jsonb(old) - 'read_at') then
    raise exception 'Танҳо «хондашуда» қайд кардан мумкин аст' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger notifications_guard before update on public.notifications
  for each row execute function public.guard_notifications();

-- ---------------------------------------------------------------
-- Саволҳо ба ёрдамчии AI
-- ---------------------------------------------------------------
create table public.ai_messages (
  id bigserial primary key,
  client_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null default 'question' check (kind in ('question', 'food_photo')),
  question text not null,
  answer text,
  status text not null default 'answered'
    check (status in ('answered', 'unknown', 'health', 'escalated', 'admin_answered')),
  admin_reply text,
  admin_replied_at timestamptz,
  model text,
  input_tokens int,
  output_tokens int,
  cost_usd numeric(10,6),
  created_at timestamptz not null default now()
);
create index ai_messages_client_day on public.ai_messages (client_id, created_at);

-- ---------------------------------------------------------------
-- Нишонҳо
-- ---------------------------------------------------------------
create table public.badges (
  client_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null,                -- workouts_7, workouts_30, workouts_100, kg_5, kg_10, goal_reached ...
  awarded_at timestamptz not null default now(),
  primary key (client_id, kind)
);

-- ---------------------------------------------------------------
-- Рамзҳои якдафъаина (танҳо сервер бо service_role истифода мебарад)
-- ---------------------------------------------------------------
create table public.telegram_link_codes (
  code text primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  expires_at timestamptz not null default now() + interval '15 minutes',
  used_at timestamptz
);

create table public.password_reset_codes (
  id bigserial primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  code_hash text not null,
  expires_at timestamptz not null default now() + interval '15 minutes',
  attempts smallint not null default 0,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------
alter table public.weight_logs enable row level security;
alter table public.measurements enable row level security;
alter table public.progress_photos enable row level security;
alter table public.daily_metrics enable row level security;
alter table public.food_logs enable row level security;
alter table public.notifications enable row level security;
alter table public.ai_messages enable row level security;
alter table public.badges enable row level security;
alter table public.telegram_link_codes enable row level security;   -- бе policy: танҳо сервер
alter table public.password_reset_codes enable row level security;  -- бе policy: танҳо сервер

-- вазн: мизоҷ сабтҳои худро, тренер сабтҳои тренериро барои мизоҷаш
create policy weight_select on public.weight_logs for select using (
  client_id = auth.uid() or public.is_trainer_of(client_id) or public.is_admin()
);
create policy weight_client_write on public.weight_logs for all
  using (client_id = auth.uid() and not by_trainer)
  with check (client_id = auth.uid() and not by_trainer and entered_by = auth.uid());
create policy weight_trainer_write on public.weight_logs for all
  using (public.is_trainer_of(client_id) and by_trainer)
  with check (public.is_trainer_of(client_id) and by_trainer and entered_by = auth.uid());

-- андозаҳо
create policy measurements_select on public.measurements for select using (
  client_id = auth.uid() or public.is_trainer_of(client_id) or public.is_admin()
);
create policy measurements_write on public.measurements for all
  using (client_id = auth.uid() or public.is_trainer_of(client_id))
  with check ((client_id = auth.uid() or public.is_trainer_of(client_id)) and entered_by = auth.uid());

-- аксҳои пеш/баъд — фақат соҳиб (ҳатто админ policy надорад)
create policy progress_photos_owner on public.progress_photos for all
  using (client_id = auth.uid()) with check (client_id = auth.uid());

-- хоб ва қадамҳо
create policy daily_metrics_select on public.daily_metrics for select using (
  client_id = auth.uid() or public.is_trainer_of(client_id) or public.is_admin()
);
create policy daily_metrics_owner on public.daily_metrics for all
  using (client_id = auth.uid()) with check (client_id = auth.uid());

-- хӯрок
create policy food_logs_select on public.food_logs for select using (
  client_id = auth.uid() or public.is_trainer_of(client_id) or public.is_admin()
);
create policy food_logs_owner on public.food_logs for all
  using (client_id = auth.uid()) with check (client_id = auth.uid());
create policy food_logs_trainer_comment on public.food_logs for update
  using (public.is_trainer_of(client_id)) with check (public.is_trainer_of(client_id));

-- хабарҳо
create policy notifications_select on public.notifications for select using (user_id = auth.uid());
create policy notifications_mark_read on public.notifications for update
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- AI: мизоҷ, тренераш ва админ мебинанд; сабт танҳо аз сервер
create policy ai_messages_select on public.ai_messages for select using (
  client_id = auth.uid() or public.is_trainer_of(client_id) or public.is_admin()
);

-- нишонҳо: сервер медиҳад
create policy badges_select on public.badges for select using (
  client_id = auth.uid() or public.is_trainer_of(client_id) or public.is_admin()
);
