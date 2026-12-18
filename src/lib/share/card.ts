export type ShareCardInput = {
  dateKey: string;
  score: number;
  betterThanPercent: number;
  rounds: { title: string; score: number }[];
  practice?: boolean;
};

const CARD_W = 1080;
const CARD_H = 1920;

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawShareCard(input: ShareCardInput): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");

  const gradient = ctx.createLinearGradient(0, 0, CARD_W, CARD_H);
  gradient.addColorStop(0, "#fff4ea");
  gradient.addColorStop(0.45, "#f4efe6");
  gradient.addColorStop(1, "#e8f0e6");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  ctx.fillStyle = "rgba(239, 93, 58, 0.18)";
  ctx.beginPath();
  ctx.arc(900, 180, 220, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(47, 111, 78, 0.16)";
  ctx.beginPath();
  ctx.arc(160, 1700, 260, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#1a1714";
  ctx.font = "700 120px Georgia, serif";
  ctx.fillText("Gutzo", 96, 220);
  ctx.fillStyle = "#ef5d3a";
  ctx.font = "600 48px system-ui, sans-serif";
  ctx.fillText("Trust your gut.", 96, 290);

  ctx.fillStyle = "#2f6f4e";
  ctx.font = "600 36px system-ui, sans-serif";
  ctx.fillText(input.practice ? "Practice" : input.dateKey, 96, 380);

  ctx.fillStyle = "#1a1714";
  ctx.font = "700 280px Georgia, serif";
  ctx.fillText(String(input.score), 96, 720);

  ctx.fillStyle = "#ef5d3a";
  ctx.font = "700 52px system-ui, sans-serif";
  if (input.practice) {
    ctx.fillText("Practice set", 96, 820);
    ctx.fillStyle = "#1a1714";
    ctx.font = "500 40px system-ui, sans-serif";
    ctx.fillText("Not counted for today", 96, 880);
  } else {
    ctx.fillText(`Better than ${input.betterThanPercent}%`, 96, 820);
    ctx.fillStyle = "#1a1714";
    ctx.font = "500 40px system-ui, sans-serif";
    ctx.fillText("of today's players", 96, 880);
  }

  let y = 1000;
  for (const round of input.rounds) {
    roundRect(ctx, 96, y, CARD_W - 192, 120, 28);
    ctx.fillStyle = "#fffaf3";
    ctx.fill();
    ctx.strokeStyle = "#e4d9c8";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "#1a1714";
    ctx.font = "600 40px system-ui, sans-serif";
    ctx.fillText(round.title, 132, y + 72);
    ctx.font = "700 48px system-ui, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(String(round.score), CARD_W - 132, y + 76);
    ctx.textAlign = "left";
    y += 148;
  }

  ctx.fillStyle = "#1a1714";
  ctx.font = "600 36px system-ui, sans-serif";
  ctx.fillText("gutzo.app", 96, CARD_H - 96);

  return canvas;
}

export async function shareCardFile(input: ShareCardInput): Promise<File> {
  const canvas = drawShareCard(input);
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((value) => {
      if (value) resolve(value);
      else reject(new Error("blob"));
    }, "image/png");
  });
  return new File([blob], `gutzo-${input.dateKey}.png`, { type: "image/png" });
}

export async function downloadShareCard(input: ShareCardInput): Promise<"saved" | "failed"> {
  try {
    const file = await shareCardFile(input);
    const url = URL.createObjectURL(file);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = file.name;
    anchor.click();
    URL.revokeObjectURL(url);
    return "saved";
  } catch {
    return "failed";
  }
}
