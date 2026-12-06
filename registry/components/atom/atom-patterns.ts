export const ATOM_PATTERNS = [
  "thinking",
  "sparkle",
  "streaming",
  "heartbeat",
  "idle",
  "pulse",
  "wave",
  "wave-x",
  "wave-y",
  "sine",
  "equalizer",
  "spiral",
  "orbit",
  "radar",
  "cross",
  "diamond",
  "corners",
  "scan",
  "snake",
  "rain",
  "checkerboard",
  "fill",
  "success",
  "error",
  "warning",
] as const;

export type AtomPattern = (typeof ATOM_PATTERNS)[number];
export type AtomCustomFrame = number[][] | string[];

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value));
}

function emptyGrid(rows: number, cols: number, fill = 0): number[][] {
  return Array.from({ length: rows }, () => Array.from({ length: cols }, () => fill));
}

function hash01(seed: number) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function buildSpiralOrder(rows: number, cols: number): Array<[number, number]> {
  const order: Array<[number, number]> = [];
  let top = 0;
  let bottom = rows - 1;
  let left = 0;
  let right = cols - 1;

  while (top <= bottom && left <= right) {
    for (let c = left; c <= right; c += 1) order.push([top, c]);
    top += 1;
    for (let r = top; r <= bottom; r += 1) order.push([r, right]);
    right -= 1;
    if (top <= bottom) {
      for (let c = right; c >= left; c -= 1) order.push([bottom, c]);
      bottom -= 1;
    }
    if (left <= right) {
      for (let r = bottom; r >= top; r -= 1) order.push([r, left]);
      left += 1;
    }
  }
  return order;
}

function buildPerimeterOrder(rows: number, cols: number): Array<[number, number]> {
  if (rows === 1 && cols === 1) return [[0, 0]];
  const order: Array<[number, number]> = [];
  for (let c = 0; c < cols; c += 1) order.push([0, c]);
  for (let r = 1; r < rows; r += 1) order.push([r, cols - 1]);
  if (rows > 1) {
    for (let c = cols - 2; c >= 0; c -= 1) order.push([rows - 1, c]);
  }
  if (cols > 1) {
    for (let r = rows - 2; r >= 1; r -= 1) order.push([r, 0]);
  }
  return order;
}

function buildSnakeOrder(rows: number, cols: number): Array<[number, number]> {
  const order: Array<[number, number]> = [];
  for (let r = 0; r < rows; r += 1) {
    if (r % 2 === 0) {
      for (let c = 0; c < cols; c += 1) order.push([r, c]);
    } else {
      for (let c = cols - 1; c >= 0; c -= 1) order.push([r, c]);
    }
  }
  return order;
}

function normalizeCustomFrame(frame: AtomCustomFrame, rows: number, cols: number): number[][] {
  return Array.from({ length: rows }, (_, r) => {
    const rowData = frame[r];
    if (typeof rowData === "string") {
      return Array.from({ length: cols }, (__, c) => {
        const ch = rowData[c];
        if (!ch || ch === "." || ch === " " || ch === "0") return 0;
        const parsed = Number(ch);
        return Number.isFinite(parsed) ? clamp01(parsed > 1 ? parsed / 9 : parsed) : 1;
      });
    }
    if (Array.isArray(rowData)) {
      return Array.from({ length: cols }, (__, c) => clamp01(Number(rowData[c] ?? 0)));
    }
    return Array.from({ length: cols }, () => 0);
  });
}

function sampleBitmap(bitmap: readonly string[], rows: number, cols: number): number[][] {
  const srcRows = bitmap.length;
  const srcCols = bitmap[0]?.length ?? 1;
  return Array.from({ length: rows }, (_, r) => {
    const sr = Math.min(srcRows - 1, Math.floor((r / Math.max(1, rows)) * srcRows));
    return Array.from({ length: cols }, (__, c) => {
      const sc = Math.min(srcCols - 1, Math.floor((c / Math.max(1, cols)) * srcCols));
      return bitmap[sr]?.[sc] === "1" ? 1 : 0;
    });
  });
}

const CHECKMARK_5X5 = ["00000", "00001", "00010", "10100", "01000"] as const;
const ERROR_5X5 = ["10001", "01010", "00100", "01010", "10001"] as const;
const WARNING_5X5 = ["00100", "00100", "00100", "00000", "00100"] as const;

