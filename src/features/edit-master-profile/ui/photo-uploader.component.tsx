"use client";

import { useState } from "react";
import { Camera, Loader2, Trash2 } from "lucide-react";
import { cn } from "@/shared/utils/cn.util";
import { useT } from "@/shared/i18n";

// interface
interface IProps {
  src: string;
  name: string;
  hasPhoto: boolean;
  pending: boolean;
  onFile: (file: File | undefined) => void;
  onRemove: () => void;
}

// component
function PhotoUploaderComponent({ src, name, hasPhoto, pending, onFile, onRemove }: IProps) {
  const t = useT();
  const [dragging, setDragging] = useState(false);
  // return
  return (
    <div className="space-y-3">
      <label
        className={cn(
          "group relative mx-auto block size-44 cursor-pointer overflow-hidden rounded-full border-4 border-surface bg-soft shadow-md ring-2 transition",
          dragging ? "ring-brand" : "ring-border hover:ring-brand/60",
        )}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          onFile(e.dataTransfer.files?.[0]);
        }}
      >
        <img src={src} alt="" className="size-full object-cover" />
        <span
          className={cn(
            "absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/45 text-sm font-medium text-white transition",
            pending || dragging ? "opacity-100" : "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100",
          )}
        >
          {pending ? <Loader2 className="size-6 animate-spin" /> : <Camera className="size-6" />}
          {pending ? t("Завантажуємо…") : dragging ? t("Відпустіть тут") : hasPhoto ? t("Змінити фото") : t("Додати фото")}
        </span>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          aria-label={t("Завантажити фото: {name}", { name })}
          disabled={pending}
          onChange={(e) => {
            onFile(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </label>
      <div className="space-y-1 text-center">
        <p className="text-sm text-muted">{t("Натисніть на фото або перетягніть файл сюди")}</p>
        <p className="text-xs text-muted">{t("JPEG, PNG або WebP. Розмір зменшимо автоматично.")}</p>
      </div>
      {hasPhoto && (
        <button type="button" className="btn-ghost mx-auto h-9 px-3 text-sm text-danger hover:bg-danger/10" disabled={pending} onClick={onRemove}>
          <Trash2 className="size-4" /> {t("Прибрати фото")}</button>
      )}
    </div>
  );
}

export default PhotoUploaderComponent;
