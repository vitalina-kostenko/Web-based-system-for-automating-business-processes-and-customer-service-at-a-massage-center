import type { ReactNode } from "react";

// interface
type PageTitleProps = { children: ReactNode };

// component
export function PageTitle({ children }: PageTitleProps) {
  // return
  return <h1 className="page-title">{children}</h1>;
}
