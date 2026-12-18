export type MemoryShape = {
  shape: "circle" | "square";
  color: string;
  x: number;
  y: number;
  size: number;
};

export type SceneSpec =
  | { kind: "dots"; seed: number; count: number }
  | { kind: "sides"; seed: number; left: number; right: number }
  | { kind: "memory"; shapes: MemoryShape[] }
  | { kind: "time"; durationMs: number }
  | {
      kind: "spatial";
      leftX: number;
      rightX: number;
      railX1: number;
      railX2: number;
      railMeters: number;
    };

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function svgDocument(viewBox: string, body: string): string {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="100%" height="100%">${body}</svg>`;
}

const QUANTITY_DOT_COLORS = [
  "#ef5d3a",
  "#2f6fed",
  "#2f6f4e",
  "#1a1714",
  "#c45c26",
  "#5b4a3a",
  "#d4a017",
  "#1f9e8a",
];

function quantityDotDefs(): string {
  return (
    `<defs>` +
    `<pattern id="dot-stripe" patternUnits="userSpaceOnUse" width="6" height="6" patternTransform="rotate(35)">` +
    `<rect width="6" height="6" fill="#fffaf3"/>` +
    `<rect width="2.5" height="6" fill="#1a1714"/>` +
    `</pattern>` +
    `<pattern id="dot-hatch" patternUnits="userSpaceOnUse" width="7" height="7">` +
    `<rect width="7" height="7" fill="#fff1ec"/>` +
    `<path d="M0 7L7 0M-1.5 1.5L1.5 -1.5M5.5 8.5L8.5 5.5" stroke="#2f6f4e" stroke-width="1.4"/>` +
    `</pattern>` +
    `<pattern id="dot-speckle" patternUnits="userSpaceOnUse" width="8" height="8">` +
    `<rect width="8" height="8" fill="#eef3ff"/>` +
    `<circle cx="2" cy="2.5" r="1.2" fill="#2f6fed"/>` +
    `<circle cx="6" cy="5.5" r="1.1" fill="#ef5d3a"/>` +
    `</pattern>` +
    `<pattern id="dot-ring" patternUnits="userSpaceOnUse" width="10" height="10">` +
    `<rect width="10" height="10" fill="#fffaf3"/>` +
    `<circle cx="5" cy="5" r="3.4" fill="none" stroke="#c45c26" stroke-width="2"/>` +
    `</pattern>` +
    `</defs>`
  );
}

function dots(
  count: number,
  seed: number,
  x: number,
  y: number,
  width: number,
  height: number,
  fill = "#1a1714",
): string {
  const random = mulberry32(seed);
  let markup = "";
  for (let index = 0; index < count; index += 1) {
    const cx = (x + 14 + random() * (width - 28)).toFixed(1);
    const cy = (y + 14 + random() * (height - 28)).toFixed(1);
    markup += `<circle cx="${cx}" cy="${cy}" r="8" fill="${fill}"/>`;
  }
  return markup;
}

/** Varied fills and sizes so quantity scenes are both clearer and harder to tally. */
function variedDots(count: number, seed: number, x: number, y: number, width: number, height: number): string {
  const random = mulberry32(seed);
  const textures = ["url(#dot-stripe)", "url(#dot-hatch)", "url(#dot-speckle)", "url(#dot-ring)"];
  let markup = "";
  for (let index = 0; index < count; index += 1) {
    const cx = (x + 14 + random() * (width - 28)).toFixed(1);
    const cy = (y + 14 + random() * (height - 28)).toFixed(1);
    const radius = (5.5 + random() * 4.5).toFixed(1);
    const roll = random();
    if (roll < 0.42) {
      const color = QUANTITY_DOT_COLORS[Math.floor(random() * QUANTITY_DOT_COLORS.length)]!;
      markup += `<circle cx="${cx}" cy="${cy}" r="${radius}" fill="${color}"/>`;
    } else if (roll < 0.78) {
      const texture = textures[Math.floor(random() * textures.length)]!;
      markup += `<circle cx="${cx}" cy="${cy}" r="${radius}" fill="${texture}" stroke="#1a1714" stroke-width="0.8"/>`;
    } else {
      const color = QUANTITY_DOT_COLORS[Math.floor(random() * QUANTITY_DOT_COLORS.length)]!;
      markup += `<circle cx="${cx}" cy="${cy}" r="${radius}" fill="#fffaf3" stroke="${color}" stroke-width="2.2"/>`;
    }
  }
  return markup;
}

export function renderScene(scene: SceneSpec): string {
  switch (scene.kind) {
    case "dots":
      return svgDocument(
        "0 0 360 220",
        quantityDotDefs() +
          `<rect width="360" height="220" rx="20" fill="#fffaf3"/>` +
          variedDots(scene.count, scene.seed, 0, 0, 360, 220),
      );
    case "sides":
      return svgDocument(
        "0 0 360 220",
        `<defs><clipPath id="halves"><rect width="360" height="220" rx="20"/></clipPath></defs>` +
          `<g clip-path="url(#halves)">` +
          `<rect width="180" height="220" fill="#fff1ec"/>` +
          `<rect x="180" width="180" height="220" fill="#eef3ff"/>` +
          `<line x1="180" y1="0" x2="180" y2="220" stroke="#1a1714" stroke-width="4"/>` +
          dots(scene.left, scene.seed, 0, 0, 172, 220, "#ef5d3a") +
          dots(scene.right, scene.seed + 99, 188, 0, 172, 220, "#2f6fed") +
          `</g>`,
      );
    case "memory":
      return svgDocument(
        "0 0 360 220",
        `<rect width="360" height="220" rx="20" fill="#fffaf3"/>` +
          scene.shapes
            .map((shape) =>
              shape.shape === "circle"
                ? `<circle cx="${shape.x}" cy="${shape.y}" r="${shape.size}" fill="${escapeXml(shape.color)}"/>`
                : `<rect x="${shape.x - shape.size}" y="${shape.y - shape.size}" width="${shape.size * 2}" height="${shape.size * 2}" rx="4" fill="${escapeXml(shape.color)}"/>`,
            )
            .join(""),
      );
    case "time": {
      const seconds = scene.durationMs / 1000;
      return svgDocument(
        "0 0 360 100",
        `<rect width="360" height="100" rx="20" fill="#fffaf3"/>` +
          `<line x1="28" y1="72" x2="332" y2="72" stroke="#e4d9c8" stroke-width="6" stroke-linecap="round"/>` +
          `<circle cx="28" cy="46" r="12" fill="#ef5d3a">` +
          `<animate attributeName="cx" from="28" to="332" dur="${seconds}s" fill="freeze"/>` +
          `</circle>`,
      );
    }
    case "spatial":
      return svgDocument(
        "0 0 360 160",
        `<rect width="360" height="160" rx="20" fill="#fffaf3"/>` +
          `<line x1="${scene.railX1}" y1="124" x2="${scene.railX2}" y2="124" stroke="#2f6f4e" stroke-width="8" stroke-linecap="round"/>` +
          `<text x="${(scene.railX1 + scene.railX2) / 2}" y="112" text-anchor="middle" font-family="sans-serif" font-size="14" fill="#2f6f4e">${scene.railMeters} m</text>` +
          `<line x1="${scene.leftX}" y1="36" x2="${scene.leftX}" y2="124" stroke="#1a1714" stroke-width="6" stroke-linecap="round"/>` +
          `<line x1="${scene.rightX}" y1="36" x2="${scene.rightX}" y2="124" stroke="#1a1714" stroke-width="6" stroke-linecap="round"/>`,
      );
    default: {
      const unreachable: never = scene;
      return unreachable;
    }
  }
}
