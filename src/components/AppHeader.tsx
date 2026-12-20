import Link from "next/link";
import { Logo } from "./Logo";
import { getCurrentUser, homePathFor } from "@/lib/auth";

export async function AppHeader() {
  const user = await getCurrentUser();
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-xl items-center justify-between px-4">
        <Link href={user ? homePathFor(user.role) : "/"} className="rounded-lg focus-visible:outline-2 focus-visible:outline-green-600">
          <Logo size={32} />
        </Link>
        <nav className="flex items-center gap-1 text-sm font-semibold">
          {user ? (
            <>
              <Link href={homePathFor(user.role)} className="rounded-xl px-3 py-2 text-slate-700 hover:bg-slate-100">Асосӣ</Link>
              <Link href="/profile" className="rounded-xl px-3 py-2 text-slate-700 hover:bg-slate-100">Профил</Link>
            </>
          ) : (
            <>
              <Link href="/login" className="rounded-xl px-3 py-2 text-slate-700 hover:bg-slate-100">Ворид</Link>
              <Link href="/signup" className="rounded-xl bg-green-600 px-3 py-2 text-white hover:bg-green-700">Сабти ном</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
