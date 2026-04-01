import { createTV } from "tailwind-variants";

// Re-exported so components take `tv` and its types from this one file.
export type { VariantProps } from "tailwind-variants";

/**
 * The project's `tv`, taught the custom `--text-*` scale from `global.css`.
 *
 * Without it tailwind-merge reads `text-body-sm` as a colour and drops it whenever a `text-paper` sits beside it.
 */
export const tv = createTV({
  twMergeConfig: {
    extend: {
      theme: {
        // Every size name of the `--text-*` scale.
        text: [
          "display-2xl",
          "display-xl",
          "display-lg",
          "display-md",
          "display-sm",
          "heading-xl",
          "heading-lg",
          "heading-md",
          "heading-sm",
          "title-lg",
          "title-md",
          "title-sm",
          "lede",
          "body-lg",
          "body",
          "body-sm",
          "caption",
          "label",
          "label-sm",
          "label-xs",
        ],
      },
    },
  },
});
