import type { ReactNode } from "react";
import { ClerkProvider } from "@clerk/nextjs";
import { ThemeProvider } from "next-themes";
import { Toaster } from "@/shared/ui";
import { siteConfig } from "@/shared/constants/site.constants";

// component
export function Providers({ children }: { children: ReactNode }) {
  const content = (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      {children}
      <Toaster />
    </ThemeProvider>
  );
  // return
  return siteConfig.isClerkEnabled ? <ClerkProvider>{content}</ClerkProvider> : content;
}
