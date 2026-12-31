import React, { useMemo, useState } from 'react';
import {
  Palette,
  Plus,
  Trash2,
  RotateCcw,
  Check,
  Tags,
  Layers,
  Pencil,
  User,
} from 'lucide-react';
import ConfirmDialog from './ui/ConfirmDialog';
import {
  DEFAULT_MOTIF_OPTIONS,
  DEFAULT_MOTIF_RING_COLORS,
  DEFAULT_MOTIF_SPECIALTIES,
  MotifOptionItem,
  MotifRingColors,
  MotifSpecialtyItem,
  getConfiguredMotifOptions,
  getConfiguredMotifSpecialties,
  getReadableContrastText,
  normalizeMotifText,
} from '../context/SettingsContext';

interface MotifSettingsPanelProps {
  settings: any;
  onSave: (newSettings: any, toastMessage?: string) => void;
}

const SPECIALTY_COLOR_PRESETS = [
  '#6b7280',
  '#3b82f6',
  '#ef4444',
  '#10b981',
  '#eab308',
  '#000000',
  '#f97316',
  '#8b5cf6',
  '#ec4899',
  '#0e7490',
  '#14b8a6',
  '#6366f1',
  '#84cc16',
  '#b45309',
  '#be123c',
  '#0284c7',
];

const normalizeHex = (color?: string) => (color || '').trim().toLowerCase();

const CORE_RING_KEYS = new Set<keyof MotifRingColors>([
  'extraction',
  'soin',
  'parodontologie',
  'orthodontie',
  'protheseImplant',
  'visite',
]);

