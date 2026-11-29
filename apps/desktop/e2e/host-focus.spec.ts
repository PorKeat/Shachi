import { expect, test } from "./fixtures";
import {
  gotoHosts,
  installTauriBridge,
  makeHost,
} from "./tauri-bridge";

const SESSION_HOST = makeHost({
  id: "session-host",
  name: "session-host",
  host: "session.example",
  user: "deploy",
  os: "Ubuntu 24.04 LTS",
  latency: 18,
});

const OTHER_HOST = makeHost({
  id: "other-host",
  name: "other-host",
  host: "other.example",
  user: "ops",
  os: "Debian 12",
});

const MOD = process.platform === "darwin" ? "Meta" : "Control";

test.describe("connected host focus", () => {
  test("the sidebar and host pages stay pinned to the connected host", async ({
    page,
  }) => {
    await installTauriBridge(page, {
      hosts: [SESSION_HOST, OTHER_HOST],
      capabilities: {
        "session.example": {
          docker: { available: true, version: "27.5.1" },
          kubernetes: { available: false },
        },
        "other.example": {
          docker: { available: false },
          kubernetes: {
            available: true,
            version: "v1.31.2",
            context: "other-context",
            namespace: "other",
          },
        },
      },
    });
    await gotoHosts(page);

    await expect(page.getByText("This host", { exact: true })).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Disconnect from session-host" }),
    ).toHaveCount(0);

    await page.getByRole("button", { name: "Connect to session-host" }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Open terminal" })
      .click();
    await expect(page.locator(".xterm")).toBeVisible();
    await page.getByRole("button", { name: "Show sidebar" }).click();

    await expect(
      page.getByRole("button", { name: "Disconnect from session-host" }),
    ).toBeVisible();
    await expect(page.getByText("This host", { exact: true })).toBeVisible();
    await expect(
      page.getByText("deploy@session.example", { exact: true }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Monitoring", exact: true }).click();
    await expect(
      page.getByRole("main").getByRole("heading", { name: "Monitoring" }),
    ).toBeVisible();
    await expect(
      page.getByRole("main").getByText("session-host", { exact: true }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Docker", exact: true }).click();
    await expect(
      page.getByRole("main").getByRole("heading", { name: "Docker" }),
    ).toBeVisible();
    await expect(
      page.getByRole("main").getByText("session-host", { exact: true }),
    ).toBeVisible();

    await page.getByRole("button", { name: /^Hosts/ }).click();
    await page
      .getByRole("main")
      .getByText("other-host", { exact: true })
      .first()
      .click();
    await expect(
      page.getByRole("button", { name: "Disconnect from session-host" }),
    ).toBeVisible();

    await page.keyboard.press(`${MOD}+k`);
    await page.getByRole("combobox", { name: "Search commands" }).fill("monitoring");
    await page.keyboard.press("Enter");
    await expect(
      page.getByRole("main").getByRole("heading", { name: "Monitoring" }),
    ).toBeVisible();
    await expect(
      page.getByRole("main").getByText("session-host", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("main").getByText("other-host", { exact: true }),
    ).toHaveCount(0);

    await page
      .getByRole("button", { name: "Disconnect from session-host" })
      .click();
    await expect(page.getByRole("heading", { name: "Hosts" })).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Disconnect from session-host" }),
    ).toHaveCount(0);
    await expect(page.getByText("This host", { exact: true })).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Monitoring", exact: true }),
    ).toHaveCount(0);
  });

  test("host pages are hidden until a host is connected", async ({ page }) => {
    await installTauriBridge(page, {
      hosts: [SESSION_HOST],
      capabilities: {
        "session.example": {
          docker: { available: true, version: "27.5.1" },
          kubernetes: { available: false },
        },
      },
    });
    await gotoHosts(page);

    await page.keyboard.press(`${MOD}+k`);
    const search = page.getByRole("combobox", { name: "Search commands" });
    await search.fill("monitoring");
    await expect(page.getByText(/No matches for/)).toBeVisible();
    await search.fill("docker");
    await expect(page.getByRole("option", { name: /Docker/ })).toHaveCount(0);
    await page.keyboard.press("Escape");

    await page.getByRole("button", { name: "Connect to session-host" }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Open terminal" })
      .click();
    await expect(page.locator(".xterm")).toBeVisible();
    await page.getByRole("button", { name: "Show sidebar" }).click();
    await expect(
      page.getByRole("button", { name: "Monitoring", exact: true }),
    ).toBeVisible();

    await page.keyboard.press(`${MOD}+k`);
    await page.getByRole("combobox", { name: "Search commands" }).fill("monitoring");
    await expect(
      page.getByRole("option", { name: /Go to Monitoring/ }),
    ).toBeVisible();
  });
});
