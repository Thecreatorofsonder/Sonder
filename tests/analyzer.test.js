import assert from "node:assert/strict";
import test from "node:test";
import { analyzeProjectJson } from "../src/lib/analyzer.ts";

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
  assert.equal(result.evidence[0].category, "code");
});

test("treats a known image-tool filename as a weak clue", async () => {
  const result = await analyzeProjectJson(project({
    costumes: [{ name: "midjourney_art" }],
  }), null);

  assert.equal(result.score, 30);
  assert.equal(result.verdictIndex, 2);
  assert.ok(Math.abs(result.breakdown.costumes - 0.3) < 1e-9);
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
