import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ExerciseForm, type ExerciseRow } from "./ExerciseForm";
import { BackLink } from "@/components/BackLink";

export default async function AdminExercise({ params }: PageProps<"/admin/exercises/[id]">) {
  await requireUser(["admin"]);
  const { id } = await params;
  const supabase = await createClient();
  const { data: all } = await supabase.from("exercises").select("id, name_tj").order("name_tj");
  let row: ExerciseRow | null = null;
  let subs: { id: number; substitute_id: number; pain: "knee" | "back" | "shoulder" | null }[] = [];
  if (id !== "new") {
    if (!/^\d+$/.test(id)) notFound();
    const { data } = await supabase.from("exercises").select("*").eq("id", Number(id)).maybeSingle();
    if (!data) notFound();
    row = data;
    const { data: s } = await supabase.from("exercise_substitutes").select("id, substitute_id, pain").eq("exercise_id", data.id);
    subs = s ?? [];
  }
  return (
    <div className="space-y-4">
      <BackLink href="/admin/exercises">Ҳамаи машқҳо</BackLink>
      <h1 className="text-2xl font-extrabold">{row ? row.name_tj : "Машқи нав"}</h1>
      <ExerciseForm row={row} all={all ?? []} subs={subs} />
    </div>
  );
}
