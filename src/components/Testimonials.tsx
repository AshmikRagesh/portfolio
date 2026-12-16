// ── Testimonials ──────────────────────────────────────────────────────────────
// "The guestbook": dark panel of cream "notepad" cards (two columns, three from 1280px) — grained
// paper lit from the top left, ruled lines under each line of the quote,
// a punched hole in the top-right corner, a slight tilt that straightens on hover,
// and the guest's signature in ink at the bottom right (see guestbook/NoteCard.tsx).
//
// Visitors sign it from the blank page at the end of the row (guestbook/BlankPage.tsx,
// guestbook/SignGuestbook.tsx). Their notes wait in the private
// /feedback/guestbook inbox until Ashmik approves them; approved notes show below the
// big row as slips (guestbook/Slips.tsx, not shown this release), and any note can be featured into the big row.
// The hand-picked notes live in lib/guestbook/shared.ts.
// Uses the shared page container (1240px at desktop). All values are multiples of 2/4px.

import PaperTooth from "@/components/PaperTooth";
import NoteCard from "@/components/guestbook/NoteCard";
import SignGuestbook from "@/components/guestbook/SignGuestbook";
import BlankPage from "@/components/guestbook/BlankPage";
import { getGuestbook } from "@/lib/guestbook/store";

export default async function Testimonials() {
  // The "More notes" row (guestbook/Slips.tsx) is held back for this release: approved notes
  // reach the page only when featured into the big row from the inbox
  const { featured } = await getGuestbook();
  return (
    <section aria-labelledby="testimonials-heading" className="section-spacing bg-background">
      {/* A full-width band of blackcurrant with the footer's paper tooth; the content keeps
          the shared container and its inset */}
      <div className="relative w-full bg-primary py-10 text-white md:py-14 lg:py-20">
        <PaperTooth />
        <div className="page-container relative">
          <div className="px-6 md:px-8 lg:px-12">
            {/* Header */}
            <div className="mb-8 pb-5 shadow-[inset_0_-1px_0_rgba(255,255,255,0.22)] md:mb-10">
              <h2
                id="testimonials-heading"
                className="m-0 text-balance font-heading text-[34px] font-normal leading-[36px] tracking-[-2px] text-white md:text-[44px] md:leading-[44px]"
              >
                The guestbook.
              </h2>
            </div>

            {/* Cards: the featured notes and the blank page, one row from 1280px — the blank
                page is narrower so the notes get the room (two by two from 768px) */}
            <ol className="m-0 grid list-none grid-cols-1 gap-4 p-0 md:grid-cols-2 md:gap-6 xl:grid-cols-[repeat(3,minmax(0,1fr))_200px] xl:gap-4">
              {featured.map((note, i) => (
                <li key={note.id} className="gb-sheet min-w-0">
                  <NoteCard note={note} index={i} compact />
                </li>
              ))}
              <li className="gb-sheet gb-torn-wrap min-w-0">
                <BlankPage index={featured.length} />
              </li>
            </ol>
            <SignGuestbook />
          </div>
        </div>
      </div>
    </section>
  );
}
