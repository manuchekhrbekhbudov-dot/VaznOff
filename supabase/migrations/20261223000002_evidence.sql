-- VaznOff — маълумоти далелнок: хӯрок, машқ, бехатарӣ
--   1) foods      — манбаъ, нахи ғизоӣ, намак, қадамҳои пухтан, 45 хӯрок + 8 газаки нав
--   2) exercises  — MET (2024 Compendium), мушакҳо, хатои маъмул, варианти осон ва хонагӣ, 7 машқи нав
--   3) client_profiles — бемории гурда, ҷарроҳии нав; мақсади BMI < 18,5 қабул намешавад
--   4) menu_picks — хӯроки ивазшуда ё пешниҳоди тренер
-- Танҳо илова мешавад: ягон сатри корбарон нест ё иваз намешавад.
-- Рақамҳо ва манбаъҳо: docs/AUDIT.md

-- ---------------------------------------------------------------
-- 1. Хӯрокҳо: сутунҳои нав
-- ---------------------------------------------------------------
alter table public.foods
  add column verified boolean not null default true,        -- false = манбаъ нест, ба корбар нишон дода намешавад
  add column on_menu boolean not null default false,        -- танҳо инҳо ба менюи худкор дохил мешаванд
  add column fried boolean not null default false,          -- дар равғани зиёд бирён
  add column fiber_100 numeric(5,1) check (fiber_100 is null or fiber_100 between 0 and 100),
  add column sugar_100 numeric(5,1) check (sugar_100 is null or sugar_100 between 0 and 100),
  add column sodium_mg_100 numeric(7,1) check (sodium_mg_100 is null or sodium_mg_100 between 0 and 40000),
  add column raw_factor numeric(5,3) check (raw_factor is null or raw_factor between 0.05 and 3), -- г хом/хушк барои 1 г пухта
  add column raw_label text check (raw_label is null or raw_label in ('хом', 'хушк')),
  add column usda_ndb text,                                  -- рақами NDB дар USDA SR Legacy
  add column source_url text check (source_url is null or source_url ~ '^https://'),
  add column cook_minutes smallint check (cook_minutes is null or cook_minutes between 1 and 240),
  add column steps text[] not null default '{}',             -- қадамҳои пухтан
  add column image_url text check (image_url is null or image_url ~ '^https?://'); -- акси воқеӣ (админ мегузорад)
create index foods_on_menu on public.foods (on_menu) where on_menu;

-- Рецепт: нахи ғизоӣ, қанд ва натрий ҳам аз компонентҳо ҳисоб мешаванд
create or replace function public.recompute_recipe(p_recipe int)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_yield numeric; v_is_recipe boolean;
  v_k numeric; v_p numeric; v_f numeric; v_c numeric;
  v_fib numeric; v_sug numeric; v_na numeric;
  v_n int; v_complete boolean;
begin
  select recipe_yield_g, is_recipe into v_yield, v_is_recipe from public.foods where id = p_recipe;
  if not coalesce(v_is_recipe, false) then return; end if;

  select count(*),
         bool_and(f.kcal_100 is not null and f.protein_100 is not null
                  and f.fat_100 is not null and f.carb_100 is not null),
         sum(i.grams * f.kcal_100 / 100), sum(i.grams * f.protein_100 / 100),
         sum(i.grams * f.fat_100 / 100),  sum(i.grams * f.carb_100 / 100),
         sum(i.grams * coalesce(f.fiber_100, 0) / 100),
         sum(i.grams * coalesce(f.sugar_100, 0) / 100),
         sum(i.grams * coalesce(f.sodium_mg_100, 0) / 100)
    into v_n, v_complete, v_k, v_p, v_f, v_c, v_fib, v_sug, v_na
  from public.food_recipe_items i join public.foods f on f.id = i.ingredient_id
  where i.recipe_id = p_recipe;

  perform set_config('vaznoff.recompute', 'on', true);
  if v_n = 0 or not v_complete or v_yield is null then
    update public.foods set kcal_100 = null, protein_100 = null, fat_100 = null, carb_100 = null,
      fiber_100 = null, sugar_100 = null, sodium_mg_100 = null
    where id = p_recipe;
  else
    update public.foods set
      kcal_100 = round(v_k / v_yield * 100, 1),
      protein_100 = round(v_p / v_yield * 100, 1),
      fat_100 = round(v_f / v_yield * 100, 1),
      carb_100 = round(v_c / v_yield * 100, 1),
      fiber_100 = round(v_fib / v_yield * 100, 1),
      sugar_100 = round(v_sug / v_yield * 100, 1),
      sodium_mg_100 = round(v_na / v_yield * 100, 1)
    where id = p_recipe;
  end if;
  perform set_config('vaznoff.recompute', 'off', true);
end $$;

create or replace function public.foods_protect_recipe_numbers()
returns trigger language plpgsql as $$
begin
  if new.is_recipe and coalesce(current_setting('vaznoff.recompute', true), 'off') <> 'on' then
    new.kcal_100 := old.kcal_100; new.protein_100 := old.protein_100;
    new.fat_100 := old.fat_100;   new.carb_100 := old.carb_100;
    new.fiber_100 := old.fiber_100; new.sugar_100 := old.sugar_100; new.sodium_mg_100 := old.sodium_mg_100;
  end if;
  return new;
end $$;

create or replace function public.foods_after_update()
returns trigger language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  if pg_trigger_depth() > 6 then return null; end if;
  if new.is_recipe and (new.recipe_yield_g is distinct from old.recipe_yield_g
                        or new.is_recipe is distinct from old.is_recipe) then
    perform public.recompute_recipe(new.id);
  end if;
  if (new.kcal_100, new.protein_100, new.fat_100, new.carb_100, new.fiber_100, new.sugar_100, new.sodium_mg_100)
     is distinct from
     (old.kcal_100, old.protein_100, old.fat_100, old.carb_100, old.fiber_100, old.sugar_100, old.sodium_mg_100) then
    for r in select distinct recipe_id from public.food_recipe_items where ingredient_id = new.id loop
      perform public.recompute_recipe(r.recipe_id);
    end loop;
  end if;
  return null;
end $$;


-- Манбаъ, нахи ғизоӣ, қанд ва натрий (USDA SR Legacy) барои хӯрокҳои оддии мавҷуда
update public.foods f set usda_ndb = v.ndb, source_url = v.url, fiber_100 = v.fib, sugar_100 = v.sug, sodium_mg_100 = v.na
from (values

  ('rice_raw', '20444', 'https://fdc.nal.usda.gov/food-search/?query=rice+white+long-grain+regular+raw+unenriched&type=SR+Legacy', 1.3, 0.1, 5),
  ('rice_cooked', '20445', 'https://fdc.nal.usda.gov/food-search/?query=rice+white+long-grain+regular+unenriched+cooked+without+salt&type=SR+Legacy', 0.4, 0.1, 1),
  ('oats_raw', '20038', 'https://fdc.nal.usda.gov/food-search/?query=oats&type=SR+Legacy', 10.6, null, 2),
  ('buckwheat_cooked', '20010', 'https://fdc.nal.usda.gov/food-search/?query=buckwheat+groats+roasted+cooked&type=SR+Legacy', 2.7, 0.9, 4),
  ('bulgur_cooked', '20013', 'https://fdc.nal.usda.gov/food-search/?query=bulgur+cooked&type=SR+Legacy', 4.5, 0.1, 5),
  ('pasta_cooked', '20121', 'https://fdc.nal.usda.gov/food-search/?query=pasta+cooked+enriched+without+added+salt&type=SR+Legacy', 1.8, 0.6, 1),
  ('flour_wheat', '20081', 'https://fdc.nal.usda.gov/food-search/?query=wheat+flour+white+all-purpose+enriched+bleached&type=SR+Legacy', 2.7, 0.3, 2),
  ('beef_lean_raw', '23562', 'https://fdc.nal.usda.gov/food-search/?query=beef+ground+90%25+lean+meat+%2F+10%25+fat+raw&type=SR+Legacy', 0, 0, 66),
  ('beef_fatty_raw', '23572', 'https://fdc.nal.usda.gov/food-search/?query=beef+ground+80%25+lean+meat+%2F+20%25+fat+raw&type=SR+Legacy', 0, 0, 66),
  ('lamb_raw', '17224', 'https://fdc.nal.usda.gov/food-search/?query=lamb+ground+raw&type=SR+Legacy', 0, 0, 59),
  ('chicken_breast_raw', '5062', 'https://fdc.nal.usda.gov/food-search/?query=chicken+broiler+or+fryers+breast+skinless+boneless+meat+only&type=SR+Legacy', 0, 0, 45),
  ('chicken_breast_cooked', '5064', 'https://fdc.nal.usda.gov/food-search/?query=chicken+broilers+or+fryers+breast+meat+only+cooked+roasted&type=SR+Legacy', 0, 0, 74),
  ('tuna_canned', '15184', 'https://fdc.nal.usda.gov/food-search/?query=fish+tuna+light+canned+in+water+without+salt+drained+solids&type=SR+Legacy', 0, 0, 50),
  ('carp_cooked', '15009', 'https://fdc.nal.usda.gov/food-search/?query=fish+carp+cooked+dry+heat&type=SR+Legacy', 0, null, 63),
  ('egg_raw', '1123', 'https://fdc.nal.usda.gov/food-search/?query=egg+whole+raw+fresh&type=SR+Legacy', 0, 0.4, 142),
  ('egg_boiled', '1129', 'https://fdc.nal.usda.gov/food-search/?query=egg+whole+cooked+hard-boiled&type=SR+Legacy', 0, 1.1, 124),
  ('milk_whole', '1077', 'https://fdc.nal.usda.gov/food-search/?query=milk+whole+3.25%25+milkfat+with+added+vitamin+d&type=SR+Legacy', 0, 5.1, 43),
  ('milk_low', '1082', 'https://fdc.nal.usda.gov/food-search/?query=milk+lowfat+fluid+1%25+milkfat+with+added+vitamin+a+and+vitami&type=SR+Legacy', 0, 5.2, 44),
  ('yogurt_plain', '1116', 'https://fdc.nal.usda.gov/food-search/?query=yogurt+plain+whole+milk+8+grams+protein+per+8+ounce&type=SR+Legacy', 0, 4.7, 46),
  ('chakka', '1293', 'https://fdc.nal.usda.gov/food-search/?query=yogurt+greek+plain+whole+milk&type=SR+Legacy', 0, 4, 35),
  ('kefir', '1289', 'https://fdc.nal.usda.gov/food-search/?query=kefir+lowfat+plain+lifeway&type=SR+Legacy', 0, 4.6, 40),
  ('cottage_cheese', '1015', 'https://fdc.nal.usda.gov/food-search/?query=cheese+cottage+lowfat+2%25+milkfat&type=SR+Legacy', 0, 4, 308),
  ('feta', '1019', 'https://fdc.nal.usda.gov/food-search/?query=cheese+feta&type=SR+Legacy', 0, 4.1, 1139),
  ('butter', '1001', 'https://fdc.nal.usda.gov/food-search/?query=butter+salted&type=SR+Legacy', 0, 0.1, 643),
  ('chickpeas_dry', '16056', 'https://fdc.nal.usda.gov/food-search/?query=chickpeas+%28garbanzo+beans+bengal+gram%29+mature+seeds+raw&type=SR+Legacy', 12.2, 10.7, 24),
  ('chickpeas_cooked', '16057', 'https://fdc.nal.usda.gov/food-search/?query=chickpeas+%28garbanzo+beans+bengal+gram%29+mature+seeds+cooked+b&type=SR+Legacy', 7.6, 4.8, 7),
  ('lentils_cooked', '16070', 'https://fdc.nal.usda.gov/food-search/?query=lentils+mature+seeds+cooked+boiled+without+salt&type=SR+Legacy', 7.9, 1.8, 2),
  ('mung_dry', '16080', 'https://fdc.nal.usda.gov/food-search/?query=mung+beans+mature+seeds+raw&type=SR+Legacy', 16.3, 6.6, 15),
  ('potato_raw', '11352', 'https://fdc.nal.usda.gov/food-search/?query=potatoes+flesh+and+skin+raw&type=SR+Legacy', 2.1, 0.8, 6),
  ('potato_boiled', '11365', 'https://fdc.nal.usda.gov/food-search/?query=potatoes+boiled+cooked+in+skin+flesh+without+salt&type=SR+Legacy', 1.8, 0.9, 4),
  ('onion', '11282', 'https://fdc.nal.usda.gov/food-search/?query=onions+raw&type=SR+Legacy', 1.7, 4.2, 4),
  ('carrot', '11124', 'https://fdc.nal.usda.gov/food-search/?query=carrots+raw&type=SR+Legacy', 2.8, 4.7, 69),
  ('tomato', '11529', 'https://fdc.nal.usda.gov/food-search/?query=tomatoes+red+ripe+raw+year+round+average&type=SR+Legacy', 1.2, 2.6, 5),
  ('cucumber', '11205', 'https://fdc.nal.usda.gov/food-search/?query=cucumber+with+peel+raw&type=SR+Legacy', 0.5, 1.7, 2),
  ('cabbage', '11109', 'https://fdc.nal.usda.gov/food-search/?query=cabbage+raw&type=SR+Legacy', 2.5, 3.2, 18),
  ('bell_pepper', '11821', 'https://fdc.nal.usda.gov/food-search/?query=peppers+sweet+red+raw&type=SR+Legacy', 2.1, 4.2, 4),
  ('pumpkin', '11422', 'https://fdc.nal.usda.gov/food-search/?query=pumpkin+raw&type=SR+Legacy', 0.5, 2.8, 1),
  ('herbs', '11165', 'https://fdc.nal.usda.gov/food-search/?query=coriander+%28cilantro%29+leaves+raw&type=SR+Legacy', 2.8, 0.9, 46),
  ('apple', '9003', 'https://fdc.nal.usda.gov/food-search/?query=apples+raw+with+skin&type=SR+Legacy', 2.4, 10.4, 1),
  ('banana', '9040', 'https://fdc.nal.usda.gov/food-search/?query=bananas+raw&type=SR+Legacy', 2.6, 12.2, 1),
  ('grapes', '9132', 'https://fdc.nal.usda.gov/food-search/?query=grapes+red+or+green+%28european+type+such+as+thompson+seedless&type=SR+Legacy', 0.9, 15.5, 2),
  ('watermelon', '9326', 'https://fdc.nal.usda.gov/food-search/?query=watermelon+raw&type=SR+Legacy', 0.4, 6.2, 1),
  ('melon', '9184', 'https://fdc.nal.usda.gov/food-search/?query=melons+honeydew+raw&type=SR+Legacy', 0.8, 8.1, 18),
  ('apricot', '9021', 'https://fdc.nal.usda.gov/food-search/?query=apricots+raw&type=SR+Legacy', 2, 9.2, 1),
  ('dried_apricot', '9032', 'https://fdc.nal.usda.gov/food-search/?query=apricots+dried+sulfured+uncooked&type=SR+Legacy', 7.3, 53.4, 10),
  ('pomegranate', '9286', 'https://fdc.nal.usda.gov/food-search/?query=pomegranates+raw&type=SR+Legacy', 4, 13.7, 3),
  ('orange', '9200', 'https://fdc.nal.usda.gov/food-search/?query=oranges+raw+all+commercial+varieties&type=SR+Legacy', 2.4, 9.4, 0),
  ('raisins', '9298', 'https://fdc.nal.usda.gov/food-search/?query=raisins+seedless&type=SR+Legacy', 3.7, 59.2, 11),
  ('walnuts', '12155', 'https://fdc.nal.usda.gov/food-search/?query=nuts+walnuts+english&type=SR+Legacy', 6.7, 2.6, 2),
  ('almonds', '12061', 'https://fdc.nal.usda.gov/food-search/?query=nuts+almonds&type=SR+Legacy', 12.5, 4.4, 1),
  ('vegetable_oil', '4044', 'https://fdc.nal.usda.gov/food-search/?query=oil+soybean+salad+or+cooking&type=SR+Legacy', 0, 0, 0),
  ('sugar', '19335', 'https://fdc.nal.usda.gov/food-search/?query=sugars+granulated&type=SR+Legacy', 0, 99.8, 1),
  ('honey', '19296', 'https://fdc.nal.usda.gov/food-search/?query=honey&type=SR+Legacy', 0.2, 82.1, 4),
  ('tea_green', '14278', 'https://fdc.nal.usda.gov/food-search/?query=beverages+tea+green+brewed+regular&type=SR+Legacy', 0, 0, 1),
  ('water', '14411', 'https://fdc.nal.usda.gov/food-search/?query=beverages+water+tap+drinking&type=SR+Legacy', 0, 0, 4)
) as v(slug, ndb, url, fib, sug, na) where f.slug = v.slug;

