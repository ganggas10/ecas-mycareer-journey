/**
 * Standards-compliant ISO/IEC 18004 QR Code encoder (Byte mode, Error Correction Level M, Versions 1–10).
 * Zero external dependencies — produces scannable SVG markup and Canvas drawings for digital certificates.
 */

interface QrVersionSpec {
  version: number;
  dataCodewords: number;
  ecPerBlock: number;
  groups: Array<[count: number, dataCw: number]>;
  alignments: number[];
  versionBits?: number;
}

const VERSION_SPECS: QrVersionSpec[] = [
  { version: 1, dataCodewords: 16, ecPerBlock: 10, groups: [[1, 16]], alignments: [] },
  { version: 2, dataCodewords: 28, ecPerBlock: 16, groups: [[1, 28]], alignments: [6, 18] },
  { version: 3, dataCodewords: 44, ecPerBlock: 26, groups: [[1, 44]], alignments: [6, 22] },
  { version: 4, dataCodewords: 64, ecPerBlock: 18, groups: [[2, 32]], alignments: [6, 26] },
  { version: 5, dataCodewords: 86, ecPerBlock: 24, groups: [[2, 43]], alignments: [6, 30] },
  { version: 6, dataCodewords: 108, ecPerBlock: 16, groups: [[4, 27]], alignments: [6, 34] },
  { version: 7, dataCodewords: 124, ecPerBlock: 18, groups: [[4, 31]], alignments: [6, 22, 38], versionBits: 0x07c94 },
  { version: 8, dataCodewords: 154, ecPerBlock: 22, groups: [[2, 38], [2, 39]], alignments: [6, 24, 42], versionBits: 0x085bc },
  { version: 9, dataCodewords: 182, ecPerBlock: 22, groups: [[3, 36], [2, 37]], alignments: [6, 26, 46], versionBits: 0x09a99 },
  { version: 10, dataCodewords: 216, ecPerBlock: 26, groups: [[4, 43], [1, 44]], alignments: [6, 28, 50], versionBits: 0x0a4d3 },
];

// GF(256) with primitive polynomial 0x11D
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(degree: number): Uint8Array {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < degree; i++) {
    const next = new Uint8Array(poly.length + 1);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsComputeRemainder(data: Uint8Array, ecCount: number): Uint8Array {
  const gen = rsGeneratorPoly(ecCount);
  const rem = new Uint8Array(ecCount);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i] ^ rem[0];
    for (let j = 0; j < ecCount - 1; j++) {
      rem[j] = rem[j + 1];
    }
    rem[ecCount - 1] = 0;
    if (factor !== 0) {
      for (let j = 0; j < ecCount; j++) {
        rem[j] ^= gfMul(gen[j + 1], factor);
      }
    }
  }
  return rem;
}

function computeFormatBits(maskPattern: number): number {
  // EC Level M = 0b00
  const data = (0b00 << 3) | (maskPattern & 7);
  let rem = data << 10;
  for (let i = 14; i >= 10; i--) {
    if ((rem >> i) & 1) {
      rem ^= 0x537 << (i - 10);
    }
  }
  return ((data << 10) | rem) ^ 0x5412;
}

function encodeDataCodewords(bytes: Uint8Array, spec: QrVersionSpec): Uint8Array {
  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) {
      bits.push((val >> i) & 1);
    }
  };

  // Byte mode indicator (0100)
  pushBits(0b0100, 4);
  // Character count indicator (8 bits for V1-9, 16 bits for V10)
  pushBits(bytes.length, spec.version <= 9 ? 8 : 16);
  for (const b of bytes) {
    pushBits(b, 8);
  }

  const maxBits = spec.dataCodewords * 8;
  // Terminator (up to 4 zero bits)
  const termLen = Math.min(4, maxBits - bits.length);
  for (let i = 0; i < termLen; i++) bits.push(0);
  // Pad to byte boundary
  while (bits.length % 8 !== 0) bits.push(0);

  const out = new Uint8Array(spec.dataCodewords);
  let idx = 0;
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let b = 0; b < 8; b++) {
      byte = (byte << 1) | bits[i + b];
    }
    out[idx++] = byte;
  }

  // Alternating pad bytes 0xEC, 0x11
  let toggle = true;
  while (idx < spec.dataCodewords) {
    out[idx++] = toggle ? 0xec : 0x11;
    toggle = !toggle;
  }

  return out;
}

