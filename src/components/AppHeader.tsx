import Link from "next/link";
import { Logo } from "./Logo";
import { getCurrentUser, homePathFor } from "@/lib/auth";
import { getT } from "@/i18n/server";
import { HeaderShell, DesktopNav } from "./HeaderShell";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { ThemeToggle } from "./ThemeToggle";

export async function AppHeader() {
  const [user, t] = await Promise.all([getCurrentUser(), getT()]);
  return (
    <HeaderShell>
      <Link href={user ? homePathFor(user.role) : "/"} aria-label="VaznOff"
        className="shrink-0 origin-left rounded-sm transition-transform duration-300 ease-premium group-data-[scrolled]/header:scale-90 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
        <Logo size={32} />
      </Link>
      {user && <DesktopNav role={user.role} />}
      <div className="ml-auto flex items-center gap-0.5">
        <LanguageSwitcher />
        <ThemeToggle />
        {!user && (
          <>
            <Link href="/login" prefetch className="hidden h-11 items-center whitespace-nowrap rounded-full px-3 text-sm font-semibold text-fg-muted transition hover:bg-muted hover:text-fg sm:flex">
              {t("common.login")}
            </Link>
            <Link href="/signup" prefetch className="ml-1 hidden h-11 items-center whitespace-nowrap rounded-full bg-brand min-[420px]:flex px-4 text-sm font-semibold text-white shadow-1 transition duration-150 ease-premium hover:bg-brand-strong active:scale-[0.97]">
              {t("common.signup")}
            </Link>
          </>
        )}
      </div>
    </HeaderShell>
  );
}
