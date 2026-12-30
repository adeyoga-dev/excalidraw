export const LOCAL_PROJECTS_API = "/__local-projects";

export type ProjectEntry =
  | { kind: "folder"; name: string; path: string; children: ProjectEntry[] }
  | { kind: "diagram"; name: string; path: string };
