"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EmptyState } from "@/components/ui/empty-state";
import {
  Check,
  Download,
  KeyRound,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2,
} from "@/components/ui/icons";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { Spinner } from "@/components/ui/spinner";
import { Surface } from "@/components/ui/surface";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  keyNameFromPath,
  validateKeyPath,
  validatePrivateKeyPaste,
} from "@/lib/ssh-key";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { isNativeBackend } from "@/services/native-backend";
import {
  discoverSshKeys,
  writeSshKey,
  type DiscoveredSshKey,
  type SshKeyDiscoveryResult,
} from "@/services/ssh-keys";
import { useConnectionsStore } from "@/stores/use-connections-store";
import {
  useKeyStore,
  type SshKeyCredential,
} from "@/stores/use-key-store";

type KeySource = "reference" | "paste";

function KeyEditorDialog({
  open,
  credential,
  onClose,
}: {
  open: boolean;
  credential?: SshKeyCredential;
  onClose: () => void;
}) {
  const keys = useKeyStore((state) => state.keys);
  const addKey = useKeyStore((state) => state.addKey);
  const updateKey = useKeyStore((state) => state.updateKey);
  const replaceIdentityFile = useConnectionsStore(
    (state) => state.replaceIdentityFile,
  );
  const [name, setName] = useState(credential?.name ?? "");
  const [path, setPath] = useState(credential?.path ?? "");
  const [source, setSource] = useState<KeySource>("reference");
  const [content, setContent] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function close() {
    setContent("");
    onClose();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const pathError = validateKeyPath(path);
    if (pathError) {
      setError(pathError);
      return;
    }
    const cleanPath = path.trim();
    if (
      keys.some(
        (key) => key.id !== credential?.id && key.path === cleanPath,
      )
    ) {
      setError("A key with this path already exists.");
      return;
    }

    if (credential) {
      const updated = updateKey(credential.id, name, cleanPath);
      if (updated && updated.path !== credential.path) {
        replaceIdentityFile(credential.path, updated.path);
      }
      toast({
        title: "Key updated",
        description: updated?.name ?? credential.name,
        tone: "success",
      });
      close();
      return;
    }

    if (source === "paste") {
      const pasteError = validatePrivateKeyPaste(content);
      if (pasteError) {
        setError(pasteError);
        return;
      }
      setSaving(true);
      try {
        const written = await writeSshKey({ path: cleanPath, content });
        const key = addKey(
          name || keyNameFromPath(written.path),
          written.path,
          written.keyType,
        );
        toast({
          title: "Key saved",
          description: key.name,
          tone: "success",
        });
        close();
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : String(caught));
      } finally {
        setSaving(false);
      }
      return;
    }

    const key = addKey(name || keyNameFromPath(cleanPath), cleanPath);
    toast({
      title: "Key added",
      description: key.name,
      tone: "success",
    });
    close();
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => !next && !saving && close()}
    >
      <DialogContent className="max-w-lg p-5">
        <DialogHeader>
          <DialogTitle>{credential ? "Edit SSH key" : "Add SSH key"}</DialogTitle>
          <DialogDescription>
            {!credential && source === "paste"
              ? "The pasted key is saved to the path with private permissions."
              : "Only the path is stored. The private key stays on disk."}
          </DialogDescription>
        </DialogHeader>

        <form noValidate onSubmit={submit} className="mt-4 space-y-3">
          {!credential && (
            <ToggleGroup
              type="single"
              value={source}
              onValueChange={(next) => {
                if (!next) return;
                setSource(next as KeySource);
                setError("");
              }}
              aria-label="Key source"
              className="w-full rounded-[8px] bg-surface-raised p-0.5"
            >
              <ToggleGroupItem value="reference" className="h-8 flex-1">
                Use existing file
              </ToggleGroupItem>
              <ToggleGroupItem value="paste" className="h-8 flex-1">
                Paste key
              </ToggleGroupItem>
            </ToggleGroup>
          )}
          <div className="grid gap-3 sm:grid-cols-[170px_1fr]">
            <label className="block">
              <span className="text-[16px] font-medium text-text">Name</span>
              <Input
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  setError("");
                }}
                placeholder="Workspace key"
                className="mt-1.5"
                autoFocus
              />
            </label>
            <label className="block">
              <span className="text-[16px] font-medium text-text">Key path</span>
              <Input
                value={path}
                onChange={(event) => {
                  setPath(event.target.value);
                  setError("");
                }}
                placeholder="~/.ssh/id_ed25519"
                className="mt-1.5 font-mono"
              />
            </label>
          </div>
          {!credential && source === "paste" && (
            <div>
              <label className="block">
                <span className="text-[16px] font-medium text-text">
                  Private key
                </span>
                <Textarea
                  value={content}
                  onChange={(event) => {
                    setContent(event.target.value);
                    setError("");
                  }}
                  placeholder={
                    "-----BEGIN OPENSSH PRIVATE KEY-----\n…\n-----END OPENSSH PRIVATE KEY-----"
                  }
                  aria-label="Private key"
                  className="mt-1.5 min-h-40"
                  spellCheck={false}
                  autoComplete="off"
                  autoCapitalize="off"
                  autoCorrect="off"
                />
              </label>
              <p className="mt-1 text-[16px] text-subtle">
                Existing files are never overwritten.
              </p>
            </div>
          )}
          {error && (
            <p className="text-[16px] text-danger" role="alert">
              {error}
            </p>
          )}
          <DialogFooter className="mt-1">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={close}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={saving}
            >
              {saving
                ? "Saving…"
                : credential
                  ? "Save changes"
                  : source === "paste"
                    ? "Save key"
                    : "Add key"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ImportKeysDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const native = isNativeBackend();
  const keys = useKeyStore((state) => state.keys);
  const addKey = useKeyStore((state) => state.addKey);
  const [result, setResult] = useState<SshKeyDiscoveryResult | null>(null);
  const [loading, setLoading] = useState(native);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    if (!open || !native) return;
    let cancelled = false;
    discoverSshKeys()
      .then((value) => {
        if (!cancelled) setResult(value);
      })
      .catch((caught: unknown) => {
        if (!cancelled) {
          setError(caught instanceof Error ? caught.message : String(caught));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [native, nonce, open]);

  const available = useMemo(
    () =>
      (result?.keys ?? []).filter(
        (key) => !keys.some((saved) => saved.path === key.path),
      ),
    [keys, result],
  );

  function toggle(key: DiscoveredSshKey) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(key.path)) next.delete(key.path);
      else next.add(key.path);
      return next;
    });
  }

  function importSelected() {
    const chosen = available.filter((key) => selected.has(key.path));
    for (const key of chosen) {
      addKey(key.name, key.path, key.keyType);
    }
    toast({
      title: `${chosen.length} ${chosen.length === 1 ? "key" : "keys"} imported`,
      description: "Shared across every host.",
      tone: "success",
    });
    onClose();
  }

  const allSelected =
    available.length > 0 && available.every((key) => selected.has(key.path));

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-w-xl p-5">
        <DialogHeader>
          <DialogTitle>Import SSH keys</DialogTitle>
          <DialogDescription>
            Private keys found in {result?.directory ?? "~/.ssh"}.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-4 min-h-48">
          {loading && !result ? (
            <div className="flex items-center justify-center gap-2 py-14 text-[16px] text-subtle">
              <Spinner label="Reading SSH keys" />
              Reading ~/.ssh…
            </div>
          ) : error ? (
            <div className="flex flex-col items-center px-4 py-10 text-center">
              <p className="text-[16px] font-medium text-text">
                Could not read ~/.ssh
              </p>
              <p className="mt-1 max-w-[340px] text-[16px] leading-6 text-danger">
                {error}
              </p>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="mt-4"
                onClick={() => {
                  setLoading(true);
                  setError("");
                  setNonce((value) => value + 1);
                }}
              >
                Try again
              </Button>
            </div>
          ) : available.length === 0 ? (
            <div className="flex flex-col items-center px-4 py-10 text-center">
              <div className="pd-icon-tile flex h-12 w-12 items-center justify-center rounded-[14px] text-muted">
                <KeyRound className="h-5 w-5" />
              </div>
              <p className="mt-3 text-[16px] font-medium text-text">
                {result && result.keys.length > 0
                  ? "All keys are already added"
                  : "No private keys found"}
              </p>
              <p className="mt-1 max-w-80 text-[16px] leading-6 text-subtle">
                {result && result.keys.length > 0
                  ? "New private keys in ~/.ssh will appear here."
                  : "Add a key manually or place one in ~/.ssh."}
              </p>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[16px] text-subtle">
                  {available.length} importable{" "}
                  {available.length === 1 ? "key" : "keys"}
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-8 px-2"
                    disabled={allSelected}
                    onClick={() =>
                      setSelected(new Set(available.map((key) => key.path)))
                    }
                  >
                    Select all
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-8 px-2"
                    disabled={selected.size === 0}
                    onClick={() => setSelected(new Set())}
                  >
                    Clear
                  </Button>
                </div>
              </div>
              <div className="pd-scroll mt-2 max-h-72 space-y-0.5 pr-1">
                {available.map((key) => {
                  const checked = selected.has(key.path);
                  return (
                    <button
                      key={key.path}
                      type="button"
                      aria-pressed={checked}
                      aria-label={`${key.name}, ${key.path}, ${key.keyType}`}
                      onClick={() => toggle(key)}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-[8px] px-3 py-2.5 text-left transition-colors",
                        checked
                          ? "bg-accent/[0.08]"
                          : "hover:bg-surface-hover/50",
                      )}
                    >
                      <span className="pd-icon-tile flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] text-accent">
                        <KeyRound className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[16px] font-medium text-text">
                          {key.name}
                        </span>
                        <span className="block truncate font-mono text-[16px] text-subtle">
                          {key.path}
                        </span>
                      </span>
                      <span className="shrink-0 text-[16px] text-subtle">
                        {key.keyType}
                      </span>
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
            </>
          )}
        </div>

        <DialogFooter className="items-center">
          <span className="mr-auto text-[16px] text-subtle">
            {selected.size} selected
          </span>
          <Button variant="secondary" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={selected.size === 0}
            onClick={importSelected}
          >
            Import {selected.size > 0 ? selected.size : ""}{" "}
            {selected.size === 1 ? "key" : "keys"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function SshKeysView() {
  const native = isNativeBackend();
  const keys = useKeyStore((state) => state.keys);
  const removeKey = useKeyStore((state) => state.removeKey);
  const hosts = useConnectionsStore((state) => state.hosts);
  const replaceIdentityFile = useConnectionsStore(
    (state) => state.replaceIdentityFile,
  );
  const [editor, setEditor] = useState<{
    credential?: SshKeyCredential;
  } | null>(null);
  const [editorSession, setEditorSession] = useState(0);
  const [importOpen, setImportOpen] = useState(false);
  const [importSession, setImportSession] = useState(0);
  const [deleteTarget, setDeleteTarget] = useState<SshKeyCredential | null>(
    null,
  );

  const sortedKeys = useMemo(
    () =>
      [...keys].sort(
        (left, right) =>
          left.name.localeCompare(right.name, undefined, {
            sensitivity: "base",
          }) || left.path.localeCompare(right.path),
      ),
    [keys],
  );

  const usage = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const host of hosts) {
      if (!host.identityFile) continue;
      const names = map.get(host.identityFile) ?? [];
      names.push(host.name);
      map.set(host.identityFile, names);
    }
    return map;
  }, [hosts]);

  const deleteHosts = deleteTarget
    ? usage.get(deleteTarget.path) ?? []
    : [];

  function openEditor(credential?: SshKeyCredential) {
    setEditor({ credential });
    setEditorSession((session) => session + 1);
  }

  function openImport() {
    setImportSession((session) => session + 1);
    setImportOpen(true);
  }

  function confirmDelete() {
    if (!deleteTarget) return;
    replaceIdentityFile(deleteTarget.path, null);
    removeKey(deleteTarget.id);
    toast({
      title: "Key deleted",
      description: deleteTarget.name,
      tone: "success",
    });
    setDeleteTarget(null);
  }

  const actions = (
    <>
      {native && (
        <Button variant="secondary" size="sm" onClick={openImport}>
          <Download className="h-4 w-4" />
          Import keys
        </Button>
      )}
      <Button variant="primary" size="sm" onClick={() => openEditor()}>
        <Plus className="h-4 w-4" />
        Add key
      </Button>
    </>
  );

  return (
    <div className="flex h-full min-h-0 flex-col">
      <PageHeader
        title="SSH keys"
        description="Private key paths shared across every host."
        actions={actions}
      />

      {sortedKeys.length === 0 ? (
        <EmptyState
          className="flex-1"
          icon={<KeyRound className="h-5 w-5" />}
          title="No SSH keys yet"
          description="Add a key path once, then select it from any host."
          actions={
            <>
              <Button variant="primary" size="sm" onClick={() => openEditor()}>
                <Plus className="h-4 w-4" />
                Add key
              </Button>
              {native && (
                <Button variant="secondary" size="sm" onClick={openImport}>
                  <Download className="h-4 w-4" />
                  Import keys
                </Button>
              )}
            </>
          }
        />
      ) : (
        <div className="pd-scroll min-h-0 flex-1 px-5 pb-5">
          <Surface className="overflow-hidden border border-border">
            {sortedKeys.map((key, index) => {
              const usedBy = usage.get(key.path) ?? [];
              return (
                <div
                  key={key.id}
                  className={cn(
                    "flex items-center gap-3 px-4 py-3",
                    index > 0 && "border-t border-border",
                  )}
                >
                  <div className="pd-icon-tile flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] text-accent">
                    <KeyRound className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[16px] font-medium text-text">
                      {key.name}
                    </div>
                    <div className="truncate font-mono text-[16px] text-subtle">
                      {key.path}
                    </div>
                    <div
                      className="mt-0.5 truncate text-[16px] text-subtle"
                      title={
                        usedBy.length > 0
                          ? `Used by ${usedBy.join(", ")}`
                          : undefined
                      }
                    >
                      {key.keyType ? `${key.keyType} · ` : ""}
                      {usedBy.length > 0
                        ? `Used by ${usedBy.join(", ")}`
                        : "Not used by a host"}
                    </div>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Actions for ${key.name}`}
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onSelect={() => openEditor(key)}>
                        <Pencil className="h-4 w-4" />
                        Edit key
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        variant="destructive"
                        onSelect={() => setDeleteTarget(key)}
                      >
                        <Trash2 className="h-4 w-4" />
                        Delete key
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              );
            })}
          </Surface>
        </div>
      )}

      <KeyEditorDialog
        key={editorSession}
        open={editor !== null}
        credential={editor?.credential}
        onClose={() => setEditor(null)}
      />
      <ImportKeysDialog
        key={importSession}
        open={importOpen}
        onClose={() => setImportOpen(false)}
      />

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete SSH key</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget?.name} · {deleteTarget?.path}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {deleteHosts.length > 0 ? (
            <div className="rounded-[8px] border border-warning/20 bg-warning/10 p-3 text-[16px] leading-6 text-warning">
              Used by {deleteHosts.length}{" "}
              {deleteHosts.length === 1 ? "host" : "hosts"}. They will fall
              back to the SSH agent.
            </div>
          ) : (
            <p className="text-[16px] leading-6 text-muted">
              The key file stays on disk. This only removes the saved path.
            </p>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="danger" onClick={confirmDelete}>
              <Trash2 className="h-4 w-4" />
              Delete key
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
