-- VaznOff — захираи файлҳо
-- Роҳи файл ҳамеша бо id-и соҳиб оғоз мешавад: <user_id>/<номи файл>

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('progress-photos', 'progress-photos', false, 3145728, array['image/jpeg', 'image/webp']),
  ('food-photos', 'food-photos', false, 3145728, array['image/jpeg', 'image/webp']),
  ('exercise-media', 'exercise-media', true, 52428800,
     array['image/jpeg', 'image/webp', 'image/png', 'image/gif', 'video/mp4', 'video/webm'])
on conflict (id) do nothing;

-- Аксҳои «пеш ва баъд»: ТАНҲО соҳиб. Барои тренер ва админ policy вуҷуд надорад.
create policy "progress photos: owner read" on storage.objects for select to authenticated
  using (bucket_id = 'progress-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "progress photos: owner insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'progress-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "progress photos: owner delete" on storage.objects for delete to authenticated
  using (bucket_id = 'progress-photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- Тренери фаъоли соҳиби папка? (бе cast ба uuid, то номи нодуруст хато надиҳад)
create or replace function public.is_trainer_of_folder(p_folder text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.trainer_clients tc
    where tc.trainer_id = auth.uid() and tc.client_id::text = p_folder and tc.status = 'active'
  )
$$;

-- Аксҳои хӯрок: соҳиб ва тренери фаъоли ӯ (тренер танҳо мебинад)
create policy "food photos: owner or trainer read" on storage.objects for select to authenticated
  using (bucket_id = 'food-photos' and (
    (storage.foldername(name))[1] = auth.uid()::text
    or public.is_trainer_of_folder((storage.foldername(name))[1])
  ));
create policy "food photos: owner insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'food-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "food photos: owner delete" on storage.objects for delete to authenticated
  using (bucket_id = 'food-photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- Видео ва аксҳои машқҳо: оммавӣ барои хондан, танҳо админ бор мекунад
create policy "exercise media: admin write" on storage.objects for insert to authenticated
  with check (bucket_id = 'exercise-media' and public.is_admin());
create policy "exercise media: admin update" on storage.objects for update to authenticated
  using (bucket_id = 'exercise-media' and public.is_admin());
create policy "exercise media: admin delete" on storage.objects for delete to authenticated
  using (bucket_id = 'exercise-media' and public.is_admin());
