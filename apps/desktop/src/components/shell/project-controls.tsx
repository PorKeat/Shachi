"use client";

import Image from "next/image";
import {
  Check,
  ChevronDown,
  Plus,
  User,
  UserPlus,
  Users,
} from "@/components/ui/icons";
import { useState, type FormEvent } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useProjectStore, type ProjectDialog } from "@/stores/use-project-store";
import { toast } from "@/lib/toast";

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

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Switch project, current project ${currentProject.name}`}
          title="Switch project"
          className="flex h-9 shrink-0 items-center gap-2 rounded-[10px] bg-surface/60 px-2 text-left transition-colors hover:bg-surface focus-visible:bg-surface-hover data-[state=open]:bg-surface-hover"
        >
          <Image
            src="/shachi-orca.png"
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
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="start"
        className="w-[290px] rounded-[10px] p-1.5"
      >
        <DropdownMenuLabel>Projects</DropdownMenuLabel>
        {projects.map((project) => {
          const active = project.id === currentProject.id;
          const ProjectIcon = project.kind === "personal" ? User : Users;
          return (
            <DropdownMenuItem
              key={project.id}
              onSelect={() => setCurrentProject(project.id)}
              className={cn(
                "gap-3 rounded-[8px] px-3 py-2.5",
                active
                  ? "bg-surface text-text"
                  : "text-muted focus:bg-surface-hover focus:text-text",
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
            </DropdownMenuItem>
          );
        })}

        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={() => openCreate()}
          className="gap-3 rounded-[8px] px-3 py-2.5"
        >
          <Plus className="h-4.5 w-4.5 text-subtle" />
          New project
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={() => openInvite()}
          className="gap-3 rounded-[8px] px-3 py-2.5"
        >
          <UserPlus className="h-4.5 w-4.5 text-subtle" />
          Invite members
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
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
          <Avatar
            key={member.id}
            className="h-7 w-7 border-2 border-surface-raised"
            title={`${member.name} · ${member.email}`}
          >
            <AvatarFallback className={cn("font-semibold", member.tone)}>
              {member.initials}
            </AvatarFallback>
          </Avatar>
        ))}
      </span>
      <UserPlus className="h-4 w-4 text-subtle" />
      <span className="hidden xl:inline">Invite</span>
    </Button>
  );
}

export function ProjectDialogs() {
  const dialog = useProjectStore((state) => state.dialog);
  const dialogOpen = useProjectStore((state) => state.dialogOpen);
  const dialogSession = useProjectStore((state) => state.dialogSession);
  const dialogProjectId = useProjectStore((state) => state.dialogProjectId);

  if (!dialog) return null;

  return (
    <ProjectDialogContent
      key={`${dialog}-${dialogSession}`}
      open={dialogOpen}
      dialog={dialog}
      dialogProjectId={dialogProjectId}
    />
  );
}

function ProjectDialogContent({
  open,
  dialog,
  dialogProjectId,
}: {
  open: boolean;
  dialog: Exclude<ProjectDialog, null>;
  dialogProjectId: string;
}) {
  const closeDialog = useProjectStore((state) => state.closeDialog);
  const createProject = useProjectStore((state) => state.createProject);
  const inviteMember = useProjectStore((state) => state.inviteMember);
  const projects = useProjectStore((state) => state.projects);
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
    <Sheet open={open} onOpenChange={(next) => !next && closeDialog()}>
      <SheetContent side="right" className="w-full sm:max-w-[480px]">
        {dialog === "create" ? (
          <form noValidate onSubmit={submitProject} className="flex min-h-0 flex-1 flex-col">
            <SheetHeader className="border-b border-border">
              <SheetTitle>New project</SheetTitle>
              <SheetDescription>
                Create a shared home for hosts, SFTP, and team sessions.
              </SheetDescription>
            </SheetHeader>
            <div className="pd-scroll min-h-0 flex-1 p-5">
              <label
                htmlFor="project-name"
                className="block text-[16px] font-medium text-text"
              >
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
            </div>
            <SheetFooter>
              <Button variant="secondary" size="sm" onClick={closeDialog}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm" disabled={!name.trim()}>
                Create project
              </Button>
            </SheetFooter>
          </form>
        ) : (
          <form noValidate onSubmit={submitInvite} className="flex min-h-0 flex-1 flex-col">
            <SheetHeader className="border-b border-border">
              <div className="pd-icon-tile mb-1 flex h-12 w-12 items-center justify-center rounded-[14px] text-muted">
                <Users className="h-5 w-5" />
              </div>
              <SheetTitle>Invite members</SheetTitle>
              <SheetDescription>
                Securely share hosts and real-time sessions in{" "}
                <span className="text-text">
                  {project?.name ?? "this project"}
                </span>
                .
              </SheetDescription>
            </SheetHeader>
            <div className="pd-scroll min-h-0 flex-1 p-5">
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
            <SheetFooter className="justify-between">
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
            </SheetFooter>
          </form>
        )}
      </SheetContent>
    </Sheet>
  );
}
