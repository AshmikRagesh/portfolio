import type { Metadata } from "next";
import CaseStudyLayout, { CaseStudySection } from "@/components/CaseStudyLayout";
import {
  PostHero,
  Chapter,
  Copy,
  Visual,
  Figure,
  ProblemStatement,
  ClipCard,
  OptionCard,
  ProsCons,
  XThread,
  type XPost,
  NextCase,
  Highlight,
} from "@/components/case-study";

// A side project told as a post, not a case study (Ashmik, 1 Jan 2027): no date, role, team,
// timeline or button at the top, and no chapter numbers. It opens on the dodo, then what the
// audit found, the earlier versions, how each problem was fixed, and the replies on X.
// Opened from the Products folder, not listed with the case studies.
// Facts: dodopayments.com checked 29 Dec 2026; the thread is
// x.com/Ashmik31/status/2138153112032494033. Replies are word for word and never trimmed.
// The prototype clips are recorded from the prototype itself with its own sound; the clips of
// Dodo Payments' site are silent because the site is.
// Prototypes and the original recordings: Job Tracker/hunt/outreach/drafts/dodo-calculator.

export const metadata: Metadata = {
  title: "A dodo that prints receipts · Ashmik Ragesh",
  description:
    "I turned Dodo Payments' free calculators into a dodo that prints your answer as a receipt, then posted it on X and tagged the founders.",
};

const SECTIONS: CaseStudySection[] = [
  { id: "idea",     label: "The idea"         },
  { id: "audit",    label: "What I found"     },
  { id: "versions", label: "Earlier versions" },
  { id: "dodo",     label: "The dodo"         },
  { id: "replies",  label: "Replies on X"     },
];

const LIVE = "https://dodo-calculator-concept.vercel.app";
const img = (name: string) => `/images/dodo-payments/${name}.webp`;
const clip = (name: string) => `/videos/dodo-payments/${name}.mp4`;

const LINK =
  "font-medium text-heading underline decoration-line decoration-[1.5px] underline-offset-[4px] transition-colors duration-200 hover:text-grape hover:decoration-grape";

function Idea() {
  return (
    <section id="idea" className="cs-chapter">
      <Copy>
        <p>
          Dodo Payments helps software companies sell online, and its site has a set
          of free calculators for founders. I was trying them out when a few small
          things kept slowing me down. I could have just tidied up the forms, but the
          company is named after a bird, so I gave the bird the job.
        </p>
        <p>
          You ask it a question about money, and <Highlight>the dodo prints the answer
          out of its beak as a receipt</Highlight>. The keys click, the paper
          chatters on its way out and it tears when you take it, so this one is
          better with the sound on.
        </p>
        <p>
          I designed it and built it as a working prototype with Claude Code, so you
          can{" "}
          <a href={LIVE} target="_blank" rel="noopener noreferrer" className={LINK}>
            ask the dodo something yourself
          </a>
          .
        </p>
      </Copy>
      <Visual wide>
        {/* Two clips, one per screen, so neither has to wait for the other. The columns match
            the clips' own shapes, which keeps both the same height */}
        <div className="grid grid-cols-1 items-start gap-[32px] lg:grid-cols-[minmax(0,1420fr)_minmax(0,502fr)] lg:gap-[24px]">
          <Figure
            video={clip("desktop")}
            poster={img("desktop-poster")}
            ratio={1704 / 1200}
            sound
            label="On a desktop"
            alt="The prototype on a desktop: typing a price of $99, then the dodo printing a receipt that says you keep $92.66"
          />
          <div className="mx-auto w-full max-w-[320px] lg:max-w-none">
            <Figure
              video={clip("phone")}
              poster={img("phone-poster")}
              ratio={914 / 1822}
              sound
              label="On a phone"
              alt="The prototype on a phone: choosing what you keep each month and the dodo printing the receipt, which then opens full size"
            />
          </div>
        </div>
      </Visual>
    </section>
  );
}

const SITE = 1200 / 750;

