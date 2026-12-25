/**
 * Саҳифаи нав аз кадом тараф меояд. Дар менюи поён: аз рӯи ҷои тугмаҳо. Ба дарун (хӯрок → чат) аз рост, ба қафо аз чап.
 * tabs — суроғаҳои меню бо тартиб (меҳмон меню надорад).
 */
export type Side = "left" | "right";

export function navSide(from: string, to: string, tabs: readonly string[]): Side {
  const a = tabs.indexOf(from), b = tabs.indexOf(to);
  if (a >= 0 && b >= 0) return b < a ? "left" : "right";
  if (b >= 0 || to === "/" || from.startsWith(`${to}/`)) return "left";
  return "right";
}

// Пахши охирин. Танҳо барои ҳамон суроға кор мекунад: баъди «ба қафо»-и браузер ё гузариши худкор саҳифа муқаррарӣ мебарояд
let last: { to: string; side: Side } | null = null;
export const rememberSide = (to: string, side: Side) => { last = { to, side }; };
export const forgetSide = () => { last = null; };
export const sideFor = (path: string): Side | undefined => (last?.to === path ? last.side : undefined);
