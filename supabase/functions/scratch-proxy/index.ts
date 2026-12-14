const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function encodeBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let index = 0; index < bytes.length; index += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(index, index + chunkSize));
  }
  return btoa(binary);
}

function parseProjectJson(bytes: Uint8Array): Record<string, unknown> | null {
  const text = new TextDecoder().decode(bytes).trim();
  if (!text.startsWith("{")) return null;
  try {
    const parsed: unknown = JSON.parse(text);
    if (typeof parsed !== "object" || parsed === null || !Array.isArray((parsed as { targets?: unknown }).targets)) return null;
    return parsed as Record<string, unknown>;
  } catch {
    return null;
  }
}

interface ProjectSummary {
  title: string | null;
  author: string | null;
  description: string | null;
  thumbnail: string | null;
  loves: number | null;
  favorites: number | null;
  views: number | null;
  created: string | null;
}

function summarize(meta: Record<string, unknown>): ProjectSummary {
  const author = typeof meta.author === "object" && meta.author !== null ? meta.author as Record<string, unknown> : null;
  const stats = typeof meta.stats === "object" && meta.stats !== null ? meta.stats as Record<string, unknown> : null;
  const history = typeof meta.history === "object" && meta.history !== null ? meta.history as Record<string, unknown> : null;
  return {
    title: typeof meta.title === "string" ? meta.title : null,
    author: author && typeof author.username === "string" ? author.username : null,
    description: typeof meta.description === "string" ? meta.description : null,
    thumbnail: typeof meta.image === "string" ? meta.image : null,
    loves: stats && typeof stats.loves === "number" ? stats.loves : null,
    favorites: stats && typeof stats.favorites === "number" ? stats.favorites : null,
    views: stats && typeof stats.views === "number" ? stats.views : null,
    created: history && typeof history.shared === "string" ? history.shared : null,
  };
}

async function fetchFallbackBinary(projectId: string): Promise<Uint8Array | null> {
  const fallbackUrls = [
    `https://projects.scratch.mit.edu/${projectId}`,
    `https://downloads.scratch.mit.edu/project/${projectId}.sb3`,
  ];
  for (const fallbackUrl of fallbackUrls) {
    try {
      const response = await fetch(fallbackUrl, { headers: { Accept: "application/json, application/octet-stream" } });
      if (!response.ok) continue;
      const bytes = new Uint8Array(await response.arrayBuffer());
      if (bytes.byteLength > 0) return bytes;
    } catch {
      // try the next fallback
    }
  }
  return null;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const projectId = url.searchParams.get("id");

    if (!projectId || !/^\d{4,20}$/.test(projectId)) {
      return jsonResponse({ error: "Provide a numeric Scratch project id." }, 400);
    }

    const metaResponse = await fetch(`https://api.scratch.mit.edu/projects/${projectId}/`, {
      headers: { Accept: "application/json" },
    });
    if (!metaResponse.ok) {
      return jsonResponse({ error: metaResponse.status === 404 ? "That project is not on Scratch (it may be deleted or unshared)." : "Scratch did not return that project." }, 502);
    }

    const metaUnknown: unknown = await metaResponse.json();
    const meta = typeof metaUnknown === "object" && metaUnknown !== null ? metaUnknown as Record<string, unknown> : {};
    const summary = summarize(meta);

    const token = typeof meta.project_token === "string" ? meta.project_token : null;
    if (token) {
      const tokenUrl = `https://projects.scratch.mit.edu/${projectId}?token=${encodeURIComponent(token)}`;
      try {
        const projectResponse = await fetch(tokenUrl, {
          headers: { Accept: "application/json, application/octet-stream" },
        });
        if (projectResponse.ok) {
          const bytes = new Uint8Array(await projectResponse.arrayBuffer());
          const projectJson = parseProjectJson(bytes);
          if (projectJson) {
            return jsonResponse({ meta: summary, projectJson });
          }
          if (bytes.byteLength > 0) {
            return jsonResponse({ meta: summary, bytesBase64: encodeBase64(bytes) });
          }
        }
      } catch {
        // fall through to the no-token fallbacks
      }
    }

    const fallbackBytes = await fetchFallbackBinary(projectId);
    if (fallbackBytes) {
      const projectJson = parseProjectJson(fallbackBytes);
      if (projectJson) {
        return jsonResponse({ meta: summary, projectJson });
      }
      return jsonResponse({ meta: summary, bytesBase64: encodeBase64(fallbackBytes) });
    }

    return jsonResponse({ error: "Scratch would not hand over this project's file, even though the project page exists. Try again in a moment." }, 502);
  } catch {
    return jsonResponse({ error: "Could not reach Scratch. Check the link and try again." }, 502);
  }
});
