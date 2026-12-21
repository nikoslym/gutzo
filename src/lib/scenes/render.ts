export type MemoryShape = {
  shape: "circle" | "square" | "triangle";
  color: string;
  x: number;
  y: number;
  size: number;
  /** In a flash scene, which of the two quick looks shows this shape. */
  flash?: 1 | 2;
};

export type RenderOptions = {
  /** Draw the final state with no animation (used on the reveal screen). */
  still?: boolean;
};

/** How the time-crossing dot travels, not only duration. */
export type TimeMotion = "steady" | "ease" | "pause" | "surge" | "bounce" | "zigzag";

export type DotLayout = "scatter" | "clusters" | "grid" | "ring";

export type SceneSpec =
  | {
      kind: "dots";
      seed: number;
      count: number;
      layout?: DotLayout;
      /** Mix circles, squares, and triangles; every item still counts. */
      mixedShapes?: boolean;
      /** Only these items are the answer; the rest of `count` are distractors in other colors. */
      subset?: { color: string; count: number };
    }
  | {
      kind: "sides";
      seed: number;
      left: number;
      right: number;
      /** Adds a third section between left and right. */
      middle?: number;
      /** Sections with fewer dots get bigger dots (area illusion). */
      sizeBias?: boolean;
      /** Section packed into a small patch (0 = left, then middle, then right). */
      packed?: number;
      /** Every section uses the same mixed palette instead of one colour per side. */
      mixedColors?: boolean;
    }
  | {
      kind: "memory";
      shapes: MemoryShape[];
      /** Two quick looks split across this many milliseconds, with a blank gap between. */
      flashMs?: number;
    }
  | { kind: "time"; durationMs: number; motion?: TimeMotion }
  | {
      kind: "spatial";
      /** Marker positions along the measuring axis (y for vertical scenes). */
      leftX: number;
      rightX: number;
      railX1: number;
      railX2: number;
      /** Reference length in the round's unit (metres, centimetres, kilometres…). */
      railMeters: number;
      railLabel?: string;
      /** Row of a horizontal rail; defaults to the post bases. */
      railY?: number;
      orientation?: "horizontal" | "vertical" | "diagonal";
      /** Diagonal scenes: pin heights. */
      leftY?: number;
      rightY?: number;
      /** Perspective scenes: the far edge is drawn at this fraction of the near edge. */
      farScale?: number;
    };

export type SpatialScene = Extract<SceneSpec, { kind: "spatial" }>;

/** Real distance between the two markers in the rail's unit. */
export function spatialDistance(scene: SpatialScene): number {
  const railPx = Math.abs(scene.railX2 - scene.railX1);
  let gapPx = Math.abs(scene.rightX - scene.leftX);
  if (scene.orientation === "diagonal") {
    gapPx = Math.hypot(scene.rightX - scene.leftX, (scene.rightY ?? 0) - (scene.leftY ?? 0));
  }
  if (scene.farScale) gapPx /= scene.farScale;
  return (gapPx * scene.railMeters) / railPx;
}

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

