"use client";

import { useState } from "react";
import { Flower2 } from "lucide-react";
import { cn } from "@/shared/utils/cn.util";
import { useT } from "@/shared/i18n";

// interface
type PhotoTileProps = {
  name: string;
  alt: string;
  className?: string;
  priority?: boolean;
};

// component
// Shows /public/photos/<name>; if the file is missing, a calm tinted placeholder keeps the layout intact.
export function PhotoTile({ name, alt, className, priority }: PhotoTileProps) {
  const t = useT();
  const [failed, setFailed] = useState(false);
  // return
  return (
    <div
      className={cn("relative overflow-hidden rounded-3xl bg-soft", className)}
    >
      {failed ? (
        <div
          className="absolute inset-0 flex items-center justify-center text-brand/40"
          role="img"
          aria-label={t(alt)}
        >
          <Flower2 className="size-14" />
        </div>
      ) : (
        <img
          src={`/photos/${name}`}
          alt={t(alt)}
          loading={priority ? "eager" : "lazy"}
          onError={() => setFailed(true)}
          className="absolute inset-0 size-full object-cover"
        />
      )}
    </div>
  );
}
