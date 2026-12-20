import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Alert, Card } from "@/components/ui";
import { givenName } from "@/lib/labels";

export const metadata = { title: "Тренер" };

export default async function TrainerHome() {
  const user = await requireUser(["trainer"]);
  const supabase = await createClient();
  const { data: tp } = await supabase.from("trainer_profiles")
    .select("approved, invite_code, experience_years, city:cities(name), gym:gyms(name)")
    .eq("user_id", user.id).single();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold">Салом, {givenName(user.full_name)}! 👋</h1>
      {tp?.approved ? (
        <Alert tone="success" title="Профили шумо тасдиқ шудааст">Мизоҷон метавонанд шуморо дар рӯйхати тренерҳо ёбанд.</Alert>
      ) : (
        <Alert tone="warn" title="Интизори тасдиқи админ">То тасдиқ шумо дар рӯйхати тренерҳо намоён нестед.</Alert>
      )}
      <Card className="space-y-2">
        <p className="text-sm text-slate-600">Рамзи даъвати шумо</p>
        <p className="text-3xl font-extrabold tracking-widest">{tp?.invite_code}</p>
        <p className="text-sm text-slate-600">Ин рамзро ба мизоҷон диҳед: дар профили худ «Тренер дорам» → рамзро ворид мекунанд.</p>
      </Card>
      <Card className="text-sm text-slate-700">
        <p>{tp?.city?.name ?? "Шаҳр нишон дода нашудааст"}{tp?.gym?.name ? ` · ${tp.gym.name}` : ""} · таҷриба {tp?.experience_years} сол</p>
      </Card>
      <Alert tone="info">Рӯйхати мизоҷон, шаблонҳо ва тақвим дар марҳилаи 5 илова мешаванд.</Alert>
    </div>
  );
}
