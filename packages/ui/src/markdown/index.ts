/**
 * `@hansenexus/ui/markdown` (design#272): ChatMarkdown, Markdown for chat bubbles. Its own entry so
 * the core never loads react-markdown: an app without chat pays nothing, and an app with chat adds
 * `react-markdown` (^10) and `remark-gfm` (^4), optional peers.
 *
 * ```tsx
 * import { ChatMarkdown } from "@hansenexus/ui/markdown";
 *
 * <div className="rounded-hn-lg bg-hn-action-primary px-3 py-2 text-hn-action-primary-ink">
 *   <ChatMarkdown>{reply}</ChatMarkdown>
 * </div>
 * ```
 */
export {
  ChatMarkdown,
  type ChatMarkdownProps,
  chatLinkFocusRing,
  chatMarkdownClass,
} from "../chat-markdown";
