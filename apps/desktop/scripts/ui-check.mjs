import { mkdir } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { chromium } from "playwright";

const outDir = process.env.SHACHI_UI_OUT ?? path.join(os.tmpdir(), "shachi-ui");
await mkdir(outDir, { recursive: true });

const browser = await chromium.launch({ headless: true, channel: "chrome" });
const page = await browser.newPage({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1,
});


// UI test fixture only. Runtime host data comes from the persisted store.
const testHosts = [
  {
    id: "prod-api-01",
    name: "prod-api-01",
    host: "10.24.8.14",
    user: "deploy",
    port: 22,
    auth: "ed25519",
    status: "online",
    group: "Production",
    tags: ["api", "node"],
    latency: 18,
    os: "Ubuntu 24.04 LTS",
    region: "ap-southeast-1",
    uptime: "42d 6h",
    cpu: 42,
    memory: 68,
    disk: 54,
    lastUsed: "2m ago",
    fingerprint: "SHA256:8mQ2k9Vd",
    shell: "zsh",
    capabilities: {
      docker: { available: true, version: "27.5.1" },
      kubernetes: {
        available: true,
        version: "v1.31.2",
        context: "prod-ap-southeast-1",
        namespace: "payments",
      },
    },
  },
  {
    id: "prod-db-01",
    name: "prod-db-01",
    host: "10.24.8.21",
    user: "postgres",
    port: 22,
    auth: "ed25519",
    status: "online",
    group: "Production",
    tags: ["postgres", "data"],
    latency: 22,
    os: "Ubuntu 24.04 LTS",
    region: "ap-southeast-1",
    uptime: "42d 6h",
    cpu: 31,
    memory: 74,
    disk: 61,
    lastUsed: "12m ago",
    fingerprint: "SHA256:J1pLq4Tz",
    shell: "bash",
    capabilities: {
      docker: { available: false },
      kubernetes: { available: false },
    },
  },
  {
    id: "staging-web",
    name: "staging-web",
    host: "10.24.12.8",
    user: "deploy",
    port: 22,
    auth: "agent",
    status: "online",
    group: "Staging",
    tags: ["web", "nginx"],
    latency: 34,
    os: "Debian 12",
    region: "ap-southeast-1",
    uptime: "12d 2h",
    cpu: 24,
    memory: 48,
    disk: 39,
    lastUsed: "1h ago",
    fingerprint: "SHA256:V7cRm2Ay",
    shell: "bash",
    capabilities: {
      docker: { available: true, version: "25.0.3" },
      kubernetes: { available: false },
    },
  },
  {
    id: "edge-cache-01",
    name: "edge-cache-01",
    host: "10.24.16.4",
    user: "ops",
    port: 22,
    auth: "ed25519",
    status: "degraded",
    group: "Production",
    tags: ["edge", "redis"],
    latency: 86,
    os: "Alpine 3.21",
    region: "ap-southeast-1",
    uptime: "8d 14h",
    cpu: 77,
    memory: 52,
    disk: 33,
    lastUsed: "3h ago",
    fingerprint: "SHA256:Pl0sx8Hn",
    shell: "ash",
    capabilities: {
      docker: { available: false },
      kubernetes: { available: false },
    },
  },
  {
    id: "dev-tools",
    name: "dev-tools",
    host: "10.24.20.9",
    user: "alex",
    port: 22,
    auth: "password",
    status: "offline",
    group: "Development",
    tags: ["tools", "sandbox"],
    latency: 0,
    os: "Ubuntu 22.04 LTS",
    region: "local",
    uptime: "4d 1h",
    cpu: 0,
    memory: 0,
    disk: 0,
    lastUsed: "2d ago",
    fingerprint: "SHA256:H3tKb6Lw",
    shell: "zsh",
    capabilities: {
      docker: { available: false },
      kubernetes: { available: false },
    },
  },
];

await page.addInitScript((seed) => {
  localStorage.setItem("shachi-connections", JSON.stringify(seed));
}, {
  state: {
    hosts: testHosts,
    folders: ["Production", "Staging", "Development"],
  },
  version: 1,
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

await page.getByRole("button", { name: "Connect to prod-api-01" }).click();
await page.waitForTimeout(250);
await page.screenshot({ path: `${outDir}/01c-connect-dialog.png`, fullPage: false });
await page
  .getByRole("dialog")
  .getByRole("button", { name: "Open terminal" })
  .click();
await page.waitForTimeout(400);
await page.getByRole("button", { name: "Show sidebar" }).click();
await shot("01d-connected-sidebar");

const title = await page.title();
const overflow = await page.evaluate(() => ({
  scrollWidth: document.documentElement.scrollWidth,
  clientWidth: document.documentElement.clientWidth,
  scrollHeight: document.documentElement.scrollHeight,
  clientHeight: document.documentElement.clientHeight,
}));

await page.getByRole("button", { name: "SFTP", exact: true }).click();
await shot("02-sftp-desktop-only");
await page.keyboard.press("Meta+k");
await page.getByRole("combobox", { name: "Search commands" }).fill("project");
await page.keyboard.press("Enter");
await settle();
await shot("02c-project-dark");

await page.getByRole("button", { name: "New tab" }).click();
await page.getByRole("menuitem", { name: "SSH terminal" }).click();
await page.getByRole("button", { name: "Show details panel" }).click();
await shot("02d-terminal-snippets");
await page.getByRole("button", { name: "Show themes" }).click();
await shot("02e-terminal-themes");
await page.getByRole("button", { name: /Midnight/ }).click();
await page.waitForTimeout(220);
await page.screenshot({ path: `${outDir}/02f-terminal-midnight.png`, fullPage: false });
await page.getByRole("button", { name: /Shachi Dark/ }).click();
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

await page.keyboard.press("Meta+k");
await page.getByRole("combobox", { name: "Search commands" }).fill("kubernetes");
await page.keyboard.press("Enter");
await shot("06-kubernetes-dark");

await page.keyboard.press("Meta+k");
await page.getByRole("combobox", { name: "Search commands" }).fill("monitoring");
await page.keyboard.press("Enter");
await shot("07-monitoring-dark");

await page.keyboard.press("Meta+k");
await page.getByRole("combobox", { name: "Search commands" }).fill("port forwarding");
await page.keyboard.press("Enter");
await shot("08-ports-dark");

await page.getByRole("button", { name: "Settings", exact: true }).click();
await shot("09-settings-dark");

await page.getByRole("button", { name: "Appearance", exact: true }).click();
await page.getByRole("button", { name: /light/i }).click();
await shot("10-settings-light");

await page.getByRole("button", { name: "Back to app menu" }).click();
await page.getByRole("navigation", { name: "Main" }).waitFor();
await shot("11-connections-light");

await page.getByRole("button", { name: "New tab" }).click();
await page.getByRole("menuitem", { name: "SSH terminal" }).click();
await page.waitForTimeout(220);
await page.screenshot({ path: `${outDir}/12-terminal-light.png`, fullPage: false });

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
