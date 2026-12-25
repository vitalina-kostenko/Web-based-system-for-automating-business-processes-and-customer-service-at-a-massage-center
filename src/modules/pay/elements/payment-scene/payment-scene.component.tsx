import type { FC } from "react";
import { LEAVES, RIPPLES } from "@/modules/pay/elements/payment-scene/payment-scene.constants";
import { cn } from "@/shared/utils/cn.util";

// interface
interface IProps { success: boolean; title: string; text: string }

// component
const PaymentSceneComponent: FC<Readonly<IProps>> = (props) => {
  const { success, title, text } = props;

  // return
  return (
    <section
      role="status"
      className={cn("flex flex-col items-center overflow-hidden rounded-[1.75rem] px-6 pt-4 pb-9 text-center text-white", success ? "bg-[#1d4a3e]" : "bg-[#6b2f45]")}
    >
      <svg viewBox="0 0 360 250" className="w-full max-w-md" aria-hidden>
        {success &&
          RIPPLES.map((index) => (
            <ellipse key={index} cx="180" cy="212" rx="90" ry="17" fill="none" stroke="#fff" strokeWidth="2" className="pay-ripple" style={{ animationDelay: `${0.95 + index * 0.35}s` }} />
          ))}

        <ellipse cx="180" cy="206" rx="78" ry="21" fill="#fff" className="pay-stone" style={{ animationDelay: "0.1s" }} />
        <ellipse cx="180" cy="168" rx="58" ry="18" fill="#fff" fillOpacity="0.85" className="pay-stone" style={{ animationDelay: "0.35s" }} />

        {success ? (
          <>
            <ellipse cx="180" cy="135" rx="39" ry="15" fill="#fff" fillOpacity="0.7" className="pay-stone" style={{ animationDelay: "0.6s" }} />

            {LEAVES.map((leaf) => (
              <g key={leaf.x} transform={`translate(${leaf.x} ${leaf.y}) rotate(${leaf.turn})`}>
                <path d="M0 0 Q12 -11 32 0 Q12 11 0 0 Z" fill="#8fd3b6" className="pay-leaf" style={{ animationDelay: `${leaf.delay}s` }} />
              </g>
            ))}

            <g className="pay-check">
              <circle cx="180" cy="76" r="34" fill="#f2c9a5" />
              <path d="M164 77 L176 89 L198 65" pathLength="1" fill="none" stroke="#1d4a3e" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" className="pay-tick" />
            </g>
          </>
        ) : (
          <ellipse cx="180" cy="135" rx="39" ry="15" fill="#fff" fillOpacity="0.7" className="pay-stone-off" />
        )}
      </svg>

      <p className="pay-text font-display text-3xl font-semibold sm:text-4xl">{title}</p>
      <p className="pay-text mt-2 text-white/80">{text}</p>
    </section>
  );
};

export default PaymentSceneComponent;
