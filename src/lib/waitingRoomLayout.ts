export const WAITING_ROOM_SEAT_CAPACITIES = [8, 10, 12, 15] as const;

export type WaitingRoomSeatCapacity = (typeof WAITING_ROOM_SEAT_CAPACITIES)[number];

export const DEFAULT_WAITING_ROOM_SEAT_CAPACITY: WaitingRoomSeatCapacity = 8;
export const MIN_WAITING_ROOM_SEATS = DEFAULT_WAITING_ROOM_SEAT_CAPACITY;
export const SEATS_PER_WAITING_ROOM_ROW = 4;

export interface WaitingRoomLayoutPreset {
  capacity: WaitingRoomSeatCapacity;
  columns: number;
  rows: number;
  label: string;
  gridLabel: string;
}

export const WAITING_ROOM_LAYOUT_PRESETS: Record<WaitingRoomSeatCapacity, WaitingRoomLayoutPreset> = {
  8: {
    capacity: 8,
    columns: 4,
    rows: 2,
    label: '8 places',
    gridLabel: '2 × 4',
  },
  10: {
    capacity: 10,
    columns: 5,
    rows: 2,
    label: '10 places',
    gridLabel: '2 × 5',
  },
  12: {
    capacity: 12,
    columns: 4,
    rows: 3,
    label: '12 places',
    gridLabel: '3 × 4',
  },
  15: {
    capacity: 15,
    columns: 5,
    rows: 3,
    label: '15 places',
    gridLabel: '3 × 5',
  },
};

export function normalizeWaitingRoomSeatCapacity(value: unknown): WaitingRoomSeatCapacity {
  const num = Number(value);
  if (num === 10 || num === 12 || num === 15 || num === 8) {
    return num;
  }
  return DEFAULT_WAITING_ROOM_SEAT_CAPACITY;
}

export function getWaitingRoomLayoutPreset(capacity?: unknown): WaitingRoomLayoutPreset {
  const normalized = normalizeWaitingRoomSeatCapacity(capacity);
  return WAITING_ROOM_LAYOUT_PRESETS[normalized];
}

/**
 * Compute the total number of chairs displayed in the realistic waiting room.
 * Always shows at least the configured capacity (8, 10, 12, or 15) and expands
 * in full balanced rows whenever more patients than the capacity are waiting.
 */
export function computeWaitingRoomSeatCount(
  patientCount: number,
  capacity: unknown = DEFAULT_WAITING_ROOM_SEAT_CAPACITY
): number {
  const preset = getWaitingRoomLayoutPreset(capacity);
  const safeCount =
    Number.isFinite(patientCount) && patientCount > 0 ? Math.floor(patientCount) : 0;
  if (safeCount <= preset.capacity) {
    return preset.capacity;
  }
  return Math.ceil(safeCount / preset.columns) * preset.columns;
}

/**
 * Split a flat array of waiting room seats into rows matching the selected layout preset.
 */
export function chunkWaitingRoomSeats<T>(seats: T[], capacity: unknown = DEFAULT_WAITING_ROOM_SEAT_CAPACITY): T[][] {
  const preset = getWaitingRoomLayoutPreset(capacity);
  const rows: T[][] = [];
  for (let i = 0; i < seats.length; i += preset.columns) {
    rows.push(seats.slice(i, i + preset.columns));
  }
  return rows;
}

export interface ChairPalette {
  backTop: string;
  backMid: string;
  backBottom: string;
  armFront: string;
  armTop: string;
  seatCushion: string;
  piping: string;
  shadow: string;
  badgeBgColor: string;
  badgeBorderColor: string;
  badgeTextColor: string;
  cardBorderColor: string;
}

interface Rgb {
  r: number;
  g: number;
  b: number;
}

function parseHexColor(input?: string | null): Rgb | null {
  if (!input) return null;
  const cleaned = String(input).trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    return {
      r: parseInt(cleaned[0] + cleaned[0], 16),
      g: parseInt(cleaned[1] + cleaned[1], 16),
      b: parseInt(cleaned[2] + cleaned[2], 16),
    };
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return {
      r: parseInt(cleaned.slice(0, 2), 16),
      g: parseInt(cleaned.slice(2, 4), 16),
      b: parseInt(cleaned.slice(4, 6), 16),
    };
  }
  return null;
}

function clampChannel(value: number): number {
  return Math.max(0, Math.min(255, Math.round(value)));
}