type Point = { x: number; y: number };

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function layoutPoints(count: number, layout: DotLayout, random: () => number): Point[] {
  const pad = 14;
  const width = 360;
  const height = 220;
  const points: Point[] = [];
  switch (layout) {
    case "scatter":
      for (let i = 0; i < count; i += 1) {
        points.push({ x: pad + random() * (width - pad * 2), y: pad + random() * (height - pad * 2) });
      }
      break;
    case "clusters": {
      const clumps = 3 + Math.floor(random() * 3);
      const centers = Array.from({ length: clumps }, () => ({
        x: 60 + random() * (width - 120),
        y: 50 + random() * (height - 100),
      }));
      for (let i = 0; i < count; i += 1) {
        const center = centers[i % clumps]!;
        const angle = random() * Math.PI * 2;
        const distance = Math.sqrt(random()) * 42;
        points.push({
          x: clamp(center.x + Math.cos(angle) * distance, pad, width - pad),
          y: clamp(center.y + Math.sin(angle) * distance, pad, height - pad),
        });
      }
      break;
    }
    case "grid": {
      const cols = Math.ceil(Math.sqrt((count * width) / height) * 1.15);
      const rows = Math.ceil((count * 1.15) / cols);
      const cells: Point[] = [];
      for (let row = 0; row < rows; row += 1) {
        for (let col = 0; col < cols; col += 1) {
          cells.push({
            x: pad + 8 + ((width - pad * 2 - 16) * (col + 0.5)) / cols,
            y: pad + 8 + ((height - pad * 2 - 16) * (row + 0.5)) / rows,
          });
        }
      }
      for (let i = cells.length - 1; i > 0; i -= 1) {
        const j = Math.floor(random() * (i + 1));
        [cells[i], cells[j]] = [cells[j]!, cells[i]!];
      }
      for (const cell of cells.slice(0, count)) {
        points.push({ x: cell.x + (random() - 0.5) * 8, y: cell.y + (random() - 0.5) * 8 });
      }
      break;
    }
    case "ring": {
      const rings = [34, 62, 90];
      const weights = rings.map((radius) => radius);
      const total = weights.reduce((sum, value) => sum + value, 0);
      let placed = 0;
      rings.forEach((radius, index) => {
        const share =
          index === rings.length - 1 ? count - placed : Math.round((count * weights[index]!) / total);
        const offset = random() * Math.PI * 2;
        for (let i = 0; i < share; i += 1) {
          const angle = offset + (i / share) * Math.PI * 2 + (random() - 0.5) * 0.25;
          points.push({
            x: clamp(180 + Math.cos(angle) * radius * 1.55, pad, width - pad),
            y: clamp(110 + Math.sin(angle) * radius, pad, height - pad),
          });
        }
        placed += share;
      });
      break;
    }
    default: {
      const unreachable: never = layout;
      return unreachable;
    }
  }
  return points;
}

type ItemShape = "circle" | "square" | "triangle";

function shapeMarkup(shape: ItemShape, cx: number, cy: number, r: number, paint: string): string {
  const x = cx.toFixed(1);
  const y = cy.toFixed(1);
  if (shape === "circle") return `<circle cx="${x}" cy="${y}" r="${r.toFixed(1)}" ${paint}/>`;
  if (shape === "square") {
    const side = r * 1.7;
    return `<rect x="${(cx - side / 2).toFixed(1)}" y="${(cy - side / 2).toFixed(1)}" width="${side.toFixed(1)}" height="${side.toFixed(1)}" rx="2" ${paint}/>`;
  }
  const h = r * 1.9;
  return `<path d="M${x} ${(cy - h / 2).toFixed(1)}L${(cx + h / 2).toFixed(1)} ${(cy + h / 2).toFixed(1)}L${(cx - h / 2).toFixed(1)} ${(cy + h / 2).toFixed(1)}Z" ${paint}/>`;
}

/** Layout-aware quantity scene: clusters, near-grids, rings, mixed shapes, and colour subsets. */
function quantityItems(scene: Extract<SceneSpec, { kind: "dots" }>): string {
  const positions = mulberry32(scene.seed);
  const styles = mulberry32(scene.seed * 31 + 7);
  const points = layoutPoints(scene.count, scene.layout ?? "scatter", positions);
  const shapes: ItemShape[] = scene.mixedShapes ? ["circle", "square", "triangle"] : ["circle"];
  const subsetCount = scene.subset?.count ?? 0;
  const subsetSlots = new Set<number>();
  while (subsetSlots.size < Math.min(subsetCount, points.length)) {
    subsetSlots.add(Math.floor(styles() * points.length));
  }
  // Distractors must never read as the subset colour, so drop warm reds and red-flecked textures.
  const distractorColors = scene.subset
    ? QUANTITY_DOT_COLORS.filter((color) => !["#ef5d3a", "#c45c26", "#d4a017"].includes(color))
    : QUANTITY_DOT_COLORS;
  const textures = scene.subset
    ? ["url(#dot-stripe)", "url(#dot-hatch)"]
    : ["url(#dot-stripe)", "url(#dot-hatch)", "url(#dot-speckle)", "url(#dot-ring)"];

  return points
    .map((point, index) => {
      const shape = shapes[Math.floor(styles() * shapes.length)]!;
      const radius = 5.5 + styles() * 4.5;
      if (subsetSlots.has(index) && scene.subset) {
        return shapeMarkup(shape, point.x, point.y, radius, `fill="${escapeXml(scene.subset.color)}"`);
      }
      const roll = styles();
      if (roll < 0.45) {
        const color = distractorColors[Math.floor(styles() * distractorColors.length)]!;
        return shapeMarkup(shape, point.x, point.y, radius, `fill="${color}"`);
      }
      if (roll < 0.8) {
        const texture = textures[Math.floor(styles() * textures.length)]!;
        return shapeMarkup(shape, point.x, point.y, radius, `fill="${texture}" stroke="#1a1714" stroke-width="0.8"`);
      }
      const color = distractorColors[Math.floor(styles() * distractorColors.length)]!;
      return shapeMarkup(shape, point.x, point.y, radius, `fill="#fffaf3" stroke="${color}" stroke-width="2.2"`);
    })
    .join("");
}