function Audit() {
  return (
    <Chapter id="audit" title="What I found when I audited their calculators">
      <Copy>
        <p>
          I went through the tools on their site, on a desktop and on a phone.{" "}
          <Highlight>Getting a quick answer took more work than it should</Highlight>,
          and it came down to four problems.
        </p>
      </Copy>
      <Visual>
        <ProblemStatement
          situation="The calculators are there to give founders a quick answer."
          consequence="Instead, I kept loading new pages, refilling forms and reading numbers that were cut off."
        />
        <figure className="m-0">
          <div className="cs-stagger grid grid-cols-1 gap-[16px] md:grid-cols-2 md:gap-[24px]">
            <ClipCard
              kind="problem"
              label="Problem 1"
              title="Every calculator is on its own page"
              video={clip("problem-1")}
              poster={img("problem-1")}
              ratio={SITE}
              alt="Dodo Payments' discount calculator: scrolling down past the calculator to a list, then loading the growth calculator on a new page"
            >
              To switch, you scroll down to a list and wait for a new page to load.
            </ClipCard>
            <ClipCard
              kind="problem"
              label="Problem 2"
              title="The fee table doesn’t fit a phone"
              video={clip("problem-2")}
              poster={img("problem-2")}
              ratio={SITE}
              alt="Dodo Payments' fee comparison on a phone: dragging the table sideways to see each provider"
            >
              You see one provider at a time and drag sideways to compare the rest.
            </ClipCard>
            <ClipCard
              kind="problem"
              label="Problem 3"
              title="Changing one number clears the form"
              video={clip("problem-3")}
              poster={img("problem-3")}
              ratio={SITE}
              alt="Dodo Payments' growth calculator: pressing Re-calculate on the result opens an empty form"
            >
              On the growth calculator, Re-calculate empties all five fields and you
              fill them in again.
            </ClipCard>
            <ClipCard
              kind="problem"
              label="Problem 4"
              title="Big numbers get cut off"
              video={clip("problem-4")}
              poster={img("problem-4")}
              ratio={SITE}
              alt="Dodo Payments' growth chart zoomed in: the numbers up the side have lost their first digits and read 000,000 and 500,000"
            >
              Once you reach the millions, the growth chart hides the first digits.
            </ClipCard>
          </div>
          <figcaption className="pt-[16px] text-center font-body text-body-md text-subtle">
            Recorded on Dodo Payments&apos; site, 29 December 2026
          </figcaption>
        </figure>
      </Visual>
    </Chapter>
  );
}

const ROUND_ONE = [
  { src: img("round-1-calculator"), label: "A desk calculator" },
  { src: img("round-1-receipt"), label: "A receipt you edit" },
  { src: img("round-1-dodo"), label: "A dodo that prints" },
];
const ROUND_TWO = [
  { src: img("round-2-calculator"), label: "Realistic calculator" },
  { src: img("round-2-dodo"), label: "Realistic dodo" },
  { src: img("round-3-dodo"), label: "The form as its body" },
];

/** Three versions side by side from desktop up; on tablets two and one, on phones one per row */
function Versions({ items }: { items: { src: string; label: string }[] }) {
  return (
    <div className="flex flex-wrap justify-center gap-x-[20px] gap-y-[24px]">
      {items.map(({ src, label }) => (
        <div key={src} className="w-full md:w-[calc(50%-10px)] lg:w-[calc((100%-40px)/3)]">
          <Figure src={src} alt={label} label={label} />
        </div>
      ))}
    </div>
  );
}

