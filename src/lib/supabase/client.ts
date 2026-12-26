"use client";

/**
 * Supabase дар браузер танҳо барои вуруд, парол ва бор кардани акс лозим аст, вале ≈ 63 КБ вазн дорад.
 * Барои ҳамин он бо саҳифа намеояд: вақте лозим мешавад, як бор бор мешавад.
 */
type Browser = typeof import("./browser");
let mod: Promise<Browser> | undefined;
const load = (): Promise<Browser> =>
  (mod ??= import("./browser").catch((e: unknown) => { mod = undefined; throw e; }));

export const createClient = async () => (await load()).createClient();

/** Пешакӣ: одам ба навиштан сар кард, то пахши тугма файл омода мешавад */
export const warmClient = () => { load().catch(() => { /* ҳангоми пахш боз кӯшиш мешавад */ }); };

/** Ҷавоб наомад (интернет ё сервер). Ин хатои рақам ё парол нест. */
export const noAnswer = (e: { status?: number }) => !e.status || e.status >= 500;
