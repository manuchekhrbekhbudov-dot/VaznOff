import type { Locale } from "@/i18n/config";

/** Байрақҳо — SVG (emoji-и байрақ дар Windows намоиш дода намешавад) */
export function Flag({ locale, className }: { locale: Locale; className?: string }) {
  const common = { className, width: 22, height: 16, viewBox: "0 0 22 16", "aria-hidden": true as const };
  if (locale === "tg") {
    return (
      <svg {...common}>
        <clipPath id="f-tg"><rect width="22" height="16" rx="2.5" /></clipPath>
        <g clipPath="url(#f-tg)">
          <rect width="22" height="16" fill="#fff" />
          <rect width="22" height="4.6" fill="#CC0000" />
          <rect y="11.4" width="22" height="4.6" fill="#006600" />
          <path d="M9.6 9.1h2.8l-.3-1.1-.4.5-.3-.7-.3.7-.4-.5z" fill="#F8C300" />
          <g fill="#F8C300">
            {[[7.6,7.4],[8.2,6.3],[9.4,5.7],[11,5.5],[12.6,5.7],[13.8,6.3],[14.4,7.4]].map(([x, y]) => <circle key={x} cx={x} cy={y} r=".38" />)}
          </g>
        </g>
        <rect width="22" height="16" rx="2.5" fill="none" stroke="rgb(0 0 0 / .12)" />
      </svg>
    );
  }
  if (locale === "ru") {
    return (
      <svg {...common}>
        <clipPath id="f-ru"><rect width="22" height="16" rx="2.5" /></clipPath>
        <g clipPath="url(#f-ru)">
          <rect width="22" height="16" fill="#fff" />
          <rect y="5.33" width="22" height="5.34" fill="#0039A6" />
          <rect y="10.67" width="22" height="5.33" fill="#D52B1E" />
        </g>
        <rect width="22" height="16" rx="2.5" fill="none" stroke="rgb(0 0 0 / .12)" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <clipPath id="f-en"><rect width="22" height="16" rx="2.5" /></clipPath>
      <g clipPath="url(#f-en)">
        <rect width="22" height="16" fill="#012169" />
        <path d="M0 0l22 16M22 0L0 16" stroke="#fff" strokeWidth="3.2" />
        <path d="M0 0l22 16M22 0L0 16" stroke="#C8102E" strokeWidth="1.2" />
        <path d="M11 0v16M0 8h22" stroke="#fff" strokeWidth="5" />
        <path d="M11 0v16M0 8h22" stroke="#C8102E" strokeWidth="3" />
      </g>
      <rect width="22" height="16" rx="2.5" fill="none" stroke="rgb(0 0 0 / .12)" />
    </svg>
  );
}