const SIDE_TINTS = ["#fff1ec", "#f3f6ea", "#eef3ff"];
const SIDE_COLORS = ["#ef5d3a", "#2f6f4e", "#2f6fed"];

/** Two- or three-way split with optional size, density, and colour illusions. */
function renderSideVariants(scene: Extract<SceneSpec, { kind: "sides" }>): string {
  const counts = scene.middle === undefined ? [scene.left, scene.right] : [scene.left, scene.middle, scene.right];
  const sections = counts.length;
  const gap = 8;
  const regionWidth = (360 - gap * (sections - 1)) / sections;
  const fewest = Math.min(...counts);
  const most = Math.max(...counts);
  const random = mulberry32(scene.seed);
  const tints = sections === 2 ? [SIDE_TINTS[0], SIDE_TINTS[2]] : SIDE_TINTS;
  const colors = sections === 2 ? [SIDE_COLORS[0], SIDE_COLORS[2]] : SIDE_COLORS;

  let markup = `<defs><clipPath id="split"><rect width="360" height="220" rx="20"/></clipPath></defs><g clip-path="url(#split)">`;
  counts.forEach((count, index) => {
    const x0 = index * (regionWidth + gap);
    const tint = scene.mixedColors ? "#fffaf3" : tints[index]!;
    markup += `<rect x="${x0.toFixed(1)}" width="${regionWidth.toFixed(1)}" height="220" fill="${tint}"/>`;
    if (index > 0) {
      const divider = x0 - gap / 2;
      markup += `<line x1="${divider.toFixed(1)}" y1="0" x2="${divider.toFixed(1)}" y2="220" stroke="#1a1714" stroke-width="4"/>`;
    }
    let radius = 8;
    if (scene.sizeBias && most !== fewest) {
      radius = 11 - ((count - fewest) / (most - fewest)) * 5.5;
    }
    const packed = scene.packed === index;
    const patchW = packed ? regionWidth * 0.55 : regionWidth - 28;
    const patchH = packed ? 110 : 192;
    const patchX = x0 + (regionWidth - patchW) / 2;
    const patchY = (220 - patchH) / 2;
    for (let i = 0; i < count; i += 1) {
      const cx = patchX + radius / 2 + random() * Math.max(1, patchW - radius);
      const cy = patchY + radius / 2 + random() * Math.max(1, patchH - radius);
      const fill = scene.mixedColors
        ? QUANTITY_DOT_COLORS[Math.floor(random() * QUANTITY_DOT_COLORS.length)]!
        : colors[index]!;
      markup += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${radius.toFixed(1)}" fill="${fill}"/>`;
    }
  });
  return markup + `</g>`;
}