-- Чор ислоҳ аз рӯи нусхаи охирини USDA (docs/AUDIT.md)
update public.foods set kcal_100 = 265, protein_100 = 14.2, fat_100 = 21.5, carb_100 = 3.9 where slug = 'feta';
update public.foods set kcal_100 = 26, protein_100 = 1, fat_100 = 0.3, carb_100 = 6 where slug = 'bell_pepper';
update public.foods set kcal_100 = 43, protein_100 = 3.8, fat_100 = 1, carb_100 = 4.8 where slug = 'kefir';
update public.foods set kcal_100 = 299, protein_100 = 3.3, fat_100 = 0.3, carb_100 = 79.3 where slug = 'raisins';

-- Манбаъ нест → ба корбар нишон дода намешавад
update public.foods set verified = false where slug in ('qurut', 'qurutob_normal', 'qurutob_light');
-- Дар равғани зиёд бирён
update public.foods set fried = true where slug in ('tukhmbiryon', 'osh_normal', 'sambusa_normal');

-- Ченаки хона: 1 қошуқи хурд равған = 4,5 г (USDA: 1 қошуқи калон 13,6 г), маска = 5 г
update public.foods set portion_g = 4.5, portion_label = '1 қошуқи хурд' where slug = 'vegetable_oil';
update public.foods set portion_g = 5, portion_label = '1 қошуқи хурд' where slug = 'butter';

-- Компонентҳои нав (USDA SR Legacy)
insert into public.foods (slug, name_tj, name_alt, category, kcal_100, protein_100, fat_100, carb_100, fiber_100, sugar_100, sodium_mg_100, portion_g, portion_label, source, usda_ndb, source_url, needs_verification, verified) values
  ('oats_cooked', 'Овсянка (дар об пухта)', 'Oatmeal, cooked in water / Овсянка на воде', 'grain', 71, 2.5, 1.5, 12, 1.7, 0.3, 4, 250, '1 коса', 'USDA FDC (SR Legacy)', '8121', 'https://fdc.nal.usda.gov/food-search/?query=cereals+oats+regular+and+quick+unenriched+cooked+with+water&type=SR+Legacy', false, true),
  ('oats_dry', 'Овсянка (хушк)', 'Rolled oats, dry / Овсяные хлопья', 'grain', 379, 13.2, 6.5, 67.7, 10.1, 1, 6, 40, '4 қошуқи калон', 'USDA FDC (SR Legacy)', '8120', 'https://fdc.nal.usda.gov/food-search/?query=cereals+oats+regular+and+quick+not+fortified+dry&type=SR+Legacy', false, true),
  ('bread_rye', 'Нони сиёҳ', 'Rye bread / Ржаной хлеб', 'bread', 259, 8.5, 3.3, 48.3, 5.8, 3.9, 603, 30, '1 бурида', 'USDA FDC (SR Legacy)', '18060', 'https://fdc.nal.usda.gov/food-search/?query=bread+rye&type=SR+Legacy', false, true),
  ('beans_cooked', 'Лӯбиёи судак', 'Kidney beans, boiled / Фасоль варёная', 'legume', 127, 8.7, 0.5, 22.8, 7.4, 0.3, 2, 150, '1 косаи хурд', 'USDA FDC (SR Legacy)', '16033', 'https://fdc.nal.usda.gov/food-search/?query=beans+kidney+red+mature+seeds+cooked+boiled+without+salt&type=SR+Legacy', false, true),
  ('mung_cooked', 'Моши судак', 'Mung beans, boiled / Маш варёный', 'legume', 105, 7, 0.4, 19.2, 7.6, 2, 2, 150, '1 косаи хурд', 'USDA FDC (SR Legacy)', '16081', 'https://fdc.nal.usda.gov/food-search/?query=mung+beans+mature+seeds+cooked+boiled+without+salt&type=SR+Legacy', false, true),
  ('beef_lean_cooked', 'Гӯшти гови бечарб (пухта)', 'Lean beef, cooked / Говядина постная', 'meat', 163, 29.9, 3.9, 0, 0, 0, 67, 120, '1 порсия', 'USDA FDC (SR Legacy)', '13418', 'https://fdc.nal.usda.gov/food-search/?query=beef+round+eye+of+round+roast+boneless+separable+lean+only+t&type=SR+Legacy', false, true),
  ('pollock_cooked', 'Минтай (пухта)', 'Pollock, cooked / Минтай', 'fish', 87, 19.4, 1, 0, null, null, 166, 150, '1 порсия', 'USDA FDC (SR Legacy)', '15267', 'https://fdc.nal.usda.gov/food-search/?query=fish+pollock+alaska+cooked+%28not+previously+frozen%29&type=SR+Legacy', false, true),
  ('tvorog', 'Творог (камчарб, бенамак)', 'Cottage cheese, low-fat, unsalted / Творог нежирный', 'dairy', 72, 12.4, 1, 2.7, 0, 2.7, 13, 150, '1 косаи хурд', 'USDA FDC (SR Legacy)', '43352', 'https://fdc.nal.usda.gov/food-search/?query=cheese+cottage+lowfat+1%25+milkfat+no+sodium+added&type=SR+Legacy', false, true),
  ('salt', 'Намак', 'Salt / Соль', 'other', 0, 0, 0, 0, 0, 0, 38758, 1, null, 'USDA FDC (SR Legacy)', '2047', 'https://fdc.nal.usda.gov/food-search/?query=salt+table&type=SR+Legacy', false, true);

-- Чанд грамм хом ё хушк барои 1 г пухта (USDA: ҳамон маҳсулот хом ва пухта)
update public.foods set raw_factor = 0.187, raw_label = 'хушк' where slug = 'oats_cooked';
update public.foods set raw_factor = 0.266, raw_label = 'хушк' where slug = 'buckwheat_cooked';
update public.foods set raw_factor = 0.356, raw_label = 'хушк' where slug = 'rice_cooked';
update public.foods set raw_factor = 0.377, raw_label = 'хушк' where slug = 'beans_cooked';
update public.foods set raw_factor = 0.303, raw_label = 'хушк' where slug = 'mung_cooked';
update public.foods set raw_factor = 0.33, raw_label = 'хушк' where slug = 'lentils_cooked';
update public.foods set raw_factor = 0.434, raw_label = 'хушк' where slug = 'chickpeas_cooked';
update public.foods set raw_factor = 1.379, raw_label = 'хом' where slug = 'chicken_breast_cooked';
update public.foods set raw_factor = 1.277, raw_label = 'хом' where slug = 'beef_lean_cooked';
update public.foods set raw_factor = 1.282, raw_label = 'хом' where slug = 'carp_cooked';
update public.foods set raw_factor = 1.131, raw_label = 'хом' where slug = 'pollock_cooked';

