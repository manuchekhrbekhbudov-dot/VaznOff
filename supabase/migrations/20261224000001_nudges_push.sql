-- ===============================================================
-- Мизоҷро нигоҳ доштан ва хабар ба худи телефон
--   1. queue_nudges(): рӯзи вазнкашӣ, «чанд рӯз хабар нест», ҷамъбасти ҳафта
--   2. push_subscriptions: телефонҳое, ки хабари сайтро мегиранд (Web Push)
--   3. Калиди Web Push дар Vault, мисли калиди cron: на дар код ва на дар Vercel
-- Танҳо илова мешавад: ягон ҷадвал ё сатри мавҷуда нест ё иваз намешавад.
-- ===============================================================

-- ---------------------------------------------------------------
-- 1. Паёмҳо. Ҳар 5 дақиқа аз cron_tick() даъват мешавад, вале ҳар паём як бор меравад.
-- ---------------------------------------------------------------

-- Рӯзи охирине, ки мизоҷ худаш чизе қайд кард (вазни навиштаи тренер ҳисоб нест)
create or replace function public.client_last_active(p_client uuid, p_day date)
returns date language sql stable security definer set search_path = '' as $$
  select greatest(
    (select (cp.created_at at time zone 'Asia/Dushanbe')::date from public.client_profiles cp where cp.user_id = p_client),
    (select max(workout_date) from public.workouts where client_id = p_client and workout_date <= p_day and (status = 'done' or started_at is not null)),
    (select max(eaten_on) from public.food_logs where client_id = p_client and eaten_on <= p_day),
    (select max(log_date) from public.weight_logs where client_id = p_client and log_date <= p_day and not by_trainer),
    (select max(day) from public.daily_metrics where client_id = p_client and day <= p_day),
    (select max(measured_on) from public.measurements where client_id = p_client and measured_on <= p_day),
    (select max(taken_on) from public.progress_photos where client_id = p_client and taken_on <= p_day)
  );
$$;
revoke all on function public.client_last_active(uuid, date) from public, anon, authenticated;

create or replace function public.queue_nudges(p_now timestamptz)
returns int language plpgsql security definer set search_path = '' as $$
declare
  local_ts timestamp := p_now at time zone 'Asia/Dushanbe';
  d date := local_ts::date;
  h int := extract(hour from local_ts)::int;
  dow int := extract(isodow from local_ts)::int;
  monday date := d - (dow - 1);
  n int := 0;
  k int;
begin
  -- Рӯзи вазнкашӣ, аз 7:00 то 10:00: саҳар, пеш аз хӯрок вазн дақиқтар аст
  if h between 7 and 9 then
    insert into public.notifications (user_id, kind, title, body, data)
    select cp.user_id, 'weigh_reminder', 'Имрӯз рӯзи вазнкашӣ ⚖️',
           'Саҳар, пеш аз хӯрок баркашед ва вазнро нависед.',
           jsonb_build_object('date', d, 'path', '/progress')
    from public.client_profiles cp
    join public.profiles p on p.id = cp.user_id
    where p.status = 'active' and cp.weigh_day = dow
      and (cp.created_at at time zone 'Asia/Dushanbe')::date < d
      -- касе, ки ду ҳафта наомадааст, ҳар ҳафта безор карда намешавад
      and public.client_last_active(cp.user_id, d) >= d - 14
      and not exists (select 1 from public.weight_logs w where w.client_id = cp.user_id and w.log_date = d)
      and not exists (select 1 from public.notifications x
        where x.user_id = cp.user_id and x.kind = 'weigh_reminder' and x.data->>'date' = d::text);
    get diagnostics k = row_count; n := n + k;
  end if;

  -- Чанд рӯз хабар нест, аз 12:00 то 15:00: баъди 3 рӯз ва боз як бор баъди 10 рӯз, дигар не
  if h between 12 and 14 then
    insert into public.notifications (user_id, kind, title, body, data)
    select q.user_id, 'comeback', 'Чанд рӯз аз шумо хабар нест 💚',
           case when q.medical then 'Вазни имрӯзаро қайд кунед. Як қадам кифоя аст.'
             else 'Имрӯз боз сар кунед: вазн, як хӯрок ё тренировкаро қайд кунед. Як қадам кифоя аст.' end,
           jsonb_build_object('date', d, 'since', q.last, 'step', case when d - q.last < 10 then 1 else 2 end, 'path', '/home')
    from (
      select cp.user_id, public.needs_doctor(cp) as medical, public.client_last_active(cp.user_id, d) as last
      from public.client_profiles cp
      join public.profiles p on p.id = cp.user_id
      where p.status = 'active'
    ) q
    where d - q.last between 3 and 16
      -- барои ҳамин хомӯшӣ ин қадам аллакай рафт
      and not exists (select 1 from public.notifications x
        where x.user_id = q.user_id and x.kind = 'comeback' and x.data->>'since' = q.last::text
          and (x.data->>'step')::int = case when d - q.last < 10 then 1 else 2 end)
      -- дар ин рӯзҳо паёми дигари ҳамин хел омад
      and not exists (select 1 from public.notifications x
        where x.user_id = q.user_id and x.kind in ('missed_3', 'comeback', 'weigh_reminder')
          and x.created_at > p_now - case x.kind when 'weigh_reminder' then interval '12 hours' else interval '3 days' end);
    get diagnostics k = row_count; n := n + k;
  end if;

  -- Ҷамъбасти ҳафта: якшанбе аз 19:00 то 22:00, танҳо ба касе, ки дар ин ҳафта чизе қайд кард
  if dow = 7 and h between 19 and 21 then
    insert into public.notifications (user_id, kind, title, body, data)
    select s.user_id, 'weekly_summary', 'Ҷамъбасти ҳафта',
      concat_ws(' ',
        case when s.medical then null
          when s.done > 0 then 'Ин ҳафта ' || s.done || ' тренировка иҷро шуд.'
          else 'Ин ҳафта тренировка набуд.' end,
        case when s.kg is null then 'Вазнро ҳам нависед, то фарқро бинед.'
          when s.diff > 1 and s.old then 'Вазн ' || replace(s.diff::text, '.', ',') || ' кг кам шуд. Ин зиёд аст: аз норм кам нахӯред.'
          when s.diff > 0 then 'Вазн ' || replace(s.diff::text, '.', ',') || ' кг кам шуд.'
          when s.diff < 0 then 'Вазн ' || replace((-s.diff)::text, '.', ',') || ' кг зиёд шуд: об ва намак ҳам таъсир мекунанд.'
          else 'Вазн дар ҷояш истод.' end),
      jsonb_build_object('date', d, 'path', '/progress')
    from (
      select cp.user_id, public.needs_doctor(cp) as medical, now_w.kg, prev.kg - now_w.kg as diff,
        (cp.created_at at time zone 'Asia/Dushanbe')::date <= d - 7 as old,
        (select count(*) from public.workouts w where w.client_id = cp.user_id and w.status = 'done' and w.workout_date between monday and d) as done
      from public.client_profiles cp
      join public.profiles p on p.id = cp.user_id
      left join lateral (
        select e.weight as kg from public.effective_weights e
        where e.client_id = cp.user_id and e.log_date between monday and d order by e.log_date desc limit 1) now_w on true
      left join lateral (
        select coalesce((select e.weight from public.effective_weights e
          where e.client_id = cp.user_id and e.log_date < monday order by e.log_date desc limit 1), cp.start_weight) as kg) prev on true
      where p.status = 'active'
        and (cp.created_at at time zone 'Asia/Dushanbe')::date <= d - 3
        and public.client_last_active(cp.user_id, d) >= monday
    ) s
    where not (s.medical and s.kg is null)
      and not exists (select 1 from public.notifications x
        where x.user_id = s.user_id and x.kind = 'weekly_summary' and x.data->>'date' = d::text);
    get diagnostics k = row_count; n := n + k;
    -- дар «Имрӯз» танҳо ҷамъбасти охирин мемонад
    if k > 0 then
      update public.notifications set read_at = p_now
      where kind = 'weekly_summary' and read_at is null and data->>'date' < d::text;
    end if;
  end if;
  return n;
