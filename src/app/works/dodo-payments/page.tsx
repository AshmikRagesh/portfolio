import type { Metadata } from "next";
import CaseStudyLayout, { CaseStudySection } from "@/components/CaseStudyLayout";
import {
  Hero,
  Chapter,
  Copy,
  Meta,
  Visual,
  Figure,
  OptionCard,
  ProsCons,
  Pointers,
  PostCards,
  NextCase,
  Highlight,
} from "@/components/case-study";

// A short case study for a side project, set by Ashmik on 1 Jan 2027: the problem, the earlier
// versions and the rejected one, the final version, and the founders' replies as the outcome.
// Kept short on purpose; opened from the Products folder, not listed with the case studies.
// Facts: dodopayments.com checked 29 Dec 2026; the thread is
// x.com/Ashmik31/status/2138153112032494033. Replies are word for word and never trimmed.
// Prototypes and the original recordings: Job Tracker/hunt/outreach/drafts/dodo-calculator.

export const metadata: Metadata = {
  title: "Dodo Payments calculators · Ashmik Ragesh",
  description:
    "A side project: Dodo Payments' free calculators redesigned as a dodo that prints your answer as a receipt, and what the founders said about it.",
};

const SECTIONS: CaseStudySection[] = [
  { id: "overview",   label: "Overview"         },
  { id: "problem",    label: "Problem"          },
  { id: "iterations", label: "Earlier versions" },
  { id: "final",      label: "Final version"    },
  { id: "feedback",   label: "Feedback"         },
];

const LIVE = "https://dodo-calculator-concept.vercel.app";
const img = (name: string) => `/images/dodo-payments/${name}.webp`;
const clip = (name: string) => `/videos/dodo-payments/${name}.mp4`;

function Overview() {
  return (
    <Chapter id="overview" num={0} title="A side project I sent to the founders">
      <Copy>
        <p>
          Dodo Payments helps software companies sell online, and its site has a set
          of free calculators for founders. I was trying them out and a few small
          things kept slowing me down, so <Highlight>I redesigned them as a side
          project</Highlight>.
        </p>
        <p>
          In my version you pick a question and type your numbers, and <Highlight>a
          dodo prints the answer as a receipt</Highlight>. I posted it on X and tagged
          both founders, and they both replied the same day.
        </p>
        <Meta
          role="Design and working prototype, built with Claude Code"
          team="Just me. It's my own concept, not work for Dodo Payments"
          timeline="29 to 30 December 2026"
        />
      </Copy>
      <Visual>
        <Figure video={clip("final")} poster={img("final-poster")} alt="The final version on desktop and phone: choosing a calculator, typing a price, and the dodo printing a receipt" />
      </Visual>
    </Chapter>
  );
}

const PROBLEMS = [
  { lead: "Switching calculators.", text: <>Each one has its own page, so you <Highlight>scroll down to a list and load a new page</Highlight> every time.</> },
  { lead: "Changing one number.", text: <>On the growth calculator, Re-calculate clears the form, so you <Highlight>fill in all five fields again</Highlight>.</> },
  { lead: "Reading big numbers.", text: "The growth chart cuts them off." },
  { lead: "Using a phone.", text: "The fee table is wider than the screen, so you have to scroll it sideways." },
];

function Problem() {
  return (
    <Chapter id="problem" num={1} title="Four things that slowed me down">
      <Copy>
        <Pointers items={PROBLEMS} />
      </Copy>
      <Visual>
        <Figure
          video={clip("issues")}
          poster={img("issues-poster")}
          alt="The four problems on Dodo Payments' site, one after another"
          label="Dodo Payments' site on 29 December 2026"
        />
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

/** Three versions side by side; one per row on phones */
function Versions({ items }: { items: { src: string; label: string }[] }) {
  return (
    <div className="grid grid-cols-1 gap-[24px] md:grid-cols-3 md:gap-[16px]">
      {items.map(({ src, label }) => (
        <Figure key={src} src={src} alt={label} label={label} />
      ))}
    </div>
  );
}

function Iterations() {
  return (
    <Chapter id="iterations" num={2} title="What I tried before the final one">
      <Copy>
        <h3>Three first ideas</h3>
        <p>
          All three answer the same question: if you sell something for $49, how
          much of it do you keep after fees?
        </p>
      </Copy>
      <Visual>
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
        <Visual>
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

const FIXES = [
  { lead: "One dropdown.", text: <>All the calculators are in one place, so <Highlight>switching never loads a new page</Highlight>.</> },
  { lead: "Your numbers stay.", text: <>Change one and <Highlight>the answer updates as you type</Highlight>.</> },
  { lead: "Big numbers fit.", text: "The chart shortens them, so $13,306,572 reads as $13.3M." },
  { lead: "The fee table fits a phone.", text: "You can compare providers without scrolling sideways." },
  { lead: "Two new questions.", text: <>I added <Highlight>what you keep from a sale and what you keep each month</Highlight>, because I couldn&apos;t find either on the site. The receipt lists every fee.</> },
];

function Final() {
  return (
    <Chapter id="final" num={3} title="The dodo became the calculator">
      <Copy>
        <p>
          The head sits on top, and everything you type is inside its body, on
          desktop and on phones. The first four changes answer the four problems.
        </p>
        <Pointers items={FIXES} />
      </Copy>
      <Visual>
        <Figure video={clip("fixes")} poster={img("fixes-poster")} alt="Each fix in the final version, in the same order as the problems, then the two new questions" />
      </Visual>
    </Chapter>
  );
}

const POSTS = [
  {
    name: "Rishabh Goel",
    handle: "@goelrishabh",
    role: "Founder and CEO, Dodo Payments",
    text: "We’re not hiring for product designers atm but stay in touch\n\nLoved the work",
    date: "30 Dec 2026",
    href: "https://x.com/goelrishabh/status/2138284216228168011",
  },
  {
    name: "Ayush Agarwal",
    handle: "@ayushagarwal",
    role: "Co-founder, Dodo Payments",
    text: "interesting 🤔",
    date: "30 Dec 2026",
    // His reply sits under the thread; swap in its own link when there is one
    href: "https://x.com/Ashmik31/status/2138153112032494033",
  },
  {
    name: "Athul",
    handle: "@its_luhta",
    text: "Wow! Sharp mind at work! 🙌🏻",
    date: "30 Dec 2026",
    href: "https://x.com/its_luhta/status/2138331838028648811",
  },
];

function Feedback() {
  return (
    <Chapter id="feedback" num={4} title="Both founders replied">
      <Copy>
        <p>
          It&apos;s a concept, so there are no usage numbers to share. The outcome
          is the replies: <Highlight>the CEO loved the work and asked me to stay in
          touch</Highlight>.
        </p>
      </Copy>
      <Visual>
        <PostCards items={POSTS} label="Replies on X" />
      </Visual>
    </Chapter>
  );
}

export default function DodoPaymentsPage() {
  return (
    <CaseStudyLayout sections={SECTIONS}>
      <Hero
        title="Redesigning Dodo Payments' calculators as a dodo that prints receipts"
        date="December 2026"
        link={{ href: LIVE, label: "Try it live" }}
        image={img("cover")}
        imagePosition="56% 0%"
      />
      <Overview />
      <Problem />
      <Iterations />
      <Final />
      <Feedback />
      <NextCase current="/works/dodo-payments" />
    </CaseStudyLayout>
  );
}
