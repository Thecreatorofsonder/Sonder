import JSZip from "jszip";

export interface ProjectStats {
  scripts: number;
  sprites: number;
  costumes: number;
  sounds: number;
  variables: number;
  blocks: number;
  title: string | null;
  author: string | null;
}

export interface Evidence {
  label: string;
  weight: number;
  detail: string;
}

export interface CategoryShare {
  code: number;
  costumes: number;
  sounds: number;
}

export interface AnalysisResult {
  projectId: string | null;
  stats: ProjectStats;
  score: number;
  aiShare: number;
  breakdown: CategoryShare;
  verdictIndex: number;
  evidence: Evidence[];
}

export const VERDICTS = [
  { label: "Looks hand-built", blurb: "The project leaves mostly human fingerprints." },
  { label: "Low signal", blurb: "There are a couple of clues, but no clear pattern." },
  { label: "A few machine-like traces", blurb: "Some small parts look unusually generated." },
  { label: "Mixed fingerprints", blurb: "The project combines human and machine-like signals." },
  { label: "Strong AI fingerprint", blurb: "Several major parts carry the same machine-like pattern." },
  { label: "AI-heavy signature", blurb: "The strongest signals point in one clear direction." },
] as const;

interface RawProject {
  targets?: RawTarget[];
  monitors?: unknown[];
}

interface RawTarget {
  isStage?: boolean;
  name?: string;
  blocks?: Record<string, RawBlock | string>;
  variables?: Record<string, [string, unknown]>;
  lists?: Record<string, [string, unknown]>;
  comments?: Record<string, RawComment>;
  costumes?: RawCostume[];
  sounds?: RawSound[];
}

interface RawBlock {
  opcode?: string;
  fields?: Record<string, unknown>;
  inputs?: Record<string, unknown>;
  topLevel?: boolean;
}

interface RawComment {
  text?: string;
}

interface RawCostume {
  name?: string;
  md5ext?: string;
  assetId?: string;
  bitmapResolution?: number;
  dataFormat?: string;
}

interface RawSound {
  name?: string;
  md5ext?: string;
  dataFormat?: string;
}

const AI_WORDS = [
  "chatgpt", "gpt", "openai", "claude", "anthropic", "gemini", "copilot",
  "suno", "midjourney", "dall-e", "stablediffusion", "ai-generated",
  "generated with", "made with ai", "assisted by ai",
];

const CODELIKE_NAME = /^(?:[a-z]+[A-Z][a-zA-Z0-9]*|_?[a-z]+(?:_[a-z0-9]+)+)$/;

const TOOL_SIGNS: Array<{ tool: string; test: (text: string) => boolean }> = [
  { tool: "goboscript", test: (text) => /goboscript/i.test(text) },
  { tool: "TurboWarp packager", test: (text) => /turbowarp/i.test(text) },
  { tool: "a block compiler", test: (text) => /process_packager_flag/i.test(text) },
];

function isBlock(value: RawBlock | string): value is RawBlock {
  return typeof value === "object" && value !== null;
}

function countScripts(blocks: Record<string, RawBlock | string>): number {
  return Object.values(blocks).filter((value) => isBlock(value) && value.topLevel === true).length;
}

function countBlocks(blocks: Record<string, RawBlock | string>): number {
  return Object.values(blocks).filter((value) => isBlock(value)).length;
}

function collectCommentText(target: RawTarget): string {
  return Object.values(target.comments ?? {}).map((comment) => comment.text ?? "").join(" ");
}

function collectNameText(target: RawTarget): string {
  const names: string[] = [];
  for (const [, value] of Object.entries(target.variables ?? {})) names.push(value[0]);
  for (const [, value] of Object.entries(target.lists ?? {})) names.push(value[0]);
  return names.join(" ");
}

function projectText(raw: RawProject, fileText: string): string {
  const targetTexts = (raw.targets ?? [])
    .map((target) => `${collectNameText(target)} ${collectCommentText(target)} ${target.name ?? ""}`)
    .join(" ");
  return `${fileText.slice(0, 400000)} ${targetTexts}`;
}

