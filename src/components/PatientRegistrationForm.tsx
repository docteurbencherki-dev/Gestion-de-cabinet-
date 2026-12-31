import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Users,
  Phone,
  ArrowRight,
  User,
  Calendar,
  FileText,
  X,
  MapPin,
  Clock,
  Info,
  AlertTriangle,
} from 'lucide-react';
import FormCustomizationModal, { FormCustomization } from './FormCustomizationModal';
import MedicalAndMedicationsPanel from './registration/MedicalAndMedicationsPanel';
import { usePatients } from '../context/PatientsContext';
import {
  mergePendingMedicalInput,
  DiseaseOptionLike,
} from '../lib/patientRegistrationMedical';

interface PatientRegistrationFormProps {
  formData: any;
  setFormData: (val: any) => void;
  handleSave: (
    e: any,
    type?: string,
    overrides?: { medical_alerts?: string; current_medication?: string }
  ) => void;
  handleNameChange: (name: string) => void;
  calculateAge: (ageInput: string) => number | null;
  suggestions: any[];
  showSuggestions: boolean;
  setShowSuggestions: (val: boolean) => void;
  selectPatient: (p: any) => void;
  loading: boolean;
  reasonRef: React.RefObject<HTMLTextAreaElement | null>;
  settings: any;
  t?: any;
  lang?: string;
  onOpenCalendar?: () => void;
  role?: 'doctor' | 'nurse';
  customDiseases?: DiseaseOptionLike[];
}

const INPUT_BASE_CLASS =
  'w-full px-3.5 py-2 rounded-xl border text-[13px] font-semibold text-slate-900 outline-none focus:bg-white focus:ring-2 transition-all shadow-[inset_0_1px_2px_rgba(15,23,42,0.04)] placeholder:font-medium';

const FIELD_THEMES = {
  name: `${INPUT_BASE_CLASS} bg-emerald-50/55 border-emerald-300/90 hover:border-emerald-400 focus:border-emerald-500 focus:ring-emerald-500/20 placeholder:text-emerald-700/45`,
  phone: `${INPUT_BASE_CLASS} bg-sky-50/55 border-sky-300/90 hover:border-sky-400 focus:border-sky-500 focus:ring-sky-500/20 placeholder:text-sky-700/45`,
  address: `${INPUT_BASE_CLASS} bg-indigo-50/50 border-indigo-300/85 hover:border-indigo-400 focus:border-indigo-500 focus:ring-indigo-500/20 placeholder:text-indigo-700/45`,
  age: `${INPUT_BASE_CLASS} bg-amber-50/55 border-amber-300/90 hover:border-amber-400 focus:border-amber-500 focus:ring-amber-500/20 placeholder:text-amber-700/45`,
  regDate: `${INPUT_BASE_CLASS} bg-violet-50/50 border-violet-300/85 hover:border-violet-400 focus:border-violet-500 focus:ring-violet-500/20`,
  info: `${INPUT_BASE_CLASS} bg-teal-50/45 border-teal-300/85 hover:border-teal-400 focus:border-teal-500 focus:ring-teal-500/20 placeholder:text-teal-700/45`,
};

const normalizeSearchText = (value: string): string =>
  String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim();

const levenshteinDistance = (a: string, b: string): number => {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  const curr = new Array<number>(b.length + 1);
  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
  }
  return prev[b.length];
};

const getPatientDisplayName = (patient: any): string =>
  String(
    patient?.full_name || `${patient?.lastName || ''} ${patient?.firstName || ''}`
  ).trim();