-- 45 хӯрок ва 8 газак. Рақамҳо худкор аз компонентҳо ҳисоб мешаванд.
insert into public.foods (slug, name_tj, name_alt, category, meal_tags, is_recipe, recipe_yield_g, portion_g, portion_label, source, needs_verification, on_menu, cook_minutes, steps) values
  ('bf_eggs_salad', 'Тухми судак бо помидору бодиринг', 'Boiled eggs with tomato and cucumber / Варёные яйца с помидорами и огурцами', 'dish', array['breakfast']::public.meal_type[], true, 480, 480, '1 табақ', 'Ҳисоб аз таркиб (USDA)', false, true, 12, array['Тухмро ба оби ҷӯшон андозед ва 8–10 дақиқа судак кунед.', 'Помидору бодирингро шуста, калон-калон буред ва бо равған омехта кунед.', 'Бо чакка, кабудӣ ва нони сиёҳ ба табақ гузоред. Намак лозим нест.']::text[]),
  ('bf_omelet_cabbage', 'Омлет бо карам ва сабзӣ', 'Omelette with cabbage and carrot / Омлет с капустой и морковью', 'dish', array['breakfast']::public.meal_type[], true, 413, 413, '1 табақ', 'Ҳисоб аз таркиб (USDA)', false, true, 15, array['Карам, сабзӣ ва пиёзро реза буред.', 'Дар тоба бо равған ва 3 қошуқ об 5–6 дақиқа дам диҳед.', 'Тухмро занед, болояш резед, сарпӯшро пӯшед ва бо оташи паст 4–5 дақиқа пазед.', 'Кабудӣ пошида, бо чакка ва нони сиёҳ хӯред.']::text[]),
  ('bf_oats_apple', 'Овсянка бо себ ва творог', 'Oatmeal with apple and cottage cheese / Овсянка с яблоком и творогом', 'dish', array['breakfast']::public.meal_type[], true, 605, 605, '1 коса', 'Ҳисоб аз таркиб (USDA)', false, true, 10, array['Овсянкаро ба оби ҷӯшон андозед ва 5 дақиқа бо оташи паст пазед.', 'Себро майда буред ва ба овсянка омезед.', 'Болояш творог ва ҷурғот гузоред. Шакар лозим нест, себ ширин аст.']::text[]),
  ('bf_oats_pumpkin', 'Овсянка бо каду ва творог', 'Oatmeal with pumpkin and cottage cheese / Овсянка с тыквой и творогом', 'dish', array['breakfast']::public.meal_type[], true, 645, 645, '1 коса', 'Ҳисоб аз таркиб (USDA)', false, true, 20, array['Кадуро майда бурида, дар каме об 10–12 дақиқа пазед, то нарм шавад.', 'Овсянка ва обро илова карда, боз 5 дақиқа пазед.', 'Себи тарошида, творог ва ҷурғотро болояш гузоред.']::text[]),
  ('bf_tvorog_apple_carrot', 'Творог бо себ, сабзӣ ва нони сиёҳ', 'Cottage cheese with apple, carrot and rye bread / Творог с яблоком, морковью и ржаным хлебом', 'dish', array['breakfast']::public.meal_type[], true, 500, 500, '1 табақ', 'Ҳисоб аз таркиб (USDA)', false, true, 7, array['Себ ва сабзиро аз тарошгар гузаронед.', 'Бо творог ва ҷурғот омехта кунед.', 'Бо як-ду буридаи нони сиёҳ хӯред.']::text[]),
  ('bf_tvorog_pumpkin_bake', 'Творогу кадуи дар танӯрча пухта', 'Baked cottage cheese with pumpkin / Творожная запеканка с тыквой', 'dish', array['breakfast']::public.meal_type[], true, 470, 470, '1 табақ', 'Ҳисоб аз таркиб (USDA)', false, true, 30, array['Каду ва себро аз тарошгар гузаронед.', 'Бо творог, тухм ва овсянкаи хушк омехта кунед.', 'Дар қолаб ҳамвор карда, дар танӯрчаи гарм (180 °C) 25 дақиқа пазед.']::text[]),
  ('bf_chakka_salad', 'Чакка бо бодиринг, помидор ва нони сиёҳ', 'Strained yogurt with cucumber, tomato and rye bread / Чакка с огурцом, помидором и ржаным хлебом', 'dish', array['breakfast']::public.meal_type[], true, 505, 505, '1 табақ', 'Ҳисоб аз таркиб (USDA)', false, true, 5, array['Бодиринг ва помидорро майда буред, кабудиро реза кунед.', 'Бо чакка ва равған омехта кунед ё паҳлуи ҳам гузоред.', 'Бо нони сиёҳ хӯред. Намак лозим нест.']::text[]),
  ('bf_buckwheat_egg', 'Гречка бо тухм ва салати карам', 'Buckwheat with eggs and cabbage salad / Гречка с яйцом и салатом из капусты', 'dish', array['breakfast']::public.meal_type[], true, 484.4, 484.4, '1 табақ', 'Ҳисоб аз таркиб (USDA)', false, true, 20, array['Гречкаро шӯед ва дар ду баробар об бо оташи паст 15 дақиқа пазед.', 'Тухмро 8–10 дақиқа судак кунед.', 'Карам ва сабзиро реза карда, бо равған омехта кунед.', 'Ҳамаро ба табақ гузоред, кабудӣ пошед.']::text[]),
  ('bf_buckwheat_tvorog', 'Гречка бо творог ва себ', 'Buckwheat with cottage cheese and apple / Гречка с творогом и яблоком', 'dish', array['breakfast']::public.meal_type[], true, 620, 620, '1 коса', 'Ҳисоб аз таркиб (USDA)', false, true, 20, array['Гречкаро шӯед ва дар ду баробар об бо оташи паст 15 дақиқа пазед.', 'Себро майда буред.', 'Гречкаи ширгармро бо творог, себ ва ҷурғот омезед.']::text[]),
  ('bf_potato_egg', 'Картошкаи судак бо тухм ва бодиринг', 'Boiled potatoes with eggs and cucumber / Варёный картофель с яйцом и огурцом', 'dish', array['breakfast']::public.meal_type[], true, 575.4, 575.4, '1 табақ', 'Ҳисоб аз таркиб (USDA)', false, true, 25, array['Картошкаро бо пӯст 20 дақиқа судак кунед, тухмро 8–10 дақиқа.', 'Бодиринг ва помидорро бурида, бо равған омехта кунед.', 'Чаккаро бо кабудӣ омехта карда, болои картошка гузоред.']::text[]),
  ('bf_eggs_tomato', 'Тухм дар помидор', 'Eggs poached in tomato / Яйца в томатах', 'dish', array['breakfast']::public.meal_type[], true, 434, 434, '1 табақ', 'Ҳисоб аз таркиб (USDA)', false, true, 15, array['Пиёзро реза карда, бо равған 2 дақиқа гарм кунед.', 'Помидори резашударо андозед ва 5–6 дақиқа дам диҳед.', 'Тухмҳоро ба помидор шиканед, сарпӯшро пӯшед ва 4–5 дақиқа пазед.', 'Кабудӣ пошида, бо нони сиёҳ хӯред.']::text[]),
  ('bf_lentils_egg', 'Наск бо сабзӣ ва тухм', 'Lentils with carrot and egg / Чечевица с морковью и яйцом', 'dish', array['breakfast']::public.meal_type[], true, 443.4, 443.4, '1 табақ', 'Ҳисоб аз таркиб (USDA)', false, true, 25, array['Наскро шӯед ва 20 дақиқа судак кунед.', 'Сабзӣ ва пиёзро реза карда, бо каме равған ва об 7–8 дақиқа дам диҳед.', 'Бо наск омехта кунед, тухми судак ва бодирингро паҳлуяш гузоред.', 'Бо як бурида нони сиёҳ хӯред.']::text[]),
  ('bf_chicken_bread', 'Нони сиёҳ бо синаи мурғ ва сабзавот', 'Rye bread with chicken breast and vegetables / Ржаной хлеб с куриной грудкой и овощами', 'dish', array['breakfast']::public.meal_type[], true, 440, 440, '1 табақ', 'Ҳисоб аз таркиб (USDA)', false, true, 20, array['Синаи мурғро 15–18 дақиқа судак кунед ва борик буред.', 'Ба болои нон ба ҷои майонез чакка молед.', 'Мурғ ва каме помидорро болояш гузоред.', 'Помидор, бодиринг ва карами боқимондаро бо равған салат кунед.']::text[]),
  ('bf_omelet_tvorog', 'Омлет бо творог ва кабудӣ', 'Omelette with cottage cheese and herbs / Омлет с творогом и зеленью', 'dish', array['breakfast']::public.meal_type[], true, 453, 453, '1 табақ', 'Ҳисоб аз таркиб (USDA)', false, true, 12, array['Тухмро бо творог ва кабудии резашуда омехта кунед.', 'Дар тоба бо равған, зери сарпӯш, бо оташи паст 6–7 дақиқа пазед.', 'Бо помидор, бодиринг ва нони сиёҳ хӯред.']::text[]),
  ('bf_pumpkin_tvorog', 'Кадуи пухта бо творог ва себ', 'Baked pumpkin with cottage cheese and apple / Печёная тыква с творогом и яблоком', 'dish', array['breakfast']::public.meal_type[], true, 610, 610, '1 табақ', 'Ҳисоб аз таркиб (USDA)', false, true, 30, array['Каду ва себро мукааб буред.', 'Дар танӯрчаи гарм (180 °C) 20–25 дақиқа пазед, то нарм шавад.', 'Болояш творог, ҷурғот ва овсянкаи хушк пошед.']::text[]),
  ('ln_chicken_buckwheat', 'Синаи мурғ бо гречка ва салат', 'Chicken breast with buckwheat and salad / Куриная грудка с гречкой и салатом', 'dish', array['lunch']::public.meal_type[], true, 639.3, 639.3, '1 табақ', 'Ҳисоб аз таркиб (USDA)', false, true, 25, array['Гречкаро шӯед ва дар ду баробар об бо оташи паст 15 дақиқа пазед.', 'Синаи мурғро борик буред ва дар тоба бо 2 қошуқ об 10–12 дақиқа пазед, то дарунаш пурра сафед шавад.', 'Помидор, бодиринг, карам ва кабудиро реза карда, бо равған омехта кунед.', 'Гречка, мурғ ва салатро ба табақ гузоред, бо нони сиёҳ хӯред.']::text[]),
  ('ln_beef_potato', 'Гӯшти гов бо картошка ва сабзӣ', 'Beef with potatoes and carrots / Говядина с картофелем и морковью', 'dish', array['lunch']::public.meal_type[], true, 708.5, 708.5, '1 табақ', 'Ҳисоб аз таркиб (USDA)', false, true, 30, array['Гӯшти бечарбро борик-борик буред ва дар деги гарм бо равған ва пиёз 5 дақиқа гардонед.', 'Сабзӣ, картошка ва карамро андозед, 1 стакан об резед.', 'Зери сарпӯш бо оташи паст 20–25 дақиқа дам диҳед.', 'Дар охир помидор ва намакро илова кунед, бо нони сиёҳ хӯред.']::text[]),
  ('ln_carp_potato', 'Моҳӣ бо картошка ва салати карам', 'Baked carp with potatoes and cabbage salad / Рыба с картофелем и салатом из капусты', 'dish', array['lunch']::public.meal_type[], true, 645.5, 645.5, '1 табақ', 'Ҳисоб аз таркиб (USDA)', false, true, 30, array['Моҳиро тоза карда, дар танӯрчаи гарм (200 °C) 20–25 дақиқа пазед.', 'Картошкаро бо пӯст 20 дақиқа судак кунед.', 'Карам ва сабзиро реза карда, бо равған ва кабудӣ омехта кунед.', 'Бо як бурида нони сиёҳ хӯред.']::text[]),
  ('ln_lentil_soup_chicken', 'Шӯрбои наск бо синаи мурғ', 'Lentil soup with chicken breast / Чечевичный суп с куриной грудкой', 'dish', array['lunch']::public.meal_type[], true, 793.4, 793.4, '1 коса', 'Ҳисоб аз таркиб (USDA)', false, true, 30, array['Наск ва синаи мурғро ба оби сард андозед ва 15 дақиқа ҷӯшонед.', 'Пиёз ва сабзиро бо равған 3–4 дақиқа гардонда, бо карам ва помидор ба шӯрбо андозед.', 'Боз 10–12 дақиқа пазед, мурғро бароварда, реза карда баргардонед.', 'Кабудӣ пошида, бо нони сиёҳ хӯред.']::text[]),
  ('ln_mung_beef', 'Мошова бо гӯшти гов ва чакка', 'Mung bean soup with beef and strained yogurt / Машевый суп с говядиной и чаккой', 'dish', array['lunch']::public.meal_type[], true, 771.4, 771.4, '1 коса', 'Ҳисоб аз таркиб (USDA)', false, true, 30, array['Мошро аз бегоҳ тар кунед, то зуд пазад.', 'Гӯшти майдаро бо равған, пиёз ва сабзӣ 5 дақиқа гардонед.', 'Мош, помидор ва обро андохта, 25 дақиқа бо оташи паст пазед.', 'Ба коса кашида, чакка ва кабудиро болояш гузоред, бо нони сиёҳ хӯред.']::text[]),
  ('ln_beans_beef', 'Лӯбиё бо гӯшти гов ва помидор', 'Beans with beef and tomato / Фасоль с говядиной и помидорами', 'dish', array['lunch']::public.meal_type[], true, 622.4, 622.4, '1 табақ', 'Ҳисоб аз таркиб (USDA)', false, true, 25, array['Лӯбиёи аз пеш судакшударо гиред.', 'Гӯшти майдаро бо равған, пиёз ва сабзӣ 10 дақиқа дам диҳед.', 'Помидор ва лӯбиёро андохта, 10 дақиқаи дигар пазед.', 'Бо бодиринг, кабудӣ ва нони сиёҳ хӯред.']::text[]),
  ('ln_chickpea_chicken', 'Нахӯд бо синаи мурғ ва сабзавот', 'Chickpeas with chicken breast and vegetables / Нут с куриной грудкой и овощами', 'dish', array['lunch']::public.meal_type[], true, 575.4, 575.4, '1 табақ', 'Ҳисоб аз таркиб (USDA)', false, true, 20, array['Нахӯди аз пеш судакшударо гиред.', 'Синаи мурғро 15–18 дақиқа судак карда, реза кунед.', 'Помидор, бодиринг, сабзӣ ва пиёзро буред.', 'Ҳамаро бо равған ва кабудӣ омехта кунед, бо як бурида нони сиёҳ хӯред.']::text[]),
  ('ln_cabbage_soup_beef', 'Шӯрбои карам бо гӯшти гов', 'Cabbage soup with beef / Щи с говядиной', 'dish', array['lunch']::public.meal_type[], true, 859.4, 859.4, '1 коса', 'Ҳисоб аз таркиб (USDA)', false, true, 30, array['Гӯшти бечарбро майда бурида, бо равған ва пиёз 5 дақиқа гардонед, об резед ва 5 дақиқа ҷӯшонед.', 'Картошка ва сабзиро андозед, баъди 5 дақиқа карам ва помидорро.', 'Боз 12–15 дақиқа пазед.', 'Чакка ва кабудӣ гузошта, бо нони сиёҳ хӯред.']::text[]),
  ('ln_cabbage_chicken_buckwheat', 'Карами димдода бо синаи мурғ ва гречка', 'Stewed cabbage with chicken and buckwheat / Тушёная капуста с курицей и гречкой', 'dish', array['lunch']::public.meal_type[], true, 684.4, 684.4, '1 табақ', 'Ҳисоб аз таркиб (USDA)', false, true, 30, array['Гречкаро дар ду баробар об 15 дақиқа пазед.', 'Синаи мурғро мукааб бурида, бо равған ва пиёз 5 дақиқа гардонед.', 'Карам, сабзӣ, помидор ва ним стакан об андохта, 15 дақиқа дам диҳед.', 'Бо гречка ва як бурида нони сиёҳ хӯред.']::text[]),
  ('ln_beef_buckwheat', 'Гречка бо гӯшти гов ва сабзӣ', 'Buckwheat with beef and carrots / Гречка с говядиной и морковью', 'dish', array['lunch']::public.meal_type[], true, 649.4, 649.4, '1 табақ', 'Ҳисоб аз таркиб (USDA)', false, true, 30, array['Гӯшти борик-буридаро бо равған, пиёз ва сабзӣ 10 дақиқа дам диҳед.', 'Гречкаи шустаро болояш резед, аз рӯяш ду ангушт об гиред.', 'Зери сарпӯш бо оташи паст 15–18 дақиқа пазед.', 'Бо помидор, бодиринг ва нони сиёҳ хӯред.']::text[]),
  ('ln_beef_balls_potato', 'Тефтели гӯшти бечарб бо картошка', 'Lean beef meatballs with potatoes / Тефтели из постной говядины с картофелем', 'dish', array['lunch']::public.meal_type[], true, 668.5, 668.5, '1 табақ', 'Ҳисоб аз таркиб (USDA)', false, true, 30, array['Қимаи бечарбро бо пиёзи тарошида омехта, лӯндаҳои хурд созед.', 'Помидор ва сабзии резашударо бо равған ва ним стакан об 5 дақиқа ҷӯшонед.', 'Лӯндаҳоро ба қайла андохта, зери сарпӯш 15–18 дақиқа пазед.', 'Бо картошкаи судак, карами тоза ва нони сиёҳ хӯред.']::text[]),
  ('ln_pollock_buckwheat', 'Минтай бо гречка ва сабзавоти буғӣ', 'Pollock with buckwheat and steamed vegetables / Минтай с гречкой и овощами на пару', 'dish', array['lunch']::public.meal_type[], true, 681.3, 681.3, '1 табақ', 'Ҳисоб аз таркиб (USDA)', false, true, 25, array['Гречкаро дар ду баробар об 15 дақиқа пазед.', 'Моҳӣ, сабзӣ ва карамро дар болои буғ ё зери сарпӯш бо каме об 12–15 дақиқа пазед.', 'Равғанро дар охир болои сабзавот резед, помидор ва кабудӣ илова кунед.', 'Бо нони сиёҳ хӯред.']::text[]),
  ('ln_mung_chicken', 'Мош бо синаи мурғ ва салат', 'Mung beans with chicken breast and salad / Маш с куриной грудкой и салатом', 'dish', array['lunch']::public.meal_type[], true, 658.4, 658.4, '1 табақ', 'Ҳисоб аз таркиб (USDA)', false, true, 30, array['Моши аз бегоҳ тарқардашударо 25 дақиқа судак кунед.', 'Синаи мурғро дар ҳамон вақт 15–18 дақиқа судак карда, реза кунед.', 'Помидор, бодиринг, сабзӣ ва пиёзро буред, бо равған ва кабудӣ омехта кунед.', 'Ҳамаро якҷоя карда, чакка гузоред, бо нони сиёҳ хӯред.']::text[]),
  ('ln_pumpkin_lentil_beef', 'Каду бо наск ва гӯшти гов', 'Pumpkin with lentils and beef / Тыква с чечевицей и говядиной', 'dish', array['lunch']::public.meal_type[], true, 674.4, 674.4, '1 табақ', 'Ҳисоб аз таркиб (USDA)', false, true, 30, array['Гӯшти майдаро бо равған ва пиёз 5 дақиқа гардонед.', 'Наски шуста, сабзӣ ва 1,5 стакан об андохта, 10 дақиқа ҷӯшонед.', 'Каду ва помидори мукааббуридаро илова карда, боз 12–15 дақиқа дам диҳед.', 'Кабудӣ пошида, бо нони сиёҳ хӯред.']::text[]),
  ('ln_chicken_potato_bake', 'Синаи мурғу картошка дар танӯрча', 'Oven-baked chicken breast and potatoes / Куриная грудка с картофелем в духовке', 'dish', array['lunch']::public.meal_type[], true, 663.5, 663.5, '1 табақ', 'Ҳисоб аз таркиб (USDA)', false, true, 30, array['Картошкаро борик буред ва 7–8 дақиқа ҷӯшонед.', 'Бо синаи мурғи буридашуда, сабзӣ ва нисфи равған дар қолаб гузоред.', 'Дар танӯрчаи гарм (200 °C) 20 дақиқа пазед.', 'Карам, помидор ва кабудиро бо равғани боқимонда салат кунед, бо нони сиёҳ хӯред.']::text[]),
  ('dn_carp_cabbage', 'Моҳӣ бо карами димдода', 'Carp with stewed cabbage / Рыба с тушёной капустой', 'dish', array['dinner']::public.meal_type[], true, 543.4, 543.4, '1 табақ', 'Ҳисоб аз таркиб (USDA)', false, true, 25, array['Картошкаро бо пӯст 20 дақиқа судак кунед.', 'Моҳиро дар танӯрча ё тобаи хушк зери сарпӯш 15–20 дақиқа пазед.', 'Карам, сабзӣ ва пиёзро бо каме равған ва ним стакан об 15 дақиқа дам диҳед.', 'Дар охир помидорро андозед, бо як бурида нони сиёҳ хӯред.']::text[]),
  ('dn_pollock_potato', 'Минтайи буғӣ бо картошка ва салат', 'Steamed pollock with potatoes and salad / Минтай на пару с картофелем и салатом', 'dish', array['dinner']::public.meal_type[], true, 577.3, 577.3, '1 табақ', 'Ҳисоб аз таркиб (USDA)', false, true, 25, array['Картошкаро бо пӯст 20 дақиқа судак кунед.', 'Моҳиро болои буғ ё зери сарпӯш бо каме об 10–12 дақиқа пазед.', 'Бодиринг, помидор, карам ва кабудиро бо равған омехта кунед.', 'Бо як бурида нони сиёҳ хӯред.']::text[]),
  ('dn_chicken_salad', 'Салати калон бо синаи мурғ', 'Big salad with chicken breast / Большой салат с куриной грудкой', 'dish', array['dinner']::public.meal_type[], true, 478.1, 478.1, '1 табақ', 'Ҳисоб аз таркиб (USDA)', false, true, 20, array['Синаи мурғро 15–18 дақиқа судак карда, борик буред.', 'Карамро реза карда, бо даст каме фишоред, то нарм шавад.', 'Бодиринг, помидор, сабзӣ ва кабудиро илова карда, бо равған омехта кунед.', 'Мурғро болояш гузоред, бо нони сиёҳ хӯред.']::text[]),
  ('dn_beef_cabbage_buckwheat', 'Гӯшти гов бо карам ва гречка', 'Beef with cabbage and buckwheat / Говядина с капустой и гречкой', 'dish', array['dinner']::public.meal_type[], true, 550.4, 550.4, '1 табақ', 'Ҳисоб аз таркиб (USDA)', false, true, 30, array['Гречкаро дар ду баробар об 15 дақиқа пазед.', 'Гӯшти борик-буридаро бо равған ва пиёз 7–8 дақиқа гардонед.', 'Карам ва помидорро андохта, зери сарпӯш 15 дақиқа дам диҳед.', 'Бо гречка ва як бурида нони сиёҳ хӯред.']::text[]),
  ('dn_tvorog_salad', 'Творог бо бодиринг, помидор ва кабудӣ', 'Cottage cheese with cucumber, tomato and herbs / Творог с огурцом, помидором и зеленью', 'dish', array['dinner']::public.meal_type[], true, 519, 519, '1 табақ', 'Ҳисоб аз таркиб (USDA)', false, true, 7, array['Кабудиро реза карда, бо творог ва чакка омехта кунед.', 'Бодиринг ва помидорро бурида, бо равған омехта кунед.', 'Бо нони сиёҳ хӯред. Намак лозим нест.']::text[]),
  ('dn_omelet_veg', 'Омлети сабзавотӣ бо салат', 'Vegetable omelette with salad / Овощной омлет с салатом', 'dish', array['dinner']::public.meal_type[], true, 499, 499, '1 табақ', 'Ҳисоб аз таркиб (USDA)', false, true, 15, array['Карам, сабзӣ ва пиёзро бо каме равған ва об 5–6 дақиқа дам диҳед.', 'Тухмро занед, болояш резед ва зери сарпӯш 5 дақиқа пазед.', 'Бо помидор, бодиринг, чакка ва нони сиёҳ хӯред.']::text[]),
  ('dn_lentil_veg_soup', 'Шӯрбои наску сабзавот бо чакка', 'Lentil and vegetable soup with strained yogurt / Чечевичный суп с овощами и чаккой', 'dish', array['dinner']::public.meal_type[], true, 758.4, 758.4, '1 коса', 'Ҳисоб аз таркиб (USDA)', false, true, 30, array['Наскро шӯед ва 15 дақиқа ҷӯшонед.', 'Пиёз ва сабзиро бо равған 3 дақиқа гардонда, бо карам ва помидор ба шӯрбо андозед, боз 12 дақиқа пазед.', 'Ба коса кашида, чакка ва кабудӣ гузоред, бо нони сиёҳ хӯред.']::text[]),
  ('dn_chicken_pumpkin', 'Синаи мурғ бо кадуи пухта', 'Chicken breast with baked pumpkin / Куриная грудка с запечённой тыквой', 'dish', array['dinner']::public.meal_type[], true, 579.4, 579.4, '1 табақ', 'Ҳисоб аз таркиб (USDA)', false, true, 30, array['Каду, сабзӣ, картошка ва пиёзро мукааб буред, бо равған омехта кунед.', 'Бо синаи мурғи буридашуда дар танӯрчаи гарм (200 °C) 25 дақиқа пазед.', 'Болояш чакка ва кабудӣ гузоред, бо як бурида нони сиёҳ хӯред.']::text[]),
  ('dn_beans_egg', 'Лӯбиё бо сабзавот ва тухм', 'Beans with vegetables and eggs / Фасоль с овощами и яйцом', 'dish', array['dinner']::public.meal_type[], true, 518.3, 518.3, '1 табақ', 'Ҳисоб аз таркиб (USDA)', false, true, 15, array['Лӯбиёи аз пеш судакшударо гиред, тухмро 8–10 дақиқа судак кунед.', 'Помидор, бодиринг, карам ва пиёзро реза буред.', 'Бо лӯбиё, равған ва кабудӣ омехта, тухмро болояш гузоред.', 'Бо як бурида нони сиёҳ хӯред.']::text[]),
  ('dn_chicken_soup', 'Шӯрбои мурғ бо сабзавот', 'Chicken and vegetable soup / Куриный суп с овощами', 'dish', array['dinner']::public.meal_type[], true, 745.4, 745.4, '1 коса', 'Ҳисоб аз таркиб (USDA)', false, true, 30, array['Синаи мурғро дар оби сард монда, 12 дақиқа ҷӯшонед ва кафкашро гиред.', 'Пиёз ва сабзиро бо каме равған гардонед ва бо картошка ба шӯрбо андозед, баъди 5 дақиқа карамро.', 'Боз 10 дақиқа пазед, мурғро реза карда баргардонед.', 'Кабудӣ пошида, бо нони сиёҳ хӯред.']::text[]),
  ('dn_carp_soup', 'Шӯрбои моҳӣ', 'Fish soup / Уха', 'dish', array['dinner']::public.meal_type[], true, 760.4, 760.4, '1 коса', 'Ҳисоб аз таркиб (USDA)', false, true, 25, array['Картошка, сабзӣ ва пиёзро ба оби ҷӯшон андохта, 10 дақиқа пазед.', 'Моҳии порашуда ва помидорро илова кунед, 10–12 дақиқа бо оташи паст пазед.', 'Кабудӣ пошида, бо нони сиёҳ хӯред.']::text[]),
  ('dn_beef_potato_salad', 'Салати гӯшти гов бо бодиринг ва картошка', 'Beef salad with cucumber and potatoes / Салат с говядиной, огурцом и картофелем', 'dish', array['dinner']::public.meal_type[], true, 550.4, 550.4, '1 табақ', 'Ҳисоб аз таркиб (USDA)', false, true, 30, array['Картошкаро бо пӯст 20 дақиқа судак кунед.', 'Гӯшти борик-буридаро дар тоба бо каме об 10–12 дақиқа пазед.', 'Бодиринг, помидор, карам ва пиёзро буред, бо равған ва чакка омехта кунед.', 'Гӯшт, картошка ва кабудиро илова кунед, бо як бурида нони сиёҳ хӯред.']::text[]),
  ('dn_mung_veg_soup', 'Мошова бо сабзавот ва тухм', 'Mung bean soup with vegetables and egg / Машевый суп с овощами и яйцом', 'dish', array['dinner']::public.meal_type[], true, 740.4, 740.4, '1 коса', 'Ҳисоб аз таркиб (USDA)', false, true, 30, array['Моши аз бегоҳ тарқардашударо 15 дақиқа ҷӯшонед.', 'Пиёз ва сабзиро бо равған 3 дақиқа гардонда, бо карам ва помидор андозед, боз 12–15 дақиқа пазед.', 'Тухми судак, чакка ва кабудиро ба коса илова кунед.', 'Бо як бурида нони сиёҳ хӯред.']::text[]),
  ('dn_cabbage_mince', 'Карам бо қимаи мурғ ва гречка', 'Cabbage with chicken mince and buckwheat / Ленивые голубцы с курицей и гречкой', 'dish', array['dinner']::public.meal_type[], true, 599.4, 599.4, '1 табақ', 'Ҳисоб аз таркиб (USDA)', false, true, 30, array['Синаи мурғро қима кунед ва бо равған ва пиёз 5 дақиқа гардонед.', 'Карам, сабзӣ, помидор ва гречкаи хушкро андохта, 1 стакан об резед.', 'Зери сарпӯш бо оташи паст 20 дақиқа пазед, бо чакка хӯред.']::text[]),
  ('dn_steamed_kofta', 'Кӯфтаи буғии гӯшти гов бо картошка ва салат', 'Steamed beef patties with potatoes and salad / Паровые котлеты из говядины с картофелем и салатом', 'dish', array['dinner']::public.meal_type[], true, 541.4, 541.4, '1 табақ', 'Ҳисоб аз таркиб (USDA)', false, true, 30, array['Қимаи бечарбро бо пиёзи тарошида омехта, кӯфтаҳо созед.', 'Картошкаро судак кунед, кӯфтаҳоро болои буғ ё зери сарпӯш 18–20 дақиқа пазед.', 'Карам, сабзӣ ва бодирингро реза карда, бо равған ва кабудӣ салат кунед.', 'Бо як бурида нони сиёҳ хӯред.']::text[]),
  ('sn_apple_yogurt', 'Себ ва ҷурғот бо овсянка', 'Apple and yogurt with oats / Яблоко и йогурт с овсянкой', 'dish', array['snack']::public.meal_type[], true, 380, 380, '1 коса', 'Ҳисоб аз таркиб (USDA)', false, true, 2, array['Себро шӯед ва майда буред.', 'Бо ҷурғот ва овсянкаи хушк омехта кунед. Шакар илова накунед.']::text[]),
  ('sn_tvorog_apple', 'Творог бо себ ва нони сиёҳ', 'Cottage cheese with apple and rye bread / Творог с яблоком и ржаным хлебом', 'dish', array['snack']::public.meal_type[], true, 370, 370, '1 коса', 'Ҳисоб аз таркиб (USDA)', false, true, 3, array['Себро аз тарошгар гузаронед.', 'Бо творог ва ҷурғот омехта кунед. Шакар илова накунед.', 'Бо як бурида нони сиёҳ хӯред.']::text[]),
  ('sn_chakka_cucumber', 'Чакка бо бодиринг ва нони сиёҳ', 'Strained yogurt with cucumber and rye bread / Чакка с огурцом и ржаным хлебом', 'dish', array['snack']::public.meal_type[], true, 305, 305, '1 табақ', 'Ҳисоб аз таркиб (USDA)', false, true, 5, array['Бодиринг ва кабудиро реза буред.', 'Бо чакка омехта карда, бо нони сиёҳ хӯред.']::text[]),
  ('sn_egg_veg', 'Тухми судак бо сабзавот', 'Boiled eggs with vegetables / Варёные яйца с овощами', 'dish', array['snack']::public.meal_type[], true, 310, 310, '1 табақ', 'Ҳисоб аз таркиб (USDA)', false, true, 12, array['Тухмро 8–10 дақиқа судак кунед.', 'Бо бодиринг, помидор ва як бурида нон хӯред.']::text[]),
  ('sn_chickpeas_veg', 'Нахӯди судак бо помидору бодиринг', 'Boiled chickpeas with tomato and cucumber / Варёный нут с помидорами и огурцами', 'dish', array['snack']::public.meal_type[], true, 324, 324, '1 табақ', 'Ҳисоб аз таркиб (USDA)', false, true, 5, array['Нахӯди аз пеш судакшударо гиред.', 'Помидор, бодиринг ва кабудиро бурида, бо нахӯд ва каме равған омехта кунед.']::text[]),
  ('sn_carrot_apple_chakka', 'Сабзӣ ва себ бо чакка', 'Carrot and apple with strained yogurt / Морковь и яблоко с чаккой', 'dish', array['snack']::public.meal_type[], true, 375, 375, '1 коса', 'Ҳисоб аз таркиб (USDA)', false, true, 5, array['Сабзӣ ва себро аз тарошгар гузаронед.', 'Бо чакка омехта кунед, бо як бурида нони сиёҳ хӯред.']::text[]),
  ('sn_tvorog_carrot', 'Творог бо сабзӣ ва себ', 'Cottage cheese with carrot and apple / Творог с морковью и яблоком', 'dish', array['snack']::public.meal_type[], true, 390, 390, '1 коса', 'Ҳисоб аз таркиб (USDA)', false, true, 5, array['Сабзӣ ва себро аз тарошгар гузаронед.', 'Бо творог, ҷурғот ва овсянкаи хушк омехта кунед.']::text[]),
  ('sn_oats_apple', 'Овсянка бо себ', 'Oatmeal with apple / Овсянка с яблоком', 'dish', array['snack']::public.meal_type[], true, 375, 375, '1 коса', 'Ҳисоб аз таркиб (USDA)', false, true, 10, array['Овсянкаро дар об 5 дақиқа пазед.', 'Себи резашуда ва ҷурғотро илова кунед.']::text[]);

