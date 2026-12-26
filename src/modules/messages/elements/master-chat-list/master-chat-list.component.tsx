import type { FC } from "react";
import Link from "next/link";
import { Lock } from "lucide-react";
import type { getMasterChatOptions } from "@/entities/chat";
import { OpenChatButtonComponent } from "@/modules/messages/elements/open-chat-button";
import { getT } from "@/shared/i18n/get-t.server";
import { Card } from "@/shared/ui";
import { EmptyStateComponent } from "@/shared/components/empty-state";

// interface
interface IProps { masters: Awaited<ReturnType<typeof getMasterChatOptions>> }

// component
const MasterChatListComponent: FC<Readonly<IProps>> = async (props) => {
  const { masters } = props;
  const t = await getT();

  // return
  return (
    <section className="space-y-3">
      <h2 className="font-semibold">{t("My masters")}</h2>
      {masters.length === 0 && (
        <EmptyStateComponent>
          {t("Chat with a master will appear after your first visit. Start with the")}{" "}
          <Link href="/dashboard/onboarding" className="text-brand underline underline-offset-2">
            {t("massage quiz")}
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
                  ? t("Access granted by a package")
                  : t("Access after a consultation")
                : t("Personal advice between sessions: after a consultation with a master or with a package")}
            </span>
          </span>
          {m.access.allowed ? (
            <OpenChatButtonComponent target={{ kind: "master", masterId: m.masterId }} />
          ) : (
            <Link href="/dashboard/packages" className="btn-outline">
              <Lock className="size-4" /> {t("Get access")}
            </Link>
          )}
        </Card>
      ))}
    </section>
  );
};

export default MasterChatListComponent;
