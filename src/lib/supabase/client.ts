"use client";

import { once } from "@/lib/net";
import { phoneToLoginEmail } from "@/lib/phone";

/**
 * Supabase дар браузер танҳо барои вуруд, парол ва бор кардани акс лозим аст, вале ≈ 63 КБ вазн дорад.
 * Барои ҳамин он бо саҳифа намеояд: вақте лозим мешавад, як бор бор мешавад.
 */
const load = once(() => import("./browser"));

export const createClient = async () => (await load()).createClient();

/** Пешакӣ: одам ба навиштан сар кард, то пахши тугма файл омода мешавад */
export const warmClient = () => { load().catch(() => { /* ҳангоми пахш боз кӯшиш мешавад */ }); };

type SignInError = { code?: string; status?: number };

/** Вуруд. `phone` — рақами тоза (normalizePhone). null — ворид шуд. */
export const signIn = (phone: string, password: string): Promise<SignInError | null> =>
  createClient()
    .then((sb) => sb.auth.signInWithPassword({ email: phoneToLoginEmail(phone), password }))
    .then((r) => r.error, () => ({ status: 0 }));

/** Ҷавоб наомад (интернет ё сервер). Ин хатои рақам ё парол нест. */
export const noAnswer = (e: SignInError) => !e.status || e.status >= 500;
