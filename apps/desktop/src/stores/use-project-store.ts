"use client";

import { create } from "zustand";

export interface ProjectMember {
  id: string;
  name: string;
  email: string;
  initials: string;
  tone: string;
}

export interface Project {
  id: string;
  name: string;
  kind: "personal" | "team";
  members: ProjectMember[];
}

export type ProjectDialog = "create" | "invite" | null;

const defaultProjects: Project[] = [
  {
    id: "personal",
    name: "Personal",
    kind: "personal",
    members: [
      {
        id: "alex",
        name: "Alex",
        email: "alexkgm2412@gmail.com",
        initials: "AK",
        tone: "bg-accent/15 text-accent",
      },
    ],
  },
  {
    id: "team",
    name: "Team",
    kind: "team",
    members: [
      {
        id: "alex",
        name: "Alex",
        email: "alexkgm2412@gmail.com",
        initials: "AK",
        tone: "bg-accent/15 text-accent",
      },
      {
        id: "sokha",
        name: "Sokha",
        email: "sokha@example.com",
        initials: "SP",
        tone: "bg-signal/15 text-signal",
      },
      {
        id: "dara",
        name: "Dara",
        email: "dara@example.com",
        initials: "DR",
        tone: "bg-terminal-accent/15 text-terminal-accent",
      },
    ],
  },
];

interface ProjectState {
  projects: Project[];
  currentProjectId: string;
  dialog: ProjectDialog;
  dialogOpen: boolean;
  dialogSession: number;
  dialogProjectId: string;
  setCurrentProject: (id: string) => void;
  openCreate: () => void;
  openInvite: (projectId?: string) => void;
  closeDialog: () => void;
  createProject: (name: string) => void;
  inviteMember: (email: string) => boolean;
}

export const useProjectStore = create<ProjectState>((set, get) => ({
  projects: defaultProjects,
  currentProjectId: "personal",
  dialog: null,
  dialogOpen: false,
  dialogSession: 0,
  dialogProjectId: "personal",
  setCurrentProject: (currentProjectId) => set({ currentProjectId }),
  openCreate: () =>
    set((state) => ({
      dialog: "create",
      dialogOpen: true,
      dialogSession: state.dialogSession + 1,
      dialogProjectId: state.currentProjectId,
    })),
  openInvite: (projectId) =>
    set((state) => ({
      dialog: "invite",
      dialogOpen: true,
      dialogSession: state.dialogSession + 1,
      dialogProjectId: projectId ?? state.currentProjectId,
    })),
  closeDialog: () => set({ dialogOpen: false }),
  createProject: (name) => {
    const project: Project = {
      id: `project-${Date.now()}`,
      name,
      kind: "team",
      members: get().projects[0].members.slice(0, 1),
    };
    set((state) => ({
      projects: [...state.projects, project],
      currentProjectId: project.id,
      dialogOpen: false,
    }));
  },
  inviteMember: (email) => {
    const projectId = get().dialogProjectId;
    const project = get().projects.find((item) => item.id === projectId);
    if (!project) return false;
    if (project.members.some((member) => member.email.toLowerCase() === email.toLowerCase())) {
      return false;
    }
    const local = email.split("@")[0]?.replace(/[._-]+/g, " ") || "Member";
    const name = local.replace(/\b\w/g, (part) => part.toUpperCase());
    const initials = name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase();
    const tones = [
      "bg-accent/15 text-accent",
      "bg-signal/15 text-signal",
      "bg-terminal-accent/15 text-terminal-accent",
      "bg-accent/10 text-accent-hover",
    ];
    const member: ProjectMember = {
      id: `member-${Date.now()}-${Math.random().toString(16).slice(2)}`,
      name,
      email,
      initials: initials || "M",
      tone: tones[project.members.length % tones.length],
    };
    set((state) => ({
      projects: state.projects.map((item) =>
        item.id === projectId ? { ...item, members: [...item.members, member] } : item,
      ),
    }));
    return true;
  },
}));
