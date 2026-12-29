import type { Metadata } from "next";
import "katex/dist/katex.min.css";
import "@fontsource-variable/golos-text";
import "./globals.css";
import { currentGuest } from "@/lib/guest";
import { Shell } from "@/components/shell";

export const metadata: Metadata = {
  title: "Открытый банк — подготовка к ЕГЭ",
  description: "Настраивайте тренировки по предметам ЕГЭ и следите за прогрессом.",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const guest = await currentGuest();
  return (
    <html lang="ru">
      <body><Shell guest={Boolean(guest)}>{children}</Shell></body>
    </html>
  );
}
