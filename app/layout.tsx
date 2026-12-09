import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "./globals.css";
import "./motion.css";

export const metadata: Metadata = {
  title: "BizModul — Весь бизнес. Одна система.",
  description:
    "BizModul — концепция единой цифровой платформы для управления бизнесом. Изучите интерактивную демонстрацию QR-учёта и будущие модули.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
