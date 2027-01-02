import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";

/**
 * The site's one call-to-action: a grape button with stepped pixel corners, after
 * the one on arccc.co. On hover it turns blackcurrant, the steps tighten from 6px to 4px and the
 * arrow moves on a little; pressing it dips it and sends pixels out from the pointer
 * (components/PixelPress; styles: .work-cta in globals.css). Every CTA uses it, so there is
 * only one button type.
 *
 * - `CtaPill` is just the button, for when the whole card around it is the link (that
 *   parent needs the `group` class, as the hover is driven from it).
 * - `Cta` is it as its own link (`href`, opening in a new tab when `external`) or
 *   button (`onClick` / `type="submit"`).
 *
 * The icon after the label says what the click does: → goes somewhere on this site (or
 * submits), ↗ opens another site in a new tab (`external`), and `icon` sets any other —
 * a lock for locked work, mail for NDA work, ↓ to carry on reading the page.
 *
 * `size="sm"` for CTAs inside cards and dialogs. `dark` for midnight surfaces: a white
 * button with midnight text, turning grape on hover. `off` greys it out (NDA work).
 * `secondary` is an outline (hairline, white inside) that fills grape on hover.
 */
type Look = { size?: "md" | "sm"; dark?: boolean; off?: boolean; muted?: boolean; secondary?: boolean };

/** `muted`: greyed, for work behind a password or NDA; it still works. `icon` swaps the
 *  arrow (a lock for locked work, mail for NDA). */
export function CtaPill({
  children,
  size = "md",
  dark,
  off,
  muted,
  secondary,
  icon,
  external,
}: Look & { children: React.ReactNode; icon?: React.ReactNode; external?: boolean }) {
  const iconSize = size === "sm" ? 16 : 18;
  const cls = [
    "work-cta font-geist font-medium",
    size === "sm" ? "work-cta--sm text-[14px] leading-[20px]" : "text-[16px] leading-[24px]",
    dark && "work-cta--dark",
    off && "work-cta--off",
    muted && "work-cta--muted",
    secondary && "work-cta--secondary",
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <span className={cls} aria-disabled={off || undefined}>
      <span aria-hidden="true" className="work-cta__bg" />
      <span className="work-cta__label">{children}</span>
      {!off && (
        <span aria-hidden="true" className="work-cta__icon">
          {icon ?? (external ? <ArrowUpRight size={iconSize} strokeWidth={2} /> : <ArrowRight size={iconSize} strokeWidth={2} />)}
        </span>
      )}
    </span>
  );
}

type CtaProps = Look & {
  children: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
} & (
    | { href: string; external?: boolean; onClick?: never; type?: never }
    | { href?: never; external?: never; onClick?: () => void; type?: "button" | "submit" }
  );

const FOCUS =
  "group inline-flex self-start outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-grape";

export default function Cta({ children, className = "", href, external, onClick, type = "button", icon, ...look }: CtaProps) {
  const pill = (
    <CtaPill {...look} icon={icon} external={Boolean(href && external)}>
      {children}
    </CtaPill>
  );
  const cls = `${FOCUS} ${className}`;
  if (href && external)
    return (
      <a href={href} target="_blank" rel="noreferrer" className={cls}>
        {pill}
      </a>
    );
  if (href)
    return (
      <Link href={href} className={cls}>
        {pill}
      </Link>
    );
  return (
    <button type={type} onClick={onClick} className={cls}>
      {pill}
    </button>
  );
}
