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
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 disabled:opacity-50",
        variant === "primary" && "bg-green-600 text-white active:bg-green-700",
        variant === "secondary" && "bg-white text-slate-900 ring-1 ring-slate-300 active:bg-slate-100",
        variant === "danger" && "bg-red-600 text-white active:bg-red-700",
        variant === "ghost" && "text-green-700 underline-offset-4 hover:underline",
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
      <label htmlFor={htmlFor} className="block text-sm font-semibold text-slate-800">{label}</label>
      {children}
      {hint && !error && <p className="text-xs text-slate-500">{hint}</p>}
      {error && <p role="alert" className="text-sm font-medium text-red-600">{error}</p>}
    </div>
  );
}

const inputCls =
  "block min-h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-base text-slate-900 " +
  "placeholder:text-slate-400 focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-600/30";

export function Input({ invalid, className, ...props }: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  return <input {...props} aria-invalid={invalid || undefined} className={cx(inputCls, invalid && "border-red-500", className)} />;
}

export function Select({ invalid, className, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }) {
  return <select {...props} aria-invalid={invalid || undefined} className={cx(inputCls, "pr-8", invalid && "border-red-500", className)} />;
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={cx(inputCls, "min-h-24 py-3", className)} />;
}

/** Телефон: +992 собит, 9 рақам */
export function PhoneInput({ invalid, ...props }: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  return (
    <div className={cx("flex min-h-12 items-center rounded-xl border bg-white focus-within:border-green-600 focus-within:ring-2 focus-within:ring-green-600/30",
      invalid ? "border-red-500" : "border-slate-300")}>
      <span className="pl-4 pr-2 text-base font-medium text-slate-500">+992</span>
      <input
        {...props}
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        placeholder="90 123 45 67"
        maxLength={14}
        aria-invalid={invalid || undefined}
        className="min-h-12 w-full rounded-r-xl bg-transparent pr-4 text-base outline-none"
      />
    </div>
  );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cx("rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200", className)}>{children}</section>;
}

export function Alert({ tone = "info", title, children }: {
  tone?: "info" | "warn" | "error" | "success"; title?: string; children?: ReactNode;
}) {
  const cls = {
    info: "bg-sky-50 text-sky-900 ring-sky-200",
    warn: "bg-amber-50 text-amber-900 ring-amber-200",
    error: "bg-red-50 text-red-900 ring-red-200",
    success: "bg-green-50 text-green-900 ring-green-200",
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
      className={cx("grid gap-2", columns === 2 && "grid-cols-2", columns === 3 && "grid-cols-3",
        columns === 4 && "grid-cols-4", columns === 7 && "grid-cols-7", columns === 1 && "grid-cols-1")}>
      {options.map((o) => (
        <button
          type="button"
          key={String(o.value)}
          role={multiple ? "checkbox" : "radio"}
          aria-checked={selected(o.value)}
          onClick={() => onChange(o.value)}
          className={cx(
            "min-h-12 rounded-xl border px-2 py-2 text-center text-sm font-semibold transition",
            "focus-visible:outline-2 focus-visible:outline-green-600",
            selected(o.value)
              ? "border-green-600 bg-green-50 text-green-800 ring-1 ring-green-600"
              : "border-slate-300 bg-white text-slate-800",
          )}
        >
          {o.label}
          {o.sub && <span className="mt-0.5 block text-xs font-normal text-slate-500">{o.sub}</span>}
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
