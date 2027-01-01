import { ArrowUpRight } from "@phosphor-icons/react/dist/ssr";

/**
 * Replies from X as cards: who wrote it and their role, the post word for word, and its date.
 * The whole card opens the post, so anyone can check the quote. Initials stand in for
 * profile photos. Text keeps its line breaks. One per row on phones, side by side from tablet up.
 */
export type Post = { name: string; handle: string; role?: string; text: string; date: string; href: string };

export default function PostCards({ items, label }: { items: Post[]; label: string }) {
  return (
    <ul
      aria-label={label}
      className={`cs-stagger m-0 grid list-none grid-cols-1 gap-[16px] p-0 md:gap-[24px] ${
        items.length === 3 ? "lg:grid-cols-3" : "md:grid-cols-2"
      }`}
    >
      {items.map(({ name, handle, role, text, date, href }) => (
        <li key={href} className="min-w-0">
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="group flex h-full flex-col rounded-xl border border-line-soft bg-white p-[20px] no-underline transition-colors duration-200 hover:border-line focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-grape md:p-[24px]"
          >
            <span className="flex items-center gap-[12px]">
              <span
                aria-hidden="true"
                className="flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full bg-surface font-geist text-[14px] font-medium leading-none text-secondary ring-1 ring-line-soft"
              >
                {name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("")}
              </span>
              <span className="min-w-0">
                <span className="block font-body text-body-md font-medium text-heading">{name}</span>
                <span className="block font-body text-caption-lg text-muted">{role ?? handle}</span>
              </span>
            </span>
            <span className="mt-[20px] block flex-1 whitespace-pre-line font-heading text-h4 tracking-[0px] text-heading md:text-h4-md md:tracking-[0px]">
              {text}
            </span>
            <span className="mt-[24px] flex items-center justify-between border-t border-line-soft pt-[16px] font-body text-caption-lg text-muted">
              <span>{date}</span>
              <span className="flex items-center gap-[4px] transition-colors duration-200 group-hover:text-grape">
                View on X
                <ArrowUpRight aria-hidden="true" size={14} />
              </span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
