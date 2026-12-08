/*
 * Records the demo video (docs/demo-script.md) with Playwright.
 *
 *   npm run build && npm run start      # in one terminal
 *   npm run record:demo                 # in another
 *
 * Writes recordings/paintbox-demo.webm. Set DEMO_URL to record another
 * server (default http://localhost:3000).
 *
 * The app runs in an iframe on a "stage" page served from the app's own
 * origin, so the clipboard works and the iframe can be resized smoothly to
 * show the tablet, phone and landscape layouts. A drawn cursor follows the
 * mouse, since Playwright's video has none.
 */
import { chromium } from "playwright";
import { mkdir, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const BASE = (process.env.DEMO_URL ?? "http://localhost:3000").replace(/\/$/, "");
const START = "/?colors=EEE8DF-D8A38C-B6363F-87294D-551B45";
const W = 1440;
const H = 900;
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const out = path.join(root, "recordings", "paintbox-demo.webm");
const tmp = path.join(root, "recordings", ".tmp");

const RESIZE_MS = 1100;

const STAGE = /* html */ `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<title>paintbox demo</title>
<style>
  html, body { margin: 0; height: 100%; overflow: hidden; background: #1d1f23; }
  body { display: grid; place-items: center; }
  #app {
    display: block; border: 0; background: #fff;
    width: ${W}px; height: ${H}px; border-radius: 0; opacity: 0;
    transition:
      width ${RESIZE_MS}ms cubic-bezier(0.4, 0, 0.2, 1),
      height ${RESIZE_MS}ms cubic-bezier(0.4, 0, 0.2, 1),
      border-radius ${RESIZE_MS}ms cubic-bezier(0.4, 0, 0.2, 1),
      box-shadow ${RESIZE_MS}ms cubic-bezier(0.4, 0, 0.2, 1),
      opacity 500ms cubic-bezier(0.4, 0, 0.2, 1);
  }
  #app.framed { border-radius: 28px; box-shadow: 0 24px 80px rgb(0 0 0 / 0.45); }
  #app.shown { opacity: 1; }
</style>
</head>
<body><iframe id="app" name="app" allow="clipboard-read; clipboard-write"></iframe></body>
</html>`;

/*
 * Runs in the stage and in the app's frame. The stage draws the cursor;
 * the app's frame passes its mouse moves and presses up to it.
 */
function cursorScript({ width, height }) {
  if (window.top !== window) {
    const forward = (type) => (event) => {
      const frame = window.frameElement?.getBoundingClientRect();
      if (!frame || !window.parent.__cursor) return;
      window.parent.__cursor(type, event.clientX + frame.left, event.clientY + frame.top);
    };
    addEventListener("mousemove", forward("move"), true);
    addEventListener("mousedown", forward("down"), true);
    addEventListener("mouseup", forward("up"), true);
    return;
  }
  if (location.pathname !== "/__stage") return;
  addEventListener("DOMContentLoaded", () => {
    const cursor = document.createElement("div");
    cursor.innerHTML = `
      <span class="ring"></span>
      <svg width="26" height="26" viewBox="0 0 24 24">
        <path d="M4 2.5v17.2l4.6-4.4 2.9 6.6 3-1.3-2.9-6.5h6.3z" fill="#111" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/>
      </svg>`;
    Object.assign(cursor.style, {
      position: "fixed", left: "0", top: "0", zIndex: "10", pointerEvents: "none",
      filter: "drop-shadow(0 2px 3px rgb(0 0 0 / 0.35))",
    });
    const ring = cursor.querySelector(".ring");
    Object.assign(ring.style, {
      position: "absolute", left: "-14px", top: "-14px", width: "32px", height: "32px",
      borderRadius: "50%", background: "rgb(255 255 255 / 0.55)", boxShadow: "0 0 0 2px rgb(0 0 0 / 0.25)",
      transform: "scale(0)", opacity: "0",
      transition: "transform 220ms cubic-bezier(0.4, 0, 0.2, 1), opacity 380ms cubic-bezier(0.4, 0, 0.2, 1)",
    });
    document.body.append(cursor);
    window.__cursor = (type, x, y) => {
      cursor.style.transform = `translate(${x - 4}px, ${y - 2}px)`;
      if (type === "down") Object.assign(ring.style, { transform: "scale(1)", opacity: "1" });
      if (type === "up") Object.assign(ring.style, { transform: "scale(1.3)", opacity: "0" });
    };
    addEventListener("mousemove", (event) => window.__cursor("move", event.clientX, event.clientY), true);
    window.__cursor("move", width * 0.7, height * 0.75);
  });
}

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: W, height: H },
  recordVideo: { dir: tmp, size: { width: W, height: H } },
  colorScheme: "light",
  reducedMotion: "no-preference",
});
await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: BASE });
await context.route(`${BASE}/__stage`, (route) => route.fulfill({ contentType: "text/html", body: STAGE }));
await context.addInitScript(cursorScript, { width: W, height: H });

