"use client";

import type { ComponentProps, MouseEvent } from "react";
import { IconCheck, IconCopy } from "./icons";
import { toastMessages } from "./toast-messages";
import { useCopy } from "./use-copy";

type CopyHexProps = Omit<ComponentProps<"button">, "children"> & {
  /** The colour's hex code as shown, e.g. "#EEE8DF". */
  hex: string;
  /**
   * The swatch the button sits on. "light" (default): dark ink
   * (on-swatch-dark, #1B1F24) for light colours. "dark": white ink
   * (on-swatch-light) for dark colours. The same in both page themes.
   */
  swatch?: "light" | "dark";
  /**
   * "large" (default): the code in Text Preset 4 (28px), 186px wide on #EEE8DF.
   * "small": the code in Text Preset 5 (22px), 145px wide on #EEE8DF.
   * Both 40px tall; the width follows the code, as in the design.
   */
  size?: "large" | "small";
  /**
   * Show the copy icon (default). false: just the code, for tight spots
   * such as the Strip swatch; the button still copies, and announces it.
   */
  icon?: boolean;
  /**
   * 32px tall instead of 40, for the Row Compact swatch. Everything else
   * stays the same size; the 36px circle overhangs by 2px top and bottom,
   * as in the design.
   */
  compact?: boolean;
  /** Show the copied look (the checkmark) regardless of clicks, e.g. in examples. */
  copied?: boolean;
};

// As in the design: the code sits in a box with 4px either side that
// hugs it, so the button is as wide as the code needs.
const sizeClasses = {
  // 8 + (4 + 122 + 4) + 4 + 36 + 8 = 186 for #EEE8DF; 183 for #B6363F.
  large: {
    button: "px-paintbox-100",
    code: "px-paintbox-050 text-preset-4 underline-offset-1",
    circle: "size-[2.25rem]",
  },
  // 4 + (4 + 97 + 4) + 4 + 28 + 4 = 145 for #EEE8DF; 142 for #B6363F.
  small: {
    button: "px-paintbox-050",
    code: "px-paintbox-050 text-preset-5 underline-offset-2",
    circle: "size-[1.75rem]",
  },
};

// Ink, plus the circle's hover fill: that ink at 15%, so it tints the swatch.
const colorClasses = {
  light: {
    ink: "text-on-swatch-dark",
    circle: "group-enabled:group-hover:bg-on-swatch-dark-hover",
  },
  dark: {
    ink: "text-on-swatch-light",
    circle: "group-enabled:group-hover:bg-on-swatch-light-hover",
  },
};

/*
 * Copies a colour's hex code. Sits on the colour's swatch, so its ink
 * follows the swatch (see `swatch`), not the page theme.
 *
 * Large size, default state: 40px tall, padding 8 at the sides, gap 4.
 * The hex code in Text Preset 4 (Funnel Display SemiBold 28px,
 * uppercase) with 4px either side, then the 20px copy icon centred in a
 * 36px circle (the circle shows on hover). The width follows the code:
 * 186px for #EEE8DF (8 + 4 + 122 + 4 + 4 + 36 + 8), 183px for #B6363F.
 * No border or background, so the swatch shows through; both in the
 * ink colour. Pill-shaped, for the focus ring.
 *
 * Hover (anywhere on the button): the code gets a 2px underline in the
 * ink, 1px below the baseline, and the icon's circle fills with the ink
 * at 15% (on-swatch-dark-hover or on-swatch-light-hover): #CECAC3 on
 * #EEE8DF, #6F3C61 on #561A45. Nothing moves. Only on enabled buttons,
 * and only on devices that can hover.
 *
 * Focus (keyboard only, :focus-visible): a dark / white / dark ring
 * round the pill that reads on any swatch, so it ignores `swatch`: 2px
 * dark (on-swatch-dark), 3px white (on-swatch-light), 2px dark, all
 * outside the button (200 × 54 with the ring). Drawn with box-shadow and
 * outline, so nothing moves. The code and icon keep the swatch's ink.
 *
 * Copied: clicking writes the code to the clipboard and shows the
 * "Copied #EEE8DF" toast, and the copy icon turns into a 20px checkmark
 * (IconCheck) in the same spot, at once, for 1.2s; then it turns back,
 * at once. While the tick shows there's no hover look (no underline, no
 * circle), even with the pointer still over it; the code stays put.
 * Clicking again copies again and restarts the 1.2s. If the clipboard
 * refuses, the "Couldn't copy #EEE8DF. Try again." toast shows and there's
 * no tick. `copied` forces the look.
 *
 * Motion: the underline comes and goes at once; the hover circle fades in
 * and out over base (220ms) with the standard easing (instant with
 * reduced motion).
 *
 * Small size: the same 40px height, states and focus ring, with the code
 * in Text Preset 5 (Funnel Display Bold 22px, uppercase) with 4px either
 * side and the same 20px icon in a 28px circle: padding 4 at the sides,
 * gap 4, 145px wide for #EEE8DF (4 + 4 + 97 + 4 + 4 + 28 + 4). The hover
 * underline is 2px, 2px below the baseline.
 *
 * Without the icon (`icon={false}`): just the code with its padding,
 * e.g. 113px for #EEE8DF at the small size (4 + 4 + 97 + 4 + 4). Hover
 * underlines the code; there's no copied look on the button, only the
 * toast.
 *
 * Compact (`compact`): 32px tall instead of 40, for the Row Compact
 * swatch. The code and circle keep their size, so the 36px circle
 * overhangs the pill by 2px top and bottom, as in the design.
 *
 * Its accessible name is "Copy #EEE8DF": a hidden "Copy" before the
 * code says what it does. The toast is read out after a copy, so the
 * button doesn't announce anything itself.
 */
export function CopyHex({
  hex,
  swatch = "light",
  size = "large",
  icon = true,
  compact = false,
  copied: forceCopied = false,
  className,
  onClick,
  ...props
}: CopyHexProps) {
  const colors = colorClasses[swatch];
  const sizes = sizeClasses[size];
  const { copied: justCopied, copy } = useCopy();
  const copied = forceCopied || justCopied;

  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    onClick?.(event);
    if (!event.defaultPrevented) {
      copy(hex, {
        copied: toastMessages.copiedHex(hex),
        failed: toastMessages.copyHexFailed(hex),
      });
    }
  }

  return (
    <button
      type="button"
      className={[
        "group inline-flex shrink-0 cursor-pointer items-center gap-paintbox-050 whitespace-nowrap",
        compact ? "h-paintbox-400" : "h-paintbox-500",
        "rounded-paintbox-full",
        sizes.button,
        colors.ink,
        // Dark 7px ring with a white 3px outline 2px out: dark/white/dark.
        "focus-visible:ring-7 focus-visible:ring-on-swatch-dark",
        "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-on-swatch-light",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      onClick={handleClick}
      {...props}
    >
      <span className="sr-only">Copy </span>
      {/* While the tick shows, no hover look: the tick says it all. */}
      <span className={[sizes.code, "decoration-2", copied ? "" : "group-enabled:group-hover:underline"].join(" ")}>
        {hex}
      </span>
      {icon ? (
        // Circle around the icon; fades in on hover (base, standard). The copy is instant:
        // the circle goes at once with the tick.
        <span
          className={[
            "flex items-center justify-center rounded-paintbox-full",
            sizes.circle,
            copied ? "" : ["transition-[background-color] duration-paintbox-base ease-paintbox-standard", colors.circle].join(" "),
          ].join(" ")}
        >
          {copied ? <IconCheck /> : <IconCopy />}
        </span>
      ) : null}
    </button>
  );
}
