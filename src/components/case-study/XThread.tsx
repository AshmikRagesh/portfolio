import DodoHead from "./DodoHead";

/**
 * A post on X and the replies to it, drawn the way X draws them: photo, name, blue tick,
 * handle and date on one line, the words, then the row of icons with their counts, and a
 * line joining replies that answer each other. Every post is a link to itself on X. The
 * thread sits inside the dodo, whose head looks over the top, as the calculator does in the
 * prototype. Words are copied exactly and never trimmed; counts are as they were when
 * copied, and a count left out was not seen.
 */
export type XPost = {
  name: string;
  handle: string;
  photo: string;
  verified?: boolean;
  /** Who they are, for readers who don't know them; shown where X shows "Replying to" */
  role?: string;
  date: string;
  /** Line breaks are kept; @names turn blue */
  text: string;
  href: string;
  counts?: { replies?: string; reposts?: string; likes?: string; views?: string };
  video?: { poster: string; alt: string; length: string };
  /** The time it was posted; the post that opens the thread shows it, as X does */
  time?: string;
  /** Answers the post above it, so a line joins the two */
  joined?: boolean;
};

const BLUE = "#1D9BF0";
const GREY = "#536471"; // X's own; 6.2:1 on white
const ICONS = {
  reply: "M1.751 10c0-4.42 3.584-8 8.005-8h4.366c4.49 0 8.129 3.64 8.129 8.13 0 2.96-1.607 5.68-4.196 7.11l-8.054 4.46v-3.69h-.067c-4.49.1-8.183-3.51-8.183-8.01zm8.005-6c-3.317 0-6.005 2.69-6.005 6 0 3.37 2.77 6.08 6.138 6.01l.351-.01h1.761v2.3l5.087-2.81c1.951-1.08 3.163-3.13 3.163-5.36 0-3.39-2.744-6.13-6.129-6.13H9.756z",
  repost: "M4.5 3.88l4.432 4.14-1.364 1.46L5.5 7.55V16c0 1.1.896 2 2 2H13v2H7.5c-2.209 0-4-1.79-4-4V7.55L1.432 9.48.068 8.02 4.5 3.88zM16.5 6H11V4h5.5c2.209 0 4 1.79 4 4v8.45l2.068-1.93 1.364 1.46-4.432 4.14-4.432-4.14 1.364-1.46 2.068 1.93V8c0-1.1-.896-2-2-2z",
  like: "M16.697 5.5c-1.222-.06-2.679.51-3.89 2.16l-.805 1.09-.806-1.09C9.984 6.01 8.526 5.44 7.304 5.5c-1.243.07-2.349.78-2.91 1.91-.552 1.12-.633 2.78.479 4.82 1.074 1.97 3.257 4.27 7.129 6.61 3.87-2.34 6.052-4.64 7.126-6.61 1.111-2.04 1.03-3.7.477-4.82-.561-1.13-1.666-1.84-2.908-1.91zm4.187 7.69c-1.351 2.48-4.001 5.12-8.379 7.67l-.503.3-.504-.3c-4.379-2.55-7.029-5.19-8.382-7.67-1.36-2.5-1.41-4.86-.514-6.67.887-1.79 2.647-2.91 4.601-3.01 1.651-.09 3.368.56 4.798 2.01 1.429-1.45 3.146-2.1 4.796-2.01 1.954.1 3.714 1.22 4.601 3.01.896 1.81.846 4.17-.514 6.67z",
  views: "M8.75 21V3h2v18h-2zM18 21V8.5h2V21h-2zM4 21l.004-10h2L6 21H4zm9.248 0v-7h2v7h-2z",
  save: "M4 4.5C4 3.12 5.119 2 6.5 2h11C18.881 2 20 3.12 20 4.5v18.44l-8-5.71-8 5.71V4.5zM6.5 4c-.276 0-.5.22-.5.5v14.56l6-4.29 6 4.29V4.5c0-.28-.224-.5-.5-.5h-11z",
  share: "M12 2.59l5.7 5.7-1.41 1.42L13 6.41V16h-2V6.41l-3.3 3.3-1.41-1.42L12 2.59zM21 15l-.02 3.51c0 1.38-1.12 2.49-2.5 2.49H5.5C4.11 21 3 19.88 3 18.5V15h2v3.5c0 .28.22.5.5.5h12.98c.28 0 .5-.22.5-.5L19 15h2z",
  tick: "M22.25 12c0-1.43-.88-2.67-2.19-3.34.46-1.39.2-2.9-.81-3.91s-2.52-1.27-3.91-.81c-.66-1.31-1.91-2.19-3.34-2.19s-2.67.88-3.33 2.19c-1.4-.46-2.91-.2-3.92.81s-1.26 2.52-.8 3.91c-1.31.67-2.2 1.91-2.2 3.34s.89 2.67 2.2 3.34c-.46 1.39-.21 2.9.8 3.91s2.52 1.26 3.91.81c.67 1.31 1.91 2.19 3.34 2.19s2.68-.88 3.34-2.19c1.39.45 2.9.2 3.91-.81s1.27-2.52.81-3.91c1.31-.67 2.19-1.91 2.19-3.34zm-11.71 4.2L6.8 12.46l1.41-1.42 2.26 2.26 4.8-5.23 1.47 1.36-6.2 6.77z",
};

