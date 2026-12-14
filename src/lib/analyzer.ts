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
  fingerprints: number | null;
  names: number;
  compilers: number | null;
  costumes: number;
  sounds: number;
  creator: number;
  history: number | null;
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
  { label: "Some evidence", blurb: "A specific clue was found, but it is not proof of AI use." },
  { label: "Several signals", blurb: "More than one specific clue was found; ordinary explanations are still possible." },
  { label: "Strong signals", blurb: "Several strong clues were found, but this scan cannot establish authorship." },
  { label: "AI use disclosed", blurb: "Project text directly says AI helped create part of this project." },
] as const;

interface RawProject {
  targets?: RawTarget[];
  monitors?: unknown[];
  meta?: Record<string, unknown>;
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
  mutation?: { proccode?: unknown };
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
const CODE_STYLE_NAME = /(?:[a-z][A-Z0-9]|_[a-zA-Z0-9])/;
const SCRATCH_BLOCK_ID = /^[a-zA-Z0-9]{20}$/;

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

function getCodeNames(targets: RawTarget[]): string[] {
  const names: string[] = [];
  for (const target of targets) {
    for (const value of [...Object.values(target.variables ?? {}), ...Object.values(target.lists ?? {})]) {
      if (Array.isArray(value) && typeof value[0] === "string") names.push(value[0]);
    }
    for (const block of Object.values(target.blocks ?? {})) {
      if (isBlock(block) && typeof block.mutation?.proccode === "string") {
        names.push(block.mutation.proccode);
      }
    }
  }
  return names;
}

function countUnusualBlockIds(targets: RawTarget[]): { total: number; unusual: number } {
  let total = 0;
  let unusual = 0;
  for (const target of targets) {
    for (const [id, block] of Object.entries(target.blocks ?? {})) {
      if (!isBlock(block)) continue;
      total++;
      if (!SCRATCH_BLOCK_ID.test(id)) unusual++;
    }
  }
  return { total, unusual };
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
  assetText: string[] = [],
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
  const blockIds = countUnusualBlockIds(targets);
  if (blockIds.total >= 12 && blockIds.unusual / blockIds.total >= 0.1) {
    evidence.push({
      label: "Some block IDs differ from Scratch's usual format",
      weight: 0.08,
      detail: `${blockIds.unusual} of ${blockIds.total} block IDs do not match the usual 20-character format. This can have other explanations, such as a tool rewriting the project.`,
      category: "code",
    });
  }

  const codeNames = getCodeNames(targets);
  const codeStyledNames = codeNames.filter((name) => CODE_STYLE_NAME.test(name)).length;
  if (codeNames.length >= 8 && codeStyledNames / codeNames.length >= 0.9) {
    evidence.push({
      label: "Most variable and custom-block names use code-style formatting",
      weight: 0.08,
      detail: `${codeStyledNames} of ${codeNames.length} variable, list, and custom-block names use code-like formatting. This is a weak clue and can reflect a creator's normal style.`,
      category: "names",
    });
  }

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
      category: "creator",
    });
  }

  let generatedCostumes = 0;
  let namedImageTools = 0;
  let namedAudioTools = 0;
  let imageToolMetadata = 0;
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

  imageToolMetadata = assetText.filter((text) => AI_IMAGE_TOOL.test(text)).length;

  if (namedImageTools > 0 || imageToolMetadata > 0) {
    evidence.push({
      label: imageToolMetadata > 0 ? "Artwork names or file text match a known image tool" : "An artwork filename names an AI image tool",
      weight: imageToolMetadata > 0 ? 0.3 : 0.2,
      detail: `${namedImageTools} costume filename${namedImageTools === 1 ? "" : "s"} and ${imageToolMetadata} SVG asset${imageToolMetadata === 1 ? "" : "s"} contain a known image-generation tool name. Names and metadata can be changed or misleading.`,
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
  // Percentages are rounded to the nearest whole number for display.
  const score = Math.round((1 - remainingSignal) * 100);
  const categorySignal: CategoryShare = {
    code: 0,
    fingerprints: null,
    names: 0,
    compilers: null,
    costumes: 0,
    sounds: 0,
    creator: 0,
    history: null,
  };
  for (const item of evidence) {
    const previous = categorySignal[item.category] ?? 0;
    categorySignal[item.category] = 1 - (1 - previous) * (1 - item.weight);
  }
  const breakdown: CategoryShare = {
    ...categorySignal,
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
  const svgNames = (raw.targets ?? []).flatMap((target) => (target.costumes ?? [])
    .map((costume) => costume.md5ext)
    .filter((name): name is string => typeof name === "string" && /\.svg$/i.test(name)));
  const assetText = await Promise.all(svgNames.map(async (name) => {
    const asset = zip.file(name);
    return asset ? asset.async("string") : "";
  }));
  return analyzeRawProject(raw, projectId, meta, assetText);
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
