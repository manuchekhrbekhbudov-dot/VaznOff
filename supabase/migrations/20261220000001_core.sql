-- VaznOff — Марҳилаи 0: ҷадвалҳои асосӣ, нақшҳо ва ҳуқуқҳои дастрасӣ (RLS)
-- Минтақаи вақт: Asia/Dushanbe (UTC+5)

alter database postgres set timezone to 'Asia/Dushanbe';

-- ---------------------------------------------------------------
-- Навъҳо (enums)
-- ---------------------------------------------------------------
create type public.user_role as enum ('client', 'trainer', 'admin');
create type public.account_status as enum ('active', 'blocked');
create type public.train_location as enum ('gym', 'home');
create type public.fitness_level as enum ('beginner', 'intermediate', 'advanced');
create type public.muscle_group as enum ('legs', 'chest', 'back', 'shoulders', 'arms', 'core', 'full_body');
create type public.equipment as enum ('gym', 'dumbbell', 'band', 'pullup_bar', 'none');
create type public.pain_area as enum ('knee', 'back', 'shoulder');
create type public.link_status as enum ('pending', 'active', 'ended', 'rejected');
create type public.meal_type as enum ('breakfast', 'lunch', 'dinner', 'snack');
create type public.goal_mode as enum ('loss', 'maintenance');

-- ---------------------------------------------------------------
-- Ёрирасонҳо
-- ---------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------------------------------------------------------------
-- Шаҳрҳо ва залҳо
-- ---------------------------------------------------------------
create table public.cities (
  id smallserial primary key,
  name text not null unique,
  sort smallint not null default 100
);

create table public.gyms (
  id serial primary key,
  city_id smallint not null references public.cities(id),
  name text not null check (char_length(btrim(name)) between 2 and 80),
  approved boolean not null default false,
  merged_into_id int references public.gyms(id) on delete set null,
  created_by uuid,                       -- FK баъд аз profiles илова мешавад
  created_at timestamptz not null default now()
);
create unique index gyms_city_name_uq on public.gyms (city_id, lower(btrim(name)));

-- ---------------------------------------------------------------
-- Профилҳо
-- ---------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role public.user_role not null,
  full_name text not null check (char_length(btrim(full_name)) between 2 and 80),
  phone text not null unique check (phone ~ '^\+992[0-9]{9}$'),
  phone2 text check (phone2 is null or phone2 ~ '^\+992[0-9]{9}$'),
  status public.account_status not null default 'active',
  telegram_chat_id bigint unique,
  telegram_verified boolean not null default false,
  consent_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

alter table public.gyms
  add constraint gyms_created_by_fk foreign key (created_by) references public.profiles(id) on delete set null;

create table public.client_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  birth_year smallint not null,
  height_cm numeric(4,1) not null check (height_cm between 140 and 220),
  start_weight numeric(4,1) not null check (start_weight between 40 and 250),
  goal_weight numeric(4,1) not null check (goal_weight between 40 and 250),
  city_id smallint not null references public.cities(id),
  train_location public.train_location not null,
  gym_id int references public.gyms(id) on delete set null,
  home_equipment public.equipment[] not null default '{}',
  level public.fitness_level not null,
  stage smallint not null default 1 check (stage between 1 and 4),
  stage_started_on date not null default current_date,
  -- рӯзҳои ҳафта: 1 = Душанбе ... 7 = Якшанбе
  training_days smallint[] not null check (
    cardinality(training_days) between 1 and 7
    and training_days <@ array[1,2,3,4,5,6,7]::smallint[]
  ),
  training_time time not null,
  weigh_day smallint not null default 1 check (weigh_day between 1 and 7),
  health_heart boolean not null default false,
  health_bp boolean not null default false,
  health_diabetes boolean not null default false,
  health_joint boolean not null default false,
  pain_areas public.pain_area[] not null default '{}',
  health_notes text check (health_notes is null or char_length(health_notes) <= 1000),
  -- мақсади ҳафтаинае, ки тренер муқаррар кардааст (0,5–1,5 %). null = худкор аз рӯи BMI
  weekly_goal_pct numeric(3,2) check (weekly_goal_pct is null or weekly_goal_pct between 0.5 and 1.5),
  mode public.goal_mode not null default 'loss',
  leaderboard_public boolean not null default false,
  remind_breakfast time not null default '09:00',
  remind_lunch time not null default '13:30',
  remind_dinner time not null default '20:00',
  notify_prefs jsonb not null default
    '{"workout":true,"meals":true,"weight":true,"measurements":true,"weekly_report":true}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint client_birth_year_sane check (birth_year between 1900 and 2100),
  constraint client_gym_matches_location check (train_location = 'gym' or gym_id is null)
);
create trigger client_profiles_touch before update on public.client_profiles
  for each row execute function public.touch_updated_at();

