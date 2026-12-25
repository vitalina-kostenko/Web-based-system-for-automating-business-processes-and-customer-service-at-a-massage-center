import type { Metadata, Viewport } from "next";
import { Lora, Manrope } from "next/font/google";
import type { ReactNode, FC } from "react";
import ProvidersComponent, { } from "@/app/providers/providers.component";
import { I18nProviderComponent } from "@/shared/i18n/i18n-provider";
import { getLocale, getT } from "@/shared/i18n/get-t.server";
import { siteUrl } from "@/shared/services/seo/site-url.util";
import "@/app/styles/globals.css";

const body = Manrope({ variable: "--font-body", subsets: ["latin", "cyrillic"] });
const heading = Lora({ variable: "--font-heading", subsets: ["latin", "cyrillic"] });

export const viewport: Viewport = { themeColor: "#2f6f5e" };

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();

  return {
    metadataBase: new URL(siteUrl()),
    applicationName: "Calma",
    formatDetection: { telephone: false },
    title: { default: t("Calma - massage centre"), template: "%s · Calma" },
    description: t("Online booking and management for a massage centre"),
    appleWebApp: { capable: true, title: "Calma", statusBarStyle: "default" },
  };
}

// interface
interface IProps {
  children: ReactNode;
}

// page
const RootLayout: FC<Readonly<IProps>> = async (props) => {
  const { children } = props;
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
};

export default RootLayout;
