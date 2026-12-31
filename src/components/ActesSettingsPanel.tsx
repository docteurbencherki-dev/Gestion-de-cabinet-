import React, { useEffect, useMemo, useRef, useState } from "react";
import { Plus, Trash2, X, RotateCcw, Stethoscope, Activity, Scissors, Crown, Tags, Lock } from "lucide-react";
import ConfirmDialog from "./ui/ConfirmDialog";
import { getCurrencySymbol } from "../lib/currencies";
import {
  hasActOdontogramShapeIcon,
  renderActShapeIcon,
} from "./dossier/AnatomicalToothSvg";
import {
  ClinicalAct,
  CustomMotifsConfig,
  DEFAULT_STANDARD_MOTIFS,
  MotifSubGroup,
  QUICK_ACTS_UPDATED_EVENT,
  QUICK_BOX_CATEGORIES,
  QuickBoxCategory,
  SettingsTabKey,
  SoinSubGroup,
  VisiteUrgenceSubGroup,
  buildDefaultQuickActsForCategory,
  isProtectedQuickActName,
  loadCustomQuickCategoryActs,
  loadCustomQuickMotifs,
  normalizeMotifList,
  parseActPriceInputs,
  readStoredQuickPrices,
  readStoredSubOptionsMap,
  resolveActIconAndLockKey,
  resolveSoinGroup,
  resolveVisiteUrgenceGroup,
  saveCustomQuickCategoryActs,
  saveCustomQuickMotifs,
} from "../lib/quickActsConfig";

interface ActesSettingsPanelProps {
  settings: any;
  onSaveSettings: (newSettings: any, toastMessage?: string) => void;
  onShowToast?: (toast: { show: boolean; message: string }) => void;
}

interface DraftActRow {
  name: string;
  priceInputs: string[];
  soinGroup?: SoinSubGroup;
  visiteUrgenceGroup?: VisiteUrgenceSubGroup;
  baseActName?: string;
}

function buildDraftFromActsMap(
  actsMap: Record<QuickBoxCategory, ClinicalAct[]>
): Record<QuickBoxCategory, DraftActRow[]> {
  const nextDraft: Record<QuickBoxCategory, DraftActRow[]> = {
    "Visite et urgence": [],
    "Soin dentaire": [],
    Chirurgie: [],
    Couronne: [],
  };
  for (const cat of QUICK_BOX_CATEGORIES) {
    nextDraft[cat] = (actsMap[cat] || []).map((a) => {
      const iconLockKey = resolveActIconAndLockKey(a);
      const baseActName =
        (a.baseActName || "").trim() ||
        (iconLockKey &&
        (hasActOdontogramShapeIcon(iconLockKey) || isProtectedQuickActName(iconLockKey))
          ? iconLockKey
          : undefined);
      return {
        name: a.name,
        priceInputs: a.prices.length > 0 ? a.prices.map((p) => String(p)) : [""],
        ...(baseActName ? { baseActName } : {}),
        ...(cat === "Soin dentaire" ? { soinGroup: resolveSoinGroup(a) } : {}),
        ...(cat === "Visite et urgence"
          ? { visiteUrgenceGroup: resolveVisiteUrgenceGroup(a) }
          : {}),
      };
    });
  }
  return nextDraft;
}

