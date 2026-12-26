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
    // «Ду қисм»: тамға алоҳида, ном дар капсулаи сафед (дар ҳарду режим).
    // Худи тамға ва рангҳои логотип (#0F172A + #16A34A) тағйир намеёбанд.
    <span className="inline-flex items-center gap-1.5 max-[399px]:gap-1" aria-label="VaznOff">
      <span className="logo-mark flex"><LogoMark size={size} /></span>
      <span className="rounded-full bg-white px-3 py-1 text-xl font-extrabold tracking-tight shadow-[0_2px_8px_-2px_rgb(16_28_21/0.28)] max-[399px]:px-2 max-[359px]:px-1.5 max-[359px]:text-lg">
        <span className="text-[#0F172A]">Vazn</span>
        <span className="text-[#16A34A]">Off</span>
      </span>
    </span>
  );
}
