import type { Metadata } from "next";
import { Lora, Manrope } from "next/font/google";
import type { ReactNode } from "react";
import { Providers } from "@/app/providers/providers.component";
import "@/app/styles/globals.css";

const body = Manrope({ variable: "--font-body", subsets: ["latin", "cyrillic"] });
const heading = Lora({ variable: "--font-heading", subsets: ["latin", "cyrillic"] });

export const metadata: Metadata = {
  title: "Calma — масажний центр",
  description: "Онлайн-запис та керування масажним центром",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="uk" suppressHydrationWarning className={`${body.variable} ${heading.variable}`}>
      <body className="flex min-h-dvh flex-col">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}