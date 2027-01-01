import { Check, X } from "lucide-react";
import Media from "./Media";
import { CardKicker } from "./Blocks";

/**
 * One problem or one fix with the clip that shows it: a red cross or a green tick beside its
 * number, what it is in the heading face, one line on what that means, then the clip. Problems
 * and fixes share the numbers, so a reader can match each pair. In a row, the clips line up
 * along the bottom however long the text above them is.
 */
export default function ClipCard({
  kind,
  label,
  title,
  children,
  video,
  poster,
  alt,
  ratio,
  sound,
  className = "",
  narrow,
}: {
  kind: "problem" | "fix";
  /** "Problem 1", "Fix 1" */
  label: string;
  title: string;
  children: React.ReactNode;
  video: string;
  poster: string;
  alt: string;
  ratio: number;
  sound?: boolean;
  className?: string;
  /** A phone screen: kept to a phone's width when the card is wide */
  narrow?: boolean;
}) {
  const problem = kind === "problem";
  return (
    <article className={`cs-pair-card flex min-w-0 flex-col rounded-md p-[8px] ${className}`}>
      <div className="flex flex-col gap-[8px] px-[12px] pb-[20px] pt-[12px] md:px-[16px] md:pb-[24px] md:pt-[16px]">
        <div className="mb-[4px] flex items-center gap-[8px]">
          <span
            aria-hidden="true"
            className={`flex size-[24px] shrink-0 items-center justify-center rounded-full ${
              problem ? "bg-warning/[0.16] text-warning" : "bg-success/[0.16] text-success"
            }`}
          >
            {problem ? <X size={14} strokeWidth={3} /> : <Check size={14} strokeWidth={3} />}
          </span>
          <CardKicker>{label}</CardKicker>
        </div>
        <h3 className="m-0 text-balance font-heading text-h3 text-heading md:text-h3-md">{title}</h3>
        <p className="m-0 font-body text-body-md text-secondary md:text-lead-md">{children}</p>
      </div>
      <div className={`cs-pair-media relative mt-auto overflow-hidden rounded-sm ${narrow ? "mx-auto w-full max-w-[280px] md:max-w-none" : ""}`}>
        <Media video={video} poster={poster} label={alt} ratio={ratio} sound={sound} />
      </div>
    </article>
  );
}