function verdictFromScore(score: number, aiShare: number): number {
  if (score < 12) return 0;
  if (score < 30) return 1;
  if (aiShare >= 0.5) return 4;
  if (aiShare >= 0.25) return 3;
  if (score >= 80) return 5;
  return 2;
}

function isRawProject(value: unknown): value is RawProject {
  return typeof value === "object" && value !== null && Array.isArray((value as RawProject).targets);
}

function analyzeRawProject(
  raw: RawProject,
  projectId: string | null,
  meta: { title?: string | null; author?: string | null } | null | undefined,
  sourceText: string,
): AnalysisResult {
  const targets = raw.targets ?? [];
  const sprites = targets.filter((target) => !target.isStage);
  let scripts = 0;
  let blocks = 0;
  let variables = 0;
  let costumes = 0;
  let sounds = 0;

  for (const target of targets) {
    scripts += countScripts(target.blocks ?? {});
    blocks += countBlocks(target.blocks ?? {});
    variables += Object.keys(target.variables ?? {}).length + Object.keys(target.lists ?? {}).length;
    costumes += (target.costumes ?? []).length;
    sounds += (target.sounds ?? []).length;
  }

  const stats: ProjectStats = {
    scripts,
    sprites: sprites.length,
    costumes,
    sounds,
    variables,
    blocks,
    title: meta?.title ?? null,
    author: meta?.author ?? null,
  };
  const evidence: Evidence[] = [];
  const everything = projectText(raw, sourceText);
  const title = (stats.title ?? "").toLowerCase();
  const mentionedAI = AI_WORDS.find((word) => everything.toLowerCase().includes(word));
  const titleMentionsAI = AI_WORDS.some((word) => title.includes(word));

  if (titleMentionsAI || /made (with|using) (chatgpt|ai|gpt)/i.test(everything)) {
    evidence.push({ label: "The project openly mentions AI help", weight: 9, detail: "The project text directly connects part of its creation to an AI tool." });
  } else if (mentionedAI) {
    evidence.push({ label: "AI language appears in the project", weight: 2, detail: `The text includes "${mentionedAI}", which may describe the subject rather than the making of the project.` });
  }

  for (const { tool, test } of TOOL_SIGNS) {
    if (test(everything)) {
      evidence.push({ label: `${tool} fingerprints appear`, weight: 4, detail: `The file contains traces associated with ${tool}; that clue is intentionally kept below the strongest verdicts.` });
    }
  }

  const allNames: string[] = [];
  for (const target of targets) {
    for (const [, value] of Object.entries(target.variables ?? {})) allNames.push(value[0]);
    for (const [, value] of Object.entries(target.lists ?? {})) allNames.push(value[0]);
  }
  if (allNames.length >= 4) {
    const codeLike = allNames.filter((name) => CODELIKE_NAME.test(name.replace(/\s+/g, ""))).length;
    const ratio = codeLike / allNames.length;
    if (ratio > 0.85) {
      evidence.push({ label: "Names follow a very code-shaped pattern", weight: 6, detail: `${Math.round(ratio * 100)}% of variable names follow a highly regular programmer-style pattern.` });
    } else if (ratio < 0.2) {
      evidence.push({ label: "Names feel naturally mixed", weight: -4, detail: "Most variable names use ordinary words and varied phrasing." });
    }
  }

  const generatedCostumeSigns = ["generated", " dalle", " midjourney", "output", "render", "final_final", "untitled-"];
  let generatedCostumes = 0;
  for (const target of targets) {
    for (const costume of target.costumes ?? []) {
      if (generatedCostumeSigns.some((sign) => (costume.name ?? "").toLowerCase().includes(sign))) generatedCostumes++;
    }
  }
  if (generatedCostumes > 0) {
    evidence.push({ label: "Artwork filenames have generator-like traces", weight: Math.min(3 + generatedCostumes, 8), detail: `${generatedCostumes} costume${generatedCostumes === 1 ? "" : "s"} use naming patterns often left by image tools.` });
  }

  const soundSigns = ["suno", "udio", "boomy", "soundraw", "aiva"];
  let taggedSounds = 0;
  for (const target of targets) {
    for (const sound of target.sounds ?? []) {
      if (soundSigns.some((sign) => (sound.name ?? "").toLowerCase().includes(sign))) taggedSounds++;
    }
  }
  if (taggedSounds > 0) {
    evidence.push({ label: "Audio filenames point toward a music generator", weight: 7, detail: `${taggedSounds} sound${taggedSounds === 1 ? "" : "s"} use names associated with generative music services.` });
  }
  if (blocks > 4000 && variables === 0) {
    evidence.push({ label: "A very large script footprint has little naming", weight: 3, detail: `${blocks} blocks with no named variables creates a weak machine-generated signal.` });
  }

  const strongestSignal = Math.max(0, ...evidence.map((item) => item.weight));
  const score = Math.max(0, Math.min(100, strongestSignal * 10 + evidence.filter((item) => item.weight > 0).length * 4));
  const bucketOf = (label: string): "code" | "costumes" | "sounds" => /costume/i.test(label) ? "costumes" : /sound/i.test(label) ? "sounds" : "code";
  const bucketRaw: Record<"code" | "costumes" | "sounds", number> = { code: 0, costumes: 0, sounds: 0 };
  for (const item of evidence) bucketRaw[bucketOf(item.label)] += item.weight > 0 ? item.weight : item.weight * 0.5;
  const breakdown: CategoryShare = {
    code: Math.max(0, Math.min(1, bucketRaw.code / 12)),
    costumes: Math.max(0, Math.min(1, bucketRaw.costumes / 8)),
    sounds: Math.max(0, Math.min(1, bucketRaw.sounds / 7)),
  };
  const aiShare = Math.max(0, Math.min(1, breakdown.code * 0.6 + breakdown.costumes * 0.28 + breakdown.sounds * 0.12));
  return { projectId, stats, score, aiShare, breakdown, verdictIndex: verdictFromScore(score, aiShare), evidence };
}

