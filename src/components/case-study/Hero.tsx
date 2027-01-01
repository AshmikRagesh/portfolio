import Cta from "@/components/Cta";

/**
 * Case study hero — the case study's image (`image`, cropped to fill; `imagePosition` picks
 * the part to keep) or a grey stand-in until one exists, with the optional date and live
 * link over the title, set left in the reading column over a midnight fade rising from the
 * bottom.
 */
export default function Hero({
  title,
  date,
  link,
  image,
  imageTablet,
  imagePhone,
  imagePosition = "center",
}: {
  title: string;
  /** Left out for a side project */
  date?: string;
  link?: { href: string; label: string };
  image?: string;
  /** The same picture composed for 640 to 1023px and for under 640px, for one that can't lose
   *  its sides (two screens next to each other); set both or neither */
  imageTablet?: string;
  imagePhone?: string;
  imagePosition?: string;
}) {
  return (
    <header data-cs-hero className="relative isolate h-[520px] overflow-hidden bg-placeholder">
      {image ? (
        <picture>
          {imagePhone && <source media="(max-width: 639.98px)" srcSet={imagePhone} />}
          {imageTablet && <source media="(max-width: 1023.98px)" srcSet={imageTablet} />}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={image}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
            style={{ objectPosition: imagePosition }}
          />
        </picture>
      ) : (
        <svg
          width="32"
          height="32"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className="absolute left-1/2 top-[112px] -translate-x-1/2 text-muted opacity-50"
        >
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <circle cx="9" cy="9" r="2" />
          <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
        </svg>
      )}

      {/* Dark behind the date and title, clearing fast above them, so the image still shows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[5] h-[64%] bg-[linear-gradient(to_top,rgba(30,5,37,0.92)_0%,rgba(30,5,37,0.82)_32%,rgba(30,5,37,0.4)_62%,rgba(30,5,37,0)_100%)]"
      />

      <div className="cs-column pointer-events-none absolute inset-x-0 bottom-0 z-10 flex flex-col items-start gap-[16px] pb-[40px] md:pb-[56px]">
        {/* Date (and live link) above the title — the context you read first */}
        {(date || link) && (
          <div className="flex flex-wrap items-center gap-[12px]">
            {date && (
              <span className="whitespace-nowrap rounded-full bg-white px-[18px] py-[10px] font-body text-[16px] leading-[20px] text-heading">
                {date}
              </span>
            )}
            {link && (
              <Cta href={link.href} external size="sm" className="pointer-events-auto">
                {link.label}
              </Cta>
            )}
          </div>
        )}
        <h1 className="text-balance text-left font-heading text-h1-md font-normal text-white [text-shadow:0_2px_24px_rgba(18,2,15,0.4)] md:text-h1-lg">
          {title}
        </h1>
      </div>
    </header>
  );
}
