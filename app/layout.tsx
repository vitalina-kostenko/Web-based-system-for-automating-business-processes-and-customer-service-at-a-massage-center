import type { Metadata } from "next";
import { Lora, Manrope } from "next/font/google";
import type { ReactNode } from "react";
import ProvidersComponent, { } from "@/app/providers/providers.component";
import { I18nProviderComponent } from "@/shared/i18n";
import { getLocale, getT } from "@/shared/i18n/get-t.server";
import "@/app/styles/globals.css";

const body = Manrope({ variable: "--font-body", subsets: ["latin", "cyrillic"] });
const heading = Lora({ variable: "--font-heading", subsets: ["latin", "cyrillic"] });

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t("Calma - масажний центр"),
    description: t("Онлайн-запис та керування масажним центром"),
  };
}

// interface
interface IProps {
  children: ReactNode;
}

// page
export default async function RootLayout({ children }: IProps) {
  const locale = await getLocale();
  return (
    <html lang={locale} suppressHydrationWarning className={`${body.variable} ${heading.variable}`}>
      <body className="flex min-h-dvh flex-col">
        <I18nProviderComponent locale={locale}>
          <ProvidersComponent>{children}</ProvidersComponent>
        </I18nProviderComponent>
      </body>
    </html>
  );
}
