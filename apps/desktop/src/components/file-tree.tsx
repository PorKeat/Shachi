"use client";

import {
  ChevronDown,
  ChevronRight,
  FileCode2,
  FileJson,
  FileText,
  Folder,
  FolderGit2,
  FolderOpen,
  GitBranch,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { fileTree, type FileNode } from "@/lib/mock-data";
import { cn } from "@/lib/utils";

function FileIcon({ name, className }: { name: string; className?: string }) {
  if (name.endsWith(".json")) return <FileJson className={className} />;
  if (name.endsWith(".css")) return <FileText className={className} />;
  if (/\.(tsx?|jsx?)$/.test(name)) return <FileCode2 className={className} />;
  return <FileText className={className} />;
}

function filterTree(node: FileNode, query: string): FileNode | null {
  if (!query) return node;
  const value = query.toLowerCase();
  if (node.type === "file") {
    return node.name.toLowerCase().includes(value) ? node : null;
  }
  const children = (node.children ?? [])
    .map((child) => filterTree(child, value))
    .filter((child): child is FileNode => Boolean(child));
  if (node.name.toLowerCase().includes(value) || children.length > 0) {
    return { ...node, children };
  }
  return null;
}

function FileTreeNode({ node, depth = 0 }: { node: FileNode; depth?: number }) {
  const [open, setOpen] = useState(depth < 3);
  const folder = node.type === "folder";
  const statusColor =
    node.status === "modified"
      ? "text-warning"
      : node.status === "added"
        ? "text-success"
        : node.status === "deleted"
          ? "text-danger"
          : "text-subtle";

  return (
    <div>
      <button
        type="button"
        onClick={() => folder && setOpen((value) => !value)}
        className={cn(
          "group flex w-full items-center gap-2 rounded-[6px] py-1.5 pr-2 text-left transition-colors hover:bg-surface-hover",
          !folder && "cursor-default",
        )}
        style={{ paddingLeft: 6 + depth * 12 }}
      >
        {folder ? (
          open ? (
            <ChevronDown className="h-4 w-4 shrink-0 text-subtle" />
          ) : (
            <ChevronRight className="h-4 w-4 shrink-0 text-subtle" />
          )
        ) : (
          <span className="w-4 shrink-0" />
        )}
        {folder ? (
          open ? (
            <FolderOpen className="h-4.5 w-4.5 shrink-0 text-signal/80" />
          ) : (
            <Folder className="h-4.5 w-4.5 shrink-0 text-signal/80" />
          )
        ) : (
          <FileIcon name={node.name} className="h-4.5 w-4.5 shrink-0 text-subtle" />
        )}
        <span className="min-w-0 flex-1 truncate text-[16px] text-muted group-hover:text-text">
          {node.name}
        </span>
        {node.status && (
          <span className={cn("font-mono text-[16px]", statusColor)}>
            {node.status === "modified"
              ? "M"
              : node.status === "added"
                ? "A"
                : node.status === "deleted"
                  ? "D"
                  : "U"}
          </span>
        )}
      </button>
      {folder &&
        open &&
        node.children?.map((child) => (
          <FileTreeNode key={`${node.name}-${child.name}`} node={child} depth={depth + 1} />
        ))}
    </div>
  );
}

export function FileTree({ query = "" }: { query?: string }) {
  const tree = useMemo(() => filterTree(fileTree, query), [query]);

  return (
    <div className="flex h-full min-h-0 flex-col bg-sidebar/40">
      <div className="border-b border-border p-3">
        <div className="flex items-center gap-2">
          <FolderGit2 className="h-4 w-4 text-signal" />
          <div className="min-w-0 flex-1">
            <div className="truncate text-[18px] font-medium text-text">pengudeck</div>
            <div className="mt-0.5 flex min-w-0 items-center gap-1 font-mono text-[16px] text-subtle">
              <GitBranch className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">feat/remote-workspace</span>
            </div>
          </div>
          <Badge variant="outline">main</Badge>
        </div>
      </div>

      <div className="pd-scroll min-h-0 flex-1 px-2 py-2">
        <div className="mb-1 flex items-center justify-between px-1">
          <span className="text-[16px] font-medium text-subtle">Files</span>
          <span className="font-mono text-[16px] text-subtle">3 changed</span>
        </div>
        {tree ? (
          tree.children?.map((child) => (
            <FileTreeNode key={child.name} node={child} />
          ))
        ) : (
          <div className="px-2 py-6 text-center text-[16px] text-subtle">
            No files found
          </div>
        )}
      </div>

      <div className="border-t border-border p-2">
        <button
          type="button"
          className="flex w-full items-center justify-center gap-1.5 rounded-[8px] bg-surface-raised py-2 text-[16px] text-subtle transition-colors hover:bg-surface-hover hover:text-text"
        >
          <FolderOpen className="h-4 w-4" />
          Open remote folder
        </button>
      </div>
    </div>
  );
}
