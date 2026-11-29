import { expect, test } from "./fixtures";
import {
  bridgeCalls,
  gotoHosts,
  installTauriBridge,
  makeHost,
} from "./tauri-bridge";

const HOST = makeHost({
  id: "monitor-host",
  name: "monitor-host",
  host: "monitor.example",
  user: "deploy",
  os: "Ubuntu 24.04 LTS",
});

const GIB = 1024 ** 3;

test.describe("live host monitoring", () => {
  test("reads real metrics and refreshes on demand", async ({ page }) => {
    await installTauriBridge(page, {
      hosts: [HOST],
      monitor: {
        cpuPercent: 42.4,
        cpuCores: 8,
        loadAverage: "0.82 / 0.74 / 0.61",
        memoryPercent: 68.1,
        memoryUsedBytes: Math.round(10.9 * GIB),
        memoryTotalBytes: 16 * GIB,
        diskPercent: 54,
        diskUsedBytes: 43 * GIB,
        diskTotalBytes: 80 * GIB,
        networkRxBytesPerSec: 1_258_291,
        networkTxBytesPerSec: 368_640,
        uptimeSeconds: 42 * 86_400 + 6 * 3_600,
        disks: [
          {
            filesystem: "/dev/sda1",
            mount: "/",
            usedPercent: 54,
            usedBytes: 43 * GIB,
            totalBytes: 80 * GIB,
          },
          {
            filesystem: "/dev/sdb1",
            mount: "/var/log",
            usedPercent: 38,
            usedBytes: 4 * GIB,
            totalBytes: 10 * GIB,
          },
        ],
        processes: [
          {
            pid: 1842,
            name: "node",
            user: "deploy",
            cpu: 18.2,
            memory: 12.4,
            state: "running",
          },
          {
            pid: 902,
            name: "postgres",
            user: "postgres",
            cpu: 8.1,
            memory: 18.2,
            state: "sleeping",
          },
          {
            pid: 1430,
            name: "dockerd",
            user: "root",
            cpu: 3.4,
            memory: 4.1,
            state: "running",
          },
        ],
      },
    });
    await gotoHosts(page);
    await page.getByRole("button", { name: "Connect to monitor-host" }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Open terminal" })
      .click();
    await page
      .getByRole("navigation", { name: "Main" })
      .getByRole("button", { name: "Monitoring", exact: true })
      .click();

    const main = page.getByRole("main");
    await expect(
      main.getByRole("heading", { name: "Monitoring" }),
    ).toBeVisible();
    await expect(main.getByText("42%", { exact: true }).first()).toBeVisible();
    await expect(
      main.getByText("8 vCPU · load 0.82"),
    ).toBeVisible();
    await expect(main.getByText("68%", { exact: true }).first()).toBeVisible();
    await expect(main.getByText("10.9 GB / 16.0 GB")).toBeVisible();
    await expect(main.getByText("54%", { exact: true }).first()).toBeVisible();
    await expect(main.getByText("43.0 GB / 80.0 GB")).toBeVisible();
    await expect(main.getByText("1.6 MB/s")).toBeVisible();
    await expect(
      main.getByText("in 1.2 MB/s · out 360 KB/s"),
    ).toBeVisible();
    await expect(main.getByText("node", { exact: true })).toBeVisible();
    await expect(main.getByText("postgres", { exact: true }).first()).toBeVisible();
    await expect(main.getByText("/var/log", { exact: true })).toBeVisible();
    await expect(main.getByText("42d 6h")).toBeVisible();

    await expect
      .poll(async () => (await bridgeCalls(page, "ssh_monitor_snapshot")).length)
      .toBeGreaterThanOrEqual(1);
    const before = (await bridgeCalls(page, "ssh_monitor_snapshot")).length;
    await page.getByRole("button", { name: "Refresh" }).click();
    await expect
      .poll(async () => (await bridgeCalls(page, "ssh_monitor_snapshot")).length)
      .toBeGreaterThan(before);
  });

  test("shows a clear error when metrics cannot be read", async ({ page }) => {
    await installTauriBridge(page, {
      hosts: [HOST],
      monitorError: "Permission denied (publickey).",
    });
    await gotoHosts(page);
    await page.getByRole("button", { name: "Connect to monitor-host" }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Open terminal" })
      .click();
    await page
      .getByRole("navigation", { name: "Main" })
      .getByRole("button", { name: "Monitoring", exact: true })
      .click();

    await expect(
      page.getByText("Could not read live metrics", { exact: true }),
    ).toBeVisible();
    await expect(page.getByText("Permission denied (publickey).")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Try again" }),
    ).toBeVisible();
  });

  test("does not fake live metrics in the browser preview", async ({ page }) => {
    await installTauriBridge(page, { native: false, hosts: [HOST] });
    await gotoHosts(page);
    await page.getByRole("button", { name: "Connect to monitor-host" }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Open terminal" })
      .click();
    await page
      .getByRole("navigation", { name: "Main" })
      .getByRole("button", { name: "Monitoring", exact: true })
      .click();

    await expect(
      page.getByText("Desktop monitoring required", { exact: true }),
    ).toBeVisible();
    expect(await bridgeCalls(page, "ssh_monitor_snapshot")).toHaveLength(0);
  });
});
