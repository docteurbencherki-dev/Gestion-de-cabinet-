import { matchesDoctorFilter } from '../logic';

export const AGENDA_DOCTOR_FILTER_STORAGE_PREFIX = 'calendar_agenda_doctor_filter_';
export const AGENDA_DOCTOR_ALL_SENTINEL = '__ALL__';

export interface StorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem?: (key: string) => void;
}

export interface PersistedAgendaDoctorFilter {
  hasSaved: boolean;
  value: string | null;
}

export function getAgendaDoctorStorageKey(persistKey?: string | null): string | null {
  const clean = (persistKey || '').trim();
  if (!clean) return null;
  return `${AGENDA_DOCTOR_FILTER_STORAGE_PREFIX}${clean}`;
}

export function readPersistedAgendaDoctorFilter(
  storage: StorageLike | null | undefined,
  persistKey?: string | null
): PersistedAgendaDoctorFilter {
  const key = getAgendaDoctorStorageKey(persistKey);
  if (!key || !storage) return { hasSaved: false, value: null };
  try {
    const raw = storage.getItem(key);
    if (raw === null) return { hasSaved: false, value: null };
    const trimmed = raw.trim();
    if (!trimmed) return { hasSaved: false, value: null };
    if (trimmed === AGENDA_DOCTOR_ALL_SENTINEL) {
      return { hasSaved: true, value: null };
    }
    return { hasSaved: true, value: trimmed };
  } catch {
    return { hasSaved: false, value: null };
  }
}

export function writePersistedAgendaDoctorFilter(
  storage: StorageLike | null | undefined,
  persistKey: string | null | undefined,
  doctorName: string | null
): void {
  const key = getAgendaDoctorStorageKey(persistKey);
  if (!key || !storage) return;
  try {
    const clean = (doctorName || '').trim();
    storage.setItem(key, clean ? clean : AGENDA_DOCTOR_ALL_SENTINEL);
  } catch {
    // ignore storage quota/privacy errors
  }
}

export function resolveAgendaDoctorSelection(params: {
  effectiveLockedDoctor: string | null;
  explicitDoctorName?: string | null;
  persisted: PersistedAgendaDoctorFilter;
  defaultDoctor: string | null;
  doctorOptions: Array<{ name: string; visible?: boolean }>;
}): string | null {
  const {
    effectiveLockedDoctor,
    explicitDoctorName,
    persisted,
    defaultDoctor,
    doctorOptions,
  } = params;

  if (effectiveLockedDoctor) {
    return effectiveLockedDoctor;
  }

  const explicitClean = (explicitDoctorName || '').trim();
  if (explicitClean) {
    const matchedExplicit = doctorOptions.find((doc) =>
      matchesDoctorFilter(doc.name, explicitClean)
    );
    return matchedExplicit ? matchedExplicit.name : explicitClean;
  }

  if (persisted.hasSaved) {
    if (persisted.value === null) {
      return null;
    }
    if (doctorOptions.length === 0) {
      return persisted.value;
    }
    const matchedSaved = doctorOptions.find(
      (doc) => doc.visible !== false && matchesDoctorFilter(doc.name, persisted.value!)
    );
    if (matchedSaved) {
      return matchedSaved.name;
    }
    return defaultDoctor;
  }

  return defaultDoctor;
}
