import { expect, test } from "./fixtures";
import {
  bridgeCalls,
  gotoHosts,
  installTauriBridge,
  makeHost,
  waitForBridgeCommand,
} from "./tauri-bridge";

const HOST = makeHost({
  id: "shell-host",
  name: "shell-host",
  host: "shell.example",
  user: "tester",
});

const MOD = process.platform === "darwin" ? "Meta" : "Control";

test.describe("app shell", () => {
  test("notifications start empty", async ({ page }) => {
    await installTauriBridge(page, { hosts: [] });
    await gotoHosts(page);

    await page.getByRole("button", { name: "Notifications" }).click();
    await expect(page.getByText("No notifications yet")).toBeVisible();
    await expect(page.getByText("Deployment finished")).toHaveCount(0);
  });

  test("the command palette searches live hosts and opens a terminal", async ({
    page,
  }) => {
    await installTauriBridge(page, { hosts: [HOST] });
    await gotoHosts(page);
    await expect(
      page.getByText("shell-host", { exact: true }).first(),
    ).toBeVisible();

    await page.keyboard.press(`${MOD}+k`);
    const input = page.getByRole("combobox", { name: "Search commands" });
    await expect(input).toBeVisible();
    await input.fill("shell-host");
    await expect(
      page.getByRole("option", { name: /Connect to shell-host/ }),
    ).toBeVisible();
    await page.keyboard.press("Enter");

    await expect(page.locator(".xterm")).toBeVisible();
    await expect(page.getByText("Welcome to tester@shell.example")).toBeVisible();
    const open = await waitForBridgeCommand(page, "ssh_session_open");
    expect((open.args.request as { host: string }).host).toBe("shell.example");
  });

  test("the command palette hides unavailable infrastructure", async ({
    page,
  }) => {
    await installTauriBridge(page, {
      hosts: [HOST],
      capabilities: {
        "shell.example": {
          docker: { available: false },
          kubernetes: { available: false },
        },
      },
    });
    await gotoHosts(page);
    await waitForBridgeCommand(page, "ssh_probe_capabilities");
    await expect(
      page.getByRole("button", { name: "Docker", exact: true }),
    ).toHaveCount(0);

    await page.keyboard.press(`${MOD}+k`);
    const input = page.getByRole("combobox", { name: "Search commands" });
    await input.fill("docker");
    await expect(page.getByRole("option", { name: /Docker/ })).toHaveCount(0);
    await expect(page.getByText(/No matches for/)).toBeVisible();
    expect((await bridgeCalls(page, "ssh_probe_capabilities")).length).toBe(1);
  });

  test("the command palette navigates to available infrastructure", async ({
    page,
  }) => {
    await installTauriBridge(page, {
      hosts: [HOST],
      capabilities: {
        "shell.example": {
          docker: { available: true, version: "27.5.1" },
          kubernetes: { available: false },
        },
      },
    });
    await gotoHosts(page);
    await waitForBridgeCommand(page, "ssh_probe_capabilities");
    await expect(
      page.getByRole("button", { name: "Docker", exact: true }),
    ).toHaveCount(0);

    await page.getByRole("button", { name: "Connect to shell-host" }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Open terminal" })
      .click();
    await expect(page.locator(".xterm")).toBeVisible();
    await page.getByRole("button", { name: "Show sidebar" }).click();
    await expect(
      page.getByRole("button", { name: "Docker", exact: true }),
    ).toBeVisible();

    await page.keyboard.press(`${MOD}+k`);
    await page.getByRole("combobox", { name: "Search commands" }).fill("docker");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { name: "Docker" })).toBeVisible();
  });
});

test.describe("native macOS chrome", () => {
  test.use({
    userAgent:
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko)",
  });

  test("reserves space beside the traffic lights", async ({ page }) => {
    await installTauriBridge(page, { hosts: [] });
    await gotoHosts(page);

    await expect(page.locator("html")).toHaveAttribute("data-native", "true");
    await expect(page.locator("html")).toHaveAttribute("data-platform", "macos");
    const inset = page.locator(".pd-window-inset");
    await expect(inset).toBeVisible();
    expect(
      await inset.evaluate((element) => getComputedStyle(element).width),
    ).toBe("64px");
    expect(
      await page
        .getByRole("banner")
        .evaluate((element) => getComputedStyle(element).height),
    ).toBe("56px");
  });
});

test("command palette keeps its footer clear of the scroll area", async ({
  page,
}) => {
  await installTauriBridge(page, { hosts: [HOST] });
  await gotoHosts(page);
  await page.getByRole("button", { name: "Connect to shell-host" }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Open terminal" })
    .click();
  await expect(page.locator(".xterm")).toBeVisible();
  await page.keyboard.press(`${MOD}+k`);

  const list = page.locator('[data-slot="command-list"]');
  const footer = page.locator('[data-slot="command-footer"]');
  await expect(list).toBeVisible();
  await expect(footer).toBeVisible();

  const listBox = await list.boundingBox();
  const footerBox = await footer.boundingBox();
  expect(listBox).not.toBeNull();
  expect(footerBox).not.toBeNull();
  expect(listBox!.y + listBox!.height).toBeLessThanOrEqual(footerBox!.y + 0.5);

  const metrics = await list.evaluate((element) => ({
    scrollHeight: element.scrollHeight,
    clientHeight: element.clientHeight,
  }));
  expect(metrics.scrollHeight).toBeGreaterThan(metrics.clientHeight);

  await page.getByRole("option", { name: /New connection/ }).last().scrollIntoViewIfNeeded();
  await expect(footer).toBeVisible();
  await expect
    .poll(async () => (await footer.boundingBox())?.y ?? 0)
    .toBe(footerBox!.y);
});