const Icon = ({ d, size = 18 }: { d: string; size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true" className="shrink-0">
    <path d={d} />
  </svg>
);

const withMentions = (text: string) =>
  text.split(/(@\w+)/).map((part, i) => (part.startsWith("@") ? <span key={i} style={{ color: "#0F6DB3" }}>{part}</span> : part));

const Tick = () => (
  <span className="flex shrink-0" style={{ color: BLUE }}>
    <Icon d={ICONS.tick} />
    <span className="sr-only">Verified account</span>
  </span>
);

/** The row of icons. X shows a count only when there is one */
function Actions({ counts = {}, views = true }: { counts?: XPost["counts"]; views?: boolean }) {
  return (
    <span aria-hidden="true" className="flex items-center justify-between text-[14px] leading-[20px] tabular-nums" style={{ color: GREY }}>
      {([["replies", "reply"], ["reposts", "repost"], ["likes", "like"], ["views", "views"]] as const)
        .filter(([k]) => k !== "views" || views)
        .map(([k, icon]) => (
          <span key={k} className="flex min-w-[36px] items-center gap-[4px] sm:min-w-[44px]">
            {(k !== "views" || counts[k]) && <Icon d={ICONS[icon]} />}
            {counts[k]}
          </span>
        ))}
      <span className="flex items-center gap-[12px]">
        <span className="max-sm:hidden">
          <Icon d={ICONS.save} />
        </span>
        <Icon d={ICONS.share} />
      </span>
    </span>
  );
}

/** What a screen reader hears in place of the icons */
function Said({ counts = {} }: { counts?: XPost["counts"] }) {
  const said = (["replies", "reposts", "likes", "views"] as const).filter((k) => counts[k]).map((k) => `${counts[k]} ${k}`);
  return <span className="sr-only">{said.length > 0 && `${said.join(", ")}. `}Opens on X.</span>;
}

const LINK =
  "x-post block text-[#0F1419] no-underline outline-none transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#1D9BF0]";

/** The post the page on X is about: larger words, across the full width, with its time under it */
function MainPost({ post }: { post: XPost }) {
  const { name, handle, photo, verified, date, time, text, href, counts, video } = post;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={`${LINK} h-full p-[16px]`}>
      <span className="flex items-center gap-[12px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo} alt="" width={40} height={40} loading="lazy" className="block h-[40px] w-[40px] rounded-full object-cover" />
        <span className="min-w-0 text-[16px] leading-[20px]">
          <span className="flex items-center gap-[4px] font-bold">
            {name}
            {verified && <Tick />}
          </span>
          <span className="block truncate" style={{ color: GREY }}>
            {handle}
          </span>
        </span>
      </span>
      <span className="mt-[12px] block whitespace-pre-line text-[18px] leading-[26px] [overflow-wrap:anywhere]">{withMentions(text)}</span>
      {video && (
        <span className="relative mt-[16px] block overflow-hidden rounded-[16px] border border-[#CFD9DE]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={video.poster} alt={video.alt} width={1920} height={1080} loading="lazy" className="block aspect-[16/9] h-auto w-full object-cover" />
          <span aria-hidden="true" className="absolute left-1/2 top-1/2 flex h-[56px] w-[56px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/80 text-white">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" className="translate-x-[1px]">
              <path d="M21 12L4 2v20l17-10z" />
            </svg>
          </span>
          <span className="absolute bottom-[12px] left-[12px] rounded-[4px] bg-black/75 px-[6px] text-[14px] font-medium leading-[20px] tabular-nums text-white">{video.length}</span>
        </span>
      )}
      <span className="mt-[16px] block text-[16px] leading-[20px]" style={{ color: GREY }}>
        {time} · {date} · <span className="font-bold text-[#0F1419]">{counts?.views}</span> Views
      </span>
      <span className="mt-[16px] block border-t border-[#EFF3F4] pt-[14px]">
        <Actions counts={counts} views={false} />
      </span>
      <Said counts={counts} />
    </a>
  );
}

