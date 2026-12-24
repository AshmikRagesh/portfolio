import Image from "next/image";
import TripsBook from "./hero/book/TripsBook";
import NivasaMedal from "./hero/NivasaMedal";
import GithubWidget from "./hero/GithubWidget";
import ChelseaBadge from "./hero/ChelseaBadge";
import Tossed from "./hero/Tossed";

const PORTRAIT_SRC = "/images/portrait-sketch-glasses-cutout.webp";

export default function Hero() {
  return (
    <section className="page-container bg-background flex flex-col items-center gap-[48px] pt-[120px] md:gap-[60px] md:pt-[140px] lg:pt-[144px]">
      {/* Text */}
      <div className="flex flex-col items-center gap-[16px] text-center w-full md:gap-6">
        {/* Phones: three even lines (breaks after "product" and "turned") at a size that fits
            them, with tighter leading and tracking for a large serif; tablet up breaks after "designer" */}
        <h1 className="font-heading font-normal text-[30px] leading-[34px] tracking-[-0.6px] text-heading min-[375px]:text-[32px] min-[375px]:leading-[36px] min-[375px]:tracking-[-0.64px] min-[390px]:text-[34px] min-[390px]:leading-[38px] min-[390px]:tracking-[-0.68px] min-[414px]:text-[36px] min-[414px]:leading-[40px] min-[414px]:tracking-[-0.72px] md:text-[44px] md:leading-[48px] md:tracking-[-0.44px] lg:text-[48px] lg:leading-[56px] lg:tracking-[-0.48px]">
          I&apos;m Ashmik, a product<br className="md:hidden" /> designer<br className="hidden md:block" /> turned
          <br className="md:hidden" /> design engineer.
        </h1>
        <p className="font-body font-normal text-[16px] leading-[26px] text-secondary w-full max-w-[320px] [text-wrap:balance] md:text-[20px] md:leading-[32px] md:max-w-[652px] lg:text-[20px] lg:leading-[32px] lg:max-w-[652px]">
          I design it, then build it in code, so teams can click through an idea
          before they commit to it. Off the clock, I host on Airbnb.
        </p>
      </div>

      {/* Portrait, with the desk objects around it: beside it on a wide screen, in a
          row underneath on smaller ones. The wrapper is the portrait's own width, so the
          objects are placed against the portrait itself */}
      <div className="relative flex w-[80%] flex-col items-center md:w-auto">
        {/* Portrait */}
        <div className="relative overflow-hidden w-full aspect-[502/514] md:w-[400px] md:h-[410px] md:aspect-auto lg:w-[502px] lg:h-[514px]">
          <Image
            src={PORTRAIT_SRC}
            alt="Portrait of Ashmik Ragesh"
            width={1004}
            height={1053}
            priority
            // Already a sized, compressed WebP (157KB). Through the optimizer its fine hatching
            // in the transparency came back nearly twice the size.
            unoptimized
            className="absolute inset-0 h-full w-full object-contain object-bottom"
          />
        </div>
        {/* The desk objects, always beside the portrait. Left: the trips book over the
            Chelsea pin. Right: the GitHub card over the Superhost medal. On a phone the
            book and the GitHub card sit at the shoulders and the pin and the medal just
            under the portrait. Each can be picked up and moved (Tossed). */}
        <Tossed rotate={-4} delay={0} className="absolute left-[-32px] top-[-8px] z-10 md:left-[-160px] md:top-[0px] lg:left-[-188px] lg:top-[8px] xl:left-[-120px] xl:top-[-20px]">
          <TripsBook className="w-[104px] md:w-[168px] lg:w-[184px]" />
        </Tossed>
        <Tossed rotate={4} delay={110} className="absolute right-[-32px] top-[-8px] z-10 md:right-[-160px] md:top-[0px] lg:right-[-188px] lg:top-[8px] xl:right-[-136px] xl:top-[-20px]">
          <GithubWidget className="w-[104px] md:w-[168px] lg:w-[184px]" />
        </Tossed>
        <div className="relative z-10 -mt-14 flex w-full items-start justify-between px-6 md:contents">
          <Tossed rotate={-6} delay={220} className="md:absolute md:left-[-128px] md:top-[264px] lg:left-[-136px] lg:top-[300px] xl:left-[-256px] xl:top-[200px]">
            <ChelseaBadge className="w-[64px] md:w-[96px] lg:w-[104px]" />
          </Tossed>
          <Tossed rotate={5} delay={330} className="md:absolute md:right-[-128px] md:top-[264px] lg:right-[-136px] lg:top-[300px] xl:right-[-284px] xl:top-[200px]">
            <NivasaMedal className="w-[64px] md:w-[96px] lg:w-[104px]" />
          </Tossed>
        </div>
      </div>
    </section>
  );
}
