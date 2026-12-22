-- VaznOff — панели админ: омор, охирин фаъолият, якҷоя кардани залҳои такрорӣ
-- ва нигоҳ доштани «манбаъ ҳаст»-и таомҳо аз рӯи компонентҳояшон.
-- Танҳо функсияҳо: ягон сатри корбарон нест ё иваз намешавад.

-- ---------------------------------------------------------------
-- 1. Омори саҳифаи аввали админ (як дархост). Рӯз — бо вақти Душанбе.
-- ---------------------------------------------------------------
create or replace function public.admin_overview(p_days int default 30)
returns jsonb language sql stable security definer set search_path = '' as $$
  with t as (
    select (now() at time zone 'Asia/Dushanbe')::date as today, least(greatest(p_days, 1), 366) as n
  ),
  people as (
    select p.role, p.status, p.telegram_chat_id is not null as tg,
           (p.created_at at time zone 'Asia/Dushanbe')::date as day
    from public.profiles p where p.role <> 'admin'
  ),
  done as (
    select w.client_id, w.workout_date as day
    from public.workouts w, t where w.status = 'done' and w.workout_date > t.today - t.n and w.workout_date <= t.today
  ),
  active as (
    select f.client_id from public.food_logs f, t where f.eaten_on = t.today
    union select w.client_id from public.weight_logs w, t where w.log_date = t.today
    union select d.client_id from done d, t where d.day = t.today
  )
  select jsonb_build_object(
    'clients', (select count(*) from people where role = 'client'),
    'trainers', (select count(*) from people where role = 'trainer'),
    'blocked', (select count(*) from people where status = 'blocked'),
    'telegram', (select count(*) from people where tg),
    'groups', (select count(*) from public.trainer_groups where archived_at is null),
    'active_today', (select count(*) from active),
    'done_today', (select count(*) from done, t where done.day = t.today),
    'new_week', (select count(*) from people, t where people.day > t.today - 7),
    'gyms_pending', (select count(*) from public.gyms where not approved and merged_into_id is null),
    'days', (
      select jsonb_agg(jsonb_build_object(
               'day', x.day::date,
               'signups', (select count(*) from people where people.day = x.day::date),
               'workouts', (select count(*) from done where done.day = x.day::date)
             ) order by x.day)
      from t, generate_series(t.today - (t.n - 1), t.today, interval '1 day') as x(day)
    )
  )
$$;
revoke all on function public.admin_overview(int) from public, anon, authenticated;
grant execute on function public.admin_overview(int) to service_role;

-- Охирин рӯзе, ки мизоҷ хӯрок, вазн ё тренировка сабт кардааст
create or replace function public.admin_last_activity(p_ids uuid[])
returns table (client_id uuid, day date)
language sql stable security definer set search_path = '' as $$
  select x.client_id, max(x.day) from (
    select f.client_id, max(f.eaten_on) as day from public.food_logs f where f.client_id = any (p_ids) group by f.client_id
    union all
    select w.client_id, max(w.log_date) from public.weight_logs w where w.client_id = any (p_ids) group by w.client_id
    union all
    select w.client_id, max(w.workout_date) from public.workouts w
    where w.client_id = any (p_ids) and w.status = 'done' group by w.client_id
  ) x group by x.client_id
$$;
revoke all on function public.admin_last_activity(uuid[]) from public, anon, authenticated;
grant execute on function public.admin_last_activity(uuid[]) to service_role;

-- ---------------------------------------------------------------
-- 2. Ду сатри як зал («Титан» ва «Зали Титан») ба якто табдил меёбад:
--    корбаронаш ба зали дуруст мегузаранд, номи такрорӣ аз рӯйхат меравад.
-- ---------------------------------------------------------------
create or replace function public.merge_gym(p_from int, p_into int)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_from = p_into or not exists (
    select 1 from public.gyms a join public.gyms b on b.city_id = a.city_id
    where a.id = p_from and a.merged_into_id is null and b.id = p_into and b.merged_into_id is null
  ) then
    raise exception 'Ду зали гуногуни як шаҳр лозим аст' using errcode = '22023';
  end if;
  update public.client_profiles set gym_id = p_into where gym_id = p_from;
  update public.trainer_profiles set gym_id = p_into where gym_id = p_from;
  update public.gyms set merged_into_id = p_into where id = p_from or merged_into_id = p_from;
  update public.gyms set approved = true where id = p_into;
end $$;
revoke all on function public.merge_gym(int, int) from public, anon, authenticated;
grant execute on function public.merge_gym(int, int) to service_role;

-- ---------------------------------------------------------------
-- 3. Таом танҳо вақте «бо манбаъ» аст, ки ҳамаи компонентҳояш манбаъ ва рақам доранд.
--    Масалан: админ рақами қурутро навишт — қурутоб худкор дар ҷустуҷӯ пайдо мешавад.
-- ---------------------------------------------------------------
create or replace function public.foods_after_update()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  r record;
  v_numbers boolean;
begin
  if pg_trigger_depth() > 6 then return null; end if;
  if new.is_recipe and (new.recipe_yield_g is distinct from old.recipe_yield_g
                        or new.is_recipe is distinct from old.is_recipe) then
    perform public.recompute_recipe(new.id);
  end if;
  v_numbers := (new.kcal_100, new.protein_100, new.fat_100, new.carb_100, new.fiber_100, new.sugar_100, new.sodium_mg_100)
     is distinct from
     (old.kcal_100, old.protein_100, old.fat_100, old.carb_100, old.fiber_100, old.sugar_100, old.sodium_mg_100);
  if v_numbers or new.verified is distinct from old.verified then
    for r in select distinct recipe_id from public.food_recipe_items where ingredient_id = new.id loop
      if v_numbers then perform public.recompute_recipe(r.recipe_id); end if;
      update public.foods f set verified = s.ok
      from (
        select f2.kcal_100 is not null and bool_and(g.verified) as ok
        from public.foods f2
        join public.food_recipe_items i on i.recipe_id = f2.id
        join public.foods g on g.id = i.ingredient_id
        where f2.id = r.recipe_id
        group by f2.kcal_100
      ) s
      where f.id = r.recipe_id and f.verified is distinct from s.ok;
    end loop;
  end if;
  return null;
end $$;
