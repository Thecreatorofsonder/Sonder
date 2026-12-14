export interface ScratchProjectMeta {
  title: string | null;
  author: string | null;
  description: string | null;
}

interface ScratchProjectMetadata {
  title?: unknown;
  description?: unknown;
  project_token?: unknown;
  author?: unknown;
}

export interface ScratchProjectData {
  meta: ScratchProjectMeta;
  projectJson?: unknown;
  projectBytes: ArrayBuffer;
}

async function fetchScratchResource(url: string): Promise<Response> {
  try {
    return await fetch(url, { headers: { Accept: "application/json, application/octet-stream" } });
  } catch (error) {
    if (error instanceof TypeError) throw new Error("Could not read Scratch data from this browser. Try again or upload the project's .sb3 file.");
    throw error;
  }
}

function projectError(response: Response): Error {
  if (response.status === 403 || response.status === 404) {
    return new Error("That Scratch project is not public or no longer exists.");
  }
  if (response.status === 429) {
    return new Error("Scratch is receiving too many requests. Wait a moment and try again.");
  }
  return new Error("Scratch could not provide that project. Try again in a moment.");
}

export async function fetchScratchProject(projectId: string): Promise<ScratchProjectData> {
  const metadataResponse = await fetchScratchResource(`https://api.scratch.mit.edu/projects/${projectId}/`);
  if (!metadataResponse.ok) throw projectError(metadataResponse);

  const metadataUnknown: unknown = await metadataResponse.json();
  if (typeof metadataUnknown !== "object" || metadataUnknown === null) {
    throw new Error("Scratch returned unreadable project details.");
  }
  const metadata = metadataUnknown as ScratchProjectMetadata;
  const author = typeof metadata.author === "object" && metadata.author !== null
    ? metadata.author as { username?: unknown }
    : null;
  const meta: ScratchProjectMeta = {
    title: typeof metadata.title === "string" ? metadata.title : null,
    author: author && typeof author.username === "string" ? author.username : null,
    description: typeof metadata.description === "string" ? metadata.description : null,
  };

  const projectUrl = new URL(`https://projects.scratch.mit.edu/${projectId}`);
  if (typeof metadata.project_token === "string") {
    projectUrl.searchParams.set("token", metadata.project_token);
  }
  const projectResponse = await fetchScratchResource(projectUrl.toString());
  if (!projectResponse.ok) throw projectError(projectResponse);

  const projectBytes = await projectResponse.arrayBuffer();
  if (projectBytes.byteLength === 0) throw new Error("Scratch returned an empty project file.");

  const projectText = new TextDecoder().decode(projectBytes).trimStart();
  if (projectText.startsWith("{")) {
    try {
      return { meta, projectJson: JSON.parse(projectText) as unknown, projectBytes };
    } catch {
      throw new Error("Scratch returned unreadable project data.");
    }
  }

  const signature = new Uint8Array(projectBytes, 0, Math.min(2, projectBytes.byteLength));
  if (signature[0] !== 0x50 || signature[1] !== 0x4b) {
    throw new Error("Scratch returned an unreadable project file.");
  }
  return { meta, projectBytes };
}
