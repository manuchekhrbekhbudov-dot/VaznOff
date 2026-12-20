/** Логотипи VaznOff: тамға + номи «VaznOff». Дар болои ҳамаи саҳифаҳо нишон дода мешавад. */
export function LogoMark({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="16" fill="#16A34A" />
      <g fill="#FFFFFF">
        <rect x="9" y="15" width="6" height="18" rx="2" />
        <rect x="16" y="18.5" width="4.5" height="11" rx="1.5" />
        <rect x="20" y="22.5" width="24" height="3" rx="1.5" />
        <rect x="43.5" y="18.5" width="4.5" height="11" rx="1.5" />
        <rect x="49" y="15" width="6" height="18" rx="2" />
      </g>
      <path d="M21 39 L32 50 L43 39" stroke="#FFFFFF" strokeWidth="5.5" fill="none"
        strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ size = 36 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2" aria-label="VaznOff">
      <LogoMark size={size} />
      <span className="text-xl font-extrabold tracking-tight">
        <span className="text-slate-900">Vazn</span>
        <span className="text-green-600">Off</span>
      </span>
    </span>
  );
}
