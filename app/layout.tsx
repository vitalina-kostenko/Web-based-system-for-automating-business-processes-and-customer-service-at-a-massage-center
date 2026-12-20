import type { Metadata } from "next";
import { Lora, Manrope } from "next/font/google";
import type { ReactNode } from "react";
import { Providers } from "@/app/providers/providers.component";
import { I18nProvider } from "@/shared/i18n";
import { getLocale, getT } from "@/shared/i18n/get-t.server";
import "@/app/styles/globals.css";

const body = Manrope({ variable: "--font-body", subsets: ["latin", "cyrillic"] });
const heading = Lora({ variable: "--font-heading", subsets: ["latin", "cyrillic"] });

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t("Calma — масажний центр"),
    description: t("Онлайн-запис та керування масажним центром"),
  };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const locale = await getLocale();
  return (
    <html lang={locale} suppressHydrationWarning className={`${body.variable} ${heading.variable}`}>
      <body className="flex min-h-dvh flex-col">
        <I18nProvider locale={locale}>
          <Providers>{children}</Providers>
        </I18nProvider>
      </body>
    </html>
  );
}