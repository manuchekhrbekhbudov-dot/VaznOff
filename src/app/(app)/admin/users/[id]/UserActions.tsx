"use client";

import { useRef, useState } from "react";
import { adminResetPassword, adminSetBlocked } from "@/app/actions/admin";
import { Alert, Button, buttonClass } from "@/components/ui";
import { Msg, useAction } from "@/components/useAction";
import { IconKey, IconLock } from "@/components/icons";

export function UserActions({ id, name, phone, blocked }: { id: string; name: string; phone: string; blocked: boolean }) {
  const a = useAction();
  const [password, setPassword] = useState<string | null>(null);
  const box = useRef<HTMLDialogElement>(null);
  const reset = () => a.run(async () => {
    const r = await adminResetPassword(phone);
    setPassword(r.ok ? r.data?.password ?? null : null);
    return r;
  });
  const block = (on: boolean) => { setPassword(null); a.run(() => adminSetBlocked(id, on), () => box.current?.close()); };

  return (
    <section aria-label="Амалҳо" className="grid gap-2.5">
      {password ? (
        <Alert tone="success" title="Пароли нав. Онро ба корбар гӯед">
          <p className="py-1 text-2xl font-bold tracking-wider" translate="no">{password}</p>
          <p>Ӯ паролро баъд дар «Профил» иваз карда метавонад.</p>
        </Alert>
      ) : <Msg m={a.msg} />}
      <Button variant="secondary" loading={a.pending} onClick={reset}><IconKey size={20} /> Пароли нав додан</Button>
      {blocked
        ? <Button loading={a.pending} onClick={() => block(false)}>Аккаунтро кушодан</Button>
        : <Button variant="ghost" className="!text-danger-ink" onClick={() => box.current?.showModal()}><IconLock size={20} /> Аккаунтро бастан</Button>}
      <dialog ref={box} aria-labelledby="bl-h" className="sheet" onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
        <div className="sheet-body">
          <h2 id="bl-h" className="page-title">Аккаунтро мебандед?</h2>
          <p><b translate="no">{name}</b> аз сайт мебарояд ва дигар ворид шуда наметавонад. Маълумоташ нест намешавад: ҳар вақт кушода метавонед.</p>
          <div className="grid gap-2">
            <Button variant="danger" loading={a.pending} onClick={() => block(true)}>Ҳа, бастан</Button>
            <button type="button" className={buttonClass("secondary")} onClick={() => box.current?.close()}>Не, баргаштан</button>
          </div>
        </div>
      </dialog>
    </section>
  );
}
