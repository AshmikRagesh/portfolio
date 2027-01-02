import IslandArt from "./hero/island/IslandArt";
import SmallIslands from "./hero/island/SmallIslands";

export default function Hero() {
  return (
    // From lg the text stands on the left and the island on the right, reaching past the content's
    // edge; below that the island sits under centred text. What floats out there never widens the page
    <section className="relative overflow-x-clip">
      <div className="page-container flex flex-col items-center gap-[32px] pt-[120px] md:gap-[60px] md:pt-[140px] lg:flex-row lg:gap-0 lg:pt-[136px]">
        {/* Text. Above the island's touch area, so it can still be selected */}
        <div className="relative z-10 flex flex-col items-center gap-[32px] text-center w-full md:gap-10 lg:w-0 lg:min-w-0 lg:flex-1 lg:items-start lg:gap-12 lg:text-left">
          {/* Phones: three even lines (breaks after "product" and "turned"), as large as each
              width holds them. From 600px there's room for two lines, broken after "designer".
              From lg it's three lines again.
              The description grows with the headline and stays about as wide.
              A dashed line crosses the page between the two */}
          <h1 data-guides="after" className="font-heading font-normal text-[26px] leading-[30px] tracking-[-0.02em] text-heading min-[360px]:text-[30px] min-[360px]:leading-[34px] min-[375px]:text-[32px] min-[375px]:leading-[36px] min-[390px]:text-[34px] min-[390px]:leading-[38px] min-[414px]:text-[36px] min-[414px]:leading-[40px] min-[480px]:text-[40px] min-[480px]:leading-[44px] min-[600px]:text-[36px] min-[600px]:leading-[40px] min-[680px]:text-[40px] min-[680px]:leading-[44px] md:tracking-[-0.4px] lg:whitespace-nowrap lg:text-[36px] lg:leading-[44px] lg:tracking-[-0.01em] min-[1200px]:text-[44px] min-[1200px]:leading-[52px] min-[1360px]:text-[48px] min-[1360px]:leading-[56px] min-[1600px]:text-[56px] min-[1600px]:leading-[64px] min-[1920px]:text-[60px] min-[1920px]:leading-[68px] min-[2400px]:text-[64px] min-[2400px]:leading-[72px]">
            I&apos;m Ashmik, a product<br className="min-[600px]:hidden lg:block" /> designer<br className="hidden min-[600px]:block lg:hidden" /> turned
            <br className="min-[600px]:hidden lg:block" /> design engineer.
          </h1>
          <p className="font-body font-normal text-[16px] leading-[26px] text-secondary w-full max-w-[360px] [text-wrap:balance] min-[480px]:max-w-[420px] min-[480px]:text-[18px] min-[480px]:leading-[28px] min-[600px]:max-w-[560px] md:text-[20px] md:leading-[32px] md:max-w-[652px] lg:w-[360px] lg:text-[18px] lg:leading-[28px] lg:[text-wrap:pretty] min-[1200px]:w-[400px] min-[1200px]:text-[20px] min-[1200px]:leading-[32px] min-[1360px]:w-[440px] min-[1600px]:w-[480px] min-[1600px]:text-[22px] min-[1600px]:leading-[34px]">
            I design it, then build it in code, so teams can click through an idea
            before they commit to it. Off the clock, I host on Airbnb.
          </p>
        </div>

        {/* The island, on its own, at one exact size per screen width (.hero-stand in globals.css). On a phone it runs to
            the screen's edges, because the drawing has air around it already */}
        <div data-island-stand="" className="hero-stand relative -mt-3 shrink-0 min-[480px]:mb-3 min-[600px]:mb-6 md:-mt-8 md:mb-0 lg:mt-0">
          <IslandArt />
        </div>
      </div>
      <SmallIslands />
    </section>
  );
}
