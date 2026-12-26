"use client";

import { useState, useTransition } from "react";
import { Alert, Button } from "@/components/ui";
import { IconTelegram } from "@/components/icons";
import { createTelegramLink } from "@/app/actions/account";
import { ask } from "@/lib/net";

/** Тугмаи «Пайваст кардан ба Telegram»: пайванди якдафъаина (15 дақиқа) мекушояд */
export function TelegramConnect({ linked }: { linked: boolean }) {
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (linked) return <Alert tone="success">Telegram пайваст аст. Ёдраскуниҳо ба Telegram меоянд.</Alert>;

  return (
    <div className="space-y-3">
      {!url ? (
        <Button disabled={pending} onClick={() => startTransition(async () => {
          setError(null);
          const r = await ask(createTelegramLink);
          if (r.ok && r.data?.url) {
            setUrl(r.data.url);
            window.open(r.data.url, "_blank", "noopener");
          } else if (!r.ok) setError(r.error);
        })}>
          <IconTelegram size={20} /> Пайваст кардан ба Telegram
        </Button>
      ) : (
        <Alert tone="info" title="Telegram кушода шуд">
          <p>Дар бот тугмаи <b>Start</b>-ро пахш кунед, баъд рақами телефонро бо тугмаи «Фиристодани рақам» фиристед.</p>
          <a href={url} target="_blank" rel="noopener" className="tap mt-1 font-semibold underline">Агар кушода нашуд, инро пахш кунед</a>
          <p className="mt-1 text-xs">Пайванд 15 дақиқа ва танҳо як бор кор мекунад.</p>
        </Alert>
      )}
      {error && <Alert tone="error">{error}</Alert>}
    </div>
  );
}
