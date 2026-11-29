import { expect, test } from "./fixtures";
import {
  gotoHosts,
  installTauriBridge,
  makeHost,
} from "./tauri-bridge";

const HOST = makeHost({
  id: "remote-files-host",
  name: "remote-files-host",
  host: "files.example",
  user: "tester",
});

const ROOT = "/home/tester";

test.describe("remote files and workspace tabs", () => {
  test("opens real remote files and keeps the three workspace tabs connected", async ({
    page,
  }) => {
    await installTauriBridge(page, {
      hosts: [HOST],
      remoteFiles: {
        "": {
          path: ROOT,
          files: [
            {
              name: "src",
              path: `${ROOT}/src`,
              kind: "folder",
              size: "—",
              modified: "Nov 29 08:00",
            },
            {
              name: "README.md",
              path: `${ROOT}/README.md`,
              kind: "file",
              size: "42 B",
              modified: "Nov 29 08:10",
            },
          ],
        },
        [`${ROOT}/src`]: {
          path: `${ROOT}/src`,
          files: [
            {
              name: "main.ts",
              path: `${ROOT}/src/main.ts`,
              kind: "file",
              size: "12 B",
              modified: "Nov 29 08:20",
            },
          ],
        },
      },
      remoteFileContent: {
        [`${ROOT}/README.md`]: {
          path: `${ROOT}/README.md`,
          content: "remote README\nsecond line",
          truncated: false,
        },
        [`${ROOT}/src/main.ts`]: {
          path: `${ROOT}/src/main.ts`,
          content: "export const remote = true;",
          truncated: false,
        },
      },
    });
    await gotoHosts(page);
    await page
      .getByRole("button", { name: "Connect to remote-files-host" })
      .click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Open terminal" })
      .click();
    await expect(page.locator(".xterm")).toBeVisible();
    const tabStrip = page.getByRole("group", { name: "Open host tabs" });
    const projectTab = tabStrip.getByRole("button", {
      name: "Project",
      exact: true,
    });
    const terminalTab = tabStrip.getByRole("button", {
      name: "remote-files-host",
      exact: true,
    });
    const sftpTab = tabStrip.getByRole("button", { name: "SFTP", exact: true });
    await expect(projectTab).toBeVisible();
    await expect(terminalTab).toBeVisible();
    await expect(sftpTab).toBeVisible();

    const [projectBox, terminalBox, sftpBox] = await Promise.all([
      projectTab.boundingBox(),
      terminalTab.boundingBox(),
      sftpTab.boundingBox(),
    ]);
    expect(projectBox!.x).toBeLessThan(terminalBox!.x);
    expect(terminalBox!.x).toBeLessThan(sftpBox!.x);

    await projectTab.click();
    await expect(page.getByText("README.md", { exact: true })).toBeVisible();
    await page.getByText("README.md", { exact: true }).click();
    await expect(page.getByText("remote README")).toBeVisible();
    await expect(page.getByText("second line")).toBeVisible();

    await page.getByText("src", { exact: true }).click();
    await expect(page.getByText("main.ts", { exact: true })).toBeVisible();
    await page.getByText("main.ts", { exact: true }).click();
    await expect(page.getByText("export const remote = true;")).toBeVisible();

    await sftpTab.click();
    await expect(page.getByRole("heading", { name: "Local" })).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "remote-files-host" }),
    ).toBeVisible();
    await expect(page.getByText("README.md", { exact: true })).toBeVisible();

    await page.getByRole("button", { name: "Disconnect", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Hosts" })).toBeVisible();
    await expect(projectTab).toHaveCount(0);
    await expect(sftpTab).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Monitoring", exact: true }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Port forwarding", exact: true }),
    ).toHaveCount(0);
  });
});

