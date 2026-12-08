# Demo video script

A shot list for a short screen recording of paintbox, about 90 seconds long. It has no narration, captions or subtitles, so every feature has to show on screen.

## Before you record

- **Use a production build.** `npm run dev` shows the Next.js dev indicator in the corner, and a production build doesn't:

  ```bash
  npm run build
  npm run start
  ```

- **Leave Windows animations on.** If Settings → Accessibility → Visual effects → Animation effects is off, the app treats it as reduced motion. The pour and the cross-fade then won't play.
- **Clean up the browser.** Use a fresh profile or a guest window, hide the bookmarks bar, set zoom to 100% and close other tabs. Turn on Do Not Disturb so no notifications pop up.
- **Fix the window size**, for example 1440×900 or 1920×1080, and record only that window.
- **Choose the opening palette** so the first frame is deliberate:
  `http://localhost:3000/?colors=EEE8DF-D8A38C-B6363F-87294D-551B45`
- **Click rather than use keys.** Without captions, Space and Ctrl+Z don't show up on screen. Click the buttons for each beat that matters.
- **Pause about 1 second after each action.** The pour takes about 0.6s across all five swatches, and a toast stays up for 1.6s.

## Shot list

| # | Time | What to do | What it shows |
| --- | --- | --- | --- |
| 1 | 0:00–0:04 | Open on the seeded link and hold still | Desktop layout: five tall swatches and their role labels |
| 2 | 0:04–0:12 | Click **Generate** 3 times, pausing between clicks | The staggered pour |
| 3 | 0:12–0:30 | Move the mouse across the palette types slowly. Click **Monochrome**, wait for "Press Generate to use it", then Generate. Do the same for **Analogous**, **Complementary** and **Triadic** | Hovering previews a type's name and description, a pick waits for Generate, and each type gives a different kind of palette |
| 4 | 0:30–0:42 | Lock **Buttons** and **Text**, then Generate twice | Locked colours stay, and the others are built around them |
| 5 | 0:42–0:50 | Hover over **Undo** until its tooltip shows, click Undo twice, then **Redo** once | Going back through history, with the palette type selected again |
| 6 | 0:50–0:54 | Click the copy icon on one swatch | The copy tick and the "Copied #…" toast |
| 7 | 0:54–1:02 | Open **Copy palette** and choose CSS variables. Open it again and choose Link | The menu and two toasts |
| 8 | 1:02–1:20 | Switch to the **Preview** tab and scroll Fellside slowly. Click Generate once, then turn on **Dark preview** | The palette on a real page, the cross-fade, and the dark version |
| 9 | 1:20–1:26 | Open a new tab, paste the copied link and press Enter | The link opens the same colours |
| 10 | 1:26–1:40 | Go back to Palette and drag the window narrower: desktop, then tablet, then phone. On phone, open the **Palette type** menu | The responsive layouts, which reflow live because they're all CSS |
| 11 | 1:40–1:45 | Widen the window again, click Generate once more and hold | The closing frame |

### Optional extras

- **All-locked toast:** lock all five colours and press Generate.
- **Phone on its side:** a separate short clip in DevTools device mode at 667×375.
- **Design system:** a slow scroll of `/design-system` for a "how it's built" cut.

## Recording it with Playwright

`scripts/record-demo.mjs` plays this shot list in Chromium and saves `recordings/paintbox-demo.webm` (1440×900, about 1:55). Run a production build first, then the script:

```bash
npm run build
npm run start
npm run record:demo
```

Set `DEMO_URL` if the server isn't on `http://localhost:3000`. The app runs in an iframe on a dark stage, so the tablet, phone and landscape layouts are shown by resizing it smoothly. A drawn cursor follows the mouse and shows each click, since Playwright's video has none. The palettes are random, so each run looks a little different.

## Recording on Windows

Snipping Tool (Win+Shift+R) and Xbox Game Bar (Win+G) only record MP4. For WebM, record with OBS, or record MP4 and convert it with ffmpeg. `-an` drops the audio track, since the video has no narration:

```bash
ffmpeg -i demo.mp4 -c:v libvpx-vp9 -crf 32 -b:v 0 -an demo.webm
```

Before the real take, do a rehearsal run to settle on palettes you like. If a Generate gives you an ugly palette mid-take, click Undo and carry on; it reads as part of the demo.
