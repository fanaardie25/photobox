import { DecoStyle } from "./types";

/** Draw a rounded rectangle path */
export function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/** Draw a heart shape */
function drawHeart(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
  ctx.beginPath();
  const s = size;
  ctx.moveTo(cx, cy + s * 0.35);
  ctx.bezierCurveTo(cx, cy - s * 0.1, cx - s * 0.5, cy - s * 0.4, cx - s * 0.5, cy);
  ctx.bezierCurveTo(cx - s * 0.5, cy + s * 0.3, cx, cy + s * 0.55, cx, cy + s * 0.7);
  ctx.bezierCurveTo(cx, cy + s * 0.55, cx + s * 0.5, cy + s * 0.3, cx + s * 0.5, cy);
  ctx.bezierCurveTo(cx + s * 0.5, cy - s * 0.4, cx, cy - s * 0.1, cx, cy + s * 0.35);
  ctx.fill();
}

/** Draw a 5-pointed star */
function drawStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
  const spikes = 5;
  const outerR = size;
  const innerR = size * 0.45;
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / spikes - Math.PI / 2;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

/** Draw a simple flower */
function drawFlower(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
  const petals = 5;
  for (let i = 0; i < petals; i++) {
    const angle = (i * 2 * Math.PI) / petals;
    const px = cx + Math.cos(angle) * size * 0.5;
    const py = cy + Math.sin(angle) * size * 0.5;
    ctx.beginPath();
    ctx.arc(px, py, size * 0.35, 0, Math.PI * 2);
    ctx.fill();
  }
  // center
  const prevFill = ctx.fillStyle;
  ctx.fillStyle = "#fff";
  ctx.globalAlpha = Math.min(ctx.globalAlpha + 0.1, 1);
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = prevFill;
}

/** Seeded pseudo-random for consistent decoration positions */
function seededRandom(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Draw decorations on the canvas border area */
export function drawDecorations(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  style: DecoStyle,
  color: string,
  accent2: string
) {
  const rand = seededRandom(42);
  ctx.save();

  switch (style) {
    case "hearts": {
      ctx.fillStyle = color;
      const positions = generateEdgePositions(w, h, 18, rand);
      positions.forEach(([x, y], i) => {
        ctx.globalAlpha = 0.12 + (i % 3) * 0.04;
        drawHeart(ctx, x, y, 8 + (i % 4) * 3);
      });
      break;
    }

    case "stars": {
      ctx.fillStyle = color;
      const positions = generateEdgePositions(w, h, 16, rand);
      positions.forEach(([x, y], i) => {
        ctx.globalAlpha = 0.12 + (i % 3) * 0.04;
        drawStar(ctx, x, y, 6 + (i % 4) * 2.5);
      });
      break;
    }

    case "dots": {
      const positions = generateEdgePositions(w, h, 24, rand);
      positions.forEach(([x, y], i) => {
        ctx.fillStyle = i % 2 === 0 ? color : accent2;
        ctx.globalAlpha = 0.15 + (i % 3) * 0.05;
        ctx.beginPath();
        ctx.arc(x, y, 4 + (i % 3) * 2.5, 0, Math.PI * 2);
        ctx.fill();
      });
      break;
    }

    case "flowers": {
      ctx.fillStyle = color;
      const positions = generateEdgePositions(w, h, 12, rand);
      positions.forEach(([x, y], i) => {
        ctx.globalAlpha = 0.12 + (i % 3) * 0.03;
        ctx.fillStyle = i % 2 === 0 ? color : accent2;
        drawFlower(ctx, x, y, 8 + (i % 3) * 3);
      });
      break;
    }

    case "clouds": {
      ctx.fillStyle = color;
      const positions = generateEdgePositions(w, h, 10, rand);
      positions.forEach(([x, y], i) => {
        ctx.globalAlpha = 0.08 + (i % 3) * 0.03;
        // Simple cloud: overlapping circles
        const s = 10 + (i % 3) * 5;
        ctx.beginPath();
        ctx.arc(x - s * 0.4, y, s * 0.5, 0, Math.PI * 2);
        ctx.arc(x + s * 0.4, y, s * 0.5, 0, Math.PI * 2);
        ctx.arc(x, y - s * 0.3, s * 0.6, 0, Math.PI * 2);
        ctx.fill();
      });
      break;
    }

    case "sparkles": {
      ctx.fillStyle = color;
      const positions = generateEdgePositions(w, h, 20, rand);
      positions.forEach(([x, y], i) => {
        ctx.globalAlpha = 0.15 + (i % 3) * 0.05;
        const s = 3 + (i % 4) * 2;
        // 4-point sparkle
        ctx.beginPath();
        ctx.moveTo(x, y - s);
        ctx.lineTo(x + s * 0.25, y);
        ctx.lineTo(x, y + s);
        ctx.lineTo(x - s * 0.25, y);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(x - s, y);
        ctx.lineTo(x, y + s * 0.25);
        ctx.lineTo(x + s, y);
        ctx.lineTo(x, y - s * 0.25);
        ctx.closePath();
        ctx.fill();
      });
      break;
    }

    case "ribbons": {
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      // Wavy ribbons along edges
      for (let side = 0; side < 4; side++) {
        ctx.globalAlpha = 0.12;
        ctx.beginPath();
        for (let t = 0; t <= 1; t += 0.01) {
          let x: number, y: number;
          const wave = Math.sin(t * Math.PI * 6) * 6;
          if (side === 0) { x = t * w; y = 18 + wave; }
          else if (side === 1) { x = w - 18 + wave; y = t * h; }
          else if (side === 2) { x = t * w; y = h - 18 + wave; }
          else { x = 18 + wave; y = t * h; }
          if (t === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      break;
    }

    case "confetti": {
      const positions = generateEdgePositions(w, h, 30, rand);
      const colors = [color, accent2, "#fff"];
      positions.forEach(([x, y], i) => {
        ctx.fillStyle = colors[i % colors.length];
        ctx.globalAlpha = 0.15 + (i % 3) * 0.05;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rand() * Math.PI);
        const cw = 3 + rand() * 5;
        const ch = 6 + rand() * 4;
        ctx.fillRect(-cw / 2, -ch / 2, cw, ch);
        ctx.restore();
      });
      break;
    }
  }

  ctx.restore();
}

/** Generate positions scattered along the edges of the canvas */
function generateEdgePositions(
  w: number,
  h: number,
  count: number,
  rand: () => number
): [number, number][] {
  const positions: [number, number][] = [];
  const margin = 25;

  for (let i = 0; i < count; i++) {
    const side = Math.floor(rand() * 4);
    let x: number, y: number;

    switch (side) {
      case 0: // top
        x = margin + rand() * (w - margin * 2);
        y = margin * 0.4 + rand() * margin * 0.8;
        break;
      case 1: // right
        x = w - margin * 0.4 - rand() * margin * 0.8;
        y = margin + rand() * (h - margin * 2);
        break;
      case 2: // bottom
        x = margin + rand() * (w - margin * 2);
        y = h - margin * 0.4 - rand() * margin * 0.8;
        break;
      default: // left
        x = margin * 0.4 + rand() * margin * 0.8;
        y = margin + rand() * (h - margin * 2);
        break;
    }

    positions.push([x, y]);
  }

  return positions;
}
