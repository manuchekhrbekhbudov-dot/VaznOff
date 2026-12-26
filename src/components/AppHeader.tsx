import Link from "@/components/AppLink";
import { Logo } from "./Logo";
import { getCurrentUser, homePathFor, type CurrentUser } from "@/lib/auth";
import { HeaderShell, DesktopNav } from "./HeaderShell";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { ThemeToggle } from "./ThemeToggle";
import { GuestLinks } from "./GuestLinks";

function HeaderBar({ user, guest = !user }: { user: CurrentUser | null; guest?: boolean }) {
  return (
    <HeaderShell>
      <Link href={user ? homePathFor(user.role) : "/"} aria-label="VaznOff"
        className="flex min-h-11 shrink-0 items-center rounded-sm active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
        <span className="flex origin-left transition-transform duration-300 ease-premium group-data-[scrolled]/header:scale-90"><Logo size={32} /></span>
      </Link>
      {user?.status === "active" && <DesktopNav role={user.role} />}
      <div className="ml-auto flex items-center gap-0.5 max-[359px]:gap-0">
        <LanguageSwitcher />
        <ThemeToggle />
        {guest && <GuestLinks />}
      </div>
    </HeaderShell>
  );
}

/** Сарлавҳа барои саҳифаҳои динамикӣ (корбари воридшуда). База ҷавоб надиҳад, «Ворид шудан» нишон дода намешавад: одам набаромадааст */
export async function AppHeader() {
  const [user, guest] = await getCurrentUser().then((u) => [u, !u] as const, () => [null, false] as const);
  return <HeaderBar user={user} guest={guest} />;
}

/** Сарлавҳа барои саҳифаҳои статикӣ (меҳмон) — бе дархост ба сервер */
export function PublicHeader() {
  return <HeaderBar user={null} />;
}
