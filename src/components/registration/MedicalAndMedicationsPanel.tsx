import React, { useMemo } from 'react';
import { Pill, Plus, X, Check } from 'lucide-react';
import { COMMON_DISEASES } from '../../constants';
import {
  addMedicalEntry,
  removeMedicalEntry,
  toggleDiseaseEntry,
  isDiseaseSelected,
  filterVisibleDiseases,
  getDiseaseFrenchLabel,
  parseCommaSeparatedMedicalList,
  DiseaseOptionLike,
} from '../../lib/patientRegistrationMedical';

interface MedicalAndMedicationsPanelProps {
  medicalAlertsValue: string;
  currentMedicationValue: string;
  diseaseDraft: string;
  medicationDraft: string;
  onDiseaseDraftChange: (value: string) => void;
  onMedicationDraftChange: (value: string) => void;
  onMedicalAlertsChange: (nextValue: string) => void;
  onCurrentMedicationChange: (nextValue: string) => void;
  customDiseases?: DiseaseOptionLike[];
}

export const MedicalAndMedicationsPanel: React.FC<MedicalAndMedicationsPanelProps> = ({
  medicalAlertsValue,
  currentMedicationValue,
  diseaseDraft,
  medicationDraft,
  onDiseaseDraftChange,
  onMedicationDraftChange,
  onMedicalAlertsChange,
  onCurrentMedicationChange,
  customDiseases = [],
}) => {
  const sourceDiseases = useMemo<DiseaseOptionLike[]>(() => {
    return customDiseases && customDiseases.length > 0 ? customDiseases : COMMON_DISEASES;
  }, [customDiseases]);

  const visibleDiseases = useMemo(
    () => filterVisibleDiseases(sourceDiseases, diseaseDraft),
    [sourceDiseases, diseaseDraft]
  );

  const selectedDiseases = useMemo(
    () => parseCommaSeparatedMedicalList(medicalAlertsValue),
    [medicalAlertsValue]
  );

  const selectedMedications = useMemo(
    () => parseCommaSeparatedMedicalList(currentMedicationValue),
    [currentMedicationValue]
  );

  // Only show the extra removable tag strip for custom diseases not in the quick grid
  const customSelectedDiseases = useMemo(() => {
    return selectedDiseases.filter(
      (label) => !sourceDiseases.some((d) => isDiseaseSelected(label, d))
    );
  }, [selectedDiseases, sourceDiseases]);

  const handleAddDisease = () => {
    const trimmed = diseaseDraft.trim();
    if (!trimmed) return;
    onMedicalAlertsChange(addMedicalEntry(medicalAlertsValue, trimmed));
    onDiseaseDraftChange('');
  };

  const handleAddMedication = () => {
    const trimmed = medicationDraft.trim();
    if (!trimmed) return;
    onCurrentMedicationChange(addMedicalEntry(currentMedicationValue, trimmed));
    onMedicationDraftChange('');
  };

  return (
    <div
      data-testid="medical-medications-panel"
      className="relative flex flex-col gap-3 h-full"
    >
      {/* Section 1 : Maladies / Antécédents */}
      <section className="flex flex-col gap-2 py-1">
        <div className="flex items-center justify-between gap-2 px-0.5">
          <label
            htmlFor="patient-maladies-input"
            className="flex items-center min-w-0 cursor-pointer"
          >
            <span className="text-[12.5px] font-extrabold text-rose-950 uppercase tracking-wide whitespace-nowrap">
              Maladies
            </span>
          </label>
          <div className="flex items-center gap-2 shrink-0">
            {selectedDiseases.length > 0 && (
              <>
                <span className="text-[10px] font-extrabold text-rose-700 bg-rose-100 border border-rose-200 px-2 py-0.5 rounded-full tabular-nums">
                  {selectedDiseases.length}
                </span>
                <button
                  type="button"
                  onClick={() => onMedicalAlertsChange('')}
                  className="text-[10.5px] font-bold text-rose-600 hover:text-rose-800 transition-colors cursor-pointer"
                >
                  Effacer
                </button>
              </>
            )}
          </div>
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center gap-2">
            <input
              id="patient-maladies-input"
              type="text"
              autoComplete="off"
              spellCheck={false}
              dir="ltr"
              placeholder="Saisir ou filtrer une maladie..."
              value={diseaseDraft}
              onChange={(e) => onDiseaseDraftChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddDisease();
                }
              }}
              className="flex-1 min-w-0 px-3 py-2 bg-rose-50/55 border border-rose-300/90 rounded-xl text-xs font-semibold text-slate-900 placeholder:text-rose-700/45 placeholder:font-medium outline-none hover:border-rose-400 focus:bg-white focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 transition-all shadow-[inset_0_1px_2px_rgba(225,29,72,0.04)]"
            />
            <button
              type="button"
              onClick={handleAddDisease}
              aria-label="Ajouter une maladie"
              title="Ajouter la maladie"
              className="w-9 h-9 rounded-xl bg-rose-600 hover:bg-rose-700 border-b-[3px] border-b-rose-800 text-white flex items-center justify-center shrink-0 transition-all cursor-pointer shadow-sm active:translate-y-[1px]"
            >
              <Plus size={16} strokeWidth={2.5} />
            </button>
          </div>

          {/* Maladies personnalisées saisies manuellement */}
          {customSelectedDiseases.length > 0 && (
            <div className="flex flex-wrap gap-1.5" data-testid="selected-diseases-list">
              {customSelectedDiseases.map((diseaseLabel) => (
                <button
                  key={diseaseLabel}
                  type="button"
                  onClick={() => onMedicalAlertsChange(removeMedicalEntry(medicalAlertsValue, diseaseLabel))}
                  aria-label={`Retirer ${diseaseLabel}`}
                  title={`Retirer ${diseaseLabel}`}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold border border-rose-700 transition-colors cursor-pointer shadow-xs"
                >
                  <span>{diseaseLabel}</span>
                  <X size={11} strokeWidth={2.5} />
                </button>
              ))}
            </div>
          )}

          {/* Sélection rapide des maladies fréquentes */}
          <div className="flex flex-wrap gap-1.5">
            {visibleDiseases.map((disease, idx) => {
              const label = getDiseaseFrenchLabel(disease);
              const active = isDiseaseSelected(medicalAlertsValue, disease);
              return (
                <button
                  key={disease.id || `${label}-${idx}`}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onMedicalAlertsChange(toggleDiseaseEntry(medicalAlertsValue, disease))}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-rose-600 text-white border-rose-700 shadow-xs'
                      : 'bg-rose-50/65 text-rose-900 border-rose-200 hover:bg-rose-100 hover:border-rose-300'
                  }`}
                >
                  {active && <Check size={11} strokeWidth={3} className="text-white shrink-0" />}
                  <span>{label}</span>
                </button>
              );
            })}
            {visibleDiseases.length === 0 && diseaseDraft.trim() && (
              <span className="text-[11px] font-medium text-rose-700/80 py-1">
                Appuyez sur Entrée ou + pour ajouter « {diseaseDraft.trim()} ».
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Section 2 : Médicaments en cours */}
      <section className="flex flex-col gap-2 py-1">
        <div className="flex items-center justify-between gap-2 px-0.5">
          <label
            htmlFor="patient-medicaments-input"
            className="flex items-center min-w-0 cursor-pointer"
          >
            <span className="text-[12.5px] font-extrabold text-sky-950 uppercase tracking-wide whitespace-nowrap">
              Médicaments
            </span>
          </label>
          <div className="flex items-center gap-2 shrink-0">
            {selectedMedications.length > 0 && (
              <>
                <span className="text-[10px] font-extrabold text-sky-700 bg-sky-100 border border-sky-200 px-2 py-0.5 rounded-full tabular-nums">
                  {selectedMedications.length}
                </span>
                <button
                  type="button"
                  onClick={() => onCurrentMedicationChange('')}
                  className="text-[10.5px] font-bold text-sky-700 hover:text-sky-900 transition-colors cursor-pointer"
                >
                  Effacer
                </button>
              </>
            )}
          </div>
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center gap-2">
            <input
              id="patient-medicaments-input"
              type="text"
              autoComplete="off"
              spellCheck={false}
              dir="ltr"
              placeholder="Ex : Metformine, Kardégic..."
              value={medicationDraft}
              onChange={(e) => onMedicationDraftChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddMedication();
                }
              }}
              className="flex-1 min-w-0 px-3 py-2 bg-sky-50/55 border border-sky-300/90 rounded-xl text-xs font-semibold text-slate-900 placeholder:text-sky-700/45 placeholder:font-medium outline-none hover:border-sky-400 focus:bg-white focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 transition-all shadow-[inset_0_1px_2px_rgba(2,132,199,0.04)]"
            />
            <button
              type="button"
              onClick={handleAddMedication}
              aria-label="Ajouter un médicament"
              title="Ajouter le médicament"
              className="w-9 h-9 rounded-xl bg-sky-600 hover:bg-sky-700 border-b-[3px] border-b-sky-800 text-white flex items-center justify-center shrink-0 transition-all cursor-pointer shadow-sm active:translate-y-[1px]"
            >
              <Plus size={16} strokeWidth={2.5} />
            </button>
          </div>

          {selectedMedications.length > 0 ? (
            <div className="flex flex-wrap gap-1.5" data-testid="selected-medications-list">
              {selectedMedications.map((med) => (
                <button
                  key={med}
                  type="button"
                  onClick={() => onCurrentMedicationChange(removeMedicalEntry(currentMedicationValue, med))}
                  aria-label={`Retirer ${med}`}
                  title={`Retirer ${med}`}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-bold border border-sky-700 transition-colors cursor-pointer shadow-xs"
                >
                  <Pill size={11} className="text-sky-100 shrink-0" />
                  <span>{med}</span>
                  <X size={11} strokeWidth={2.5} />
                </button>
              ))}
            </div>
          ) : (
            <p dir="ltr" className="text-[11px] font-medium text-sky-700/65 bg-sky-50/50 border border-dashed border-sky-200 rounded-xl px-3 py-2 text-center">
              Aucun médicament renseigné.
            </p>
          )}
        </div>
      </section>
    </div>
  );
};

export default MedicalAndMedicationsPanel;
