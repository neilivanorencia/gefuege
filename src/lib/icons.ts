import iconoir from "@iconify-json/iconoir/icons.json";
import { getIconData, iconToSVG } from "@iconify/utils";

/** Every Iconoir icon name, so a typo fails the type check instead of rendering nothing. */
export type IconName = keyof typeof iconoir.icons;

/** An icon ready to drop into an `<svg>`. */
interface IconMarkup {
  viewBox: string;
  body: string;
}

/**
 * Looks up an Iconoir icon at build time.
 *
 * Lives in a `.ts` module rather than `icon.astro` because ESLint's type information cannot see types exported from Astro files.
 * @param name - The Iconoir icon name.
 * @returns The viewBox and inner markup, with every stroke set not to scale.
 * @throws When the icon set has no icon by that name.
 */
export function iconMarkup(name: IconName): IconMarkup {
  const data = getIconData(iconoir, name);
  if (!data) throw new Error(`Iconoir has no icon named "${name}".`);
  const { attributes, body } = iconToSVG(data);
  return {
    viewBox: attributes.viewBox,
    // A non-scaling stroke keeps every icon at the same 1.5px line, whatever size it renders at.
    body: body.replaceAll("<path", '<path vector-effect="non-scaling-stroke"'),
  };
}
