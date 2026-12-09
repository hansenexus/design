import type { ComponentProps } from "react";
import { cx } from "./cx";

export type BadgeTone = "neutral" | "accent" | "warning";

const TONE: Record<BadgeTone, string> = {
  neutral: "bg-hn-surface-raised text-hn-ink-body",
  accent: "bg-hn-surface-tint text-hn-action-text",
  // A marker on the warn tint (BetaBadge). Health still belongs to StatusBadge.
  warning: "bg-hn-status-warn/15 text-hn-status-warn",
};

export type BadgeProps = ComponentProps<"span"> & { tone?: BadgeTone };

/** A small pill for counts, kinds and tags. For health use StatusBadge. */
export function Badge({ tone = "neutral", className, ...props }: BadgeProps) {
  return (
    <span
      data-tone={tone}
      className={cx(
        "inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-hn-control-chip px-2.5 font-hn-sans text-[12.5px] font-semibold",
        TONE[tone],
        className
      )}
      {...props}
    />
  );
}
