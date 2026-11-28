import { readFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const root = path.resolve(import.meta.dirname, "../../..");
const source = path.join(root, "brand", "source", "shachi-icon.png");
const output = path.join(root, "brand", "source", "shachi-icon-rounded.png");

const image = (await readFile(source)).toString("base64");
const browser = await chromium.launch({ channel: "chrome", headless: true });
const page = await browser.newPage({
  viewport: { width: 1024, height: 1024 },
  deviceScaleFactor: 1,
});

await page.setContent(
  `<style>
    html, body { margin: 0; padding: 0; background: transparent; overflow: hidden; }
    .tile { width: 1024px; height: 1024px; border-radius: 224px; overflow: hidden; }
    img { display: block; width: 1024px; height: 1024px; object-fit: cover; }
  </style>
  <div class="tile"><img src="data:image/png;base64,${image}" /></div>`,
  { waitUntil: "load" },
);
await page.screenshot({
  path: output,
  omitBackground: true,
  clip: { x: 0, y: 0, width: 1024, height: 1024 },
});
await browser.close();

console.log(`Rendered ${path.relative(root, output)}`);