-- Синну сол ҳангоми сабт ё иваз аз 18 то 80 (дар CHECK now() истифода намешавад)
create or replace function public.check_client_age()
returns trigger language plpgsql as $$
declare v_age int := extract(year from now() at time zone 'Asia/Dushanbe')::int - new.birth_year;
begin
  if tg_op = 'INSERT' or new.birth_year is distinct from old.birth_year then
    if v_age < 18 or v_age > 80 then
      raise exception 'Синну сол бояд аз 18 то 80 бошад' using errcode = '23514';
    end if;
  end if;
  return new;
end $$;
create trigger client_profiles_age before insert or update on public.client_profiles
  for each row execute function public.check_client_age();

create table public.trainer_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  city_id smallint references public.cities(id),
  gym_id int references public.gyms(id) on delete set null,
  experience_years smallint not null default 0 check (experience_years between 0 and 60),
  bio text check (bio is null or char_length(bio) <= 1000),
  approved boolean not null default false,
  approved_at timestamptz,
  invite_code text not null unique
    default upper(substr(md5(gen_random_uuid()::text), 1, 6)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trainer_profiles_touch before update on public.trainer_profiles
  for each row execute function public.touch_updated_at();

create table public.trainer_clients (
  id bigserial primary key,
  trainer_id uuid not null references public.profiles(id) on delete cascade,
  client_id uuid not null references public.profiles(id) on delete cascade,
  status public.link_status not null default 'pending',
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  ended_at timestamptz,
  check (trainer_id <> client_id)
);
-- як мизоҷ дар як вақт танҳо як тренери фаъол ё дархости фаъол дорад
create unique index trainer_clients_one_open on public.trainer_clients (client_id)
  where status in ('pending', 'active');
create index trainer_clients_trainer on public.trainer_clients (trainer_id, status);

-- ---------------------------------------------------------------
-- Функсияҳои санҷиши ҳуқуқ (security definer, то RLS-ро давр зананд)
-- ---------------------------------------------------------------
create or replace function public.current_role_name()
returns public.user_role language sql stable security definer set search_path = '' as $$
  select p.role from public.profiles p where p.id = auth.uid() and p.status = 'active'
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin' and p.status = 'active'
  )
$$;

create or replace function public.is_trainer_of(p_client uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.trainer_clients tc
    join public.profiles t on t.id = tc.trainer_id
    where tc.trainer_id = auth.uid() and tc.client_id = p_client
      and tc.status = 'active' and t.status = 'active'
  )
$$;

create or replace function public.is_client_of(p_trainer uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.trainer_clients tc
    where tc.client_id = auth.uid() and tc.trainer_id = p_trainer and tc.status = 'active'
  )
$$;

-- ---------------------------------------------------------------
-- Сохтани профил ҳангоми сабти ном
-- Нақши «admin» тавассути сабти ном сохта намешавад.
-- ---------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_role text := coalesce(new.raw_user_meta_data->>'role', '');
begin
  -- app_metadata-ро танҳо сервер бо калиди service_role гузошта метавонад (на корбар).
  -- Ҳамин тавр админ танҳо бо скрипти scripts/create-admin.ts сохта мешавад.
  if new.raw_app_meta_data->>'vaznoff_role' = 'admin' then
    v_role := 'admin';
  elsif v_role not in ('client', 'trainer') then
    raise exception 'Нақши нодуруст: %', v_role using errcode = '22023';
  end if;
  if coalesce((new.raw_user_meta_data->>'consent')::boolean, false) is not true then
    raise exception 'Розигӣ лозим аст' using errcode = '22023';
  end if;
  -- логини дохилӣ: рақами телефон бе «+» @phone.vaznoff.local (SMS истифода намешавад)
  if new.email is distinct from
     (ltrim(new.raw_user_meta_data->>'phone', '+') || '@phone.vaznoff.local') then
    raise exception 'Логин ба рақами телефон мувофиқ нест' using errcode = '22023';
  end if;

  insert into public.profiles (id, role, full_name, phone, phone2, consent_at)
  values (
    new.id,
    v_role::public.user_role,
    btrim(new.raw_user_meta_data->>'full_name'),
    new.raw_user_meta_data->>'phone',
    nullif(new.raw_user_meta_data->>'phone2', ''),
    now()
  );

  if v_role = 'trainer' then
    insert into public.trainer_profiles (user_id) values (new.id);
  end if;
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- GoTrue app_metadata-ро баъд аз INSERT менависад. Онро танҳо service_role иваз карда метавонад,
-- бинобар ин гузоштани vaznoff_role = 'admin' корбарро админ мекунад.
create or replace function public.handle_user_app_metadata()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.raw_app_meta_data->>'vaznoff_role' = 'admin'
     and (old.raw_app_meta_data->>'vaznoff_role') is distinct from 'admin' then
    update public.profiles set role = 'admin' where id = new.id;
    delete from public.client_profiles where user_id = new.id;
    delete from public.trainer_profiles where user_id = new.id;
  end if;
  return new;
