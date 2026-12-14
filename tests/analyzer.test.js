import assert from "node:assert/strict";
import test from "node:test";
import JSZip from "jszip";
import { analyzeProjectJson, analyzeZipBytes } from "../src/lib/analyzer.ts";

function project(target = {}) {
  return {
    targets: [{
      isStage: true,
      name: "Stage",
      blocks: {},
      variables: {},
      lists: {},
      comments: {},
      costumes: [],
      sounds: [],
      ...target,
    }],
  };
}

test("does not treat an AI-themed project as proof of AI creation", async () => {
  const result = await analyzeProjectJson(project(), null, { title: "AI cat generator" });

  assert.equal(result.score, 0);
  assert.equal(result.evidence.length, 0);
});

test("scores a direct AI-use disclosure as strong evidence", async () => {
  const result = await analyzeProjectJson(project(), null, {
    description: "I used ChatGPT to help create this game.",
  });

  assert.equal(result.score, 92);
  assert.equal(result.verdictIndex, 5);
  assert.equal(result.evidence[0].category, "creator");
});

test("treats a known image-tool filename as a weak clue", async () => {
  const result = await analyzeProjectJson(project({
    costumes: [{ name: "midjourney_art" }],
  }), null);

  assert.equal(result.score, 20);
  assert.equal(result.verdictIndex, 2);
  assert.ok(Math.abs(result.breakdown.costumes - 0.2) < 1e-9);
});

test("does not mistake code-style names or TurboWarp for AI evidence", async () => {
  const result = await analyzeProjectJson(project({
    name: "TurboWarp",
    variables: {
      first: ["scoreValue", 0],
      second: ["player_health", 0],
    },
  }), null);

  assert.equal(result.score, 0);
  assert.equal(result.evidence.length, 0);
});

test("treats an AI music-tool filename as weak audio evidence", async () => {
  const result = await analyzeProjectJson(project({
    sounds: [{ name: "Suno_theme" }],
  }), null);

  assert.equal(result.score, 30);
  assert.ok(Math.abs(result.breakdown.sounds - 0.3) < 1e-9);
});

test("treats atypical block IDs as a weak structural signal only in larger projects", async () => {
  const blocks = Object.fromEntries(Array.from({ length: 12 }, (_, index) => [
    `block-${index}`,
    { opcode: "motion_movesteps", topLevel: index === 0 },
  ]));
  const result = await analyzeProjectJson(project({ blocks }), null);

  assert.equal(result.score, 8);
  assert.match(result.evidence[0].label, /block IDs/);
});

test("ignores a single code-style variable name", async () => {
  const result = await analyzeProjectJson(project({
    variables: { score: ["playerVelX", 0] },
  }), null);

  assert.equal(result.score, 0);
});

test("treats a large, consistently code-styled name set as a weak clue", async () => {
  const variables = Object.fromEntries(Array.from({ length: 8 }, (_, index) => [
    `var-${index}`,
    [`playerValue${index}`, 0],
  ]));
  const result = await analyzeProjectJson(project({ variables }), null);

  assert.equal(result.score, 8);
  assert.match(result.evidence[0].label, /code-style/);
});

test("checks SVG text for image-tool markers in uploaded project archives", async () => {
  const zip = new JSZip();
  zip.file("project.json", JSON.stringify(project({
    costumes: [{ name: "background", md5ext: "asset.svg" }],
  })));
  zip.file("asset.svg", "<svg><metadata>Stable Diffusion</metadata></svg>");
  const bytes = await zip.generateAsync({ type: "uint8array" });

  const result = await analyzeZipBytes(bytes, null);

  assert.equal(result.score, 30);
  assert.match(result.evidence[0].detail, /SVG asset/);
});

test("leaves tool compiler metadata out of the AI score", async () => {
  const result = await analyzeProjectJson({
    ...project(),
    meta: { vm: "TurboWarp" },
  }, null);

  assert.equal(result.score, 0);
  assert.equal(result.breakdown.compilers, null);
});

test("rounds combined independent evidence to the nearest whole percentage", async () => {
  const result = await analyzeProjectJson(project({
    costumes: [{ name: "dalle_background" }],
    sounds: [{ name: "Suno_theme" }],
  }), null);

  assert.equal(result.score, 44);
});
