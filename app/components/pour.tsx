"use client";

import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type Ref } from "react";
import { motionEase, motionMs } from "../lib/motion";

/** Props for each layer: spread them onto the element the render function returns. */
type LayerProps = {
  ref?: Ref<HTMLDivElement>;
  inert?: boolean;
  "aria-hidden"?: boolean;
  style: CSSProperties;
};

type PourProps = {
  /** The colour shown. When it changes, the new one pours in over the old. */
  hex: string;
  /** The well's place in the row: its pour starts this many staggers (60ms) after the first's. */
  index: number;
  /** On the well, e.g. to size it in the row. */
  className?: string;
  /** Draws the well in a colour, e.g. a Swatch. Spread `layer` onto its root element. */
  children: (hex: string, layer: LayerProps) => ReactNode;
};

// Both layers share the one grid cell, the new one on top.
const stacked: CSSProperties = { gridArea: "1 / 1" };

/*
 * New colours arriving: the pour. When `hex` changes, the well draws the
 * new colour on top of the old one and reveals it from the top down, as
 * if poured in: slow (380ms) with the standard easing, starting 60ms
 * after the well before it (`index`). Everything on the swatch comes with
 * its colour, so the hex code and its ink switch as the pour passes them.
 * With reduced motion on, it happens in a single frame.
 *
 * The new colour is always the same element (only the old one comes and
 * goes), so focus, the copy tick and the Lock state carry on through the
 * pour. The old colour underneath is inert and hidden from screen
 * readers while it shows, so there's only ever one set of controls. A
 * colour that doesn't change (a locked one) doesn't pour.
 */
export function Pour({ hex, index, className, children }: PourProps) {
  const [current, setCurrent] = useState(hex);
  // The colour being poured over, while the pour runs.
  const [below, setBelow] = useState<string | null>(null);
  const live = useRef<HTMLDivElement>(null);

  // A new colour: the one showing goes underneath. (Adjusting state while rendering, so
  // both layers are there before the first paint.)
  if (hex !== current) {
    setBelow(current);
    setCurrent(hex);
  }

  const pouring = below !== null;
  // Before paint, so the new colour never flashes in full first.
  useLayoutEffect(() => {
    if (!pouring || !live.current) return;
    const animation = live.current.animate([{ clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0)" }], {
      duration: motionMs("--duration-paintbox-slow"),
      delay: index * motionMs("--paintbox-pour-stagger"),
      easing: motionEase(),
      // Hidden until its turn comes.
      fill: "backwards",
    });
    animation.onfinish = () => setBelow(null);
    // A newer colour arriving mid-pour starts again from the one showing.
    return () => animation.cancel();
  }, [current, index, pouring]);

  return (
    <div
      className={["grid grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)]", className].filter(Boolean).join(" ")}
    >
      {below !== null ? children(below, { inert: true, "aria-hidden": true, style: stacked }) : null}
      {children(current, { ref: live, style: stacked })}
    </div>
  );
}
