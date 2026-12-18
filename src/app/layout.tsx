import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ЕГЭ — тренажёр",
  description: "Платформа для подготовки к ЕГЭ",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
