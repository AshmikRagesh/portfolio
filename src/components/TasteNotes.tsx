// ── Off the clock ────────────────────────────────────────────────────────────
// Two paper folders: products and articles (see Folders). Hovering one
// peeks inside; clicking it opens it in place and its items slide out beside it.
// The articles open on Medium in a new tab. (The two mailers this section used to hold
// are still in components/Mailer.)
// Uses the shared page container. All values are multiples of 2/4px. The bottom padding is
// kept short so the footer follows the folders closely.

import Folders from "@/components/folders/Folders";

export default function TasteNotes() {
  return (
    <section
      id="notes"
      aria-labelledby="notes-heading"
      className="page-container section-spacing scroll-mt-20 bg-background pt-[128px] pb-[168px] md:pt-[128px] md:pb-[184px] lg:pt-[160px] lg:pb-[208px]"
    >
      {/* Header */}
      <header className="mb-10 md:mb-14">
        <h2
          id="notes-heading"
          className="m-0 text-balance font-heading text-[34px] font-normal leading-[36px] tracking-[-2px] text-heading md:text-[44px] md:leading-[44px]"
        >
          Off the clock.
        </h2>
        <p className="m-0 mt-3 max-w-[560px] text-pretty font-body text-lead text-secondary md:mt-4 md:text-lead-md">
          Things I build and write when nobody&rsquo;s asking.{" "}
          {/* Tablets and up open on Products; phones start closed and tap into a sheet */}
          <span className="hidden md:inline">Click a folder to open or close it.</span>
          <span className="md:hidden">Tap a folder to look inside.</span>
        </p>
      </header>

      <Folders />
    </section>
  );
}
