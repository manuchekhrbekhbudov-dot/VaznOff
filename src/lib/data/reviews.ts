import "server-only";
import { unstable_cache } from "next/cache";
import { formatDateTj } from "../labels";
import { publicName, reviewResult, type Result } from "../review";
import { createAdminClient } from "../supabase/admin";
import type { ClientProfile } from "./client";

/** Он чи меҳмон мебинад. Id, рақам ва насаби пурраи мизоҷ ҳеҷ гоҳ ба ин ҷо намедарояд. */
export type PublicReview = { name: string | null; rating: number; body: string; lostKg: number | null; weeks: number | null; day: string };
export type PublicReviews = { list: PublicReview[]; count: number; average: number };

const load = unstable_cache(async (): Promise<PublicReviews> => {
  const { data, error } = await createAdminClient().from("reviews")
    .select("rating, body, show_name, lost_kg, weeks, created_at, profile:profiles!inner(full_name, status)")
    .eq("status", "shown").eq("profile.status", "active").order("created_at", { ascending: false }).limit(1000);
  // хато дар хотира нигоҳ дошта намешавад
  if (error) throw new Error(error.message);
  return {
    count: data.length,
    average: data.length ? data.reduce((s, r) => s + r.rating, 0) / data.length : 0,
    list: data.slice(0, 100).map((r) => ({
      name: r.show_name ? publicName(r.profile.full_name) : null, rating: r.rating, body: r.body,
      lostKg: r.lost_kg == null ? null : Number(r.lost_kg), weeks: r.weeks, day: formatDateTj(new Date(r.created_at)),
    })),
  };
}, ["public-reviews"], { revalidate: 3600, tags: ["reviews"] });

/** Отзывҳои сайт, навтаринаш аввал. Дар хотира то updateTag("reviews") мемонад. Агар база ҷавоб надиҳад, рӯйхат холист. */
export async function publicReviews(): Promise<PublicReviews> {
  try {
    return await load();
  } catch (e) {
    console.error("reviews:", e instanceof Error ? e.message : e);
    return { list: [], count: 0, average: 0 };
  }
}

/** Натиҷаи мизоҷе, ки ба мақсад расид. null — ҳоло не: отзыв мондан мумкин нест. */
export function finisherResult(p: ClientProfile): Result | null {
  if (p.medical.length || !p.keep.reached) return null;
  return reviewResult({ startKg: p.startKg, startDate: p.startDate, reached: p.keep.reached, points: p.weights });
}
