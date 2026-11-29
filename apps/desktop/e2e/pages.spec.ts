import { expect, test } from "./fixtures";
import {
  bridgeCalls,
  gotoHosts,
  installTauriBridge,
  makeHost,
  waitForBridgeCommand,
} from "./tauri-bridge";

const HOST = makeHost({
  id: "activity-host",
  name: "activity-host",
  host: "activity.example",
  user: "tester",
});

test.describe("logs and known hosts", () => {
  test("records real session activity and clears logs", async ({ page }) => {
    await installTauriBridge(page, { hosts: [HOST] });
    await gotoHosts(page);

    await page.getByRole("button", { name: "Connect to activity-host" }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Open terminal" })
      .click();
    await expect(page.locator(".xterm")).toBeVisible();
    await expect(page.getByText("Welcome to tester@activity.example")).toBeVisible();

    await page.getByRole("button", { name: "Back to Hosts" }).click();
    await page.getByRole("button", { name: "Logs", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Logs" })).toBeVisible();
    await expect(
      page.getByText("Session opened for tester@activity.example."),
    ).toBeVisible();
    await expect(page.getByText("Session closed.")).toHaveCount(0);

    await page
      .getByRole("button", { name: "Close activity-host terminal" })
      .click();
    await expect(page.getByText("Session closed.")).toBeVisible();

    await page.getByRole("button", { name: "Clear logs" }).click();
    const dialog = page.getByRole("alertdialog");
    await dialog.getByRole("button", { name: "Clear logs" }).click();
    await expect(page.getByText("No activity yet")).toBeVisible();
  });

  test("lists, searches, and refreshes the local known hosts file", async ({
    page,
  }) => {
    await installTauriBridge(page, {
      hosts: [],
      knownHosts: {
        path: "/Users/test/.ssh/known_hosts",
        entries: [
          {
            host: "edge.example",
            keyType: "ssh-ed25519",
            fingerprint: "SHA256:edgefingerprint",
            hashed: false,
            line: 3,
          },
          {
            host: "edge.example",
            keyType: "ssh-rsa",
            fingerprint: "SHA256:edgersafingerprint",
            hashed: false,
            line: 4,
          },
          {
            host: "Hashed entry",
            keyType: "ecdsa-sha2-nistp256",
            fingerprint: "SHA256:hashedfingerprint",
            hashed: true,
            marker: "@cert-authority",
            line: 9,
          },
        ],
        truncated: false,
      },
    });
    await gotoHosts(page);

    await page.getByRole("button", { name: "Known hosts", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "Known Hosts" }),
    ).toBeVisible();
    await waitForBridgeCommand(page, "known_hosts_list");
    await expect(page.getByText("edge.example")).toBeVisible();
    await expect(page.getByText("SHA256:edgefingerprint")).toBeVisible();
    await expect(page.getByText("Hashed entry")).toBeVisible();
    await page
      .getByRole("button", { name: "edge.example, 2 keys" })
      .click();
    await expect(page.getByText("SHA256:edgersafingerprint")).toBeVisible();
    await expect(page.getByText("@cert-authority")).toBeVisible();
    await expect(page.getByText("/Users/test/.ssh/known_hosts")).toBeVisible();

    await page.getByLabel("Filter known hosts").fill("edge");
    await expect(page.getByText("edge.example")).toBeVisible();
    await expect(page.getByText("Hashed entry")).toHaveCount(0);

    await page.getByRole("button", { name: "Refresh" }).click();
    await expect
      .poll(async () => (await bridgeCalls(page, "known_hosts_list")).length)
      .toBe(2);
  });

  test("shows an empty known-hosts state", async ({ page }) => {
    await installTauriBridge(page, {
      hosts: [],
      knownHosts: {
        path: "/Users/test/.ssh/known_hosts",
        entries: [],
        truncated: false,
      },
    });
    await gotoHosts(page);
    await page.getByRole("button", { name: "Known hosts", exact: true }).click();
    await expect(page.getByText("No known hosts yet")).toBeVisible();
    await expect(page.getByRole("button", { name: "Refresh" })).toBeEnabled();
  });
});

test("paginates grouped known hosts and shows the page range", async ({
  page,
}) => {
  const entries = Array.from({ length: 12 }, (_, index) => ({
    host: `host-${String(index + 1).padStart(2, "0")}`,
    keyType: "ssh-ed25519",
    fingerprint: `SHA256:host${String(index + 1).padStart(2, "0")}`,
    hashed: false,
    line: index + 1,
  }));
  await installTauriBridge(page, {
    hosts: [],
    knownHosts: {
      path: "/Users/test/.ssh/known_hosts",
      entries,
      truncated: false,
    },
  });
  await gotoHosts(page);
  await page.getByRole("button", { name: "Known hosts", exact: true }).click();

  await expect(page.getByText("12 hosts · 12 keys")).toBeVisible();
  await expect(page.getByText("Showing 1–10 of 12")).toBeVisible();
  await expect(page.getByText("host-01", { exact: true })).toBeVisible();
  await expect(page.getByText("host-11", { exact: true })).toHaveCount(0);

  await page.getByRole("button", { name: "Next page" }).click();
  await expect(page.getByText("Showing 11–12 of 12")).toBeVisible();
  await expect(page.getByText("host-11", { exact: true })).toBeVisible();
  await expect(page.getByText("host-12", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Next page" })).toBeDisabled();

  await page.getByRole("button", { name: "Previous page" }).click();
  await expect(page.getByText("Showing 1–10 of 12")).toBeVisible();
});

test("browser preview hides desktop-only pages and database fixtures", async ({
  page,
}) => {
  await installTauriBridge(page, { native: false, hosts: [] });
  await gotoHosts(page);

  await expect(
    page.getByRole("button", { name: "Known hosts", exact: true }),
  ).toHaveCount(0);

  await page.getByRole("button", { name: "Databases", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Databases" })).toBeVisible();
  await expect(page.getByText("No database connections")).toBeVisible();
  await expect(page.getByText("Production", { exact: true })).toHaveCount(0);
  await expect(page.getByText("New connection", { exact: true })).toHaveCount(0);
});
