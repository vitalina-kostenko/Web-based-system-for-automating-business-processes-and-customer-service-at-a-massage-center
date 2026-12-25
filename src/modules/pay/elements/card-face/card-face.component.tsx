import type { FC, ReactNode } from "react";
import { cn } from "@/shared/utils/cn.util";

// interface
interface IProps { tone: string; badge: string; children: ReactNode }

// component
const CardFaceComponent: FC<Readonly<IProps>> = (props) => {
  const { tone, badge, children } = props;

  // return
  return (
    <div className={cn("relative min-h-64 overflow-hidden rounded-[1.75rem] p-6 text-white transition-colors duration-500 sm:min-h-80 sm:p-8", tone)}>
      <svg viewBox="0 0 200 200" className="pointer-events-none absolute -right-10 -bottom-12 size-56 sm:size-72" aria-hidden>
        <ellipse cx="100" cy="152" rx="82" ry="29" fill="#fff" opacity=".1" />
        <ellipse cx="96" cy="98" rx="58" ry="24" fill="#fff" opacity=".1" />
        <ellipse cx="103" cy="54" rx="34" ry="18" fill="#fff" opacity=".1" />
      </svg>

      <div className="relative flex h-full min-h-52 flex-col justify-between gap-8 sm:min-h-64">
        <div className="flex items-center justify-between gap-3">
          <span className="font-display text-xl font-semibold">Calma</span>
          <span className="rounded-full border border-white/40 px-3 py-1 text-xs">{badge}</span>
        </div>

        {children}
      </div>
    </div>
  );
};

export default CardFaceComponent;
