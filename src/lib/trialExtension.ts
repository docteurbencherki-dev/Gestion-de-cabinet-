export const TRIAL_EXTENSION_CODE = "15081985";
export const TRIAL_EXTENSION_DAYS = 30;
export const DAY_MS = 24 * 60 * 60 * 1000;
export const TRIAL_EXTENSION_MS = TRIAL_EXTENSION_DAYS * DAY_MS;

export interface TrialKeyInput {
  key?: string;
  code?: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
  repeat?: boolean;
}

/**
 * Extracts a single digit ('0'-'9') from a keyboard event, supporting:
 * - Standard digit keys and Numpad keys (`e.key` === '0'..'9')
 * - AZERTY/non-US top-row digit keys without Shift (`e.code` === 'Digit0'..'Digit9' or 'Numpad0'..'Numpad9')
 */
export function extractDigitFromKeyEvent(ev: TrialKeyInput): string | null {
  if (!ev || ev.ctrlKey || ev.metaKey || ev.altKey || ev.repeat) {
    return null;
  }

  if (typeof ev.key === "string" && /^[0-9]$/.test(ev.key)) {
    return ev.key;
  }

  if (typeof ev.code === "string") {
    const codeMatch = ev.code.match(/^(?:Digit|Numpad)([0-9])$/);
    if (codeMatch) {
      return codeMatch[1];
    }
  }

  return null;
}

/**
 * Advances a rolling key buffer and reports whether the trailing digits match `targetCode`.
 */
export function advanceSecretCodeBuffer(
  prevBuffer: string,
  digit: string,
  targetCode = TRIAL_EXTENSION_CODE
): { nextBuffer: string; matched: boolean } {
  if (!/^[0-9]$/.test(digit) || !targetCode) {
    return { nextBuffer: prevBuffer.slice(-targetCode.length), matched: false };
  }

  const combined = (prevBuffer + digit).slice(-targetCode.length);
  if (combined === targetCode) {
    return { nextBuffer: "", matched: true };
  }

  return { nextBuffer: combined, matched: false };
}

export interface ExtendedTrialTimestampsInput {
  now: number;
  existingInstalledAt?: number | null;
  existingExpiresAt?: number | null;
  wasTamperedOrRollback?: boolean;
  extensionMs?: number;
}

export interface ExtendedTrialTimestamps {
  installedAt: number;
  lastSeenAt: number;
  expiresAt: number;
}

/**
 * Computes new signed trial timestamps granting +1 month (30 days) of active access.
 * Always resets `lastSeenAt` to `now` and guarantees at least 30 full days from `now`,
 * even if the trial previously expired long ago, rolled back, or was flagged tampered.
 */
export function computeExtendedTrialTimestamps({
  now,
  existingInstalledAt,
  existingExpiresAt,
  wasTamperedOrRollback = false,
  extensionMs = TRIAL_EXTENSION_MS,
}: ExtendedTrialTimestampsInput): ExtendedTrialTimestamps {
  const validInstalledAt =
    typeof existingInstalledAt === "number" &&
    Number.isFinite(existingInstalledAt) &&
    existingInstalledAt > 0 &&
    existingInstalledAt <= now
      ? existingInstalledAt
      : now;

  const baseAnchor =
    !wasTamperedOrRollback &&
    typeof existingExpiresAt === "number" &&
    Number.isFinite(existingExpiresAt) &&
    existingExpiresAt > now
      ? existingExpiresAt
      : now;

  return {
    installedAt: validInstalledAt,
    lastSeenAt: now,
    expiresAt: baseAnchor + extensionMs,
  };
}
