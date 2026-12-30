import { readdir, readFile, realpath, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { LOCAL_PROJECTS_API } from "./data/localProjects";

import type { ProjectEntry } from "./data/localProjects";
import type { Connect, Plugin } from "vite";

const diagramExtension = /\.excalidraw$/i;
const localHosts = new Set(["localhost", "127.0.0.1", "[::1]"]);
const localAddresses = new Set(["::1", "127.0.0.1", "::ffff:127.0.0.1"]);
const byName = new Intl.Collator(undefined, { numeric: true });

const isInRoot = (root: string, target: string) => {
  const relative = path.relative(root, target);
  return (
    relative !== "" &&
    relative !== ".." &&
    !relative.startsWith(`..${path.sep}`) &&
    !path.isAbsolute(relative)
  );
};

const scanProjects = async (
  directory: string,
  parentPath = "",
): Promise<ProjectEntry[]> => {
  const entries = await readdir(directory, { withFileTypes: true });
  const projects: ProjectEntry[] = [];
  for (const entry of entries) {
    const entryPath = parentPath ? `${parentPath}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      projects.push({
        kind: "folder",
        name: entry.name,
        path: entryPath,
        children: await scanProjects(
          path.join(directory, entry.name),
          entryPath,
        ),
      });
    } else if (entry.isFile() && diagramExtension.test(entry.name)) {
      projects.push({
        kind: "diagram",
        name: entry.name,
        path: entryPath,
      });
    }
  }
  return projects.sort((a, b) =>
    a.kind === b.kind
      ? byName.compare(a.name, b.name)
      : a.kind === "folder"
      ? -1
      : 1,
  );
};

export const localProjectsPlugin = (
  projectRoot = fileURLToPath(new URL("../../project", import.meta.url)),
): Plugin => {
  const serve: Connect.NextHandleFunction = async (request, response, next) => {
    const pathname = request.url?.split("?", 1)[0];
    if (
      pathname !== LOCAL_PROJECTS_API &&
      pathname !== `${LOCAL_PROJECTS_API}/file`
    ) {
      next();
      return;
    }
    const url = new URL(request.url!, "http://localhost");

    const send = (status: number, body: string | Buffer) => {
      response.writeHead(status, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      });
      response.end(body);
    };
    const host = request.headers.host ?? "";
    const hostname = host.replace(/:\d+$/, "");
    const origin = request.headers.origin;
    if (
      request.method !== "GET" ||
      !localHosts.has(hostname) ||
      !localAddresses.has(request.socket.remoteAddress ?? "") ||
      request.headers["x-excalidraw-projects"] !== "1" ||
      (origin && origin !== `http://${host}` && origin !== `https://${host}`)
    ) {
      send(
        403,
        JSON.stringify({ error: "Projects are available from localhost." }),
      );
      return;
    }

    try {
      const root = await realpath(projectRoot);
      if (url.pathname === LOCAL_PROJECTS_API) {
        send(200, JSON.stringify(await scanProjects(root)));
        return;
      }

      const requested = url.searchParams.get("path") ?? "";
      const parts = requested.split("/");
      if (
        !diagramExtension.test(requested) ||
        parts.some(
          (part) =>
            !part || part === "." || part === ".." || /[\\:\x00]/.test(part),
        )
      ) {
        send(400, JSON.stringify({ error: "Invalid diagram path." }));
        return;
      }
      const file = await realpath(path.join(root, ...parts));
      if (
        !isInRoot(root, file) ||
        !diagramExtension.test(file) ||
        !(await stat(file)).isFile()
      ) {
        send(404, JSON.stringify({ error: "Diagram not found." }));
        return;
      }
      send(200, await readFile(file));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") {
        send(
          404,
          JSON.stringify({
            error:
              url.pathname === LOCAL_PROJECTS_API
                ? "The project folder was not found."
                : "Diagram not found. Refresh the project list.",
          }),
        );
      } else {
        send(
          500,
          JSON.stringify({
            error: "Could not read the project folder or diagram.",
          }),
        );
      }
    }
  };

  return {
    name: "excalidraw-local-projects",
    configureServer(server) {
      server.middlewares.use(serve);
    },
    configurePreviewServer(server) {
      server.middlewares.use(serve);
    },
  };
};
