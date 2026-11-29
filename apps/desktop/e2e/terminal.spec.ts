import { expect, test, type Page } from "./fixtures";
import {
  bridgeCalls,
  bridgeHandle,
  bridgeSessions,
  gotoHosts,
  installTauriBridge,
  makeHost,
  waitForBridgeCommand,
  type BridgeSession,
} from "./tauri-bridge";

const MOD = process.platform === "darwin" ? "Meta" : "Control";

const HOST = makeHost({
  id: "terminal-host",
  name: "terminal-host",
  host: "terminal.example",
  user: "tester",
});

async function openTerminal(page: Page, hostName = HOST.name) {
  await page
    .getByRole("button", { name: `Connect to ${hostName}` })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Open terminal" }).click();
  await expect(page.locator(".xterm").first()).toBeVisible();
}

function screen(page: Page, index = 0) {
  return page.locator(".xterm-accessibility-tree").nth(index);
}

async function typeCommand(page: Page, command: string) {
  await page.locator(".xterm").first().click();
  await page.keyboard.type(command);
  await page.keyboard.press("Enter");
}

async function latestSession(page: Page): Promise<{
  id: string;
  session: BridgeSession;
}> {
  const openCalls = await bridgeCalls(page, "ssh_session_open");
  const request = openCalls.at(-1)?.args.request as { sessionId: string };
  const sessions = await bridgeSessions(page);
  return { id: request.sessionId, session: sessions[request.sessionId] };
}

