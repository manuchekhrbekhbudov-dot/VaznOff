import { Button, buttonClass } from "@/components/ui";
import { IconLock, IconTelegram } from "@/components/icons";
import { logout } from "@/app/actions/account";
import { botUsername } from "@/lib/telegram";

export const metadata = { title: "Аккаунт баста шуд" };

export default function BlockedPage() {
  return (
    <div className="space-y-6">
      <span className="icon-tile !h-14 !w-14 !bg-danger-soft !text-danger-ink"><IconLock size={30} /></span>
      <div>
        <h1 className="page-title">Аккаунт баста шуд</h1>
        <p className="mt-2 text-fg-muted">Агар ин хато бошад, ба админ нависед. Маълумоти шумо нест нашудааст.</p>
      </div>
      <div className="grid gap-2">
        <a href={`https://t.me/${botUsername()}?start=admin`} target="_blank" rel="noopener noreferrer" className={buttonClass("primary")}><IconTelegram size={20} /> Ба админ навиштан</a>
        <form action={logout}><Button variant="secondary" type="submit">Баромадан</Button></form>
      </div>
    </div>
  );
}
