// ── My Taste Notes ────────────────────────────────────────────────────────────
// Three paper folders: games, products and articles (see Folders). Hovering one
// peeks inside; clicking it opens it in place and its items slide out beside it.
// The articles open on Medium in a new tab. (The two mailers this section used to hold
// are still in components/Mailer.)
// Uses the shared page container. All values are multiples of 2/4px. The extra space at
// the bottom keeps Bella (who peeks over the footer) out of view while the folders are.

import Folders from "@/components/folders/Folders";

export default function TasteNotes() {
  return (
    <section
      id="notes"
      aria-labelledby="notes-heading"
      className="page-container section-spacing scroll-mt-20 bg-background pb-[192px] md:pb-[320px] lg:pb-[360px]"
    >
      {/* Header */}
      <header className="mb-10 md:mb-14">
        <h2
          id="notes-heading"
          className="m-0 text-balance font-heading text-[34px] font-normal leading-[36px] tracking-[-2px] text-heading md:text-[44px] md:leading-[44px]"
        >
          My taste notes.
        </h2>
      </header>

      <Folders />
    </section>
  );
}
