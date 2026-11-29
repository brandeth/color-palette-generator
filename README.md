# paintbox

A colour palette generator. Make five-colour palettes, lock the colours you like, and see them at work on a sample web page before you copy them out.

Built with Next.js 16, React 19 and Tailwind CSS 4.

## What it does

- **Generate** a palette of five colours, one per role on the sample page: Page, Cards, Buttons, Footer and Text.
- **Pick a palette type**: Random, Monochrome, Analogous, Complementary or Triadic. A new pick waits for the next Generate, and the caption says so.
- **Lock** any colour to keep it through the next Generate. New colours are built around the most colourful locked one, so they fit together.
- **Undo and Redo** step through earlier palettes. Locked colours stay put, and the palette type those colours were made with is selected again.
- **Copy** a single hex code, or the whole palette as CSS variables, hex codes or a link. The link (`/?colors=EEE8DF-D8A38C-B6363F-87294D-551B45`) opens those exact colours.
- **Preview** the palette on Fellside, a made-up walking site, with a dark version that swaps the page and its text.

Colours are generated in OKLCH, where lightness matches what the eye sees. Each role keeps a fixed lightness whatever the hue, so the Text colour always reads on the Page colour. Colours outside sRGB are brought back in by lowering their chroma.

### Keyboard

| Key | Does |
| --- | --- |
| Space | Generate (when focus isn't on a control) |
| Ctrl+Z / ⌘Z | Undo |
| Ctrl+Shift+Z / ⇧⌘Z, or Ctrl+Y | Redo |
| Arrow keys | Move between tabs, palette types and menu options |
| Escape | Close a menu |

## Pages

| Route | What's there |
| --- | --- |
| `/` | The generator |
| `/sample` | The Fellside sample page on its own |
| `/design-system` | Tokens (colour, type, spacing, radius, effects, motion) and every component in its states. Kept out of search results. |

## Layouts

Every screen is laid out in CSS, so nothing jumps on load:

- **Desktop** (64rem and up): five tall swatches in a row, with the palette types and Generate underneath.
- **Tablet** (48–64rem): five wide rows, the types as a row of cells, and icon-only header buttons.
- **Phone** (below 48rem): compact rows, a Palette type button that opens a menu, and the tabs on their own line.
- **Phone on its side** (landscape, up to 30rem tall): the colours beside a 176px rail of controls (`paintbox-landscape:` variant).

## Motion

Every transition uses the motion tokens in `app/styles/motion.css`:

| Token | Value | Used for |
| --- | --- | --- |
| fast | 120ms | The delay before a tooltip shows |
| base | 220ms | Hover, press and selection changes, the toast, tooltips |
| slow | 380ms | New colours arriving: the pour, and the sample page cross-fade |
| standard | `cubic-bezier(0.4, 0, 0.2, 1)` | Every transition |

New colours pour into each swatch from the top, each starting 60ms after the one before, while the sample page cross-fades. Hold times live in `app/lib/motion.ts`: the copy tick lasts 1.2s, a toast 1.6s, and the Copy palette menu stays open 600ms after a copy.

With reduced motion on, every duration and delay is 0, so each change happens in a single frame. Hold times stay as they are.

## Accessibility

- Tabs, radio groups and menus follow the WAI-ARIA patterns, with roving focus and the arrow keys.
- Keyboard focus always shows a ring, which is built to read on any swatch colour.
- Toasts are read out through one polite status region, without moving focus.
- Icon-only buttons have names and keyboard shortcuts (`aria-keyshortcuts`), plus tooltips on devices that can hover.
- The swatch ink (dark or white) is whichever has more contrast with the colour.

## Getting started

You'll need Node.js 20.9 or later.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

| Script | Does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Build for production |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint |

## Project structure

```
app/
  page.tsx                 The generator (reads ?colors= from the link)
  sample/                  The sample page route
  design-system/           Tokens and component demos
  components/
    palette-app.tsx        The generator: history, locks, views, keyboard
    swatch.tsx, lock-button.tsx, copy-hex.tsx, …
    sample-page/           Fellside and its illustrations
    pour.tsx               The pour animation for new colours
    toaster.tsx            One toast at a time, in a status region
  lib/
    palette.ts             Generating, formatting and reading palettes
    motion.ts              Motion tokens and hold times for code
  styles/                  Design tokens: colour, type, spacing, radius, effects, motion
  icon.svg, favicon.ico, apple-icon.png
```

## Design tokens

Tokens are Tailwind theme variables with a `paintbox-` prefix, for example:

- `p-paintbox-200` and `gap-paintbox-150` for spacing
- `rounded-paintbox-12` for radius
- `shadow-paintbox-lg` for shadows
- `duration-paintbox-base` and `ease-paintbox-standard` for motion
- `text-preset-7-bold` for type

Colours switch with the light and dark themes on their own. See `/design-system` for the full set.
