import { LoginForm } from "./LoginForm";

export const metadata = { title: "Ворид шудан" };

// Статикӣ: корбари воридшуда дар proxy ба /app фиристода мешавад
export default function LoginPage() {
  return <LoginForm />;
}
