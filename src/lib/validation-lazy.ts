import { once } from "./net";

/**
 * Қоидаҳои шаклҳо бо zod ≈ 29 КБ вазн доранд ва танҳо ҳангоми пахши «Давом» ё «Нигоҳ доштан» лозиманд.
 * Барои ҳамин алоҳида бор мешаванд, як бор барои ҳама. Сервер ҳамон қоидаҳоро боз месанҷад.
 */
export type Checks = typeof import("./validation");
export const loadChecks = once((): Promise<Checks> => import("./validation"));
