-- Барномаи занон: тренери зан ва гурӯҳи занона.
-- Танҳо илова: ҷинси тренерҳои ҳозира холӣ мемонад, то худашон дар «Профил» нависанд; гурӯҳҳои ҳозира барои ҳама мемонанд.
alter table public.trainer_profiles add column sex public.sex;
alter table public.trainer_groups add column women_only boolean not null default false;

-- Рӯйхати тренерҳо ҷинсро ҳам медиҳад (сутуни нави функсия — бинобар ин аз нав сохта мешавад)
drop function public.list_trainers(smallint);
create function public.list_trainers(p_city smallint default null)
returns table (id uuid, full_name text, city text, gym text, experience_years smallint, bio text, sex public.sex)
language sql stable security definer set search_path = '' as $$
  select p.id, p.full_name, c.name, g.name, tp.experience_years, tp.bio, tp.sex
  from public.trainer_profiles tp
  join public.profiles p on p.id = tp.user_id
  left join public.cities c on c.id = tp.city_id
  left join public.gyms g on g.id = tp.gym_id
  where tp.approved and p.status = 'active' and p.role = 'trainer'
    and (p_city is null or tp.city_id = p_city)
  order by p.full_name
$$;
revoke execute on function public.list_trainers(smallint) from public, anon;
grant execute on function public.list_trainers(smallint) to authenticated, service_role;

-- Ба гурӯҳи занона танҳо зан ҳамроҳ мешавад
create or replace function public.guard_women_group_member()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.trainer_groups g where g.id = new.group_id and g.women_only)
     and not exists (select 1 from public.client_profiles cp where cp.user_id = new.client_id and cp.sex = 'female') then
    raise exception 'Ин гурӯҳ танҳо барои занон аст' using errcode = '42501';
  end if;
  return new;
end $$;
revoke execute on function public.guard_women_group_member() from public, anon, authenticated;
create trigger group_members_women_only before insert on public.group_members
  for each row execute function public.guard_women_group_member();

-- Гурӯҳе, ки дар он мард ҳаст, занона намешавад
create or replace function public.guard_women_group_change()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.women_only and not old.women_only and exists (
    select 1 from public.group_members m join public.client_profiles cp on cp.user_id = m.client_id
    where m.group_id = new.id and cp.sex = 'male'
  ) then
    raise exception 'Дар ин гурӯҳ мард ҳаст' using errcode = '23514';
  end if;
  return new;
end $$;
revoke execute on function public.guard_women_group_change() from public, anon, authenticated;
create trigger trainer_groups_women_only before update on public.trainer_groups
  for each row execute function public.guard_women_group_change();
