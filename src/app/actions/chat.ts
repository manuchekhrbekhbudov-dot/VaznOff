"use server";

import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { MAX_QUESTION, answerQuestion, type Answer } from "@/lib/chat";
import { chatContext } from "@/lib/chat-context";
import { getClientProfile } from "@/lib/data/client";
import { getFoods, getWeekMenu } from "@/lib/data/foods";
import { getLibrary, loadTrainingState, todayPlan } from "@/lib/data/training";
import { hourNow } from "@/lib/health";

export type ChatResult = { ok: true; answer: Answer } | { ok: false; error: string };

const question = z.string({ error: "Саволро нависед" }).trim().min(1, "Саволро нависед").max(MAX_QUESTION, `Савол хеле дароз аст: то ${MAX_QUESTION} аломат нависед`);

/**
 * Ҷавоб аз қоидаҳои сайт ва рақамҳои худи мизоҷ (src/lib/chat.ts). Ба хизматрасонии берунӣ чизе намеравад.
 * Савол дар ягон ҷо, ҳатто дар лог, нигоҳ дошта намешавад.
 */
export async function askChat(input: string): Promise<ChatResult> {
  const user = await requireUser(["client"]);
  const parsed = question.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const supabase = await createClient();
  const [p, state, library] = await Promise.all([getClientProfile(user.id), loadTrainingState(user.id, supabase), getLibrary()]);
  if (!p || !state) return { ok: false, error: "Профили шумо ёфт нашуд. Аз профил бароед ва аз нав ворид шавед." };
  const medical = p.medical.length > 0;
  const [menu, plan, foods] = await Promise.all([
    medical ? null : getWeekMenu(user.id, p, state.today),
    medical ? null : todayPlan(state),
    getFoods(),
  ]);
  const ctx = chatContext({
    p, foods, week: menu?.week ?? [], date: state.today, seed: user.id, hour: hourNow(),
    plan, done: state.todayRow?.status === "done", time: state.cp.training_time.slice(0, 5),
    library: library.exercises, profile: state.profile,
  });
  return { ok: true, answer: answerQuestion(parsed.data, ctx) };
}