insert into public.food_recipe_items (recipe_id, ingredient_id, grams)
select r.id, i.id, v.grams from (values
  ('bf_eggs_salad', 'egg_boiled', 100),
  ('bf_eggs_salad', 'tomato', 120),
  ('bf_eggs_salad', 'cucumber', 100),
  ('bf_eggs_salad', 'bread_rye', 75),
  ('bf_eggs_salad', 'chakka', 70),
  ('bf_eggs_salad', 'vegetable_oil', 5),
  ('bf_eggs_salad', 'herbs', 10),
  ('bf_omelet_cabbage', 'egg_raw', 100),
  ('bf_omelet_cabbage', 'cabbage', 120),
  ('bf_omelet_cabbage', 'carrot', 40),
  ('bf_omelet_cabbage', 'onion', 20),
  ('bf_omelet_cabbage', 'vegetable_oil', 8),
  ('bf_omelet_cabbage', 'bread_rye', 75),
  ('bf_omelet_cabbage', 'chakka', 40),
  ('bf_omelet_cabbage', 'herbs', 10),
  ('bf_oats_apple', 'oats_dry', 75),
  ('bf_oats_apple', 'water', 220),
  ('bf_oats_apple', 'apple', 120),
  ('bf_oats_apple', 'tvorog', 120),
  ('bf_oats_apple', 'yogurt_plain', 70),
  ('bf_oats_pumpkin', 'oats_dry', 75),
  ('bf_oats_pumpkin', 'water', 200),
  ('bf_oats_pumpkin', 'pumpkin', 120),
  ('bf_oats_pumpkin', 'tvorog', 110),
  ('bf_oats_pumpkin', 'apple', 70),
  ('bf_oats_pumpkin', 'yogurt_plain', 70),
  ('bf_tvorog_apple_carrot', 'tvorog', 150),
  ('bf_tvorog_apple_carrot', 'apple', 130),
  ('bf_tvorog_apple_carrot', 'carrot', 50),
  ('bf_tvorog_apple_carrot', 'yogurt_plain', 80),
  ('bf_tvorog_apple_carrot', 'bread_rye', 90),
  ('bf_tvorog_pumpkin_bake', 'tvorog', 120),
  ('bf_tvorog_pumpkin_bake', 'egg_raw', 50),
  ('bf_tvorog_pumpkin_bake', 'oats_dry', 60),
  ('bf_tvorog_pumpkin_bake', 'pumpkin', 130),
  ('bf_tvorog_pumpkin_bake', 'apple', 110),
  ('bf_chakka_salad', 'chakka', 180),
  ('bf_chakka_salad', 'cucumber', 110),
  ('bf_chakka_salad', 'tomato', 100),
  ('bf_chakka_salad', 'herbs', 20),
  ('bf_chakka_salad', 'vegetable_oil', 5),
  ('bf_chakka_salad', 'bread_rye', 90),
  ('bf_buckwheat_egg', 'buckwheat_cooked', 240),
  ('bf_buckwheat_egg', 'egg_boiled', 100),
  ('bf_buckwheat_egg', 'cabbage', 100),
  ('bf_buckwheat_egg', 'carrot', 30),
  ('bf_buckwheat_egg', 'vegetable_oil', 9),
  ('bf_buckwheat_egg', 'herbs', 5),
  ('bf_buckwheat_egg', 'salt', 0.4),
  ('bf_buckwheat_tvorog', 'buckwheat_cooked', 290),
  ('bf_buckwheat_tvorog', 'tvorog', 130),
  ('bf_buckwheat_tvorog', 'apple', 120),
  ('bf_buckwheat_tvorog', 'yogurt_plain', 80),
  ('bf_potato_egg', 'potato_boiled', 260),
  ('bf_potato_egg', 'egg_boiled', 100),
  ('bf_potato_egg', 'cucumber', 80),
  ('bf_potato_egg', 'tomato', 70),
  ('bf_potato_egg', 'chakka', 50),
  ('bf_potato_egg', 'vegetable_oil', 5),
  ('bf_potato_egg', 'herbs', 10),
  ('bf_potato_egg', 'salt', 0.4),
  ('bf_eggs_tomato', 'egg_raw', 100),
  ('bf_eggs_tomato', 'tomato', 200),
  ('bf_eggs_tomato', 'onion', 30),
  ('bf_eggs_tomato', 'vegetable_oil', 9),
  ('bf_eggs_tomato', 'herbs', 10),
  ('bf_eggs_tomato', 'bread_rye', 85),
  ('bf_lentils_egg', 'lentils_cooked', 220),
  ('bf_lentils_egg', 'carrot', 50),
  ('bf_lentils_egg', 'onion', 25),
  ('bf_lentils_egg', 'egg_boiled', 50),
  ('bf_lentils_egg', 'cucumber', 70),
  ('bf_lentils_egg', 'vegetable_oil', 8),
  ('bf_lentils_egg', 'bread_rye', 20),
  ('bf_lentils_egg', 'salt', 0.4),
  ('bf_chicken_bread', 'bread_rye', 90),
  ('bf_chicken_bread', 'chicken_breast_cooked', 45),
  ('bf_chicken_bread', 'tomato', 100),
  ('bf_chicken_bread', 'cucumber', 80),
  ('bf_chicken_bread', 'cabbage', 40),
  ('bf_chicken_bread', 'chakka', 80),
  ('bf_chicken_bread', 'vegetable_oil', 5),
  ('bf_omelet_tvorog', 'egg_raw', 100),
  ('bf_omelet_tvorog', 'tvorog', 60),
  ('bf_omelet_tvorog', 'herbs', 15),
  ('bf_omelet_tvorog', 'tomato', 120),
  ('bf_omelet_tvorog', 'cucumber', 70),
  ('bf_omelet_tvorog', 'bread_rye', 80),
  ('bf_omelet_tvorog', 'vegetable_oil', 8),
  ('bf_pumpkin_tvorog', 'pumpkin', 220),
  ('bf_pumpkin_tvorog', 'tvorog', 130),
  ('bf_pumpkin_tvorog', 'apple', 120),
  ('bf_pumpkin_tvorog', 'yogurt_plain', 80),
  ('bf_pumpkin_tvorog', 'oats_dry', 60),
  ('ln_chicken_buckwheat', 'chicken_breast_cooked', 85),
  ('ln_chicken_buckwheat', 'buckwheat_cooked', 280),
  ('ln_chicken_buckwheat', 'tomato', 90),
  ('ln_chicken_buckwheat', 'cucumber', 80),
  ('ln_chicken_buckwheat', 'cabbage', 40),
  ('ln_chicken_buckwheat', 'herbs', 5),
  ('ln_chicken_buckwheat', 'vegetable_oil', 14),
  ('ln_chicken_buckwheat', 'bread_rye', 45),
  ('ln_chicken_buckwheat', 'salt', 0.3),
  ('ln_beef_potato', 'beef_lean_cooked', 95),
  ('ln_beef_potato', 'potato_boiled', 300),
  ('ln_beef_potato', 'carrot', 60),
  ('ln_beef_potato', 'cabbage', 60),
  ('ln_beef_potato', 'onion', 40),
  ('ln_beef_potato', 'tomato', 40),
  ('ln_beef_potato', 'vegetable_oil', 13),
  ('ln_beef_potato', 'water', 60),
  ('ln_beef_potato', 'bread_rye', 40),
  ('ln_beef_potato', 'salt', 0.5),
  ('ln_carp_potato', 'carp_cooked', 130),
  ('ln_carp_potato', 'potato_boiled', 300),
  ('ln_carp_potato', 'cabbage', 120),
  ('ln_carp_potato', 'carrot', 40),
  ('ln_carp_potato', 'herbs', 10),
  ('ln_carp_potato', 'vegetable_oil', 10),
  ('ln_carp_potato', 'bread_rye', 35),
  ('ln_carp_potato', 'salt', 0.5),
  ('ln_lentil_soup_chicken', 'lentils_cooked', 240),
  ('ln_lentil_soup_chicken', 'chicken_breast_cooked', 45),
  ('ln_lentil_soup_chicken', 'carrot', 50),
  ('ln_lentil_soup_chicken', 'onion', 35),
  ('ln_lentil_soup_chicken', 'tomato', 50),
  ('ln_lentil_soup_chicken', 'cabbage', 40),
  ('ln_lentil_soup_chicken', 'water', 250),
  ('ln_lentil_soup_chicken', 'herbs', 10),
  ('ln_lentil_soup_chicken', 'bread_rye', 60),
  ('ln_lentil_soup_chicken', 'vegetable_oil', 13),
  ('ln_lentil_soup_chicken', 'salt', 0.4),
  ('ln_mung_beef', 'mung_cooked', 270),
  ('ln_mung_beef', 'beef_lean_cooked', 45),
  ('ln_mung_beef', 'carrot', 50),
  ('ln_mung_beef', 'onion', 35),
  ('ln_mung_beef', 'tomato', 40),
  ('ln_mung_beef', 'water', 200),
  ('ln_mung_beef', 'chakka', 60),
  ('ln_mung_beef', 'herbs', 10),
  ('ln_mung_beef', 'bread_rye', 50),
  ('ln_mung_beef', 'vegetable_oil', 11),
  ('ln_mung_beef', 'salt', 0.4),
  ('ln_beans_beef', 'beans_cooked', 260),
  ('ln_beans_beef', 'beef_lean_cooked', 50),
  ('ln_beans_beef', 'tomato', 110),
  ('ln_beans_beef', 'onion', 30),
  ('ln_beans_beef', 'carrot', 40),
  ('ln_beans_beef', 'vegetable_oil', 12),
  ('ln_beans_beef', 'cucumber', 70),
  ('ln_beans_beef', 'herbs', 10),
  ('ln_beans_beef', 'bread_rye', 40),
  ('ln_beans_beef', 'salt', 0.4),
  ('ln_chickpea_chicken', 'chickpeas_cooked', 235),
  ('ln_chickpea_chicken', 'chicken_breast_cooked', 55),
  ('ln_chickpea_chicken', 'tomato', 100),
  ('ln_chickpea_chicken', 'cucumber', 80),
  ('ln_chickpea_chicken', 'carrot', 40),
  ('ln_chickpea_chicken', 'onion', 15),
  ('ln_chickpea_chicken', 'vegetable_oil', 10),
  ('ln_chickpea_chicken', 'herbs', 10),
  ('ln_chickpea_chicken', 'bread_rye', 30),
  ('ln_chickpea_chicken', 'salt', 0.4),
  ('ln_cabbage_soup_beef', 'beef_lean_cooked', 90),
  ('ln_cabbage_soup_beef', 'potato_boiled', 210),
  ('ln_cabbage_soup_beef', 'cabbage', 110),
  ('ln_cabbage_soup_beef', 'carrot', 50),
  ('ln_cabbage_soup_beef', 'onion', 35),
  ('ln_cabbage_soup_beef', 'tomato', 40),
  ('ln_cabbage_soup_beef', 'water', 200),
  ('ln_cabbage_soup_beef', 'chakka', 40),
  ('ln_cabbage_soup_beef', 'herbs', 10),
  ('ln_cabbage_soup_beef', 'bread_rye', 65),
  ('ln_cabbage_soup_beef', 'vegetable_oil', 9),
  ('ln_cabbage_soup_beef', 'salt', 0.4),
  ('ln_cabbage_chicken_buckwheat', 'chicken_breast_cooked', 85),
  ('ln_cabbage_chicken_buckwheat', 'cabbage', 160),
  ('ln_cabbage_chicken_buckwheat', 'carrot', 40),
  ('ln_cabbage_chicken_buckwheat', 'onion', 30),
  ('ln_cabbage_chicken_buckwheat', 'tomato', 40),
  ('ln_cabbage_chicken_buckwheat', 'vegetable_oil', 14),
  ('ln_cabbage_chicken_buckwheat', 'buckwheat_cooked', 280),
  ('ln_cabbage_chicken_buckwheat', 'bread_rye', 35),
  ('ln_cabbage_chicken_buckwheat', 'salt', 0.4),
  ('ln_beef_buckwheat', 'beef_lean_cooked', 90),
  ('ln_beef_buckwheat', 'buckwheat_cooked', 280),
  ('ln_beef_buckwheat', 'carrot', 70),
  ('ln_beef_buckwheat', 'onion', 40),
  ('ln_beef_buckwheat', 'vegetable_oil', 14),
  ('ln_beef_buckwheat', 'tomato', 60),
  ('ln_beef_buckwheat', 'cucumber', 60),
  ('ln_beef_buckwheat', 'bread_rye', 35),
  ('ln_beef_buckwheat', 'salt', 0.4),
  ('ln_beef_balls_potato', 'beef_lean_cooked', 95),
  ('ln_beef_balls_potato', 'potato_boiled', 290),
  ('ln_beef_balls_potato', 'tomato', 90),
  ('ln_beef_balls_potato', 'onion', 30),
  ('ln_beef_balls_potato', 'carrot', 40),
  ('ln_beef_balls_potato', 'cabbage', 70),
  ('ln_beef_balls_potato', 'vegetable_oil', 13),
  ('ln_beef_balls_potato', 'bread_rye', 40),
  ('ln_beef_balls_potato', 'salt', 0.5),
  ('ln_pollock_buckwheat', 'pollock_cooked', 140),
  ('ln_pollock_buckwheat', 'buckwheat_cooked', 290),
  ('ln_pollock_buckwheat', 'carrot', 50),
  ('ln_pollock_buckwheat', 'cabbage', 90),
  ('ln_pollock_buckwheat', 'tomato', 50),
  ('ln_pollock_buckwheat', 'vegetable_oil', 16),
  ('ln_pollock_buckwheat', 'herbs', 5),
  ('ln_pollock_buckwheat', 'bread_rye', 40),
  ('ln_pollock_buckwheat', 'salt', 0.3),
  ('ln_mung_chicken', 'mung_cooked', 280),
  ('ln_mung_chicken', 'chicken_breast_cooked', 45),
  ('ln_mung_chicken', 'tomato', 90),
  ('ln_mung_chicken', 'cucumber', 70),
  ('ln_mung_chicken', 'onion', 20),
  ('ln_mung_chicken', 'carrot', 40),
  ('ln_mung_chicken', 'vegetable_oil', 13),
  ('ln_mung_chicken', 'chakka', 50),
  ('ln_mung_chicken', 'herbs', 10),
  ('ln_mung_chicken', 'bread_rye', 40),
  ('ln_mung_chicken', 'salt', 0.4),
  ('ln_pumpkin_lentil_beef', 'pumpkin', 180),
  ('ln_pumpkin_lentil_beef', 'lentils_cooked', 260),
  ('ln_pumpkin_lentil_beef', 'beef_lean_cooked', 40),
  ('ln_pumpkin_lentil_beef', 'onion', 35),
  ('ln_pumpkin_lentil_beef', 'carrot', 40),
  ('ln_pumpkin_lentil_beef', 'tomato', 50),
  ('ln_pumpkin_lentil_beef', 'vegetable_oil', 14),
  ('ln_pumpkin_lentil_beef', 'herbs', 10),
  ('ln_pumpkin_lentil_beef', 'bread_rye', 45),
  ('ln_pumpkin_lentil_beef', 'salt', 0.4),
  ('ln_chicken_potato_bake', 'chicken_breast_cooked', 90),
  ('ln_chicken_potato_bake', 'potato_boiled', 300),
  ('ln_chicken_potato_bake', 'cabbage', 110),
  ('ln_chicken_potato_bake', 'carrot', 40),
  ('ln_chicken_potato_bake', 'tomato', 60),
  ('ln_chicken_potato_bake', 'vegetable_oil', 13),
  ('ln_chicken_potato_bake', 'herbs', 10),
  ('ln_chicken_potato_bake', 'bread_rye', 40),
  ('ln_chicken_potato_bake', 'salt', 0.5),
  ('dn_carp_cabbage', 'carp_cooked', 110),
  ('dn_carp_cabbage', 'cabbage', 170),
  ('dn_carp_cabbage', 'carrot', 40),
  ('dn_carp_cabbage', 'onion', 25),
  ('dn_carp_cabbage', 'tomato', 30),
  ('dn_carp_cabbage', 'vegetable_oil', 8),
  ('dn_carp_cabbage', 'potato_boiled', 140),
  ('dn_carp_cabbage', 'bread_rye', 20),
  ('dn_carp_cabbage', 'salt', 0.4),
  ('dn_pollock_potato', 'pollock_cooked', 130),
  ('dn_pollock_potato', 'potato_boiled', 210),
  ('dn_pollock_potato', 'cucumber', 70),
  ('dn_pollock_potato', 'tomato', 70),
  ('dn_pollock_potato', 'cabbage', 50),
  ('dn_pollock_potato', 'vegetable_oil', 12),
  ('dn_pollock_potato', 'herbs', 10),
  ('dn_pollock_potato', 'bread_rye', 25),
  ('dn_pollock_potato', 'salt', 0.3),
  ('dn_chicken_salad', 'chicken_breast_cooked', 75),
  ('dn_chicken_salad', 'cabbage', 110),
  ('dn_chicken_salad', 'cucumber', 80),
  ('dn_chicken_salad', 'tomato', 80),
  ('dn_chicken_salad', 'carrot', 40),
  ('dn_chicken_salad', 'herbs', 10),
  ('dn_chicken_salad', 'vegetable_oil', 13),
  ('dn_chicken_salad', 'bread_rye', 70),
  ('dn_chicken_salad', 'salt', 0.1),
  ('dn_beef_cabbage_buckwheat', 'beef_lean_cooked', 70),
  ('dn_beef_cabbage_buckwheat', 'cabbage', 140),
  ('dn_beef_cabbage_buckwheat', 'tomato', 80),
  ('dn_beef_cabbage_buckwheat', 'onion', 30),
  ('dn_beef_cabbage_buckwheat', 'vegetable_oil', 10),
  ('dn_beef_cabbage_buckwheat', 'buckwheat_cooked', 200),
  ('dn_beef_cabbage_buckwheat', 'bread_rye', 20),
  ('dn_beef_cabbage_buckwheat', 'salt', 0.4),
  ('dn_tvorog_salad', 'tvorog', 140),
  ('dn_tvorog_salad', 'cucumber', 100),
  ('dn_tvorog_salad', 'tomato', 100),
  ('dn_tvorog_salad', 'herbs', 15),
  ('dn_tvorog_salad', 'chakka', 80),
  ('dn_tvorog_salad', 'bread_rye', 75),
  ('dn_tvorog_salad', 'vegetable_oil', 9),
  ('dn_omelet_veg', 'egg_raw', 100),
  ('dn_omelet_veg', 'tomato', 90),
  ('dn_omelet_veg', 'cabbage', 60),
  ('dn_omelet_veg', 'carrot', 30),
  ('dn_omelet_veg', 'onion', 15),
  ('dn_omelet_veg', 'vegetable_oil', 9),
  ('dn_omelet_veg', 'cucumber', 80),
  ('dn_omelet_veg', 'chakka', 50),
  ('dn_omelet_veg', 'bread_rye', 65),
  ('dn_lentil_veg_soup', 'lentils_cooked', 220),
  ('dn_lentil_veg_soup', 'carrot', 50),
  ('dn_lentil_veg_soup', 'tomato', 70),
  ('dn_lentil_veg_soup', 'onion', 30),
  ('dn_lentil_veg_soup', 'cabbage', 50),
  ('dn_lentil_veg_soup', 'water', 250),
  ('dn_lentil_veg_soup', 'chakka', 40),
  ('dn_lentil_veg_soup', 'herbs', 10),
  ('dn_lentil_veg_soup', 'vegetable_oil', 8),
  ('dn_lentil_veg_soup', 'bread_rye', 30),
  ('dn_lentil_veg_soup', 'salt', 0.4),
  ('dn_chicken_pumpkin', 'chicken_breast_cooked', 75),
  ('dn_chicken_pumpkin', 'pumpkin', 210),
  ('dn_chicken_pumpkin', 'carrot', 40),
  ('dn_chicken_pumpkin', 'onion', 25),
  ('dn_chicken_pumpkin', 'potato_boiled', 160),
  ('dn_chicken_pumpkin', 'vegetable_oil', 9),
  ('dn_chicken_pumpkin', 'chakka', 30),
  ('dn_chicken_pumpkin', 'herbs', 10),
  ('dn_chicken_pumpkin', 'bread_rye', 20),
  ('dn_chicken_pumpkin', 'salt', 0.4),
  ('dn_beans_egg', 'beans_cooked', 190),
  ('dn_beans_egg', 'egg_boiled', 50),
  ('dn_beans_egg', 'tomato', 90),
  ('dn_beans_egg', 'cucumber', 70),
  ('dn_beans_egg', 'onion', 15),
  ('dn_beans_egg', 'cabbage', 60),
  ('dn_beans_egg', 'vegetable_oil', 8),
  ('dn_beans_egg', 'herbs', 10),
  ('dn_beans_egg', 'bread_rye', 25),
  ('dn_beans_egg', 'salt', 0.3),
  ('dn_chicken_soup', 'chicken_breast_cooked', 75),
  ('dn_chicken_soup', 'potato_boiled', 190),
  ('dn_chicken_soup', 'carrot', 50),
  ('dn_chicken_soup', 'onion', 30),
  ('dn_chicken_soup', 'cabbage', 60),
  ('dn_chicken_soup', 'water', 280),
  ('dn_chicken_soup', 'herbs', 10),
  ('dn_chicken_soup', 'bread_rye', 45),
  ('dn_chicken_soup', 'vegetable_oil', 5),
  ('dn_chicken_soup', 'salt', 0.4),
  ('dn_carp_soup', 'carp_cooked', 100),
  ('dn_carp_soup', 'potato_boiled', 190),
  ('dn_carp_soup', 'carrot', 50),
  ('dn_carp_soup', 'onion', 30),
  ('dn_carp_soup', 'tomato', 50),
  ('dn_carp_soup', 'water', 280),
  ('dn_carp_soup', 'herbs', 10),
  ('dn_carp_soup', 'bread_rye', 50),
  ('dn_carp_soup', 'salt', 0.4),
  ('dn_beef_potato_salad', 'beef_lean_cooked', 70),
  ('dn_beef_potato_salad', 'potato_boiled', 190),
  ('dn_beef_potato_salad', 'cucumber', 90),
  ('dn_beef_potato_salad', 'tomato', 70),
  ('dn_beef_potato_salad', 'onion', 15),
  ('dn_beef_potato_salad', 'cabbage', 40),
  ('dn_beef_potato_salad', 'vegetable_oil', 10),
  ('dn_beef_potato_salad', 'chakka', 30),
  ('dn_beef_potato_salad', 'herbs', 10),
  ('dn_beef_potato_salad', 'bread_rye', 25),
  ('dn_beef_potato_salad', 'salt', 0.4),
  ('dn_mung_veg_soup', 'mung_cooked', 210),
  ('dn_mung_veg_soup', 'carrot', 50),
  ('dn_mung_veg_soup', 'onion', 30),
  ('dn_mung_veg_soup', 'tomato', 50),
  ('dn_mung_veg_soup', 'cabbage', 40),
  ('dn_mung_veg_soup', 'water', 230),
  ('dn_mung_veg_soup', 'chakka', 40),
  ('dn_mung_veg_soup', 'herbs', 10),
  ('dn_mung_veg_soup', 'egg_boiled', 50),
  ('dn_mung_veg_soup', 'vegetable_oil', 5),
  ('dn_mung_veg_soup', 'bread_rye', 25),
  ('dn_mung_veg_soup', 'salt', 0.4),
  ('dn_cabbage_mince', 'chicken_breast_cooked', 75),
  ('dn_cabbage_mince', 'buckwheat_cooked', 210),
  ('dn_cabbage_mince', 'cabbage', 160),
  ('dn_cabbage_mince', 'carrot', 40),
  ('dn_cabbage_mince', 'onion', 25),
  ('dn_cabbage_mince', 'tomato', 50),
  ('dn_cabbage_mince', 'chakka', 30),
  ('dn_cabbage_mince', 'vegetable_oil', 9),
  ('dn_cabbage_mince', 'salt', 0.4),
  ('dn_steamed_kofta', 'beef_lean_cooked', 70),
  ('dn_steamed_kofta', 'cabbage', 120),
  ('dn_steamed_kofta', 'carrot', 50),
  ('dn_steamed_kofta', 'cucumber', 60),
  ('dn_steamed_kofta', 'onion', 15),
  ('dn_steamed_kofta', 'vegetable_oil', 11),
  ('dn_steamed_kofta', 'potato_boiled', 180),
  ('dn_steamed_kofta', 'herbs', 10),
  ('dn_steamed_kofta', 'bread_rye', 25),
  ('dn_steamed_kofta', 'salt', 0.4),
  ('sn_apple_yogurt', 'apple', 170),
  ('sn_apple_yogurt', 'yogurt_plain', 190),
  ('sn_apple_yogurt', 'oats_dry', 20),
  ('sn_tvorog_apple', 'tvorog', 130),
  ('sn_tvorog_apple', 'apple', 150),
  ('sn_tvorog_apple', 'yogurt_plain', 60),
  ('sn_tvorog_apple', 'bread_rye', 30),
  ('sn_chakka_cucumber', 'chakka', 140),
  ('sn_chakka_cucumber', 'cucumber', 100),
  ('sn_chakka_cucumber', 'herbs', 10),
  ('sn_chakka_cucumber', 'bread_rye', 55),
  ('sn_egg_veg', 'egg_boiled', 100),
  ('sn_egg_veg', 'cucumber', 80),
  ('sn_egg_veg', 'tomato', 90),
  ('sn_egg_veg', 'bread_rye', 40),
  ('sn_chickpeas_veg', 'chickpeas_cooked', 140),
  ('sn_chickpeas_veg', 'tomato', 90),
  ('sn_chickpeas_veg', 'cucumber', 80),
  ('sn_chickpeas_veg', 'vegetable_oil', 4),
  ('sn_chickpeas_veg', 'herbs', 10),
  ('sn_carrot_apple_chakka', 'carrot', 100),
  ('sn_carrot_apple_chakka', 'apple', 120),
  ('sn_carrot_apple_chakka', 'chakka', 130),
  ('sn_carrot_apple_chakka', 'bread_rye', 25),
  ('sn_tvorog_carrot', 'tvorog', 130),
  ('sn_tvorog_carrot', 'carrot', 70),
  ('sn_tvorog_carrot', 'apple', 110),
  ('sn_tvorog_carrot', 'yogurt_plain', 60),
  ('sn_tvorog_carrot', 'oats_dry', 20),
  ('sn_oats_apple', 'oats_dry', 45),
  ('sn_oats_apple', 'water', 130),
  ('sn_oats_apple', 'apple', 110),
  ('sn_oats_apple', 'yogurt_plain', 90)
) as v(recipe, ingredient, grams)
join public.foods r on r.slug = v.recipe join public.foods i on i.slug = v.ingredient;

