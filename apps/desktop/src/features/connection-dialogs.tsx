"use client";

import { useMemo, useState, type FormEvent } from "react";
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
import { Textarea } from "@/components/ui/textarea";
import {
  createConnectionProfile,
  validateConnectionTarget,
  type Connection,
} from "@/lib/connections";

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
  const [value, setValue] = useState("");
  const [error, setError] = useState("");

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

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (parsed.length === 0) {
      setError("Add at least one host in user@host or host format.");
      return;
    }
    onImport(parsed);
  }

  return (
    <Sheet open={open} onOpenChange={(next) => !next && onClose()}>
      <SheetContent side="right" className="w-full sm:max-w-[560px]">
        <form noValidate onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
          <SheetHeader className="border-b border-border">
            <SheetTitle>Import hosts</SheetTitle>
            <SheetDescription>
              Paste one host per line. Use user@host, host, or host:port.
            </SheetDescription>
          </SheetHeader>
          <div className="pd-scroll min-h-0 flex-1 p-5">
            <Textarea
              value={value}
              onChange={(event) => {
                setValue(event.target.value);
                setError("");
              }}
              aria-label="Hosts to import"
              placeholder={"deploy@10.24.30.4 prod-worker-01\nops@10.24.30.5:2222 prod-worker-02"}
              className="min-h-[220px]"
              autoFocus
            />
            <div className="mt-2 flex items-center justify-between text-[16px] text-subtle">
              <span>{parsed.length} hosts ready</span>
              <span className="font-mono">SSH · ed25519</span>
            </div>
            {error && <p className="mt-2 text-[16px] text-danger">{error}</p>}
          </div>
          <SheetFooter>
            <Button variant="secondary" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={parsed.length === 0}
            >
              Import {parsed.length > 0 ? `${parsed.length} hosts` : "hosts"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