function interleaveBlocks(data: Uint8Array, spec: QrVersionSpec): Uint8Array {
  const dataBlocks: Uint8Array[] = [];
  const ecBlocks: Uint8Array[] = [];
  let offset = 0;
  let maxDataLen = 0;

  for (const [count, cwLen] of spec.groups) {
    for (let i = 0; i < count; i++) {
      const block = data.slice(offset, offset + cwLen);
      offset += cwLen;
      dataBlocks.push(block);
      ecBlocks.push(rsComputeRemainder(block, spec.ecPerBlock));
      if (cwLen > maxDataLen) maxDataLen = cwLen;
    }
  }

  const totalLen = data.length + dataBlocks.length * spec.ecPerBlock;
  const result = new Uint8Array(totalLen);
  let pos = 0;

  for (let i = 0; i < maxDataLen; i++) {
    for (const block of dataBlocks) {
      if (i < block.length) result[pos++] = block[i];
    }
  }
  for (let i = 0; i < spec.ecPerBlock; i++) {
    for (const ec of ecBlocks) {
      result[pos++] = ec[i];
    }
  }
  return result;
}

function maskCondition(mask: number, r: number, c: number): boolean {
  switch (mask) {
    case 0: return (r + c) % 2 === 0;
    case 1: return r % 2 === 0;
    case 2: return c % 3 === 0;
    case 3: return (r + c) % 3 === 0;
    case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    default: return false;
  }
}

function penaltyScore(modules: boolean[][]): number {
  const size = modules.length;
  let score = 0;

  // Rule 1: adjacent modules in row/col
  for (let r = 0; r < size; r++) {
    let runLen = 1;
    for (let c = 1; c < size; c++) {
      if (modules[r][c] === modules[r][c - 1]) {
        runLen++;
        if (runLen === 5) score += 3;
        else if (runLen > 5) score += 1;
      } else {
        runLen = 1;
      }
    }
  }
  for (let c = 0; c < size; c++) {
    let runLen = 1;
    for (let r = 1; r < size; r++) {
      if (modules[r][c] === modules[r - 1][c]) {
        runLen++;
        if (runLen === 5) score += 3;
        else if (runLen > 5) score += 1;
      } else {
        runLen = 1;
      }
    }
  }

  // Rule 2: 2x2 blocks
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const color = modules[r][c];
      if (
        color === modules[r][c + 1] &&
        color === modules[r + 1][c] &&
        color === modules[r + 1][c + 1]
      ) {
        score += 3;
      }
    }
  }

  // Rule 4: dark ratio balance
  let darkCount = 0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (modules[r][c]) darkCount++;
    }
  }
  const percent = (darkCount * 100) / (size * size);
  score += Math.floor(Math.abs(percent - 50) / 5) * 10;

  return score;
}

