import type { ReactNode } from "react";
import { ClerkProvider } from "@clerk/nextjs";
import { ThemeProvider } from "next-themes";
import { Toaster } from "@/shared/ui";
import { SITE_CONFIG } from "@/shared/constants/site.constants";

// interface
interface IProps { children: ReactNode }

// component
function ProvidersComponent({ children }: IProps) {
  const content = (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      {children}
      <Toaster />
    </ThemeProvider>
  );
  // return
  return SITE_CONFIG.isClerkEnabled ? <ClerkProvider>{content}</ClerkProvider> : content;
}

export default ProvidersComponent;