-- ---------------------------------------------------------------
-- 2. Машқҳо: MET ва маълумоти пурра
-- ---------------------------------------------------------------
alter table public.exercises
  add column met numeric(4,1) check (met is null or met between 1 and 25), -- 2024 Compendium of Physical Activities
  add column met_code text,
  add column met_name text,
  add column muscles text,
  add column mistake text,
  add column easy_variant text,
  add column home_variant text,
  add column verified boolean not null default true;

insert into public.exercises (slug, name_tj, name_alt, muscle_group, category, equipment, level, size, pattern, high_impact, stresses, technique) values
  ('jump_rope', 'Ресмонҷаҳӣ', 'Jump rope / Скакалка', 'full_body', 'cardio', 'rope', 'intermediate', 'small', 'other', true, array['knee', 'back']::public.pain_area[], 'Дастакҳоро дар сатҳи кос нигоҳ доред, оринҷҳо наздик ба бадан. Ресмонро бо банди даст чарх занонед ва 2–3 см аз замин ҷаҳед. Ба нӯги пой мулоим фуроед, зонуҳо каме хам.'),
  ('kettlebell_swing', 'Тоб додани гиря', 'Kettlebell swing / Махи гирей', 'full_body', 'hiit', 'kettlebell', 'intermediate', 'big', 'other', false, array['back']::public.pain_area[], 'Пойҳоро аз китф каме васеътар гузошта, гиряро бо ду даст гиред, пушт рост. Косро ба қафо бурда, гиряро аз байни пойҳо гузаронед. Косро тез ба пеш тела диҳед, то гиря худаш то сатҳи сина барояд.'),
  ('running', 'Давидан', 'Running / Бег', 'full_body', 'cardio', 'none', 'intermediate', 'small', 'other', true, array['knee', 'back']::public.pain_area[], 'Аввал 5 дақиқа тез роҳ рафта, гарм шавед. Бо қадамҳои кӯтоҳ ва сабук тақрибан 8 км/соат давед, пой зери бадан ба замин расад. Суръатро тавре гиред, ки ҷумлаи кӯтоҳ гуфта тавонед.'),
  ('stair_climb', 'Ба зинапоя тез баромадан', 'Stair climbing / Подъём по лестнице', 'full_body', 'cardio', 'none', 'intermediate', 'small', 'other', false, array['knee']::public.pain_area[], 'Тамоми кафи пойро ба зина гузоред, тана каме ба пеш. Бо зӯри пои болоӣ бардошта шавед, худро аз даста накашед. Оҳиста ба поён фуроед: фуромадан истироҳат аст.'),
  ('elliptical', 'Эллипсоид', 'Elliptical trainer / Эллипсоид', 'full_body', 'cardio', 'gym', 'beginner', 'small', 'other', false, '{}', 'Пойҳоро пурра ба такягоҳҳо гузоред ва дастакҳоро гиред. Бо ҳаракати ҳамвор пой ва дастро навбат ба навбат тела диҳед ва кашед. Пошнаро набардоред, пушт рост, нафас мунтазам.'),
  ('bike_outdoor', 'Велосипедронӣ', 'Cycling / Езда на велосипеде', 'full_body', 'cardio', 'bike', 'beginner', 'small', 'other', false, '{}', 'Зинро тавре баланд кунед, ки дар поён зону каме хам бошад. Дар роҳи ҳамвор бо суръати 16–19 км/соат мунтазам ронед. Кулоҳи муҳофизатӣ пӯшед ва аз роҳи серҳаракат дур бошед.'),
  ('uphill_walk', 'Роҳгардӣ ба боло', 'Uphill walking / Ходьба в гору', 'full_body', 'cardio', 'none', 'beginner', 'small', 'other', false, '{}', 'Роҳи нишебии 6–10% ёбед (дар 100 метр 6–10 метр боло). Бо қадамҳои кӯтоҳ ва суръати мунтазам бароед, тана каме ба пеш. Ба поён оҳиста фуроед, зонуҳо каме хам.');