export function generateQrMatrix(text: string): boolean[][] {
  const bytes = new TextEncoder().encode(text);
  const spec = VERSION_SPECS.find((s) => {
    const headerBytes = s.version <= 9 ? 2 : 3;
    return bytes.length + headerBytes <= s.dataCodewords;
  }) ?? VERSION_SPECS[VERSION_SPECS.length - 1];

  const truncated =
    bytes.length > spec.dataCodewords - 3 ? bytes.slice(0, spec.dataCodewords - 3) : bytes;

  const size = 17 + spec.version * 4;
  const modules: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));
  const isFunc: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

  const setFunc = (r: number, c: number, val: boolean) => {
    if (r < 0 || r >= size || c < 0 || c >= size) return;
    modules[r][c] = val;
    isFunc[r][c] = true;
  };

  // Finder patterns + separators
  const drawFinder = (top: number, left: number) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = top + dr;
        const c = left + dc;
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const dark =
          inOuter &&
          (dr === 0 ||
            dr === 6 ||
            dc === 0 ||
            dc === 6 ||
            (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
        setFunc(r, c, dark);
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    setFunc(6, i, i % 2 === 0);
    setFunc(i, 6, i % 2 === 0);
  }

  // Alignment patterns
  const centers = spec.alignments;
  for (const cr of centers) {
    for (const cc of centers) {
      const overlapsFinder =
        (cr <= 8 && cc <= 8) ||
        (cr <= 8 && cc >= size - 9) ||
        (cr >= size - 9 && cc <= 8);
      if (overlapsFinder) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dist = Math.max(Math.abs(dr), Math.abs(dc));
          setFunc(cr + dr, cc + dc, dist !== 1);
        }
      }
    }
  }

  // Reserve format areas + dark module
  for (let i = 0; i <= 8; i++) {
    if (i !== 6) {
      setFunc(8, i, false);
      setFunc(i, 8, false);
    }
  }
  for (let i = 0; i < 8; i++) {
    setFunc(8, size - 1 - i, false);
  }
  for (let i = 0; i < 7; i++) {
    setFunc(size - 1 - i, 8, false);
  }
  setFunc(size - 8, 8, true);

  // Version information bits for V >= 7
  if (spec.versionBits !== undefined) {
    for (let i = 0; i < 18; i++) {
      const bit = ((spec.versionBits >> i) & 1) === 1;
      const a = Math.floor(i / 3);
      const b = (i % 3) + size - 11;
      setFunc(a, b, bit);
      setFunc(b, a, bit);
    }
  }

  // Encode & interleave codewords
  const dataCw = encodeDataCodewords(truncated, spec);
  const fullCw = interleaveBlocks(dataCw, spec);

  // Place data bits in upward/downward zigzag
  let bitIndex = 0;
  const totalBits = fullCw.length * 8;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) {
      const upward = ((right + 1) & 2) === 0;
      const r = upward ? size - 1 - vert : vert;
      for (let j = 0; j < 2; j++) {
        const c = right - j;
        if (!isFunc[r][c]) {
          let dark = false;
          if (bitIndex < totalBits) {
            dark = ((fullCw[bitIndex >> 3] >> (7 - (bitIndex & 7))) & 1) === 1;
            bitIndex++;
          }
          modules[r][c] = dark;
        }
      }
    }
  }

  // Pick best mask 0..7
  let bestMask = 0;
  let bestPenalty = Number.POSITIVE_INFINITY;
  let bestGrid: boolean[][] = modules;

  const applyFormat = (grid: boolean[][], mask: number) => {
    const bits = computeFormatBits(mask);
    // Around top-left
    for (let i = 0; i <= 5; i++) grid[8][i] = ((bits >> (14 - i)) & 1) === 1;
    grid[8][7] = ((bits >> 8) & 1) === 1;
    grid[8][8] = ((bits >> 7) & 1) === 1;
    grid[7][8] = ((bits >> 6) & 1) === 1;
    for (let i = 9; i < 15; i++) grid[14 - i][8] = ((bits >> (14 - i)) & 1) === 1;
    // Top-right & bottom-left
    for (let i = 0; i < 8; i++) grid[8][size - 1 - i] = ((bits >> i) & 1) === 1;
    for (let i = 0; i < 7; i++) grid[size - 1 - i][8] = ((bits >> (14 - i)) & 1) === 1;
    grid[size - 8][8] = true;
  };

  for (let mask = 0; mask < 8; mask++) {
    const candidate = modules.map((row, r) =>
      row.map((val, c) => (isFunc[r][c] ? val : maskCondition(mask, r, c) ? !val : val)),
    );
    applyFormat(candidate, mask);
    const pen = penaltyScore(candidate);
    if (pen < bestPenalty) {
      bestPenalty = pen;
      bestMask = mask;
      bestGrid = candidate;
    }
  }

  void bestMask;
  return bestGrid;
}

export function renderQrSvgString(
  text: string,
  options?: { size?: number; fgColor?: string; bgColor?: string; quietZone?: number },
): string {
  const matrix = generateQrMatrix(text);
  const count = matrix.length;
  const quiet = options?.quietZone ?? 2;
  const viewSize = count + quiet * 2;
  const pxSize = options?.size ?? 160;
  const fg = options?.fgColor ?? "#0f172a";
  const bg = options?.bgColor ?? "#ffffff";

  const rects: string[] = [];
  for (let r = 0; r < count; r++) {
    for (let c = 0; c < count; c++) {
      if (matrix[r][c]) {
        rects.push(`<rect x="${c + quiet}" y="${r + quiet}" width="1" height="1"/>`);
      }
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${pxSize}" height="${pxSize}" viewBox="0 0 ${viewSize} ${viewSize}" shape-rendering="crispEdges"><rect width="${viewSize}" height="${viewSize}" fill="${bg}"/><g fill="${fg}">${rects.join("")}</g></svg>`;
}

export function drawQrToCanvas(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  fgColor = "#0f172a",
  bgColor = "#ffffff",
): void {
  const matrix = generateQrMatrix(text);
  const count = matrix.length;
  const quiet = 2;
  const total = count + quiet * 2;
  const cell = size / total;

  ctx.fillStyle = bgColor;
  ctx.fillRect(x, y, size, size);
  ctx.fillStyle = fgColor;

  for (let r = 0; r < count; r++) {
    for (let c = 0; c < count; c++) {
      if (matrix[r][c]) {
        ctx.fillRect(
          x + (c + quiet) * cell,
          y + (r + quiet) * cell,
          Math.ceil(cell),
          Math.ceil(cell),
        );
      }
    }
  }
}
