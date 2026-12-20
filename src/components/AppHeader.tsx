import Link from "next/link";
import { Logo } from "./Logo";

export function AppHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-xl items-center justify-between px-4">
        <Link href="/" className="rounded-lg focus-visible:outline-2 focus-visible:outline-green-600">
          <Logo size={32} />
        </Link>
      </div>
    </header>
  );
}
