import Link from "next/link";
import { getSessionUser } from "@/shared/services/auth/session.service";
import { Logo, Card, PageTitle } from "@/shared/ui";
import { getT } from "@/shared/i18n/get-t.server";
import { PRIVACY_UPDATED, SECTIONS } from "@/modules/privacy/privacy.constants";

// module
const PrivacyModule = async () => {
  const t = await getT();
  const user = await getSessionUser();

  // return
  return (
    <main className="mx-auto max-w-3xl space-y-8 px-5 py-12">
      <Link href={user ? "/dashboard" : "/"} aria-label={user ? t("To the dashboard") : t("To the home page")}>
        <Logo />
      </Link>
      <div className="space-y-2">
        <PageTitle>{t("Privacy policy")}</PageTitle>
        <p className="text-sm text-muted">{t("Version dated")}{" "}{t(PRIVACY_UPDATED)}{t(". Personal data is processed in accordance with the Law of Ukraine \"On Personal Data Protection\".")}</p>
        <p className="rounded-xl bg-soft px-4 py-3 text-sm text-muted">
          {t("This is the basic policy of a student project. Before a real launch it must be reviewed by a lawyer and the controller's details (a legal entity or sole proprietor, address) must be added.")}</p>
      </div>
      <Card as="nav" className="space-y-1 text-sm" aria-label={t("Contents")}>
        <p className="font-medium">{t("Contents")}</p>
        <ol className="grid gap-1 sm:grid-cols-2">
          {SECTIONS.map((s) => (
            <li key={s.id}>
              <a href={`#${s.id}`} className="text-brand hover:underline">
                {t(s.title)}
              </a>
            </li>
          ))}
        </ol>
      </Card>
      {SECTIONS.map((section) => (
        <section key={section.id} id={section.id} className="scroll-mt-20 space-y-2">
          <h2 className="text-lg font-semibold">{t(section.title)}</h2>
          {section.paragraphs?.map((p) => (
            <p key={p} className="text-sm leading-relaxed">
              {t(p)}
            </p>
          ))}
          {section.items && (
            <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed">
              {section.items.map((item) => (
                <li key={item}>{t(item)}</li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </main>
  );
};

export default PrivacyModule;
