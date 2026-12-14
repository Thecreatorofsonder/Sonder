import { createHash, randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import JSZip from "jszip";

const slides = [
  {
    eyebrow: "SONDER / SCRATCH FIELD GUIDE",
    title: ["Scratch projects,", "looked at closer."],
    body: ["A tiny tour of Sonder:", "curiosity with receipts."],
    accent: "#00c8a4",
  },
  {
    eyebrow: "01 / THE IDEA",
    title: ["Clues, not", "creator verdicts."],
    body: ["Sonder highlights specific AI-use", "signals inside a project."],
    accent: "#438bff",
  },
  {
    eyebrow: "02 / TRY A CHECK",
    title: ["Drop in an", ".sb3 project."],
    body: ["The file is checked in your browser.", "Scratch links need server setup."],
    accent: "#ffd43b",
  },
  {
    eyebrow: "03 / WHAT COUNTS",
    title: ["Look for", "clear receipts."],
    body: ["Direct AI-use notes and known", "generator names in asset files."],
    accent: "#ff4f79",
  },
  {
    eyebrow: "04 / WHAT DOESN'T",
    title: ["Style isn't", "proof."],
    body: ["Block count, code style and AI", "as a topic tell us no authorship."],
    accent: "#ffb078",
  },
  {
    eyebrow: "05 / KEEP IT FAIR",
    title: ["A low score", "isn't a verdict."],
    body: ["“No clue found” does not mean", "“definitely made by a person.”"],
    accent: "#00c8a4",
  },
];

function makeId() {
  return randomBytes(10).toString("hex");
}

function escapeXml(text) {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

function makeBackdrop(slide, index) {
  const [titleLineOne, titleLineTwo = ""] = slide.title;
  const [bodyLineOne, bodyLineTwo = ""] = slide.body;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360" viewBox="0 0 480 360">
  <defs>
    <linearGradient id="wash" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#18324f"/>
      <stop offset="1" stop-color="#24496c"/>
    </linearGradient>
    <linearGradient id="shine" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${slide.accent}"/>
      <stop offset="1" stop-color="#ffffff"/>
    </linearGradient>
  </defs>
  <rect width="480" height="360" fill="#fff9ed"/>
  <circle cx="430" cy="15" r="95" fill="${slide.accent}" opacity=".18"/>
  <circle cx="31" cy="329" r="115" fill="#438bff" opacity=".12"/>
  <rect x="18" y="18" width="444" height="324" rx="28" fill="url(#wash)"/>
  <circle cx="407" cy="83" r="44" fill="none" stroke="${slide.accent}" stroke-width="2" opacity=".65"/>
  <circle cx="407" cy="83" r="30" fill="none" stroke="${slide.accent}" stroke-width="2" opacity=".48"/>
  <circle cx="407" cy="83" r="15" fill="none" stroke="${slide.accent}" stroke-width="2" opacity=".32"/>
  <circle cx="407" cy="83" r="4" fill="${slide.accent}"/>
  <text x="44" y="57" fill="${slide.accent}" font-family="Arial,sans-serif" font-size="12" font-weight="700" letter-spacing="2">${escapeXml(slide.eyebrow)}</text>
  <rect x="44" y="77" width="42" height="5" rx="2.5" fill="url(#shine)"/>
  <text x="44" y="143" fill="#fff9ed" font-family="Arial,sans-serif" font-size="35" font-weight="700">${escapeXml(titleLineOne)}</text>
  <text x="44" y="183" fill="#fff9ed" font-family="Arial,sans-serif" font-size="35" font-weight="700">${escapeXml(titleLineTwo)}</text>
  <text x="45" y="229" fill="#dbe8f2" font-family="Arial,sans-serif" font-size="16">${escapeXml(bodyLineOne)}</text>
  <text x="45" y="253" fill="#dbe8f2" font-family="Arial,sans-serif" font-size="16">${escapeXml(bodyLineTwo)}</text>
  <rect x="44" y="286" width="392" height="1" fill="#ffffff" opacity=".18"/>
  <text x="44" y="316" fill="#ffffff" font-family="Arial,sans-serif" font-size="11" letter-spacing="1.2">SPACE / RIGHT  →  NEXT     •     ←  BACK</text>
  <text x="405" y="316" fill="${slide.accent}" font-family="Arial,sans-serif" font-size="12" font-weight="700">${String(index + 1).padStart(2, "0")} / 06</text>
</svg>`;
}

function makeThumbnailSprite() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">
  <defs>
    <linearGradient id="cover" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#00c8a4"/>
      <stop offset=".55" stop-color="#438bff"/>
      <stop offset="1" stop-color="#ff4f79"/>
    </linearGradient>
  </defs>
  <circle cx="80" cy="80" r="77" fill="#fff9ed"/>
  <circle cx="80" cy="80" r="69" fill="#18324f"/>
  <circle cx="80" cy="67" r="44" fill="none" stroke="url(#cover)" stroke-width="8"/>
  <circle cx="80" cy="67" r="28" fill="none" stroke="#fff9ed" stroke-width="5" opacity=".85"/>
  <circle cx="80" cy="67" r="10" fill="#ffd43b"/>
  <rect x="22" y="112" width="116" height="29" rx="14" fill="#fff9ed"/>
  <text x="80" y="131" text-anchor="middle" fill="#18324f" font-family="Arial,sans-serif" font-size="15" font-weight="700" letter-spacing="2">SONDER</text>
</svg>`;
}

function makeCostume(name, svg, centerX, centerY) {
  const assetId = createHash("md5").update(svg).digest("hex");
  return {
    costume: {
      name,
      bitmapResolution: 1,
      dataFormat: "svg",
      assetId,
      md5ext: `${assetId}.svg`,
      rotationCenterX: centerX,
      rotationCenterY: centerY,
    },
    svg,
  };
}

function makeBlock(opcode, { parent = null, next = null, fields = {}, topLevel = false, x = 0, y = 0 } = {}) {
  return {
    id: makeId(),
    block: {
      opcode,
      next,
      parent,
      inputs: {},
      fields,
      shadow: false,
      topLevel,
      ...(topLevel ? { x, y } : {}),
    },
  };
}

function addKeyStack(blocks, key, opcode, y) {
  const event = makeBlock("event_whenkeypressed", {
    fields: { KEY_OPTION: [key, null] },
    topLevel: true,
    x: 30,
    y,
  });
  const action = makeBlock(opcode, { parent: event.id });
  event.block.next = action.id;
  blocks[event.id] = event.block;
  blocks[action.id] = action.block;
}

const zip = new JSZip();
const backdropFiles = slides.map((slide, index) => {
  const costume = makeCostume(`Slide ${String(index + 1).padStart(2, "0")}`, makeBackdrop(slide, index), 240, 180);
  zip.file(costume.costume.md5ext, costume.svg);
  return costume.costume;
});
const thumbnail = makeCostume("Sonder ripple thumbnail", makeThumbnailSprite(), 80, 80);
zip.file(thumbnail.costume.md5ext, thumbnail.svg);

const stageBlocks = {};
addKeyStack(stageBlocks, "space", "looks_nextbackdrop", 30);
addKeyStack(stageBlocks, "right arrow", "looks_nextbackdrop", 90);
addKeyStack(stageBlocks, "left arrow", "looks_previousbackdrop", 150);
const stageClick = makeBlock("event_whenstageclicked", { topLevel: true, x: 30, y: 210 });
const stageAdvance = makeBlock("looks_nextbackdrop", { parent: stageClick.id });
stageClick.block.next = stageAdvance.id;
stageBlocks[stageClick.id] = stageClick.block;
stageBlocks[stageAdvance.id] = stageAdvance.block;

const spriteClick = makeBlock("event_whenthisspriteclicked", { topLevel: true, x: 30, y: 30 });
const spriteAdvance = makeBlock("looks_nextbackdrop", { parent: spriteClick.id });
spriteClick.block.next = spriteAdvance.id;

const project = {
  targets: [
    {
      isStage: true,
      name: "Stage",
      variables: {},
      lists: {},
      broadcasts: {},
      blocks: stageBlocks,
      comments: {},
      currentCostume: 0,
      costumes: backdropFiles,
      sounds: [],
      volume: 100,
      layerOrder: 0,
      tempo: 60,
      videoTransparency: 50,
      videoState: "on",
      textToSpeechLanguage: null,
    },
    {
      isStage: false,
      name: "Sonder Thumbnail",
      variables: {},
      lists: {},
      broadcasts: {},
      blocks: { [spriteClick.id]: spriteClick.block, [spriteAdvance.id]: spriteAdvance.block },
      comments: {},
      currentCostume: 0,
      costumes: [thumbnail.costume],
      sounds: [],
      volume: 100,
      layerOrder: 1,
      visible: true,
      x: 190,
      y: 132,
      size: 62,
      direction: 90,
      draggable: false,
      rotationStyle: "all around",
    },
  ],
  monitors: [],
  extensions: [],
  meta: {
    semver: "3.0.0",
    vm: "0.2.0",
    agent: "Sonder slideshow generator",
  },
};

zip.file("project.json", JSON.stringify(project));
const sb3 = await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
await mkdir("public", { recursive: true });
await writeFile("public/sonder-intro.sb3", sb3);
console.log(`Created public/sonder-intro.sb3 (${sb3.length} bytes)`);
