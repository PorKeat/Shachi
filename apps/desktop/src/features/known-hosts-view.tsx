"use client";

import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Fingerprint,
  LoaderCircle,
  RefreshCw,
  ShieldCheck,
} from "@/components/ui/icons";
import { useEffect, useMemo, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { copyText } from "@/lib/clipboard";
import { toast } from "@/lib/toast";
import { isNativeBackend } from "@/services/native-backend";
import {
  listKnownHosts,
  type KnownHostEntry,
  type KnownHostsResult,
} from "@/services/known-hosts";
import { useShellStore } from "@/stores/use-shell-store";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 10;

interface KnownHostGroup {
  id: string;
  host: string;
  hashed: boolean;
  entries: KnownHostEntry[];
  preferred: KnownHostEntry;
  markers: string[];
}

function keyRank(keyType: string) {
  if (keyType === "ssh-ed25519") return 0;
  if (keyType === "ecdsa-sha2-nistp256") return 1;
  if (keyType === "ssh-rsa") return 2;
  return 3;
}

function buildGroups(entries: KnownHostEntry[]) {
  const groups = new Map<string, KnownHostEntry[]>();
  for (const entry of entries) {
    const id = entry.hashed ? `hashed-${entry.line}` : entry.host;
    const current = groups.get(id) ?? [];
    current.push(entry);
    groups.set(id, current);
  }

  return Array.from(groups, ([id, groupEntries]) => {
    const sorted = [...groupEntries].sort(
      (left, right) =>
        keyRank(left.keyType) - keyRank(right.keyType) ||
        left.keyType.localeCompare(right.keyType),
    );
    return {
      id,
      host: sorted[0].hashed ? "Hashed entry" : sorted[0].host,
      hashed: sorted[0].hashed,
      entries: sorted,
      preferred: sorted[0],
      markers: Array.from(
        new Set(sorted.flatMap((entry) => (entry.marker ? [entry.marker] : []))),
      ),
    } satisfies KnownHostGroup;
  }).sort((left, right) => {
    if (left.hashed !== right.hashed) return left.hashed ? 1 : -1;
    if (left.hashed && right.hashed) {
      return left.entries[0].line - right.entries[0].line;
    }
    return left.host.localeCompare(right.host, undefined, {
      numeric: true,
      sensitivity: "base",
    });
  });
}

export function KnownHostsView() {
  const native = isNativeBackend();
  const setSection = useShellStore((state) => state.setSection);
  const [result, setResult] = useState<KnownHostsResult | null>(null);
  const [loading, setLoading] = useState(native);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!native) setSection("connections");
  }, [native, setSection]);

  async function load() {
    if (!native) return;
    setLoading(true);
    setError("");
    try {
      setResult(await listKnownHosts());
      setPage(1);
      setExpanded(new Set());
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!native) return;
    let cancelled = false;

    listKnownHosts()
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
  }, [native]);

  const entries = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!result) return [];
    if (!normalized) return result.entries;
    return result.entries.filter((entry) =>
      `${entry.host} ${entry.keyType} ${entry.fingerprint} ${entry.marker ?? ""}`
        .toLowerCase()
        .includes(normalized),
    );
  }, [query, result]);

  const groups = useMemo(() => buildGroups(entries), [entries]);
  const totalPages = Math.max(1, Math.ceil(groups.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * PAGE_SIZE;
  const visibleGroups = groups.slice(start, start + PAGE_SIZE);
  const end = Math.min(start + PAGE_SIZE, groups.length);

  function goToPage(next: number) {
    setPage(Math.min(Math.max(next, 1), totalPages));
    listRef.current?.scrollTo({ top: 0 });
  }

  function toggleGroup(id: string) {
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function copyFingerprint(fingerprint: string, host: string) {
    void copyText(fingerprint).then((copied) =>
      toast({
        title: copied ? "Fingerprint copied" : "Copy failed",
        description: host,
        tone: copied ? "success" : "warning",
      }),
    );
  }

  const refresh = (
    <Button
      variant="secondary"
      size="sm"
      onClick={() => void load()}
      disabled={!native || loading}
    >
      <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
      Refresh
    </Button>
  );

  if (!native) return null;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <PageHeader
        title="Known Hosts"
        description="Host keys trusted by OpenSSH."
        actions={refresh}
      />

      {loading && !result ? (
        <div className="flex flex-1 items-center justify-center">
          <div className="flex items-center gap-2 text-[16px] text-subtle">
            <LoaderCircle className="h-4 w-4 animate-spin text-accent" />
            Reading known_hosts…
          </div>
        </div>
      ) : error ? (
        <EmptyState
          className="flex-1"
          icon={<Fingerprint className="h-5 w-5" />}
          title="Could not read known hosts"
          description={error}
          actions={
            <Button variant="primary" size="sm" onClick={() => void load()}>
              Try again
            </Button>
          }
        />
      ) : !result || result.entries.length === 0 ? (
        <EmptyState
          className="flex-1"
          icon={<ShieldCheck className="h-5 w-5" />}
          title="No known hosts yet"
          description={
            result
              ? `OpenSSH has no trusted host keys in ${result.path}.`
              : "OpenSSH has no trusted host keys."
          }
        />
      ) : (
        <>
          <div className="flex shrink-0 flex-wrap items-center gap-2 px-5 py-2.5">
            <Input
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
              }}
              placeholder="Filter hosts, key types, or fingerprints..."
              aria-label="Filter known hosts"
              className="max-w-[420px]"
            />
            <span
              className="ml-auto font-mono text-[16px] text-subtle"
              aria-live="polite"
            >
              {groups.length} {groups.length === 1 ? "host" : "hosts"} ·{" "}
              {entries.length} {entries.length === 1 ? "key" : "keys"}
            </span>
          </div>

          <div ref={listRef} className="pd-scroll min-h-0 flex-1 px-5 pb-2">
            <div className="mb-3 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-[8px] bg-surface/50 px-4 py-2.5 font-mono text-[16px] text-subtle">
              <span className="text-muted">Source:</span>
              <span className="min-w-0 break-all">{result.path}</span>
              {result.truncated && (
                <span className="text-warning">
                  Showing the first entries; the file is large.
                </span>
              )}
            </div>

            {groups.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
                <div className="pd-icon-tile flex h-14 w-14 items-center justify-center rounded-[16px] text-muted">
                  <Fingerprint className="h-5 w-5" />
                </div>
                <p className="mt-3 text-[16px] font-medium text-text">
                  No known hosts match this filter
                </p>
                <p className="mt-1 max-w-[340px] text-[16px] leading-6 text-subtle">
                  Try another host, key type, or fingerprint.
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  className="mt-4"
                  onClick={() => {
                    setQuery("");
                    setPage(1);
                  }}
                >
                  Clear filter
                </Button>
              </div>
            ) : (
              <div className="space-y-1.5">
                {visibleGroups.map((group) => {
                  const open = expanded.has(group.id);
                  const panelId = `known-host-${group.id.replace(
                    /[^a-zA-Z0-9_-]/g,
                    "-",
                  )}`;
                  return (
                    <div key={group.id} className="rounded-[10px] bg-surface/70">
                      <div className="flex items-center gap-2 px-3 py-2.5 sm:px-4">
                        <button
                          type="button"
                          onClick={() => toggleGroup(group.id)}
                          aria-expanded={open}
                          aria-controls={panelId}
                          aria-label={`${group.host}, ${group.entries.length} ${
                            group.entries.length === 1 ? "key" : "keys"
                          }`}
                          className="group flex min-w-0 flex-1 items-center gap-3 rounded-[7px] text-left outline-none focus-visible:ring-2 focus-visible:ring-accent/30"
                        >
                          <span className="pd-icon-tile flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] text-subtle">
                            <Fingerprint className="h-4 w-4" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex min-w-0 flex-wrap items-center gap-1.5">
                              <span className="truncate font-mono text-[16px] text-text">
                                {group.host}
                              </span>
                              <Badge variant="outline" className="h-6 px-1.5">
                                {group.entries.length}{" "}
                                {group.entries.length === 1 ? "key" : "keys"}
                              </Badge>
                              {group.hashed && (
                                <Badge variant="outline" className="h-6 px-1.5">
                                  hashed
                                </Badge>
                              )}
                              {group.markers.map((marker) => (
                                <Badge
                                  key={marker}
                                  variant={
                                    marker === "@revoked" ? "danger" : "outline"
                                  }
                                  className="h-6 px-1.5"
                                >
                                  {marker}
                                </Badge>
                              ))}
                            </span>
                            <span className="mt-0.5 flex min-w-0 items-center gap-1.5 font-mono text-[16px] text-subtle">
                              <span className="shrink-0">
                                {group.preferred.keyType}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="truncate">
                                {group.preferred.fingerprint}
                              </span>
                            </span>
                          </span>
                          <ChevronDown
                            aria-hidden="true"
                            className={cn(
                              "h-4 w-4 shrink-0 text-subtle transition-transform duration-150 motion-reduce:transition-none",
                              open && "rotate-180",
                            )}
                          />
                        </button>
                        <button
                          type="button"
                          aria-label={`Copy preferred fingerprint for ${group.host}`}
                          title="Copy preferred fingerprint"
                          onClick={() =>
                            copyFingerprint(
                              group.preferred.fingerprint,
                              group.host,
                            )
                          }
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] text-subtle transition-colors hover:bg-surface-hover hover:text-text focus-visible:bg-surface-hover focus-visible:text-text"
                        >
                          <Copy className="h-4 w-4" />
                        </button>
                      </div>

                      {open && (
                        <div
                          id={panelId}
                          className="space-y-1 px-3 pb-3 sm:px-4 sm:pl-[60px]"
                        >
                          {group.entries.map((entry) => (
                            <div
                              key={`${entry.line}-${entry.keyType}`}
                              className="flex flex-wrap items-center gap-2 rounded-[7px] bg-surface-raised/50 px-3 py-2"
                            >
                              <Badge
                                variant="outline"
                                className="shrink-0 font-mono"
                              >
                                {entry.keyType}
                              </Badge>
                              {entry.marker && (
                                <Badge
                                  variant={
                                    entry.marker === "@revoked"
                                      ? "danger"
                                      : "outline"
                                  }
                                  className="shrink-0"
                                >
                                  {entry.marker}
                                </Badge>
                              )}
                              <span className="min-w-0 flex-1 truncate font-mono text-[16px] text-muted">
                                {entry.fingerprint}
                              </span>
                              <span className="shrink-0 font-mono text-[16px] text-subtle">
                                line {entry.line}
                              </span>
                              <button
                                type="button"
                                aria-label={`Copy ${entry.keyType} fingerprint for ${group.host}`}
                                title="Copy fingerprint"
                                onClick={() =>
                                  copyFingerprint(entry.fingerprint, group.host)
                                }
                                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] text-subtle transition-colors hover:bg-surface-hover hover:text-text focus-visible:bg-surface-hover focus-visible:text-text"
                              >
                                <Copy className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {groups.length > 0 && (
            <nav
              aria-label="Known hosts pagination"
              className="flex shrink-0 flex-wrap items-center justify-between gap-2 px-5 py-3"
            >
              <span className="text-[16px] text-subtle" aria-live="polite">
                Showing {start + 1}–{end} of {groups.length}{" "}
                {groups.length === 1 ? "host" : "hosts"}
              </span>
              {totalPages > 1 && (
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 gap-1 px-2"
                    onClick={() => goToPage(safePage - 1)}
                    disabled={safePage === 1}
                    aria-label="Previous page"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Previous
                  </Button>
                  <span className="min-w-[58px] text-center font-mono text-[16px] text-subtle">
                    {safePage} / {totalPages}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 gap-1 px-2"
                    onClick={() => goToPage(safePage + 1)}
                    disabled={safePage === totalPages}
                    aria-label="Next page"
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </nav>
          )}
        </>
      )}
    </div>
  );
}
