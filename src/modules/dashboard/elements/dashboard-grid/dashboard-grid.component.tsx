"use client";

import { useState, useTransition, type ReactNode, type FC } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Eye, EyeOff, GripVertical, Plus, RotateCcw, Settings2, X } from "lucide-react";
import { moveItem, toggleHidden, visibleOrder, type ILayout } from "@/entities/dashboard-layout/client";
import { cn } from "@/shared/utils/cn.util";
import { resetLayoutAction, saveLayoutAction } from "@/features/customize-dashboard/api/layout.actions";
import { useT } from "@/shared/i18n";

// interface
interface IItem { id: string; title: string; size: "full" | "half"; node: ReactNode }
interface IProps { items: IItem[]; layout: ILayout }

// component
const DashboardGridComponent: FC<Readonly<IProps>> = (props) => {
  const { items, layout: initial } = props;
  const t = useT();
  const router = useRouter();
  const [layout, setLayout] = useState(initial);
  const [editing, setEditing] = useState(false);
  const [dragging, setDragging] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const byId = new Map(items.map((i) => [i.id, i]));

  function persist(next: ILayout) {
    setLayout(next);
    setError("");

    startTransition(async () => {
      const result = await saveLayoutAction(next);

      if (!result.ok) {
        setError(result.error);
        setLayout(layout);
      }
    });
  }

  const shown = editing ? layout.order : visibleOrder(layout);
  const hiddenItems = layout.hidden.map((id) => byId.get(id)).filter(Boolean) as IItem[];

  // return
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-end gap-2">
        {editing && (
          <button
            className="btn-ghost text-sm"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                await resetLayoutAction();
                router.refresh();
                setEditing(false);
              })
            }
          >
            <RotateCcw className="size-4" /> {t("Reset")}</button>
        )}
        <button className={cn("text-sm", editing ? "btn-primary" : "btn-outline")} onClick={() => setEditing((v) => !v)}>
          <Settings2 className="size-4" /> {editing ? t("Done") : t("Customise overview")}
        </button>
      </div>
      {editing && (
        <p className="rounded-xl bg-soft px-4 py-3 text-sm text-muted">
          {t("Drag blocks by the handle, change their order with the arrows, hide what you do not need or bring back what is hidden. Changes are saved automatically.")}</p>
      )}
      {error && <p className="text-sm text-danger">{t(error)}</p>}

      <div className="grid grid-flow-dense grid-cols-1 items-stretch gap-4 lg:grid-cols-2">
        {shown.map((id, index) => {
          const item = byId.get(id);
          if (!item) return null;
          const hidden = layout.hidden.includes(id);

          return (
            <div
              key={id}
              className={cn(
                "relative min-w-0",
                item.size === "full" ? "lg:col-span-2" : "flex flex-col",
                editing && "rounded-2xl border-2 border-dashed border-border p-2",
                editing && dragging === id && "opacity-40",
                hidden && "opacity-50",
              )}
              draggable={editing}
              onDragStart={(e) => {
                setDragging(id);
                e.dataTransfer.effectAllowed = "move";
              }}
              onDragEnd={() => setDragging(null)}
              onDragOver={(e) => editing && e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (dragging && dragging !== id) persist({ ...layout, order: moveItem(layout.order, dragging, layout.order.indexOf(id)) });
                setDragging(null);
              }}
            >
              {editing && (
                <div className="mb-2 flex items-center gap-1 text-xs text-muted">
                  <GripVertical className="size-4 cursor-grab" aria-hidden />
                  <span className="flex-1 font-medium">{t(item.title)}</span>
                  <button className="btn-ghost p-1.5" aria-label={t("Up")} disabled={index === 0} onClick={() => persist({ ...layout, order: moveItem(layout.order, id, layout.order.indexOf(id) - 1) })}>
                    <ArrowUp className="size-4" />
                  </button>
                  <button className="btn-ghost p-1.5" aria-label={t("Down")} disabled={index === shown.length - 1} onClick={() => persist({ ...layout, order: moveItem(layout.order, id, layout.order.indexOf(id) + 1) })}>
                    <ArrowDown className="size-4" />
                  </button>
                  <button className="btn-ghost p-1.5" aria-label={hidden ? t("Show") : t("Hide")} onClick={() => persist(toggleHidden(layout, id))}>
                    {hidden ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
                  </button>
                </div>
              )}
              <div className={cn(item.size === "half" && "flex-1 [&>*]:h-full", editing && "pointer-events-none select-none")}>{item.node}</div>
            </div>
          );
        })}
      </div>

      {editing && hiddenItems.length === 0 && (
        <p className="flex items-center gap-2 text-sm text-muted">
          <X className="size-4" /> {t("Hidden blocks will appear here so you can bring them back.")}</p>
      )}
      {!editing && layout.hidden.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
          <span>{t("Hidden:")}</span>
          {hiddenItems.map((i) => (
            <button key={i.id} className="chip-link" onClick={() => persist(toggleHidden(layout, i.id))}>
              <Plus className="mr-1 inline size-3.5" />
              {t(i.title)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default DashboardGridComponent;
