/** Компонентҳои оддии интерфейс: тугмаҳои калон ва майдонҳо барои телефон. */
import { formatPhoneInput } from "@/lib/phone";
import type { ButtonHTMLAttributes, CSSProperties, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

export type ButtonVariant = "primary" | "secondary" | "danger" | "ghost" | "white" | "glass";

/** Синфҳои тугма — барои <Link>-ҳое, ки мисли тугма менамоянд */
export function buttonClass(variant: ButtonVariant = "primary", className?: string, opts: { full?: boolean; small?: boolean; shine?: boolean } = {}) {
  const full = opts.full ?? !/(^|\s)w-/.test(className ?? "");
  return cx("btn", `btn-${variant}`, full && "w-full", opts.small && "btn-sm", opts.shine && "btn-shine", className);
}

export function Button({
  variant = "primary", className, loading, children, disabled, ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; loading?: boolean }) {
  return (
    <button
      {...props}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClass(variant, className)}
    >
      {loading && <span className="spinner" aria-hidden="true" />}
      {children}
    </button>
  );
}

export function Field({ label, hint, error, children, htmlFor }: {
  label: string; hint?: ReactNode; error?: string; children: ReactNode; htmlFor?: string;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-semibold text-fg">{label}</label>
      {children}
      {hint && !error && <p className="text-xs text-fg-subtle">{hint}</p>}
      {error && <p role="alert" className="text-sm font-medium text-danger-ink">{error}</p>}
    </div>
  );
}

const inputCls =
  "block min-h-12 w-full rounded-2xl border border-line-strong bg-surface px-4 text-base text-fg shadow-1 transition duration-200 ease-premium " +
  "placeholder:text-fg-subtle hover:border-brand-line focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15";

export function Input({ invalid, className, ...props }: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  return <input {...props} aria-invalid={invalid || undefined} className={cx(inputCls, invalid && "border-danger", className)} />;
}

export function Select({ invalid, className, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }) {
  return <select {...props} aria-invalid={invalid || undefined} className={cx(inputCls, "pr-8", invalid && "border-danger", className)} />;
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={cx(inputCls, "min-h-28 py-3", className)} />;
}

/** Телефон: +992 собит, 9 рақам */
export function PhoneInput({ invalid, onChange, ...props }: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  return (
    <div className={cx("flex min-h-12 items-center rounded-2xl border bg-surface shadow-1 transition duration-200 ease-premium hover:border-brand-line focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/15",
      invalid ? "border-danger" : "border-line-strong")}>
      <span className="mx-1.5 shrink-0 rounded-xl bg-muted px-2 py-1 text-sm font-bold text-fg-muted min-[380px]:mx-2 min-[380px]:px-2.5">+992</span>
      <input
        {...props}
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        placeholder="Рақами худро ворид кунед"
        pattern="[0-9 ]*"
        onChange={(e) => {
          // Ҳарф, аломат ва рақами 10-ум қабул намешавад; формат худкор: 90 123 45 67
          const f = formatPhoneInput(e.target.value);
          if (f !== e.target.value) e.target.value = f;
          onChange?.(e);
        }}
        aria-invalid={invalid || undefined}
        className="min-h-12 w-full min-w-0 rounded-r-2xl bg-transparent pr-3 text-base outline-none placeholder:text-fg-subtle max-[379px]:placeholder:text-[13px] max-[379px]:placeholder:tracking-tight"
      />
    </div>
  );
}

export function Card({ children, className, style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return <section className={cx("card p-5", className)} style={style}>{children}</section>;
}

export function Alert({ tone = "info", title, children }: {
  tone?: "info" | "warn" | "error" | "success"; title?: string; children?: ReactNode;
}) {
  const cls = {
    info: "bg-info-soft text-info-ink ring-info-line",
    warn: "bg-warn-soft text-warn-ink ring-warn-line",
    error: "bg-danger-soft text-danger-ink ring-danger-line",
    success: "bg-brand-soft text-brand-ink ring-brand-line",
  }[tone];
  const icon = {
    info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 7.5h.01" /></>,
    warn: <><path d="M12 3.5 21.5 20h-19z" /><path d="M12 10v4.5M12 17.2h.01" /></>,
    error: <><circle cx="12" cy="12" r="9" /><path d="m9 9 6 6M15 9l-6 6" /></>,
    success: <><circle cx="12" cy="12" r="9" /><path d="m8 12.5 2.8 2.8L16.5 9.5" /></>,
  }[tone];
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cx("rise-in flex gap-3 rounded-2xl p-4 text-sm ring-1", cls)}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="mt-px shrink-0">{icon}</svg>
      <div className="min-w-0 flex-1">
        {title && <p className="font-bold">{title}</p>}
        {children && <div className={title ? "mt-1" : ""}>{children}</div>}
      </div>
    </div>
  );
}

/** Интихоб аз байни якчанд вариант (тугмаҳои калон) */
export function Choice<T extends string | number>({ options, value, onChange, multiple, columns = 2, name }: {
  options: { value: T; label: ReactNode; sub?: ReactNode }[];
  value: T | T[] | null;
  onChange: (v: T) => void;
  multiple?: boolean;
  columns?: number;
  name: string;
}) {
  const selected = (v: T) => (Array.isArray(value) ? value.includes(v) : value === v);
  return (
    <div role={multiple ? "group" : "radiogroup"} aria-label={name}
      className={cx("grid", columns === 7 ? "gap-1.5" : "gap-2", columns === 2 && "grid-cols-2", columns === 3 && "grid-cols-3",
        columns === 4 && "grid-cols-4", columns === 7 && "grid-cols-7", columns === 1 && "grid-cols-1")}>
      {options.map((o) => (
        <button
          type="button"
          key={String(o.value)}
          role={multiple ? "checkbox" : "radio"}
          aria-checked={selected(o.value)}
          onClick={() => onChange(o.value)}
          className={cx(
            "relative min-h-12 rounded-2xl border py-2 text-center text-sm font-semibold transition duration-200 ease-premium active:scale-[0.97]",
            columns === 7 ? "px-0 whitespace-nowrap" : "px-2",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
            selected(o.value)
              ? "border-brand bg-brand-soft text-brand-ink shadow-[0_0_0_1px_var(--brand),0_8px_20px_-12px_rgb(22_163_74/0.8)]"
              : "border-line-strong bg-surface text-fg shadow-1 hover:border-brand-line",
          )}
        >
          {selected(o.value) && columns !== 7 && (
            <span aria-hidden="true" className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-brand text-white shadow-1 rise-in">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5 10 17.5 19 7" /></svg>
            </span>
          )}
          {o.label}
          {o.sub && <span className="mt-0.5 block text-xs font-normal text-fg-subtle">{o.sub}</span>}
        </button>
      ))}
    </div>
  );
}

export function YesNo({ value, onChange, name }: { value: boolean | null; onChange: (v: boolean) => void; name: string }) {
  return (
    <Choice<string>
      name={name}
      options={[{ value: "yes", label: "Ҳа" }, { value: "no", label: "Не" }]}
      value={value === null ? null : value ? "yes" : "no"}
      onChange={(v) => onChange(v === "yes")}
    />
  );
}

/** Ҷойи холӣ ҳангоми бор шудан (shimmer) */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cx("skeleton rounded-sm", className)} />;
}
