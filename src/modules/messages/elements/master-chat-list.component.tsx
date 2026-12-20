import Link from "next/link";
import { Lock } from "lucide-react";
import type { getMasterChatOptions } from "@/entities/chat";
import { OpenChatButtonComponent } from "@/features/chat";
import { getT } from "@/shared/i18n/get-t.server";
import { Card } from "@/shared/ui";
import { EmptyStateComponent } from "@/shared/components";

// interface
interface IProps { masters: Awaited<ReturnType<typeof getMasterChatOptions>> }

// component
async function MasterChatListComponent({ masters }: IProps) {
  const t = await getT();
  // return
  return (
    <section className="space-y-3">
      <h2 className="font-semibold">{t("Мої майстри")}</h2>
      {masters.length === 0 && (
        <EmptyStateComponent>
          {t("Чат з майстром з'явиться після першого візиту. Почніть із")}{" "}
          <Link href="/dashboard/onboarding" className="text-brand">
            {t("підбору масажу")}
          </Link>
          .
        </EmptyStateComponent>
      )}
      {masters.map((m) => (
        <Card className="flex flex-col gap-3 sm:flex-row sm:items-center" key={m.masterId}>
          <img src={`/api/masters/${m.masterId}/photo`} alt="" className="size-14 shrink-0 rounded-2xl object-cover" loading="lazy" />
          <span className="flex-1">
            <span className="block font-medium">{t(m.masterName)}</span>
            <span className="block text-xs text-muted">
              {m.access.allowed
                ? m.access.reason === "package"
                  ? t("Доступ відкрито пакетом")
                  : t("Доступ після консультації")
                : t("Індивідуальні поради між сеансами: після консультації з майстром або з пакетом")}
            </span>
          </span>
          {m.access.allowed ? (
            <OpenChatButtonComponent target={{ kind: "master", masterId: m.masterId }} />
          ) : (
            <Link href="/dashboard/packages" className="btn-outline">
              <Lock className="size-4" /> {t("Відкрити доступ")}
            </Link>
          )}
        </Card>
      ))}
    </section>
  );
}

export default MasterChatListComponent;
