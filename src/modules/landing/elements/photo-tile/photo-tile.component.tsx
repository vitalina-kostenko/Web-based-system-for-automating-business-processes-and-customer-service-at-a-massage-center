"use client";

import { useState, type FC } from "react";
import { Flower2 } from "lucide-react";
import { cn } from "@/shared/utils/cn.util";
import { useT } from "@/shared/i18n";

// interface
interface IProps {
  name: string;
  alt: string;
  className?: string;
  priority?: boolean;
}

// component
const PhotoTileComponent: FC<Readonly<IProps>> = (props) => {
  const { name, alt, className, priority } = props;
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
};

export default PhotoTileComponent;
