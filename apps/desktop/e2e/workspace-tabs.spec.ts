import { expect, test, type Page } from "./fixtures";
import {
  gotoHosts,
  installTauriBridge,
  makeHost,
} from "./tauri-bridge";

const HOST = makeHost({
  id: "tabs-host",
  name: "tabs-host",
  host: "tabs.example",
  user: "deploy",
});

function hostTab(page: Page, name: string) {
  return page
    .getByRole("group", { name: "Open host tabs" })
    .getByRole("button", { name, exact: true });
}

test.describe("workspace tabs and the stable sidebar", () => {
  test("host features open as tabs without replacing the sidebar", async ({
    page,
  }) => {
    await installTauriBridge(page, {
      hosts: [HOST],
      capabilities: {
        "tabs.example": {
          docker: { available: true, version: "27.5.1" },
          kubernetes: { available: false },
        },
      },
    });
    await gotoHosts(page);
    await page.getByRole("button", { name: "Connect to tabs-host" }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Open terminal" })
      .click();
    await expect(page.locator(".xterm").first()).toBeVisible();

    const sidebar = page.getByRole("navigation", { name: "Main" });
    await expect(sidebar).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Hide sidebar" }),
    ).toBeVisible();
    await expect(hostTab(page, "Project")).toBeVisible();
    await expect(hostTab(page, "tabs-host")).toBeVisible();
    await expect(hostTab(page, "SFTP")).toBeVisible();

    await sidebar.getByRole("button", { name: "Docker", exact: true }).click();
    await expect(hostTab(page, "Docker")).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(
      page.getByRole("main").getByRole("heading", { name: "Docker" }),
    ).toBeVisible();
    await expect(sidebar).toBeVisible();

    await hostTab(page, "Project").click();
    await expect(hostTab(page, "Docker")).toBeVisible();
    await expect(
      sidebar.getByRole("button", { name: "Project", exact: true }),
    ).toHaveAttribute("aria-current", "page");

    await hostTab(page, "Docker").click();
    await page.getByRole("button", { name: "Close Docker" }).click();
    await expect(hostTab(page, "Docker")).toHaveCount(0);
    await expect(hostTab(page, "SFTP")).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(sidebar).toBeVisible();

    await page.getByRole("button", { name: "Hide sidebar" }).click();
    await expect(sidebar).toHaveCount(0);
    await expect(hostTab(page, "Project")).toBeVisible();
    await page.getByRole("button", { name: "Show sidebar" }).click();
    await expect(sidebar).toBeVisible();

    await page.getByRole("button", { name: "Settings", exact: true }).click();
    await expect(
      page.getByRole("main").getByRole("heading", { name: "Settings" }),
    ).toBeVisible();
    await expect(sidebar).toBeVisible();
    await expect(
      page
        .getByRole("navigation", { name: "Settings" })
        .getByRole("button", { name: "Appearance", exact: true }),
    ).toBeVisible();
  });
});
