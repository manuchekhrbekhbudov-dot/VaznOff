-- VaznOff — китобхонаи машқҳо ва базаи хӯрокҳо

-- ---------------------------------------------------------------
-- Машқҳо
-- ---------------------------------------------------------------
create type public.exercise_category as enum ('strength', 'core', 'cardio', 'hiit');
create type public.exercise_size as enum ('big', 'small');
create type public.movement_pattern as enum ('squat', 'hinge', 'lunge', 'push', 'pull', 'other');

create table public.exercises (
  id serial primary key,
  slug text not null unique,
  name_tj text not null,
  name_alt text,                                   -- номи русӣ / англисӣ
  muscle_group public.muscle_group not null,
  category public.exercise_category not null default 'strength',
  equipment public.equipment not null,
  level public.fitness_level not null,             -- сатҳи ҳадди ақал
  size public.exercise_size not null,              -- барои қоидаи +2 / +1 кг
  pattern public.movement_pattern not null default 'other',
  is_core_lift boolean not null default false,     -- squat / тела додан / кашидан: ҳар ҳафта мемонад
  uses_weight boolean not null default false,      -- вазни гантел/дастгоҳ пайгирӣ мешавад
  high_impact boolean not null default false,      -- ҷаҳиш ё HIIT: барои барномаи сабук манъ
  stresses public.pain_area[] not null default '{}', -- ҳангоми дарди ин ҷойҳо иваз мешавад
  technique text not null,
  video_url text,                                  -- админ пур мекунад
  image_url text,                                  -- админ пур мекунад
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger exercises_touch before update on public.exercises
  for each row execute function public.touch_updated_at();

-- pain = null: ивазкунандаи умумӣ (масалан асбоб нест ё барномаи сабук)
create table public.exercise_substitutes (
  id serial primary key,
  exercise_id int not null references public.exercises(id) on delete cascade,
  substitute_id int not null references public.exercises(id) on delete cascade,
  pain public.pain_area,
  unique nulls not distinct (exercise_id, substitute_id, pain),
  check (exercise_id <> substitute_id)
);

-- ---------------------------------------------------------------
-- Хӯрокҳо
-- Барои хӯрокҳои тайёр (is_recipe) рақамҳо худкор аз рецепт ҳисоб мешаванд:
--   ғизонокӣ дар 100 г = (ҷамъи компонентҳо) / вазни хӯроки тайёр × 100
-- ---------------------------------------------------------------
create type public.food_category as enum (
  'grain', 'bread', 'meat', 'fish', 'egg', 'dairy', 'legume', 'vegetable',
  'fruit', 'nuts', 'fat', 'sweet', 'drink', 'dish', 'other'
);

create table public.foods (
  id serial primary key,
  slug text not null unique,
  name_tj text not null,
  name_alt text,
  category public.food_category not null,
  -- дар кадом хӯрокхӯрӣ ба меню дохил мешавад. Холӣ = танҳо компоненти рецепт
  meal_tags public.meal_type[] not null default '{}',
  is_recipe boolean not null default false,
  recipe_yield_g numeric(7,1) check (recipe_yield_g is null or recipe_yield_g > 0),
  variant text check (variant is null or variant in ('normal', 'light')),
  variant_group text,
  kcal_100 numeric(6,1) check (kcal_100 is null or kcal_100 between 0 and 950),
  protein_100 numeric(5,1) check (protein_100 is null or protein_100 between 0 and 100),
  fat_100 numeric(5,1) check (fat_100 is null or fat_100 between 0 and 100),
  carb_100 numeric(5,1) check (carb_100 is null or carb_100 between 0 and 100),
  portion_g numeric(6,1) not null default 100 check (portion_g > 0),
  portion_label text,
  kcal_portion numeric(7,1) generated always as (round(kcal_100 * portion_g / 100, 0)) stored,
  protein_portion numeric(6,1) generated always as (round(protein_100 * portion_g / 100, 1)) stored,
  fat_portion numeric(6,1) generated always as (round(fat_100 * portion_g / 100, 1)) stored,
  carb_portion numeric(6,1) generated always as (round(carb_100 * portion_g / 100, 1)) stored,
  source text,
  needs_verification boolean not null default true,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (not is_recipe or recipe_yield_g is not null)
);
create trigger foods_touch before update on public.foods
  for each row execute function public.touch_updated_at();
create index foods_variant_group on public.foods (variant_group);

create table public.food_recipe_items (
  recipe_id int not null references public.foods(id) on delete cascade,
  ingredient_id int not null references public.foods(id) on delete restrict,
  grams numeric(7,1) not null check (grams > 0),
  note text,
  primary key (recipe_id, ingredient_id),
  check (recipe_id <> ingredient_id)
);
create index food_recipe_items_ingredient on public.food_recipe_items (ingredient_id);

-- Ҳисоби ғизонокии рецепт. Агар ягон компонент рақам надошта бошад, натиҷа холӣ мемонад.
create or replace function public.recompute_recipe(p_recipe int)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_yield numeric; v_is_recipe boolean;
  v_k numeric; v_p numeric; v_f numeric; v_c numeric;
  v_n int; v_complete boolean;
begin
  select recipe_yield_g, is_recipe into v_yield, v_is_recipe from public.foods where id = p_recipe;
  if not coalesce(v_is_recipe, false) then return; end if;

  select count(*),
         bool_and(f.kcal_100 is not null and f.protein_100 is not null
                  and f.fat_100 is not null and f.carb_100 is not null),
         sum(i.grams * f.kcal_100 / 100), sum(i.grams * f.protein_100 / 100),
         sum(i.grams * f.fat_100 / 100),  sum(i.grams * f.carb_100 / 100)
    into v_n, v_complete, v_k, v_p, v_f, v_c
  from public.food_recipe_items i join public.foods f on f.id = i.ingredient_id
  where i.recipe_id = p_recipe;

  perform set_config('vaznoff.recompute', 'on', true);
  if v_n = 0 or not v_complete or v_yield is null then
    update public.foods set kcal_100 = null, protein_100 = null, fat_100 = null, carb_100 = null
    where id = p_recipe;
  else
    update public.foods set
      kcal_100 = round(v_k / v_yield * 100, 1),
      protein_100 = round(v_p / v_yield * 100, 1),
      fat_100 = round(v_f / v_yield * 100, 1),
      carb_100 = round(v_c / v_yield * 100, 1)
    where id = p_recipe;
  end if;
  perform set_config('vaznoff.recompute', 'off', true);
end $$;

-- Рақамҳои рецептро бо даст иваз кардан мумкин нест — онҳо аз компонентҳо меоянд
create or replace function public.foods_protect_recipe_numbers()
returns trigger language plpgsql as $$
begin
  if new.is_recipe and coalesce(current_setting('vaznoff.recompute', true), 'off') <> 'on' then
    new.kcal_100 := old.kcal_100; new.protein_100 := old.protein_100;
    new.fat_100 := old.fat_100;   new.carb_100 := old.carb_100;
  end if;
  return new;
end $$;
create trigger foods_protect before update on public.foods
  for each row execute function public.foods_protect_recipe_numbers();

create or replace function public.foods_after_update()
returns trigger language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  if pg_trigger_depth() > 6 then return null; end if;
  if new.is_recipe and (new.recipe_yield_g is distinct from old.recipe_yield_g
                        or new.is_recipe is distinct from old.is_recipe) then
    perform public.recompute_recipe(new.id);
  end if;
  if (new.kcal_100, new.protein_100, new.fat_100, new.carb_100)
     is distinct from (old.kcal_100, old.protein_100, old.fat_100, old.carb_100) then
    for r in select distinct recipe_id from public.food_recipe_items where ingredient_id = new.id loop
      perform public.recompute_recipe(r.recipe_id);
    end loop;
  end if;
  return null;
end $$;
create trigger foods_after_update after update on public.foods
  for each row execute function public.foods_after_update();

create or replace function public.recipe_items_changed()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op in ('UPDATE', 'DELETE') then perform public.recompute_recipe(old.recipe_id); end if;
  if tg_op in ('INSERT', 'UPDATE') then perform public.recompute_recipe(new.recipe_id); end if;
  return null;
end $$;
create trigger recipe_items_changed after insert or update or delete on public.food_recipe_items
  for each row execute function public.recipe_items_changed();

-- ---------------------------------------------------------------
-- RLS: ҳамаи корбарони воридшуда мехонанд, танҳо админ менависад
-- ---------------------------------------------------------------
alter table public.exercises enable row level security;
alter table public.exercise_substitutes enable row level security;
alter table public.foods enable row level security;
alter table public.food_recipe_items enable row level security;

create policy exercises_read on public.exercises for select to authenticated using (active or public.is_admin());
create policy exercises_admin on public.exercises for all using (public.is_admin()) with check (public.is_admin());
create policy exercise_subs_read on public.exercise_substitutes for select to authenticated using (true);
create policy exercise_subs_admin on public.exercise_substitutes for all using (public.is_admin()) with check (public.is_admin());
create policy foods_read on public.foods for select to authenticated using (active or public.is_admin());
create policy foods_admin on public.foods for all using (public.is_admin()) with check (public.is_admin());
create policy recipe_items_read on public.food_recipe_items for select to authenticated using (true);
create policy recipe_items_admin on public.food_recipe_items for all using (public.is_admin()) with check (public.is_admin());