export async function analyzeProjectJson(
  project: unknown,
  projectId: string | null,
  meta?: { title?: string | null; author?: string | null } | null,
): Promise<AnalysisResult> {
  if (!isRawProject(project)) throw new Error("Scratch returned an unreadable project.");
  return analyzeRawProject(project, projectId, meta, JSON.stringify(project));
}

export async function analyzeProject(
  zip: JSZip,
  projectId: string | null,
  meta?: { title?: string | null; author?: string | null } | null,
): Promise<AnalysisResult> {
  const projectJsonFile = zip.file("project.json");
  if (!projectJsonFile) throw new Error("This zip is not a Scratch project (no project.json found).");
  const fileText = await projectJsonFile.async("string");
  let raw: unknown;
  try {
    raw = JSON.parse(fileText);
  } catch {
    throw new Error("project.json is not valid JSON — the file may be corrupted.");
  }
  if (!isRawProject(raw)) throw new Error("project.json does not contain a Scratch project.");
  return analyzeRawProject(raw, projectId, meta, fileText);
}

export async function analyzeZipBytes(
  bytes: ArrayBuffer | Uint8Array,
  projectId: string | null,
  meta?: { title?: string | null; author?: string | null } | null,
): Promise<AnalysisResult> {
  const zip = await JSZip.loadAsync(bytes);
  return analyzeProject(zip, projectId, meta);
}

export function extractProjectId(input: string): string | null {
  const trimmed = input.trim();
  const bare = trimmed.match(/^(\d{4,20})$/);
  if (bare) return bare[1];
  const withUrl = trimmed.match(/scratch\.mit\.edu\/projects\/(\d{4,20})/);
  if (withUrl) return withUrl[1];
  return null;
}
