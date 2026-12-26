/**
 * Қоидаҳои шаклҳо бо zod ≈ 29 КБ вазн доранд ва танҳо ҳангоми пахши «Давом» ё «Нигоҳ доштан» лозиманд.
 * Барои ҳамин алоҳида бор мешаванд, як бор барои ҳама. Сервер ҳамон қоидаҳоро боз месанҷад.
 */
export type Checks = typeof import("./validation");
let mod: Promise<Checks> | undefined;
export const loadChecks = (): Promise<Checks> =>
  (mod ??= import("./validation").catch((e: unknown) => { mod = undefined; throw e; }));
