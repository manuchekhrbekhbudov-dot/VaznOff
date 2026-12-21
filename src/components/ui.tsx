/** Компонентҳои оддии интерфейс: тугмаҳои калон ва майдонҳо барои телефон. */
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

export function Button({
  variant = "primary", className, ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "danger" | "ghost" }) {
  return (
    <button
      {...props}
      className={cx(
        "inline-flex min-h-12 items-center justify-center rounded-2xl px-5 text-base font-semibold transition",
        !/(^|\s)w-/.test(className ?? "") && "w-full",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-50",
        variant === "primary" && "bg-brand text-white active:bg-brand-strong",
        variant === "secondary" && "bg-surface text-fg ring-1 ring-line-strong active:bg-muted",
        variant === "danger" && "bg-danger text-white active:bg-danger-strong",
        variant === "ghost" && "text-brand-ink underline-offset-4 hover:underline",
        className,
      )}
    />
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
  "block min-h-12 w-full rounded-xl border border-line-strong bg-surface px-4 text-base text-fg " +
  "placeholder:text-fg-subtle focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30";

export function Input({ invalid, className, ...props }: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  return <input {...props} aria-invalid={invalid || undefined} className={cx(inputCls, invalid && "border-danger", className)} />;
}

export function Select({ invalid, className, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }) {
  return <select {...props} aria-invalid={invalid || undefined} className={cx(inputCls, "pr-8", invalid && "border-danger", className)} />;
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={cx(inputCls, "min-h-24 py-3", className)} />;
}

/** Телефон: +992 собит, 9 рақам */
export function PhoneInput({ invalid, ...props }: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  return (
    <div className={cx("flex min-h-12 items-center rounded-xl border bg-surface focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/30",
      invalid ? "border-danger" : "border-line-strong")}>
      <span className="pl-4 pr-2 text-base font-medium text-fg-subtle">+992</span>
      <input
        {...props}
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        placeholder="50 444 01 01"
        maxLength={14}
        aria-invalid={invalid || undefined}
        className="min-h-12 w-full rounded-r-xl bg-transparent pr-4 text-base outline-none"
      />
    </div>
  );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cx("rounded-3xl bg-surface p-5 shadow-sm ring-1 ring-line", className)}>{children}</section>;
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
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cx("rounded-2xl p-4 text-sm ring-1", cls)}>
      {title && <p className="font-bold">{title}</p>}
      {children && <div className={title ? "mt-1" : ""}>{children}</div>}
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
            "min-h-12 rounded-xl border py-2 text-center text-sm font-semibold transition",
            columns === 7 ? "px-0 whitespace-nowrap" : "px-2",
            "focus-visible:outline-2 focus-visible:outline-brand",
            selected(o.value)
              ? "border-brand bg-brand-soft text-brand-ink ring-1 ring-brand"
              : "border-line-strong bg-surface text-fg",
          )}
        >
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
