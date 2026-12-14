import assert from "node:assert/strict";
import test from "node:test";
import { fetchScratchProject } from "../src/lib/scratch.ts";

const originalFetch = globalThis.fetch;

test("fetches public project data with its token and creator details", async (t) => {
  const requests = [];
  globalThis.fetch = async (input) => {
    const url = String(input);
    requests.push(url);
    if (url.startsWith("https://api.scratch.mit.edu/")) {
      return Response.json({
        title: "Test project",
        description: "A project description",
        project_token: "sampletoken",
        author: { username: "scratchuser" },
      });
    }
    return Response.json({ targets: [] });
  };
  t.after(() => { globalThis.fetch = originalFetch; });

  const project = await fetchScratchProject("123456");

  assert.deepEqual(project.projectJson, { targets: [] });
  assert.deepEqual(project.meta, {
    title: "Test project",
    author: "scratchuser",
    description: "A project description",
  });
  assert.equal(requests[1], "https://projects.scratch.mit.edu/123456?token=sampletoken");
});

test("returns project archive bytes for .sb3 data", async (t) => {
  const archive = new Uint8Array([0x50, 0x4b, 0x03, 0x04]);
  globalThis.fetch = async (input) => {
    if (String(input).startsWith("https://api.scratch.mit.edu/")) {
      return Response.json({ title: "Archive project" });
    }
    return new Response(archive);
  };
  t.after(() => { globalThis.fetch = originalFetch; });

  const project = await fetchScratchProject("654321");

  assert.equal(project.projectJson, undefined);
  assert.deepEqual(new Uint8Array(project.projectBytes), archive);
});

test("explains when a Scratch project is not public", async (t) => {
  globalThis.fetch = async () => new Response(null, { status: 404 });
  t.after(() => { globalThis.fetch = originalFetch; });

  await assert.rejects(fetchScratchProject("123456"), /not public or no longer exists/);
});
