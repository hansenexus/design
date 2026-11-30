import type { ThemePackDefinition } from "@hansenexus/ui";

/**
 * bargsten's live look (design#251), the pack's default: data-theme="bargsten". Recipes only,
 * no skins. Light only: bargsten has no dark mode.
 */
export const bargsten: ThemePackDefinition = { id: "bargsten" };

/** Every direction of the pack, the default first. */
export const directions: readonly ThemePackDefinition[] = [bargsten];
