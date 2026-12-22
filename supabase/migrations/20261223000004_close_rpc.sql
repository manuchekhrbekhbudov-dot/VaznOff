-- VaznOff — функсияҳои база барои меҳмони бе вуруд пӯшида мешаванд.
--
-- Postgres ба ҳар функсияи нав худкор ба ҲАМА (public) иҷозат медиҳад. Барои ҳамин
-- «revoke execute … from anon» дар миграцияҳои пештара кор накард: меҳмон рӯйхати
-- тренерҳоро (ном, шаҳр, зал, таҷриба, матни «дар бораи худ») мустақим аз API мехонд.
-- Танҳо ҳуқуқи даъват: ягон ҷадвал ё сатр иваз намешавад.

-- Инҳо танҳо барои корбари воридшуда
revoke execute on function public.list_trainers(smallint) from public, anon;
revoke execute on function public.find_trainer_by_code(text) from public, anon;
revoke execute on function public.pending_requests_for_me() from public, anon;
revoke execute on function public.find_group_by_code(text) from public, anon;
revoke execute on function public.join_group(text, boolean) from public, anon;
revoke execute on function public.set_rating_visibility(boolean) from public, anon;
revoke execute on function public.group_leaderboard(bigint) from public, anon;

grant execute on function public.list_trainers(smallint) to authenticated, service_role;
grant execute on function public.find_trainer_by_code(text) to authenticated, service_role;
grant execute on function public.pending_requests_for_me() to authenticated, service_role;
grant execute on function public.find_group_by_code(text) to authenticated, service_role;
grant execute on function public.join_group(text, boolean) to authenticated, service_role;
grant execute on function public.set_rating_visibility(boolean) to authenticated, service_role;
grant execute on function public.group_leaderboard(bigint) to authenticated, service_role;

-- Ҳисоби рақамҳои таомро танҳо худи база (триггерҳо) даъват мекунад
revoke execute on function public.recompute_recipe(int) from public, anon, authenticated;
