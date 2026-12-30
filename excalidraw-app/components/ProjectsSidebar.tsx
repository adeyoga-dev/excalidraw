import { useEffect, useState } from "react";

import { Region, Sidebar } from "@excalidraw/excalidraw";
import { actionLoadScene } from "@excalidraw/excalidraw/actions/actionExport";
import {
  useApp,
  useExcalidrawActionManager,
} from "@excalidraw/excalidraw/components/App.context";
import { LoadIcon } from "@excalidraw/excalidraw/components/icons";

import { LOCAL_PROJECTS_API } from "../data/localProjects";

import type { ProjectEntry } from "../data/localProjects";

import "./ProjectsSidebar.scss";

const sidebarName = "local-projects";
const requestHeaders = { "X-Excalidraw-Projects": "1" };

const ProjectsTree = ({
  entries,
  onOpen,
  opening,
}: {
  entries: ProjectEntry[];
  onOpen: (file: Extract<ProjectEntry, { kind: "diagram" }>) => void;
  opening: string | null;
}) => (
  <ul className="projects-sidebar__tree">
    {entries.map((entry) => (
      <li key={entry.path}>
        {entry.kind === "folder" ? (
          <details>
            <summary title={entry.path}>{entry.name}</summary>
            {entry.children.length ? (
              <ProjectsTree
                entries={entry.children}
                onOpen={onOpen}
                opening={opening}
              />
            ) : (
              <p className="projects-sidebar__status">No diagrams</p>
            )}
          </details>
        ) : (
          <button
            type="button"
            title={entry.path}
            disabled={opening !== null}
            onClick={() => onOpen(entry)}
          >
            {entry.name}
            {opening === entry.path && "…"}
          </button>
        )}
      </li>
    ))}
  </ul>
);

const ProjectsList = () => {
  const app = useApp();
  const actionManager = useExcalidrawActionManager();
  const [entries, setEntries] = useState<ProjectEntry[] | null>(null);
  const [scan, setScan] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [error, setError] = useState("");
  const [opening, setOpening] = useState<string | null>(null);

  useEffect(() => {
    const controller = new app.ownerWindow.AbortController();
    setStatus("loading");
    setError("");
    app.ownerWindow
      .fetch(LOCAL_PROJECTS_API, {
        headers: requestHeaders,
        signal: controller.signal,
      })
      .then(async (response) => {
        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error);
        }
        const projects: ProjectEntry[] = await response.json();
        if (!controller.signal.aborted) {
          setEntries(projects);
          setStatus("ready");
        }
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) {
          setStatus("error");
          setError(
            err instanceof Error ? err.message : "Could not read projects.",
          );
        }
      });
    return () => controller.abort();
  }, [app, scan]);

  const openDiagram = async (
    entry: Extract<ProjectEntry, { kind: "diagram" }>,
  ) => {
    setOpening(entry.path);
    setError("");
    try {
      const response = await app.ownerWindow.fetch(
        `${LOCAL_PROJECTS_API}/file?path=${encodeURIComponent(entry.path)}`,
        { headers: requestHeaders },
      );
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error);
      }
      const file = new app.ownerWindow.File(
        [await response.blob()],
        entry.name,
      );
      actionManager.executeAction(actionLoadScene, "ui", file);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not open the diagram.",
      );
    } finally {
      setOpening(null);
    }
  };

  return (
    <div className="projects-sidebar__body">
      <div className="projects-sidebar__source">
        <span>Documents / Excalidraw</span>
        <button
          type="button"
          disabled={status === "loading"}
          onClick={() => setScan((value) => value + 1)}
        >
          Refresh
        </button>
      </div>
      {error && (
        <p role="alert" className="projects-sidebar__status">
          {error}
        </p>
      )}
      {status === "loading" && (
        <p role="status" className="projects-sidebar__status">
          Scanning folders…
        </p>
      )}
      {status === "ready" && entries?.length === 0 && (
        <p className="projects-sidebar__status">
          Add a folder or an .excalidraw file to get started.
        </p>
      )}
      {entries && entries.length > 0 && (
        <ProjectsTree
          entries={entries}
          onOpen={openDiagram}
          opening={opening}
        />
      )}
    </div>
  );
};

export const ProjectsSidebar = () => (
  <>
    <Region area="top-right">
      <Region.Item>
        <Sidebar.Trigger name={sidebarName} title="Projects" icon={LoadIcon}>
          Projects
        </Sidebar.Trigger>
      </Region.Item>
    </Region>
    <Sidebar name={sidebarName} docked className="projects-sidebar">
      <Sidebar.Header>Projects</Sidebar.Header>
      <ProjectsList />
    </Sidebar>
  </>
);
