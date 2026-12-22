-- VaznOff — асбобҳои нав: ресмон, гиря, велосипед.
-- Файли алоҳида: қимати нави enum дар ҳамон як транзаксия истифода намешавад,
-- бинобар ин машқҳои нав дар файли навбатӣ илова мешаванд. Маълумоти мавҷуда тағйир намеёбад.

alter type public.equipment add value if not exists 'rope';
alter type public.equipment add value if not exists 'kettlebell';
alter type public.equipment add value if not exists 'bike';
