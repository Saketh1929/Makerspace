import type { Project } from "@/lib/app-data-context";

export interface ProjectTeamMember {
  id: string;
  name: string;
  role: string;
  email: string;
  initials: string;
  isLead: boolean;
}

export type ResourceStatus = "in-use" | "available" | "low";

export interface AssignedResource {
  id: string;
  name: string;
  category: string;
  quantity: number;
  usage: number;
  status: ResourceStatus;
}

export type MilestoneStatus = "completed" | "in-progress" | "upcoming";

export interface ProjectMilestone {
  id: string;
  title: string;
  description: string;
  dueDate: string;
  status: MilestoneStatus;
}

export type ActivityType =
  | "created"
  | "milestone"
  | "resource"
  | "team"
  | "update"
  | "alert";

export interface ActivityEntry {
  id: string;
  type: ActivityType;
  title: string;
  description: string;
  actor: string;
  timestamp: string;
}

export interface ProjectDetail {
  milestones: ProjectMilestone[];
  activity: ActivityEntry[];
}

function addDays(base: string, days: number) {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

function spanDate(start: string, end: string, fraction: number) {
  const s = new Date(start).getTime();
  const e = new Date(end).getTime();
  return new Date(s + (e - s) * fraction).toISOString();
}

function buildMilestones(project: Project): ProjectMilestone[] {
  const defs = [
    {
      title: "Requirements & Planning",
      description: "Define scope, gather requirements, and finalize the design.",
      threshold: 15,
    },
    {
      title: "Component Procurement",
      description: "Source and assign all hardware and software resources.",
      threshold: 35,
    },
    {
      title: "Prototype Development",
      description: "Build the first working prototype and core subsystems.",
      threshold: 60,
    },
    {
      title: "Integration & Testing",
      description: "Integrate subsystems and run validation test cycles.",
      threshold: 85,
    },
    {
      title: "Final Demo & Deployment",
      description: "Complete documentation, final demo, and handover.",
      threshold: 100,
    },
  ];

  return defs.map((def, i) => {
    let status: MilestoneStatus = "upcoming";
    if (project.progress >= def.threshold) status = "completed";
    else if (
      project.progress >= (defs[i - 1]?.threshold ?? 0) &&
      project.progress < def.threshold
    ) {
      status = "in-progress";
    }

    return {
      id: `${project.id}-ms${i}`,
      title: def.title,
      description: def.description,
      dueDate: spanDate(project.startDate, project.endDate, (i + 1) / defs.length),
      status,
    };
  });
}

function buildActivity(project: Project): ActivityEntry[] {
  const lead = project.lead;
  const entries: ActivityEntry[] = [
    {
      id: `${project.id}-a0`,
      type: "created",
      title: "Project created",
      description: `${project.name} was created and added to the makerspace tracker.`,
      actor: lead,
      timestamp: project.startDate,
    },
    {
      id: `${project.id}-a1`,
      type: "team",
      title: "Team assigned",
      description: `${project.teamMembers} members are assigned to the project.`,
      actor: lead,
      timestamp: addDays(project.startDate, 2),
    },
    {
      id: `${project.id}-a2`,
      type: "resource",
      title: "Resources assigned",
      description: `${project.resources} resources are allocated from inventory.`,
      actor: "Inventory System",
      timestamp: addDays(project.startDate, 5),
    },
  ];

  const milestones = buildMilestones(project).filter(
    (m) => m.status === "completed",
  );
  milestones.forEach((m, i) => {
    entries.push({
      id: `${project.id}-am${i}`,
      type: "milestone",
      title: `Milestone completed: ${m.title}`,
      description: m.description,
      actor: lead,
      timestamp: m.dueDate,
    });
  });

  entries.push({
    id: `${project.id}-au`,
    type: "update",
    title: "Progress updated",
    description: `Project progress is now at ${project.progress}%.`,
    actor: lead,
    timestamp: spanDate(project.startDate, project.endDate, 0.5),
  });

  if (project.alerts > 0) {
    entries.push({
      id: `${project.id}-aa`,
      type: "alert",
      title: `${project.alerts} alert${project.alerts > 1 ? "s" : ""} raised`,
      description: "Resource or scheduling attention required for this project.",
      actor: "System",
      timestamp: spanDate(project.startDate, project.endDate, 0.65),
    });
  }

  return entries.sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
  );
}

export function getProjectDetail(project: Project): ProjectDetail {
  return {
    milestones: buildMilestones(project),
    activity: buildActivity(project),
  };
}
