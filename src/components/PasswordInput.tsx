"use client";
import { useState, type InputHTMLAttributes } from "react";
import { Input } from "@/components/ui";

/** Майдони парол бо тугмаи 👁: мизоҷ мебинад, ки чӣ навишт (дар телефон хато кардан осон аст) */
export function PasswordInput({ invalid, className, ...props }: Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & { invalid?: boolean }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input {...props} type={show ? "text" : "password"} invalid={invalid} autoCapitalize="none" autoCorrect="off" spellCheck={false}
        className={`pr-14 ${className ?? ""}`} />
      <button type="button" onClick={() => setShow((s) => !s)} aria-pressed={show}
        aria-label={show ? "Паролро пинҳон кардан" : "Паролро нишон додан"}
        className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-r-2xl text-fg-subtle transition hover:text-fg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/15">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
          <circle cx="12" cy="12" r="3" />
          {show && <path d="M4 4l16 16" />}
        </svg>
      </button>
    </div>
  );
}
