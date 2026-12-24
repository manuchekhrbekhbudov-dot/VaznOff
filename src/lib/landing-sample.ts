/**
 * Намунаи саҳифаи аввал: як рӯзи марди 30-сола (178 см, 96 кг, мақсад 82 кг, бо гантел дар хона).
 * Рақамҳо бо даст навишта нашудаанд: худи барнома ҳисоб кардааст. Саҳифаи аввал статикӣ аст ва ба база намеравад,
 * бинобар ин натиҷа ин ҷо меистад, ва landing-sample.test.ts онро бо нақша, меню ва формулаи ҳозира муқоиса мекунад.
 */
export const SAMPLE_MAN = { sex: "male" as const, age: 30, heightCm: 178, startKg: 96, goalKg: 82, trainingDays: [1, 3, 5] };

export type LandingSample = {
  workout: { title: string; minutes: number; kcal: number; moves: { slug: string; name: string; sets: number; reps: string; kg: number | null }[]; cardio: { name: string; reps: string } };
  dishes: { meal: "breakfast" | "lunch" | "dinner"; slug: string; name: string; grams: number; kcal: number }[];
  weeks: number;
  weekly: number;
  weights: { date: string; kg: number }[];
};

export const LANDING_SAMPLE: LandingSample = {
  workout: {
    title: "Тамоми бадан", minutes: 65, kcal: 288,
    moves: [
      { slug: "goblet_squat", name: "Нишасту хез бо гантел", sets: 3, reps: "10–12", kg: 11 },
      { slug: "db_bench_press", name: "Тела додани гантел дар хобида", sets: 3, reps: "10–12", kg: 10 },
      { slug: "db_row_one_arm", name: "Кашидани гантел бо як даст", sets: 3, reps: "10–12", kg: 10 },
      { slug: "bicycle_crunch", name: "Велосипед дар хобида", sets: 3, reps: "10–12", kg: null },
      { slug: "lateral_raise", name: "Бардоштани гантел ба паҳлӯ", sets: 3, reps: "10–12", kg: 5 },
    ],
    cardio: { name: "Пиёдагардии тез", reps: "20 дақиқа" },
  },
  dishes: [
    { meal: "breakfast", slug: "bf_eggs_tomato", name: "Тухм дар помидор", grams: 477, kcal: 542 },
    { meal: "lunch", slug: "ln_chicken_buckwheat", name: "Синаи мурғ бо гречка ва салат", grams: 716, kcal: 759 },
    { meal: "dinner", slug: "dn_carp_cabbage", name: "Моҳӣ бо карами димдода", grams: 587, kcal: 536 },
  ],
  weeks: 31,
  weekly: 0.45,
  weights: [
    { date: "2026-10-04", kg: 96 }, { date: "2026-10-11", kg: 95.5 }, { date: "2026-10-18", kg: 95.1 }, { date: "2026-10-25", kg: 94.6 },
    { date: "2026-11-01", kg: 94.2 }, { date: "2026-11-08", kg: 93.7 }, { date: "2026-11-15", kg: 93.3 }, { date: "2026-11-22", kg: 92.8 },
    { date: "2026-11-29", kg: 92.4 }, { date: "2026-12-06", kg: 91.9 },
  ],
};

/** Машқҳои саҳна: одамча истода иҷро мекунад, пойҳояш аз хати тарозу намеравад, ҷаҳиш нест */
export const LANDING_STAGE = [
  { slug: "lateral_raise", name: "Бардоштани гантел ба паҳлӯ" },
  { slug: "goblet_squat", name: "Нишасту хез бо гантел" },
  { slug: "hammer_curl", name: "Болғача" },
  { slug: "rdl_db", name: "Тяга бо гантел бо пойҳои рост" },
];