const page = await context.newPage();
const wait = (ms) => page.waitForTimeout(ms);

await page.goto(`${BASE}/__stage`);
await page.evaluate((src) => (document.getElementById("app").src = src), BASE + START);
const app = page.frame({ name: "app" });
await app.waitForLoadState("load");
await app.getByRole("button", { name: "Generate", exact: true }).waitFor();
await wait(400);

/* The mouse: eased glides at about 60 steps a second, then a press. */
let mouse = { x: W * 0.7, y: H * 0.75 };

async function glide(x, y, ms = 650) {
  const from = mouse;
  const steps = Math.max(10, Math.round(ms / 16));
  const start = Date.now();
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const eased = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
    await page.mouse.move(from.x + (x - from.x) * eased, from.y + (y - from.y) * eased);
    const ahead = start + t * ms - Date.now();
    if (ahead > 0) await wait(ahead);
  }
  mouse = { x, y };
}

async function centre(locator) {
  await locator.waitFor({ state: "visible" });
  const box = await locator.boundingBox();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

async function hover(locator, ms) {
  const { x, y } = await centre(locator);
  await glide(x, y, ms);
}

async function click(locator, { after = 900, ms } = {}) {
  await hover(locator, ms);
  await wait(120);
  await page.mouse.down();
  await wait(90);
  await page.mouse.up();
  await wait(after);
}

async function scroll(dy, ms) {
  const steps = Math.round(ms / 40);
  for (let i = 0; i < steps; i++) {
    await page.mouse.wheel(0, dy / steps);
    await wait(40);
  }
}

async function resize(width, height, framed = true) {
  await page.evaluate(
    ([w, h, f]) => {
      const frame = document.getElementById("app");
      frame.classList.toggle("framed", f);
      Object.assign(frame.style, { width: `${w}px`, height: `${h}px` });
    },
    [width, height, framed],
  );
  await wait(RESIZE_MS + 200);
}

const generate = () => app.getByRole("button", { name: "Generate", exact: true });
const palettePanel = app.getByRole("tabpanel", { name: "Palette" });
const well = (i) => palettePanel.locator(":scope > div").nth(i);

/* 1. Open: the seeded palette fades in. */
await page.evaluate(() => document.getElementById("app").classList.add("shown"));
await wait(2600);

/* 2. Generate a few times: the pour. */
for (let i = 0; i < 3; i++) await click(generate(), { after: 1400, ms: i === 0 ? 900 : 300 });

/* 3. Palette types: hover to preview each, then use four of them. */
const typeGroup = app.getByRole("radiogroup", { name: "Palette type" });
for (const name of ["Random", "Monochrome", "Analogous", "Complementary", "Triadic"]) {
  await hover(typeGroup.getByRole("radio", { name }), 450);
  await wait(650);
}
for (const name of ["Monochrome", "Analogous", "Complementary", "Triadic"]) {
  await click(typeGroup.getByRole("radio", { name }), { after: name === "Monochrome" ? 1300 : 700 });
  await click(generate(), { after: 1600 });
}

/* 4. Lock Buttons and Text, then generate around them. */
await click(well(2).getByRole("button", { name: "Lock" }), { after: 600 });
await click(well(4).getByRole("button", { name: "Lock" }), { after: 700 });
await click(generate(), { after: 1500 });
await click(generate(), { after: 1600 });

/* 5. Undo (with its tooltip), Undo, Redo. */
const undo = app.getByRole("button", { name: "Undo" });
await hover(undo);
await wait(1300);
await click(undo, { after: 1300, ms: 200 });
await click(undo, { after: 1300, ms: 200 });
await click(app.getByRole("button", { name: "Redo" }), { after: 1500 });

/* 6. Copy one hex code. */
await click(well(2).getByRole("button", { name: /^Copy #/ }), { after: 2000 });

/* 7. Copy palette: CSS variables, then a link. */
const copyPalette = app.getByRole("button", { name: "Copy palette" });
await click(copyPalette, { after: 900 });
await click(app.getByRole("menuitemradio", { name: /CSS variables/ }), { after: 2000 });
await click(copyPalette, { after: 900 });
await click(app.getByRole("menuitemradio", { name: /A link to this palette/ }), { after: 2000 });
const link = await app.evaluate(() => navigator.clipboard.readText());
if (!link.includes("?colors=")) throw new Error(`Expected a palette link on the clipboard, got: ${link}`);

/* 8. Preview: scroll Fellside, generate (the cross-fade), then the dark version. */
await click(app.getByRole("tab", { name: "Preview" }), { after: 1400 });
await hover(app.getByLabel("Sample page"), 700);
await scroll(1400, 2600);
await wait(600);
await click(generate(), { after: 1800 });
await click(app.getByRole("button", { name: "Dark preview" }), { after: 1600 });
await hover(app.getByLabel("Sample page"), 600);
await scroll(-900, 1800);
await wait(1000);
await click(app.getByRole("button", { name: "Dark preview" }), { after: 900 });

/* 9. Back to Palette, generate, then open the copied link: its colours come back. */
await click(app.getByRole("tab", { name: "Palette" }), { after: 1100 });
await click(generate(), { after: 1500 });
await page.evaluate(() => document.getElementById("app").classList.remove("shown"));
await wait(550);
await page.evaluate((src) => (document.getElementById("app").src = src), link);
await app.waitForLoadState("load");
await generate().waitFor();
await wait(300);
await page.evaluate(() => document.getElementById("app").classList.add("shown"));
await wait(2200);

/* 10. Layouts: tablet, phone (with its Palette type menu), phone on its side. */
await glide(W - 60, H - 40, 500);
await resize(820, 840);
await wait(1400);
await click(generate(), { after: 1600 });
await glide(W - 60, H - 40, 400);
await resize(390, 800);
await wait(1200);
await click(app.getByRole("button", { name: /Palette type/ }), { after: 1300 });
await click(app.getByRole("radio", { name: /Monochrome/ }), { after: 800 });
await click(generate(), { after: 1600 });
await glide(W - 60, H - 40, 400);
await resize(800, 380);
await wait(1200);
await click(generate(), { after: 1600 });
await glide(W - 60, H - 40, 400);
await resize(W, H, false);
await wait(900);

/* 11. One last Generate, hold, fade out. */
await click(generate(), { after: 2400, ms: 900 });
await page.evaluate(() => document.getElementById("app").classList.remove("shown"));
await wait(800);

const video = page.video();
await context.close();
await mkdir(path.dirname(out), { recursive: true });
await video.saveAs(out);
await browser.close();
await rm(tmp, { recursive: true, force: true });
console.log(`Saved ${path.relative(root, out)}`);