function renderTimeCrossing(durationMs: number, motion: TimeMotion): string {
  const seconds = durationMs / 1000;
  const dur = `${seconds}s`;
  const startX = 28;
  const endX = 332;
  const trackY = 108;
  const midY = 58;
  const tall = motion === "bounce" || motion === "zigzag";
  const height = tall ? 140 : 100;
  const track = tall ? trackY : 72;
  const restY = tall ? midY : 46;

  let animates = "";
  switch (motion) {
    case "steady":
      animates =
        `<animate attributeName="cx" from="${startX}" to="${endX}" dur="${dur}" fill="freeze"/>`;
      break;
    case "ease":
      // Slow–fast–slow along a straight track.
      animates =
        `<animate attributeName="cx" from="${startX}" to="${endX}" dur="${dur}" fill="freeze" ` +
        `calcMode="spline" keyTimes="0;1" keySplines="0.42 0 0.58 1"/>`;
      break;
    case "pause":
      // Cruise, crawl slowly mid-track (never stop), then finish.
      animates =
        `<animate attributeName="cx" dur="${dur}" fill="freeze" ` +
        `values="${startX};150;168;186;204;${endX}" keyTimes="0;0.28;0.38;0.48;0.58;1"/>`;
      break;
    case "surge":
      // Linger near the start, then rush the rest.
      animates =
        `<animate attributeName="cx" dur="${dur}" fill="freeze" ` +
        `values="${startX};70;${endX}" keyTimes="0;0.55;1"/>`;
      break;
    case "bounce":
      animates =
        `<animate attributeName="cx" from="${startX}" to="${endX}" dur="${dur}" fill="freeze" ` +
        `calcMode="spline" keyTimes="0;1" keySplines="0.2 0.05 0.35 1"/>` +
        `<animate attributeName="cy" dur="${dur}" fill="freeze" ` +
        `values="${restY};22;${restY};18;${restY};24;${restY}" keyTimes="0;0.16;0.33;0.5;0.66;0.83;1"/>`;
      break;
    case "zigzag":
      animates =
        `<animate attributeName="cx" from="${startX}" to="${endX}" dur="${dur}" fill="freeze"/>` +
        `<animate attributeName="cy" dur="${dur}" fill="freeze" ` +
        `values="${restY};28;88;28;88;${restY}" keyTimes="0;0.2;0.4;0.6;0.8;1"/>`;
      break;
    default: {
      const unreachable: never = motion;
      return unreachable;
    }
  }

  return svgDocument(
    `0 0 360 ${height}`,
    `<rect width="360" height="${height}" rx="20" fill="#fffaf3"/>` +
      `<line x1="${startX}" y1="${track}" x2="${endX}" y2="${track}" stroke="#e4d9c8" stroke-width="6" stroke-linecap="round"/>` +
      `<circle cx="${startX}" cy="${restY}" r="12" fill="#ef5d3a">${animates}</circle>`,
  );
}

const RAIL = `stroke="#2f6f4e" stroke-width="8" stroke-linecap="round"`;
const POST = `stroke="#1a1714" stroke-width="6" stroke-linecap="round"`;
/** Keep the rail caption clear of a post's stroke. */
const RAIL_LABEL_CLEAR = 18;

function railText(x: number, y: number, label: string, anchor = "middle"): string {
  return `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="sans-serif" font-size="14" fill="#2f6f4e">${escapeXml(label)}</text>`;
}

/** Pick a rail-label x that does not sit under either marker. */
export function railLabelX(scene: SpatialScene): number {
  const lo = Math.min(scene.railX1, scene.railX2);
  const hi = Math.max(scene.railX1, scene.railX2);
  const mid = (scene.railX1 + scene.railX2) / 2;
  const posts = [scene.leftX, scene.rightX];
  const clear = (x: number) => posts.every((post) => Math.abs(post - x) >= RAIL_LABEL_CLEAR);
  if (clear(mid)) return Math.round(mid * 10) / 10;
  const span = hi - lo;
  for (const t of [0.3, 0.7, 0.2, 0.8, 0.15, 0.85, 0.1, 0.9]) {
    const x = lo + span * t;
    if (clear(x)) return Math.round(x * 10) / 10;
  }
  for (const post of posts) {
    for (const x of [post - RAIL_LABEL_CLEAR, post + RAIL_LABEL_CLEAR]) {
      if (x >= lo && x <= hi && clear(x)) return Math.round(x * 10) / 10;
    }
  }
  return Math.round(mid * 10) / 10;
}

