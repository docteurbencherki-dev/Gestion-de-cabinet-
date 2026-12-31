import type { Treatment } from "../types";

export interface TreatmentActivityTimestamps {
  dayMs: number;
  createdMs: number;
  exactDateMs: number;
}

/**
 * Extracts sortable activity timestamps from a treatment:
 * - dayMs: UTC calendar day (YYYY-MM-DD at 00:00:00Z) so same-day entries tie cleanly
 * - createdMs: millisecond timestamp embedded in generated IDs like `nt-1797025000000-abc`
 * - exactDateMs: full timestamp from `t.date`
 */
export function parseTreatmentActivityTimestamp(
  t: Treatment
): TreatmentActivityTimestamps {
  let dayMs = 0;
  let exactDateMs = 0;

  if (t.date) {
    const rawDate = String(t.date).trim();
    const ymdMatch = rawDate.match(/^(\d{4})-(\d{2})-(\d{2})/);
    const parsed = new Date(rawDate).getTime();
    if (Number.isFinite(parsed)) {
      exactDateMs = parsed;
      if (ymdMatch) {
        dayMs = Date.UTC(
          Number(ymdMatch[1]),
          Number(ymdMatch[2]) - 1,
          Number(ymdMatch[3])
        );
      } else {
        const d = new Date(parsed);
        dayMs = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
      }
    }
  }

  let createdMs = 0;
  const idStr = String(t.id || "");
  const idMatch = idStr.match(/^(?:nt-)?(\d{10,13})(?:-|$)/);
  if (idMatch) {
    const n = Number(idMatch[1]);
    if (Number.isFinite(n)) {
      createdMs = n;
    }
  }

  return { dayMs, createdMs, exactDateMs };
}

/**
 * Orders specialty table sections so that:
 * 1. All sections remain visible (filled + empty).
 * 2. Sections with at least one session (`items.length > 0`) always appear above empty sections.
 * 3. Among filled sections, the section with the most recent session activity rises to the top,
 *    even if it is normally at the bottom of the default list.
 * 4. Empty sections preserve their default order.
 */
export function sortSpecialtySections<K extends string>(
  defaultOrder: readonly K[],
  treatments: readonly Treatment[],
  classify: (t: Treatment) => K | null
): { key: K; items: Treatment[] }[] {
  const buckets = new Map<K, Treatment[]>();
  const earliestArrayIndex = new Map<K, number>();

  defaultOrder.forEach((key) => {
    buckets.set(key, []);
  });

  treatments.forEach((t, idx) => {
    const key = classify(t);
    if (!key || !buckets.has(key)) return;
    buckets.get(key)!.push(t);
    if (!earliestArrayIndex.has(key)) {
      earliestArrayIndex.set(key, idx);
    }
  });

  const stats = new Map<
    K,
    {
      count: number;
      maxDayMs: number;
      maxCreatedMs: number;
      maxExactDateMs: number;
      firstIdx: number;
      defaultIdx: number;
    }
  >();

  defaultOrder.forEach((key, defaultIdx) => {
    const items = buckets.get(key) || [];
    let maxDayMs = 0;
    let maxCreatedMs = 0;
    let maxExactDateMs = 0;

    for (const t of items) {
      const { dayMs, createdMs, exactDateMs } = parseTreatmentActivityTimestamp(t);
      if (dayMs > maxDayMs) maxDayMs = dayMs;
      if (createdMs > maxCreatedMs) maxCreatedMs = createdMs;
      if (exactDateMs > maxExactDateMs) maxExactDateMs = exactDateMs;
    }

    stats.set(key, {
      count: items.length,
      maxDayMs,
      maxCreatedMs,
      maxExactDateMs,
      firstIdx: earliestArrayIndex.get(key) ?? Number.MAX_SAFE_INTEGER,
      defaultIdx,
    });
  });

  const sortedKeys = [...defaultOrder].sort((a, b) => {
    const sa = stats.get(a)!;
    const sb = stats.get(b)!;

    const hasA = sa.count > 0 ? 1 : 0;
    const hasB = sb.count > 0 ? 1 : 0;
    if (hasA !== hasB) return hasB - hasA;

    if (hasA === 1) {
      if (sa.maxDayMs !== sb.maxDayMs) return sb.maxDayMs - sa.maxDayMs;
      if (sa.maxCreatedMs !== sb.maxCreatedMs) {
        return sb.maxCreatedMs - sa.maxCreatedMs;
      }
      if (sa.maxExactDateMs !== sb.maxExactDateMs) {
        return sb.maxExactDateMs - sa.maxExactDateMs;
      }
      if (sa.firstIdx !== sb.firstIdx) return sa.firstIdx - sb.firstIdx;
      if (sa.count !== sb.count) return sb.count - sa.count;
    }

    return sa.defaultIdx - sb.defaultIdx;
  });

  return sortedKeys.map((key) => ({
    key,
    items: buckets.get(key) || [],
  }));
}

export function shouldRenderSpecialtyTable(treatmentsCount: number): boolean {
  return Number.isFinite(treatmentsCount) && treatmentsCount > 0;
}

export function getSpecialtySectionActionLabel(treatmentsCount: number): string {
  return shouldRenderSpecialtyTable(treatmentsCount)
    ? "Nouvelle séance"
    : "Ajouter";
}

