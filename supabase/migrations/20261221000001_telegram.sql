-- ===============================================================
-- Марҳилаи 6 (қисми 1): Telegram-бот
--   * пайваст кардани аккаунт: /start <рамз> → тугмаи «Фиристодани рақам»
--   * ёдраскунӣ 30 дақиқа пеш аз тренировка
--   * ҳар 5 дақиқа pg_cron сайтро «бедор» мекунад (/api/cron/tick), ки он
--     хабарҳои навро ба Telegram мефиристад ва webhook-и ботро месанҷад.
-- Калиди махфии cron дар худи база (Supabase Vault) сохта мешавад — на дар код
-- ва на дар Vercel. Сайт онро танҳо бо функсияи cron_secret_ok() месанҷад.
-- ===============================================================

-- рамзи пайвастшавӣ кадом чатро интизор аст (пас аз /start <рамз>)
alter table public.telegram_link_codes add column chat_id bigint;
create index telegram_link_codes_chat on public.telegram_link_codes (chat_id) where chat_id is not null;

-- ---------------------------------------------------------------
-- Танзимоти умумӣ (танҳо сервер). site_url — суроғаи сайти зинда.
-- ---------------------------------------------------------------
create table public.app_config (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);
alter table public.app_config enable row level security;   -- бе policy: танҳо сервер
insert into public.app_config (key, value) values ('site_url', 'https://vaznoff.vercel.app')
on conflict (key) do nothing;

-- ---------------------------------------------------------------
-- Калиди махфии cron (тасодуфӣ, дар Vault)
-- ---------------------------------------------------------------
do $$
begin
  if not exists (select 1 from vault.secrets where name = 'vaznoff_cron_secret') then
    perform vault.create_secret(
      encode(extensions.gen_random_bytes(32), 'hex'),
      'vaznoff_cron_secret',
      'VaznOff: pg_cron → /api/cron/tick');
  end if;
end $$;

create or replace function public.cron_secret_ok(p_secret text)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(length(p_secret) >= 32 and p_secret = (
    select decrypted_secret from vault.decrypted_secrets where name = 'vaznoff_cron_secret'), false);
$$;
revoke all on function public.cron_secret_ok(text) from public, anon, authenticated;
grant execute on function public.cron_secret_ok(text) to service_role;

-- ---------------------------------------------------------------
-- Ёдраскунӣ 30 дақиқа пеш аз тренировка (як бор дар рӯз)
-- ---------------------------------------------------------------
create or replace function public.queue_workout_reminders(p_now timestamptz)
returns int language plpgsql security definer set search_path = public as $$
declare
  local_ts timestamp := p_now at time zone 'Asia/Dushanbe';
  d date := local_ts::date;
  t time := local_ts::time;
  n int;
begin
  insert into public.notifications (user_id, kind, title, body, data)
  select cp.user_id, 'workout_reminder', 'Тренировка баъд аз 30 дақиқа ⏰',
         'Имрӯз соати ' || to_char(cp.training_time, 'HH24:MI') ||
         ' тренировка доред. Об ва дастмолро фаромӯш накунед!',
         jsonb_build_object('date', d)
  from public.client_profiles cp
  join public.profiles p on p.id = cp.user_id
  where p.status = 'active'
    and extract(isodow from d)::int = any (cp.training_days)
    and cp.created_at::date <= d
    and t >= cp.training_time - interval '30 minutes'
    and t < cp.training_time
    and not exists (
      select 1 from public.workouts w
      where w.client_id = cp.user_id and w.workout_date = d and w.status = 'done')
    and not exists (
      select 1 from public.notifications x
      where x.user_id = cp.user_id and x.kind = 'workout_reminder' and x.data->>'date' = d::text);
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.queue_workout_reminders(timestamptz) from public, anon, authenticated;

-- ---------------------------------------------------------------
-- Ҳар 5 дақиқа: ёдраскуниҳо + «бедор кардани» сайт
-- ---------------------------------------------------------------
create extension if not exists pg_net;

create or replace function public.cron_tick()
returns void language plpgsql security definer set search_path = public as $$
declare
  url text;
  secret text;
begin
  perform public.queue_workout_reminders(now());
  select value into url from public.app_config where key = 'site_url';
  select decrypted_secret into secret from vault.decrypted_secrets where name = 'vaznoff_cron_secret';
  if url is not null and secret is not null then
    perform net.http_post(
      url := rtrim(url, '/') || '/api/cron/tick',
      body := '{}'::jsonb,
      headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', secret),
      timeout_milliseconds := 20000);
  end if;
end $$;
revoke all on function public.cron_tick() from public, anon, authenticated;

select cron.schedule('vaznoff-tick', '*/5 * * * *', $$select public.cron_tick()$$);
