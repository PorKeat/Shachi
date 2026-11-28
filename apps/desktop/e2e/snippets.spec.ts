import { expect, test, type Page } from "./fixtures";
import {
  bridgeHandle,
  gotoHosts,
  installTauriBridge,
} from "./tauri-bridge";

async function openSnippets(page: Page) {
  await page.getByRole("button", { name: "Show details panel" }).click();
  await page.getByRole("button", { name: "Show snippets" }).click();
  await expect(page.getByLabel("Search snippets")).toBeVisible();
}

async function lastClipboard(page: Page) {
  return (await bridgeHandle(page)).clipboardWrites.at(-1) ?? "";
}

test.describe("terminal snippets", () => {
  test("starts empty and validates the command", async ({ page }) => {
    await installTauriBridge(page, { hosts: [] });
    await gotoHosts(page);
    await openSnippets(page);

    await expect(page.getByText("No snippets yet")).toBeVisible();
    await page.getByRole("button", { name: "Add snippet" }).first().click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByText("New snippet", { exact: true })).toBeVisible();

    await dialog.getByRole("button", { name: "Save snippet" }).click();
    await expect(dialog.getByText("Command is required.")).toBeVisible();

    await dialog.getByLabel("Label").fill("Disk usage");
    await dialog.getByRole("button", { name: "Save snippet" }).click();
    await expect(dialog.getByText("Command is required.")).toBeVisible();

    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(page.getByText("No snippets yet")).toBeVisible();
  });

  test("adds, copies, persists, and deletes a snippet", async ({ page }) => {
    await installTauriBridge(page, { hosts: [] });
    await gotoHosts(page);
    await openSnippets(page);

    await page.getByRole("button", { name: "Add snippet" }).first().click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Label").fill("Disk usage");
    await dialog.getByLabel("Command").fill("df -h");
    await dialog.getByRole("button", { name: "Save snippet" }).click();
    await expect(dialog).toBeHidden();

    await expect(page.getByText("df -h", { exact: true })).toBeVisible();
    await expect(page.getByText("Disk usage", { exact: true })).toBeVisible();
    await expect(page.getByText("Snippet saved")).toBeVisible();

    const stored = await page.evaluate(() => {
      const value = localStorage.getItem("shachi-snippets");
      return value
        ? (JSON.parse(value) as {
            state: { snippets: Array<{ label: string; command: string }> };
          }).state.snippets
        : [];
    });
    expect(stored).toEqual([{ id: expect.any(String), label: "Disk usage", command: "df -h" }]);

    await page.getByRole("button", { name: /df -h/ }).click();
    await expect(page.getByText("Snippet copied")).toBeVisible();
    await expect.poll(() => lastClipboard(page)).toBe("df -h");

    await page.reload();
    await openSnippets(page);
    await expect(page.getByText("df -h", { exact: true })).toBeVisible();

    await page.getByRole("button", { name: "Delete Disk usage" }).click();
    await expect(page.getByText("No snippets yet")).toBeVisible();
    await expect(page.getByText("Snippet deleted")).toBeVisible();

    await page.reload();
    await openSnippets(page);
    await expect(page.getByText("No snippets yet")).toBeVisible();
  });

  test("falls back to the command when the label is empty", async ({
    page,
  }) => {
    await installTauriBridge(page, { hosts: [] });
    await gotoHosts(page);
    await openSnippets(page);

    await page.getByRole("button", { name: "Add snippet" }).first().click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Command").fill("whoami");
    await dialog.getByRole("button", { name: "Save snippet" }).click();
    await expect(dialog).toBeHidden();

    await expect(page.getByText("whoami", { exact: true })).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Delete whoami" }),
    ).toBeVisible();
  });

  test("searches label and command text", async ({ page }) => {
    await installTauriBridge(page, {
      hosts: [],
      snippets: [
        { id: "snippet-disk", label: "Disk usage", command: "df -h" },
        { id: "snippet-uptime", label: "Uptime", command: "uptime" },
      ],
    });
    await gotoHosts(page);
    await openSnippets(page);

    await expect(page.getByText("df -h", { exact: true })).toBeVisible();
    await expect(page.getByText("uptime", { exact: true })).toBeVisible();

    await page.getByLabel("Search snippets").fill("disk");
    await expect(page.getByText("df -h", { exact: true })).toBeVisible();
    await expect(page.getByText("uptime", { exact: true })).toHaveCount(0);

    await page.getByLabel("Search snippets").fill("uptime");
    await expect(page.getByText("uptime", { exact: true })).toBeVisible();
    await expect(page.getByText("df -h", { exact: true })).toHaveCount(0);

    await page.getByLabel("Search snippets").fill("missing");
    await expect(page.getByText("No snippets match")).toBeVisible();
    await page.getByLabel("Search snippets").fill("");
    await expect(page.getByText("df -h", { exact: true })).toBeVisible();
  });

  test("the snippet store is not seeded with demo commands", async ({
    page,
  }) => {
    await installTauriBridge(page, { hosts: [] });
    await gotoHosts(page);

    const stored = await page.evaluate(() =>
      localStorage.getItem("shachi-snippets"),
    );
    expect(stored).toBeNull();

    await openSnippets(page);
    await expect(page.getByText("production-mail-backup")).toHaveCount(0);
    await expect(page.getByText("KubeView_Project")).toHaveCount(0);
  });
});
