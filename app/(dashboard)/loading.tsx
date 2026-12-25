import { getT } from "@/shared/i18n/get-t.server";

// page
const DashboardLoading = async () => {
  const t = await getT();

  // return
  return (
    <div className="mx-auto max-w-5xl space-y-4" aria-busy="true" aria-label={t("Loading…")}>
      <div className="h-8 w-56 animate-pulse rounded-xl bg-soft" />
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="h-28 animate-pulse rounded-2xl bg-soft" />
        <div className="h-28 animate-pulse rounded-2xl bg-soft" />
        <div className="h-28 animate-pulse rounded-2xl bg-soft" />
      </div>
      <div className="h-64 animate-pulse rounded-2xl bg-soft" />
    </div>
  );
};

export default DashboardLoading;
