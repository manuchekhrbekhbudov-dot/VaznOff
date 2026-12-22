import { renderStage } from "./model";
import { FIGURES } from "./poses";

/** Одамчаи саҳнаи саҳифаи аввал. Дар браузер танҳо ҳангоми иваз шудани машқ бор мешавад (import()). */
export const stageSvg = (slug: string, still = false) => renderStage(FIGURES[slug], still);
