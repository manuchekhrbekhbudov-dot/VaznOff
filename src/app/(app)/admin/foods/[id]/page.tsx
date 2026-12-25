import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getAllFoods } from "@/lib/data/foods";
import { foodHeavyReasons, indexFoods, makeItem } from "@/lib/nutrition";
import { heavyText } from "@/lib/heavy";
import { dec } from "@/lib/format";
import { Alert } from "@/components/ui";
import { BackLink } from "@/components/BackLink";
import { LiveDish } from "@/components/DishArt";
import type { FoodCategory } from "@/lib/food-form";
import { DishForm, PhotoForm, ProductForm } from "./FoodEditor";

export const metadata = { title: "Хӯрок — админ" };

const text = (v: number | null | undefined) => (v == null ? "" : dec(Number(v)));

export default async function AdminFood({ params }: PageProps<"/admin/foods/[id]">) {
  await requireUser(["admin"]);
  const { id } = await params;
  const back = <BackLink href="/admin/foods">Ҳамаи хӯрокҳо</BackLink>;
  if (id === "new") {
    return (
      <div className="space-y-5">
        {back}
        <h1 className="page-title">Маҳсулоти нав</h1>
        <ProductForm id={null} initial={{
          name_tj: "", name_alt: "", category: "other", kcal_100: "", protein_100: "", fat_100: "", carb_100: "",
          portion_g: "100", portion_label: "", source: "", source_url: "", fried: false, active: true,
        }} />
      </div>
    );
  }
  const foods = await getAllFoods();
  const f = foods.find((x) => String(x.id) === id);
  if (!f) notFound();
  const index = indexFoods(foods);
  const item = makeItem(f, 1, index);
  const why = f.is_recipe && item.kcal ? foodHeavyReasons(f, item.kcal, item.grams, Infinity, index) : [];
  const used = foods.filter((x) => x.parts?.some((p) => p.food_id === f.id));

  return (
    <div className="space-y-5">
      {back}
      <h1 className="page-title">{f.name_tj}</h1>
      {f.verified === false && <Alert tone="error" title="Ба мизоҷон намоён нест">{f.is_recipe ? "Рақам ё манбаъи яке аз компонентҳояш нест." : "Рақамҳо ё манбаъ пурра нест."}</Alert>}
      {why.length > 0 && <Alert tone="warn" title="Хӯроки вазнин">{heavyText(why)}. Ба меню намедарояд, мизоҷ онро танҳо сабт карда метавонад.</Alert>}

      {f.is_recipe && (
        <section aria-labelledby="ph-h" className="card space-y-4 p-4">
          <h2 id="ph-h" className="sec-title">Акс</h2>
          <LiveDish slug={f.slug} name={f.name_tj} image={f.image_url} parts={item.ingredients} label={f.portion_label} eager className="mx-auto aspect-square w-full max-w-72" />
          <PhotoForm id={f.id} slug={f.slug} has={!!f.image_url} />
        </section>
      )}

      {f.is_recipe ? (
        <>
          <section aria-labelledby="in-h" className="card space-y-3 p-4">
            <h2 id="in-h" className="sec-title">Як порсия, {item.grams} г</h2>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              {[["ккал", item.kcal], ["Сафеда", `${dec(item.protein)} г`], ["Чарб", `${dec(item.fat)} г`], ["Карбогидрат", `${dec(item.carb)} г`]].map(([k, v]) => (
                <div key={k} className="flex items-baseline justify-between gap-2"><dt className="text-fg-muted">{k}</dt><dd className="num text-lg font-bold">{v}</dd></div>
              ))}
            </dl>
            <ul className="divide-y divide-line border-t border-line text-sm">
              {item.ingredients.map((x) => <li key={x.slug} className="flex justify-between gap-3 py-2"><span>{x.name}</span><b className="shrink-0 font-semibold">{dec(x.grams)} г</b></li>)}
            </ul>
            <p className="text-sm text-fg-muted">Рақамҳо аз ҳамин таркиб ҳисоб мешаванд. Меню граммро барои ҳар мизоҷ алоҳида мувофиқ мекунад.</p>
          </section>
          <DishForm id={f.id} initial={{
            name_tj: f.name_tj, name_alt: f.name_alt ?? "", cook_minutes: f.cook_minutes == null ? "" : String(f.cook_minutes),
            steps: (f.steps ?? []).join("\n"), on_menu: !!f.on_menu, active: f.active,
          }} />
        </>
      ) : (
        <ProductForm id={f.id} used={used.length} initial={{
          name_tj: f.name_tj, name_alt: f.name_alt ?? "", category: f.category as FoodCategory, fried: !!f.fried, active: f.active,
          kcal_100: text(f.kcal_100), protein_100: text(f.protein_100), fat_100: text(f.fat_100), carb_100: text(f.carb_100),
          portion_g: text(f.portion_g), portion_label: f.portion_label ?? "", source: f.source ?? "", source_url: f.source_url ?? "",
        }} />
      )}
    </div>
  );
}