test.describe("SFTP file browser filters", () => {
  test("hides dotfiles by default and filters by search, type, and hidden state", async ({
    page,
  }) => {
    await installTauriBridge(page, {
      hosts: [HOST],
      localFiles: {
        path: "/Users/test",
        files: [
          {
            name: ".ssh",
            path: "/Users/test/.ssh",
            kind: "folder",
            size: "—",
            modified: "Nov 3 2026",
          },
          {
            name: "src",
            path: "/Users/test/src",
            kind: "folder",
            size: "—",
            modified: "Nov 20 2026",
          },
          {
            name: ".env",
            path: "/Users/test/.env",
            kind: "file",
            size: "12 B",
            modified: "Nov 27 2026",
          },
          {
            name: "README.md",
            path: "/Users/test/README.md",
            kind: "file",
            size: "42 B",
            modified: "Nov 29 2026",
          },
        ],
      },
      remoteFiles: {
        "": {
          path: ROOT,
          files: [
            {
              name: ".config",
              path: `${ROOT}/.config`,
              kind: "folder",
              size: "—",
              modified: "Nov 15 2026",
            },
            {
              name: "src",
              path: `${ROOT}/src`,
              kind: "folder",
              size: "—",
              modified: "Nov 20 2026",
            },
            {
              name: ".env",
              path: `${ROOT}/.env`,
              kind: "file",
              size: "18 B",
              modified: "Nov 27 2026",
            },
            {
              name: "server.log",
              path: `${ROOT}/server.log`,
              kind: "file",
              size: "1.2 KB",
              modified: "Nov 29 2026",
            },
          ],
        },
      },
    });
    await gotoHosts(page);
    await page
      .getByRole("button", { name: "Connect to remote-files-host" })
      .click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Open terminal" })
      .click();
    await expect(page.locator(".xterm")).toBeVisible();
    await page
      .getByRole("group", { name: "Open host tabs" })
      .getByRole("button", { name: "SFTP", exact: true })
      .click();

    const localPane = page
      .locator("section")
      .filter({ has: page.getByRole("heading", { name: "Local", exact: true }) });
    const remotePane = page.locator("section").filter({
      has: page.getByRole("heading", { name: "remote-files-host", exact: true }),
    });

    await expect(
      localPane.getByRole("button", { name: /^src / }),
    ).toBeVisible();
    await expect(localPane.getByText(".ssh", { exact: true })).toHaveCount(0);
    await expect(localPane.getByText(".env", { exact: true })).toHaveCount(0);
    await expect(localPane.getByText("Kind", { exact: true })).toHaveCount(0);

    await localPane.getByLabel("Search local files").fill("read");
    await expect(
      localPane.getByRole("button", { name: /^README\.md / }),
    ).toBeVisible();
    await expect(
      localPane.getByRole("button", { name: /^src / }),
    ).toHaveCount(0);
    await localPane.getByRole("button", { name: "Clear local search" }).click();
    await expect(
      localPane.getByRole("button", { name: /^src / }),
    ).toBeVisible();

    await localPane.getByRole("button", { name: "Filter local files" }).click();
    await page.getByRole("menuitemradio", { name: "Folders" }).click();
    await expect(
      localPane.getByRole("button", { name: /^src / }),
    ).toBeVisible();
    await expect(
      localPane.getByRole("button", { name: /^README\.md / }),
    ).toHaveCount(0);

    await localPane.getByRole("button", { name: "Filter local files" }).click();
    await page.getByRole("menuitemradio", { name: "Files" }).click();
    await expect(
      localPane.getByRole("button", { name: /^README\.md / }),
    ).toBeVisible();
    await expect(
      localPane.getByRole("button", { name: /^src / }),
    ).toHaveCount(0);

    await localPane.getByRole("button", { name: "Filter local files" }).click();
    await page.getByRole("menuitemcheckbox", { name: "Hidden files" }).click();
    await expect(localPane.getByText(".env", { exact: true })).toBeVisible();
    await expect(localPane.getByText(".ssh", { exact: true })).toHaveCount(0);

    await localPane.getByRole("button", { name: "Filter local files" }).click();
    await page.getByRole("menuitemradio", { name: "All items" }).click();
    await expect(localPane.getByText(".ssh", { exact: true })).toBeVisible();

    await expect(remotePane.getByText(".config", { exact: true })).toHaveCount(0);
    await remotePane.getByLabel("Search remote files").fill("server");
    await expect(
      remotePane.getByRole("button", { name: /^server\.log / }),
    ).toBeVisible();
    await expect(
      remotePane.getByRole("button", { name: /^src / }),
    ).toHaveCount(0);
  });
});

test.describe("host presence", () => {
  test("a workspace marks the host online and closing its last tab resets it", async ({
    page,
  }) => {
    const host = makeHost({
      id: "presence-host",
      name: "presence-host",
      host: "presence.example",
      user: "tester",
    });
    await installTauriBridge(page, {
      hosts: [host],
      remoteFiles: {
        "": {
          path: ROOT,
          files: [
            {
              name: "README.md",
              path: `${ROOT}/README.md`,
              kind: "file",
              size: "42 B",
              modified: "Nov 29 08:10",
            },
          ],
        },
      },
    });
    await gotoHosts(page);
    await page
      .getByRole("button", { name: "Actions for presence-host" })
      .click();
    await page.getByRole("menuitem", { name: "Open SFTP" }).click();
    await expect(page.getByRole("heading", { name: "presence-host" })).toBeVisible();
    await expect(
      page.getByRole("button", { name: /^README\.md / }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Back to Hosts" }).click();
    await expect(
      page.getByRole("button", { name: /^presence-host, online/ }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Close SFTP" }).click();
    await expect(
      page.getByRole("button", { name: /^presence-host, offline/ }),
    ).toBeVisible();
  });
});

test.describe("workspace lifecycle", () => {
  test("infrastructure navigation only exists while a workspace is connected", async ({
    page,
  }) => {
    await installTauriBridge(page, {
      hosts: [HOST],
      remoteFiles: {
        "": { path: ROOT, files: [] },
        [`${ROOT}/src`]: { path: `${ROOT}/src`, files: [] },
      },
    });
    await gotoHosts(page);
    await expect(
      page.getByRole("button", { name: "Port forwarding", exact: true }),
    ).toHaveCount(0);

    await page
      .getByRole("button", { name: "Connect to remote-files-host" })
      .click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Open terminal" })
      .click();
    await expect(page.locator(".xterm")).toBeVisible();

    await expect(
      page.getByRole("button", { name: "Port forwarding", exact: true }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Close SFTP" }).click();
    await page.getByRole("button", { name: "Close Project" }).click();
    await page
      .getByRole("button", { name: "Close remote-files-host terminal" })
      .click();
    await expect(page.getByRole("heading", { name: "Hosts" })).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Port forwarding", exact: true }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Monitoring", exact: true }),
    ).toHaveCount(0);
  });
});
