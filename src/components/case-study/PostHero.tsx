/**
 * The opening of a side project, set like a post rather than a case study: the title on its
 * own, then the whole picture below it, uncropped, on the picture's own background so it has
 * no edge. No date, no tags and no button; the story starts straight after.
 */
export default function PostHero({
  title,
  image,
  alt,
  width,
  height,
  background,
}: {
  title: string;
  image: string;
  alt: string;
  width: number;
  height: number;
  /** The picture's background colour, so the two run into each other */
  background: string;
}) {
  return (
    <header data-cs-hero className="pb-[40px] pt-[40px] md:pb-[56px] md:pt-[56px]" style={{ background }}>
      <div className="cs-column">
        {/* Runs past the reading column on wide screens, so it takes two lines and leaves the
            picture in view */}
        <h1 className="m-0 text-balance font-heading text-h1-md font-normal text-heading md:text-h1-lg lg:w-[820px]">{title}</h1>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={image}
        alt={alt}
        width={width}
        height={height}
        fetchPriority="high"
        className="mx-auto mt-[32px] block h-auto w-[1120px] max-w-[calc(100%-24px)] md:mt-[40px] md:max-w-[calc(100%-64px)]"
      />
    </header>
  );
}