insert into public.exercise_substitutes (exercise_id, substitute_id, pain)
select e.id, s.id, v.pain::public.pain_area from (values
  ('jump_rope', 'high_knees', null),
  ('jump_rope', 'brisk_walk', 'knee'),
  ('jump_rope', 'brisk_walk', 'back'),
  ('kettlebell_swing', 'rdl_db', null),
  ('kettlebell_swing', 'glute_bridge', 'back'),
  ('running', 'uphill_walk', null),
  ('running', 'brisk_walk', 'knee'),
  ('running', 'brisk_walk', 'back'),
  ('stair_climb', 'uphill_walk', null),
  ('stair_climb', 'brisk_walk', 'knee'),
  ('elliptical', 'stationary_bike', null),
  ('elliptical', 'brisk_walk', null),
  ('bike_outdoor', 'brisk_walk', null),
  ('bike_outdoor', 'stationary_bike', null),
  ('uphill_walk', 'brisk_walk', null),
  ('uphill_walk', 'treadmill_incline', null)
) as v(ex, sub, pain)
join public.exercises e on e.slug = v.ex join public.exercises s on s.slug = v.sub;

update public.exercises set technique = 'Нишебиро 6–10% гузоред ва бо суръати 4,5–5,5 км/соат роҳ равед. Ба дастакҳо такя накунед, пушт рост. Агар нафас танг шавад, аввал нишебиро кам кунед.' where slug = 'treadmill_incline';
update public.exercises set name_tj = 'Велосипед дар хобида' where slug = 'bicycle_crunch';