const scorePatientSimilarity = (
  normalizedQuery: string,
  queryTokens: string[],
  candidateName: string
): { score: number; isExact: boolean } => {
  const normCandidate = normalizeSearchText(candidateName);
  if (!normCandidate || normalizedQuery.length < 2) {
    return { score: 0, isExact: false };
  }

  const candidateTokens = normCandidate.split(' ').filter(Boolean);
  const sortedQuery = [...queryTokens].sort().join(' ');
  const sortedCandidate = [...candidateTokens].sort().join(' ');

  if (normCandidate === normalizedQuery || (queryTokens.length > 1 && sortedCandidate === sortedQuery)) {
    return { score: 100, isExact: true };
  }
  if (normCandidate.startsWith(normalizedQuery)) {
    return { score: 90, isExact: false };
  }
  if (normCandidate.includes(normalizedQuery)) {
    return { score: 80, isExact: false };
  }

  let matchedTokens = 0;
  let strongTokenMatch = false;

  for (const qt of queryTokens) {
    if (qt.length < 2) continue;
    const tokenHit = candidateTokens.some((ct) => {
      if (ct === qt || ct.startsWith(qt) || (qt.length >= 3 && ct.includes(qt))) {
        strongTokenMatch = true;
        return true;
      }
      if (qt.length >= 4 && ct.length >= 4) {
        const dist = levenshteinDistance(qt, ct);
        const maxDist = qt.length >= 7 ? 2 : 1;
        return dist <= maxDist;
      }
      return false;
    });
    if (tokenHit) matchedTokens += 1;
  }

  const meaningfulTokens = queryTokens.filter((qt) => qt.length >= 2).length;
  if (meaningfulTokens > 0 && matchedTokens === meaningfulTokens) {
    return { score: strongTokenMatch ? 75 : 68, isExact: false };
  }
  if (matchedTokens > 0) {
    return { score: strongTokenMatch ? 60 : 52, isExact: false };
  }

  if (normalizedQuery.length >= 4) {
    const maxLen = Math.max(normalizedQuery.length, normCandidate.length);
    const similarity = 1 - levenshteinDistance(normalizedQuery, normCandidate) / maxLen;
    if (similarity >= 0.65) {
      return { score: Math.round(similarity * 70), isExact: false };
    }
  }

  return { score: 0, isExact: false };
};

