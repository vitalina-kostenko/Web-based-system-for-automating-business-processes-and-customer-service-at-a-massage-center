import type { ReactNode, FC } from "react";
import { ClerkProvider } from "@clerk/nextjs";
import { ThemeProvider } from "next-themes";
import { ConfirmDialog, Toaster } from "@/shared/ui";
import { SITE_CONFIG } from "@/shared/constants/site.constants";

// interface
interface IProps { children: ReactNode }

// component
const ProvidersComponent: FC<Readonly<IProps>> = (props) => {
  const { children } = props;

  const content = (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      {children}
      <Toaster />
      <ConfirmDialog />
    </ThemeProvider>
  );

  // return
  return SITE_CONFIG.isClerkEnabled ? <ClerkProvider>{content}</ClerkProvider> : content;
};

export default ProvidersComponent;