function Iterations() {
  return (
    <Chapter id="versions" title="What I tried before the final one">
      <Copy>
        <h3>Three first ideas</h3>
        <p>
          All three answer the same question: if you sell something for $49, how
          much of it do you keep after fees?
        </p>
      </Copy>
      <Visual wide>
        <Versions items={ROUND_ONE} />
      </Visual>
      <div className="cs-sub">
        <Copy>
          <h3>More realistic, then simpler</h3>
          <p>
            I took the calculator and the dodo further and asked a couple of friends
            to try them. <Highlight>They found the calculator harder to use than
            Dodo&apos;s own site</Highlight>, with too many keys and names they
            didn&apos;t understand. So I moved every calculator into one dropdown and
            made the form part of the dodo&apos;s body, but the two didn&apos;t blend
            well and <Highlight>the layout broke on phones</Highlight>.
          </p>
        </Copy>
        <Visual wide>
          <Versions items={ROUND_TWO} />
        </Visual>
      </div>
      <div className="cs-sub">
        <Copy>
          <h3>The concept I rejected</h3>
          <p>
            I finished the calculator as a full working version too, so I could
            compare it with the dodo properly.
          </p>
        </Copy>
        <Visual>
          <OptionCard
            label="Rejected concept"
            title="A calculator with real keys"
            video={clip("rejected")}
            poster={img("rejected-poster")}
            sound
            image="The rejected calculator: switching tools, typing on its keys and printing a receipt"
          >
            <ProsCons
              pros={["Every calculator is in one dropdown", "The keys sink and click, and the receipt prints from the top"]}
              cons={["The number keys take up space, though you can already type on your keyboard", "It could belong to any payments company"]}
            />
          </OptionCard>
        </Visual>
      </div>
    </Chapter>
  );
}

const PHONE = 390 / 844;

function Dodo() {
  return (
    <Chapter id="dodo" title="The dodo became the calculator">
      <Copy>
        <p>
          In the final version the head sits on top and everything you type is inside
          its body, on a desktop and on a phone. <Highlight>Each fix answers the
          problem with the same number</Highlight>.
        </p>
      </Copy>
      <Visual>
        <div className="cs-stagger flex flex-col gap-[16px] md:gap-[24px]">
          {/* The biggest change is the biggest card. The columns follow the two clips' shapes,
              so both clips end up the same height */}
          <div className="grid grid-cols-1 gap-[16px] md:grid-cols-[minmax(0,636fr)_minmax(0,340fr)] md:gap-[24px]">
            <ClipCard
              kind="fix"
              label="Fix 1"
              title="Every calculator in one dropdown"
              video={clip("fix-1")}
              poster={img("fix-1")}
              ratio={760 / 860}
              sound
              alt="Opening the dropdown and choosing the discount calculator, then what you keep each month, without leaving the page"
            >
              You switch in place, so no new page has to load.
            </ClipCard>
            <ClipCard
              kind="fix"
              label="Fix 2"
              title="The fee table fits a phone"
              video={clip("fix-2")}
              poster={img("fix-2")}
              ratio={PHONE}
              narrow
              sound
              alt="The fee comparison on a phone: typing monthly sales while all five providers stay on screen"
            >
              All five providers on one screen.
            </ClipCard>
          </div>
          <div className="grid grid-cols-1 gap-[16px] md:grid-cols-2 md:gap-[24px]">
            <ClipCard
              kind="fix"
              label="Fix 3"
              title="Change one number, keep the rest"
              video={clip("fix-3")}
              poster={img("fix-3")}
              ratio={4 / 3}
              sound
              alt="Typing three different growth rates, with the profit and the chart changing after every key"
            >
              The answer and the chart update while you type.
            </ClipCard>
            <ClipCard
              kind="fix"
              label="Fix 4"
              title="Big numbers fit the chart"
              video={clip("fix-4")}
              poster={img("fix-4")}
              ratio={4 / 3}
              sound
              alt="Raising the growth rate on a revenue of $1,200,000, then moving along ten years of bars, with the last profit shown as $13.3M"
            >
              It shortens them, so $13,306,572 reads as $13.3M.
            </ClipCard>
          </div>
          <ClipCard
            kind="fix"
            label="New"
            title="Two questions I couldn’t find on the site"
            video={clip("new")}
            poster={img("new")}
            ratio={2}
            sound
            alt="Choosing what you keep each month and the dodo printing a receipt with every fee on it"
          >
            What do I keep from a sale, and what do I keep each month? The receipt
            lists every fee, so you can see where the money went.
          </ClipCard>
        </div>
      </Visual>
    </Chapter>
  );
}

