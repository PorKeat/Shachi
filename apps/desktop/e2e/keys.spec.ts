import { expect, test, type Page } from "./fixtures";
import {
  gotoHosts,
  installTauriBridge,
  makeHost,
  waitForBridgeCommand,
} from "./tauri-bridge";

async function keyState(page: Page) {
  return page.evaluate(() => {
    const value = localStorage.getItem("shachi-ssh-keys");
    return value
      ? (JSON.parse(value) as {
          state: {
            keys: Array<{
              name: string;
              path: string;
              keyType?: string;
            }>;
          };
        })
      : null;
  });
}

async function hostState(page: Page) {
  return page.evaluate(() => {
    const value = localStorage.getItem("shachi-connections");
    return value
      ? (JSON.parse(value) as {
          state: {
            hosts: Array<{
              name: string;
              identityFile?: string;
              configPinned?: boolean;
            }>;
          };
        })
      : null;
  });
}

async function openKeys(page: Page) {
  await page.getByRole("button", { name: /^SSH keys/ }).click();
  await expect(
    page.getByRole("heading", { name: "SSH keys" }),
  ).toBeVisible();
}

test.describe("SSH keys workspace", () => {
  test("adds a key, reuses it from a host, and updates host references", async ({
    page,
  }) => {
    await installTauriBridge(page, { hosts: [] });
    await gotoHosts(page);
    await openKeys(page);

    await expect(page.getByText("No SSH keys yet")).toBeVisible();
    await page.getByRole("button", { name: "Add key" }).first().click();
    let dialog = page.getByRole("dialog");
    await expect(dialog.getByText("Add SSH key", { exact: true })).toBeVisible();
    await dialog.getByLabel("Name").fill("Workspace key");
    await dialog.getByLabel("Key path").fill("~/.ssh/workspace-key");
    await dialog.getByRole("button", { name: "Add key" }).click();
    await expect(dialog).toBeHidden();

    const main = page.getByRole("main");
    await expect(
      main.getByText("Workspace key", { exact: true }),
    ).toBeVisible();
    await expect(
      main.getByText("~/.ssh/workspace-key", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /^SSH keys/ }),
    ).toContainText("1");

    await page.getByRole("button", { name: "Add key" }).click();
    dialog = page.getByRole("dialog");
    await dialog.getByLabel("Key path").fill("~/.ssh/workspace-key");
    await dialog.getByRole("button", { name: "Add key" }).click();
    await expect(
      dialog.getByText("A key with this path already exists."),
    ).toBeVisible();
    await dialog.getByRole("button", { name: "Cancel" }).click();

    await page.getByRole("button", { name: "Hosts", exact: true }).click();
    await page.getByRole("button", { name: "New host" }).first().click();
    const editor = page.getByRole("dialog").filter({ hasText: "New host" });
    await editor.getByLabel("Name").fill("key-host");
    await editor.getByLabel("Host").fill("key.example");
    await editor.getByLabel("User").fill("tester");
    await editor.getByRole("combobox", { name: "SSH key" }).click();
    await page
      .getByRole("option", { name: "Workspace key · ~/.ssh/workspace-key" })
      .click();
    await editor.getByRole("button", { name: "Create host" }).click();
    await expect(editor).toBeHidden();

    let hosts = await hostState(page);
    expect(hosts?.state.hosts[0]?.identityFile).toBe("~/.ssh/workspace-key");

    await openKeys(page);
    await page
      .getByRole("button", { name: "Actions for Workspace key" })
      .click();
    await page.getByRole("menuitem", { name: "Edit key" }).click();
    dialog = page.getByRole("dialog");
    await expect(dialog.getByText("Edit SSH key", { exact: true })).toBeVisible();
    await dialog.getByLabel("Key path").fill("~/.ssh/shared-key");
    await dialog.getByRole("button", { name: "Save changes" }).click();
    await expect(dialog).toBeHidden();

    await expect(
      page.getByRole("main").getByText("~/.ssh/shared-key", { exact: true }),
    ).toBeVisible();
    await expect
      .poll(async () => {
        const next = await hostState(page);
        return next?.state.hosts[0]?.identityFile;
      })
      .toBe("~/.ssh/shared-key");
    hosts = await hostState(page);
    expect(hosts?.state.hosts[0]?.configPinned).toBe(true);
  });

  test("writes a pasted private key to the selected path", async ({ page }) => {
    const keyText = [
      "-----BEGIN OPENSSH PRIVATE KEY-----",
      "ZmFrZS1rZXktZGF0YQ==",
      "-----END OPENSSH PRIVATE KEY-----",
    ].join("\n");
    await installTauriBridge(page, {
      hosts: [],
      sshKeyWrite: { keyType: "OpenSSH" },
    });
    await gotoHosts(page);
    await openKeys(page);

    await page.getByRole("button", { name: "Add key" }).first().click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("radio", { name: "Paste key" }).click();
    await dialog.getByLabel("Name").fill("Team key");
    await dialog.getByLabel("Key path").fill("~/.ssh/team-key");
    await dialog.getByLabel("Private key").fill("not a key");
    await dialog.getByRole("button", { name: "Save key" }).click();
    await expect(dialog.getByRole("alert")).toContainText(
      "complete private key",
    );

    await dialog.getByLabel("Private key").fill(keyText);
    await dialog.getByRole("button", { name: "Save key" }).click();
    await expect(dialog).toBeHidden();

    const write = await waitForBridgeCommand(page, "ssh_key_write");
    expect(write.args.request).toMatchObject({
      path: "~/.ssh/team-key",
      content: keyText,
    });
    await expect(
      page.getByRole("main").getByText("~/.ssh/team-key", { exact: true }),
    ).toBeVisible();
    const keys = await keyState(page);
    expect(keys?.state.keys[0]).toMatchObject({
      name: "Team key",
      path: "~/.ssh/team-key",
      keyType: "OpenSSH",
    });
  });

  test("reports write conflicts without adding the key", async ({ page }) => {
    await installTauriBridge(page, {
      hosts: [],
      sshKeyWrite: {
        error: "A file already exists at ~/.ssh/taken.",
      },
    });
    await gotoHosts(page);
    await openKeys(page);

    await page.getByRole("button", { name: "Add key" }).first().click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("radio", { name: "Paste key" }).click();
    await dialog.getByLabel("Key path").fill("~/.ssh/taken");
    await dialog
      .getByLabel("Private key")
      .fill(
        "-----BEGIN OPENSSH PRIVATE KEY-----\nZmFrZQ==\n-----END OPENSSH PRIVATE KEY-----",
      );
    await dialog.getByRole("button", { name: "Save key" }).click();
    await expect(dialog.getByRole("alert")).toContainText("already exists");
    await expect(dialog).toBeVisible();
    const keys = await keyState(page);
    expect(keys?.state.keys ?? []).toHaveLength(0);
  });

  test("imports discovered keys and clears deleted keys from hosts", async ({
    page,
  }) => {
    await installTauriBridge(page, {
      hosts: [
        makeHost({
          id: "key-import-host",
          name: "key-import-host",
          host: "key.example",
          user: "tester",
          identityFile: "~/.ssh/id_ed25519",
        }),
      ],
      sshKeys: {
        directory: "~/.ssh",
        keys: [
          {
            name: "id_ed25519",
            path: "~/.ssh/id_ed25519",
            keyType: "OpenSSH",
          },
          {
            name: "deploy_rsa",
            path: "~/.ssh/deploy_rsa",
            keyType: "RSA",
          },
        ],
      },
    });
    await gotoHosts(page);
    await openKeys(page);

    await page.getByRole("button", { name: "Import keys" }).first().click();
    let dialog = page.getByRole("dialog");
    await expect(dialog.getByText("Import SSH keys", { exact: true })).toBeVisible();
    await expect(
      dialog.getByRole("button", { name: /^id_ed25519,/ }),
    ).toBeVisible();
    await expect(
      dialog.getByRole("button", { name: /^deploy_rsa,/ }),
    ).toBeVisible();
    await dialog.getByRole("button", { name: "Select all" }).click();
    await dialog.getByRole("button", { name: "Import 2 keys" }).click();
    await expect(dialog).toBeHidden();

    const main = page.getByRole("main");
    await expect(
      main.getByText("id_ed25519", { exact: true }),
    ).toBeVisible();
    await expect(
      main.getByText("deploy_rsa", { exact: true }),
    ).toBeVisible();
    let keys = await keyState(page);
    expect(keys?.state.keys).toHaveLength(2);
    expect(
      keys?.state.keys.find((key) => key.name === "deploy_rsa")?.keyType,
    ).toBe("RSA");

    await page.getByRole("button", { name: "Import keys" }).first().click();
    dialog = page.getByRole("dialog");
    await expect(dialog.getByText("All keys are already added")).toBeVisible();
    await dialog.getByRole("button", { name: "Cancel" }).click();

    await page
      .getByRole("button", { name: "Actions for id_ed25519" })
      .click();
    await page.getByRole("menuitem", { name: "Delete key" }).click();
    const confirm = page.getByRole("alertdialog");
    await expect(confirm.getByText("Used by 1 host.")).toBeVisible();
    await confirm.getByRole("button", { name: "Delete key" }).click();
    await expect(confirm).toBeHidden();

    await expect(
      page.getByRole("main").getByText("id_ed25519", { exact: true }),
    ).toHaveCount(0);
    keys = await keyState(page);
    expect(keys?.state.keys).toHaveLength(1);
    await expect
      .poll(async () => {
        const next = await hostState(page);
        return next?.state.hosts[0]?.identityFile;
      })
      .toBeUndefined();
  });
});