update public.exercises e set met = c.met, met_code = v.code, met_name = c.name, muscles = v.muscles, mistake = v.mistake, easy_variant = v.easy, home_variant = v.home
from (values
  ('squat_bw', '02022', 'Рон ва сурин; ёрирасон: пушти рон, шикам', 'Зонуҳо ба дарун меафтанд ё пошна аз замин мебарояд. Зонуро ба самти нӯги пой нигоҳ доред ва камтар фуроед.', 'Ба курсӣ нишинед ва бархезед.', 'Дар хона айнан ҳамин тавр, асбоб лозим нест.'),
  ('goblet_squat', '02054', 'Рон ва сурин; ёрирасон: шикам, пушт', 'Гантел аз сина дур меравад ва пушт хам мешавад. Гантелро ба сина наздик нигоҳ доред.', 'Бе гантел ё то курсӣ иҷро кунед.', 'Ба ҷойи гантел шишаи об ё борхалта бо китоб гиред.'),
  ('lunge_bw', '02022', 'Рон ва сурин; ёрирасон: соқ, шикам', 'Қадам кӯтоҳ аст ва зону аз нӯги пой мегузарад. Қадамро калонтар гузоред.', 'Бо як даст аз девор ё курсӣ гиред ва камтар фуроед.', 'Дар хона айнан ҳамин тавр, асбоб лозим нест.'),
  ('lunge_db', '02054', 'Рон ва сурин; ёрирасон: соқ, шикам', 'Тана ба пеш меафтад. Синаро боло ва гантелҳоро дар паҳлӯ нигоҳ доред.', 'Бе гантел иҷро кунед.', 'Ба ҷойи гантел ду шишаи об гиред.'),
  ('rdl_db', '02054', 'Пушти рон ва сурин; ёрирасон: пушт', 'Пушт кӯз мешавад. Танҳо то ҷое фуроед, ки пушт рост мемонад.', 'Бе вазн, дастҳо рӯи рон.', 'Ба ҷойи гантел ду шишаи об гиред.'),
  ('glute_bridge', '02024', 'Сурин ва пушти рон; ёрирасон: шикам', 'Камар аз ҳад зиёд хам мешавад. Косро то хати рост бардоред, на баландтар.', 'Камтар бардоред ва 1 сония нигоҳ доред.', 'Дар хона айнан ҳамин тавр, асбоб лозим нест.'),
  ('step_up', '02022', 'Рон ва сурин; ёрирасон: соқ', 'Бо пои поёнӣ тела додан. Бигузор танҳо пои болоӣ кор кунад.', 'Зинаи пасттар гиред.', 'Зинаи хона ё курсии мустаҳкам.'),
  ('leg_press', '02054', 'Рон ва сурин', 'Кос аз нишастгоҳ ҷудо мешавад. Платформаро камтар фуроред.', 'Вазни сабуктар гиред.', 'Нишасту хез ё нишаст дар девор.'),
  ('barbell_squat', '02054', 'Рон, сурин ва пушт; ёрирасон: шикам', 'Вазни аз ҳад зиёд ва пушти хамида. Вазнро кам кунед, техника муҳимтар аст.', 'Нишасту хез бо гантел.', 'Нишасту хез бо гантел ё борхалта.'),
  ('calf_raise', '02024', 'Соқ', 'Тез-тез ҷаҳидан. 2 сония боло шавед, 2 сония фуроед.', 'Аз девор гирифта, бо ду пой иҷро кунед.', 'Дар канори зина ё дар замин.'),
  ('sumo_squat_db', '02054', 'Даруни рон ва сурин; ёрирасон: пеши рон', 'Зонуҳо ба дарун меоянд. Онҳоро ба берун тела диҳед.', 'Бе гантел иҷро кунед.', 'Ба ҷойи гантел шишаи об ё борхалта бо китоб гиред.'),
  ('wall_sit', '02024', 'Пеши рон; ёрирасон: сурин', 'Дастҳоро ба рон такя кардан ва нафасро нигоҳ доштан. Дастҳо озод, нафас мунтазам.', 'Болотар нишинед ва 15–20 сония нигоҳ доред.', 'Дар хона айнан ҳамин тавр, асбоб лозим нест.'),
  ('pushup', '02022', 'Сина ва трицепс; ёрирасон: китф, шикам', 'Кос меафтад ё боло мебарояд. Шикамро сахт кунед, бадан хати рост.', 'Отжимание аз зону ё аз миз.', 'Дар хона айнан ҳамин тавр, асбоб лозим нест.'),
  ('pushup_knee', '02022', 'Сина ва трицепс; ёрирасон: китф', 'Танҳо сар поён меравад. Синаро ба замин наздик кунед.', 'Отжимание аз миз ё девор.', 'Зери зонуҳо болишт гузоред.'),
  ('pushup_incline', '02024', 'Сина ва трицепс; ёрирасон: китф', 'Такягоҳи лағжанда. Пеш аз оғоз мустаҳкамиашро санҷед.', 'Аз девор иҷро кунед.', 'Миз, кат ё девор.'),
  ('db_bench_press', '02054', 'Сина ва трицепс; ёрирасон: китф', 'Оринҷҳо 90° ба паҳлӯ мераванд. Онҳоро то 45° ба бадан наздик кунед.', 'Вазни сабуктар, дар замин хобида.', 'Дар замин хобида, бо гантел ё шишаи об.'),
  ('bench_press', '02054', 'Сина ва трицепс; ёрирасон: китф', 'Штанга аз сина меҷаҳад. Онро оҳиста фуроред ва назорат кунед.', 'Тела додани гантел дар хобида.', 'Отжимание.'),
  ('db_fly', '02054', 'Сина; ёрирасон: китф', 'Вазни зиёд ва дасти пурра рост. Вазнро кам кунед, оринҷ каме хам монад.', 'Дар замин хобида, бо гантели сабук.', 'Дар замин хобида, бо ду шишаи об.'),
  ('band_chest_press', '02054', 'Сина ва трицепс; ёрирасон: китф', 'Китфҳо ба гӯш мебароянд. Онҳоро поён нигоҳ доред.', 'Резинкаи мулоимтар гиред.', 'Бо резинка дар хона айнан ҳамин тавр.'),
  ('db_row_one_arm', '02054', 'Пушт; ёрирасон: бицепс, пушти китф', 'Тана тоб мехӯрад. Бигузор танҳо даст ҳаракат кунад.', 'Вазни сабуктар гиред.', 'Бо шишаи об ё борхалта, такя ба кат.'),
  ('db_row_bent', '02054', 'Пушт; ёрирасон: бицепс, пушти китф', 'Пушт кӯз мешавад. Шикамро сахт кунед ва камтар хам шавед.', 'Кашидани гантел бо як даст, бо такя.', 'Ба ҷойи гантел ду шишаи об гиред.'),
  ('pullup', '02022', 'Пушт ва бицепс; ёрирасон: шикам', 'Бо ҷунбиш боло шудан. Бадан ором, ҳаракат пурра бошад.', 'Бо ёрии резинка ё танҳо оҳиста фуромадан.', 'Турники дар ё варзишгоҳи маҳалла.'),
  ('inverted_row', '02022', 'Пушт ва бицепс; ёрирасон: шикам', 'Кос меафтад. Баданро аз сар то пошна рост нигоҳ доред.', 'Зонуҳоро хам кунед.', 'Кашидани резинка.'),
  ('lat_pulldown', '02054', 'Пушт; ёрирасон: бицепс', 'Тана ба қафо меравад. Вазнро кам кунед, пушт ва даст кор кунанд.', 'Вазни сабуктар гиред.', 'Кашидани резинка ё турники паст.'),
  ('cable_row', '02054', 'Пушт; ёрирасон: бицепс', 'Камар ба пешу қафо меҷунбад. Пуштро рост нигоҳ доред.', 'Вазни сабуктар гиред.', 'Кашидани резинка дар нишаста.'),
  ('band_row', '02054', 'Пушт; ёрирасон: бицепс', 'Резинка тез бармегардад. Онро дар 2 сония оҳиста баргардонед.', 'Резинкаи мулоимтар гиред.', 'Бо резинка дар хона айнан ҳамин тавр.'),
  ('superman', '02024', 'Поёни пушт ва сурин', 'Сар ба боло меравад ва гардан хам мешавад. Ба замин нигоҳ кунед.', 'Танҳо даст ва пои муқобилро бардоред.', 'Дар хона айнан ҳамин тавр, асбоб лозим нест.'),
  ('db_shoulder_press', '02054', 'Китф; ёрирасон: трицепс', 'Камар ба пеш хам мешавад. Шикамро сахт кунед ё нишаста иҷро кунед.', 'Нишаста, бо вазни сабуктар.', 'Ба ҷойи гантел ду шишаи об гиред.'),
  ('lateral_raise', '02054', 'Паҳлӯи китф', 'Вазни зиёд ва ҷунбидани бадан. Вазнро кам кунед ва то сатҳи китф бардоред.', 'Оринҷҳоро бештар хам кунед.', 'Ба ҷойи гантел ду шишаи об гиред.'),
  ('band_pull_apart', '02054', 'Пушти китф ва байни кифтакҳо', 'Китфҳо ба гӯш мебароянд. Онҳоро поён нигоҳ доред.', 'Резинкаро васеътар гиред.', 'Бо резинка дар хона айнан ҳамин тавр.'),
  ('pike_pushup', '02022', 'Китф ва трицепс', 'Оринҷҳо ба паҳлӯ паҳн мешаванд. Онҳоро ба қафо нигоҳ доред.', 'Кафҳоро ба курсӣ гузоред.', 'Дар хона айнан ҳамин тавр, асбоб лозим нест.'),
  ('db_curl', '02054', 'Бицепс', 'Бо ҷунбондани тана бардоштан. Оринҷ ба бадан часпида монад.', 'Вазни сабуктар, дастҳо навбат ба навбат.', 'Ба ҷойи гантел шишаи об ё борхалта бо китоб гиред.'),
  ('hammer_curl', '02054', 'Бицепс ва соид', 'Оринҷ ба пеш меравад. Онро дар паҳлӯ нигоҳ доред.', 'Вазни сабуктар гиред.', 'Ба ҷойи гантел ду шишаи об гиред.'),
  ('overhead_triceps', '02054', 'Трицепс', 'Оринҷҳо паҳн мешаванд ва камар хам. Оринҷ ба боло, шикам сахт.', 'Трицепс дар хамшавӣ бо вазни сабук.', 'Ба ҷойи гантел шишаи об ё борхалта бо китоб гиред.'),
  ('triceps_kickback', '02054', 'Трицепс', 'Китф меҷунбад. Бигузор танҳо оринҷ рост шавад.', 'Вазни сабуктар гиред.', 'Ба ҷойи гантел шишаи об ё борхалта бо китоб гиред.'),
  ('bench_dips', '02022', 'Трицепс; ёрирасон: сина, китф', 'Аз ҳад поён фуромадан. То 90° кифоя аст, вагарна ба китф бор меафтад.', 'Зонуҳоро хам кунед ва камтар фуроед.', 'Аз курсии мустаҳкам ё кат.'),
  ('band_curl', '02054', 'Бицепс', 'Оринҷ аз бадан дур мешавад. Онро ба паҳлӯ часпонед.', 'Резинкаи мулоимтар гиред.', 'Бо резинка дар хона айнан ҳамин тавр.'),
  ('plank', '02024', 'Шикам ва пушт; ёрирасон: китф, сурин', 'Кос меафтад. Шикам ва суринро сахт кунед ё вақтро кам кунед.', 'Ба зонуҳо такя кунед.', 'Дар хона айнан ҳамин тавр, асбоб лозим нест.'),
  ('side_plank', '02024', 'Паҳлӯи шикам; ёрирасон: китф', 'Кос меафтад. Онро дар хати рост нигоҳ доред.', 'Ба зону такя кунед.', 'Дар хона айнан ҳамин тавр, асбоб лозим нест.'),
  ('bicycle_crunch', '02024', 'Шикам ва паҳлӯи он', 'Гарданро бо даст кашидан ва шитоб. Оҳиста, оринҷҳо кушода.', 'Пойҳоро болотар нигоҳ доред.', 'Дар хона айнан ҳамин тавр, асбоб лозим нест.'),
  ('leg_raise', '02024', 'Поёни шикам; ёрирасон: пеши рон', 'Камар аз замин ҷудо мешавад. Пойҳоро камтар фуроред.', 'Зонуҳоро хам кунед.', 'Дар хона айнан ҳамин тавр, асбоб лозим нест.'),
  ('dead_bug', '02024', 'Мушакҳои чуқури шикам', 'Камар аз замин ҷудо мешавад. Ҳаракатро хурдтар кунед.', 'Танҳо пойҳоро ҳаракат диҳед.', 'Дар хона айнан ҳамин тавр, асбоб лозим нест.'),
  ('bird_dog', '02024', 'Пушт, шикам ва сурин', 'Кос тоб мехӯрад. Оҳиста ва бе шитоб иҷро кунед.', 'Танҳо даст ё танҳо пойро дароз кунед.', 'Дар хона айнан ҳамин тавр, асбоб лозим нест.'),
  ('mountain_climber', '02214', 'Шикам; ёрирасон: китф, рон; дил ва нафас', 'Кос баланд мешавад. Онро дар сатҳи китф нигоҳ доред.', 'Оҳиста қадам занед, дастҳо ба курсӣ.', 'Дар хона айнан ҳамин тавр, асбоб лозим нест.'),
  ('burpee', '02214', 'Тамоми бадан; дил ва нафас', 'Камар дар поён меафтад. Шикамро сахт кунед ва суръатро кам кунед.', 'Бе ҷаҳиш, бо қадам.', 'Дар хона айнан ҳамин тавр, асбоб лозим нест.'),
  ('jumping_jack', '02020', 'Соқ, рон ва китф; дил ва нафас', 'Ба пошна сахт фуромадан. Ба нӯги пой ва мулоим фуроед.', 'Бе ҷаҳиш: пойҳоро навбат ба навбат ба паҳлӯ гузоред.', 'Дар хона айнан ҳамин тавр, асбоб лозим нест.'),
  ('jump_squat', '02214', 'Рон ва сурин; дил ва нафас', 'Бо зонуи рост фуромадан. Зонуҳоро хам карда, бе овоз фуроед.', 'Нишасту хези тез бе ҷаҳиш.', 'Дар хона айнан ҳамин тавр, асбоб лозим нест.'),
  ('high_knees', '02214', 'Пеши рон ва шикам; дил ва нафас', 'Тана ба қафо хам мешавад. Рост истед ва ба нӯги пой фуроед.', 'Дар ҷой қадам занед ва зонуро баланд бардоред.', 'Дар хона айнан ҳамин тавр, асбоб лозим нест.'),
  ('brisk_walk', '17200', 'Рон, соқ ва сурин; дил ва нафас', 'Суръати хеле паст. Нафас бояд тезтар шавад, вале гап зада тавонед.', 'Рӯзе 3 бор аз 10–15 дақиқа.', 'Дар кӯча, боғ ё ҳавлӣ.'),
  ('stationary_bike', '01200', 'Рон ва соқ; дил ва нафас', 'Нишастгоҳи паст: ба зону бори зиёд меафтад. Онро баландтар кунед.', 'Муқовимати паст, 10–15 дақиқа.', 'Велосипедронӣ ё пиёдагардии тез.'),
  ('treadmill_incline', '17035', 'Сурин, пушти рон ва соқ; дил ва нафас', 'Ба дастакҳо такя кардан. Дастҳоро озод кунед ва нишебиро кам кунед.', 'Нишебии 2–4%.', 'Роҳгардӣ ба боло дар кӯча.'),
  ('jump_rope', '15551', 'Соқ ва рон; ёрирасон: китф, банди даст; дил ва нафас', 'Баланд ҷаҳидан ва ба пошна фуромадан. Паст ҷаҳед ва ба нӯги пой фуроед.', 'Бе ресмон, бо ҳамон ҳаракати даст дар ҷой қадам занед.', 'Дар ҳавлӣ ё хона, дар фарши мулоим.'),
  ('kettlebell_swing', '02058', 'Сурин ва пушти рон; ёрирасон: пушт, шикам, китф', 'Бо даст бардоштан ё пушти хамида. Қувва аз кос меояд, пушт рост мемонад.', 'Аввал ҳаракати косро бе гиря омӯзед, баъд гиряи сабук гиред.', 'Дар ҳавлӣ ё утоқе, ки атрофаш холӣ аст.'),
  ('running', '12030', 'Рон, соқ ва сурин; дил ва нафас', 'Аз аввал тез давидан ва қадами калон партофтан. Оҳиста оғоз кунед, қадам кӯтоҳ бошад.', '1 дақиқа давед, 2 дақиқа роҳ равед, навбат ба навбат.', 'Дар боғ ё варзишгоҳ, дар замини ҳамвор.'),
  ('stair_climb', '17134', 'Рон, сурин ва соқ; дил ва нафас', 'Танҳо бо нӯги пой қадам задан. Тамоми кафи пойро ба зина гузоред.', 'Як ошёна бо қадами ором, баъд истироҳат.', 'Зинапояи хона; зина набошад, «Баромадан ба курсӣ».'),
  ('elliptical', '02048', 'Рон, сурин, пушт ва даст; дил ва нафас', 'Ба дастакҳо такя кардан. Вазни бадан дар пойҳо бошад.', 'Муқовимати паст, 10 дақиқа.', 'Пиёдагардии тез.'),
  ('bike_outdoor', '01020', 'Рон, соқ ва сурин; дил ва нафас', 'Зини паст: ба зону бори зиёд меафтад. Онро баландтар кунед.', 'Бо суръати ором, 15–20 дақиқа.', 'Велосипед набошад, пиёдагардии тез.'),
  ('uphill_walk', '17035', 'Сурин, пушти рон ва соқ; дил ва нафас', 'Қадами калон ва хамидан аз миён. Қадамро кӯтоҳ кунед, пушт рост.', 'Нишебии камтар ё 5 дақиқа боло, 5 дақиқа роҳи ҳамвор.', 'Дар кӯча, теппа ё пули пиёдагард.')
) as v(slug, code, muscles, mistake, easy, home)
join (values
  ('02054', 3.5, 'Resistance (weight) training, multiple exercises, 8-15 reps'),
  ('02022', 3.8, 'Calisthenics (pushups, sit-ups, pull-ups, lunges), moderate effort'),
  ('02024', 2.8, 'Calisthenics (sit-ups, abdominal crunches), light effort'),
  ('02020', 7.5, 'Calisthenics (pushups, pull-ups, jumping jacks), vigorous effort'),
  ('02214', 11, 'High intensity interval exercise, vigorous (burpees, mountain climbers, squat jumps)'),
  ('02058', 9.8, 'Kettlebell swings'),
  ('02048', 5, 'Elliptical trainer, moderate effort'),
  ('01200', 6.8, 'Bicycling, stationary, general'),
  ('01020', 6.8, 'Bicycling, 10-11.9 mph (16-19 km/h)'),
  ('12030', 8.5, 'Running, 5.0-5.2 mph (8.0-8.4 km/h)'),
  ('15551', 11.8, 'Rope jumping, moderate pace, 100-120 skips/min'),
  ('17200', 4.8, 'Walking, 3.5-3.9 mph (5.6-6.3 km/h), brisk pace'),
  ('17035', 7, 'Climbing hills, no load, 6-10% grade, moderate-to-brisk pace'),
  ('17134', 9.3, 'Stair climbing, fast pace')
) as c(code, met, name) on c.code = v.code
where e.slug = v.slug;

