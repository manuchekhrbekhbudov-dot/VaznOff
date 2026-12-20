import { redirect } from "next/navigation";
import { homePathFor, requireUser } from "@/lib/auth";

/** Пас аз вуруд: ҳар нақш ба саҳифаи худ */
export default async function AppRouterPage() {
  const user = await requireUser();
  redirect(homePathFor(user.role));
}
