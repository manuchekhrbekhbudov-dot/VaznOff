#!/usr/bin/env bash
# Аз базаи маҳаллӣ маълумоти намунавии тестҳоро аз нав месозад (пас аз миграцияи китобхона).
#   npm run db:reset && bash scripts/fixtures.sh
set -euo pipefail
cd "$(dirname "$0")/.."
db() { docker exec supabase_db_VaznOff psql -U postgres -tAc "$1"; }

db "select json_agg(x order by x.id) from (
  select f.id, f.slug, f.name_tj, f.name_alt, f.category, f.meal_tags, f.kcal_100, f.protein_100, f.fat_100, f.carb_100,
    f.portion_g, f.portion_label, f.variant, f.variant_group, f.verified, f.on_menu, f.fried,
    f.fiber_100, f.sugar_100, f.sodium_mg_100, f.raw_factor, f.raw_label, f.cook_minutes, f.steps, f.image_url,
    coalesce((select json_agg(json_build_object('food_id', i.ingredient_id, 'grams', i.grams) order by i.grams desc, i.ingredient_id)
      from public.food_recipe_items i where i.recipe_id = f.id), '[]'::json) as parts
  from public.foods f where f.active) x" > tests/fixtures/foods.json

db "select json_build_object(
  'exercises', (select json_agg(e order by e.id) from (select id, slug, name_tj, name_alt, muscle_group, category, equipment, level, size, pattern,
      is_core_lift, uses_weight, high_impact, stresses, video_url, image_url, met, muscles, mistake, easy_variant, home_variant, verified,
      plan_use, each_side, dose_sets, dose_reps, source_name, source_url
    from public.exercises where active) e),
  'substitutes', (select json_agg(s order by s.exercise_id, s.substitute_id, s.pain) from (select exercise_id, substitute_id, pain from public.exercise_substitutes) s))" \
  > src/lib/training/__fixtures__/library.json
echo "Тайёр: tests/fixtures/foods.json, src/lib/training/__fixtures__/library.json"