function renderSpatialVariant(scene: SpatialScene): string {
  const label = scene.railLabel ?? `${scene.railMeters} m`;
  const labelX = railLabelX(scene);

  if (scene.orientation === "vertical") {
    const railMid = (scene.railX1 + scene.railX2) / 2;
    return svgDocument(
      "0 0 360 260",
      `<rect width="360" height="260" rx="20" fill="#fffaf3"/>` +
        `<rect x="130" y="20" width="210" height="220" rx="10" fill="#f6efe3"/>` +
        `<line x1="150" y1="${scene.leftX}" x2="320" y2="${scene.leftX}" ${POST}/>` +
        `<line x1="150" y1="${scene.rightX}" x2="320" y2="${scene.rightX}" ${POST}/>` +
        `<line x1="70" y1="${scene.railX1}" x2="70" y2="${scene.railX2}" ${RAIL}/>` +
        railText(86, railMid + 5, label, "start"),
    );
  }

  if (scene.orientation === "diagonal") {
    const pin = (x: number, y: number) =>
      `<circle cx="${x}" cy="${y}" r="8" fill="#1a1714"/><circle cx="${x}" cy="${y}" r="3" fill="#fffaf3"/>`;
    let grid = "";
    for (let x = 40; x < 360; x += 40) grid += `<line x1="${x}" y1="0" x2="${x}" y2="220" stroke="#e3ead8" stroke-width="1"/>`;
    for (let y = 40; y < 220; y += 40) grid += `<line x1="0" y1="${y}" x2="360" y2="${y}" stroke="#e3ead8" stroke-width="1"/>`;
    return svgDocument(
      "0 0 360 220",
      `<rect width="360" height="220" rx="20" fill="#f3f6ea"/>` +
        grid +
        pin(scene.leftX, scene.leftY ?? 80) +
        pin(scene.rightX, scene.rightY ?? 80) +
        `<line x1="${scene.railX1}" y1="200" x2="${scene.railX2}" y2="200" ${RAIL}/>` +
        railText(labelX, 188, label),
    );
  }

  if (scene.farScale) {
    const s = scene.farScale;
    const nearY = 170;
    const farY = 60;
    const postHeight = 60 * s;
    return svgDocument(
      "0 0 360 200",
      `<rect width="360" height="200" rx="20" fill="#fffaf3"/>` +
        `<path d="M20 ${nearY}L340 ${nearY}L${180 + 160 * s} ${farY}L${180 - 160 * s} ${farY}Z" fill="#f3f6ea" stroke="#c9d6b8" stroke-width="2"/>` +
        `<line x1="${scene.leftX}" y1="${farY - postHeight}" x2="${scene.leftX}" y2="${farY}" stroke="#1a1714" stroke-width="${(6 * s).toFixed(1)}" stroke-linecap="round"/>` +
        `<line x1="${scene.rightX}" y1="${farY - postHeight}" x2="${scene.rightX}" y2="${farY}" stroke="#1a1714" stroke-width="${(6 * s).toFixed(1)}" stroke-linecap="round"/>` +
        `<line x1="${scene.railX1}" y1="${nearY}" x2="${scene.railX2}" y2="${nearY}" ${RAIL}/>` +
        railText(labelX, 192, label),
    );
  }

  const railY = scene.railY ?? 124;
  const high = railY < 50;
  const postTop = high ? 56 : 36;
  const postBottom = high ? 140 : 124;
  // High rails sit above the posts; keep the caption under the rail start.
  // Otherwise put the caption above the rail, clear of both posts, and draw it last.
  const text = high
    ? railText(scene.railX1, railY + 22, label, "start")
    : railText(labelX, railY - 12, label);
  return svgDocument(
    "0 0 360 160",
    `<rect width="360" height="160" rx="20" fill="#fffaf3"/>` +
      `<line x1="${scene.leftX}" y1="${postTop}" x2="${scene.leftX}" y2="${postBottom}" ${POST}/>` +
      `<line x1="${scene.rightX}" y1="${postTop}" x2="${scene.rightX}" y2="${postBottom}" ${POST}/>` +
      `<line x1="${scene.railX1}" y1="${railY}" x2="${scene.railX2}" y2="${railY}" ${RAIL}/>` +
      text,
  );
}

