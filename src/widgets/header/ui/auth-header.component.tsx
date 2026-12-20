import Link from "next/link";
import { ThemeToggle } from "@/features/toggle-theme";
import { Logo } from "@/shared/ui";
import { LanguageSwitcher } from "@/shared/i18n";

// component
export function AuthHeader() {
  // return
  return (
    <header className="flex w-full flex-col items-center gap-6">
      <div className="absolute right-4 top-4 flex items-center gap-2">
        <LanguageSwitcher />
        <ThemeToggle />
      </div>
      <Link href="/">
        <Logo />
      </Link>
    </header>
  );
}
