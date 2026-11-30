import { Slot } from "radix-ui";
import type { ComponentProps } from "react";
import { cx, focusRing } from "./cx";

export type ButtonVariant =
  | "primary"
  | "accent"
  | "secondary"
  | "outline"
  | "ghost"
  | "danger"
  | "link";
export type ButtonSize = "xs" | "sm" | "md" | "lg" | "icon-xs" | "icon-sm" | "icon" | "icon-lg";

const VARIANT: Record<ButtonVariant, string> = {
  primary:
    "bg-hn-action-primary text-hn-action-primary-ink border-hn-action-primary hover:bg-hn-action-primary-hover hover:border-hn-action-primary-hover",
  /** A second brand action (design#253): action.accent, which a theme pack sets; the core aliases primary. */
  accent:
    "bg-hn-action-accent text-hn-action-accent-ink border-hn-action-accent hover:bg-hn-action-accent-hover hover:border-hn-action-accent-hover",
  secondary: "bg-transparent text-hn-ink-primary border-hn-line-strong hover:bg-hn-surface-raised",
  /** Like secondary, on an opaque card fill: holds its edge over rows, media and tinted panels. */
  outline:
    "bg-hn-surface-card text-hn-ink-primary border-hn-line-strong hover:bg-hn-surface-raised",
  ghost:
    "bg-transparent text-hn-ink-body border-transparent hover:bg-hn-surface-raised hover:text-hn-ink-primary",
  danger:
    "bg-hn-action-danger text-hn-action-danger-ink border-hn-action-danger hover:brightness-110",
  /**
   * Text in action.text with no fill or frame, underlined on hover (design#252, the shadcn
   * `link`). It takes LINK_SIZE, not SIZE: no control height, no padding, no minimum target.
   */
  link: "bg-transparent text-hn-action-text border-transparent underline-offset-4 hover:text-hn-action-text-hover hover:underline",
};

/**
 * The selected look of an option button (design#253): `aria-pressed` on secondary, outline or
 * ghost paints the action.selected* tokens. Every class carries the aria-pressed variant and the
 * hover pair adds hover on top, so it outranks the variant's own fill and hover by specificity,
 * never by stylesheet order.
 */
const SELECTED =
  "aria-pressed:bg-hn-action-selected aria-pressed:text-hn-action-selected-ink aria-pressed:border-hn-action-selected-line " +
  "aria-pressed:hover:bg-hn-action-selected-hover aria-pressed:hover:text-hn-action-selected-ink";

const SELECTABLE: ReadonlySet<ButtonVariant> = new Set(["secondary", "outline", "ghost"]);

// Height, padding, text, radius (design#243 recipe tokens), gap and icon size live here, not in the base classes: cx appends without merging, so
// two utilities for one property would race on stylesheet order. Compact and icon sizes never
// drop below the density's minimum target (min-h-hn-target, min-w-hn-target).
const SIZE: Record<ButtonSize, string> = {
  xs: "h-hn-control-xs gap-1 rounded-hn-control-item px-hn-control-pad-xs text-hn-control-xs [&_svg]:size-3.5",
  sm: "h-hn-control-sm gap-1.5 rounded-hn-control-button px-hn-control-pad-sm text-hn-control-sm [&_svg]:size-4",
  md: "h-hn-control-md gap-2 rounded-hn-control-button px-hn-control-pad-md text-hn-control-md [&_svg]:size-4",
  lg: "h-hn-control-lg gap-2 rounded-hn-control-button px-hn-control-pad-lg text-hn-control-lg [&_svg]:size-4",
  "icon-xs": "size-hn-control-xs min-w-hn-target rounded-hn-control-item p-0 [&_svg]:size-3.5",
  "icon-sm": "size-hn-control-sm min-w-hn-target rounded-hn-control-button p-0 [&_svg]:size-4",
  icon: "size-hn-control-md min-w-hn-target rounded-hn-control-button p-0 [&_svg]:size-4",
  "icon-lg": "size-hn-control-lg min-w-hn-target rounded-hn-control-button p-0 [&_svg]:size-5",
};

/**
 * Sizes of the `link` variant: type size, gap and icon size only. A link sits inline in copy, so
 * it carries no control height, no horizontal padding and no min-h-hn-target; the icon sizes
 * keep the matching text size. The radius only shapes the focus outline.
 */
const LINK_SIZE: Record<ButtonSize, string> = {
  xs: "gap-1 rounded-hn-sm px-0 text-hn-control-xs [&_svg]:size-3.5",
  sm: "gap-1.5 rounded-hn-sm px-0 text-hn-control-sm [&_svg]:size-4",
  md: "gap-2 rounded-hn-sm px-0 text-hn-control-md [&_svg]:size-4",
  lg: "gap-2 rounded-hn-sm px-0 text-hn-control-lg [&_svg]:size-4",
  "icon-xs": "rounded-hn-sm p-0 text-hn-control-xs [&_svg]:size-3.5",
  "icon-sm": "rounded-hn-sm p-0 text-hn-control-sm [&_svg]:size-4",
  icon: "rounded-hn-sm p-0 text-hn-control-md [&_svg]:size-4",
  "icon-lg": "rounded-hn-sm p-0 text-hn-control-lg [&_svg]:size-5",
};

export type ButtonProps = ComponentProps<"button"> & {
  /**
   * `accent` is the second brand colour (action.accent). Colour comes from the variant and the
   * tokens only: `className` is appended without merging, so a colour utility there races the
   * variant's on stylesheet order. On secondary, outline and ghost, `aria-pressed` shows the
   * selected look (action.selected*). `link` is inline text in action.text (design#252): no
   * height, padding or minimum target, so it sits in a sentence; use it with `asChild` on a link.
   */
  variant?: ButtonVariant;
  /** `icon-*` sizes are square and hold one icon: give them an `aria-label`. */
  size?: ButtonSize;
  /** Render the child element (a link, say) with the button's look. */
  asChild?: boolean;
};

export function Button({
  variant = "primary",
  size = "md",
  asChild = false,
  className,
  type,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot.Root : "button";
  const link = variant === "link";
  return (
    <Comp
      type={asChild ? undefined : (type ?? "button")}
      data-variant={variant}
      data-size={size}
      className={cx(
        "inline-flex shrink-0 cursor-pointer items-center justify-center whitespace-nowrap border font-hn-sans font-semibold no-underline",
        "transition-colors duration-(--hn-duration-fast) motion-reduce:transition-none",
        "disabled:pointer-events-none disabled:opacity-50 [&_svg]:shrink-0",
        !link && "min-h-hn-target",
        focusRing,
        VARIANT[variant],
        SELECTABLE.has(variant) && SELECTED,
        link ? LINK_SIZE[size] : SIZE[size],
        className
      )}
      {...props}
    />
  );
}
