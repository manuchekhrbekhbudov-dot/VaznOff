/**
 * Хотираи худи сервер барои рӯйхатҳои умумӣ (машқҳо, хӯрокҳо). Вагарна ҳар саҳифа садҳо КБ-ро аз нав
 * мегирифт ва ҳадди ройгони база ва Vercel зуд тамом мешуд. Танҳо барои чизе, ки ба ҳама якхела аст:
 * маълумоти корбаронро ин ҷо мондан мумкин нест.
 */
type Box = { at: number; value: Promise<unknown> | null };
const g = globalThis as typeof globalThis & { __vzMemo?: Set<Box> };
/** globalThis: саҳифа ва амали сервер метавонанд нусхаҳои гуногуни ин модул бошанд */
const boxes = (g.__vzMemo ??= new Set());

/** Ин объектҳоро ҳамаи дархостҳо якҷоя мехонанд: агар ягон код онро иваз карданӣ шавад, дарҳол хато медиҳад */
function freeze<T>(x: T): T {
  if (x && typeof x === "object" && !Object.isFrozen(x)) {
    Object.freeze(x);
    for (const v of Object.values(x)) freeze(v);
  }
  return x;
}

export function inMemory<T>(load: () => Promise<T>, ttlMs = 5 * 60_000): () => Promise<T> {
  const box: Box = { at: 0, value: null };
  boxes.add(box);
  return () => {
    if (box.value && Date.now() - box.at < ttlMs) return box.value as Promise<T>;
    const value = load().then(freeze);
    box.at = Date.now();
    box.value = value;
    // хато дар хотира намемонад: дархости навбатӣ аз нав мехонад
    value.catch(() => { if (box.value === value) box.value = null; });
    return value;
  };
}

/** Админ чизеро иваз кард: дархости навбатӣ аз нав мехонад */
export function forgetMemory(): void {
  for (const b of boxes) b.value = null;
}
