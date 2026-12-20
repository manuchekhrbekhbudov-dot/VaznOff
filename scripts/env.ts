/** Танзимоти скриптҳо аз environment variables (ҳеҷ калид дар код нест). */
export function requireEnv(name: string): string {
  const v = process.env[name];
  if (!v) {
    console.error(`Танзими ${name} вуҷуд надорад. Онро дар .env.local ё муҳит гузоред.`);
    process.exit(1);
  }
  return v;
}

export function isLocalUrl(url: string): boolean {
  return /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?/.test(url);
}
