// The chat-markdown scene (hansenexus/design#272): ChatMarkdown from @hansenexus/ui/markdown in
// two bubbles, the user's on the primary action fill and the assistant's on a raised surface. The
// same Markdown takes each bubble's own text colour; headings, lists, a table, code, a quote and
// links keep the tight chat rhythm. Tab to a link: the kit focus ring shows, and it opens a new
// tab. The last bubble carries raw HTML and a javascript: link, which render inert.
// Names are an invented workshop: no real people, addresses or numbers in a public repo.
import { ChatMarkdown } from "../src/markdown/index";
import { PreviewCard } from "./preview";

const GREETING = `Moin! Ich bin der Assistent der **Werkstatt Lotsenhaus**. Frag mich nach:

- Öffnungszeiten
- einem Termin für die *Hörprobe*
- [unserer Anfahrt](https://example.com/anfahrt)`;

const QUESTION = "Wann habt ihr am Samstag offen, und was kostet eine Anpassung?";

const REPLY = `## Samstag

Wir haben von **9 bis 13 Uhr** offen.

### Kosten

| Leistung | Preis |
| --- | --- |
| Hörtest | kostenlos |
| Anpassung | ab 40 € |

1. Termin wählen
2. Unterlagen mitbringen
3. \`Kundennummer\` bereithalten

> Ohne Termin kann es zu Wartezeiten kommen.

Mehr unter https://example.com/preise.`;

const UNSAFE = `<script>alert("x")</script><b>fett?</b> Raw HTML shows as text.

[Klick mich](javascript:alert(1)) loses its target.`;

function Bubble({ from, children }: { from: "user" | "bot"; children: string }) {
  return (
    <div className={from === "user" ? "flex justify-end" : "flex justify-start"}>
      <div
        className={
          from === "user"
            ? "max-w-[85%] rounded-hn-lg bg-hn-action-primary px-3 py-2 text-sm text-hn-action-primary-ink"
            : "max-w-[85%] rounded-hn-lg border border-hn-line-subtle bg-hn-surface-raised px-3 py-2 text-sm text-hn-ink-body"
        }
      >
        <ChatMarkdown>{children}</ChatMarkdown>
      </div>
    </div>
  );
}

export function ChatMarkdownScene() {
  return (
    <main className="mx-auto flex max-w-[1280px] flex-col gap-10 px-4 py-10 sm:px-10">
      <header className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-hn-ink-muted">@hansenexus/ui/markdown</span>
        <h1 className="m-0 font-hn-display text-[32px] leading-tight font-semibold tracking-[-0.02em] sm:text-[44px]">
          Chat Markdown
        </h1>
        <p className="m-0 max-w-[65ch] text-hn-ink-body">
          Markdown for a chat bubble, in the bubble&apos;s own text colour, with a tight rhythm.
          Links open in a new tab; raw HTML stays text.
        </p>
      </header>
      <PreviewCard
        title="A conversation: greeting, question, reply, unsafe input"
        item="chat-markdown"
      >
        <div className="flex max-w-[480px] flex-col gap-3" data-testid="chat-markdown-thread">
          <Bubble from="bot">{GREETING}</Bubble>
          <Bubble from="user">{QUESTION}</Bubble>
          <Bubble from="bot">{REPLY}</Bubble>
          <Bubble from="user">{UNSAFE}</Bubble>
        </div>
      </PreviewCard>
    </main>
  );
}
