-- VaznOff — отзывҳо: мизоҷе, ки ба мақсад расид, отзыв мемонад ва он дар сайт пайдо мешавад.
--
-- Танҳо як ҷадвали нав. Ҷадвалҳо ва сатрҳои мавҷуда иваз намешаванд.
-- Навиштан танҳо аз сервер (service_role): он месанҷад, ки мизоҷ воқеан ба мақсад расидааст
-- ва дар матн пайванд ё рақами телефон нест. Мустақим аз API касе навишта наметавонад.

create table public.reviews (
  -- як мизоҷ — як отзыв; бо аккаунт якҷоя нест мешавад
  client_id uuid primary key references public.profiles(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  body text not null check (char_length(body) between 10 and 500),
  -- ном ва натиҷа танҳо бо иҷозати мизоҷ нишон дода мешаванд
  show_name boolean not null default false,
  lost_kg numeric(4,1) check (lost_kg > 0),
  weeks smallint check (weeks > 0),
  -- shown: дар сайт; waiting: аввал админ мехонад; hidden: админ пинҳон кард
  status text not null default 'waiting' check (status in ('shown', 'waiting', 'hidden')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((lost_kg is null) = (weeks is null))
);
create index reviews_by_status on public.reviews (status, created_at desc);
create trigger reviews_touch before update on public.reviews
  for each row execute function public.touch_updated_at();

alter table public.reviews enable row level security;
revoke all on public.reviews from public, anon, authenticated;
grant select on public.reviews to authenticated;
grant all on public.reviews to service_role;

-- Худи мизоҷ отзыви худро мебинад, админ ҳамаро. Меҳмон отзывҳоро танҳо дар саҳифаи сайт мебинад.
create policy reviews_select on public.reviews for select to authenticated
  using (client_id = auth.uid() or public.is_admin());