export function getAtomFrame(
  pattern: AtomPattern,
  rows: number,
  cols: number,
  tick: number,
  customFrames?: readonly AtomCustomFrame[],
): number[][] {
  if (customFrames && customFrames.length > 0) {
    const frame = customFrames[tick % customFrames.length];
    return normalizeCustomFrame(frame, rows, cols);
  }

  const grid = emptyGrid(rows, cols);
  const cy = (rows - 1) / 2;
  const cx = (cols - 1) / 2;
  const maxDist = Math.max(1, Math.hypot(cy, cx));

  switch (pattern) {
    case "thinking": {
      const phase = tick * 0.48;
      const orb1r = cy + Math.sin(phase) * (cy * 0.78);
      const orb1c = cx + Math.cos(phase * 0.85) * (cx * 0.78);
      const orb2r = cy + Math.cos(phase * 0.72 + 1.8) * (cy * 0.72);
      const orb2c = cx + Math.sin(phase * 0.95 + 1.2) * (cx * 0.72);
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const d1 = Math.hypot(r - orb1r, c - orb1c);
          const d2 = Math.hypot(r - orb2r, c - orb2c);
          const v1 = Math.exp(-(d1 * d1) / 1.45);
          const v2 = Math.exp(-(d2 * d2) / 1.65) * 0.85;
          grid[r][c] = clamp01(Math.max(v1, v2));
        }
      }
      return grid;
    }

    case "sparkle": {
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const offset = hash01(r * 31 + c * 17 + 5) * Math.PI * 2;
          const freq = 0.32 + hash01(r * 13 + c * 29 + 9) * 0.28;
          const wave = Math.sin(tick * freq + offset);
          grid[r][c] = wave > 0.15 ? clamp01((wave - 0.15) / 0.85) : 0;
        }
      }
      return grid;
    }

    case "streaming": {
      const totalCols = Math.max(1, cols);
      const head = (tick * 0.65) % (totalCols + 2.5);
      for (let r = 0; r < rows; r += 1) {
        const rowShift = (r % 2) * 0.55;
        for (let c = 0; c < cols; c += 1) {
          const dist = head - (c + rowShift);
          grid[r][c] = dist >= 0 && dist < 2.6 ? clamp01(1 - dist / 2.6) : 0;
        }
      }
      return grid;
    }

    case "heartbeat": {
      const beatCycle = (tick % 14) / 14;
      const pulseA = Math.exp(-Math.pow((beatCycle - 0.18) / 0.09, 2));
      const pulseB = Math.exp(-Math.pow((beatCycle - 0.36) / 0.11, 2)) * 0.82;
      const amp = Math.max(pulseA, pulseB);
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const dist = Math.hypot(r - cy, c - cx) / maxDist;
          grid[r][c] = clamp01(amp * (1.15 - dist * 0.9));
        }
      }
      return grid;
    }

    case "idle": {
      const breathe = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(tick * 0.25));
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const dist = Math.hypot(r - cy, c - cx) / maxDist;
          grid[r][c] = clamp01((1 - dist * 0.85) * breathe);
        }
      }
      return grid;
    }

    case "pulse": {
      const radius = ((tick * 0.28) % 1.45);
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const dist = Math.hypot(r - cy, c - cx) / maxDist;
          const diff = Math.abs(dist - radius);
          grid[r][c] = clamp01(1 - diff * 2.3);
        }
      }
      return grid;
    }

    case "wave": {
      const phase = tick * 0.42;
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const v = 0.5 + 0.5 * Math.sin(phase - (r + c) * 0.72);
          grid[r][c] = clamp01(v * v);
        }
      }
      return grid;
    }

    case "wave-x": {
      const phase = tick * 0.45;
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const v = 0.5 + 0.5 * Math.sin(phase - c * 0.9);
          grid[r][c] = clamp01(v * v);
        }
      }
      return grid;
    }

    case "wave-y": {
      const phase = tick * 0.45;
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const v = 0.5 + 0.5 * Math.sin(phase - r * 0.9);
          grid[r][c] = clamp01(v * v);
        }
      }
      return grid;
    }

    case "sine": {
      const phase = tick * 0.42;
      for (let c = 0; c < cols; c += 1) {
        const targetRow = cy + Math.sin(phase + c * 0.78) * cy;
        for (let r = 0; r < rows; r += 1) {
          const dist = Math.abs(r - targetRow);
          grid[r][c] = clamp01(1 - dist * 0.78);
        }
      }
      return grid;
    }

    case "equalizer": {
      for (let c = 0; c < cols; c += 1) {
        const level =
          0.2 + 0.8 * (0.5 + 0.5 * Math.sin(tick * (0.42 + (c % 3) * 0.14) + c * 1.35));
        const activeRows = level * rows;
        for (let r = 0; r < rows; r += 1) {
          const fromBottom = rows - 1 - r;
          grid[r][c] = clamp01(activeRows - fromBottom);
        }
      }
      return grid;
    }

    case "spiral": {
      const order = buildSpiralOrder(rows, cols);
      const len = order.length;
      const trail = Math.max(3, Math.ceil(len * 0.32));
      const head = tick % len;
      for (let i = 0; i < len; i += 1) {
        const dist = (head - i + len) % len;
        if (dist < trail) {
          const [r, c] = order[i];
          grid[r][c] = clamp01(1 - dist / trail);
        }
      }
      return grid;
    }

    case "orbit": {
      const order = buildPerimeterOrder(rows, cols);
      const len = order.length;
      const trail = Math.max(2, Math.ceil(len * 0.35));
      const head = tick % len;
      for (let i = 0; i < len; i += 1) {
        const dist = (head - i + len) % len;
        if (dist < trail) {
          const [r, c] = order[i];
          grid[r][c] = clamp01(1 - dist / trail);
        }
      }
      return grid;
    }

    case "radar": {
      const beamAngle = (tick * 0.38) % (Math.PI * 2);
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          if (Math.abs(r - cy) < 0.5 && Math.abs(c - cx) < 0.5) {
            grid[r][c] = 0.85;
            continue;
          }
          const angle = Math.atan2(r - cy, c - cx);
          const diff = ((beamAngle - angle) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
          grid[r][c] = diff < 1.85 ? clamp01(1 - diff / 1.85) : 0;
        }
      }
      return grid;
    }

    case "cross": {
      const showPlus = Math.floor(tick / 4) % 2 === 0;
      const midR = Math.round(cy);
      const midC = Math.round(cx);
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          if (showPlus) {
            grid[r][c] = r === midR || c === midC ? 1 : 0.08;
          } else {
            const onDiag1 = Math.abs(r / Math.max(1, rows - 1) - c / Math.max(1, cols - 1)) < 0.2;
            const onDiag2 =
              Math.abs(r / Math.max(1, rows - 1) - (1 - c / Math.max(1, cols - 1))) < 0.2;
            grid[r][c] = onDiag1 || onDiag2 ? 1 : 0.08;
          }
        }
      }
      return grid;
    }

    case "diamond": {
      const maxManhattan = cy + cx || 1;
      const ring = Math.abs(((tick * 0.24) % 2) - 1) * maxManhattan;
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const dist = Math.abs(r - cy) + Math.abs(c - cx);
          grid[r][c] = clamp01(1 - Math.abs(dist - ring) * 0.85);
        }
      }
      return grid;
    }

    case "corners": {
      const phase = tick % 6;
      const corners: Array<[number, number]> = [
        [0, 0],
        [0, cols - 1],
        [rows - 1, cols - 1],
        [rows - 1, 0],
      ];
      if (phase < 4) {
        const [cr, cc] = corners[phase];
        grid[cr][cc] = 1;
        const [prevR, prevC] = corners[(phase + 3) % 4];
        grid[prevR][prevC] = 0.4;
      } else {
        for (const [cr, cc] of corners) grid[cr][cc] = 0.85;
        grid[Math.round(cy)][Math.round(cx)] = 1;
      }
      return grid;
    }

    case "scan": {
      const span = Math.max(1, rows - 1);
      const pos = Math.abs(((tick * 0.35) % (span * 2 || 2)) - span);
      for (let r = 0; r < rows; r += 1) {
        const v = clamp01(1 - Math.abs(r - pos) * 0.9);
        for (let c = 0; c < cols; c += 1) grid[r][c] = v;
      }
      return grid;
    }

    case "snake": {
      const order = buildSnakeOrder(rows, cols);
      const len = order.length;
      const trail = Math.max(3, Math.ceil(len * 0.28));
      const head = tick % len;
      for (let i = 0; i < len; i += 1) {
        const dist = (head - i + len) % len;
        if (dist < trail) {
          const [r, c] = order[i];
          grid[r][c] = clamp01(1 - dist / trail);
        }
      }
      return grid;
    }

    case "rain": {
      const cycle = rows + 3;
      for (let c = 0; c < cols; c += 1) {
        const offset = Math.floor(hash01(c * 19 + 3) * cycle);
        const head = (tick + offset) % cycle;
        for (let r = 0; r < rows; r += 1) {
          const dist = head - r;
          grid[r][c] = dist >= 0 && dist < 3 ? clamp01(1 - dist / 3) : 0;
        }
      }
      return grid;
    }

    case "checkerboard": {
      const parity = Math.floor(tick / 3) % 2;
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          grid[r][c] = (r + c) % 2 === parity ? 1 : 0.12;
        }
      }
      return grid;
    }

    case "fill": {
      const total = rows * cols;
      const step = tick % (total * 2);
      const filling = step < total;
      const count = filling ? step + 1 : total - (step - total);
      let idx = 0;
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          grid[r][c] = idx < count ? 1 : 0;
          idx += 1;
        }
      }
      return grid;
    }

    case "success": {
      const sampled = sampleBitmap(CHECKMARK_5X5, rows, cols);
      const reveal = Math.min(1, (tick % 16) / 6 + 0.35);
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          grid[r][c] = sampled[r][c] * (c / Math.max(1, cols - 1) <= reveal ? 1 : 0.25);
        }
      }
      return grid;
    }

    case "error": {
      const sampled = sampleBitmap(ERROR_5X5, rows, cols);
      const pulse = 0.72 + 0.28 * Math.sin(tick * 0.45);
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          grid[r][c] = sampled[r][c] * pulse;
        }
      }
      return grid;
    }

    case "warning": {
      const sampled = sampleBitmap(WARNING_5X5, rows, cols);
      const pulse = 0.68 + 0.32 * Math.sin(tick * 0.5);
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          grid[r][c] = sampled[r][c] * pulse;
        }
      }
      return grid;
    }
  }
}
