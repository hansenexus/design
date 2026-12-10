// Avatar custom fallback (hansenexus/design#273): the `fallback` node and `fallbackClassName`.
// An icon in a 36 px circle that turns primary when its card is hovered or keyboard-focused (the
// elbe FAQ card), a tinted initials fallback, a pixel size between the tokens, and a broken image
// URL that falls back to the icon. Names are invented: no real people in a public repo.
import { Avatar, cx, focusRing } from "../src";

/** A question-mark circle, 16 px, stroke in currentColor so the fallback ink colours it. */
function HelpIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width={16}
      height={16}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="10" />
      <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
      <path d="M12 17h.01" />
    </svg>
  );
}

const HOVER_FALLBACK =
  "bg-hn-surface-tint text-hn-ink-muted motion-safe:transition-colors group-hover:bg-hn-action-primary group-hover:text-hn-action-primary-ink group-focus-visible:bg-hn-action-primary group-focus-visible:text-hn-action-primary-ink";

export function AvatarFallbackSpec() {
  return (
    <div className="flex flex-col gap-4">
      <button
        type="button"
        className={cx(
          "group flex items-center justify-between gap-4 rounded-xl bg-hn-surface-card p-4 text-left",
          focusRing
        )}
      >
        <span className="text-sm font-semibold text-hn-ink-primary">
          Wie lange hält ein Hörgerät?
        </span>
        <Avatar name="Frage" size={36} fallback={<HelpIcon />} fallbackClassName={HOVER_FALLBACK} />
      </button>
      <div className="flex flex-wrap items-center gap-4">
        <Avatar
          name="Mira Feld"
          size={36}
          fallbackClassName="bg-hn-action-primary text-hn-action-primary-ink"
        />
        <Avatar name="Jon Brandt" size={40} />
        <Avatar name="Hilfe" src="./missing-avatar.png" fallback={<HelpIcon />} size="lg" />
        <Avatar name="3 weitere" fallback="+3" size="sm" />
      </div>
    </div>
  );
}