-- Сатри нав то санҷидани манбаъ «тасдиқнашуда» аст
alter table public.foods alter column verified set default false;
alter table public.exercises alter column verified set default false;

-- Хӯрок ё машқи бе манбаъ (verified = false) ба корбар дода намешавад — танҳо админ мебинад
drop policy foods_read on public.foods;
create policy foods_read on public.foods for select to authenticated using ((active and verified) or public.is_admin());
drop policy exercises_read on public.exercises;
create policy exercises_read on public.exercises for select to authenticated using ((active and verified) or public.is_admin());

-- ---------------------------------------------------------------
-- 3. Бехатарӣ: саволҳои нави саломатӣ ва мақсади беҳатар
-- ---------------------------------------------------------------
-- null = ҳоло напурсидаем: аз мизоҷони пешина сайт дар «Имрӯз» мепурсад
alter table public.client_profiles
  add column health_kidney boolean,
  add column health_surgery boolean;

-- Мақсаде, ки BMI-ро аз 18,5 поён мебарад, қабул намешавад (WHO: зери 18,5 — камвазнӣ).
-- Дар база аст, то ягон роҳ (API, тренер, админ) онро давр занад.
create or replace function public.check_goal_bmi()
returns trigger language plpgsql set search_path = '' as $$
begin
  if (tg_op = 'INSERT' or new.goal_weight is distinct from old.goal_weight
      or new.height_cm is distinct from old.height_cm)
     and new.goal_weight / ((new.height_cm / 100) * (new.height_cm / 100)) < 18.5 then
    raise exception 'Ин мақсад хеле кам аст: BMI аз 18,5 поён меравад' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger client_profiles_goal_bmi before insert or update on public.client_profiles
  for each row execute function public.check_goal_bmi();

-- Ҳолатҳое, ки аввал духтур лозим аст: нақшаи камкунӣ дода намешавад
create or replace function public.needs_doctor(cp public.client_profiles)
returns boolean language sql immutable as $$
  select cp.health_heart or cp.health_bp or cp.health_diabetes
    or coalesce(cp.health_kidney, false) or coalesce(cp.health_surgery, false)
$$;

-- Тренировка барои чунин корбар сабт намешавад (ҳатто бо API-и мустақим)
create or replace function public.guard_medical_workouts()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null and exists (
    select 1 from public.client_profiles cp where cp.user_id = new.client_id and public.needs_doctor(cp)
  ) then
    raise exception 'Аввал ба духтур муроҷиат кунед' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger workouts_medical before insert on public.workouts
  for each row execute function public.guard_medical_workouts();

-- Ёдраскунӣ ва «гузаронида шуд» барои онҳое, ки нақша надоранд, лозим нест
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
    and not public.needs_doctor(cp)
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

create or replace function public.mark_missed_workouts(p_day date)
returns int language plpgsql security definer set search_path = public as $$
declare
  c record;
  n int := 0;
  last3 public.workout_status[];
  trainer uuid;
begin
  for c in
    select cp.user_id, cp.training_days, p.full_name
    from public.client_profiles cp
    join public.profiles p on p.id = cp.user_id
    where p.status = 'active'
      and not public.needs_doctor(cp)
      and extract(isodow from p_day)::int = any (cp.training_days)
      and cp.created_at::date <= p_day
  loop
    insert into public.workouts (client_id, workout_date, status)
    values (c.user_id, p_day, 'missed')
    on conflict (client_id, workout_date) do update
      set status = 'missed'
      -- «Ҳолам бад шуд»: қатъ кардан барои саломатӣ «гузаронида» ҳисоб намешавад
      where public.workouts.status = 'planned' and coalesce(public.workouts.plan->>'stopped', '') <> 'true';
    if found then n := n + 1; end if;

    -- охирин 3 рӯзи тренировка (то p_day)
    select array_agg(st order by d desc) into last3
    from (
      select d::date as d, coalesce(w.status, 'missed') as st
      from generate_series(p_day - 27, p_day, interval '1 day') d
      left join public.workouts w on w.client_id = c.user_id and w.workout_date = d::date
      where extract(isodow from d)::int = any (c.training_days)
        and d::date >= (select created_at::date from public.client_profiles where user_id = c.user_id)
      order by d desc
      limit 3
    ) t;

    if array_length(last3, 1) = 3 and last3 = array['missed','missed','missed']::public.workout_status[]
       and not exists (
         select 1 from public.notifications
         where user_id = c.user_id and kind = 'missed_3' and created_at > (p_day - 6)::timestamptz) then
      insert into public.notifications (user_id, kind, title, body)
      values (c.user_id, 'missed_3', 'Мо шуморо интизорем 💚',
        'Се тренировкаи охирин гузаронда шуд. Ҳеҷ гап не — имрӯз аз нав оғоз кунем! Ҳатто 20 дақиқа ҳам фоида дорад.');
      select trainer_id into trainer from public.trainer_clients
      where client_id = c.user_id and status = 'active' limit 1;
      if trainer is not null then
        insert into public.notifications (user_id, kind, title, body, data)
        values (trainer, 'client_missed_3', 'Мизоҷ 3 тренировкаро гузаронд',
          c.full_name || ' се тренировкаи охиринро иҷро накард. Шояд ба ӯ дастгирӣ лозим бошад.',
          jsonb_build_object('client_id', c.user_id));
      end if;
    end if;
  end loop;
  return n;
end $$;

-- ---------------------------------------------------------------
-- 4. Хӯроки ивазшуда ё пешниҳоди тренер
-- Танҳо сервер менависад (service_role), пас аз санҷиши isHeavy() дар код.
-- ---------------------------------------------------------------
create table public.menu_picks (
  client_id uuid not null references public.profiles(id) on delete cascade,
  menu_date date not null,
  meal public.meal_type not null,
  food_id int references public.foods(id) on delete cascade,
  custom_name text check (custom_name is null or char_length(btrim(custom_name)) between 2 and 80),
  custom_kcal numeric(6,1) check (custom_kcal is null or custom_kcal between 1 and 3000),
  grams numeric(6,1) check (grams is null or grams between 20 and 3000), -- холӣ = аз рӯи норма ҳисоб мешавад
  set_by text not null default 'client' check (set_by in ('client', 'trainer')),
  trainer_id uuid references public.profiles(id) on delete set null,
  note text check (note is null or char_length(note) <= 200),
  created_at timestamptz not null default now(),
  primary key (client_id, menu_date, meal),
  -- ё хӯроки китобхона, ё хӯроки навиштаи тренер (бо ном, грамм ва калория)
  check ((food_id is not null and custom_name is null and custom_kcal is null)
      or (food_id is null and custom_name is not null and custom_kcal is not null and grams is not null))
);
create index menu_picks_date on public.menu_picks (menu_date);
alter table public.menu_picks enable row level security;
create policy menu_picks_select on public.menu_picks for select to authenticated using (
  client_id = auth.uid() or public.is_trainer_of(client_id) or public.is_admin());
