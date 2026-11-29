import { expect, test, type Page } from "./fixtures";
import {
  bridgeCalls,
  gotoHosts,
  installTauriBridge,
  makeHost,
  waitForBridgeCommand,
  type E2EDockerSnapshot,
} from "./tauri-bridge";

const HOST = makeHost({
  id: "docker-host",
  name: "docker-host",
  host: "docker.example",
  user: "tester",
});

const CAPABILITIES = {
  "docker.example": {
    docker: { available: true, version: "27.5.1" },
    kubernetes: { available: false },
    system: { name: "Ubuntu 24.04.1 LTS", distro: "ubuntu", version: "24.04" },
  },
};

const SNAPSHOT: E2EDockerSnapshot = {
  containers: [
    {
      id: "abc123def456",
      name: "real-api",
      image: "registry.local/team/api:2.0",
      status: "running",
      cpu: 7.5,
      memory: "128.4MiB",
      ports: "8080→80",
      uptime: "3 days ago",
    },
    {
      id: "fff999000111",
      name: "migrate",
      image: "registry.local/team/api:1.9",
      status: "exited",
      cpu: 0,
      memory: "0 B",
      ports: "—",
      uptime: "2 days ago",
    },
  ],
  images: [
    {
      repository: "registry.local/team/api",
      tag: "2.0",
      size: "184MB",
      created: "2 days ago",
    },
  ],
  volumes: [
    {
      name: "app_data",
      driver: "local",
      size: "—",
      mount: "/var/lib/docker/volumes/app_data/_data",
    },
  ],
  networks: [
    { name: "bridge", driver: "bridge", scope: "local", containers: 2 },
    { name: "app", driver: "bridge", scope: "local", containers: 1 },
  ],
};

async function openDocker(page: Page) {
  await gotoHosts(page);
  await page.getByRole("button", { name: "Connect to docker-host" }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Open terminal" })
    .click();
  await expect(page.locator(".xterm")).toBeVisible();
  await page.getByRole("button", { name: "Docker", exact: true }).click();
  await expect(
    page.getByRole("main").getByRole("heading", { name: "Docker" }),
  ).toBeVisible();
}

test.describe("Docker workspace", () => {
  test("shows real containers, logs, and actions instead of fixtures", async ({
    page,
  }) => {
    await installTauriBridge(page, {
      hosts: [HOST],
      capabilities: CAPABILITIES,
      docker: SNAPSHOT,
      dockerLogs: {
        abc123def456: [
          { time: "08:00:00.123", message: "server started" },
          { time: "08:00:01.001", message: "listening on :80" },
        ],
      },
    });
    await openDocker(page);
    await waitForBridgeCommand(page, "docker_snapshot");

    await expect(
      page.getByRole("tab", { name: /^Containers/ }),
    ).toContainText("2");
    await expect(
      page.getByRole("cell", { name: "real-api", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("cell", {
        name: "registry.local/team/api:2.0",
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("cell", { name: "8080→80", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText("ghcr.io/shachi/api:1.8.4", { exact: true }),
    ).toHaveCount(0);
    await expect(
      page.getByText("GET /v1/health 200 4ms", { exact: true }),
    ).toHaveCount(0);

    await waitForBridgeCommand(page, "docker_container_logs");
    await expect(page.getByText("server started", { exact: true })).toBeVisible();
    await expect(
      page.getByText("listening on :80", { exact: true }),
    ).toBeVisible();

    const row = page.getByRole("row", { name: /real-api/ });
    await row.getByRole("button", { name: "Stop real-api" }).click();
    const action = await waitForBridgeCommand(page, "docker_container_action");
    expect(action.args.request).toMatchObject({
      containerId: "abc123def456",
      action: "stop",
    });
    await expect(
      page
        .getByRole("row", { name: /real-api/ })
        .getByText("exited", { exact: true }),
    ).toBeVisible();

    await page.getByRole("tab", { name: /^Images/ }).click();
    await expect(
      page.getByRole("cell", { name: "184MB", exact: true }),
    ).toBeVisible();

    await page.getByRole("tab", { name: /^Volumes/ }).click();
    await expect(
      page.getByRole("cell", { name: "app_data", exact: true }),
    ).toBeVisible();

    await page.getByRole("tab", { name: /^Networks/ }).click();
    await expect(
      page.getByRole("cell", { name: "bridge", exact: true }).first(),
    ).toBeVisible();
  });

  test("runs containers and pulls images through the backend", async ({
    page,
  }) => {
    await installTauriBridge(page, {
      hosts: [HOST],
      capabilities: CAPABILITIES,
      docker: SNAPSHOT,
      dockerRun: { containerId: "run-e2e" },
    });
    await openDocker(page);
    await waitForBridgeCommand(page, "docker_snapshot");

    await page.getByRole("button", { name: "Run container" }).click();
    const form = page.locator('[data-slot="popover-content"]');
    await expect(form.getByText("Start a container on docker-host.")).toBeVisible();
    await form.getByLabel("Name").fill("new-web");
    await form.getByLabel("Image").fill("nginx:alpine");
    await form.getByLabel("Ports").fill("8080:80");
    await form.getByRole("button", { name: "Run container" }).click();
    const run = await waitForBridgeCommand(page, "docker_run_container");
    expect(run.args.request).toMatchObject({
      name: "new-web",
      image: "nginx:alpine",
      ports: "8080:80",
    });
    await expect(
      page.getByRole("cell", { name: "new-web", exact: true }),
    ).toBeVisible();

    await page.getByRole("tab", { name: /^Images/ }).click();
    await page
      .getByRole("row", { name: /registry.local\/team\/api/ })
      .getByRole("button", { name: "Pull" })
      .click();
    const pull = await waitForBridgeCommand(page, "docker_pull_image");
    expect(pull.args.request).toMatchObject({
      image: "registry.local/team/api:2.0",
    });
  });

  test("shows Docker daemon errors and empty snapshots honestly", async ({
    page,
  }) => {
    await installTauriBridge(page, {
      hosts: [HOST],
      capabilities: CAPABILITIES,
      dockerError:
        "permission denied while trying to connect to the Docker daemon socket",
    });
    await openDocker(page);
    await waitForBridgeCommand(page, "docker_snapshot");
    await expect(
      page.getByText("Could not read Docker", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText(/permission denied while trying to connect/),
    ).toBeVisible();

    await page.getByRole("button", { name: "Try again" }).click();
    await expect
      .poll(async () => (await bridgeCalls(page, "docker_snapshot")).length)
      .toBe(2);
  });

  test("shows zero counts instead of seeded Docker fixtures", async ({ page }) => {
    await installTauriBridge(page, {
      hosts: [HOST],
      capabilities: CAPABILITIES,
      docker: {
        containers: [],
        images: [],
        volumes: [],
        networks: [],
      },
    });
    await openDocker(page);
    await waitForBridgeCommand(page, "docker_snapshot");

    await expect(
      page.getByText("No containers", { exact: true }),
    ).toBeVisible();
    await expect(page.getByRole("tab", { name: /^Containers/ })).toContainText(
      "0",
    );
    await expect(
      page.getByText("ghcr.io/shachi/api:1.8.4", { exact: true }),
    ).toHaveCount(0);
  });
});
