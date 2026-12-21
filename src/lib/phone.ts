/**
 * Рақами телефон — логини корбар. SMS истифода намешавад:
 * дар дохили Supabase рақам ба «email»-и дохилӣ табдил меёбад (992XXXXXXXXX@phone.vaznoff.local).
 * Ин домен дар триггери handle_new_user ҳам санҷида мешавад.
 */
export const LOGIN_EMAIL_DOMAIN = "phone.vaznoff.local";

/** Рақамро ба шакли +992XXXXXXXXX меорад ё null бармегардонад. */
export function normalizePhone(input: string): string | null {
  const digits = input.replace(/\D/g, "");
  let local: string;
  if (digits.length === 12 && digits.startsWith("992")) local = digits.slice(3);
  else if (digits.length === 9) local = digits;
  else return null;
  return `+992${local}`;
}

export function phoneToLoginEmail(phone: string): string {
  const normalized = normalizePhone(phone);
  if (!normalized) throw new Error("Рақами телефон нодуруст аст");
  return `${normalized.slice(1)}@${LOGIN_EMAIL_DOMAIN}`;
}

/** +992 90 000 00 01 — барои нишон додан */
export function formatPhone(phone: string): string {
  const n = normalizePhone(phone);
  if (!n) return phone;
  const d = n.slice(4);
  return `+992 ${d.slice(0, 2)} ${d.slice(2, 5)} ${d.slice(5, 7)} ${d.slice(7)}`;
}

/**
 * Ҳангоми навиштан: танҳо рақамҳо, на зиёда аз 9, бо фосила «90 123 45 67».
 * Агар корбар «+992 …» ё «992…» гузорад (paste), 992 бурида мешавад.
 */
export function formatPhoneInput(raw: string): string {
  let d = raw.replace(/\D/g, "");
  if (d.length > 9 && d.startsWith("992")) d = d.slice(3);
  d = d.slice(0, 9);
  return [d.slice(0, 2), d.slice(2, 5), d.slice(5, 7), d.slice(7, 9)].filter(Boolean).join(" ");
}