end $$;

create trigger on_auth_user_app_metadata
  after update of raw_app_meta_data on auth.users
  for each row execute function public.handle_user_app_metadata();

-- ---------------------------------------------------------------
-- Ҳимояи сутунҳои махсус аз тағйири корбарон
-- (service_role ва postgres auth.uid() надоранд — онҳо иҷозат доранд)
-- ---------------------------------------------------------------
create or replace function public.guard_profiles()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if new.role is distinct from old.role
       or new.status is distinct from old.status
       or new.phone is distinct from old.phone
       or new.telegram_chat_id is distinct from old.telegram_chat_id
       or new.telegram_verified is distinct from old.telegram_verified
       or new.consent_at is distinct from old.consent_at then
      raise exception 'Ин майдонро тағйир додан мумкин нест' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;
create trigger profiles_guard before update on public.profiles
  for each row execute function public.guard_profiles();

create or replace function public.guard_trainer_profiles()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if new.approved is distinct from old.approved
       or new.approved_at is distinct from old.approved_at
       or new.invite_code is distinct from old.invite_code then
      raise exception 'Тасдиқи тренерро танҳо админ мекунад' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;
create trigger trainer_profiles_guard before update on public.trainer_profiles
  for each row execute function public.guard_trainer_profiles();

-- Тренер танҳо сатҳ, марҳила ва мақсади ҳафтаинаи мизоҷро иваз мекунад.
-- Мизоҷ ҳама чизро ба ҷуз мақсади ҳафтаинаи тренер иваз мекунад.
create or replace function public.guard_client_profiles()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;
  if auth.uid() = new.user_id then
    if new.weekly_goal_pct is distinct from old.weekly_goal_pct then
      raise exception 'Мақсади ҳафтаинаро танҳо тренер иваз мекунад' using errcode = '42501';
    end if;
    return new;
  end if;
  -- тренер
  if (to_jsonb(new) - array['level','stage','stage_started_on','weekly_goal_pct','updated_at'])
     is distinct from
     (to_jsonb(old) - array['level','stage','stage_started_on','weekly_goal_pct','updated_at']) then
    raise exception 'Тренер ин майдонро иваз карда наметавонад' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger client_profiles_guard before update on public.client_profiles
  for each row execute function public.guard_client_profiles();

-- Мизоҷ дархост мефиристад ё бекор мекунад; тренер тасдиқ/рад/хориҷ мекунад.
create or replace function public.guard_trainer_clients()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;
  if tg_op = 'INSERT' then
    if new.client_id <> auth.uid() or new.status <> 'pending' then
      raise exception 'Танҳо мизоҷ дархост мефиристад' using errcode = '42501';
    end if;
    if not exists (
      select 1 from public.trainer_profiles tp join public.profiles p on p.id = tp.user_id
      where tp.user_id = new.trainer_id and tp.approved and p.status = 'active' and p.role = 'trainer'
    ) then
      raise exception 'Тренер ёфт нашуд' using errcode = '23503';
    end if;
    new.created_at := now(); new.responded_at := null; new.ended_at := null;
    return new;
  end if;
  -- UPDATE
  if new.trainer_id <> old.trainer_id or new.client_id <> old.client_id then
    raise exception 'Иваз кардан мумкин нест' using errcode = '42501';
  end if;
  if auth.uid() = old.trainer_id then
    if not ((old.status = 'pending' and new.status in ('active', 'rejected'))
            or (old.status = 'active' and new.status = 'ended')) then
      raise exception 'Амали нодуруст' using errcode = '42501';
    end if;
  elsif auth.uid() = old.client_id then
    if not (old.status in ('pending', 'active') and new.status = 'ended') then
      raise exception 'Амали нодуруст' using errcode = '42501';
    end if;
  else
    raise exception 'Дастрасӣ нест' using errcode = '42501';
  end if;
  if new.status in ('active', 'rejected') then new.responded_at := now(); end if;
  if new.status = 'ended' then new.ended_at := now(); end if;
  return new;
end $$;
create trigger trainer_clients_guard before insert or update on public.trainer_clients
  for each row execute function public.guard_trainer_clients();