function memoryShape(shape: MemoryShape): string {
  const fill = `fill="${escapeXml(shape.color)}"`;
  if (shape.shape === "circle") return `<circle cx="${shape.x}" cy="${shape.y}" r="${shape.size}" ${fill}/>`;
  if (shape.shape === "square") {
    return `<rect x="${shape.x - shape.size}" y="${shape.y - shape.size}" width="${shape.size * 2}" height="${shape.size * 2}" rx="4" ${fill}/>`;
  }
  const h = shape.size * 2.1;
  return `<path d="M${shape.x} ${(shape.y - h / 2).toFixed(1)}L${(shape.x + h / 2).toFixed(1)} ${(shape.y + h / 2).toFixed(1)}L${(shape.x - h / 2).toFixed(1)} ${(shape.y + h / 2).toFixed(1)}Z" ${fill}/>`;
}

function memoryBody(scene: Extract<SceneSpec, { kind: "memory" }>, options: RenderOptions): string {
  if (!scene.flashMs || options.still) return scene.shapes.map(memoryShape).join("");
  const dur = `${scene.flashMs / 1000}s`;
  const first = scene.shapes.filter((shape) => shape.flash !== 2).map(memoryShape).join("");
  const second = scene.shapes.filter((shape) => shape.flash === 2).map(memoryShape).join("");
  // First look, blank gap, second look; both halves end hidden so nothing lingers into the answer.
  return (
    `<g opacity="1"><animate attributeName="opacity" dur="${dur}" fill="freeze" calcMode="discrete" values="1;0" keyTimes="0;0.4"/>${first}</g>` +
    `<g opacity="0"><animate attributeName="opacity" dur="${dur}" fill="freeze" calcMode="discrete" values="0;1;0" keyTimes="0;0.58;0.98"/>${second}</g>`
  );
}

export function renderScene(scene: SceneSpec, options: RenderOptions = {}): string {
  switch (scene.kind) {
    case "dots":
      return svgDocument(
        "0 0 360 220",
        quantityDotDefs() +
          `<rect width="360" height="220" rx="20" fill="#fffaf3"/>` +
          (scene.layout || scene.mixedShapes || scene.subset
            ? quantityItems(scene)
            : variedDots(scene.count, scene.seed, 0, 0, 360, 220)),
      );
    case "sides":
      if (scene.middle !== undefined || scene.sizeBias || scene.packed !== undefined || scene.mixedColors) {
        return svgDocument("0 0 360 220", renderSideVariants(scene));
      }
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
      return svgDocument("0 0 360 220", `<rect width="360" height="220" rx="20" fill="#fffaf3"/>` + memoryBody(scene, options));
    case "time":
      return renderTimeCrossing(scene.durationMs, scene.motion ?? "steady");
    case "spatial":
      if (scene.orientation || scene.railY !== undefined || scene.railLabel || scene.farScale) {
        return renderSpatialVariant(scene);
      }
      {
        const label = `${scene.railMeters} m`;
        const labelX = railLabelX(scene);
        return svgDocument(
          "0 0 360 160",
          `<rect width="360" height="160" rx="20" fill="#fffaf3"/>` +
            `<line x1="${scene.leftX}" y1="36" x2="${scene.leftX}" y2="124" ${POST}/>` +
            `<line x1="${scene.rightX}" y1="36" x2="${scene.rightX}" y2="124" ${POST}/>` +
            `<line x1="${scene.railX1}" y1="124" x2="${scene.railX2}" y2="124" ${RAIL}/>` +
            railText(labelX, 112, label),
        );
      }
    default: {
      const unreachable: never = scene;
      return unreachable;
    }
  }
}
