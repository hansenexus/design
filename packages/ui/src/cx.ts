/** Joins class names, dropping falsy parts. Later classes do not override earlier ones by order. */
export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

/**
 * The one focus treatment: a solid 2 px focus.ring outline, 2 px off the control.
 *
 * Tailwind 4's outline-2 reads its style from --tw-outline-style, which outline-hidden (like
 * outline-none) sets to none, so focus-visible:outline-solid is what makes the ring draw
 * (design#274). outline-hidden rather than outline-none keeps a transparent outline in
 * forced-colors mode, where the focused ring is drawn in the system colour.
 */
export const focusRing =
  "outline-hidden focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hn-focus-ring";