const PatientRegistrationForm: React.FC<PatientRegistrationFormProps> = ({
  formData,
  setFormData,
  handleSave,
  handleNameChange,
  calculateAge,
  suggestions = [],
  setShowSuggestions,
  selectPatient,
  loading,
  t,
  lang,
  customDiseases = [],
}) => {
  const { patients: allPatients } = usePatients();
  const [isCustomizingForm, setIsCustomizingForm] = useState(false);
  const [isNameDropdownOpen, setIsNameDropdownOpen] = useState(false);
  const nameFieldWrapperRef = useRef<HTMLDivElement | null>(null);
  const [diseaseDraft, setDiseaseDraft] = useState('');
  const [medicationDraft, setMedicationDraft] = useState('');

  const [customization, setCustomization] = useState<FormCustomization>(() => {
    const defaults: FormCustomization = {
      nameFormat: 'full',
      birthFormat: 'year',
      genderStyle: 'binary',
      hiddenGenders: [],
      showMedicalAlerts: true,
      showMedication: true,
      showGeneralInfo: true,
      showDoctorSelection: false,
      showReason: false,
      showAddress: true,
    };
    const isV2Migrated = localStorage.getItem('patient_form_defaults_v2') === '1';
    const saved = localStorage.getItem('patient_form_customization');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (!isV2Migrated) {
          localStorage.setItem('patient_form_defaults_v2', '1');
        }
        return {
          ...defaults,
          ...parsed,
          nameFormat: 'full',
          birthFormat: parsed.birthFormat || 'year',
          showMedicalAlerts: true,
          showMedication: true,
          showGeneralInfo: true,
          showDoctorSelection: false,
          showReason: false,
          showAddress: true,
        };
      } catch {}
    }
    if (!isV2Migrated) {
      localStorage.setItem('patient_form_defaults_v2', '1');
    }
    return defaults;
  });

  useEffect(() => {
    localStorage.setItem('patient_form_customization', JSON.stringify(customization));
  }, [customization]);

  useEffect(() => {
    const handleOpenCustomization = () => setIsCustomizingForm(true);
    window.addEventListener('open_patient_form_customization', handleOpenCustomization);
    return () =>
      window.removeEventListener('open_patient_form_customization', handleOpenCustomization);
  }, []);

  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'patient_form_customization' && e.newValue) {
        try {
          setCustomization({ ...JSON.parse(e.newValue), nameFormat: 'full' });
        } catch {}
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  // Reset pending medical drafts when the form is cleared after save
  useEffect(() => {
    if (!formData.full_name && !formData.medical_alerts && !formData.current_medication) {
      setDiseaseDraft('');
      setMedicationDraft('');
    }
  }, [formData.full_name, formData.medical_alerts, formData.current_medication]);

  // Close similar-patients dropdown on outside click
  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        nameFieldWrapperRef.current &&
        !nameFieldWrapperRef.current.contains(event.target as Node)
      ) {
        setIsNameDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const similarPatients = useMemo(() => {
    const rawQuery = String(formData.full_name || '').trim();
    const normalizedQuery = normalizeSearchText(rawQuery);
    if (normalizedQuery.length < 2) return [];

    const queryTokens = normalizedQuery.split(' ').filter(Boolean);
    const mergedMap = new Map<
      string,
      { patient: any; score: number; isExact: boolean; displayName: string }
    >();

    const evaluateCandidate = (patient: any, fromServer = false) => {
      if (!patient) return;
      if (formData.id && String(patient.id) === String(formData.id)) return;
      const displayName = getPatientDisplayName(patient);
      if (!displayName) return;

      const { score, isExact } = scorePatientSimilarity(
        normalizedQuery,
        queryTokens,
        displayName
      );
      const finalScore = score > 0 ? score : fromServer ? 45 : 0;
      if (finalScore === 0) return;

      const key =
        patient.id !== undefined && patient.id !== null
          ? `id:${patient.id}`
          : `name:${normalizeSearchText(displayName)}|${String(patient.phone || '').trim()}`;

      const existing = mergedMap.get(key);
      if (!existing || finalScore > existing.score) {
        mergedMap.set(key, { patient, score: finalScore, isExact, displayName });
      }
    };

    for (const p of allPatients || []) evaluateCandidate(p, false);
    for (const p of suggestions || []) evaluateCandidate(p, true);

    return Array.from(mergedMap.values())
      .sort((a, b) => b.score - a.score || a.displayName.localeCompare(b.displayName, 'fr'))
      .slice(0, 8);
  }, [formData.full_name, formData.id, allPatients, suggestions]);

  const shouldShowSimilarDropdown = isNameDropdownOpen && similarPatients.length > 0;

  const [birthInputMode, setBirthInputMode] = useState<'date' | 'age'>(() => {
    return customization.birthFormat === 'year' ? 'age' : 'date';
  });

  useEffect(() => {
    if (customization.birthFormat === 'year') {
      setBirthInputMode('age');
    } else if (customization.birthFormat === 'full') {
      setBirthInputMode('date');
    }
  }, [customization.birthFormat]);

  const submitWithMergedMedical = (e: React.SyntheticEvent) => {
    e.preventDefault();
    const mergedAlerts = mergePendingMedicalInput(formData.medical_alerts || '', diseaseDraft);
    const mergedMedication = mergePendingMedicalInput(
      formData.current_medication || '',
      medicationDraft
    );
    const targetOrientation = formData.orientation || 'dossier';
    const nextData = {
      ...formData,
      medical_alerts: mergedAlerts,
      current_medication: mergedMedication,
      orientation: targetOrientation,
    };
    setFormData(nextData);
    setDiseaseDraft('');
    setMedicationDraft('');
    handleSave(e as any, targetOrientation, {
      medical_alerts: mergedAlerts,
      current_medication: mergedMedication,
    });
  };

  const computedAge = calculateAge(formData.age_input);
  const isManSelected = formData.gender === 'man' || formData.gender === 'Homme';
  const isWomanSelected = formData.gender === 'woman' || formData.gender === 'Femme';

  return (
    <>
      <FormCustomizationModal
        isOpen={isCustomizingForm}
        onClose={() => setIsCustomizingForm(false)}
        config={customization}
        onUpdate={setCustomization}
        lang={lang || 'fr'}
        t={t}
      />

      <form
        onSubmit={submitWithMergedMedical}
        data-testid="new-patient-3d-form"
        className="space-y-3 text-left p-3 sm:p-4 bg-[#e1ebeb] relative w-full min-w-0"
      >
        {/* Grille principale : Identité & Coordonnées (2 cols) + Maladies & Médicaments (1 col) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5 items-stretch">
          {/* Panneau Gauche : Identité & Coordonnées */}
          <div className="lg:col-span-2 flex flex-col">
            <div className="py-1 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3 items-start content-start flex-1">
              {/* Colonne 1 : Nom, Sexe, Âge */}
              <div className="flex flex-col gap-3">
                <div className="space-y-1" ref={nameFieldWrapperRef}>
                  <label
                    htmlFor="patient-full-name-input"
                    className="text-[11px] font-extrabold text-emerald-900 uppercase tracking-wider flex items-center gap-1.5 px-0.5"
                  >
                    <span className="w-5 h-5 rounded-md bg-emerald-100 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                      <Users size={11} strokeWidth={2.5} />
                    </span>
                    <span>Nom et prénom</span>
                    <span className="text-rose-600">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="patient-full-name-input"
                      required
                      type="text"
                      placeholder="Ex : Benali Karim"
                      autoComplete="new-password"
                      autoCorrect="off"
                      autoCapitalize="off"
                      spellCheck={false}
                      data-lpignore="true"
                      aria-autocomplete="list"
                      aria-expanded={shouldShowSimilarDropdown}
                      aria-controls="similar-patients-dropdown"
                      className={`${FIELD_THEMES.name} pr-10`}
                      value={formData.full_name || ''}
                      onFocus={() => {
                        if (String(formData.full_name || '').trim().length >= 2) {
                          setIsNameDropdownOpen(true);
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape' && shouldShowSimilarDropdown) {
                          e.stopPropagation();
                          setIsNameDropdownOpen(false);
                        }
                      }}
                      onChange={(e) => {
                        const val = e.target.value;
                        const parts = val.trim().split(/\s+/);
                        const lName = val ? parts[0] || '' : '';
                        const fName = val ? parts.slice(1).join(' ') || '' : '';
                        setFormData({
                          ...formData,
                          full_name: val,
                          lastName: lName,
                          firstName: fName,
                        });
                        setIsNameDropdownOpen(val.trim().length >= 2);
                        handleNameChange(val);
                      }}
                    />
                    {formData.full_name && (
                      <button
                        type="button"
                        onClick={() => {
                          setFormData({
                            ...formData,
                            id: null,
                            full_name: '',
                            firstName: '',
                            lastName: '',
                          });
                          setIsNameDropdownOpen(false);
                          setShowSuggestions(false);
                          handleNameChange('');
                        }}
                        className="absolute inset-y-0 right-2 flex items-center text-emerald-500 hover:text-rose-600 transition-colors cursor-pointer p-1"
                        aria-label="Effacer le nom complet"
                        title="Effacer le nom complet"
                      >
                        <X size={14} />
                      </button>
                    )}

                    {shouldShowSimilarDropdown && (
                      <div
                        id="similar-patients-dropdown"
                        role="listbox"
                        aria-label="Patients similaires déjà enregistrés"
                        className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-white border border-amber-200 rounded-xl shadow-[0_16px_32px_-8px_rgba(15,23,42,0.18)] overflow-hidden"
                      >
                        <div className="bg-amber-50/95 border-b border-amber-100 px-3 py-2 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <AlertTriangle
                              size={13}
                              className="text-amber-600 shrink-0"
                              aria-hidden="true"
                            />
                            <span className="text-[11px] font-bold text-amber-900 truncate">
                              Patients similaires déjà enregistrés ({similarPatients.length})
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setIsNameDropdownOpen(false)}
                            className="p-0.5 rounded-md text-amber-700/70 hover:text-amber-900 hover:bg-amber-100 transition-colors cursor-pointer shrink-0"
                            aria-label="Fermer la liste"
                            title="Fermer"
                          >
                            <X size={13} />
                          </button>
                        </div>

                        <div className="max-h-60 overflow-y-auto divide-y divide-slate-100">
                          {similarPatients.map(({ patient, isExact, displayName }) => {
                            const rawGender = String(patient.gender || '').toLowerCase();
                            const isFemale =
                              rawGender.includes('woman') ||
                              rawGender.includes('femme') ||
                              rawGender.includes('female') ||
                              rawGender === 'f';
                            const rawAge = patient.age || patient.age_input;
                            const computedPatientAge = rawAge
                              ? calculateAge(String(rawAge))
                              : null;
                            const initial = displayName.charAt(0).toUpperCase() || '?';

                            return (
                              <button
                                key={patient.id ?? `${displayName}-${patient.phone || ''}`}
                                type="button"
                                role="option"
                                aria-selected={false}
                                onMouseDown={(e) => {
                                  e.preventDefault();
                                  setIsNameDropdownOpen(false);
                                  setShowSuggestions(false);
                                  selectPatient(patient);
                                }}
                                className={`w-full px-3 py-2.5 text-left flex items-center gap-2.5 transition-colors cursor-pointer ${
                                  isExact
                                    ? 'bg-rose-50/50 hover:bg-rose-50'
                                    : 'hover:bg-emerald-50/70'
                                }`}
                              >
                                <span
                                  className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-extrabold shrink-0 ${
                                    isFemale
                                      ? 'bg-rose-100 text-rose-700'
                                      : 'bg-sky-100 text-sky-700'
                                  }`}
                                  aria-hidden="true"
                                >
                                  {initial}
                                </span>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5 min-w-0">
                                    <span className="text-[13px] font-bold text-slate-900 truncate">
                                      {displayName}
                                    </span>
                                    {isExact && (
                                      <span className="text-[9.5px] font-extrabold uppercase tracking-wide px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 shrink-0">
                                        Déjà enregistré
                                      </span>
                                    )}
                                  </div>
                                  {(computedPatientAge && computedPatientAge > 0) ||
                                  patient.phone ? (
                                    <div className="flex items-center gap-2.5 text-[11px] text-slate-500 mt-0.5">
                                      {computedPatientAge && computedPatientAge > 0 && (
                                        <span className="tabular-nums">
                                          {computedPatientAge} ans
                                        </span>
                                      )}
                                      {patient.phone && (
                                        <span className="inline-flex items-center gap-1 tabular-nums">
                                          <Phone size={10} aria-hidden="true" />
                                          {patient.phone}
                                        </span>
                                      )}
                                    </div>
                                  ) : null}
                                </div>
                                <span className="text-[11px] font-bold text-emerald-700 shrink-0">
                                  Ouvrir
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Sexe */}
                <div className="space-y-1">
                  <span className="text-[11px] font-extrabold text-slate-800 uppercase tracking-wider flex items-center gap-1.5 px-0.5">
                    <span className="w-5 h-5 rounded-md bg-fuchsia-100 border border-fuchsia-200 text-fuchsia-700 flex items-center justify-center shrink-0">
                      <User size={11} strokeWidth={2.5} />
                    </span>
                    <span>Sexe</span>
                    <span className="text-rose-600">*</span>
                  </span>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      aria-pressed={isManSelected}
                      onClick={() => setFormData({ ...formData, gender: 'man' })}
                      className={`flex items-center justify-center gap-2 py-2 rounded-xl border transition-all cursor-pointer whitespace-nowrap ${
                        isManSelected
                          ? 'bg-blue-600 border-blue-700 border-b-[3px] text-white font-bold shadow-sm'
                          : 'bg-blue-50/80 border-blue-200/90 text-blue-900 hover:bg-blue-100 hover:border-blue-300 font-semibold'
                      }`}
                    >
                      <span className="text-sm" aria-hidden="true">👨</span>
                      <span className="text-[11px] font-extrabold uppercase tracking-wider">Homme</span>
                    </button>
                    <button
                      type="button"
                      aria-pressed={isWomanSelected}
                      onClick={() => setFormData({ ...formData, gender: 'woman' })}
                      className={`flex items-center justify-center gap-2 py-2 rounded-xl border transition-all cursor-pointer whitespace-nowrap ${
                        isWomanSelected
                          ? 'bg-pink-600 border-pink-700 border-b-[3px] text-white font-bold shadow-sm'
                          : 'bg-pink-50/80 border-pink-200/90 text-pink-900 hover:bg-pink-100 hover:border-pink-300 font-semibold'
                      }`}
                    >
                      <span className="text-sm" aria-hidden="true">👩</span>
                      <span className="text-[11px] font-extrabold uppercase tracking-wider">Femme</span>
                    </button>
                  </div>
                </div>

                {/* Âge / Date de naissance */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between px-0.5">
                    <label
                      htmlFor="patient-age-input"
                      className="text-[11px] font-extrabold text-amber-900 uppercase tracking-wider flex items-center gap-1.5"
                    >
                      <span className="w-5 h-5 rounded-md bg-amber-100 border border-amber-200 text-amber-700 flex items-center justify-center shrink-0">
                        {birthInputMode === 'date' ? (
                          <Calendar size={11} strokeWidth={2.5} />
                        ) : (
                          <Clock size={11} strokeWidth={2.5} />
                        )}
                      </span>
                      <span>{birthInputMode === 'date' ? 'Date de naissance' : 'Âge'}</span>
                      <span className="text-rose-600">*</span>
                    </label>
                    {computedAge !== null && computedAge > 0 && (
                      <span className="text-[11px] font-extrabold text-amber-800 bg-amber-100 border border-amber-200 px-2 py-0.5 rounded-md tabular-nums">
                        {computedAge} ans
                      </span>
                    )}
                  </div>

                  <div className="relative flex items-center">
                    {birthInputMode === 'date' ? (
                      <input
                        id="patient-age-input"
                        type="date"
                        autoComplete="new-password"
                        className={`${FIELD_THEMES.age} tabular-nums pr-36 xl:pr-44 [&::-webkit-calendar-picker-indicator]:opacity-0`}
                        value={formData.full_birth_date || ''}
                        onChange={(e) => {
                          const date = e.target.value;
                          const year = date ? date.split('-')[0] : '';
                          setFormData({ ...formData, full_birth_date: date, age_input: year });
                        }}
                      />
                    ) : (
                      <input
                        id="patient-age-input"
                        type="number"
                        min="0"
                        max="130"
                        placeholder="Ex : 35"
                        autoComplete="new-password"
                        className={`${FIELD_THEMES.age} tabular-nums pr-36 xl:pr-44`}
                        value={formData.age_input || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          const num = parseInt(val);
                          const currentYear = new Date().getFullYear();
                          let fullDate = formData.full_birth_date;
                          if (!isNaN(num) && num >= 0 && num <= 130) {
                            const year = currentYear - num;
                            fullDate = `${year}-01-01`;
                          } else if (!isNaN(num) && num > 1900 && num <= currentYear) {
                            fullDate = `${num}-01-01`;
                          }
                          setFormData({
                            ...formData,
                            age_input: val,
                            full_birth_date: fullDate,
                          });
                        }}
                      />
                    )}

                    {/* Sélecteur Âge / Date de naissance */}
                    <div className="absolute right-1.5 inset-y-1.5 flex items-center gap-0.5 p-0.5 bg-amber-100/90 rounded-lg border border-amber-200 z-10">
                      <button
                        type="button"
                        onClick={() => {
                          setBirthInputMode('age');
                          setCustomization((prev) => ({ ...prev, birthFormat: 'year' }));
                          const val = parseInt(formData.age_input);
                          if (val && val > 1900) {
                            const age = calculateAge(formData.age_input);
                            if (age) setFormData({ ...formData, age_input: age.toString() });
                          }
                        }}
                        className={`flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap ${
                          birthInputMode === 'age'
                            ? 'bg-amber-600 text-white shadow-xs'
                            : 'text-amber-900 hover:bg-amber-200/60'
                        }`}
                      >
                        <Clock size={11} />
                        <span>Âge</span>
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          if (birthInputMode === 'date') {
                            const input = e.currentTarget
                              .closest('.relative')
                              ?.querySelector('input[type="date"]') as HTMLInputElement;
                            input?.showPicker?.();
                          } else {
                            setBirthInputMode('date');
                            setCustomization((prev) => ({ ...prev, birthFormat: 'full' }));
                            const val = parseInt(formData.age_input);
                            if (val && val <= 130 && !formData.full_birth_date) {
                              const yr = new Date().getFullYear() - val;
                              setFormData({
                                ...formData,
                                full_birth_date: `${yr}-01-01`,
                                age_input: yr.toString(),
                              });
                            }
                          }
                        }}
                        className={`flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap ${
                          birthInputMode === 'date'
                            ? 'bg-amber-600 text-white shadow-xs'
                            : 'text-amber-900 hover:bg-amber-200/60'
                        }`}
                      >
                        <Calendar size={11} />
                        <span className="hidden xl:inline">Date naiss.</span>
                        <span className="xl:hidden">Date</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Colonne 2 : Téléphone, Adresse, Date d'inscription */}
              <div className="flex flex-col gap-3">
                <div className="space-y-1">
                  <label
                    htmlFor="patient-phone-input"
                    className="text-[11px] font-extrabold text-sky-900 uppercase tracking-wider flex items-center gap-1.5 px-0.5"
                  >
                    <span className="w-5 h-5 rounded-md bg-sky-100 border border-sky-200 text-sky-700 flex items-center justify-center shrink-0">
                      <Phone size={11} strokeWidth={2.5} />
                    </span>
                    <span>Téléphone</span>
                  </label>
                  <input
                    id="patient-phone-input"
                    type="tel"
                    placeholder="Ex : 0550 12 34 56"
                    autoComplete="new-password"
                    autoCorrect="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    data-lpignore="true"
                    className={`${FIELD_THEMES.phone} tabular-nums`}
                    value={formData.phone || ''}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="patient-address-input"
                    className="text-[11px] font-extrabold text-indigo-900 uppercase tracking-wider flex items-center gap-1.5 px-0.5"
                  >
                    <span className="w-5 h-5 rounded-md bg-indigo-100 border border-indigo-200 text-indigo-700 flex items-center justify-center shrink-0">
                      <MapPin size={11} strokeWidth={2.5} />
                    </span>
                    <span>Adresse</span>
                  </label>
                  <input
                    id="patient-address-input"
                    type="text"
                    dir="ltr"
                    placeholder="Quartier, ville..."
                    autoComplete="new-password"
                    autoCorrect="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    data-lpignore="true"
                    className={FIELD_THEMES.address}
                    value={formData.address || ''}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="patient-registration-date-input"
                    className="text-[11px] font-extrabold text-violet-900 uppercase tracking-wider flex items-center gap-1.5 px-0.5"
                  >
                    <span className="w-5 h-5 rounded-md bg-violet-100 border border-violet-200 text-violet-700 flex items-center justify-center shrink-0">
                      <Calendar size={11} strokeWidth={2.5} />
                    </span>
                    <span>Date d'inscription</span>
                  </label>
                  <input
                    id="patient-registration-date-input"
                    type="date"
                    autoComplete="new-password"
                    className={`${FIELD_THEMES.regDate} tabular-nums`}
                    value={formData.registration_date || ''}
                    onChange={(e) =>
                      setFormData({ ...formData, registration_date: e.target.value })
                    }
                  />
                </div>
              </div>

              {/* Informations générales (pleine largeur sous les deux colonnes) */}
              <div className="sm:col-span-2 space-y-1 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between px-0.5">
                  <label
                    htmlFor="patient-general-info-input"
                    className="text-[11px] font-extrabold text-teal-900 uppercase tracking-wider flex items-center gap-1.5"
                  >
                    <span className="w-5 h-5 rounded-md bg-teal-100 border border-teal-200 text-teal-700 flex items-center justify-center shrink-0">
                      <Info size={11} strokeWidth={2.5} />
                    </span>
                    <span>Informations générales</span>
                  </label>
                  {formData.general_info && (
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, general_info: '' })}
                      className="text-[11px] font-bold text-slate-500 hover:text-rose-600 transition-colors cursor-pointer"
                    >
                      Effacer
                    </button>
                  )}
                </div>
                <textarea
                  id="patient-general-info-input"
                  rows={2}
                  dir="ltr"
                  placeholder="Remarques, observations ou informations complémentaires..."
                  autoComplete="off"
                  className={`${FIELD_THEMES.info} min-h-[72px] resize-y`}
                  value={formData.general_info || ''}
                  onChange={(e) =>
                    setFormData({ ...formData, general_info: e.target.value })
                  }
                />
              </div>
            </div>
          </div>

          {/* Panneau Droit : Maladies et médicaments */}
          <div className="lg:col-span-1">
            <MedicalAndMedicationsPanel
              medicalAlertsValue={
                Array.isArray(formData.medical_alerts)
                  ? formData.medical_alerts.join(', ')
                  : formData.medical_alerts || ''
              }
              currentMedicationValue={formData.current_medication || ''}
              diseaseDraft={diseaseDraft}
              medicationDraft={medicationDraft}
              onDiseaseDraftChange={setDiseaseDraft}
              onMedicationDraftChange={setMedicationDraft}
              onMedicalAlertsChange={(nextVal) =>
                setFormData({ ...formData, medical_alerts: nextVal })
              }
              onCurrentMedicationChange={(nextVal) =>
                setFormData({ ...formData, current_medication: nextVal })
              }
              customDiseases={customDiseases}
            />
          </div>
        </div>

        {/* Barre d'action inférieure */}
        <div className="px-3.5 py-2.5 rounded-2xl bg-white border border-slate-200/90 border-b-[3px] border-b-slate-300/80 shadow-[0_6px_16px_-10px_rgba(15,23,42,0.12)] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="w-full sm:max-w-sm">
            <button
              type="button"
              disabled={loading}
              onClick={(e) => {
                e.preventDefault();
                const form = (e.currentTarget as HTMLElement).closest('form');
                if (form && !form.checkValidity()) {
                  form.reportValidity();
                  return;
                }
                submitWithMergedMedical(e);
              }}
              className="px-4 py-2.5 rounded-xl border border-blue-700 border-b-[3px] border-b-blue-800 bg-gradient-to-b from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white transition-all cursor-pointer flex items-center justify-between gap-3 select-none text-left w-full disabled:opacity-60 disabled:cursor-not-allowed group/btn whitespace-nowrap shadow-sm active:translate-y-[1px]"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-white/20 flex items-center justify-center shrink-0">
                  <FileText size={15} className="text-white" />
                </div>
                <span className="text-[12.5px] font-extrabold uppercase tracking-wide truncate text-white">
                  Enregistrer et ouvrir le dossier
                </span>
              </div>
              <ArrowRight size={16} className="text-white shrink-0 group-hover/btn:translate-x-0.5 rtl:group-hover/btn:-translate-x-0.5 rtl:rotate-180 transition-transform" strokeWidth={2.5} />
            </button>
          </div>
          <p dir="ltr" className="text-[11px] font-semibold text-slate-500 px-1">
            Les champs marqués <span className="text-rose-600 font-bold">*</span> sont obligatoires.
          </p>
        </div>
      </form>
    </>
  );
};

export default PatientRegistrationForm;