export default function ActesSettingsPanel({
  settings,
  onSaveSettings,
}: ActesSettingsPanelProps) {
  const currency = getCurrencySymbol(settings?.currency, "fr");

  const storedQuickPrices = useMemo(() => readStoredQuickPrices(), []);
  const storedSubOptionsMap = useMemo(() => readStoredSubOptionsMap(), []);

  const loadSnapshot = () => {
    const actsMap = loadCustomQuickCategoryActs(
      storedSubOptionsMap,
      storedQuickPrices,
      settings?.interfaceConfig?.waitingRoom?.quickCategoryActs
    );
    const motifsCfg = loadCustomQuickMotifs(
      settings?.interfaceConfig?.waitingRoom?.quickMotifs
    );
    return { actsMap, motifsCfg };
  };

  const [savedMotifsConfig, setSavedMotifsConfig] = useState<CustomMotifsConfig>(
    () =>
      loadCustomQuickMotifs(
        settings?.interfaceConfig?.waitingRoom?.quickMotifs
      )
  );

  const [settingsDraft, setSettingsDraft] = useState<
    Record<QuickBoxCategory, DraftActRow[]>
  >(() => buildDraftFromActsMap(loadSnapshot().actsMap));

  const [motifsDraft, setMotifsDraft] = useState<{
    symptomes: string[];
    demandes: string[];
  }>(() => ({
    symptomes: [...savedMotifsConfig.symptomes],
    demandes: [...savedMotifsConfig.demandes],
  }));

  const [newMotifInputs, setNewMotifInputs] = useState<{
    symptomes: string;
    demandes: string;
  }>({ symptomes: "", demandes: "" });

  const [pendingConfirm, setPendingConfirm] = useState<
    | { kind: "delete_act"; category: QuickBoxCategory; index: number; label: string }
    | {
        kind: "delete_price";
        category: QuickBoxCategory;
        rowIndex: number;
        priceIndex: number;
        label: string;
      }
    | { kind: "delete_motif"; group: MotifSubGroup; index: number; label: string }
    | { kind: "reset_category"; tab: SettingsTabKey }
    | null
  >(null);

  const isSelfPersistingRef = useRef(false);
  const saveDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingServerSettingsRef = useRef<any>(null);
  const latestSettingsRef = useRef(settings);
  latestSettingsRef.current = settings;
  const savedMotifsConfigRef = useRef(savedMotifsConfig);
  savedMotifsConfigRef.current = savedMotifsConfig;
  const onSaveSettingsRef = useRef(onSaveSettings);
  onSaveSettingsRef.current = onSaveSettings;

  useEffect(() => {
    const syncFromExternal = () => {
      if (isSelfPersistingRef.current) return;
      const { actsMap, motifsCfg } = loadSnapshot();
      setSettingsDraft(buildDraftFromActsMap(actsMap));
      setSavedMotifsConfig(motifsCfg);
      setMotifsDraft({
        symptomes: [...motifsCfg.symptomes],
        demandes: [...motifsCfg.demandes],
      });
    };
    window.addEventListener(QUICK_ACTS_UPDATED_EVENT, syncFromExternal);
    return () => {
      window.removeEventListener(QUICK_ACTS_UPDATED_EVENT, syncFromExternal);
      if (saveDebounceRef.current) {
        clearTimeout(saveDebounceRef.current);
        saveDebounceRef.current = null;
        if (pendingServerSettingsRef.current) {
          onSaveSettingsRef.current(pendingServerSettingsRef.current);
          pendingServerSettingsRef.current = null;
        }
      }
    };
  }, []);

  const persistActsAndMotifs = (
    nextSettingsDraft: Record<QuickBoxCategory, DraftActRow[]>,
    nextMotifsDraft: { symptomes: string[]; demandes: string[] },
    options?: { immediateServer?: boolean; toastMessage?: string }
  ) => {
    const nextMap: Record<QuickBoxCategory, ClinicalAct[]> = {
      "Visite et urgence": [],
      "Soin dentaire": [],
      Chirurgie: [],
      Couronne: [],
    };

    for (const cat of QUICK_BOX_CATEGORIES) {
      nextMap[cat] = (nextSettingsDraft[cat] || [])
        .map((row) => {
          const parsedPrices = parseActPriceInputs(row.priceInputs, storedQuickPrices);
          const firstPos = parsedPrices.find((p) => p > 0);
          const iconLockKey = resolveActIconAndLockKey(row);
          const preservedBase =
            (row.baseActName || "").trim() ||
            (iconLockKey &&
            (hasActOdontogramShapeIcon(iconLockKey) || isProtectedQuickActName(iconLockKey))
              ? iconLockKey
              : undefined);
          return {
            name: row.name.trim(),
            category: cat,
            prices: parsedPrices,
            defaultPrice: firstPos ?? parsedPrices[0] ?? 0,
            ...(preservedBase ? { baseActName: preservedBase } : {}),
            ...(cat === "Soin dentaire"
              ? {
                  soinGroup: resolveSoinGroup({
                    name: row.name,
                    soinGroup: row.soinGroup,
                  }),
                }
              : {}),
            ...(cat === "Visite et urgence"
              ? {
                  visiteUrgenceGroup: resolveVisiteUrgenceGroup({
                    name: row.name,
                    visiteUrgenceGroup: row.visiteUrgenceGroup,
                  }),
                }
              : {}),
          };
        });
    }

    const cleanedSymptomes = normalizeMotifList(nextMotifsDraft.symptomes, []);
    const cleanedDemandes = normalizeMotifList(nextMotifsDraft.demandes, []);
    const nextMotifs: CustomMotifsConfig = {
      ...savedMotifsConfigRef.current,
      symptomes: cleanedSymptomes,
      demandes: cleanedDemandes,
    };

    isSelfPersistingRef.current = true;
    try {
      saveCustomQuickCategoryActs(nextMap);
      saveCustomQuickMotifs(nextMotifs);
    } finally {
      isSelfPersistingRef.current = false;
    }
    setSavedMotifsConfig(nextMotifs);

    const currentSettings = latestSettingsRef.current;
    const nextSettings = {
      ...currentSettings,
      interfaceConfig: {
        ...(currentSettings?.interfaceConfig || {}),
        waitingRoom: {
          ...(currentSettings?.interfaceConfig?.waitingRoom || {}),
          quickCategoryActs: nextMap,
          quickMotifs: nextMotifs,
        },
      },
    };
    latestSettingsRef.current = nextSettings;

    if (saveDebounceRef.current) {
      clearTimeout(saveDebounceRef.current);
      saveDebounceRef.current = null;
    }

    if (options?.immediateServer) {
      pendingServerSettingsRef.current = null;
      onSaveSettingsRef.current(nextSettings, options?.toastMessage);
    } else {
      pendingServerSettingsRef.current = nextSettings;
      saveDebounceRef.current = setTimeout(() => {
        saveDebounceRef.current = null;
        if (pendingServerSettingsRef.current) {
          const toSave = pendingServerSettingsRef.current;
          pendingServerSettingsRef.current = null;
          onSaveSettingsRef.current(toSave);
        }
      }, 300);
    }
  };

  const handleAddDraftMotif = (group: MotifSubGroup) => {
    const clean = (newMotifInputs[group] || "").trim();
    if (!clean) return;
    const nextMotifsDraft = {
      ...motifsDraft,
      [group]: [...motifsDraft[group], clean],
    };
    setMotifsDraft(nextMotifsDraft);
    setNewMotifInputs((prev) => ({
      ...prev,
      [group]: "",
    }));
    persistActsAndMotifs(settingsDraft, nextMotifsDraft, {
      immediateServer: true,
      toastMessage: "Motif ajouté et enregistré",
    });
  };

  const executeResetCategoryActs = (tab: SettingsTabKey) => {
    if (tab === "Motif") {
      const nextMotifsDraft = {
        symptomes: [...DEFAULT_STANDARD_MOTIFS.symptomes],
        demandes: [...DEFAULT_STANDARD_MOTIFS.demandes],
      };
      setMotifsDraft(nextMotifsDraft);
      persistActsAndMotifs(settingsDraft, nextMotifsDraft, {
        immediateServer: true,
        toastMessage: "Motifs réinitialisés par défaut",
      });
      return;
    }

    const defaults = buildDefaultQuickActsForCategory(
      tab,
      storedSubOptionsMap,
      storedQuickPrices
    );
    const nextSettingsDraft: Record<QuickBoxCategory, DraftActRow[]> = {
      ...settingsDraft,
      [tab]: defaults.map((a) => ({
        name: a.name,
        priceInputs: a.prices.length > 0 ? a.prices.map((p) => String(p)) : [""],
        ...(tab === "Soin dentaire" ? { soinGroup: resolveSoinGroup(a) } : {}),
        ...(tab === "Visite et urgence"
          ? { visiteUrgenceGroup: resolveVisiteUrgenceGroup(a) }
          : {}),
      })),
    };
    setSettingsDraft(nextSettingsDraft);
    persistActsAndMotifs(nextSettingsDraft, motifsDraft, {
      immediateServer: true,
      toastMessage: "Catégorie réinitialisée par défaut",
    });
  };

  const renderDraftRowCard = (
    cat: QuickBoxCategory,
    row: DraftActRow,
    idx: number
  ) => {
    const iconLockKey = resolveActIconAndLockKey(row);
    const actShapeIcon = renderActShapeIcon(iconLockKey, "settings");
    const isShapeLocked = Boolean(actShapeIcon);
    const isDeleteLocked =
      isShapeLocked || isProtectedQuickActName(iconLockKey);
    return (
      <div
        key={`settings-row-${cat}-${idx}`}
        className={`rounded-2xl bg-white border border-slate-200/90 shadow-2xs overflow-hidden flex items-stretch ${
          actShapeIcon ? "p-0" : "p-3"
        }`}
      >
        {actShapeIcon}
        <div
          className={`flex-1 min-w-0 flex flex-col md:flex-row md:items-center justify-between gap-2.5 ${
            actShapeIcon ? "p-3" : ""
          }`}
        >
        <div className="flex-1 min-w-[160px] md:max-w-[260px]">
          <input
            type="text"
            value={row.name}
            onChange={(e) => {
              const val = e.target.value;
              const nextSettingsDraft: Record<QuickBoxCategory, DraftActRow[]> = {
                ...settingsDraft,
                [cat]: settingsDraft[cat].map((item, i) => {
                  if (i !== idx) return item;
                  const nextBaseActName =
                    (item.baseActName || "").trim() ||
                    (item.name.trim() &&
                    (hasActOdontogramShapeIcon(item.name) ||
                      isProtectedQuickActName(item.name))
                      ? item.name.trim()
                      : undefined);
                  return {
                    ...item,
                    name: val,
                    ...(nextBaseActName ? { baseActName: nextBaseActName } : {}),
                  };
                }),
              };
              setSettingsDraft(nextSettingsDraft);
              persistActsAndMotifs(nextSettingsDraft, motifsDraft);
            }}
            placeholder="Nom de l'acte..."
            className="w-full min-w-0 h-9 px-3 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm font-bold text-slate-900 focus:border-emerald-600 outline-none transition-all"
          />
        </div>

        <div className="flex items-center justify-end gap-1.5 min-w-0">
          <div className="flex flex-wrap items-center justify-end gap-1.5">
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 mr-1 shrink-0">
            Tarifs ({currency})
          </span>
          {row.priceInputs.map((pVal, pIdx) => (
            <div
              key={`settings-price-${cat}-${idx}-${pIdx}`}
              className="relative"
            >
              <input
                type="text"
                inputMode="numeric"
                value={pVal}
                onChange={(e) => {
                  const cleanDigits = e.target.value.replace(/\D/g, "");
                  const nextSettingsDraft: Record<QuickBoxCategory, DraftActRow[]> = {
                    ...settingsDraft,
                    [cat]: settingsDraft[cat].map((item, i) =>
                      i === idx
                        ? {
                            ...item,
                            priceInputs: item.priceInputs.map((pv, pi) =>
                              pi === pIdx ? cleanDigits : pv
                            ),
                          }
                        : item
                    ),
                  };
                  setSettingsDraft(nextSettingsDraft);
                  persistActsAndMotifs(nextSettingsDraft, motifsDraft);
                }}
                placeholder="0"
                className={`w-[74px] h-8 pl-2 ${
                  row.priceInputs.length > 1 ? "pr-5" : "pr-2"
                } bg-white border border-slate-200 rounded-lg font-mono text-xs font-bold text-slate-800 text-center focus:border-amber-500 focus:ring-2 focus:ring-amber-500/15 outline-none transition-all`}
              />
              {row.priceInputs.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setPendingConfirm({
                      kind: "delete_price",
                      category: cat,
                      rowIndex: idx,
                      priceIndex: pIdx,
                      label: `${pVal || "0"} ${currency}`,
                    })
                  }
                  className="absolute right-1 top-1/2 -translate-y-1/2 w-4 h-4 rounded-md text-slate-300 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center transition-colors cursor-pointer"
                  title="Supprimer ce tarif"
                >
                  <X size={11} />
                </button>
              )}
            </div>
          ))}
          <button
            type="button"
            onClick={() => {
              const nextSettingsDraft: Record<QuickBoxCategory, DraftActRow[]> = {
                ...settingsDraft,
                [cat]: settingsDraft[cat].map((item, i) =>
                  i === idx
                    ? { ...item, priceInputs: [...item.priceInputs, ""] }
                    : item
                ),
              };
              setSettingsDraft(nextSettingsDraft);
            }}
            className="h-8 px-2.5 rounded-lg bg-white hover:bg-amber-50 border border-dashed border-slate-300 hover:border-amber-400 text-slate-500 hover:text-amber-700 text-xs font-bold flex items-center justify-center transition-colors cursor-pointer"
            title="Ajouter un tarif"
          >
            <Plus size={13} />
          </button>
          </div>
          {isDeleteLocked ? (
            <span
              className="w-8 h-8 rounded-xl bg-slate-100 border border-slate-200/80 text-slate-400 flex items-center justify-center shrink-0 ml-1"
              title={
                isShapeLocked
                  ? "Acte lié à l'odontogramme (non supprimable)"
                  : "Acte protégé (non supprimable)"
              }
              aria-label={
                isShapeLocked
                  ? "Acte lié à l'odontogramme (non supprimable)"
                  : "Acte protégé (non supprimable)"
              }
            >
              <Lock size={14} />
            </span>
          ) : (
            <button
              type="button"
              onClick={() =>
                setPendingConfirm({
                  kind: "delete_act",
                  category: cat,
                  index: idx,
                  label: row.name.trim() || "cet acte",
                })
              }
              className="w-8 h-8 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 flex items-center justify-center transition-colors cursor-pointer shrink-0 ml-1"
              title="Supprimer cet acte"
            >
              <Trash2 size={15} />
            </button>
          )}
        </div>
        </div>
      </div>
    );
  };

  const renderMotifCol = (
    group: MotifSubGroup,
    title: string,
    items: string[],
    styles: {
      container: string;
      title: string;
      badge: string;
      empty: string;
      addBorder: string;
      addLabel: string;
      addFocus: string;
      addBtn: string;
    }
  ) => (
    <div className={`rounded-2xl border-2 p-3.5 sm:p-4 space-y-3 ${styles.container}`}>
      <div className="flex items-center justify-between gap-2 px-1">
        <span
          className={`text-xs sm:text-sm font-black uppercase tracking-wider ${styles.title}`}
        >
          {title}
        </span>
        <span
          className={`text-[11px] font-black bg-white border px-2.5 py-0.5 rounded-lg ${styles.badge}`}
        >
          {items.length}
        </span>
      </div>
      {items.length === 0 ? (
        <div
          className={`py-6 text-center text-xs font-semibold bg-white/80 rounded-xl border border-dashed ${styles.empty}`}
        >
          Aucun motif configuré.
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((label, idx) => (
            <div
              key={`settings-motif-${group}-${idx}`}
              className="p-3 rounded-2xl bg-white border border-slate-200/90 shadow-2xs flex items-center justify-between gap-2"
            >
              <input
                type="text"
                value={label}
                onChange={(e) => {
                  const val = e.target.value;
                  const nextMotifsDraft = {
                    ...motifsDraft,
                    [group]: motifsDraft[group].map((item, i) =>
                      i === idx ? val : item
                    ),
                  };
                  setMotifsDraft(nextMotifsDraft);
                  persistActsAndMotifs(settingsDraft, nextMotifsDraft);
                }}
                placeholder="Libellé du motif..."
                className="flex-1 min-w-0 h-9 px-3 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm font-bold text-slate-900 focus:border-[#1930a0] outline-none transition-all"
              />
              <button
                type="button"
                onClick={() =>
                  setPendingConfirm({
                    kind: "delete_motif",
                    group,
                    index: idx,
                    label: label.trim() || "ce motif",
                  })
                }
                className="w-9 h-9 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                title="Supprimer ce motif"
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className={`pt-3 mt-1 border-t ${styles.addBorder} space-y-2`}>
        <label
          className={`block text-[11px] font-black uppercase tracking-wider ${styles.addLabel}`}
        >
          Ajouter un nouveau motif
        </label>
        <div className="p-3 rounded-2xl bg-white border border-slate-200/90 shadow-2xs">
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={newMotifInputs[group]}
              onChange={(e) => {
                const val = e.target.value;
                setNewMotifInputs((prev) => ({
                  ...prev,
                  [group]: val,
                }));
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddDraftMotif(group);
                }
              }}
              placeholder="Nom du nouveau motif..."
              className={`flex-1 min-w-0 h-9 px-3 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm font-bold text-slate-900 ${styles.addFocus} outline-none transition-all`}
            />
            <button
              type="button"
              onClick={() => handleAddDraftMotif(group)}
              disabled={!newMotifInputs[group].trim()}
              className={`h-9 px-3.5 rounded-xl ${styles.addBtn} disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shrink-0`}
            >
              <Plus size={14} />
              <span>Ajouter</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  const visiteUrgenceRows = settingsDraft["Visite et urgence"] || [];
  const visiteEntries = visiteUrgenceRows
    .map((row, idx) => ({ row, idx }))
    .filter(({ row }) => resolveVisiteUrgenceGroup(row) === "visite");
  const urgenceEntries = visiteUrgenceRows
    .map((row, idx) => ({ row, idx }))
    .filter(({ row }) => resolveVisiteUrgenceGroup(row) === "urgence");

  const soinRows = settingsDraft["Soin dentaire"] || [];
  const endoEntries = soinRows
    .map((row, idx) => ({ row, idx }))
    .filter(({ row }) => resolveSoinGroup(row) === "endodontie");
  const defEntries = soinRows
    .map((row, idx) => ({ row, idx }))
    .filter(({ row }) => resolveSoinGroup(row) === "soin_definitif");
  const reconEntries = soinRows
    .map((row, idx) => ({ row, idx }))
    .filter(({ row }) => resolveSoinGroup(row) === "reconstruction_complexe");

  const extractionRows = settingsDraft["Chirurgie"] || [];
  const couronneRows = settingsDraft["Couronne"] || [];

  const renderSectionHeader = (
    title: string,
    subtitle: string,
    countText: string,
    icon: React.ReactNode,
    iconBoxClass: string,
    resetTab: SettingsTabKey
  ) => (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <div
          className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${iconBoxClass}`}
        >
          {icon}
        </div>
        <div className="min-w-0">
          <h3 className="text-sm sm:text-base font-black text-slate-900 uppercase tracking-wide truncate">
            {title}
          </h3>
          <p className="text-[11px] font-semibold text-slate-500 truncate">
            {subtitle}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-[11px] font-black text-slate-600">
          {countText}
        </span>
        <button
          type="button"
          onClick={() =>
            setPendingConfirm({ kind: "reset_category", tab: resetTab })
          }
          className="px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
          title={`Rétablir les valeurs par défaut pour ${title}`}
        >
          <RotateCcw size={13} />
          <span>Réinitialiser</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="w-full space-y-6 pb-10" dir="ltr">
      {/* 1. Section Visite et urgence */}
      <section className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
        {renderSectionHeader(
          "Visite et urgence",
          "Actes de consultation, bilan et soins d'urgence",
          `${visiteUrgenceRows.length} actes`,
          <Stethoscope size={18} className="stroke-[2.2]" />,
          "bg-sky-600/10 text-sky-700 border-sky-200/80",
          "Visite et urgence"
        )}
        <div className="space-y-4">
          <div className="rounded-2xl border-2 border-sky-200 bg-[#96c5ee] p-3.5 sm:p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 px-1">
              <span className="text-xs sm:text-sm font-black uppercase tracking-wider text-sky-800">
                Visite
              </span>
              <span className="text-[11px] font-black text-sky-700 bg-white border border-sky-200 px-2.5 py-0.5 rounded-lg">
                {visiteEntries.length}
              </span>
            </div>
            {visiteEntries.length === 0 ? (
              <div className="py-6 text-center text-xs font-semibold text-sky-700/70 bg-white/80 rounded-xl border border-dashed border-sky-200">
                Aucun acte de visite configuré.
              </div>
            ) : (
              <div className="space-y-2.5">
                {visiteEntries.map(({ row, idx }) =>
                  renderDraftRowCard("Visite et urgence", row, idx)
                )}
              </div>
            )}
          </div>

          <div className="rounded-2xl border-2 border-amber-200 bg-[#f1e86f] p-3.5 sm:p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 px-1">
              <span className="text-xs sm:text-sm font-black uppercase tracking-wider text-amber-800">
                Urgence
              </span>
              <span className="text-[11px] font-black text-amber-700 bg-white border border-amber-200 px-2.5 py-0.5 rounded-lg">
                {urgenceEntries.length}
              </span>
            </div>
            {urgenceEntries.length === 0 ? (
              <div className="py-6 text-center text-xs font-semibold text-amber-700/70 bg-white/80 rounded-xl border border-dashed border-amber-200">
                Aucun acte d'urgence configuré.
              </div>
            ) : (
              <div className="space-y-2.5">
                {urgenceEntries.map(({ row, idx }) =>
                  renderDraftRowCard("Visite et urgence", row, idx)
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 2. Section Soin */}
      <section className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
        {renderSectionHeader(
          "Soin",
          "Actes d'endodontie et soins conservateurs définitifs",
          `${soinRows.length} actes`,
          <Activity size={18} className="stroke-[2.2]" />,
          "bg-emerald-600/10 text-emerald-700 border-emerald-200/80",
          "Soin dentaire"
        )}
        <div className="space-y-4">
          <div className="rounded-2xl border-2 border-emerald-200 bg-[#b6edd2] p-3.5 sm:p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 px-1">
              <span className="text-xs sm:text-sm font-black uppercase tracking-wider text-emerald-800">
                Soins définitifs
              </span>
              <span className="text-[11px] font-black text-emerald-700 bg-white border border-emerald-200 px-2.5 py-0.5 rounded-lg">
                {defEntries.length}
              </span>
            </div>
            {defEntries.length === 0 ? (
              <div className="py-6 text-center text-xs font-semibold text-emerald-700/70 bg-white/80 rounded-xl border border-dashed border-emerald-200">
                Aucun soin définitif configuré.
              </div>
            ) : (
              <div className="space-y-2.5">
                {defEntries.map(({ row, idx }) =>
                  renderDraftRowCard("Soin dentaire", row, idx)
                )}
              </div>
            )}
          </div>

          <div className="rounded-2xl border-2 border-teal-200 bg-[#7fe9e1] p-3.5 sm:p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 px-1">
              <span className="text-xs sm:text-sm font-black uppercase tracking-wider text-teal-800">
                Endodontie
              </span>
              <span className="text-[11px] font-black text-teal-700 bg-white border border-teal-200 px-2.5 py-0.5 rounded-lg">
                {endoEntries.length}
              </span>
            </div>
            {endoEntries.length === 0 ? (
              <div className="py-6 text-center text-xs font-semibold text-teal-700/70 bg-white/80 rounded-xl border border-dashed border-teal-200">
                Aucun acte d'endodontie configuré.
              </div>
            ) : (
              <div className="space-y-2.5">
                {endoEntries.map(({ row, idx }) =>
                  renderDraftRowCard("Soin dentaire", row, idx)
                )}
              </div>
            )}
          </div>

          <div className="rounded-2xl border-2 border-indigo-200 bg-indigo-100/90 p-3.5 sm:p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 px-1">
              <span className="text-xs sm:text-sm font-black uppercase tracking-wider text-indigo-800">
                Reconstruction complexe
              </span>
              <span className="text-[11px] font-black text-indigo-700 bg-white border border-indigo-200 px-2.5 py-0.5 rounded-lg">
                {reconEntries.length}
              </span>
            </div>
            {reconEntries.length === 0 ? (
              <div className="py-6 text-center text-xs font-semibold text-indigo-700/70 bg-white/80 rounded-xl border border-dashed border-indigo-200">
                Aucun acte de reconstruction complexe configuré.
              </div>
            ) : (
              <div className="space-y-2.5">
                {reconEntries.map(({ row, idx }) =>
                  renderDraftRowCard("Soin dentaire", row, idx)
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 3. Section Extraction */}
      <section className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
        {renderSectionHeader(
          "Extraction",
          "Extractions dentaires et chirurgies courantes",
          `${extractionRows.length} actes`,
          <Scissors size={18} className="stroke-[2.2]" />,
          "bg-rose-600/10 text-rose-700 border-rose-200/80",
          "Chirurgie"
        )}
        <div className="rounded-2xl border-2 border-rose-200 bg-[#e8b9c8] p-3.5 sm:p-4 space-y-3">
          {extractionRows.length === 0 ? (
            <div className="py-6 text-center text-xs font-semibold text-rose-700/70 bg-white/80 rounded-xl border border-dashed border-rose-200">
              Aucun acte configuré dans cette catégorie.
            </div>
          ) : (
            <div className="space-y-2.5">
              {extractionRows.map((row, idx) =>
                renderDraftRowCard("Chirurgie", row, idx)
              )}
            </div>
          )}
        </div>
      </section>

      {/* 4. Section Couronne */}
      <section className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
        {renderSectionHeader(
          "Couronne",
          "Préparations, couronnes et actes prothétiques fixes",
          `${couronneRows.length} actes`,
          <Crown size={18} className="stroke-[2.2]" />,
          "bg-indigo-600/10 text-indigo-700 border-indigo-200/80",
          "Couronne"
        )}
        <div className="rounded-2xl border-2 border-indigo-200 bg-indigo-100/90 p-3.5 sm:p-4 space-y-3">
          {couronneRows.length === 0 ? (
            <div className="py-6 text-center text-xs font-semibold text-indigo-700/70 bg-white/80 rounded-xl border border-dashed border-indigo-200">
              Aucun acte configuré dans cette catégorie.
            </div>
          ) : (
            <div className="space-y-2.5">
              {couronneRows.map((row, idx) =>
                renderDraftRowCard("Couronne", row, idx)
              )}
            </div>
          )}
        </div>
      </section>

      {/* 5. Section Motif */}
      <section className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
        {renderSectionHeader(
          "Motif",
          "Symptômes, demandes et motifs rapides lors de la saisie d'acte",
          `${motifsDraft.symptomes.length + motifsDraft.demandes.length} motifs`,
          <Tags size={18} className="stroke-[2.2]" />,
          "bg-blue-600/10 text-[#1930a0] border-blue-200/80",
          "Motif"
        )}
        <div className="space-y-4">
          {renderMotifCol("symptomes", "Symptômes", motifsDraft.symptomes, {
            container: "border-blue-200 bg-[#bfc3e9]",
            title: "text-[#1930a0]",
            badge: "text-[#1930a0] border-blue-200",
            empty: "text-blue-700/70 border-blue-200",
            addBorder: "border-blue-200/80",
            addLabel: "text-[#1930a0]",
            addFocus: "focus:border-[#1930a0]",
            addBtn: "bg-[#1930a0] hover:bg-[#0f2178]",
          })}
          {renderMotifCol(
            "demandes",
            "Demandes & Suivi",
            motifsDraft.demandes,
            {
              container: "border-indigo-200 bg-[#8bb0fc]",
              title: "text-indigo-800",
              badge: "text-indigo-700 border-indigo-200",
              empty: "text-indigo-700/70 border-indigo-200",
              addBorder: "border-indigo-200/80",
              addLabel: "text-indigo-700",
              addFocus: "focus:border-indigo-600",
              addBtn: "bg-indigo-600 hover:bg-indigo-700",
            }
          )}
        </div>
      </section>

      <ConfirmDialog
        isOpen={Boolean(pendingConfirm)}
        title={
          pendingConfirm?.kind === "reset_category"
            ? "Confirmer la réinitialisation"
            : "Confirmer la suppression"
        }
        message={
          pendingConfirm?.kind === "delete_act"
            ? `Voulez-vous vraiment supprimer l'acte « ${pendingConfirm.label} » ?`
            : pendingConfirm?.kind === "delete_price"
            ? `Voulez-vous vraiment supprimer le tarif « ${pendingConfirm.label} » ?`
            : pendingConfirm?.kind === "delete_motif"
            ? `Voulez-vous vraiment supprimer le motif « ${pendingConfirm.label} » ?`
            : pendingConfirm?.kind === "reset_category"
            ? "Voulez-vous vraiment rétablir les valeurs par défaut pour cette catégorie ?"
            : ""
        }
        onConfirm={() => {
          if (!pendingConfirm) return;
          if (pendingConfirm.kind === "delete_act") {
            const targetRow = settingsDraft[pendingConfirm.category]?.[pendingConfirm.index];
            const targetKey = targetRow ? resolveActIconAndLockKey(targetRow) : "";
            if (
              targetRow &&
              (hasActOdontogramShapeIcon(targetKey) ||
                isProtectedQuickActName(targetKey))
            ) {
              setPendingConfirm(null);
              return;
            }
            const nextSettingsDraft: Record<QuickBoxCategory, DraftActRow[]> = {
              ...settingsDraft,
              [pendingConfirm.category]: settingsDraft[pendingConfirm.category].filter(
                (_, i) => i !== pendingConfirm.index
              ),
            };
            setSettingsDraft(nextSettingsDraft);
            persistActsAndMotifs(nextSettingsDraft, motifsDraft, {
              immediateServer: true,
              toastMessage: "Acte supprimé",
            });
          } else if (pendingConfirm.kind === "delete_price") {
            const nextSettingsDraft: Record<QuickBoxCategory, DraftActRow[]> = {
              ...settingsDraft,
              [pendingConfirm.category]: settingsDraft[pendingConfirm.category].map(
                (item, i) =>
                  i === pendingConfirm.rowIndex
                    ? {
                        ...item,
                        priceInputs: item.priceInputs.filter(
                          (_, pi) => pi !== pendingConfirm.priceIndex
                        ),
                      }
                    : item
              ),
            };
            setSettingsDraft(nextSettingsDraft);
            persistActsAndMotifs(nextSettingsDraft, motifsDraft, {
              immediateServer: true,
              toastMessage: "Tarif supprimé",
            });
          } else if (pendingConfirm.kind === "delete_motif") {
            const nextMotifsDraft = {
              ...motifsDraft,
              [pendingConfirm.group]: motifsDraft[pendingConfirm.group].filter(
                (_, i) => i !== pendingConfirm.index
              ),
            };
            setMotifsDraft(nextMotifsDraft);
            persistActsAndMotifs(settingsDraft, nextMotifsDraft, {
              immediateServer: true,
              toastMessage: "Motif supprimé",
            });
          } else if (pendingConfirm.kind === "reset_category") {
            executeResetCategoryActs(pendingConfirm.tab);
          }
          setPendingConfirm(null);
        }}
        onCancel={() => setPendingConfirm(null)}
        type={pendingConfirm?.kind === "reset_category" ? "warning" : "danger"}
        lang="fr"
        zIndex={3000}
      />
    </div>
  );
}
