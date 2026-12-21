-- VaznOff — гурӯҳҳои тренер ва рейтинги дохили гурӯҳ
--   trainer_groups — гурӯҳе, ки тренер мекушояд (рамзи ҳамроҳшавӣ дорад)
--   group_members  — мизоҷони гурӯҳ (мизоҷ дар як вақт танҳо дар як гурӯҳ)
-- Танҳо илова мешавад: ҷадвал ва маълумоти мавҷуда тағйир намеёбанд.
-- Рейтинг: номи мизоҷ танҳо бо розигии худаш (show_in_rating) нишон дода мешавад.

create table public.trainer_groups (
  id bigserial primary key,
  trainer_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 2 and 60),
  description text check (description is null or char_length(description) <= 300),
  join_code text not null unique default upper(substr(md5(gen_random_uuid()::text), 1, 6)),
  created_at timestamptz not null default now(),
  archived_at timestamptz
);
create index trainer_groups_trainer on public.trainer_groups (trainer_id, created_at desc);

create table public.group_members (
  group_id bigint not null references public.trainer_groups(id) on delete cascade,
  client_id uuid not null references public.profiles(id) on delete cascade,
  show_in_rating boolean not null default false,
  joined_at timestamptz not null default now(),
  primary key (group_id, client_id)
);
-- мизоҷ дар як вақт танҳо дар як гурӯҳ
create unique index group_members_one_group on public.group_members (client_id);

-- ---------------------------------------------------------------
-- Ёрирасонҳо
-- ---------------------------------------------------------------
create or replace function public.is_group_trainer(p_group bigint)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.trainer_groups g where g.id = p_group and g.trainer_id = auth.uid()
  )
$$;

create or replace function public.is_group_member(p_group bigint)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.group_members m where m.group_id = p_group and m.client_id = auth.uid()
  )
$$;

-- Тренер танҳо ном, тавсиф ва бойгониро иваз мекунад; на соҳиб ва на рамзро.
create or replace function public.guard_trainer_groups()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;
  if tg_op = 'INSERT' then
    if new.trainer_id <> auth.uid() or public.current_role_name() <> 'trainer' then
      raise exception 'Гурӯҳро танҳо тренер мекушояд' using errcode = '42501';
    end if;
    if (select count(*) from public.trainer_groups g
        where g.trainer_id = auth.uid() and g.archived_at is null) >= 20 then
      raise exception 'Ҳадди аксар 20 гурӯҳи фаъол' using errcode = '23514';
    end if;
    new.join_code := upper(substr(md5(gen_random_uuid()::text), 1, 6));
    new.created_at := now();
    new.archived_at := null;
    return new;
  end if;
  if new.trainer_id <> old.trainer_id or new.join_code <> old.join_code
     or new.created_at <> old.created_at then
    raise exception 'Иваз кардан мумкин нест' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger trainer_groups_guard before insert or update on public.trainer_groups
  for each row execute function public.guard_trainer_groups();

-- Ҳамроҳшавӣ ба гурӯҳ пайвасти фаъол бо тренер месозад (функсияи join_group).
-- Барои ин тафтиши мавҷуда як истисно мегирад, ки танҳо дар дохили join_group фаъол аст.
create or replace function public.guard_trainer_clients()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;
  if current_setting('vaznoff.group_join', true) = 'on' then
    -- танҳо худи мизоҷ ва танҳо бо тренери тасдиқшуда
    if new.client_id <> auth.uid() or not exists (
      select 1 from public.trainer_profiles tp join public.profiles p on p.id = tp.user_id
      where tp.user_id = new.trainer_id and tp.approved and p.status = 'active' and p.role = 'trainer'
    ) then
      raise exception 'Дастрасӣ нест' using errcode = '42501';
    end if;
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

-- Агар пайвасти тренер ва мизоҷ қатъ шавад, мизоҷ аз гурӯҳҳои ҳамон тренер берун мешавад.
create or replace function public.drop_group_membership_on_unlink()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status in ('ended', 'rejected') and old.status is distinct from new.status then
    delete from public.group_members m
    using public.trainer_groups g
    where g.id = m.group_id and g.trainer_id = new.trainer_id and m.client_id = new.client_id;
  end if;
  return null;
end $$;
create trigger trainer_clients_unlink_groups after update on public.trainer_clients
  for each row execute function public.drop_group_membership_on_unlink();

-- ---------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------
alter table public.trainer_groups enable row level security;
alter table public.group_members enable row level security;

-- тренер гурӯҳҳои худро, мизоҷ гурӯҳи худро, админ ҳамаро мебинад
create policy trainer_groups_select on public.trainer_groups for select using (
  trainer_id = auth.uid() or public.is_group_member(id) or public.is_admin());
create policy trainer_groups_insert on public.trainer_groups for insert to authenticated
  with check (trainer_id = auth.uid() and public.current_role_name() = 'trainer');
create policy trainer_groups_update on public.trainer_groups for update to authenticated
  using (trainer_id = auth.uid() or public.is_admin())
  with check (trainer_id = auth.uid() or public.is_admin());
create policy trainer_groups_delete on public.trainer_groups for delete to authenticated
  using (trainer_id = auth.uid() or public.is_admin());

-- аъзо: мизоҷ танҳо сатри худро, тренер аъзои гурӯҳҳои худро мебинад.
-- Ҳамроҳшавӣ ва ивази розигӣ танҳо тавассути функсияҳо (join_group, set_rating_visibility).
create policy group_members_select on public.group_members for select using (
  client_id = auth.uid() or public.is_group_trainer(group_id) or public.is_admin());