function rgbToHex({ r, g, b }: Rgb): string {
  const toHex = (n: number) => clampChannel(n).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function mixRgb(base: Rgb, target: Rgb, amount: number): Rgb {
  const t = Math.max(0, Math.min(1, amount));
  return {
    r: base.r + (target.r - base.r) * t,
    g: base.g + (target.g - base.g) * t,
    b: base.b + (target.b - base.b) * t,
  };
}

function relativeLuminance({ r, g, b }: Rgb): number {
  const normalize = (channel: number) => {
    const c = clampChannel(channel) / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * normalize(r) + 0.7152 * normalize(g) + 0.0722 * normalize(b);
}

const WHITE: Rgb = { r: 255, g: 255, b: 255 };
const SLATE_DARK: Rgb = { r: 15, g: 23, b: 42 };
const SLATE_LIFT: Rgb = { r: 71, g: 85, b: 105 };

/**
 * Derive a shaded 2.5D armchair palette from a consultation motif hex color.
 * Returns null when no valid hex color is provided so callers can fall back to the default chair color.
 */
export function deriveChairPaletteFromColor(motifColor?: string | null): ChairPalette | null {
  const raw = parseHexColor(motifColor);
  if (!raw) return null;

  const isNearBlack = relativeLuminance(raw) < 0.04;
  // Lift very dark colors (e.g. #000000 Prothèse & Implant) slightly so seams and upholstery depth stay visible.
  const base = isNearBlack ? mixRgb(raw, SLATE_LIFT, 0.34) : raw;

  const backTopRgb = isNearBlack ? mixRgb(base, WHITE, 0.22) : mixRgb(base, WHITE, 0.14);
  const backBottomRgb = isNearBlack ? mixRgb(base, SLATE_DARK, 0.42) : mixRgb(base, SLATE_DARK, 0.24);
  const armFrontRgb = isNearBlack ? mixRgb(base, SLATE_DARK, 0.56) : mixRgb(base, SLATE_DARK, 0.34);
  const armTopRgb = isNearBlack ? mixRgb(base, WHITE, 0.28) : mixRgb(base, WHITE, 0.22);
  const seatCushionRgb = isNearBlack ? mixRgb(base, SLATE_DARK, 0.18) : mixRgb(base, SLATE_DARK, 0.12);
  const pipingRgb = isNearBlack ? { r: 2, g: 6, b: 23 } : mixRgb(base, SLATE_DARK, 0.48);
  const badgeRgb = isNearBlack ? base : mixRgb(base, SLATE_DARK, 0.12);
  const badgeBorderRgb = mixRgb(badgeRgb, SLATE_DARK, 0.28);
  const cardBorderRgb = mixRgb(base, WHITE, 0.48);

  const badgeLuminance = relativeLuminance(badgeRgb);
  const contrastWithWhite = (1.0 + 0.05) / (badgeLuminance + 0.05);
  const darkSlateLuminance = relativeLuminance(SLATE_DARK);
  const contrastWithDark = (badgeLuminance + 0.05) / (darkSlateLuminance + 0.05);
  const badgeTextColor = contrastWithDark >= contrastWithWhite ? '#0f172a' : '#ffffff';

  return {
    backTop: rgbToHex(backTopRgb),
    backMid: rgbToHex(base),
    backBottom: rgbToHex(backBottomRgb),
    armFront: rgbToHex(armFrontRgb),
    armTop: rgbToHex(armTopRgb),
    seatCushion: rgbToHex(seatCushionRgb),
    piping: rgbToHex(pipingRgb),
    shadow: `rgba(${clampChannel(pipingRgb.r)}, ${clampChannel(pipingRgb.g)}, ${clampChannel(pipingRgb.b)}, 0.28)`,
    badgeBgColor: rgbToHex(badgeRgb),
    badgeBorderColor: rgbToHex(badgeBorderRgb),
    badgeTextColor,
    cardBorderColor: rgbToHex(cardBorderRgb),
  };
}

export interface WaitingRoomAppointmentBadge {
  hasAppointment: boolean;
  label: string;
  variant: 'sans_rdv' | 'rdv_time' | 'rdv_period';
}

export interface ResolveWaitingRoomAppointmentInput {
  appointmentTime?: string | null;
  appointmentDate?: string | null;
  todayAppointmentTime?: string | null;
  hasTodayAppointment?: boolean;
  todayStr: string;
  matchesDate: (dateValue: string | undefined | null, targetDate: string) => boolean;
  lang?: 'fr' | 'ar' | 'en';
}

/**
 * Format the waiting room RDV status shown in place of "Heure d'arrivée":
 * - Walk-ins without an appointment display "Sans RDV" (or localized equivalent).
 * - Patients with a timed appointment display "RDV à HH:MM" (or localized equivalent).
 * - Patients with a period appointment display "RDV matin", "RDV après-midi", "RDV soir", or "RDV journée".
 */
export function resolveWaitingRoomAppointmentBadge({
  appointmentTime,
  appointmentDate,
  todayAppointmentTime,
  hasTodayAppointment = false,
  todayStr,
  matchesDate,
  lang = 'fr',
}: ResolveWaitingRoomAppointmentInput): WaitingRoomAppointmentBadge {
  const lbl = {
    walkIn: lang === 'ar' ? 'بدون موعد' : lang === 'en' ? 'Walk-in' : 'Sans RDV',
    rdv: lang === 'ar' ? 'موعد' : lang === 'en' ? 'Appt' : 'RDV',
    atPrefix: lang === 'ar' ? 'موعد' : lang === 'en' ? 'Appt' : 'RDV à',
    morning: lang === 'ar' ? 'موعد صباحاً' : lang === 'en' ? 'Morning appt' : 'RDV matin',
    afternoon: lang === 'ar' ? 'موعد مساءً' : lang === 'en' ? 'Afternoon appt' : 'RDV après-midi',
    evening: lang === 'ar' ? 'موعد ليلاً' : lang === 'en' ? 'Evening appt' : 'RDV soir',
    fullDay: lang === 'ar' ? 'موعد طوال اليوم' : lang === 'en' ? 'Full-day appt' : 'RDV journée',
  };

  const cleanPatientTime = (appointmentTime || '').trim();
  const cleanApptDate = (appointmentDate || '').trim();
  const cleanTodayApptTime = (todayAppointmentTime || '').trim();

  const patientDateMatchesToday = Boolean(cleanApptDate && matchesDate(cleanApptDate, todayStr));
  const hasValidPatientTimeForToday = Boolean(
    cleanPatientTime && (!cleanApptDate || patientDateMatchesToday)
  );

  const hasAppointment = Boolean(
    hasTodayAppointment || patientDateMatchesToday || hasValidPatientTimeForToday
  );

  if (!hasAppointment) {
    return {
      hasAppointment: false,
      label: lbl.walkIn,
      variant: 'sans_rdv',
    };
  }

  const rawTime = cleanTodayApptTime || (hasValidPatientTimeForToday ? cleanPatientTime : '');
  if (!rawTime) {
    return {
      hasAppointment: true,
      label: lbl.rdv,
      variant: 'rdv_period',
    };
  }

  const timeMatch = rawTime.match(/^(\d{1,2})\s*[:hH.]\s*(\d{2})(?::\d{2})?$/);
  if (timeMatch) {
    const hours = Number(timeMatch[1]);
    const minutes = Number(timeMatch[2]);
    if (hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59) {
      return {
        hasAppointment: true,
        label: `${lbl.atPrefix} ${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`,
        variant: 'rdv_time',
      };
    }
  }

  const lower = rawTime.toLowerCase();
  if (lower.includes('matin') || lower.includes('morning') || lower.includes('صباح')) {
    return { hasAppointment: true, label: lbl.morning, variant: 'rdv_period' };
  }
  if (
    lower.includes('après-midi') ||
    lower.includes('apres-midi') ||
    lower.includes('apres midi') ||
    lower.includes('afternoon') ||
    lower.includes('مساء')
  ) {
    return { hasAppointment: true, label: lbl.afternoon, variant: 'rdv_period' };
  }
  if (lower.includes('soir') || lower.includes('evening')) {
    return { hasAppointment: true, label: lbl.evening, variant: 'rdv_period' };
  }
  if (
    lower.includes('journ') ||
    lower === 'jour' ||
    lower.includes('full') ||
    lower.includes('يوم')
  ) {
    return { hasAppointment: true, label: lbl.fullDay, variant: 'rdv_period' };
  }
  if (
    lower === '---' ||
    lower.includes('non précisé') ||
    lower.includes('non precise') ||
    lower.includes('unspecified')
  ) {
    return { hasAppointment: true, label: lbl.rdv, variant: 'rdv_period' };
  }

  return {
    hasAppointment: true,
    label: `${lbl.rdv} ${rawTime}`,
    variant: 'rdv_period',
  };
}


