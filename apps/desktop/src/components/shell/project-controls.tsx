"use client";

import Image from "next/image";
import {
  Check,
  ChevronDown,
  Plus,
  User,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { motion, useReducedMotion } from "motion/react";
import { AnimatedMenu } from "@/components/ui/animated-menu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useProjectStore } from "@/stores/use-project-store";
import { toast } from "@/stores/use-toast-store";

function useProject() {
  const projects = useProjectStore((state) => state.projects);
  const currentProjectId = useProjectStore((state) => state.currentProjectId);
  return projects.find((project) => project.id === currentProjectId) ?? projects[0];
}

export function ProjectSwitcher() {
  const projects = useProjectStore((state) => state.projects);
  const setCurrentProject = useProjectStore((state) => state.setCurrentProject);
  const openCreate = useProjectStore((state) => state.openCreate);
  const openInvite = useProjectStore((state) => state.openInvite);
  const currentProject = useProject();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handlePointerDown(event: MouseEvent) {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Switch project, current project ${currentProject.name}`}
        title="Switch project"
        className={cn(
          "flex h-9 items-center gap-2 rounded-[10px] bg-surface/60 px-2 text-left transition-colors hover:bg-surface",
          open && "bg-surface-hover",
        )}
      >
        <Image
          src="/pengudeck-icon.png"
          alt=""
          width={26}
          height={26}
          priority
          className="rounded-[6px]"
        />
        <span className="max-w-[140px] truncate text-[16px] font-semibold tracking-[-0.01em] text-text">
          {currentProject.name}
        </span>
        <ChevronDown className="h-4 w-4 text-subtle" />
      </button>

      <AnimatedMenu
        open={open}
        label="Projects"
        align="start"
        className="w-[290px] rounded-[10px] border border-border-strong bg-surface-raised p-1.5 shadow-[var(--shadow)]"
      >
          <div className="px-3 pb-1 pt-2 text-[16px] font-medium text-subtle">
            Projects
          </div>
          {projects.map((project) => {
            const active = project.id === currentProject.id;
            const ProjectIcon = project.kind === "personal" ? User : Users;
            return (
              <button
                key={project.id}
                type="button"
                role="menuitem"
                onClick={() => {
                  setCurrentProject(project.id);
                  setOpen(false);
                }}
                className={cn(
                  "flex w-full items-center gap-3 rounded-[8px] px-3 py-2.5 text-left transition-colors",
                  active
                    ? "bg-surface text-text"
                    : "text-muted hover:bg-surface-hover hover:text-text",
                )}
              >
                <ProjectIcon className="h-4.5 w-4.5 shrink-0 text-subtle" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[16px] font-medium text-text">
                    {project.name}
                  </div>
                  <div className="mt-0.5 text-[16px] text-subtle">
                    {project.kind === "personal" ? "Personal" : "Team"} ·{" "}
                    {project.members.length}{" "}
                    {project.members.length === 1 ? "member" : "members"}
                  </div>
                </div>
                {active && <Check className="h-4 w-4 shrink-0 text-accent" />}
              </button>
            );
          })}

          <div className="my-1.5 h-px bg-border" />
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              openCreate();
            }}
            className="flex w-full items-center gap-3 rounded-[8px] px-3 py-2.5 text-left text-[16px] text-muted transition-colors hover:bg-surface-hover hover:text-text"
          >
            <Plus className="h-4.5 w-4.5 text-subtle" />
            New project
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              openInvite();
            }}
            className="flex w-full items-center gap-3 rounded-[8px] px-3 py-2.5 text-left text-[16px] text-muted transition-colors hover:bg-surface-hover hover:text-text"
          >
            <UserPlus className="h-4.5 w-4.5 text-subtle" />
            Invite members
          </button>
      </AnimatedMenu>
    </div>
  );
}

export function ProjectMembers() {
  const project = useProject();
  const openInvite = useProjectStore((state) => state.openInvite);
  const visible = project.members.slice(0, 2);

  return (
    <Button
      variant="secondary"
      size="sm"
      onClick={() => openInvite()}
      aria-label={`Invite members to ${project.name}`}
      title={`Invite members to ${project.name}`}
      className="gap-2 pl-1.5"
    >
      <span className="flex -space-x-1.5">
        {visible.map((member) => (
          <span
            key={member.id}
            className={cn(
              "flex h-7 w-7 items-center justify-center rounded-full border-2 border-surface-raised text-[16px] font-semibold",
              member.tone,
            )}
            title={`${member.name} · ${member.email}`}
          >
            {member.initials}
          </span>
        ))}
      </span>
      <UserPlus className="h-4 w-4 text-subtle" />
      <span className="hidden xl:inline">Invite</span>
    </Button>
  );
}

export function ProjectDialogs() {
  const dialog = useProjectStore((state) => state.dialog);
  const dialogProjectId = useProjectStore((state) => state.dialogProjectId);
  if (!dialog) return null;
  return <ProjectDialogContent key={`${dialog}-${dialogProjectId}`} />;
}

function ProjectDialogContent() {
  const reduceMotion = useReducedMotion();
  const dialog = useProjectStore((state) => state.dialog);
  const closeDialog = useProjectStore((state) => state.closeDialog);
  const createProject = useProjectStore((state) => state.createProject);
  const inviteMember = useProjectStore((state) => state.inviteMember);
  const projects = useProjectStore((state) => state.projects);
  const dialogProjectId = useProjectStore((state) => state.dialogProjectId);
  const project = projects.find((item) => item.id === dialogProjectId);
  const [name, setName] = useState("");
  const [emails, setEmails] = useState([""]);
  const [error, setError] = useState("");

  function submitProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = name.trim();
    if (!value) {
      setError("Enter a project name.");
      return;
    }
    if (projects.some((item) => item.name.toLowerCase() === value.toLowerCase())) {
      setError("A project with this name already exists.");
      return;
    }
    createProject(value);
    toast({ title: "Project created", description: value, tone: "success" });
  }

  function submitInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const valid = emails.map((email) => email.trim()).filter((email) => email.includes("@"));
    if (valid.length === 0) {
      setError("Enter at least one email address.");
      return;
    }
    let added = 0;
    valid.forEach((email) => {
      if (inviteMember(email)) added += 1;
    });
    if (added === 0) {
      setError("Those members are already in this project.");
      return;
    }
    toast({
      title: added === 1 ? "Invite sent" : "Invites sent",
      description: `${added} ${added === 1 ? "member" : "members"} added to ${project?.name ?? "project"}.`,
      tone: "success",
    });
    closeDialog();
  }

  return (
    <motion.div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: reduceMotion ? 0 : 0.15 }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) closeDialog();
      }}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-dialog-title"
        className="w-full max-w-[520px] overflow-hidden rounded-[10px] border border-border-strong bg-surface-raised shadow-[var(--shadow)]"
        initial={{ opacity: 0, y: 10, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: reduceMotion ? 0 : 0.2, ease: "easeOut" }}
        onKeyDown={(event) => {
          if (event.key === "Escape") closeDialog();
        }}
      >
        {dialog === "create" ? (
          <form noValidate onSubmit={submitProject} className="p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="project-dialog-title" className="text-xl font-semibold leading-7 tracking-[-0.01em] text-text">
                  New project
                </h2>
                <p className="mt-1 text-[16px] leading-6 text-muted">
                  Create a shared home for hosts, SFTP, and team sessions.
                </p>
              </div>
              <button
                type="button"
                onClick={closeDialog}
                aria-label="Close dialog"
                className="flex h-9 w-9 items-center justify-center rounded-[8px] text-subtle hover:bg-surface-hover hover:text-text"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <label htmlFor="project-name" className="mt-5 block text-[16px] font-medium text-text">
              Project name
            </label>
            <Input
              id="project-name"
              autoFocus
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setError("");
              }}
              placeholder="e.g. Acme production"
              className="mt-2 h-11"
            />
            {error && <p className="mt-2 text-[16px] text-danger">{error}</p>}
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={closeDialog}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm" disabled={!name.trim()}>
                Create project
              </Button>
            </div>
          </form>
        ) : (
          <form noValidate onSubmit={submitInvite}>
            <div className="px-6 pb-5 pt-6 text-center">
              <div className="pd-icon-tile mx-auto flex h-16 w-16 items-center justify-center rounded-[18px] text-muted">
                <Users className="h-6 w-6" />
              </div>
              <h2 id="project-dialog-title" className="mt-4 text-xl font-semibold leading-7 tracking-[-0.01em] text-text">
                Invite members to join your team
              </h2>
              <p className="mx-auto mt-2 max-w-[380px] text-[16px] leading-6 text-muted">
                Securely share hosts and real-time sessions in{" "}
                <span className="text-text">{project?.name ?? "this project"}</span>.
              </p>
            </div>
            <div className="border-t border-border px-6 py-5">
              <div className="space-y-2">
                {emails.map((email, index) => (
                  <Input
                    key={index}
                    type="email"
                    autoFocus={index === 0}
                    value={email}
                    onChange={(event) => {
                      setEmails((current) =>
                        current.map((item, itemIndex) =>
                          itemIndex === index ? event.target.value : item,
                        ),
                      );
                      setError("");
                    }}
                    placeholder="Email"
                    aria-label={`Member email ${index + 1}`}
                    className="h-11"
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => setEmails((current) => [...current, ""])}
                className="mt-2 text-[16px] text-accent hover:text-accent-hover"
              >
                + Add another
              </button>
              {error && <p className="mt-2 text-[16px] text-danger">{error}</p>}
            </div>
            <div className="flex items-center justify-between border-t border-border px-6 py-4">
              <Button variant="ghost" size="sm" onClick={closeDialog}>
                Later
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={!emails.some((email) => email.includes("@"))}
              >
                Invite
              </Button>
            </div>
          </form>
        )}
      </motion.div>
    </motion.div>
  );
}