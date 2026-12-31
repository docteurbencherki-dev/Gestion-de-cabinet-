export interface QuickMemoItem {
  id: string;
  text: string;
  done: boolean;
  createdAt: number;
}

export const QUICK_MEMO_SETTINGS_KEY = 'clinicQuickMemo';
export const QUICK_MEMO_STORAGE_KEY = 'saned_clinic_quick_memo_v1';
export const MAX_QUICK_MEMO_LENGTH = 220;

export function normalizeQuickMemos(raw: unknown): QuickMemoItem[] {
  let list: unknown = raw;
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    try {
      list = JSON.parse(trimmed);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(list)) return [];

  const seen = new Set<string>();
  const out: QuickMemoItem[] = [];
  for (const entry of list) {
    if (!entry || typeof entry !== 'object') continue;
    const item = entry as Partial<QuickMemoItem>;
    const text = String(item.text || '').trim().slice(0, MAX_QUICK_MEMO_LENGTH);
    if (!text) continue;
    const id = String(item.id || '').trim() || `memo-${out.length}-${Date.now()}`;
    if (seen.has(id)) continue;
    seen.add(id);
    const createdAt =
      typeof item.createdAt === 'number' && Number.isFinite(item.createdAt) && item.createdAt > 0
        ? item.createdAt
        : Date.now();
    out.push({
      id,
      text,
      done: Boolean(item.done),
      createdAt,
    });
  }
  return sortQuickMemos(out);
}

export function sortQuickMemos(items: ReadonlyArray<QuickMemoItem>): QuickMemoItem[] {
  return [...items].sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    return b.createdAt - a.createdAt;
  });
}

export function addQuickMemo(
  items: ReadonlyArray<QuickMemoItem>,
  rawText: string,
  now: number = Date.now(),
  idFactory?: () => string
): QuickMemoItem[] {
  const text = String(rawText || '').trim().replace(/\s+/g, ' ').slice(0, MAX_QUICK_MEMO_LENGTH);
  if (!text) return sortQuickMemos(items);
  const id = idFactory
    ? idFactory()
    : `memo-${now}-${Math.random().toString(36).slice(2, 8)}`;
  const next: QuickMemoItem = {
    id,
    text,
    done: false,
    createdAt: now,
  };
  return sortQuickMemos([next, ...items]);
}

export function toggleQuickMemo(
  items: ReadonlyArray<QuickMemoItem>,
  id: string
): QuickMemoItem[] {
  return sortQuickMemos(
    items.map((item) => (item.id === id ? { ...item, done: !item.done } : item))
  );
}

export function deleteQuickMemo(
  items: ReadonlyArray<QuickMemoItem>,
  id: string
): QuickMemoItem[] {
  return sortQuickMemos(items.filter((item) => item.id !== id));
}

export function clearDoneQuickMemos(items: ReadonlyArray<QuickMemoItem>): QuickMemoItem[] {
  return sortQuickMemos(items.filter((item) => !item.done));
}

export function formatMemoTime(createdAt: number): string {
  const d = new Date(createdAt);
  if (Number.isNaN(d.getTime())) return '';
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}