export default function MotifSettingsPanel({ settings, onSave }: MotifSettingsPanelProps) {
  const specialties = useMemo(() => getConfiguredMotifSpecialties(settings), [settings]);
  const motifOptions = useMemo(() => getConfiguredMotifOptions(settings), [settings]);

  const [newSpecialtyLabel, setNewSpecialtyLabel] = useState('');
  const [newSpecialtyColor, setNewSpecialtyColor] = useState(
    () => SPECIALTY_COLOR_PRESETS[0]
  );

  const effectiveNewSpecialtyColor = newSpecialtyColor || SPECIALTY_COLOR_PRESETS[0];

  const [newMotifLabel, setNewMotifLabel] = useState('');
  const [newMotifSpecialtyId, setNewMotifSpecialtyId] = useState<string>(
    () => specialties[0]?.id || 'visite'
  );

  const [editingSpecialtyId, setEditingSpecialtyId] = useState<string | null>(null);
  const [editingSpecialtyLabel, setEditingSpecialtyLabel] = useState('');

  const [editingMotifId, setEditingMotifId] = useState<string | null>(null);
  const [editingMotifLabel, setEditingMotifLabel] = useState('');

  const [openColorPickerId, setOpenColorPickerId] = useState<string | null>(null);

  const [pendingDelete, setPendingDelete] = useState<{
    type: 'motif' | 'specialty';
    id: string;
    label: string;
  } | null>(null);

  React.useEffect(() => {
    if (!openColorPickerId) return;
    const handleOutsideClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest('[data-specialty-color-picker="true"]')) return;
      setOpenColorPickerId(null);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [openColorPickerId]);

  const specialtyMap = useMemo(
    () => new Map(specialties.map((s) => [s.id, s])),
    [specialties]
  );

  const effectiveNewMotifSpecialtyId = specialtyMap.has(newMotifSpecialtyId)
    ? newMotifSpecialtyId
    : specialties[0]?.id || 'visite';

  const persistMotifConfig = (
    nextSpecialties: MotifSpecialtyItem[],
    nextOptions: MotifOptionItem[],
    toastMessage?: string
  ) => {
    const existingRingColors: MotifRingColors = {
      ...DEFAULT_MOTIF_RING_COLORS,
      ...(settings?.interfaceConfig?.waitingRoom?.motifRingColors || {}),
    };
    const nextRingColors: MotifRingColors = { ...existingRingColors };
    nextSpecialties.forEach((spec) => {
      if (CORE_RING_KEYS.has(spec.id as keyof MotifRingColors)) {
        nextRingColors[spec.id as keyof MotifRingColors] = spec.color;
      }
    });

    const nextSettings = {
      ...settings,
      interfaceConfig: {
        ...(settings?.interfaceConfig || {}),
        waitingRoom: {
          ...(settings?.interfaceConfig?.waitingRoom || {}),
          motifRingColors: nextRingColors,
          motifSpecialties: nextSpecialties,
          motifOptions: nextOptions,
        },
      },
    };
    onSave(nextSettings, toastMessage);
  };

  const handleSpecialtyColorChange = (specialtyId: string, color: string) => {
    const nextSpecialties = specialties.map((s) =>
      s.id === specialtyId ? { ...s, color } : s
    );
    persistMotifConfig(nextSpecialties, motifOptions, 'Couleur de spécialité mise à jour');
  };

  const handleSaveSpecialtyLabel = (specialtyId: string) => {
    const clean = editingSpecialtyLabel.trim();
    if (!clean) {
      setEditingSpecialtyId(null);
      return;
    }
    const nextSpecialties = specialties.map((s) =>
      s.id === specialtyId ? { ...s, label: clean } : s
    );
    persistMotifConfig(nextSpecialties, motifOptions, 'Spécialité mise à jour');
    setEditingSpecialtyId(null);
  };

  const handleAddSpecialty = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newSpecialtyLabel.trim();
    if (!clean || !effectiveNewSpecialtyColor) return;
    const duplicate = specialties.some(
      (s) => normalizeMotifText(s.label) === normalizeMotifText(clean)
    );
    if (duplicate) return;

    const id = `spec-${Date.now()}`;
    const nextSpecialties: MotifSpecialtyItem[] = [
      ...specialties,
      { id, label: clean, color: effectiveNewSpecialtyColor },
    ];
    persistMotifConfig(nextSpecialties, motifOptions, 'Spécialité ajoutée');
    setNewSpecialtyLabel('');
    setNewMotifSpecialtyId(id);
  };

  const handleDeleteSpecialty = (specialtyId: string) => {
    if (specialties.length <= 1) return;
    const nextSpecialties = specialties.filter((s) => s.id !== specialtyId);
    const fallbackId = nextSpecialties[0].id;
    const nextOptions = motifOptions.map((opt) =>
      opt.specialtyId === specialtyId ? { ...opt, specialtyId: fallbackId } : opt
    );
    persistMotifConfig(nextSpecialties, nextOptions, 'Spécialité supprimée');
  };

  const handleAddMotif = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newMotifLabel.trim();
    if (!clean) return;
    const duplicate = motifOptions.some(
      (o) => normalizeMotifText(o.label) === normalizeMotifText(clean)
    );
    if (duplicate) return;

    const nextOptions: MotifOptionItem[] = [
      ...motifOptions,
      {
        id: `motif-${Date.now()}`,
        label: clean,
        specialtyId: effectiveNewMotifSpecialtyId,
      },
    ];
    persistMotifConfig(specialties, nextOptions, 'Motif de consultation ajouté');
    setNewMotifLabel('');
  };

  const handleSaveMotifLabel = (motifId: string) => {
    const clean = editingMotifLabel.trim();
    if (!clean) {
      setEditingMotifId(null);
      return;
    }
    const nextOptions = motifOptions.map((o) =>
      o.id === motifId ? { ...o, label: clean } : o
    );
    persistMotifConfig(specialties, nextOptions, 'Motif de consultation modifié');
    setEditingMotifId(null);
  };

  const handleChangeMotifSpecialty = (motifId: string, specialtyId: string) => {
    const nextOptions = motifOptions.map((o) =>
      o.id === motifId ? { ...o, specialtyId } : o
    );
    persistMotifConfig(specialties, nextOptions, 'Spécialité du motif mise à jour');
  };

  const handleDeleteMotif = (motifId: string) => {
    const nextOptions = motifOptions.filter((o) => o.id !== motifId);
    persistMotifConfig(specialties, nextOptions, 'Motif de consultation supprimé');
  };

  const handleResetDefaults = () => {
    persistMotifConfig(
      DEFAULT_MOTIF_SPECIALTIES.map((s) => ({ ...s })),
      DEFAULT_MOTIF_OPTIONS.map((o) => ({ ...o })),
      'Motifs et spécialités réinitialisés par défaut'
    );
  };

  return (
    <div className="w-full space-y-7 pb-10" dir="ltr">
      {/* En-tête explicatif */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-teal-600/10 text-teal-700 border border-teal-200 flex items-center justify-center shrink-0">
            <Tags size={20} className="stroke-[2.2]" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
              Motifs de consultation & Couleurs par spécialité
            </h2>
            <p className="text-xs font-semibold text-slate-500 leading-relaxed max-w-2xl">
              Les motifs configurés ici s'affichent automatiquement lors de la prise de rendez-vous (Agenda) et lors de l'orientation d'un patient vers la salle d'attente. Chaque motif adopte la couleur de sa spécialité.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleResetDefaults}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 border border-slate-200 transition-colors cursor-pointer shrink-0"
          title="Rétablir les spécialités et motifs par défaut"
        >
          <RotateCcw size={14} />
          <span>Réinitialiser</span>
        </button>
      </div>

      {/* Section 1 : Spécialités & Couleurs */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-indigo-600/10 text-indigo-700 border border-indigo-200/80 flex items-center justify-center shrink-0">
              <Palette size={16} className="stroke-[2.2]" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900 uppercase tracking-wide">
                Spécialités & Choix des couleurs
              </h3>
              <p className="text-[11px] font-semibold text-slate-500">
                Définissez la couleur associée à chaque spécialité
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-[11px] font-black text-slate-600">
            {specialties.length} spécialités
          </span>
        </div>

        {/* Ajouter une nouvelle spécialité */}
        <form
          onSubmit={handleAddSpecialty}
          className="p-3 rounded-xl bg-slate-50/90 border border-slate-200/80 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
        >
          <input
            type="text"
            value={newSpecialtyLabel}
            onChange={(e) => setNewSpecialtyLabel(e.target.value)}
            placeholder="Nouvelle spécialité (ex : Endodontie, Esthétique...)"
            className="flex-1 px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-800 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-500/15"
          />

          <div className="flex items-center justify-end gap-2.5 shrink-0">
            <div className="relative" data-specialty-color-picker="true">
              <button
                type="button"
                onClick={() =>
                  setOpenColorPickerId((prev) => (prev === '__new__' ? null : '__new__'))
                }
                className="w-8 h-8 rounded-full border-2 border-white ring-2 ring-slate-200 hover:ring-slate-400 shadow-xs transition-all cursor-pointer shrink-0 flex items-center justify-center"
                style={{
                  backgroundColor: effectiveNewSpecialtyColor || SPECIALTY_COLOR_PRESETS[0],
                }}
                title="Choisir la couleur de la spécialité"
                aria-label="Choisir la couleur de la spécialité"
              />

              {openColorPickerId === '__new__' && (
                <div className="absolute right-0 top-full mt-2 z-50 w-56 p-3 rounded-2xl bg-white border border-slate-200 shadow-xl space-y-2.5">
                  <div className="text-[11px] font-black uppercase tracking-wider text-slate-600">
                    Choisir une couleur
                  </div>
                  <div className="grid grid-cols-6 gap-2">
                    {SPECIALTY_COLOR_PRESETS.map((preset) => {
                      const isSelected =
                        normalizeHex(effectiveNewSpecialtyColor) === normalizeHex(preset);
                      const indicatorColor = getReadableContrastText(preset);

                      return (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => {
                            setNewSpecialtyColor(preset);
                            setOpenColorPickerId(null);
                          }}
                          className={`w-7 h-7 rounded-full transition-all flex items-center justify-center ${
                            isSelected
                              ? 'scale-110 ring-2 ring-offset-1 ring-slate-700 cursor-pointer'
                              : 'hover:scale-110 border border-slate-200 cursor-pointer'
                          }`}
                          style={{ backgroundColor: preset }}
                          title="Sélectionner cette couleur"
                        >
                          {isSelected && (
                            <Check
                              size={12}
                              className="stroke-[3]"
                              style={{ color: indicatorColor }}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                  <label className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px] font-bold text-slate-600 cursor-pointer hover:text-slate-900">
                    <span>Couleur personnalisée</span>
                    <input
                      type="color"
                      value={effectiveNewSpecialtyColor || '#0284c7'}
                      onChange={(e) => {
                        setNewSpecialtyColor(e.target.value);
                      }}
                      className="w-7 h-7 rounded-full border border-slate-200 cursor-pointer bg-transparent p-0"
                    />
                  </label>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={!newSpecialtyLabel.trim() || !effectiveNewSpecialtyColor}
              className="px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95 shrink-0"
            >
              <Plus size={15} />
              <span>Ajouter spécialité</span>
            </button>
          </div>
        </form>

        {/* Grille des spécialités */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {specialties.map((spec) => {
            const isEditing = editingSpecialtyId === spec.id;
            const linkedMotifsCount = motifOptions.filter(
              (o) => o.specialtyId === spec.id
            ).length;

            return (
              <div
                key={spec.id}
                className="flex flex-col gap-3 p-3.5 rounded-xl border border-slate-200/90 bg-slate-50/40 hover:bg-white hover:border-slate-300 transition-all"
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-full shrink-0 flex items-center justify-center bg-white transition-all"
                    style={{
                      border: `3px solid ${spec.color}`,
                      padding: '1.5px',
                    }}
                  >
                    <div className="w-full h-full rounded-full bg-slate-100 text-slate-500 flex items-center justify-center">
                      <User size={16} />
                    </div>
                  </div>

                  <div className="flex-1 min-w-0">
                    {isEditing ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={editingSpecialtyLabel}
                          onChange={(e) => setEditingSpecialtyLabel(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleSaveSpecialtyLabel(spec.id);
                            } else if (e.key === 'Escape') {
                              setEditingSpecialtyId(null);
                            }
                          }}
                          autoFocus
                          className="flex-1 min-w-0 px-2.5 py-1 rounded-lg bg-white border border-teal-500 text-xs font-bold text-slate-900 outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveSpecialtyLabel(spec.id)}
                          className="p-1.5 rounded-lg bg-teal-600 text-white hover:bg-teal-700 cursor-pointer"
                          title="Valider"
                        >
                          <Check size={13} />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <h4 className="text-xs sm:text-sm font-black text-slate-900 truncate">
                            {spec.label}
                          </h4>
                          <span className="text-[10px] font-bold text-slate-500">
                            {linkedMotifsCount} {linkedMotifsCount > 1 ? 'motifs associés' : 'motif associé'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <div className="relative" data-specialty-color-picker="true">
                            <button
                              type="button"
                              onClick={() =>
                                setOpenColorPickerId((prev) =>
                                  prev === spec.id ? null : spec.id
                                )
                              }
                              className="w-6 h-6 rounded-full border-2 border-white ring-1 ring-slate-300 hover:scale-110 hover:ring-slate-500 shadow-2xs transition-all cursor-pointer shrink-0"
                              style={{ backgroundColor: spec.color }}
                              title="Changer la couleur"
                              aria-label={`Changer la couleur de ${spec.label}`}
                            />

                            {openColorPickerId === spec.id && (
                              <div className="absolute right-0 top-full mt-2 z-50 w-56 p-3 rounded-2xl bg-white border border-slate-200 shadow-xl space-y-2.5">
                                <div className="text-[11px] font-black uppercase tracking-wider text-slate-600">
                                  Choisir une couleur
                                </div>
                                <div className="grid grid-cols-6 gap-2">
                                  {SPECIALTY_COLOR_PRESETS.map((preset) => {
                                    const isSelected =
                                      normalizeHex(spec.color) === normalizeHex(preset);
                                    const indicatorColor = getReadableContrastText(preset);

                                    return (
                                      <button
                                        key={preset}
                                        type="button"
                                        onClick={() => {
                                          handleSpecialtyColorChange(spec.id, preset);
                                          setOpenColorPickerId(null);
                                        }}
                                        className={`w-7 h-7 rounded-full transition-all flex items-center justify-center ${
                                          isSelected
                                            ? 'scale-110 ring-2 ring-offset-1 ring-slate-700 cursor-pointer'
                                            : 'hover:scale-110 border border-slate-200 cursor-pointer'
                                        }`}
                                        style={{ backgroundColor: preset }}
                                        title="Sélectionner cette couleur"
                                      >
                                        {isSelected && (
                                          <Check
                                            size={12}
                                            className="stroke-[3]"
                                            style={{ color: indicatorColor }}
                                          />
                                        )}
                                      </button>
                                    );
                                  })}
                                </div>
                                <label className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px] font-bold text-slate-600 cursor-pointer hover:text-slate-900">
                                  <span>Couleur personnalisée</span>
                                  <input
                                    type="color"
                                    value={spec.color}
                                    onChange={(e) => {
                                      handleSpecialtyColorChange(spec.id, e.target.value);
                                    }}
                                    className="w-7 h-7 rounded-full border border-slate-200 cursor-pointer bg-transparent p-0"
                                  />
                                </label>
                              </div>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              setEditingSpecialtyId(spec.id);
                              setEditingSpecialtyLabel(spec.label);
                            }}
                            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 rounded-lg transition-colors cursor-pointer"
                            title="Renommer cette spécialité"
                          >
                            <Pencil size={13} />
                          </button>
                          {specialties.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                setPendingDelete({
                                  type: 'specialty',
                                  id: spec.id,
                                  label: spec.label,
                                })
                              }
                              className="p-1.5 text-rose-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                              title="Supprimer cette spécialité"
                            >
                              <Trash2 size={13} />
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Section 2 : Options de Motif de consultation */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-teal-600/10 text-teal-700 border border-teal-200/80 flex items-center justify-center shrink-0">
              <Layers size={16} className="stroke-[2.2]" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900 uppercase tracking-wide">
                Liste des Motifs de consultation
              </h3>
              <p className="text-[11px] font-semibold text-slate-500">
                Ajoutez, modifiez ou associez chaque motif à sa spécialité
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-[11px] font-black text-slate-600">
            {motifOptions.length} motifs
          </span>
        </div>

        {/* Formulaire d'ajout de motif */}
        <form
          onSubmit={handleAddMotif}
          className="p-3.5 rounded-xl bg-slate-50/90 border border-slate-200/80 flex flex-col md:flex-row items-stretch md:items-center gap-2.5"
        >
          <input
            type="text"
            value={newMotifLabel}
            onChange={(e) => setNewMotifLabel(e.target.value)}
            placeholder="Saisir un nouveau motif (ex : Dévitalisation, Couronne céramique, Contrôle ODF...)"
            className="flex-1 px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-800 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-500/15"
          />

          <div className="flex items-center gap-2 shrink-0">
            <span
              className="w-3.5 h-3.5 rounded-full shrink-0 border border-black/15"
              style={{
                backgroundColor:
                  specialtyMap.get(effectiveNewMotifSpecialtyId)?.color || '#6b7280',
              }}
            />
            <select
              value={effectiveNewMotifSpecialtyId}
              onChange={(e) => setNewMotifSpecialtyId(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-800 outline-none focus:border-teal-600 cursor-pointer"
              aria-label="Spécialité du nouveau motif"
            >
              {specialties.map((spec) => (
                <option key={spec.id} value={spec.id}>
                  {spec.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={!newMotifLabel.trim()}
            className="px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95 shrink-0"
          >
            <Plus size={15} />
            <span>Ajouter le motif</span>
          </button>
        </form>

        {/* Liste des motifs configurés */}
        {motifOptions.length === 0 ? (
          <div className="py-8 text-center rounded-xl border border-dashed border-slate-300 bg-slate-50/50 text-xs font-bold text-slate-500">
            Aucun motif configuré. Ajoutez un motif ci-dessus ou cliquez sur Réinitialiser.
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            {motifOptions.map((motif) => {
              const spec = specialtyMap.get(motif.specialtyId) || specialties[0];
              const specColor = spec?.color || '#6b7280';
              const badgeText = getReadableContrastText(specColor);
              const isEditing = editingMotifId === motif.id;

              return (
                <div
                  key={motif.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-xl border border-slate-200/90 bg-white hover:border-slate-300 shadow-2xs transition-all"
                  style={{ borderLeftWidth: '5px', borderLeftColor: specColor }}
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <span
                      className="w-3 h-3 rounded-full shrink-0 border border-black/15"
                      style={{ backgroundColor: specColor }}
                    />

                    {isEditing ? (
                      <div className="flex items-center gap-1.5 flex-1 min-w-0">
                        <input
                          type="text"
                          value={editingMotifLabel}
                          onChange={(e) => setEditingMotifLabel(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleSaveMotifLabel(motif.id);
                            } else if (e.key === 'Escape') {
                              setEditingMotifId(null);
                            }
                          }}
                          autoFocus
                          className="flex-1 min-w-0 px-2.5 py-1 rounded-lg bg-slate-50 border border-teal-500 text-xs font-bold text-slate-900 outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveMotifLabel(motif.id)}
                          className="p-1.5 rounded-lg bg-teal-600 text-white hover:bg-teal-700 cursor-pointer shrink-0"
                          title="Enregistrer"
                        >
                          <Check size={13} />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <span
                          className="px-2.5 py-1 rounded-lg text-xs font-black tracking-tight truncate shadow-2xs"
                          style={{ backgroundColor: specColor, color: badgeText }}
                        >
                          {motif.label}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingMotifId(motif.id);
                            setEditingMotifLabel(motif.label);
                          }}
                          className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer shrink-0"
                          title="Modifier le nom du motif"
                        >
                          <Pencil size={12} />
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                    <select
                      value={spec?.id || motif.specialtyId}
                      onChange={(e) => handleChangeMotifSpecialty(motif.id, e.target.value)}
                      className="px-3 py-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-bold text-slate-700 outline-none focus:border-teal-600 cursor-pointer sm:min-w-[200px]"
                      aria-label={`Spécialité pour ${motif.label}`}
                    >
                      {specialties.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.label}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() =>
                        setPendingDelete({
                          type: 'motif',
                          id: motif.id,
                          label: motif.label,
                        })
                      }
                      className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer shrink-0"
                      title="Supprimer ce motif"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={Boolean(pendingDelete)}
        title="Confirmer la suppression"
        message={
          pendingDelete?.type === 'specialty'
            ? `Voulez-vous vraiment supprimer la spécialité « ${pendingDelete.label} » ? Les motifs associés seront réaffectés.`
            : `Voulez-vous vraiment supprimer le motif « ${pendingDelete?.label || ''} » ?`
        }
        onConfirm={() => {
          if (!pendingDelete) return;
          if (pendingDelete.type === 'specialty') {
            handleDeleteSpecialty(pendingDelete.id);
          } else {
            handleDeleteMotif(pendingDelete.id);
          }
          setPendingDelete(null);
        }}
        onCancel={() => setPendingDelete(null)}
        type="danger"
        lang="fr"
      />
    </div>
  );
}
