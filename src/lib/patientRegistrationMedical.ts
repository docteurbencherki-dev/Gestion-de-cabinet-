export function normalizeMedicalToken(value: string): string {
  return (value || '')
    .toString()
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function parseCommaSeparatedMedicalList(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw
      .map((item) => (item ?? '').toString().trim())
      .filter((item) => item.length > 0);
  }
  if (typeof raw !== 'string') return [];
  return raw
    .split(/[,;\n]+/)
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

export function serializeMedicalList(items: string[]): string {
  return items
    .map((item) => item.trim())
    .filter((item) => item.length > 0)
    .join(', ');
}

export function addMedicalEntry(raw: unknown, entry: string): string {
  const cleaned = (entry || '').trim().replace(/^[,;\s]+|[,;\s]+$/g, '');
  if (!cleaned) return serializeMedicalList(parseCommaSeparatedMedicalList(raw));

  const current = parseCommaSeparatedMedicalList(raw);
  const candidates = parseCommaSeparatedMedicalList(cleaned);
  const seen = new Set(current.map(normalizeMedicalToken));
  const next = [...current];

  for (const candidate of candidates) {
    const key = normalizeMedicalToken(candidate);
    if (key && !seen.has(key)) {
      seen.add(key);
      next.push(candidate);
    }
  }
  return serializeMedicalList(next);
}

export function removeMedicalEntry(raw: unknown, target: string): string {
  const targetKey = normalizeMedicalToken(target);
  const current = parseCommaSeparatedMedicalList(raw);
  return serializeMedicalList(
    current.filter((item) => normalizeMedicalToken(item) !== targetKey)
  );
}

export interface DiseaseOptionLike {
  id?: string;
  fr?: string;
  ar?: string;
  en?: string;
  hidden?: boolean;
}

export function getDiseaseFrenchLabel(disease: DiseaseOptionLike): string {
  return (disease?.fr || disease?.en || disease?.ar || '').trim();
}

export function isDiseaseSelected(raw: unknown, disease: DiseaseOptionLike): boolean {
  const current = parseCommaSeparatedMedicalList(raw);
  const currentKeys = new Set(current.map(normalizeMedicalToken));
  const variants = [disease.fr, disease.ar, disease.en]
    .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
    .map(normalizeMedicalToken);
  return variants.some((v) => currentKeys.has(v));
}

export function toggleDiseaseEntry(raw: unknown, disease: DiseaseOptionLike): string {
  const label = getDiseaseFrenchLabel(disease);
  if (!label) return serializeMedicalList(parseCommaSeparatedMedicalList(raw));

  const current = parseCommaSeparatedMedicalList(raw);
  const variants = new Set(
    [label, disease.fr, disease.ar, disease.en]
      .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
      .map(normalizeMedicalToken)
  );

  if (current.some((item) => variants.has(normalizeMedicalToken(item)))) {
    return serializeMedicalList(
      current.filter((item) => !variants.has(normalizeMedicalToken(item)))
    );
  }
  return serializeMedicalList([...current, label]);
}

export function filterVisibleDiseases<T extends DiseaseOptionLike>(
  diseases: T[],
  query = ''
): T[] {
  const q = normalizeMedicalToken(query);
  return diseases.filter((d) => {
    if (d.hidden) return false;
    const label = getDiseaseFrenchLabel(d);
    if (!label) return false;
    if (!q) return true;
    return (
      normalizeMedicalToken(label).includes(q) ||
      normalizeMedicalToken(d.ar || '').includes(q) ||
      normalizeMedicalToken(d.en || '').includes(q)
    );
  });
}

export function mergePendingMedicalInput(raw: unknown, pendingInput: string): string {
  if (!(pendingInput || '').trim()) {
    return serializeMedicalList(parseCommaSeparatedMedicalList(raw));
  }
  return addMedicalEntry(raw, pendingInput);
}