function Reply({ post, continues }: { post: XPost; continues?: boolean }) {
  const { name, handle, photo, verified, role, date, text, href, counts } = post;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`${LINK} relative !grid grid-cols-[40px_minmax(0,1fr)] gap-x-[12px] px-[16px] pt-[12px] ${continues ? "pb-[4px]" : "pb-[12px]"}`}
    >
      <span className="relative">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo} alt="" width={40} height={40} loading="lazy" className="block h-[40px] w-[40px] rounded-full object-cover" />
        {continues && <span aria-hidden="true" className="absolute -bottom-[12px] left-[19px] top-[44px] w-[2px] bg-[#CFD9DE]" />}
      </span>
      <span className="min-w-0 text-[16px] leading-[22px]">
        <span className="flex min-w-0 items-center gap-[4px]">
          <span className="shrink-0 font-bold">{name}</span>
          {verified && <Tick />}
          {/* Beside a name and a tick, a phone has room for only a letter of the handle */}
          <span className={`truncate ${verified ? "max-[479px]:hidden" : ""}`} style={{ color: GREY }}>
            {handle}
          </span>
          <span className="shrink-0 whitespace-nowrap" style={{ color: GREY }}>
            · {date.replace(/ \d{4}$/, "")}
            {/* No room for the year beside the name on a phone */}
            <span className="max-sm:hidden">{date.match(/ \d{4}$/)?.[0]}</span>
          </span>
        </span>
        {role && (
          <span className="block" style={{ color: GREY }}>
            {role}
          </span>
        )}
        <span className="mb-[12px] mt-[2px] block whitespace-pre-line [overflow-wrap:anywhere]">{withMentions(text)}</span>
        <Actions counts={counts} />
        <Said counts={counts} />
      </span>
    </a>
  );
}

export default function XThread({ post, replies }: { post: XPost; replies: XPost[] }) {
  return (
    <div className="overflow-hidden rounded-xl bg-[#B8D0FF]">
      <DodoHead className="mx-auto w-[240px] pt-[16px] md:w-[344px] md:pt-[20px]" />
      <div className="relative -mt-[1px] bg-[#00160D] p-[12px] md:p-[24px]">
        {/* One sheet, like the page on X: the post, then what people said to it */}
        <div className="x-sheet grid grid-cols-1 overflow-hidden rounded-[16px] bg-white lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className="border-b border-[#EFF3F4] lg:border-b-0 lg:border-r">
            <MainPost post={post} />
          </div>
          <ul aria-label="Replies on X" className="m-0 flex list-none flex-col p-0">
            {replies.map((r, i) => {
              const continues = replies[i + 1]?.joined;
              return (
                <li key={r.href + r.text} className={continues || i === replies.length - 1 ? "" : "border-b border-[#EFF3F4]"}>
                  <Reply post={r} continues={continues} />
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}
