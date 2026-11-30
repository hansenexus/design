import type { ThemePackDefinition } from "@hansenexus/ui";

/**
 * elbe-akustik's live look (design#260), the pack's default: data-theme="elbe-akustik". Recipes
 * only, no skins. Light only: the app pins light mode, and its admin, intern and display
 * surfaces read the same values.
 */
export const elbeAkustik: ThemePackDefinition = { id: "elbe-akustik" };

/** Every direction of the pack, the default first. */
export const directions: readonly ThemePackDefinition[] = [elbeAkustik];
