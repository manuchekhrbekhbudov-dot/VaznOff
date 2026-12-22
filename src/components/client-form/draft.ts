/**
 * Нусхаи муваққатии формаи сабти ном дар sessionStorage: пас аз refresh навиштаҳо
 * намеравад, вале бо пӯшидани варақа (tab) пок мешавад. Парол ҳеҷ гоҳ нигоҳ дошта намешавад.
 */
export function readDraft<T>(key: string): T | null {
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function writeDraft(key: string, value: unknown) {
  try { sessionStorage.setItem(key, JSON.stringify(value)); } catch { /* режими махфӣ ё пур */ }
}

export function clearDraft(key: string) {
  try { sessionStorage.removeItem(key); } catch { /* ҳеҷ */ }
}
