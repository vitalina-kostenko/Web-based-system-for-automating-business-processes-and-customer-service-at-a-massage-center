import type { FC } from "react";
import Image from "next/image";
import { cn } from "@/shared/utils/cn.util";
import { masterPhotoSrc } from "@/shared/utils/portrait.util";

// interface
interface IProps {
  master: { id: string; name: string; hasPhoto: boolean };
  alt: string;
  width: number;
  height: number;
  sizes?: string;
  isMain?: boolean;
  className?: string;
}

// component
const MasterPhotoComponent: FC<Readonly<IProps>> = (props) => {
  const { master, alt, width, height, sizes, isMain = false, className } = props;

  // return
  return (
    <Image
      src={masterPhotoSrc(master)}
      unoptimized={master.hasPhoto}
      alt={alt}
      width={width}
      height={height}
      sizes={sizes}
      preload={isMain}
      fetchPriority={isMain ? "high" : "auto"}
      className={cn("object-cover", className)}
    />
  );
};

export default MasterPhotoComponent;
