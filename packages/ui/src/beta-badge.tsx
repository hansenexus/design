import { Alert, type AlertProps } from "./alert";
import { Badge, type BadgeProps } from "./badge";
import { cx } from "./cx";
import { WandIcon } from "./icons";
import type { StateLocale } from "./state-copy";

export type BetaCopy = {
  /** The BetaBadge's accessible name and tooltip. */
  badge: string;
  /** The BetaBanner's title. */
  title: string;
  /** The BetaBanner's description. */
  description: string;
};

/** The default copy of BetaBadge and BetaBanner, like LAYOUT_COPY. Every string has a prop to override it. */
export const BETA_COPY: Record<StateLocale, BetaCopy> = {
  en: {
    badge: "Beta",
    title: "Beta feature",
    description: "This feature is in preview and may still change.",
  },
  de: {
    badge: "Beta",
    title: "Beta-Funktion",
    description: "Diese Funktion ist in der Vorschau und kann sich noch ändern.",
  },
};

export type BetaBadgeProps = Omit<BadgeProps, "tone" | "children"> & {
  /** Accessible name and tooltip; defaults to BETA_COPY[locale].badge. */
  label?: string;
  locale?: StateLocale;
};

/**
 * A 20 px round marker for a feature in preview: a wand on the warn tint. The label is its
 * accessible name (role=img) and its tooltip, so the badge never rests on the icon alone.
 */
export function BetaBadge({ label, locale = "en", className, ...props }: BetaBadgeProps) {
  const name = label ?? BETA_COPY[locale].badge;
  return (
    <Badge
      tone="warning"
      role="img"
      aria-label={name}
      title={name}
      data-beta=""
      // Badge's h-6, px-2.5 and chip radius sort after these utilities in the CSS, so the round
      // 20 px shape needs the important modifier to win (cx does not merge classes).
      className={cx("relative size-5! justify-center rounded-full! p-0!", className)}
      {...props}
    >
      <WandIcon className="size-3" />
      <span className="sr-only">{name}</span>
    </Badge>
  );
}

export type BetaBannerProps = Omit<AlertProps, "tone" | "title" | "children"> & {
  /** Defaults to BETA_COPY[locale].title. */
  title?: string;
  /** Defaults to BETA_COPY[locale].description. */
  description?: string;
};

/**
 * A notice that the page or feature is in preview: a warning Alert (role=status, polite) with a
 * title and a description. Inline by default; pass layout="banner" for a page-wide rule.
 */
export function BetaBanner({ title, description, locale = "en", ...props }: BetaBannerProps) {
  const copy = BETA_COPY[locale];
  return (
    <Alert tone="warning" locale={locale} title={title ?? copy.title} data-beta="" {...props}>
      {description ?? copy.description}
    </Alert>
  );
}
