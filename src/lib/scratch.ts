export interface ScratchProjectMeta {
  title: string | null;
  author: string | null;
  description: string | null;
}

export interface ScratchProjectData {
  meta: ScratchProjectMeta;
  projectJson?: unknown;
  projectBytes?: ArrayBuffer;
}

interface ProxyPayload {
  error?: unknown;
  meta?: Partial<ScratchProjectMeta> | null;
  projectJson?: unknown;
  bytesBase64?: unknown;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export async function fetchScratchProject(
  projectId: string,
  supabaseUrl: string,
  anonKey: string,
): Promise<ScratchProjectData> {
  if (!supabaseUrl || !anonKey) {
    throw new Error("Scratch link checks need the server proxy configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to the Pages build settings, or upload an .sb3 file.");
  }

  const endpoint = new URL("/functions/v1/scratch-proxy", supabaseUrl);
  endpoint.searchParams.set("id", projectId);

  let response: Response;
  try {
    response = await fetch(endpoint, {
      headers: {
        Authorization: `Bearer ${anonKey}`,
        apikey: anonKey,
      },
    });
  } catch {
    throw new Error("Could not reach the Scratch server proxy. Check its configuration and try again.");
  }

  let payloadUnknown: unknown;
  try {
    payloadUnknown = await response.json();
  } catch {
    throw new Error("The Scratch server proxy returned an unreadable response.");
  }
  if (!isRecord(payloadUnknown)) {
    throw new Error("The Scratch server proxy returned an unreadable response.");
  }
  const payload = payloadUnknown as ProxyPayload;

  if (typeof payload.error === "string") throw new Error(payload.error);
  if (!response.ok) throw new Error("The Scratch server proxy could not fetch that project.");

  const rawMeta = isRecord(payload.meta) ? payload.meta : {};
  const rawAuthor = rawMeta.author;
  const meta: ScratchProjectMeta = {
    title: typeof rawMeta.title === "string" ? rawMeta.title : null,
    author: typeof rawAuthor === "string" ? rawAuthor : null,
    description: typeof rawMeta.description === "string" ? rawMeta.description : null,
  };

  if (payload.projectJson !== undefined) return { meta, projectJson: payload.projectJson };
  if (typeof payload.bytesBase64 === "string") {
    const bytes = Uint8Array.from(atob(payload.bytesBase64), (character) => character.charCodeAt(0));
    if (bytes.byteLength === 0) throw new Error("Scratch returned an empty project file.");
    return { meta, projectBytes: bytes.buffer };
  }
  throw new Error("Scratch returned an unreadable project file.");
}
