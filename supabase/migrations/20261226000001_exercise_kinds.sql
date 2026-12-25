-- VaznOff — ду намуди нави машқ: кашиш ва мувозинат.
-- Файли алоҳида: қимати нави enum дар ҳамон як транзаксия истифода намешавад,
-- бинобар ин машқҳои нав дар файли навбатӣ илова мешаванд. Маълумоти мавҷуда тағйир намеёбад.

alter type public.exercise_category add value if not exists 'stretch';
alter type public.exercise_category add value if not exists 'balance';