-- ---------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------
alter table public.cities enable row level security;
alter table public.gyms enable row level security;
alter table public.profiles enable row level security;
alter table public.client_profiles enable row level security;
alter table public.trainer_profiles enable row level security;
alter table public.trainer_clients enable row level security;

-- шаҳрҳо: ҳама мехонанд (барои сабти ном ҳам), танҳо админ менависад
create policy cities_read on public.cities for select using (true);
create policy cities_admin on public.cities for all using (public.is_admin()) with check (public.is_admin());

-- залҳо: тасдиқшудаҳо барои ҳама; зали нав — муаллиф ва админ
create policy gyms_read on public.gyms for select
  using (approved or created_by = auth.uid() or public.is_admin());
create policy gyms_insert on public.gyms for insert to authenticated
  with check (created_by = auth.uid() and approved = false and merged_into_id is null);
create policy gyms_admin on public.gyms for all using (public.is_admin()) with check (public.is_admin());

-- профилҳо: худаш, админ, тренери фаъол (барои мизоҷаш) ва мизоҷ (барои тренераш)
create policy profiles_select on public.profiles for select using (
  id = auth.uid() or public.is_admin() or public.is_trainer_of(id) or public.is_client_of(id)
);
create policy profiles_update on public.profiles for update
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

-- профили мизоҷ
create policy client_profiles_select on public.client_profiles for select using (
  user_id = auth.uid() or public.is_admin() or public.is_trainer_of(user_id)
);
create policy client_profiles_insert on public.client_profiles for insert to authenticated with check (
  user_id = auth.uid() and public.current_role_name() = 'client'
);
create policy client_profiles_update on public.client_profiles for update
  using (user_id = auth.uid() or public.is_admin() or public.is_trainer_of(user_id))
  with check (user_id = auth.uid() or public.is_admin() or public.is_trainer_of(user_id));

-- профили тренер (рӯйхати оммавии тренерҳо тавассути функсияи list_trainers)
create policy trainer_profiles_select on public.trainer_profiles for select using (
  user_id = auth.uid() or public.is_admin() or public.is_client_of(user_id)
);
create policy trainer_profiles_update on public.trainer_profiles for update
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

-- пайвасти тренер ва мизоҷ
create policy trainer_clients_select on public.trainer_clients for select using (
  client_id = auth.uid() or trainer_id = auth.uid() or public.is_admin()
);
create policy trainer_clients_insert on public.trainer_clients for insert to authenticated
  with check (client_id = auth.uid() and public.current_role_name() = 'client');
create policy trainer_clients_update on public.trainer_clients for update
  using (client_id = auth.uid() or trainer_id = auth.uid() or public.is_admin())
  with check (client_id = auth.uid() or trainer_id = auth.uid() or public.is_admin());

-- ---------------------------------------------------------------
-- Рӯйхати оммавии тренерҳо (бе рақами телефон)
-- ---------------------------------------------------------------
create or replace function public.list_trainers(p_city smallint default null)
returns table (id uuid, full_name text, city text, gym text, experience_years smallint, bio text)
language sql stable security definer set search_path = '' as $$
  select p.id, p.full_name, c.name, g.name, tp.experience_years, tp.bio
  from public.trainer_profiles tp
  join public.profiles p on p.id = tp.user_id
  left join public.cities c on c.id = tp.city_id
  left join public.gyms g on g.id = tp.gym_id
  where tp.approved and p.status = 'active' and p.role = 'trainer'
    and (p_city is null or tp.city_id = p_city)
  order by p.full_name
$$;

-- Ёфтани тренер бо рамзи даъват
create or replace function public.find_trainer_by_code(p_code text)
returns table (id uuid, full_name text, city text)
language sql stable security definer set search_path = '' as $$
  select p.id, p.full_name, c.name
  from public.trainer_profiles tp
  join public.profiles p on p.id = tp.user_id
  left join public.cities c on c.id = tp.city_id
  where tp.invite_code = upper(btrim(p_code)) and tp.approved and p.status = 'active'
$$;

-- Тренер номи мизоҷонеро, ки дархост фиристодаанд, мебинад (бе телефон)
create or replace function public.pending_requests_for_me()
returns table (link_id bigint, client_id uuid, full_name text, city text, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select tc.id, p.id, p.full_name, c.name, tc.created_at
  from public.trainer_clients tc
  join public.profiles p on p.id = tc.client_id
  left join public.client_profiles cp on cp.user_id = p.id
  left join public.cities c on c.id = cp.city_id
  where tc.trainer_id = auth.uid() and tc.status = 'pending'
  order by tc.created_at
$$;

revoke execute on function public.list_trainers(smallint) from anon;
revoke execute on function public.find_trainer_by_code(text) from anon;
revoke execute on function public.pending_requests_for_me() from anon;
