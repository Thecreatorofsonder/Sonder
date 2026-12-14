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
  category: keyof CategoryShare;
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
  breakdown: CategoryShare;
  verdictIndex: number;
  evidence: Evidence[];
}

export const VERDICTS = [
  { label: "No direct AI evidence", blurb: "No specific AI-creation signal was found. That does not prove it was made by hand." },
  { label: "Very weak AI signal", blurb: "There is only a faint clue, which may have an ordinary explanation." },
  { label: "Some AI-like evidence", blurb: "A specific clue was found, but it is not proof of AI use." },
  { label: "Multiple AI signals", blurb: "More than one specific clue points toward AI-assisted creation." },
  { label: "Strong AI evidence", blurb: "Several strong clues point toward AI-assisted creation." },
  { label: "AI use disclosed", blurb: "Project text directly says AI helped create part of this project." },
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

const AI_TOOL = "(?:generative\\s+ai|ai|chatgpt|gpt(?:-\\d+(?:\\.\\d+)?)?|openai|claude|anthropic|gemini|copilot|midjourney|dall[\\s_-]?e|stable[\\s_-]?diffusion|firefly|suno|udio|soundraw|aiva|boomy)";
const AI_CREATION_PATTERNS = [
  new RegExp(`\\b(?:made|created|generated|built|written|drawn|composed|coded)\\s+(?:entirely\\s+)?(?:with|using|by)\\s+${AI_TOOL}\\b`, "i"),
  new RegExp(`\\b(?:i|we)\\s+(?:made|created|generated|built|wrote|drew|composed|coded)\\s+(?:(?:this|the)\\s+)?(?:project|game|art|music|code)\\s+(?:with|using|by)\\s+${AI_TOOL}\\b`, "i"),
  new RegExp(`\\b(?:i|we)\\s+(?:used|asked)\\s+${AI_TOOL}\\s+to\\s+(?:help\\s+(?:me\\s+)?)?(?:make|create|generate|build|write|draw|compose|code)\\b`, "i"),
  new RegExp(`\\b${AI_TOOL}\\s+(?:helped|assisted)\\s+(?:me\\s+)?(?:make|create|generate|build|write|draw|compose|code)\\b`, "i"),
  new RegExp(`\\b${AI_TOOL}\\s+(?:helped|generated|created|wrote|built|drew|composed)\\s+(?:(?:this|the)\\s+)?(?:project|game|art|music|code)\\b`, "i"),
  new RegExp(`\\b(?:this|the)\\s+(?:project|game|art|music|code)\\s+(?:was\\s+)?(?:made|created|generated|built|written|drawn|composed|coded)\\s+(?:with|using|by)\\s+${AI_TOOL}\\b`, "i"),
  /\b(?:ai|chatgpt|gpt|claude|gemini)[\s_-]?generated\b/i,
];
const AI_IMAGE_TOOL = /(?:^|[^a-z0-9])(?:midjourney|dall[\s_-]?e|stable[\s_-]?diffusion|firefly)(?:$|[^a-z0-9])/i;
const AI_AUDIO_TOOL = /(?:^|[^a-z0-9])(?:suno|udio|soundraw|aiva|boomy)(?:$|[^a-z0-9])/i;
const GENERATOR_METADATA = /(?:^|[^a-z0-9])(?:ai[\s_-]?generated|generated[\s_-]?by[\s_-]?ai)(?:$|[^a-z0-9])/i;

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

function verdictFromScore(score: number): number {
  if (score >= 90) return 5;
  if (score >= 70) return 4;
  if (score >= 45) return 3;
  if (score >= 20) return 2;
  if (score > 0) return 1;
  return 0;
}

function isRawProject(value: unknown): value is RawProject {
  return typeof value === "object" && value !== null && Array.isArray((value as RawProject).targets);
}

function analyzeRawProject(
  raw: RawProject,
  projectId: string | null,
  meta: { title?: string | null; author?: string | null; description?: string | null } | null | undefined,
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
  const projectNotes = [
    stats.title ?? "",
    meta?.description ?? "",
    ...targets.flatMap((target) => [target.name ?? "", collectCommentText(target)]),
  ].join(" ");
  if (AI_CREATION_PATTERNS.some((pattern) => pattern.test(projectNotes))) {
    evidence.push({
      label: "Project text discloses AI assistance",
      weight: 0.92,
      detail: "A project title or comment directly says an AI tool helped create the project.",
      category: "code",
    });
  }

  let generatedCostumes = 0;
  let namedImageTools = 0;
  let namedAudioTools = 0;
  for (const target of targets) {
    for (const costume of target.costumes ?? []) {
      const name = costume.name ?? "";
      if (AI_IMAGE_TOOL.test(name)) namedImageTools++;
      else if (GENERATOR_METADATA.test(name)) generatedCostumes++;
    }
    for (const sound of target.sounds ?? []) {
      const name = sound.name ?? "";
      if (AI_AUDIO_TOOL.test(name)) namedAudioTools++;
    }
  }

  if (namedImageTools > 0) {
    evidence.push({
      label: "An artwork filename names an AI image tool",
      weight: 0.3,
      detail: `${namedImageTools} costume filename${namedImageTools === 1 ? "" : "s"} contain a known image-generation tool name. Filenames can be changed or misleading.`,
      category: "costumes",
    });
  }

  if (generatedCostumes > 0) {
    evidence.push({
      label: "An artwork filename is marked AI-generated",
      weight: 0.12,
      detail: `${generatedCostumes} costume filename${generatedCostumes === 1 ? "" : "s"} use explicit AI-generation wording. This is a weak clue because filenames are user-controlled.`,
      category: "costumes",
    });
  }

  if (namedAudioTools > 0) {
    evidence.push({
      label: "A sound filename names an AI music tool",
      weight: 0.3,
      detail: `${namedAudioTools} sound filename${namedAudioTools === 1 ? "" : "s"} contain a known AI music tool name. Filenames can be changed or misleading.`,
      category: "sounds",
    });
  }

  const remainingSignal = evidence.reduce((remaining, item) => remaining * (1 - item.weight), 1);
  const score = Math.round((1 - remainingSignal) * 100);
  const categorySignal: CategoryShare = { code: 0, costumes: 0, sounds: 0 };
  for (const item of evidence) {
    categorySignal[item.category] = 1 - (1 - categorySignal[item.category]) * (1 - item.weight);
  }
  const breakdown: CategoryShare = {
    code: categorySignal.code,
    costumes: categorySignal.costumes,
    sounds: categorySignal.sounds,
  };
  return { projectId, stats, score, breakdown, verdictIndex: verdictFromScore(score), evidence };
}

export async function analyzeProjectJson(
  project: unknown,
  projectId: string | null,
  meta?: { title?: string | null; author?: string | null; description?: string | null } | null,
): Promise<AnalysisResult> {
  if (!isRawProject(project)) throw new Error("Scratch returned an unreadable project.");
  return analyzeRawProject(project, projectId, meta);
}

export async function analyzeProject(
  zip: JSZip,
  projectId: string | null,
  meta?: { title?: string | null; author?: string | null; description?: string | null } | null,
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
  return analyzeRawProject(raw, projectId, meta);
}

export async function analyzeZipBytes(
  bytes: ArrayBuffer | Uint8Array,
  projectId: string | null,
  meta?: { title?: string | null; author?: string | null; description?: string | null } | null,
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
