// ChatMarkdown (hansenexus/design#272): Markdown for a chat bubble, ported from @hn-monorepo/ui's
// chat-markdown with the same props, so an app swaps it by changing the import. react-markdown
// with remark-gfm (tables, strikethrough, task lists, autolinks); raw HTML in the source is shown
// as text, never parsed, and react-markdown drops unsafe link targets (javascript:, data:).
//
// No `.prose`: typography's body colour would override the bubble's. The wrapper inherits the
// bubble's text colour and sets a tight rhythm (leading-snug, my-1 blocks, my-0.5 list items),
// so it sits in a Message (design#194) or any bubble. Code, rules and table borders tint with
// currentColor, which keeps them legible on a primary bubble as on a muted one.
//
// It lives on its own entry, `@hansenexus/ui/markdown`, so the core never loads react-markdown;
// an app that renders chat adds `react-markdown` (^10) and `remark-gfm` (^4), optional peers.
import type { ComponentPropsWithoutRef } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { cx } from "./cx";

/**
 * The kit focus ring (focusRing, design#274) in the bubble's text colour. The focus.ring token
 * matches the primary action fill, so on a primary bubble the kit ring would vanish; the text
 * colour contrasts with any bubble it sits on. outline-solid keeps it drawing under Tailwind 4.
 */
export const chatLinkFocusRing =
  "outline-hidden focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current";

/** Links leave the chat: a new tab, no opener, no referrer, a ring in the text colour. */
function ChatLink({
  node: _node,
  children,
  ...props
}: ComponentPropsWithoutRef<"a"> & { node?: unknown }) {
  return (
    <a
      {...props}
      target="_blank"
      rel="noopener noreferrer"
      className={cx(
        "rounded-hn-sm underline underline-offset-2 hover:opacity-80",
        chatLinkFocusRing
      )}
    >
      {children}
    </a>
  );
}

const components: Components = {
  a: ChatLink,
  table: ({ node: _node, ...props }) => (
    <div className="my-2 overflow-x-auto">
      <table {...props} className="min-w-full border-collapse text-xs" />
    </div>
  ),
  th: ({ node: _node, ...props }) => (
    <th {...props} className="border border-current/20 px-2 py-1 text-left font-semibold" />
  ),
  td: ({ node: _node, ...props }) => (
    <td {...props} className="border border-current/20 px-2 py-1" />
  ),
};

/** The chat rhythm: tight blocks, small headings, lists with markers, the first and last flush. */
export const chatMarkdownClass = cx(
  "max-w-none text-inherit leading-snug",
  "[&_p]:my-1 [&_ul]:my-1 [&_ol]:my-1 [&_li]:my-0.5",
  "[&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5",
  "[&_h1]:my-1.5 [&_h1]:text-base [&_h1]:font-semibold",
  "[&_h2]:my-1.5 [&_h2]:text-sm [&_h2]:font-semibold",
  "[&_h3]:my-1 [&_h3]:text-sm [&_h3]:font-semibold",
  "[&_strong]:font-semibold [&_em]:italic",
  "[&_code]:rounded-hn-sm [&_code]:bg-current/10 [&_code]:px-1 [&_code]:py-0.5 [&_code]:text-[0.9em]",
  "[&_pre]:my-1.5 [&_pre]:overflow-x-auto [&_pre]:rounded-hn-sm [&_pre]:bg-current/10 [&_pre]:p-2",
  "[&_pre_code]:bg-transparent [&_pre_code]:p-0",
  "[&_blockquote]:border-l-2 [&_blockquote]:border-current/30 [&_blockquote]:pl-2 [&_blockquote]:opacity-90",
  "[&_hr]:my-2 [&_hr]:border-current/20",
  "[&>*:first-child]:mt-0 [&>*:last-child]:mb-0"
);

export interface ChatMarkdownProps {
  /** The Markdown source of one message. */
  children: string;
  className?: string;
}

/** A chat message's Markdown, in the bubble's own text colour. */
export function ChatMarkdown({ children, className }: ChatMarkdownProps) {
  return (
    <div className={cx(chatMarkdownClass, className)}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {children}
      </ReactMarkdown>
    </div>
  );
}
