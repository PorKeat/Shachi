import { expect, test, type Page } from "./fixtures";
import {
  bridgeCalls,
  gotoHosts,
  installTauriBridge,
  makeHost,
  waitForBridgeCommand,
} from "./tauri-bridge";

async function hostState(page: Page) {
  return page.evaluate(() => {
    const value = localStorage.getItem("shachi-connections");
    return value
      ? (JSON.parse(value) as {
          state: {
            hosts: Array<{
              name: string;
              host: string;
              user: string;
              port: number;
              identityFile?: string;
              configPinned?: boolean;
              tags: string[];
            }>;
            folders: string[];
          };
        })
      : null;
  });
}

async function keyState(page: Page) {
  return page.evaluate(() => {
    const value = localStorage.getItem("shachi-ssh-keys");
    return value
      ? (JSON.parse(value) as {
          state: { keys: Array<{ name: string; path: string }> };
        })
      : null;
  });
}

test.describe("hosts workspace", () => {
  test("starts empty with no seeded profiles", async ({ page }) => {
    await installTauriBridge(page, { hosts: [] });
    await gotoHosts(page);

    await expect(page.getByText("No hosts yet")).toBeVisible();
    await expect(page.getByText("prod-api-01")).toHaveCount(0);
    await expect(page.getByText("staging-web")).toHaveCount(0);

    const state = await hostState(page);
    expect(state?.state.hosts).toHaveLength(0);
  });

  test("creates, validates, edits, and persists a host", async ({ page }) => {
    await installTauriBridge(page, { hosts: [] });
    await gotoHosts(page);

    await page.getByRole("button", { name: "New host" }).first().click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByText("New host", { exact: true })).toBeVisible();

    await dialog.getByRole("button", { name: "Create host" }).click();
    await expect(dialog.getByText("Name is required.")).toBeVisible();

    await dialog.getByLabel("Name").fill("e2e-web");
    await dialog.getByLabel("Host").fill("e2e.example");
    await dialog.getByLabel("User").fill("tester");
    await dialog.getByLabel("Port").fill("0");
    await dialog.getByRole("button", { name: "Create host" }).click();
    await expect(
      dialog.getByText("Port must be between 1 and 65535."),
    ).toBeVisible();

    await dialog.getByLabel("Port").fill("2222");
    await dialog.getByLabel("Tags").fill("e2e, web");
    await dialog.getByRole("button", { name: "Create host" }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByText("e2e-web", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Host created")).toBeVisible();

    const created = await hostState(page);
    expect(created?.state.hosts[0]?.name).toBe("e2e-web");
    expect(created?.state.folders).toContain("General");

    await page.reload();
    await expect(page.getByText("e2e-web", { exact: true }).first()).toBeVisible();

    await page.getByRole("button", { name: "Actions for e2e-web" }).click();
    await page.getByRole("menuitem", { name: "Edit host" }).click();
    const editDialog = page.getByRole("dialog");
    await expect(editDialog.getByText("Edit host", { exact: true })).toBeVisible();
    await editDialog.getByLabel("Name").fill("e2e-web-renamed");
    await editDialog.getByRole("button", { name: "Save changes" }).click();
    await expect(editDialog).toBeHidden();
    await expect(
      page.getByText("e2e-web-renamed", { exact: true }).first(),
    ).toBeVisible();

    const edited = await hostState(page);
    expect(edited?.state.hosts[0]?.name).toBe("e2e-web-renamed");

    await page.reload();
    await expect(
      page.getByText("e2e-web-renamed", { exact: true }).first(),
    ).toBeVisible();
  });

  test("offline status does not block opening a connection dialog", async ({
    page,
  }) => {
    const host = makeHost({
      id: "offline-host",
      name: "offline-host",
      host: "offline.example",
      user: "tester",
      status: "offline",
    });
    await installTauriBridge(page, { hosts: [host] });
    await gotoHosts(page);

    await expect(page.getByText("offline-host", { exact: true }).first()).toBeVisible();
    await page.getByRole("button", { name: "Connect to offline-host" }).click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText("offline", { exact: true })).toBeVisible();
    await expect(
      dialog.getByRole("button", { name: "Verify access" }),
    ).toBeEnabled();
    await expect(
      dialog.getByRole("button", { name: "Open terminal" }),
    ).toBeEnabled();
    await expect(
      dialog.getByRole("button", { name: /Mosh/ }),
    ).toBeDisabled();
    await expect(
      dialog.getByRole("button", { name: /Telnet/ }),
    ).toBeDisabled();

    await dialog.getByRole("button", { name: "Cancel" }).click();
  });

  test("verification reports failure and stops at the authentication gate", async ({
    page,
  }) => {
    const host = makeHost({
      id: "verify-host",
      name: "verify-host",
      host: "verify.example",
      user: "tester",
    });
    await installTauriBridge(page, {
      hosts: [host],
      verification: { ok: false, message: "Permission denied (publickey)." },
    });
    await gotoHosts(page);

    await page.getByRole("button", { name: "Connect to verify-host" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: "Verify access" }).click();
    await expect(dialog.getByRole("alert")).toContainText(
      "Permission denied (publickey).",
    );
    await expect(dialog).toContainText(
      "If the host requires a password, Shachi asks before opening the terminal.",
    );
    const openTerminal = dialog.getByRole("button", { name: "Open terminal" });
    await expect(openTerminal).toBeEnabled();
    await openTerminal.click();
    await expect(
      page.getByRole("heading", { name: "Could not authenticate" }),
    ).toBeVisible();
    await expect(page.getByText("Permission denied (publickey).").first()).toBeVisible();
    await expect(page.locator(".xterm")).toHaveCount(0);
  });

  test("creates reusable SSH keys and applies them to hosts", async ({ page }) => {
    await installTauriBridge(page, { hosts: [] });
    await gotoHosts(page);

    await page.getByRole("button", { name: "New host" }).first().click();
    const editor = page.getByRole("dialog").filter({ hasText: "New host" });
    await editor.getByLabel("Name").fill("key-host");
    await editor.getByLabel("Host").fill("key.example");
    await editor.getByLabel("User").fill("tester");
    await editor.getByRole("button", { name: "Manage keys" }).click();

    const keyDialog = page
      .getByRole("dialog")
      .filter({ hasText: "Reusable private key paths" });
    await keyDialog.getByLabel("Name").fill("Shared key");
    await keyDialog.getByLabel("Key path").fill("~/.ssh/shared-key");
    await keyDialog.getByRole("button", { name: "Add key" }).click();
    await expect(keyDialog).toBeHidden();
    await expect(
      editor.getByRole("combobox", { name: "SSH key" }),
    ).toContainText("Shared key · ~/.ssh/shared-key");
    await editor.getByRole("button", { name: "Create host" }).click();
    await expect(editor).toBeHidden();

    const created = await hostState(page);
    expect(created?.state.hosts[0]?.identityFile).toBe("~/.ssh/shared-key");
    const keys = await keyState(page);
    expect(keys?.state.keys).toHaveLength(1);
    expect(keys?.state.keys[0]?.path).toBe("~/.ssh/shared-key");

    await page.reload();
    await page.getByRole("button", { name: "New host" }).first().click();
    const secondEditor = page.getByRole("dialog").filter({ hasText: "New host" });
    await secondEditor.getByLabel("Name").fill("key-host-2");
    await secondEditor.getByLabel("Host").fill("key2.example");
    await secondEditor.getByLabel("User").fill("tester");
    await secondEditor.getByRole("combobox", { name: "SSH key" }).click();
    await page
      .getByRole("option", { name: "Shared key · ~/.ssh/shared-key" })
      .click();
    await secondEditor.getByRole("button", { name: "Create host" }).click();
    await expect(secondEditor).toBeHidden();

    const hosts = await hostState(page);
    const second = hosts?.state.hosts.find(
      (host) => host.name === "key-host-2",
    );
    expect(second?.identityFile).toBe("~/.ssh/shared-key");

    await page
      .getByRole("button", { name: "Connect to key-host", exact: true })
      .click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Open terminal" })
      .click();
    const open = await waitForBridgeCommand(page, "ssh_session_open");
    expect(
      (open.args.request as { identityFile?: string }).identityFile,
    ).toBe("~/.ssh/shared-key");
  });

  test("quick connect creates one reusable profile and rejects bad commands", async ({
    page,
  }) => {
    await installTauriBridge(page, { hosts: [] });
    await gotoHosts(page);

    const quickConnect = page.getByLabel("Quick connect command");
    const submit = page
      .locator("form")
      .filter({ has: quickConnect })
      .getByRole("button", { name: "Connect" });

    await expect(submit).toBeDisabled();
    await quickConnect.fill("ssh dev@quick.example -p 2222");
    await submit.click();

    await expect(page.locator(".xterm")).toBeVisible();
    const opened = await waitForBridgeCommand(page, "ssh_session_open");
    expect((opened.args.request as { host: string }).host).toBe("quick.example");
    expect((opened.args.request as { user: string }).user).toBe("dev");
    expect((opened.args.request as { port: number }).port).toBe(2222);
    await expect(page.getByText("Host added")).toBeVisible();

    const state = await hostState(page);
    expect(state?.state.hosts).toHaveLength(1);
    expect(state?.state.folders).toContain("Quick connect");

    await page.getByRole("button", { name: "Back to Hosts" }).click();
    await expect(
      page.getByText("quick.example", { exact: true }).first(),
    ).toBeVisible();

    await quickConnect.fill("ssh dev@quick.example -p 2222");
    await submit.click();
    await expect(page.locator(".xterm")).toBeVisible();
    expect((await bridgeCalls(page, "ssh_session_open")).length).toBe(1);
    expect((await hostState(page))?.state.hosts).toHaveLength(1);

    await page.getByRole("button", { name: "Back to Hosts" }).click();
    await quickConnect.fill("ssh -oProxyCommand=bad quick.example");
    await submit.click();
    await expect(page.getByText("Could not parse command")).toBeVisible();
    expect((await hostState(page))?.state.hosts).toHaveLength(1);
  });

  test("imports profiles, rejects invalid ports, and persists the folder", async ({
    page,
  }) => {
    await installTauriBridge(page, { hosts: [] });
    await gotoHosts(page);

    await page.getByRole("button", { name: "Import" }).first().click();
    let dialog = page.getByRole("dialog");
    const textarea = dialog.getByLabel("Hosts to import");
    await textarea.fill(
      "deploy@10.20.0.1 alpha\ntester@10.20.0.2:2222 beta",
    );
    await expect(dialog.getByText("2 hosts ready")).toBeVisible();
    await dialog.getByRole("button", { name: "Import 2 hosts" }).click();
    await expect(dialog).toBeHidden();

    await expect(page.getByText("alpha", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("beta", { exact: true }).first()).toBeVisible();
    await expect(
      page.getByText("Imported", { exact: true }).first(),
    ).toBeVisible();

    let state = await hostState(page);
    expect(state?.state.hosts).toHaveLength(2);
    expect(state?.state.folders).toContain("Imported");

    await page.reload();
    await expect(page.getByText("beta", { exact: true }).first()).toBeVisible();

    await page.getByRole("button", { name: "Import" }).first().click();
    dialog = page.getByRole("dialog");
    await dialog.getByLabel("Hosts to import").fill("deploy@\nhost:99999");
    await expect(dialog.getByText("0 hosts ready")).toBeVisible();
    await expect(
      dialog.getByRole("button", { name: "Import hosts" }),
    ).toBeDisabled();
    await dialog.getByRole("button", { name: "Cancel" }).click();

    state = await hostState(page);
    expect(state?.state.hosts).toHaveLength(2);
  });

  test("repairs imported hosts to use their SSH config alias and user", async ({
    page,
  }) => {
    await installTauriBridge(page, {
      hosts: [
        makeHost({
          id: "legacy-ssh-config-host",
          name: "Node1",
          host: "10.0.0.10",
          user: "alexkgm",
          tags: ["imported", "ssh-config"],
        }),
      ],
      sshConfig: {
        path: "/Users/test/.ssh/config",
        hosts: [
          {
            alias: "Node1",
            hostName: "10.0.0.10",
            user: "porkeat",
            port: 2222,
            identityFile: "~/.ssh/unity-workspace-key",
            source: "/Users/test/.ssh/config",
          },
        ],
        skippedPatterns: 0,
      },
    });
    await gotoHosts(page);

    await waitForBridgeCommand(page, "ssh_config_list");
    await expect
      .poll(async () => {
        const state = await hostState(page);
        const host = state?.state.hosts.find((item) => item.name === "Node1");
        return `${host?.host}|${host?.user}|${host?.port}`;
      })
      .toBe("Node1|porkeat|2222");

    const repaired = await hostState(page);
    const repairedHost = repaired?.state.hosts.find(
      (item) => item.name === "Node1",
    );
    expect(repairedHost?.identityFile).toBe("~/.ssh/unity-workspace-key");
    const repairedKeys = await keyState(page);
    expect(
      repairedKeys?.state.keys.some(
        (key) => key.path === "~/.ssh/unity-workspace-key",
      ),
    ).toBe(true);

    await page.getByRole("button", { name: "Connect to Node1" }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Open terminal" })
      .click();
    const open = await waitForBridgeCommand(page, "ssh_session_open");
    expect(
      open.args.request as {
        host: string;
        user: string;
        port: number;
        identityFile?: string;
      },
    ).toMatchObject({
      host: "Node1",
      user: "porkeat",
      port: 2222,
      identityFile: "~/.ssh/unity-workspace-key",
    });
  });

  test("keeps a manually edited config host after reload", async ({ page }) => {
    await installTauriBridge(page, {
      hosts: [
        makeHost({
          id: "pinned-config-host",
          name: "production-drive",
          host: "production-drive",
          user: "alexkgm",
          tags: ["imported", "ssh-config"],
        }),
      ],
      sshConfig: {
        path: "/Users/test/.ssh/config",
        hosts: [
          {
            alias: "production-drive",
            hostName: "10.1.0.24",
            user: "ubuntu",
            port: 22,
            identityFile: "~/.ssh/unity-workspace-key",
            source: "/Users/test/.ssh/config",
          },
        ],
        skippedPatterns: 0,
      },
    });
    await gotoHosts(page);
    await waitForBridgeCommand(page, "ssh_config_list");
    await expect
      .poll(async () => {
        const state = await hostState(page);
        return state?.state.hosts.find(
          (host) => host.name === "production-drive",
        )?.user;
      })
      .toBe("ubuntu");

    await page
      .getByRole("button", { name: "Actions for production-drive" })
      .click();
    await page.getByRole("menuitem", { name: "Edit host" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByLabel("User")).toHaveValue("ubuntu");
    await dialog.getByLabel("User").fill("deploy");
    await dialog.getByLabel("Port").fill("2200");
    await dialog.getByRole("button", { name: "Save changes" }).click();
    await expect(dialog).toBeHidden();

    let state = await hostState(page);
    let host = state?.state.hosts.find(
      (item) => item.name === "production-drive",
    );
    expect(host?.user).toBe("deploy");
    expect(host?.port).toBe(2200);
    expect(host?.configPinned).toBe(true);

    await page.reload();
    await waitForBridgeCommand(page, "ssh_config_list");
    await expect
      .poll(async () => {
        const next = await hostState(page);
        const saved = next?.state.hosts.find(
          (item) => item.name === "production-drive",
        );
        return `${saved?.user}|${saved?.port}`;
      })
      .toBe("deploy|2200");

    state = await hostState(page);
    host = state?.state.hosts.find(
      (item) => item.name === "production-drive",
    );
    expect(host?.identityFile).toBe("~/.ssh/unity-workspace-key");
  });

  test("repairs an IP-only imported profile from its unique HostName", async ({
    page,
  }) => {
    await installTauriBridge(page, {
      hosts: [
        makeHost({
          id: "legacy-ip-host",
          name: "legacy-ip",
          host: "10.1.0.24",
          user: "alexkgm",
          tags: ["imported", "ssh-config"],
        }),
      ],
      sshConfig: {
        path: "/Users/test/.ssh/config",
        hosts: [
          {
            alias: "production-drive",
            hostName: "10.1.0.24",
            user: "ubuntu",
            port: 22,
            identityFile: "~/.ssh/unity-workspace-key",
            source: "/Users/test/.ssh/config",
          },
        ],
        skippedPatterns: 0,
      },
    });
    await gotoHosts(page);

    await waitForBridgeCommand(page, "ssh_config_list");
    await expect
      .poll(async () => {
        const state = await hostState(page);
        const host = state?.state.hosts.find((item) => item.name === "legacy-ip");
        return `${host?.host}|${host?.user}|${host?.port}`;
      })
      .toBe("production-drive|ubuntu|22");

    const repaired = await hostState(page);
    const repairedHost = repaired?.state.hosts.find(
      (item) => item.name === "legacy-ip",
    );
    expect(repairedHost?.identityFile).toBe("~/.ssh/unity-workspace-key");

    await page.getByRole("button", { name: "Connect to legacy-ip" }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Open terminal" })
      .click();
    const open = await waitForBridgeCommand(page, "ssh_session_open");
    expect(open.args.request as { host: string; user: string }).toMatchObject({
      host: "production-drive",
      user: "ubuntu",
    });
  });

  test("syncs an alias-named IP profile from the SSH config", async ({
    page,
  }) => {
    await installTauriBridge(page, {
      hosts: [
        makeHost({
          id: "quick-alias-host",
          name: "production-drive",
          host: "10.1.0.24",
          user: "alexkgm",
          tags: ["quick"],
        }),
      ],
      sshConfig: {
        path: "/Users/test/.ssh/config",
        hosts: [
          {
            alias: "production-drive",
            hostName: "10.1.0.24",
            user: "ubuntu",
            port: 22,
            identityFile: "~/.ssh/unity-workspace-key",
            source: "/Users/test/.ssh/config",
          },
        ],
        skippedPatterns: 0,
      },
    });
    await gotoHosts(page);

    await waitForBridgeCommand(page, "ssh_config_list");
    await expect
      .poll(async () => {
        const state = await hostState(page);
        const host = state?.state.hosts.find(
          (item) => item.name === "production-drive",
        );
        return `${host?.host}|${host?.user}|${host?.port}`;
      })
      .toBe("production-drive|ubuntu|22");

    const repaired = await hostState(page);
    const repairedHost = repaired?.state.hosts.find(
      (item) => item.name === "production-drive",
    );
    expect(repairedHost?.identityFile).toBe("~/.ssh/unity-workspace-key");

    await page
      .getByRole("button", { name: "Connect to production-drive" })
      .click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Open terminal" })
      .click();
    const open = await waitForBridgeCommand(page, "ssh_session_open");
    expect(open.args.request as { host: string; user: string }).toMatchObject({
      host: "production-drive",
      user: "ubuntu",
    });
  });

  test("imports selected hosts from the SSH config", async ({ page }) => {
    await installTauriBridge(page, {
      hosts: [],
      sshConfig: {
        path: "/Users/test/.ssh/config",
        hosts: [
          {
            alias: "prod-api",
            hostName: "10.0.0.10",
            user: "deploy",
            port: 2222,
            identityFile: "~/.ssh/id_ed25519",
            source: "/Users/test/.ssh/config",
          },
          {
            alias: "staging",
            hostName: "staging.example.com",
            user: "ops",
            port: 22,
            source: "/Users/test/.ssh/config",
          },
        ],
        skippedPatterns: 1,
      },
    });
    await gotoHosts(page);
    await page.getByRole("button", { name: "Import" }).first().click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("radio", { name: "SSH config" }).click();

    await waitForBridgeCommand(page, "ssh_config_list");
    await expect(dialog.getByText("/Users/test/.ssh/config")).toBeVisible();
    await expect(dialog.getByText("prod-api", { exact: true })).toBeVisible();
    await expect(
      dialog.getByText("1 wildcard or Match entry skipped."),
    ).toBeVisible();

    await dialog
      .getByRole("button", {
        name: "prod-api, deploy@10.0.0.10, port 2222",
      })
      .click();
    await expect(dialog.getByText("1 selected")).toBeVisible();
    await dialog.getByRole("button", { name: "Import 1 host" }).click();
    await expect(dialog).toBeHidden();
    await expect(
      page.getByText("prod-api", { exact: true }).first(),
    ).toBeVisible();
    await expect(page.getByText("staging", { exact: true })).toHaveCount(0);

    const state = await hostState(page);
    const imported = state?.state.hosts.find((host) => host.name === "prod-api");
    expect(imported?.host).toBe("prod-api");
    expect(imported?.user).toBe("deploy");
    expect(imported?.port).toBe(2222);
    expect(imported?.identityFile).toBe("~/.ssh/id_ed25519");
    expect(imported?.tags).toContain("ssh-config");
    const importedKeys = await keyState(page);
    expect(
      importedKeys?.state.keys.some(
        (key) => key.path === "~/.ssh/id_ed25519",
      ),
    ).toBe(true);
  });

  test("creates, rejects duplicate, renames, and deletes folders", async ({
    page,
  }) => {
    const host = makeHost({
      id: "folder-host",
      name: "folder-host",
      host: "folder.example",
      user: "tester",
      group: "General",
    });
    await installTauriBridge(page, { hosts: [host], folders: ["General"] });
    await gotoHosts(page);

    await page.getByRole("button", { name: /New folder/ }).click();
    let dialog = page.getByRole("dialog");
    await dialog.getByLabel("Folder name").fill("Staging");
    await dialog.getByRole("button", { name: "Create folder" }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByText("Staging", { exact: true }).first()).toBeVisible();

    await page.getByRole("button", { name: /New folder/ }).click();
    dialog = page.getByRole("dialog");
    await dialog.getByLabel("Folder name").fill("Staging");
    await dialog.getByRole("button", { name: "Create folder" }).click();
    await expect(
      dialog.getByText("A folder with this name already exists."),
    ).toBeVisible();
    await dialog.getByRole("button", { name: "Cancel" }).click();

    await page.getByRole("button", { name: "Manage Staging" }).click();
    await page.getByRole("menuitem", { name: "Rename" }).click();
    dialog = page.getByRole("dialog");
    await dialog.getByLabel("Folder name").fill("Production");
    await dialog.getByRole("button", { name: "Save changes" }).click();
    await expect(dialog).toBeHidden();
    await expect(
      page.getByText("Production", { exact: true }).first(),
    ).toBeVisible();

    await page.getByRole("button", { name: "Manage General" }).click();
    await page.getByRole("menuitem", { name: "Delete" }).click();
    const alert = page.getByRole("alertdialog");
    await expect(alert).toContainText("still contains 1 host");
    await expect(
      alert.getByRole("button", { name: "Delete folder" }),
    ).toHaveCount(0);
    await alert.getByRole("button", { name: "Close" }).click();

    await page.getByRole("button", { name: "Manage Production" }).click();
    await page.getByRole("menuitem", { name: "Delete" }).click();
    await page.getByRole("button", { name: "Delete folder" }).click();
    await expect(page.getByText("Production", { exact: true })).toHaveCount(0);

    expect((await hostState(page))?.state.folders).not.toContain("Production");
  });

  test("migrates legacy profiles and preferences to Shachi storage", async ({
    page,
  }) => {
    const legacyHost = makeHost({
      id: "legacy-host",
      name: "legacy-host",
      host: "legacy.example",
      user: "legacy",
      group: "Legacy",
    });

    await page.addInitScript(
      ({ host }) => {
        localStorage.setItem(
          "pengudeck-connections",
          JSON.stringify({
            state: { hosts: [host], folders: ["Legacy"] },
            version: 1,
          }),
        );
        localStorage.setItem(
          "pengudeck-snippets",
          JSON.stringify({
            state: {
              snippets: [
                { id: "legacy-snippet", label: "Legacy", command: "whoami" },
              ],
            },
            version: 1,
          }),
        );
        localStorage.setItem("pengudeck-theme", "light");
        localStorage.setItem("pengudeck-terminal-theme", "pengudeck-light");
      },
      { host: legacyHost },
    );

    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: "Hosts" }).first(),
    ).toBeVisible();
    await expect(
      page.getByText("legacy-host", { exact: true }).first(),
    ).toBeVisible();

    await expect
      .poll(() =>
        page.evaluate(() => localStorage.getItem("shachi-connections")),
      )
      .toContain("legacy-host");
    expect(
      await page.evaluate(() => localStorage.getItem("shachi-theme")),
    ).toBe("light");
    expect(
      await page.evaluate(() =>
        localStorage.getItem("shachi-terminal-theme"),
      ),
    ).toBe("shachi-light");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  });

  test("filters hosts and switches between grid and list layouts", async ({
    page,
  }) => {
    const api = makeHost({
      id: "api-host",
      name: "api-host",
      host: "api.example",
      user: "deploy",
      tags: ["api"],
      group: "Production",
    });
    const db = makeHost({
      id: "db-host",
      name: "db-host",
      host: "db.example",
      user: "postgres",
      tags: ["postgres"],
      group: "Production",
    });
    await installTauriBridge(page, {
      hosts: [api, db],
      folders: ["Production"],
    });
    await gotoHosts(page);

    await expect(page.getByText("api-host", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("db-host", { exact: true }).first()).toBeVisible();

    await page.getByLabel("Filter hosts").fill("postgres");
    await expect(page.getByText("db-host", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("api-host", { exact: true })).toHaveCount(0);

    await page.getByLabel("Filter hosts").fill("missing");
    await expect(page.getByText("No hosts found")).toBeVisible();
    await page.getByLabel("Filter hosts").fill("");

    await page.getByRole("radio", { name: "List view" }).click();
    await expect(page.getByText("api-host", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("db-host", { exact: true }).first()).toBeVisible();
    await page.getByRole("radio", { name: "Grid view" }).click();
    await expect(page.getByText("api-host", { exact: true }).first()).toBeVisible();
  });
});
