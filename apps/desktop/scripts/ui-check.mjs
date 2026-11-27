import { mkdir } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { chromium } from "playwright";

const outDir = process.env.PENGUDECK_UI_OUT ?? path.join(os.tmpdir(), "pengudeck-ui");
await mkdir(outDir, { recursive: true });

const browser = await chromium.launch({ headless: true, channel: "chrome" });
const page = await browser.newPage({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1,
});

const errors = [];
page.on("console", (message) => {
  if (message.type() === "error") errors.push(`console: ${message.text()}`);
});
page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));

async function settle() {
  await page.mouse.move(720, 420);
  await page.waitForTimeout(220);
}

async function shot(name) {
  await settle();
  await page.screenshot({ path: `${outDir}/${name}.png`, fullPage: false });
}

await page.goto("http://localhost:3000", { waitUntil: "networkidle" });
await shot("01-connections-dark");

await page.getByText("prod-db-01", { exact: true }).click();
await shot("01b-connections-inspector");
await page.getByRole("button", { name: "Close details panel" }).click();
await settle();
await page.getByText("prod-api-01", { exact: true }).click();
await settle();
await page.getByRole("button", { name: "Close details panel" }).click();
await settle();

const title = await page.title();
const overflow = await page.evaluate(() => ({
  scrollWidth: document.documentElement.scrollWidth,
  clientWidth: document.documentElement.clientWidth,
  scrollHeight: document.documentElement.scrollHeight,
  clientHeight: document.documentElement.clientHeight,
}));

await page.getByRole("button", { name: "SFTP", exact: true }).click();
await shot("02-sftp-select-host");
await page.getByRole("button", { name: /prod-api-01/ }).first().click();
await page.waitForTimeout(250);
await page.screenshot({ path: `${outDir}/02a-connect-dialog.png`, fullPage: false });
await page.getByRole("button", { name: "Continue", exact: true }).click();
await page.waitForTimeout(1900);
await shot("02b-sftp-connected");
await page.getByRole("button", { name: "Project", exact: true }).click();
await shot("02c-project-dark");

await page.getByRole("button", { name: "New tab" }).click();
await page.getByRole("menuitem", { name: "Local terminal" }).click();
await page.getByRole("button", { name: "Show details panel" }).click();
await shot("02d-terminal-snippets");
await page.getByRole("button", { name: "Show themes" }).click();
await shot("02e-terminal-themes");
await page.getByRole("button", { name: /Midnight/ }).click();
await page.waitForTimeout(220);
await page.screenshot({ path: `${outDir}/02f-terminal-midnight.png`, fullPage: false });
await page.getByRole("button", { name: /PenguDeck Dark/ }).click();
await page.waitForTimeout(160);
await page.getByRole("button", { name: "Close details panel" }).click();
await settle();
await page.getByRole("button", { name: "Show sidebar" }).click();
await settle();

await page.getByRole("button", { name: "Databases", exact: true }).click();
await shot("03-database-dark");

await page.keyboard.press("Meta+k");
await page.waitForTimeout(250);
await page.screenshot({ path: `${outDir}/04-command-palette.png`, fullPage: false });
await page.keyboard.type("docker");
await page.waitForTimeout(150);
await page.keyboard.press("Enter");
await shot("05-docker-dark");

await page.getByRole("button", { name: "Kubernetes", exact: true }).click();
await shot("06-kubernetes-dark");

await page.getByRole("button", { name: "Monitoring", exact: true }).click();
await shot("07-monitoring-dark");

await page.keyboard.press("Meta+k");
await page.waitForTimeout(180);
await page.keyboard.type("go to git");
await page.keyboard.press("Enter");
await shot("08-git-dark");

await page.getByRole("button", { name: "Port forwarding", exact: true }).click();
await shot("09-ports-dark");

await page.keyboard.press("Meta+k");
await page.waitForTimeout(180);
await page.keyboard.type("go to debugging");
await page.keyboard.press("Enter");
await shot("10-debug-dark");

await page.getByRole("button", { name: "Settings", exact: true }).click();
await shot("11-settings-dark");

await page.getByRole("button", { name: "Appearance", exact: true }).click();
await page.getByRole("button", { name: /light/i }).click();
await shot("12-settings-light");

await page.getByRole("navigation", { name: "Main" }).getByRole("button", { name: "Hosts", exact: true }).click();
await shot("13-connections-light");

await page.getByRole("button", { name: "New tab" }).click();
await page.getByRole("menuitem", { name: "Local terminal" }).click();
await page.waitForTimeout(220);
await page.screenshot({ path: `${outDir}/14-terminal-light.png`, fullPage: false });

const duplicatePercent = (await page.locator("body").innerText()).includes("%%");

console.log(
  JSON.stringify(
    {
      title,
      errors,
      overflow,
      duplicatePercent,
      screenshots: outDir,
    },
    null,
    2,
  ),
);

await browser.close();
