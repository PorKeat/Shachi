import { expect, test, type Page } from "./fixtures";
import {
  bridgeCalls,
  gotoHosts,
  installTauriBridge,
  makeHost,
  waitForBridgeCommand,
} from "./tauri-bridge";

const HOST = makeHost({
  id: "cap-host",
  name: "cap-host",
  host: "cap.example",
  user: "tester",
});

const OTHER_HOST = makeHost({
  id: "cap-other",
  name: "cap-other",
  host: "other.example",
  user: "tester",
});

const AVAILABLE = {
  docker: { available: true, version: "27.5.1" },
  kubernetes: {
    available: true,
    version: "v1.31.2",
    context: "e2e-context",
    namespace: "e2e-namespace",
  },
  system: {
    name: "Ubuntu 24.04.1 LTS",
    distro: "ubuntu",
    version: "24.04",
    kernel: "Linux 6.8.0",
  },
};

async function openInspector(page: Page) {
  await page
    .getByRole("main")
    .getByText("cap-host", { exact: true })
    .first()
    .click();
  await expect(
    page.getByRole("button", { name: "Hide details panel" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Show details" }),
  ).toBeVisible();
}

test.describe("host capability probes", () => {
  test("a successful probe reveals Docker and Kubernetes details", async ({
    page,
  }) => {
    await installTauriBridge(page, {
      hosts: [HOST],
      capabilities: { "cap.example": AVAILABLE },
    });
    await gotoHosts(page);

    await waitForBridgeCommand(page, "ssh_probe_capabilities");
    await expect(page.locator('[data-distro="ubuntu"]').first()).toBeVisible();
    await expect
      .poll(async () =>
        page.evaluate(() => {
          const saved = localStorage.getItem("shachi-connections");
          if (!saved) return "";
          const state = JSON.parse(saved) as {
            state?: { hosts?: Array<{ distro?: string; os?: string }> };
          };
          return state.state?.hosts?.[0]?.distro ?? "";
        }),
      )
      .toBe("ubuntu");
    await expect(
      page.getByRole("button", { name: "Docker", exact: true }),
    ).toHaveCount(0);

    await page.getByRole("button", { name: "Connect to cap-host" }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Open terminal" })
      .click();
    await expect(page.locator(".xterm")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Docker", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Kubernetes", exact: true }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Back to Hosts" }).click();
    await openInspector(page);
    await expect(page.getByText("27.5.1")).toBeVisible();
    await expect(page.getByText("v1.31.2")).toBeVisible();
    await expect(page.getByText("Not available")).toHaveCount(0);
  });

  test("a probe does not make an idle host appear online", async ({ page }) => {
    const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
    await installTauriBridge(page, {
      hosts: [{ ...HOST, lastUsed: twoHoursAgo }],
      capabilities: { "cap.example": AVAILABLE },
    });
    await gotoHosts(page);
    await waitForBridgeCommand(page, "ssh_probe_capabilities");

    await expect(page.getByText("Last connected 2h ago")).toBeVisible();
    await expect(
      page.getByRole("button", {
        name: /^cap-host, offline, Last connected 2h ago/,
      }),
    ).toBeVisible();
    await expect(page.getByText("online", { exact: true })).toHaveCount(0);
  });

  test("a failed probe shows Check failed and hides infrastructure nav", async ({
    page,
  }) => {
    await installTauriBridge(page, {
      hosts: [HOST],
      capabilities: { "cap.example": { error: "Permission denied (publickey)." } },
    });
    await gotoHosts(page);

    await waitForBridgeCommand(page, "ssh_probe_capabilities");
    await expect(
      page.getByRole("button", { name: "Docker", exact: true }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Kubernetes", exact: true }),
    ).toHaveCount(0);

    await openInspector(page);
    await expect(page.getByText("Check failed", { exact: true })).toHaveCount(2);
    await expect(page.getByText("Not checked")).toHaveCount(0);
    await expect(page.getByText("Not detected")).toBeVisible();

    const before = (await bridgeCalls(page, "ssh_probe_capabilities")).length;
    await page.getByRole("button", { name: "Detect" }).click();
    await expect
      .poll(async () => (await bridgeCalls(page, "ssh_probe_capabilities")).length)
      .toBe(before + 1);
  });

  test("probe results are cached per host and target", async ({ page }) => {
    await installTauriBridge(page, {
      hosts: [HOST, OTHER_HOST],
      capabilities: {
        "cap.example": AVAILABLE,
        "other.example": {
          docker: { available: false },
          kubernetes: { available: false },
        },
      },
    });
    await gotoHosts(page);

    await waitForBridgeCommand(page, "ssh_probe_capabilities");
    await expect.poll(async () => {
      return (await bridgeCalls(page, "ssh_probe_capabilities")).length;
    }).toBe(1);

    await page.getByRole("button", { name: "Connect to cap-host" }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Open terminal" })
      .click();
    await expect(page.locator(".xterm")).toBeVisible();
    await page.waitForTimeout(350);
    expect((await bridgeCalls(page, "ssh_probe_capabilities")).length).toBe(1);

    await page.getByRole("button", { name: "Back to Hosts" }).click();
    await page
      .getByRole("main")
      .getByText("cap-other", { exact: true })
      .first()
      .click();
    await expect.poll(async () => {
      return (await bridgeCalls(page, "ssh_probe_capabilities")).length;
    }).toBe(2);

    await page
    .getByRole("main")
    .getByText("cap-host", { exact: true })
    .first()
    .click();
    await page.waitForTimeout(350);
    expect((await bridgeCalls(page, "ssh_probe_capabilities")).length).toBe(2);
  });

  test("shows checking state before the probe resolves", async ({ page }) => {
    await installTauriBridge(page, {
      hosts: [HOST],
      capabilityDelayMs: 6_000,
      capabilities: { "cap.example": AVAILABLE },
    });
    await gotoHosts(page);
    await page.getByRole("button", { name: "Connect to cap-host" }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Open terminal" })
      .click();
    await expect(page.locator(".xterm")).toBeVisible();

    const checkingDocker = page.getByRole("button", {
      name: "Docker, checking availability",
    });
    await expect(checkingDocker).toBeVisible();
    await expect(checkingDocker).toBeDisabled();
    await expect(
      page.getByRole("button", { name: "Docker", exact: true }),
    ).toHaveCount(0);

    await expect(
      page.getByRole("button", { name: "Docker", exact: true }),
    ).toBeVisible({ timeout: 10_000 });
  });

  test("a failed probe does not prevent opening a terminal", async ({ page }) => {
    await installTauriBridge(page, {
      hosts: [HOST],
      capabilities: { "cap.example": { error: "host unreachable" } },
    });
    await gotoHosts(page);

    await page.getByRole("button", { name: "Connect to cap-host" }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Open terminal" })
      .click();
    await expect(page.locator(".xterm")).toBeVisible();
    await expect(
      page.getByText("Welcome to tester@cap.example"),
    ).toBeVisible();
  });
});
