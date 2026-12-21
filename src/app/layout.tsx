import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { AppHeader } from "@/components/AppHeader";
import { RegisterServiceWorker } from "@/components/RegisterServiceWorker";
import "./globals.css";

// cyrillic-ext ҳарфҳои тоҷикӣ (ғ ӣ қ ӯ ҳ ҷ)-ро дар бар мегирад
const inter = Inter({
  variable: "--font-inter",
  subsets: ["cyrillic", "cyrillic-ext", "latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "VaznOff", template: "%s · VaznOff" },
  description: "Кам кардани вазн бо машқ ва таоми дуруст — барои мардони Тоҷикистон",
  applicationName: "VaznOff",
  appleWebApp: { capable: true, title: "VaznOff", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#16A34A",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tg" className={`${inter.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-slate-50 text-slate-900">
        <AppHeader />
        <main className="mx-auto w-full max-w-xl flex-1 px-4 py-6">{children}</main>
        <RegisterServiceWorker />
      </body>
    </html>
  );
}
