"use client";

import { useMemo, useState, type FormEvent } from "react";
import { Check, KeyRound, RefreshCw, Search, Server } from "@/components/ui/icons";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { SelectField } from "@/components/ui/select-field";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  createConnectionProfile,
  validateConnectionTarget,
  type Connection,
} from "@/lib/connections";
import { cn } from "@/lib/utils";
import { isNativeBackend } from "@/services/native-backend";
import {
  listSshConfig,
  type SshConfigHost,
  type SshConfigResult,
} from "@/services/ssh-config";

function slugify(value: string) {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || `host-${Date.now().toString(36)}`
  );
}

export function HostEditorDialog({
  open,
  host,
  folders,
  onClose,
  onSubmit,
}: {
  open: boolean;
  host?: Connection;
  folders: string[];
  onClose: () => void;
  onSubmit: (host: Connection) => void;
}) {
  const [name, setName] = useState(host?.name ?? "");
  const [address, setAddress] = useState(host?.host ?? "");
  const [user, setUser] = useState(host?.user ?? "deploy");
  const [port, setPort] = useState(String(host?.port ?? 22));
  const [folder, setFolder] = useState(host?.group ?? folders[0] ?? "General");
  const [tags, setTags] = useState(host?.tags.join(", ") ?? "");
  const [error, setError] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const portValue = Number(port);
    if (!name.trim()) {
      setError("Name is required.");
      return;
    }
    const targetError = validateConnectionTarget(address, user, portValue);
    if (targetError) {
      setError(targetError);
      return;
    }

    const profile =
      host ??
      createConnectionProfile({
        id: `${slugify(name)}-${Date.now().toString(36).slice(-4)}`,
        name: name.trim(),
        host: address.trim(),
        user: user.trim(),
      });

    onSubmit({
      ...profile,
      name: name.trim(),
      host: address.trim(),
      user: user.trim(),
      port: portValue,
      group: folder,
      tags: tags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
    });
  }

  return (
    <Sheet open={open} onOpenChange={(next) => !next && onClose()}>
      <SheetContent side="right" className="w-full sm:max-w-[560px]">
        <form noValidate onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
          <SheetHeader className="border-b border-border">
            <SheetTitle>{host ? "Edit host" : "New host"}</SheetTitle>
            <SheetDescription>
              {host
                ? "Update the profile used by terminals, SFTP, and inspectors."
                : "Add a host profile for terminals, SFTP, and team sessions."}
            </SheetDescription>
          </SheetHeader>

          <div className="pd-scroll min-h-0 flex-1">
            <div className="grid gap-3 p-5 sm:grid-cols-2">
            <label className="block">
              <span className="text-[16px] font-medium text-text">Name</span>
              <Input
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  setError("");
                }}
                placeholder="prod-api-02"
                className="mt-1.5"
                autoFocus
              />
            </label>
            <label className="block">
              <span className="text-[16px] font-medium text-text">Host</span>
              <Input
                value={address}
                onChange={(event) => {
                  setAddress(event.target.value);
                  setError("");
                }}
                placeholder="10.24.8.30"
                className="mt-1.5 font-mono"
              />
            </label>
            <label className="block">
              <span className="text-[16px] font-medium text-text">User</span>
              <Input
                value={user}
                onChange={(event) => {
                  setUser(event.target.value);
                  setError("");
                }}
                placeholder="deploy"
                className="mt-1.5 font-mono"
              />
            </label>
            <label className="block">
              <span className="text-[16px] font-medium text-text">Port</span>
              <Input
                value={port}
                onChange={(event) => {
                  setPort(event.target.value);
                  setError("");
                }}
                placeholder="22"
                inputMode="numeric"
                className="mt-1.5 font-mono"
              />
            </label>
            <div>
              <span className="text-[16px] font-medium text-text">Folder</span>
              <SelectField
                value={folder}
                onValueChange={setFolder}
                options={folders.map((item) => ({ value: item, label: item }))}
                label="Folder"
                fullWidth
                className="mt-1.5"
              />
            </div>
            <label className="block">
              <span className="text-[16px] font-medium text-text">Tags</span>
              <Input
                value={tags}
                onChange={(event) => setTags(event.target.value)}
                placeholder="api, staging"
                className="mt-1.5 font-mono"
              />
            </label>
            </div>
            {error && <p className="px-5 pb-4 text-[16px] text-danger">{error}</p>}
          </div>

          <SheetFooter>
            <Button variant="secondary" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm">
              {host ? "Save changes" : "Create host"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}

