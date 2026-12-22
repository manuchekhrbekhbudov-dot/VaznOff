import { botUsername } from "@/lib/telegram";
import { ForgotForm } from "./ForgotForm";

export const metadata = { title: "Барқарор кардани парол" };

export default function ForgotPasswordPage() {
  return <ForgotForm adminUrl={`https://t.me/${botUsername()}?start=admin`} />;
}
