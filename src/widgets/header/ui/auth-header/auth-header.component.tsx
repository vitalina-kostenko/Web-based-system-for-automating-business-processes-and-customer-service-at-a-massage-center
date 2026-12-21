import Link from "next/link";
import { ThemeToggleComponent } from "@/features/toggle-theme/ui/theme-toggle";
import { Logo } from "@/shared/ui";
import { LanguageSwitcherComponent } from "@/shared/i18n/language-switcher";

// component
const AuthHeaderComponent = () => {
  // return
  return (
    <header className="flex w-full flex-col items-center gap-6">
      <div className="absolute right-4 top-4 flex items-center gap-2">
        <LanguageSwitcherComponent />
        <ThemeToggleComponent />
      </div>
      <Link href="/">
        <Logo />
      </Link>
    </header>
  );
};

export default AuthHeaderComponent;
