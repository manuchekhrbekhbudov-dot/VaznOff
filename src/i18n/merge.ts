import type { Messages } from "./translate";

/** Луғати забонро болои тоҷикӣ мегузорад (калиди гумшуда → тоҷикӣ) */
export function mergeMessages(base: Messages, over: Messages): Messages {
  const out: Messages = { ...base };
  for (const [k, v] of Object.entries(over)) {
    const b = out[k];
    out[k] = typeof v === "object" && typeof b === "object" ? mergeMessages(b, v) : v;
  }
  return out;
}
