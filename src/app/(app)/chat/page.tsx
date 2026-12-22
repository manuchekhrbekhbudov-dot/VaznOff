import { requireUser } from "@/lib/auth";
import { botUsername } from "@/lib/telegram";
import { BackLink } from "@/components/BackLink";
import { ChatView } from "./ChatView";

export const metadata = { title: "Савол диҳед" };

export default async function ChatPage() {
  const user = await requireUser(["client"]);
  return (
    <div className="chat-page">
      <BackLink href="/home">Имрӯз</BackLink>
      <header>
        <h1 className="page-title">Савол диҳед</h1>
        <p className="mt-1.5 text-fg-muted">Ҷавобҳо аз қоидаҳои санҷидашуда ва нақшаи худи шумо. Чат ба ҷои духтур нест.</p>
      </header>
      <ChatView userId={user.id} adminUrl={`https://t.me/${botUsername()}?start=admin`} />
    </div>
  );
}
