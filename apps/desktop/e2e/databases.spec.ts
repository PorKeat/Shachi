import { expect, test, type Page } from "./fixtures";
import {
  bridgeCalls,
  bridgeHandle,
  gotoHosts,
  installTauriBridge,
  makeHost,
} from "./tauri-bridge";

const MOD = process.platform === "darwin" ? "Meta" : "Control";

const HOST = makeHost({
  id: "db-host",
  name: "db-host",
  host: "db.example",
  user: "deploy",
  os: "Ubuntu 24.04 LTS",
});

const POSTGRES = {
  id: "postgresql:127.0.0.1:5432",
  engine: "postgresql" as const,
  label: "PostgreSQL",
  version: "16.2",
  status: "running" as const,
  address: "127.0.0.1:5432",
  host: "127.0.0.1",
  port: 5432,
  socket: "/var/run/postgresql/.s.PGSQL.5432",
  client: "psql",
  clientCommand:
    'psql -h "/var/run/postgresql" -p 5432 -U postgres',
  processRunning: true,
  portListening: true,
};

const REDIS = {
  id: "redis:127.0.0.1:6379",
  engine: "redis" as const,
  label: "Redis",
  version: "7.2.4",
  status: "installed" as const,
  address: "127.0.0.1:6379",
  host: "127.0.0.1",
  port: 6379,
  client: "redis-cli",
  clientCommand: "redis-cli -h 127.0.0.1 -p 6379",
  processRunning: false,
  portListening: false,
};

function databasesTab(page: Page) {
  return page
    .getByRole("group", { name: "Open host tabs" })
    .getByRole("button", { name: "Databases", exact: true });
}

async function openDatabases(page: Page) {
  await gotoHosts(page);
  await page.getByRole("button", { name: "Connect to db-host" }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Open terminal" })
    .click();
  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("button", { name: "Databases", exact: true })
    .click();
}

test.describe("host database detection", () => {
  test("is host-scoped and detects connectable database servers", async ({
    page,
  }) => {
    await installTauriBridge(page, {
      hosts: [HOST],
      databases: [POSTGRES, REDIS],
    });
    await gotoHosts(page);

    await expect(
      page.getByRole("button", { name: "Databases", exact: true }),
    ).toHaveCount(0);

    await page.keyboard.press(`${MOD}+k`);
    await page.getByRole("combobox", { name: "Search commands" }).fill("databases");
    await expect(page.getByText(/No matches for/)).toBeVisible();
    await page.keyboard.press("Escape");

    await openDatabases(page);

    const main = page.getByRole("main");
    await expect(databasesTab(page)).toHaveAttribute("aria-current", "page");
    await expect(
      main.getByRole("heading", { name: "Databases" }),
    ).toBeVisible();
    await expect(main.getByText("2 detected · 1 running")).toBeVisible();
    await expect(
      main.getByRole("heading", { name: "PostgreSQL" }),
    ).toBeVisible();
    await expect(main.getByText("v16.2")).toBeVisible();
    await expect(main.getByText("127.0.0.1:5432")).toBeVisible();
    await expect(main.getByText("running", { exact: true })).toBeVisible();
    await expect(
      main.getByRole("heading", { name: "Redis" }),
    ).toBeVisible();
    await expect(main.getByText("installed", { exact: true })).toBeVisible();
    await expect(main.getByText("v7.2.4")).toBeVisible();

    await main.getByRole("button", { name: "Connect" }).first().click();
    const sheet = page.getByRole("dialog");
    await expect(
      sheet.getByRole("heading", { name: "Connect to PostgreSQL" }),
    ).toBeVisible();
    await expect(
      sheet.getByText('psql -h "/var/run/postgresql" -p 5432 -U postgres'),
    ).toBeVisible();

    await sheet.getByRole("button", { name: "Open terminal" }).click();
    await expect(databasesTab(page)).toBeVisible();
    await expect(
      page
        .getByRole("group", { name: "Open host tabs" })
        .getByRole("button", { name: "db-host", exact: true }),
    ).toHaveAttribute("aria-current", "page");
    await expect
      .poll(async () => (await bridgeHandle(page)).clipboardWrites.at(-1) ?? "")
      .toContain('psql -h "/var/run/postgresql" -p 5432 -U postgres');
    expect(await bridgeCalls(page, "ssh_database_scan")).toHaveLength(1);
  });

  test("shows an explicit empty and error state", async ({ page }) => {
    await installTauriBridge(page, { hosts: [HOST], databases: [] });
    await openDatabases(page);
    await expect(
      page.getByText("No database servers detected", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText(/Checked PostgreSQL, MySQL\/MariaDB, Redis, and MongoDB/),
    ).toBeVisible();

    await page.getByRole("button", { name: "Refresh" }).click();
    await expect
      .poll(async () => (await bridgeCalls(page, "ssh_database_scan")).length)
      .toBeGreaterThanOrEqual(2);
  });

  test("surfaces a scan failure", async ({ page }) => {
    await installTauriBridge(page, {
      hosts: [HOST],
      databaseScanError: "Permission denied (publickey).",
    });
    await openDatabases(page);
    await expect(
      page.getByText("Could not scan databases", { exact: true }),
    ).toBeVisible();
    await expect(page.getByText("Permission denied (publickey).")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Try again" }),
    ).toBeVisible();
  });

  test("does not fake detection in the browser preview", async ({ page }) => {
    await installTauriBridge(page, { native: false, hosts: [HOST] });
    await gotoHosts(page);
    await page.getByRole("button", { name: "Connect to db-host" }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Open terminal" })
      .click();
    await page
      .getByRole("navigation", { name: "Main" })
      .getByRole("button", { name: "Databases", exact: true })
      .click();
    await expect(
      page.getByText("Desktop database detection required", { exact: true }),
    ).toBeVisible();
    expect(await bridgeCalls(page, "ssh_database_scan")).toHaveLength(0);
  });
});
