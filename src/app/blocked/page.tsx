import { Alert, Button } from "@/components/ui";
import { logout } from "@/app/actions/account";

export const metadata = { title: "Аккаунт баста шуд" };

export default function BlockedPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Аккаунт баста шуд</h1>
      <Alert tone="error" title="Аккаунти шумо баста шудааст">
        Барои маълумот ба админи VaznOff муроҷиат кунед.
      </Alert>
      <form action={logout}><Button variant="secondary" type="submit">Баромадан</Button></form>
    </div>
  );
}
