/*
 * The motion tokens (app/styles/motion.css) for animations run from code. They're read
 * from the page's CSS variables each time, so reduced motion (where they're all 0) and
 * any change to the tokens apply here too. Browser only.
 */

/*
 * Hold times: how long a state stays before it changes back on its own. They aren't
 * motion, so reduced motion keeps them.
 */
/** The copy tick (Copy Hex's checkmark) after a copy. */
export const COPY_TICK_MS = 1200;
/** The Copy palette menu after a format is copied: its tick shows, then it closes. */
export const COPY_MENU_HOLD_MS = 600;
/** A toast, from when it appears until it starts to go (paused while hovered). */
export const TOAST_MS = 1600;

/** A time token in milliseconds, e.g. motionMs("--duration-paintbox-slow") → 380 (0 with reduced motion). */
export function motionMs(name: string): number {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const amount = parseFloat(value);
  if (Number.isNaN(amount)) return 0;
  return value.endsWith("ms") ? amount : value.endsWith("s") ? amount * 1000 : amount;
}

/** The standard easing, as a CSS timing function. */
export function motionEase(): string {
  return (
    getComputedStyle(document.documentElement).getPropertyValue("--ease-paintbox-standard").trim() ||
    "cubic-bezier(0.4, 0, 0.2, 1)"
  );
}