test.describe("SSH terminal", () => {
  test("streams output, accepts input, and sends the target to the backend", async ({
    page,
  }) => {
    await installTauriBridge(page, { hosts: [HOST] });
    await gotoHosts(page);

    await page.getByRole("button", { name: "Connect to terminal-host" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: "Verify access" }).click();
    await expect(dialog.getByText("SSH verified")).toBeVisible();
    await dialog.getByRole("button", { name: "Open terminal" }).click();

    await expect(page.locator(".xterm").first()).toBeVisible();
    await expect(screen(page)).toContainText("Welcome to tester@terminal.example");

    await typeCommand(page, "uptime");
    await expect(screen(page)).toContainText("ran: uptime");
    await expect(screen(page)).toContainText("$");

    const openCall = await waitForBridgeCommand(page, "ssh_session_open");
    const request = openCall.args.request as {
      host: string;
      user: string;
      port: number;
      cols: number;
      rows: number;
    };
    expect(request.host).toBe("terminal.example");
    expect(request.user).toBe("tester");
    expect(request.port).toBe(22);
    expect(request.cols).toBeGreaterThan(10);
    expect(request.rows).toBeGreaterThan(5);

    const writes = await bridgeCalls(page, "ssh_session_write");
    expect(writes.length).toBeGreaterThan(0);
    expect(writes.map((call) => call.args.data).join("")).toContain("uptime");

    await expect(
      page.getByRole("button", { name: "terminal-host", exact: true }),
    ).toBeVisible();
  });

  test("resizes the PTY when the window size changes", async ({ page }) => {
    await installTauriBridge(page, { hosts: [HOST] });
    await gotoHosts(page);
    await openTerminal(page);
    await expect(screen(page)).toContainText("Welcome");

    const openCall = await waitForBridgeCommand(page, "ssh_session_open");
    const request = openCall.args.request as {
      sessionId: string;
      cols: number;
      rows: number;
    };

    await page.setViewportSize({ width: 1100, height: 780 });
    await expect
      .poll(async () => {
        const resizes = await bridgeCalls(page, "ssh_session_resize");
        const last = resizes.at(-1)?.args as
          | { cols: number; rows: number }
          | undefined;
        return Boolean(
          last &&
            (last.cols !== request.cols || last.rows !== request.rows),
        );
      })
      .toBe(true);

    const resizes = await bridgeCalls(page, "ssh_session_resize");
    const resize = resizes.at(-1)?.args as { cols: number; rows: number };
    expect(resize.cols).not.toBe(request.cols);
    expect(resize.rows).not.toBe(request.rows);

    const current = (await bridgeSessions(page))[request.sessionId];
    await typeCommand(page, "stty size");
    await expect(screen(page)).toContainText(
      `${current.rows} ${current.cols}`,
    );
  });

  test("supports split panes, maximize, copy, and clear", async ({ page }) => {
    await installTauriBridge(page, { hosts: [HOST] });
    await gotoHosts(page);
    await openTerminal(page);
    await expect(screen(page)).toContainText("Welcome");

    await page.getByRole("button", { name: "Split terminal" }).click();
    await expect(page.locator(".xterm")).toHaveCount(2);
    await expect(screen(page, 0)).toContainText(
      "Welcome to tester@terminal.example",
    );
    await expect(screen(page, 1)).toContainText(
      "Welcome to tester@terminal.example",
    );
    await expect
      .poll(async () => (await bridgeCalls(page, "ssh_session_open")).length)
      .toBeGreaterThanOrEqual(2);

    const sessions = await bridgeSessions(page);
    const activeIds = Object.entries(sessions)
      .filter(([, session]) => !session.closed)
      .map(([id]) => id);
    expect(activeIds.length).toBeGreaterThanOrEqual(2);
    const secondId = activeIds[1];
    expect(activeIds[0]).not.toBe(secondId);

    await page.locator(".xterm").first().click();
    await page.keyboard.type("uptime");
    await page.keyboard.press("Enter");
    await expect(screen(page, 0)).toContainText("ran: uptime");
    await expect(screen(page, 1)).not.toContainText("ran: uptime");

    await page.getByRole("button", { name: "Copy terminal buffer" }).click();
    await expect(page.getByText("Buffer copied")).toBeVisible();
    await expect
      .poll(async () => (await bridgeHandle(page)).clipboardWrites.at(-1) ?? "")
      .toContain("Welcome to tester@terminal.example");
    await expect
      .poll(async () => (await bridgeHandle(page)).clipboardWrites.at(-1) ?? "")
      .toContain("ran: uptime");

    await page.getByRole("button", { name: "Maximize terminal" }).click();
    await expect(
      page.getByRole("button", { name: "Restore terminal" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Restore terminal" }).click();

    await page.getByRole("button", { name: "More terminal actions" }).click();
    await page.getByRole("menuitem", { name: "Clear buffer" }).click();
    await expect(screen(page, 0)).not.toContainText(
      "Welcome to tester@terminal.example",
    );

    await page
      .getByRole("button", { name: "Close split terminal" })
      .click();
    await expect(page.locator(".xterm")).toHaveCount(1);
    await expect
      .poll(async () => {
        const closed = await bridgeCalls(page, "ssh_session_close");
        return closed.some((call) => call.args.sessionId === secondId);
      })
      .toBe(true);
  });

  test("reconnects after a clean shell exit", async ({ page }) => {
    await installTauriBridge(page, { hosts: [HOST] });
    await gotoHosts(page);
    await openTerminal(page);
    await expect(screen(page)).toContainText("Welcome");

    await typeCommand(page, "exit");
    await expect(
      page.getByText("Session ended", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Reconnect" }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Reconnect" }).click();
    await expect
      .poll(async () => (await bridgeCalls(page, "ssh_session_open")).length)
      .toBe(2);
    await expect(screen(page)).toContainText("Welcome to tester@terminal.example");
  });

  test("an immediate exit never marks the host online", async ({ page }) => {
    await installTauriBridge(page, {
      hosts: [HOST],
      session: {
        immediateExit: {
          code: 255,
          message: "Host key verification failed.",
          beforeOpen: true,
        },
      },
    });
    await gotoHosts(page);
    await openTerminal(page);

    await expect(
      page.getByText("Connection failed", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText("Host key verification failed.").first(),
    ).toBeVisible();
    await expect(screen(page)).not.toContainText("Welcome");

    await page.getByRole("button", { name: "Show details panel" }).click();
    await page.getByRole("button", { name: "Show details" }).click();
    await expect(page.getByText("offline", { exact: true })).toBeVisible();
  });

  test("authentication failure is visible and can recover on reconnect", async ({
    page,
  }) => {
    await installTauriBridge(page, {
      hosts: [HOST],
      session: { authFailure: "Permission denied (publickey)." },
    });
    await gotoHosts(page);
    await openTerminal(page);

    await expect(
      page.getByText("Connection failed", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText("Permission denied (publickey).").first(),
    ).toBeVisible();

    await page.evaluate(() => {
      const handle = (
        window as unknown as {
          __SHACHI_E2E__: {
            setSessionConfig: (patch: {
              authFailure?: string;
              welcome?: string;
            }) => void;
          };
        }
      ).__SHACHI_E2E__;
      handle.setSessionConfig({
        authFailure: undefined,
        welcome: "Recovered session\r\n$ ",
      });
    });

    await page.getByRole("button", { name: "Reconnect" }).click();
    await expect(screen(page)).toContainText("Recovered session");
    await expect(
      page.getByText("Connection failed", { exact: true }),
    ).toHaveCount(0);
  });

  test("switching host tabs keeps the PTY alive until its tab closes", async ({
    page,
  }) => {
    await installTauriBridge(page, { hosts: [HOST] });
    await gotoHosts(page);
    await openTerminal(page);
    const { id } = await latestSession(page);
    await expect(screen(page)).toContainText("Welcome");

    const projectTab = page
      .getByRole("group", { name: "Open host tabs" })
      .getByRole("button", { name: "Project", exact: true });
    await projectTab.click();
    await expect(projectTab).toHaveAttribute("aria-current", "page");
    await page.waitForTimeout(250);
    const closedWhileAway = (await bridgeCalls(page, "ssh_session_close")).some(
      (call) => call.args.sessionId === id,
    );
    expect(closedWhileAway).toBe(false);

    await page
      .getByRole("button", { name: "terminal-host", exact: true })
      .click();
    await expect(page.locator(".xterm").first()).toBeVisible();
    await expect(screen(page)).toContainText("Welcome");

    await page
      .getByRole("button", { name: "Close terminal-host terminal" })
      .click();
    await expect
      .poll(async () => {
        const closed = await bridgeCalls(page, "ssh_session_close");
        return closed.some((call) => call.args.sessionId === id);
      })
      .toBe(true);
  });

  test("asks for a password before opening a password-protected host", async ({
    page,
  }) => {
    await installTauriBridge(page, {
      hosts: [HOST],
      verification: {
        ok: false,
        message: "Permission denied (publickey,password).",
      },
      passwordVerification: { ok: true },
    });
    await gotoHosts(page);
    await page.getByRole("button", { name: "Connect to terminal-host" }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Open terminal" })
      .click();

    await expect(
      page.getByRole("heading", { name: "Password required" }),
    ).toBeVisible();
    await expect(page.locator(".xterm")).toHaveCount(0);
    await page.getByLabel("Password").fill("secret");
    await page.getByRole("button", { name: "Connect", exact: true }).click();

    await expect(page.locator(".xterm").first()).toBeVisible();
    await expect(screen(page)).toContainText("Welcome");
    const opened = (await bridgeCalls(page, "ssh_session_open")).at(-1);
    expect((opened?.args.request as { password?: string }).password).toBe(
      "secret",
    );
  });

  test("keeps the password page when the password is rejected", async ({
    page,
  }) => {
    await installTauriBridge(page, {
      hosts: [HOST],
      verification: {
        ok: false,
        message: "Permission denied (publickey,password).",
      },
      passwordVerification: {
        ok: false,
        message: "Permission denied (password).",
      },
    });
    await gotoHosts(page);
    await page.getByRole("button", { name: "Connect to terminal-host" }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Open terminal" })
      .click();

    await expect(
      page.getByRole("heading", { name: "Password required" }),
    ).toBeVisible();
    await page.getByLabel("Password").fill("wrong");
    await page.getByRole("button", { name: "Connect", exact: true }).click();
    await expect(page.getByText("Permission denied (password).")).toBeVisible();
    await expect(page.locator(".xterm")).toHaveCount(0);
    expect(await bridgeCalls(page, "ssh_session_open")).toHaveLength(0);
  });

  test("shows host key confirmation before opening the terminal", async ({
    page,
  }) => {
    await installTauriBridge(page, {
      hosts: [HOST],
      verification: {
        ok: false,
        message: "Host key verification failed.",
      },
    });
    await gotoHosts(page);
    await page.getByRole("button", { name: "Connect to terminal-host" }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Open terminal" })
      .click();

    await expect(
      page.getByRole("heading", { name: "Host key confirmation required" }),
    ).toBeVisible();
    await expect(page.locator(".xterm")).toHaveCount(0);
    await page.getByRole("button", { name: "Open Known Hosts" }).click();
    await expect(
      page.getByRole("heading", { name: "Known Hosts" }),
    ).toBeVisible();
  });

  test("host tabs are unavailable until a host is connected", async ({
    page,
  }) => {
    await installTauriBridge(page, { hosts: [] });
    await gotoHosts(page);

    await expect(page.getByRole("button", { name: "New tab" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "SFTP", exact: true })).toHaveCount(
      0,
    );
    await page.keyboard.press(`${MOD}+t`);
    await expect(page.getByText("Connect to a host first")).toBeVisible();
    await expect(page.getByRole("button", { name: "Hosts", exact: true })).toBeVisible();
  });

  test("the browser preview does not fake a terminal", async ({ page }) => {
    await installTauriBridge(page, { native: false, hosts: [HOST] });
    await gotoHosts(page);

    await page
      .getByRole("button", { name: "Connect to terminal-host" })
      .click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Open terminal" })
      .click();
    await expect(page.getByText("Desktop terminal required")).toBeVisible();
    expect(await bridgeCalls(page, "ssh_session_open")).toHaveLength(0);
  });
});
