-- Барномаи занон.
-- Танҳо илова: мизоҷони ҳозира «мард» мемонанд ва инро дар «Профил» иваз карда метавонанд.
create type public.sex as enum ('male', 'female');

alter table public.client_profiles
  add column sex public.sex not null default 'male',
  -- ҳомила ё ширдеҳ. Холӣ — савол дода нашудааст (мард)
  add column health_pregnant boolean;

-- Мард ҳомила шуда наметавонад; зан бе ҷавоб ба ин савол сабт намешавад (то нақша бе санҷиш дода нашавад)
alter table public.client_profiles
  add constraint client_pregnant_matches_sex
  check ((sex = 'male' and health_pregnant is null) or (sex = 'female' and health_pregnant is not null));

-- Ҳолатҳое, ки аввал духтур лозим аст: нақшаи камкунӣ, тренировка ва ёдраскунии онҳо дода намешавад
create or replace function public.needs_doctor(cp public.client_profiles)
returns boolean language sql immutable as $$
  select cp.health_heart or cp.health_bp or cp.health_diabetes
    or coalesce(cp.health_kidney, false) or coalesce(cp.health_surgery, false)
    or coalesce(cp.health_pregnant, false)
$$;
