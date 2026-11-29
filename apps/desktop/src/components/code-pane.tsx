"use client";

import {
  Braces,
  Copy,
  LoaderCircle,
  MoreHorizontal,
  WrapText,
} from "@/components/ui/icons";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { copyText } from "@/lib/clipboard";
import { cn } from "@/lib/utils";
import { toast } from "@/lib/toast";
import { useShellStore } from "@/stores/use-shell-store";

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function highlight(value: string) {
  let line = escapeHtml(value);
  line = line.replace(
    /(\/\/.*)$/g,
    '<span style="color:var(--text-terminal-subtle)">$1</span>',
  );
  line = line.replace(
    /(&quot;.*?&quot;|&#39;.*?&#39;|`.*?`)/g,
    '<span style="color:var(--syntax-string)">$1</span>',
  );
  line = line.replace(
    /\b(import|from|export|default|function|const|let|return|if|else|type|interface|new|async|await|extends|implements)\b/g,
    '<span style="color:var(--syntax-keyword)">$1</span>',
  );
  line = line.replace(
    /\b(true|false|null|undefined)\b/g,
    '<span style="color:var(--syntax-literal)">$1</span>',
  );
  line = line.replace(
    /(&lt;\/?[A-Z][A-Za-z0-9.]*)/g,
    '<span style="color:var(--syntax-tag)">$1</span>',
  );
  return line;
}

function languageFor(path: string) {
  if (/\.(tsx?)$/.test(path)) return "TypeScript";
  if (/\.(jsx?)$/.test(path)) return "JavaScript";
  if (path.endsWith(".json")) return "JSON";
  if (path.endsWith(".css")) return "CSS";
  if (path.endsWith(".md")) return "Markdown";
  if (path.endsWith(".py")) return "Python";
  if (path.endsWith(".rs")) return "Rust";
  if (path.endsWith(".sh")) return "Shell";
  return "Text";
}

export function CodePane({
  path = "",
  content = "",
  loading = false,
  error = "",
  language,
  className,
  highlightLine,
}: {
  path?: string;
  content?: string;
  loading?: boolean;
  error?: string;
  language?: string;
  className?: string;
  highlightLine?: number;
}) {
  const [wrap, setWrap] = useState(false);
  const openSftp = useShellStore((state) => state.openSftp);
  const lines = content.split("\n");
  const label = language ?? languageFor(path);

  return (
    <section className={cn("flex min-h-0 flex-col overflow-hidden bg-code", className)}>
      <div className="flex h-11 shrink-0 items-center gap-3 border-b border-terminal-border bg-terminal-raised px-3">
        <Braces className="h-4 w-4 text-terminal-accent" />
        <div className="flex min-w-0 items-center gap-1.5 font-mono text-[16px] text-terminal-subtle">
          {path.split("/").map((part, index, parts) => (
            <span key={`${part}-${index}`} className="flex items-center gap-1.5">
              <span className={index === parts.length - 1 ? "text-text" : ""}>
                {part}
              </span>
              {index < parts.length - 1 && <span className="text-terminal-subtle/60">/</span>}
            </span>
          ))}
        </div>
        <Badge variant="outline" className="border-terminal-border bg-terminal-raised text-terminal-subtle">
          {label}
        </Badge>
        <div className="flex-1" />
        <button
          type="button"
          onClick={() => {
            void copyText(content).then((copied) =>
              toast({
                title: copied ? "Code copied" : "Copy failed",
                tone: copied ? "success" : "warning",
              }),
            );
          }}
          className="rounded p-1 text-terminal-subtle transition-colors hover:bg-terminal-raised hover:text-terminal-text"
          aria-label="Copy code"
        >
          <Copy className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => setWrap((value) => !value)}
          aria-pressed={wrap}
          className={cn(
            "rounded p-1 transition-colors hover:bg-terminal-raised hover:text-terminal-text",
            wrap ? "text-terminal-accent" : "text-terminal-subtle",
          )}
          aria-label="Toggle word wrap"
        >
          <WrapText className="h-4 w-4" />
        </button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="rounded p-1 text-terminal-subtle transition-colors hover:bg-terminal-raised hover:text-terminal-text"
              aria-label="More editor actions"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem
              onSelect={() => {
                void copyText(path).then((copied) =>
                  toast({
                    title: copied ? "Path copied" : "Copy failed",
                    description: path,
                    tone: copied ? "success" : "warning",
                  }),
                );
              }}
            >
              Copy path
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() => {
                void copyText(content).then((copied) =>
                  toast({
                    title: copied ? "File copied" : "Copy failed",
                    description: path,
                    tone: copied ? "success" : "warning",
                  }),
                );
              }}
            >
              Copy file
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => openSftp()}>
              Open in SFTP
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="pd-scroll min-h-0 flex-1 py-2 font-mono text-[16px] leading-[1.7]">
        {loading ? (
          <div className="flex h-full items-center justify-center gap-2 text-[16px] text-terminal-subtle">
            <LoaderCircle className="h-4 w-4 animate-spin" />
            Reading remote file…
          </div>
        ) : error ? (
          <div className="flex h-full flex-col items-center justify-center px-6 text-center">
            <p className="max-w-[420px] text-[16px] leading-6 text-danger">
              {error}
            </p>
          </div>
        ) : !path ? (
          <div className="flex h-full flex-col items-center justify-center px-6 text-center">
            <div className="pd-icon-tile flex h-12 w-12 items-center justify-center rounded-[14px] text-subtle">
              <Braces className="h-5 w-5" />
            </div>
            <p className="mt-3 text-[16px] font-medium text-terminal-text">
              Select a file
            </p>
            <p className="mt-1 text-[16px] text-terminal-subtle">
              Choose a remote file from the tree to open it.
            </p>
          </div>
        ) : (
          lines.map((line, index) => {
          const lineNumber = index + 1;
          const highlighted = highlightLine === lineNumber;
          return (
            <div
              key={lineNumber}
              className={cn(
                "flex min-h-[20px]",
                highlighted && "bg-warning/10",
              )}
            >
              <span className="w-10 shrink-0 select-none pr-3 text-right text-[16px] text-terminal-subtle/50">
                {lineNumber}
              </span>
              <span
                className={cn(
                  "min-w-0 pr-6 text-code-text",
                  wrap ? "break-words whitespace-pre-wrap" : "whitespace-pre",
                )}
                dangerouslySetInnerHTML={{ __html: highlight(line) || " " }}
              />
            </div>
          );
          })
        )}
      </div>

      <div className="flex h-9 shrink-0 items-center justify-between border-t border-terminal-border bg-terminal-raised px-4 font-mono text-[16px] text-terminal-subtle">
        <span>Ln 1, Col 1</span>
        <span className="flex items-center gap-2">
          <span>Spaces: 2</span>
          <span>UTF-8</span>
          <span>LF</span>
          <span className="text-terminal-success">TSX</span>
        </span>
      </div>
    </section>
  );
}