create policy group_members_delete on public.group_members for delete to authenticated using (
  client_id = auth.uid() or public.is_group_trainer(group_id) or public.is_admin());

-- ---------------------------------------------------------------
-- Функсияҳо
-- ---------------------------------------------------------------

-- Пеш аз ҳамроҳшавӣ: гурӯҳро бо рамз нишон медиҳад (бе телефони тренер)
create or replace function public.find_group_by_code(p_code text)
returns table (id bigint, name text, description text, trainer_name text, members int)
language sql stable security definer set search_path = '' as $$
  select g.id, g.name, g.description, p.full_name,
         (select count(*)::int from public.group_members m where m.group_id = g.id)
  from public.trainer_groups g
  join public.profiles p on p.id = g.trainer_id
  join public.trainer_profiles tp on tp.user_id = g.trainer_id
  where g.join_code = upper(btrim(p_code)) and g.archived_at is null
    and p.status = 'active' and tp.approved
$$;

-- Мизоҷ бо рамз ба гурӯҳ ҳамроҳ мешавад. Рамзро тренер додааст, бинобар ин пайваст фаъол мешавад.
create or replace function public.join_group(p_code text, p_show_in_rating boolean default false)
returns bigint language plpgsql security definer set search_path = '' as $$
declare
  v_group public.trainer_groups;
  v_link public.trainer_clients;
  v_has_link boolean;
begin
  if auth.uid() is null or public.current_role_name() <> 'client' then
    raise exception 'Танҳо мизоҷ ба гурӯҳ ҳамроҳ мешавад' using errcode = '42501';
  end if;
  select g.* into v_group
  from public.trainer_groups g
  join public.profiles p on p.id = g.trainer_id
  join public.trainer_profiles tp on tp.user_id = g.trainer_id
  where g.join_code = upper(btrim(p_code)) and g.archived_at is null
    and p.status = 'active' and tp.approved;
  if not found then
    raise exception 'Гурӯҳ бо ин рамз ёфт нашуд' using errcode = 'P0002';
  end if;
  if exists (select 1 from public.group_members m where m.client_id = auth.uid()) then
    raise exception 'Шумо аллакай дар гурӯҳ ҳастед. Аввал аз он бароед.' using errcode = '23505';
  end if;

  select * into v_link from public.trainer_clients tc
  where tc.client_id = auth.uid() and tc.status in ('pending', 'active');
  v_has_link := found;
  if v_has_link and v_link.trainer_id <> v_group.trainer_id then
    raise exception 'Шумо тренери дигар доред. Аввал аз он ҷудо шавед.' using errcode = '23505';
  end if;

  perform set_config('vaznoff.group_join', 'on', true);
  if not v_has_link then
    insert into public.trainer_clients (trainer_id, client_id, status, responded_at)
    values (v_group.trainer_id, auth.uid(), 'active', now());
  elsif v_link.status = 'pending' then
    update public.trainer_clients set status = 'active', responded_at = now() where id = v_link.id;
  end if;
  perform set_config('vaznoff.group_join', 'off', true);

  insert into public.group_members (group_id, client_id, show_in_rating)
  values (v_group.id, auth.uid(), coalesce(p_show_in_rating, false));
  return v_group.id;
end $$;

-- Мизоҷ розигии худро барои рейтинг иваз мекунад
create or replace function public.set_rating_visibility(p_show boolean)
returns void language sql security definer set search_path = '' as $$
  update public.group_members set show_in_rating = coalesce(p_show, false)
  where client_id = auth.uid()
$$;

-- Рейтинги гурӯҳ: тренерҳои иҷрошуда дар ҳафта ва моҳи ҷорӣ (вақти Душанбе).
-- Аъзо: танҳо онҳое, ки розӣ шудаанд, ва худаш. Тренери гурӯҳ: ҳамаи аъзо.
-- Вазн ва телефон дар рейтинг нест.
create or replace function public.group_leaderboard(p_group bigint)
returns table (client_id uuid, full_name text, is_me boolean, show_in_rating boolean,
               week_done int, month_done int)
language plpgsql stable security definer set search_path = '' as $$
declare
  v_today date := (now() at time zone 'Asia/Dushanbe')::date;
  v_week date := date_trunc('week', v_today)::date;
  v_month date := date_trunc('month', v_today)::date;
  v_trainer boolean := public.is_group_trainer(p_group) or public.is_admin();
begin
  if not (v_trainer or public.is_group_member(p_group)) then
    raise exception 'Дастрасӣ нест' using errcode = '42501';
  end if;
  return query
  select m.client_id, p.full_name, m.client_id = auth.uid(), m.show_in_rating,
         count(*) filter (where w.status = 'done' and w.workout_date >= v_week)::int,
         count(*) filter (where w.status = 'done' and w.workout_date >= v_month)::int
  from public.group_members m
  join public.profiles p on p.id = m.client_id
  left join public.workouts w on w.client_id = m.client_id
    and w.workout_date >= least(v_week, v_month) and w.workout_date <= v_today
  where m.group_id = p_group
    and (v_trainer or m.show_in_rating or m.client_id = auth.uid())
  group by m.client_id, p.full_name, m.show_in_rating
  order by 6 desc, 5 desc, 2;
end $$;

revoke execute on function public.find_group_by_code(text) from anon;
revoke execute on function public.join_group(text, boolean) from anon;
revoke execute on function public.set_rating_visibility(boolean) from anon;
revoke execute on function public.group_leaderboard(bigint) from anon;