const x = (name: string) => `/images/dodo-payments/x/${name}.webp`;
const DATE = "30 Dec 2026";
const THREAD = "https://x.com/Ashmik31/status/2138153112032494033";

// Copied from X on 1 Jan 2027, with the counts as they were that day
const POST: XPost = {
  name: "Ashmik",
  handle: "@Ashmik31",
  photo: x("ashmik"),
  date: DATE,
  text: "Hey @goelrishabh and @ayushagarwal, I was trying out the free calculators on the @dodopayments site, and a few small things kept slowing me down.\n\nSo I redesigned it as a side project. Mine is a dodo that prints your answer as a receipt.\n\nHere's how it went:",
  href: THREAD,
  time: "11:30",
  counts: { replies: "7", reposts: "1", likes: "12", views: "1,206" },
  video: { poster: x("post-video"), alt: "The dodo prototype on a desktop", length: "0:32" },
};
const REPLIES: XPost[] = [
  {
    name: "Rishabh Goel",
    handle: "@goelrishabh",
    photo: x("rishabh"),
    verified: true,
    role: "Founder and CEO, Dodo Payments",
    date: DATE,
    text: "We’re not hiring for product designers atm but stay in touch\n\nLoved the work",
    href: "https://x.com/goelrishabh/status/2138284216228168011",
    counts: { reposts: "1", likes: "1", views: "102" },
  },
  {
    name: "Ayush Agarwal",
    handle: "@ayushagarwal",
    photo: x("ayush"),
    verified: true,
    role: "Co-founder, Dodo Payments",
    date: DATE,
    text: "interesting 🤔",
    // Seen in Ashmik's screenshot, so no counts; swap in the reply's own link when there is one
    href: THREAD,
  },
  {
    name: "atul",
    handle: "@atul_patare",
    photo: x("atul"),
    date: DATE,
    text: "broo they should hire you now!!! omg so gooood!",
    href: "https://x.com/atul_patare/status/2138256991130943678",
    counts: { replies: "2", likes: "1", views: "98" },
  },
  {
    name: "Rishabh Goel",
    handle: "@goelrishabh",
    photo: x("rishabh"),
    verified: true,
    date: DATE,
    text: "agreed",
    href: "https://x.com/goelrishabh/status/2138257926813078006",
    counts: { replies: "2", likes: "1", views: "68" },
    joined: true,
  },
  {
    name: "atul",
    handle: "@atul_patare",
    photo: x("atul"),
    date: DATE,
    text: "😂",
    href: "https://x.com/atul_patare/status/2138258644282290553",
    counts: { likes: "1", views: "26" },
    joined: true,
  },
  {
    name: "Athul",
    handle: "@its_luhta",
    photo: x("athul"),
    date: DATE,
    text: "Wow! Sharp mind at work! 🙌🏻",
    href: "https://x.com/its_luhta/status/2138331838028648811",
    counts: { replies: "1", likes: "2", views: "54" },
  },
];

function Replies() {
  return (
    <Chapter id="replies" title="Then I posted it on X and tagged the founders">
      <Copy>
        <p>
          I shared the whole thing as a thread, and they both replied. Rishabh,
          the CEO, <Highlight>loved the work and asked me to stay in
          touch</Highlight>.
        </p>
      </Copy>
      <Visual>
        <XThread post={POST} replies={REPLIES} />
      </Visual>
    </Chapter>
  );
}

export default function DodoPaymentsPage() {
  return (
    <CaseStudyLayout sections={SECTIONS}>
      <PostHero
        title="I turned Dodo Payments' calculators into a dodo that prints receipts"
        image={img("header")}
        alt="The dodo prototype on a desktop, with a receipt coming out of its beak, beside the same calculator on a phone"
        width={1800}
        height={920}
        background="#EEF1EC"
      />
      <Idea />
      <Audit />
      <Iterations />
      <Dodo />
      <Replies />
      <NextCase current="/works/dodo-payments" />
    </CaseStudyLayout>
  );
}