end $$;
revoke all on function public.queue_nudges(timestamptz) from public, anon, authenticated;

-- cron_tick(): ҳамон кор + паёмҳои нав. Хато дар паёмҳо ёдраскунии тренировкаро намебандад.
create or replace function public.cron_tick()
returns void language plpgsql security definer set search_path = public as $$
declare
  url text;
  secret text;
begin
  perform public.queue_workout_reminders(now());
  begin
    perform public.queue_nudges(now());
  exception when others then
    raise warning 'queue_nudges: %', sqlerrm;
  end;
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

-- ---------------------------------------------------------------
-- 2. Телефонҳое, ки хабар мегиранд. Танҳо сервер мехонад ва менависад:
-- суроғаи push худаш калид аст, ба браузер баргардонда намешавад.
-- ---------------------------------------------------------------
create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  endpoint text not null unique check (char_length(endpoint) between 20 and 1000),
  p256dh text not null check (char_length(p256dh) between 80 and 100),
  auth text not null check (char_length(auth) between 20 and 30),
  created_at timestamptz not null default now()
);
create index push_subscriptions_user on public.push_subscriptions (user_id);
alter table public.push_subscriptions enable row level security;   -- бе policy: танҳо сервер
revoke all on public.push_subscriptions from public, anon, authenticated;
grant all on public.push_subscriptions to service_role;

alter table public.notifications add column push_sent_at timestamptz;

-- ---------------------------------------------------------------
-- 3. Калиди Web Push (VAPID): сервер онро як бор месозад, баъд ҳамеша ҳамонро мегирад
-- ---------------------------------------------------------------
create or replace function public.push_keys(p_public text default null, p_private text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v text;
begin
  select decrypted_secret into v from vault.decrypted_secrets where name = 'vaznoff_push_keys';
  if v is null and p_public is not null and p_private is not null then
    perform pg_advisory_xact_lock(hashtext('vaznoff_push_keys'));
    select decrypted_secret into v from vault.decrypted_secrets where name = 'vaznoff_push_keys';
    if v is null then
      if char_length(p_public) <> 87 or char_length(p_private) <> 43 then
        raise exception 'bad push keys' using errcode = '22023';
      end if;
      v := jsonb_build_object('public', p_public, 'private', p_private)::text;
      perform vault.create_secret(v, 'vaznoff_push_keys', 'VaznOff: Web Push (VAPID)');
    end if;
  end if;
  return v::jsonb;
end $$;
revoke all on function public.push_keys(text, text) from public, anon, authenticated;
grant execute on function public.push_keys(text, text) to service_role;
