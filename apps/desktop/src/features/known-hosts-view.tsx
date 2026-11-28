"use client";

import { Copy, Fingerprint, LoaderCircle, RefreshCw, ShieldCheck } from "@/components/ui/icons";
import { useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { Surface } from "@/components/ui/surface";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { copyText } from "@/lib/clipboard";
import { toast } from "@/lib/toast";
import { isNativeBackend } from "@/services/native-backend";
import {
  listKnownHosts,
  type KnownHostsResult,
} from "@/services/known-hosts";
import { useShellStore } from "@/stores/use-shell-store";

export function KnownHostsView() {
  const native = isNativeBackend();
  const setSection = useShellStore((state) => state.setSection);
  const [result, setResult] = useState<KnownHostsResult | null>(null);
  const [loading, setLoading] = useState(native);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!native) setSection("connections");
  }, [native, setSection]);

  async function load() {
    if (!native) return;
    setLoading(true);
    setError("");
    try {
      setResult(await listKnownHosts());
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
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Filter hosts, key types, or fingerprints..."
              aria-label="Filter known hosts"
              className="max-w-[420px]"
            />
            <span
              className="ml-auto font-mono text-[16px] text-subtle"
              aria-live="polite"
            >
              {entries.length} of {result.entries.length}
            </span>
          </div>

          <div className="pd-scroll min-h-0 flex-1 p-5">
            <Surface className="overflow-hidden">
              <div className="bg-surface-raised/30 px-4 py-2.5 font-mono text-[16px] text-subtle">
                <span className="text-muted">Source:</span> {result.path}
                {result.truncated && (
                  <span className="ml-2 text-warning">
                    Showing the first entries; the file is large.
                  </span>
                )}
              </div>
              <div className="pd-scroll overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Host</TableHead>
                      <TableHead className="w-[220px]">Key type</TableHead>
                      <TableHead>Fingerprint</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {entries.map((entry) => (
                      <TableRow key={`${entry.line}-${entry.host}-${entry.keyType}`}>
                        <TableCell className="min-w-[220px]">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="truncate font-mono text-text">
                              {entry.host}
                            </span>
                            {entry.hashed && (
                              <Badge variant="outline">hashed</Badge>
                            )}
                            {entry.marker && (
                              <Badge
                                variant={
                                  entry.marker === "@revoked"
                                    ? "danger"
                                    : "outline"
                                }
                              >
                                {entry.marker}
                              </Badge>
                            )}
                          </div>
                          <div className="mt-0.5 font-mono text-[16px] text-subtle">
                            line {entry.line}
                          </div>
                        </TableCell>
                        <TableCell className="font-mono text-muted">
                          {entry.keyType}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <span className="min-w-0 flex-1 truncate font-mono text-muted">
                              {entry.fingerprint}
                            </span>
                            <button
                              type="button"
                              aria-label={`Copy fingerprint for ${entry.host}`}
                              title="Copy fingerprint"
                              onClick={() => {
                                void copyText(entry.fingerprint).then((copied) =>
                                  toast({
                                    title: copied
                                      ? "Fingerprint copied"
                                      : "Copy failed",
                                    description: entry.host,
                                    tone: copied ? "success" : "warning",
                                  }),
                                );
                              }}
                              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] text-subtle transition-colors hover:bg-surface-hover hover:text-text focus-visible:bg-surface-hover focus-visible:text-text"
                            >
                              <Copy className="h-4 w-4" />
                            </button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </Surface>
            {entries.length === 0 && (
              <p className="mt-4 text-center text-[16px] text-subtle">
                No known hosts match this filter.
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}
