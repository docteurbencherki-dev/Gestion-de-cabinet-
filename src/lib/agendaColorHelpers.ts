export interface SoftAgendaColorTokens {
  bg: string;
  border: string;
  accent: string;
  text: string;
  subText: string;
  badgeBg: string;
}

function parseHexColor(hex?: string | null): [number, number, number] | null {
  if (!hex || typeof hex !== 'string') return null;
  const cleaned = hex.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const r = parseInt(cleaned[0] + cleaned[0], 16);
    const g = parseInt(cleaned[1] + cleaned[1], 16);
    const b = parseInt(cleaned[2] + cleaned[2], 16);
    return [r, g, b];
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    const r = parseInt(cleaned.slice(0, 2), 16);
    const g = parseInt(cleaned.slice(2, 4), 16);
    const b = parseInt(cleaned.slice(4, 6), 16);
    return [r, g, b];
  }
  return null;
}

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function toHex(rgb: [number, number, number]): string {
  return (
    '#' +
    rgb
      .map((channel) => clampByte(channel).toString(16).padStart(2, '0'))
      .join('')
  );
}

function mixRgb(
  a: [number, number, number],
  b: [number, number, number],
  weightA: number
): [number, number, number] {
  const w = Math.max(0, Math.min(1, weightA));
  return [
    a[0] * w + b[0] * (1 - w),
    a[1] * w + b[1] * (1 - w),
    a[2] * w + b[2] * (1 - w),
  ];
}

const WHITE: [number, number, number] = [255, 255, 255];
const INK: [number, number, number] = [15, 23, 42]; // slate-900

/**
 * Converts a vivid specialty/motif color into a calm, eye-friendly pastel
 * palette for Agenda appointment cards while keeping the color family
 * recognizable via a crisp left accent border and readable dark ink.
 */
export function softenAgendaColor(
  hexColor?: string | null
): SoftAgendaColorTokens | null {
  const rgb = parseHexColor(hexColor);
  if (!rgb) return null;

  return {
    bg: toHex(mixRgb(rgb, WHITE, 0.16)),
    border: toHex(mixRgb(rgb, WHITE, 0.34)),
    accent: toHex(mixRgb(rgb, WHITE, 0.8)),
    text: toHex(mixRgb(rgb, INK, 0.42)),
    subText: '#475569',
    badgeBg: toHex(mixRgb(rgb, WHITE, 0.25)),
  };
}