export function ImportHostsDialog({
  open,
  onClose,
  onImport,
}: {
  open: boolean;
  onClose: () => void;
  onImport: (hosts: Connection[]) => void;
}) {
  const [source, setSource] = useState<"paste" | "config">("paste");
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [config, setConfig] = useState<SshConfigResult | null>(null);
  const [configError, setConfigError] = useState("");
  const [configLoading, setConfigLoading] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState("");
  const native = isNativeBackend();

  const parsed = useMemo(() => {
    return value
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .flatMap((line, index) => {
        const [address, alias] = line.split(/\s+/);
        const match = address?.match(/^(?:([^@]+)@)?([^:]+)(?::(\d+))?$/);
        if (!match) return [];
        const [, parsedUser = "deploy", parsedHost, parsedPort = "22"] = match;
        const portValue = Number(parsedPort);
        if (
          !parsedHost ||
          validateConnectionTarget(parsedHost, parsedUser, portValue)
        ) {
          return [];
        }
        const name = alias || parsedHost;
        return [
          createConnectionProfile({
            id: `imported-${slugify(name)}-${index}`,
            name,
            host: parsedHost,
            user: parsedUser,
            port: portValue,
            group: "Imported",
            tags: ["imported"],
          }),
        ];
      });
  }, [value]);

  const filteredHosts = useMemo(() => {
    const hosts = config?.hosts ?? [];
    const normalized = query.trim().toLowerCase();
    if (!normalized) return hosts;
    return hosts.filter((host) =>
      `${host.alias} ${host.hostName} ${host.user} ${host.port}`
        .toLowerCase()
        .includes(normalized),
    );
  }, [config, query]);

  const selectedHosts = useMemo(
    () => (config?.hosts ?? []).filter((host) => selected.has(host.alias)),
    [config, selected],
  );
  const importCount = source === "paste" ? parsed.length : selectedHosts.length;
  const allFilteredSelected =
    filteredHosts.length > 0 &&
    filteredHosts.every((host) => selected.has(host.alias));

  async function loadConfig() {
    if (!native) return;
    setConfigLoading(true);
    setConfigError("");
    try {
      const next = await listSshConfig();
      setConfig(next);
      setSelected(new Set());
    } catch (caught) {
      setConfigError(caught instanceof Error ? caught.message : String(caught));
    } finally {
      setConfigLoading(false);
    }
  }

  function chooseSource(next: "paste" | "config") {
    setSource(next);
    setError("");
    if (next === "config" && !config && !configLoading) {
      void loadConfig();
    }
  }

  function toggleHost(alias: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(alias)) next.delete(alias);
      else next.add(alias);
      return next;
    });
  }

  function selectAllVisible() {
    setSelected(new Set(filteredHosts.map((host) => host.alias)));
  }

  function configHostToConnection(host: SshConfigHost, index: number) {
    return createConnectionProfile({
      id: `ssh-config-${slugify(host.alias)}-${index}`,
      name: host.alias,
      // Keep the alias so OpenSSH can resolve HostName, IdentityFile,
      // ProxyJump, and the rest of the ~/.ssh/config entry at connect time.
      host: host.alias,
      user: host.user,
      port: host.port,
      group: "Imported",
      tags: ["imported", "ssh-config"],
    });
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (source === "paste") {
      if (parsed.length === 0) {
        setError("Add at least one host in user@host or host format.");
        return;
      }
      onImport(parsed);
      return;
    }
    if (selectedHosts.length === 0) {
      setError("Select at least one host from your SSH config.");
      return;
    }
    onImport(
      selectedHosts.map((host, index) => configHostToConnection(host, index)),
    );
  }

  return (
    <Sheet open={open} onOpenChange={(next) => !next && onClose()}>
      <SheetContent side="right" className="w-full sm:max-w-[580px]">
        <form noValidate onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
          <SheetHeader>
            <SheetTitle>Import hosts</SheetTitle>
            <SheetDescription>
              Bring existing SSH targets into Shachi. Nothing is imported until
              you select it.
            </SheetDescription>
          </SheetHeader>

          <div className="flex min-h-0 flex-1 flex-col">
            <div className="shrink-0 px-5 pt-4">
              <ToggleGroup
                type="single"
                value={source}
                onValueChange={(next) => {
                  if (next) chooseSource(next as "paste" | "config");
                }}
                aria-label="Import source"
                className="w-full rounded-[8px] bg-surface-raised p-0.5"
              >
                <ToggleGroupItem value="paste" className="h-8 flex-1">
                  Paste
                </ToggleGroupItem>
                <ToggleGroupItem value="config" className="h-8 flex-1">
                  SSH config
                </ToggleGroupItem>
              </ToggleGroup>
            </div>

            {source === "paste" ? (
              <div className="pd-scroll min-h-0 flex-1 p-5">
                <Textarea
                  value={value}
                  onChange={(event) => {
                    setValue(event.target.value);
                    setError("");
                  }}
                  aria-label="Hosts to import"
                  placeholder={
                    "deploy@10.24.30.4 prod-worker-01\nops@10.24.30.5:2222 prod-worker-02"
                  }
                  className="min-h-[260px]"
                  autoFocus
                />
                <div className="mt-2 flex items-center justify-between text-[16px] text-subtle">
                  <span>{parsed.length} hosts ready</span>
                  <span className="font-mono">SSH · ed25519</span>
                </div>
                {error && <p className="mt-2 text-[16px] text-danger">{error}</p>}
              </div>
            ) : (
              <div className="flex min-h-0 flex-1 flex-col">
                <div className="shrink-0 space-y-2.5 px-5 pt-4 pb-3">
                  <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-subtle" />
                    <Input
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                      placeholder="Filter SSH config..."
                      aria-label="Filter SSH config hosts"
                      className="pl-9"
                    />
                  </div>
                  <div className="flex min-w-0 items-center justify-between gap-2">
                    <span className="truncate font-mono text-[16px] text-subtle">
                      {config?.path ?? "~/.ssh/config"}
                    </span>
                    <span className="shrink-0 text-[16px] text-subtle">
                      {selected.size} selected
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-8 px-2"
                        onClick={selectAllVisible}
                        disabled={filteredHosts.length === 0 || allFilteredSelected}
                      >
                        Select all
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-8 px-2"
                        onClick={() => setSelected(new Set())}
                        disabled={selected.size === 0}
                      >
                        Clear
                      </Button>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-8 gap-1.5 px-2"
                      onClick={() => void loadConfig()}
                      disabled={!native || configLoading}
                    >
                      <RefreshCw
                        className={cn("h-4 w-4", configLoading && "animate-spin")}
                      />
                      Refresh
                    </Button>
                  </div>
                  {config && config.skippedPatterns > 0 && (
                    <p className="text-[16px] leading-5 text-subtle">
                      {config.skippedPatterns} wildcard or Match{" "}
                      {config.skippedPatterns === 1 ? "entry" : "entries"} skipped.
                    </p>
                  )}
                </div>

                <div className="pd-scroll min-h-0 flex-1 px-5 pb-5">
                  {!native ? (
                    <div className="flex flex-col items-center px-4 py-10 text-center">
                      <div className="pd-icon-tile flex h-12 w-12 items-center justify-center rounded-[14px] text-muted">
                        <Server className="h-5 w-5" />
                      </div>
                      <p className="mt-3 text-[16px] font-medium text-text">
                        Desktop app required
                      </p>
                      <p className="mt-1 max-w-[300px] text-[16px] leading-6 text-subtle">
                        SSH config is read locally by the Shachi desktop app. Use
                        Paste to import hosts in the browser preview.
                      </p>
                    </div>
                  ) : configLoading && !config ? (
                    <div className="flex items-center justify-center gap-2 py-12 text-[16px] text-subtle">
                      <Spinner label="Reading SSH config" />
                      Reading SSH config…
                    </div>
                  ) : configError ? (
                    <div className="flex flex-col items-center px-4 py-10 text-center">
                      <p className="text-[16px] font-medium text-text">
                        Could not read SSH config
                      </p>
                      <p className="mt-1 max-w-[340px] text-[16px] leading-6 text-danger">
                        {configError}
                      </p>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        className="mt-4"
                        onClick={() => void loadConfig()}
                      >
                        Try again
                      </Button>
                    </div>
                  ) : filteredHosts.length === 0 ? (
                    <div className="flex flex-col items-center px-4 py-10 text-center">
                      <div className="pd-icon-tile flex h-12 w-12 items-center justify-center rounded-[14px] text-muted">
                        <Server className="h-5 w-5" />
                      </div>
                      <p className="mt-3 text-[16px] font-medium text-text">
                        {query.trim() ? "No matching hosts" : "No hosts found"}
                      </p>
                      <p className="mt-1 max-w-[340px] text-[16px] leading-6 text-subtle">
                        {query.trim()
                          ? "Try another alias, hostname, or user."
                          : "Add concrete Host entries to ~/.ssh/config, or use Paste."}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-0.5">
                      {filteredHosts.map((host) => {
                        const checked = selected.has(host.alias);
                        return (
                          <button
                            key={host.alias}
                            type="button"
                            aria-pressed={checked}
                            aria-label={`${host.alias}, ${host.user}@${host.hostName}, port ${host.port}`}
                            onClick={() => {
                              toggleHost(host.alias);
                              setError("");
                            }}
                            className={cn(
                              "group flex w-full items-center gap-3 rounded-[8px] px-3 py-2.5 text-left transition-colors",
                              checked
                                ? "bg-accent/[0.08]"
                                : "hover:bg-surface-hover/50",
                            )}
                          >
                            <span className="pd-icon-tile flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] text-signal">
                              <Server className="h-4 w-4" />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[16px] font-medium text-text">
                                {host.alias}
                              </span>
                              <span className="block truncate font-mono text-[16px] text-subtle">
                                {host.user}@{host.hostName}:{host.port}
                              </span>
                            </span>
                            {host.identityFile && (
                              <span
                                title={host.identityFile}
                                className="hidden shrink-0 text-subtle sm:inline-flex"
                              >
                                <KeyRound className="h-4 w-4" />
                                <span className="sr-only">Uses identity file</span>
                              </span>
                            )}
                            <span
                              aria-hidden="true"
                              className={cn(
                                "flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] transition-colors",
                                checked
                                  ? "bg-accent text-on-accent"
                                  : "border border-border-strong text-transparent",
                              )}
                            >
                              <Check className="h-3.5 w-3.5" />
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                  {error && (
                    <p className="mt-3 text-[16px] text-danger">{error}</p>
                  )}
                </div>
              </div>
            )}
          </div>

          <SheetFooter className="items-center border-t-0">
            <span className="mr-auto text-[16px] text-subtle">
              {importCount} {importCount === 1 ? "host" : "hosts"} selected
            </span>
            <Button variant="secondary" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={importCount === 0}
            >
              Import {importCount > 0 ? `${importCount} ` : ""}
              {importCount === 1 ? "host" : "hosts"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
