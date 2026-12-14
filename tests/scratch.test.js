import assert from "node:assert/strict";
import test from "node:test";
import { fetchScratchProject } from "../src/lib/scratch.ts";

const originalFetch = globalThis.fetch;
const proxyUrl = "https://example.supabase.co";
const anonKey = "public-anon-key";

test("requests Scratch data through the configured server proxy", async (t) => {
  let request;
  globalThis.fetch = async (input, init) => {
    request = { url: String(input), headers: new Headers(init?.headers) };
    return Response.json({
      meta: { title: "Test project", author: "scratchuser", description: "A project description" },
      projectJson: { targets: [] },
    });
  };
  t.after(() => { globalThis.fetch = originalFetch; });

  const project = await fetchScratchProject("123456", proxyUrl, anonKey);

  assert.deepEqual(project.projectJson, { targets: [] });
  assert.deepEqual(project.meta, {
    title: "Test project",
    author: "scratchuser",
    description: "A project description",
  });
  assert.equal(request.url, `${proxyUrl}/functions/v1/scratch-proxy?id=123456`);
  assert.equal(request.headers.get("authorization"), `Bearer ${anonKey}`);
  assert.equal(request.headers.get("apikey"), anonKey);
});

test("decodes a project archive returned by the proxy", async (t) => {
  const archive = new Uint8Array([0x50, 0x4b, 0x03, 0x04]);
  const bytesBase64 = Buffer.from(archive).toString("base64");
  globalThis.fetch = async () => Response.json({
    meta: { title: "Archive project" },
    bytesBase64,
  });
  t.after(() => { globalThis.fetch = originalFetch; });

  const project = await fetchScratchProject("654321", proxyUrl, anonKey);

  assert.equal(project.projectJson, undefined);
  assert.deepEqual(new Uint8Array(project.projectBytes), archive);
});

test("explains that link checks need proxy configuration", async () => {
  await assert.rejects(
    fetchScratchProject("123456", "", ""),
    /server proxy configured/,
  );
});

test("reports errors returned by the server proxy", async (t) => {
  globalThis.fetch = async () => Response.json({ error: "That project is not public." }, { status: 502 });
  t.after(() => { globalThis.fetch = originalFetch; });

  await assert.rejects(
    fetchScratchProject("123456", proxyUrl, anonKey),
    /That project is not public/,
  );
});
