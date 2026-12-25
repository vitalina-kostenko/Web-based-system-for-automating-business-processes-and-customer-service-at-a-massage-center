import type { ReactNode, FC } from "react";
import { ThemeProvider } from "next-themes";
import { ConfirmDialog, Toaster } from "@/shared/ui";

// interface
interface IProps { children: ReactNode }

// component
const ProvidersComponent: FC<Readonly<IProps>> = async (props) => {
  const { children } = props;

  const content = (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      {children}
      <Toaster />
      <ConfirmDialog />
    </ThemeProvider>
  );

  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) return content;
  const { ClerkProvider } = await import("@clerk/nextjs");

  // return
  return <ClerkProvider>{content}</ClerkProvider>;
};

export default ProvidersComponent;
