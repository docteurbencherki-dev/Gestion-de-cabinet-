import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Plus, RotateCcw, Settings, Trash2, X } from "lucide-react";
import { useCurrency, useOdfTheme, useSettings } from "../../context/SettingsContext";
import { parseActPriceInputs, readStoredQuickPrices } from "../../lib/quickActsConfig";
import {
  ESTHETIQUE_ACTS_UPDATED_EVENT,
  ESTHETIQUE_SUBTYPE_KEYS,
  EsthetiqueCustomActItem,
  EsthetiqueSubTypeActsMap,
  EsthetiqueSubTypeKey,
  buildDefaultEsthetiqueActsForSubType,
  loadEsthetiqueSubTypeActsMap,
  saveEsthetiqueSubTypeActsMap,
} from "../../lib/esthetiqueActsConfig";
import ConfirmDialog from "../ui/ConfirmDialog";

interface DraftEsthetiqueActRow {
  id: string;
  name: string;
  priceInputs: string[];
}

type DraftMap = Record<EsthetiqueSubTypeKey, DraftEsthetiqueActRow[]>;

interface EsthetiqueActsSettingsModalProps {
  isOpen: boolean;
  initialTab?: EsthetiqueSubTypeKey;
  onClose: () => void;
}

function makeDraftFromMap(map: EsthetiqueSubTypeActsMap): DraftMap {
  const buildRows = (
    items: EsthetiqueCustomActItem[],
    subType: EsthetiqueSubTypeKey
  ): DraftEsthetiqueActRow[] =>
    items.map((item, idx) => ({
      id: `${subType}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
      name: item.name,
      priceInputs:
        item.prices && item.prices.length > 0
          ? item.prices.map((p) => String(p))
          : ["0"],
    }));

  return {
    Facette: buildRows(map.Facette, "Facette"),
    Blanchiment: buildRows(map.Blanchiment, "Blanchiment"),
    "Composite esthétique": buildRows(
      map["Composite esthétique"],
      "Composite esthétique"
    ),
    "Bijou dentaire": buildRows(map["Bijou dentaire"], "Bijou dentaire"),
    Gingivoplastie: buildRows(map.Gingivoplastie, "Gingivoplastie"),
  };
}

export default function EsthetiqueActsSettingsModal({
  isOpen,
  initialTab = "Facette",
  onClose,
}: EsthetiqueActsSettingsModalProps) {
  const currency = useCurrency();
  const odfTheme = useOdfTheme();
  const { receptionSettings, setReceptionSettings } = useSettings();
  const storedQuickPrices = useMemo(() => readStoredQuickPrices(), []);

  const [activeTab, setActiveTab] = useState<EsthetiqueSubTypeKey>(initialTab);
  const [draftMap, setDraftMap] = useState<DraftMap>(() =>
    makeDraftFromMap(
      loadEsthetiqueSubTypeActsMap(
        receptionSettings?.interfaceConfig?.waitingRoom
          ?.customEsthetiqueSubTypeActs
      )
    )
  );
  const [newActInput, setNewActInput] = useState<{
    name: string;
    prices: string[];
  }>({ name: "", prices: [""] });
  const [pendingConfirm, setPendingConfirm] = useState<
    | { kind: "delete_act"; rowId: string; label: string }
    | { kind: "reset_tab"; tab: EsthetiqueSubTypeKey }
    | null
  >(null);

  const latestSettingsRef = useRef(receptionSettings);
  latestSettingsRef.current = receptionSettings;
  const saveDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingServerSettingsRef = useRef<typeof receptionSettings | null>(null);
  const isSelfPersistingRef = useRef(false);

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab(initialTab);
    setNewActInput({ name: "", prices: [""] });
    const loaded = loadEsthetiqueSubTypeActsMap(
      latestSettingsRef.current?.interfaceConfig?.waitingRoom
        ?.customEsthetiqueSubTypeActs
    );
    setDraftMap(makeDraftFromMap(loaded));
  }, [isOpen, initialTab]);

  useEffect(() => {
    const syncExternal = () => {
      if (isSelfPersistingRef.current) return;
      const loaded = loadEsthetiqueSubTypeActsMap(
        latestSettingsRef.current?.interfaceConfig?.waitingRoom
          ?.customEsthetiqueSubTypeActs
      );
      setDraftMap(makeDraftFromMap(loaded));
    };
    window.addEventListener(ESTHETIQUE_ACTS_UPDATED_EVENT, syncExternal);
    return () => {
      window.removeEventListener(ESTHETIQUE_ACTS_UPDATED_EVENT, syncExternal);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (saveDebounceRef.current) {
        clearTimeout(saveDebounceRef.current);
        saveDebounceRef.current = null;
      }
      if (pendingServerSettingsRef.current) {
        const toSend = pendingServerSettingsRef.current;
        pendingServerSettingsRef.current = null;
        fetch("/api/settings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(toSend),
        }).catch(() => {});
      }
    };
  }, []);

  const persistDraftMap = (
    nextDraft: DraftMap,
    options?: { immediateServer?: boolean }
  ) => {
    const nextMap: EsthetiqueSubTypeActsMap = {
      Facette: [],
      Blanchiment: [],
      "Composite esthétique": [],
      "Bijou dentaire": [],
      Gingivoplastie: [],
    };

    for (const key of ESTHETIQUE_SUBTYPE_KEYS) {
      nextMap[key] = (nextDraft[key] || [])
        .filter((row) => row.name.trim().length > 0)
        .map((row) => {
          const parsedPrices = parseActPriceInputs(
            row.priceInputs,
            storedQuickPrices
          );
          const firstPos = parsedPrices.find((p) => p > 0);
          return {
            name: row.name.trim(),
            category: "Esthétique",
            prices: parsedPrices,
            defaultPrice: firstPos ?? parsedPrices[0] ?? 0,
          };
        });
    }

    isSelfPersistingRef.current = true;
    try {
      saveEsthetiqueSubTypeActsMap(nextMap);
    } finally {
      isSelfPersistingRef.current = false;
    }

    const currentSettings = latestSettingsRef.current;
    const nextSettings: typeof currentSettings = {
      ...currentSettings,
      interfaceConfig: {
        ...currentSettings?.interfaceConfig,
        waitingRoom: {
          ...currentSettings?.interfaceConfig?.waitingRoom,
          customEsthetiqueSubTypeActs: nextMap,
        },
      },
    };
    latestSettingsRef.current = nextSettings;
    setReceptionSettings(nextSettings);

    if (saveDebounceRef.current) {
      clearTimeout(saveDebounceRef.current);
      saveDebounceRef.current = null;
    }
    if (options?.immediateServer) {
      pendingServerSettingsRef.current = null;
      fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nextSettings),
      }).catch(() => {});
    } else {
      pendingServerSettingsRef.current = nextSettings;
      saveDebounceRef.current = setTimeout(() => {
        saveDebounceRef.current = null;
        if (pendingServerSettingsRef.current) {
          const toSend = pendingServerSettingsRef.current;
          pendingServerSettingsRef.current = null;
          fetch("/api/settings", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(toSend),
          }).catch(() => {});
        }
      }, 300);
    }
  };

  const handleCloseModal = () => {
    if (saveDebounceRef.current) {
      clearTimeout(saveDebounceRef.current);
      saveDebounceRef.current = null;
    }
    if (pendingServerSettingsRef.current) {
      const toSend = pendingServerSettingsRef.current;
      pendingServerSettingsRef.current = null;
      fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(toSend),
      }).catch(() => {});
    }
    onClose();
  };

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !pendingConfirm) {
        e.stopPropagation();
        handleCloseModal();
      }
    };
    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [isOpen, pendingConfirm]);

  const handleAddAct = () => {
    const cleanName = (newActInput.name || "").trim();
    if (!cleanName) return;
    const cleanedPrices = (newActInput.prices || [])
      .map((p) => p.replace(/\D/g, ""))
      .filter(Boolean);
    const priceInputs = cleanedPrices.length > 0 ? cleanedPrices : ["0"];

    const newRow: DraftEsthetiqueActRow = {
      id: `${activeTab}-new-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      priceInputs,
    };

    const nextDraft: DraftMap = {
      ...draftMap,
      [activeTab]: [...(draftMap[activeTab] || []), newRow],
    };
    setDraftMap(nextDraft);
    setNewActInput({ name: "", prices: [""] });
    persistDraftMap(nextDraft, { immediateServer: true });
  };

  const handleDeleteRow = (rowId: string) => {
    const nextDraft: DraftMap = {
      ...draftMap,
      [activeTab]: (draftMap[activeTab] || []).filter((r) => r.id !== rowId),
    };
    setDraftMap(nextDraft);
    persistDraftMap(nextDraft, { immediateServer: true });
  };

  const handleResetTab = (tab: EsthetiqueSubTypeKey) => {
    const defaults = buildDefaultEsthetiqueActsForSubType(tab);
    const nextDraft: DraftMap = {
      ...draftMap,
      [tab]: defaults.map((item, idx) => ({
        id: `${tab}-reset-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        name: item.name,
        priceInputs:
          item.prices.length > 0 ? item.prices.map((p) => String(p)) : ["0"],
      })),
    };
    setDraftMap(nextDraft);
    persistDraftMap(nextDraft, { immediateServer: true });
  };

  if (!isOpen) return null;

  const activeRows = draftMap[activeTab] || [];

  const modalNode = (
    <>
      <div
        dir="ltr"
        onClick={handleCloseModal}
        className="fixed inset-0 z-[260] bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-2 sm:p-5 animate-in fade-in duration-150 select-auto"
      >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="esthetique-acts-settings-title"
        onClick={(e) => e.stopPropagation()}
        className={`bg-white w-full max-w-5xl h-[92vh] rounded-3xl shadow-2xl border ${odfTheme.cardBorder} overflow-hidden flex flex-col animate-in zoom-in-95 duration-150`}
      >
        <div
          className={`px-5 sm:px-6 py-3.5 ${odfTheme.appTheme.settingsHeaderBg} text-white flex items-center justify-between gap-3 shrink-0 border-b border-white/15`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              <Settings size={18} />
            </div>
            <div className="min-w-0">
              <h4
                id="esthetique-acts-settings-title"
                className="text-sm sm:text-base font-black uppercase tracking-wider truncate"
              >
                Paramètres des actes — Esthétique
              </h4>
              <p
                className={`text-[11px] font-medium truncate ${odfTheme.appTheme.modalSubText}`}
              >
                Modifier les actes réalisés et tarifs (Facette, Blanchiment, Composite esthétique, Bijou dentaire, Gingivoplastie)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleCloseModal}
            className="w-8 h-8 rounded-xl bg-white/15 hover:bg-rose-600 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
            title="Fermer"
            aria-label="Fermer"
          >
            <X size={16} />
          </button>
        </div>

        <div
          className={`px-5 sm:px-6 pt-3.5 pb-2.5 bg-white border-b ${odfTheme.subBorder} shrink-0`}
        >
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
            {ESTHETIQUE_SUBTYPE_KEYS.map((key) => {
              const isActive = activeTab === key;
              const count = (draftMap[key] || []).length;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setActiveTab(key);
                    setNewActInput({ name: "", prices: [""] });
                  }}
                  className={`px-3 py-2.5 rounded-xl border-2 text-xs sm:text-sm font-black transition-all cursor-pointer flex items-center justify-between gap-2 ${
                    isActive
                      ? `${odfTheme.solidBg} border-transparent text-white shadow-md ${odfTheme.ringActive}`
                      : `bg-white ${odfTheme.subBorder} text-slate-700 ${odfTheme.hoverCardBorder} ${odfTheme.hoverSoftBg}`
                  }`}
                >
                  <span className="truncate">{key}</span>
                  <span
                    className={`px-2 py-0.5 rounded-lg text-[11px] font-black tabular-nums shrink-0 ${
                      isActive
                        ? "bg-white/20 text-white"
                        : `${odfTheme.softBg} ${odfTheme.accentText}`
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div
          className={`flex-1 overflow-y-auto p-4 sm:p-6 ${odfTheme.appTheme.settingsBgClass}`}
        >
          <div
            className={`rounded-2xl border-2 ${odfTheme.cardBorder} bg-white/85 shadow-xs overflow-hidden`}
          >
            <div
              className={`px-4 py-2.5 ${odfTheme.cardHeaderBg} text-white flex items-center justify-between gap-2`}
            >
              <span className="text-xs sm:text-sm font-black uppercase tracking-wider truncate">
                Actes — {activeTab}
              </span>
              <span className="text-[11px] font-black bg-white/20 text-white border border-white/25 px-2.5 py-0.5 rounded-lg tabular-nums shrink-0">
                {activeRows.length}
              </span>
            </div>

            <div className="p-3.5 sm:p-5 space-y-3.5">
              {activeRows.length === 0 ? (
                <div
                  className={`py-8 text-center text-xs font-semibold text-slate-500 bg-white rounded-xl border border-dashed ${odfTheme.cardBorder}`}
                >
                  Aucun acte configuré pour {activeTab}.
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                  {activeRows.map((row) => (
                    <div
                      key={row.id}
                      className={`rounded-2xl bg-white border ${odfTheme.subBorder} shadow-2xs p-3 space-y-2`}
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={row.name}
                          onChange={(e) => {
                            const val = e.target.value;
                            const nextDraft: DraftMap = {
                              ...draftMap,
                              [activeTab]: draftMap[activeTab].map((item) =>
                                item.id === row.id ? { ...item, name: val } : item
                              ),
                            };
                            setDraftMap(nextDraft);
                            persistDraftMap(nextDraft);
                          }}
                          placeholder="Nom de l'acte réalisé..."
                          className={`flex-1 min-w-0 h-9 px-3 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm font-bold text-slate-900 ${odfTheme.focusBorder} outline-none transition-all`}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setPendingConfirm({
                              kind: "delete_act",
                              rowId: row.id,
                              label: row.name.trim() || "cet acte",
                            })
                          }
                          className="w-9 h-9 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                          title="Supprimer cet acte"
                          aria-label="Supprimer cet acte"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 mr-1">
                        Tarifs ({currency}) :
                      </span>
                      {row.priceInputs.map((pStr, pIdx) => (
                        <div
                          key={`${row.id}-price-${pIdx}`}
                          className="inline-flex items-center bg-slate-50 border border-slate-200 rounded-lg overflow-hidden"
                        >
                          <input
                            type="text"
                            inputMode="numeric"
                            value={pStr}
                            onChange={(e) => {
                              const cleaned = e.target.value.replace(/\D/g, "");
                              const nextDraft: DraftMap = {
                                ...draftMap,
                                [activeTab]: draftMap[activeTab].map((item) => {
                                  if (item.id !== row.id) return item;
                                  const nextPrices = item.priceInputs.map(
                                    (p, i) => (i === pIdx ? cleaned : p)
                                  );
                                  return { ...item, priceInputs: nextPrices };
                                }),
                              };
                              setDraftMap(nextDraft);
                              persistDraftMap(nextDraft);
                            }}
                            placeholder="0"
                            className="w-20 h-7 px-2 bg-transparent text-xs font-extrabold text-slate-800 outline-none text-right tabular-nums"
                          />
                          {row.priceInputs.length > 1 && (
                            <button
                              type="button"
                              onClick={() => {
                                const nextDraft: DraftMap = {
                                  ...draftMap,
                                  [activeTab]: draftMap[activeTab].map(
                                    (item) => {
                                      if (item.id !== row.id) return item;
                                      return {
                                        ...item,
                                        priceInputs: item.priceInputs.filter(
                                          (_, i) => i !== pIdx
                                        ),
                                      };
                                    }
                                  ),
                                };
                                setDraftMap(nextDraft);
                                persistDraftMap(nextDraft, {
                                  immediateServer: true,
                                });
                              }}
                              className="w-6 h-7 flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                              title="Retirer ce tarif"
                            >
                              <X size={12} />
                            </button>
                          )}
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          const nextDraft: DraftMap = {
                            ...draftMap,
                            [activeTab]: draftMap[activeTab].map((item) =>
                              item.id === row.id
                                ? {
                                    ...item,
                                    priceInputs: [...item.priceInputs, ""],
                                  }
                                : item
                            ),
                          };
                          setDraftMap(nextDraft);
                        }}
                        className="h-7 px-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
                        title="Ajouter un tarif rapide"
                      >
                        <Plus size={12} />
                        <span>Tarif</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className={`pt-3 mt-1 border-t ${odfTheme.subBorder} space-y-2`}>
              <label
                className={`block text-[11px] font-black uppercase tracking-wider ${odfTheme.accentText}`}
              >
                Ajouter un nouvel acte ({activeTab})
              </label>
              <div
                className={`p-3 rounded-2xl bg-white border ${odfTheme.subBorder} shadow-2xs space-y-2`}
              >
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newActInput.name}
                    onChange={(e) => {
                      const val = e.target.value;
                      setNewActInput((prev) => ({ ...prev, name: val }));
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddAct();
                      }
                    }}
                    placeholder="Nom du nouvel acte..."
                    className={`flex-1 min-w-0 h-9 px-3 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm font-bold text-slate-900 ${odfTheme.focusBorder} outline-none transition-all`}
                  />
                  <button
                    type="button"
                    onClick={handleAddAct}
                    disabled={!newActInput.name.trim()}
                    className={`h-9 px-4 rounded-xl ${odfTheme.solidBtnClass} disabled:opacity-40 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shrink-0`}
                  >
                    <Plus size={14} />
                    <span>Ajouter</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 mr-1">
                    Tarifs initiaux ({currency}) :
                  </span>
                  {newActInput.prices.map((pStr, pIdx) => (
                    <div
                      key={`new-esth-price-${pIdx}`}
                      className="inline-flex items-center bg-slate-50 border border-slate-200 rounded-lg overflow-hidden"
                    >
                      <input
                        type="text"
                        inputMode="numeric"
                        value={pStr}
                        onChange={(e) => {
                          const cleaned = e.target.value.replace(/\D/g, "");
                          setNewActInput((prev) => ({
                            ...prev,
                            prices: prev.prices.map((p, i) =>
                              i === pIdx ? cleaned : p
                            ),
                          }));
                        }}
                        placeholder="0"
                        className="w-20 h-7 px-2 bg-transparent text-xs font-extrabold text-slate-800 outline-none text-right tabular-nums"
                      />
                      {newActInput.prices.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setNewActInput((prev) => ({
                              ...prev,
                              prices: prev.prices.filter((_, i) => i !== pIdx),
                            }))
                          }
                          className="w-6 h-7 flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          title="Retirer ce tarif"
                        >
                          <X size={12} />
                        </button>
                      )}
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      setNewActInput((prev) => ({
                        ...prev,
                        prices: [...prev.prices, ""],
                      }))
                    }
                    className="h-7 px-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <Plus size={12} />
                    <span>Tarif</span>
                  </button>
                </div>
              </div>
            </div>
            </div>
          </div>
        </div>

        <div
          className={`px-5 sm:px-6 py-3 bg-white border-t ${odfTheme.subBorder} flex flex-wrap items-center justify-between gap-3 shrink-0`}
        >
          <button
            type="button"
            onClick={() =>
              setPendingConfirm({ kind: "reset_tab", tab: activeTab })
            }
            className="h-9 px-3.5 rounded-xl bg-white hover:bg-amber-50 text-amber-700 border border-amber-300 text-xs font-black flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RotateCcw size={14} />
            <span>Réinitialiser {activeTab}</span>
          </button>

          <div className="flex items-center gap-3 ml-auto">
            <span className="hidden sm:inline text-[11px] font-semibold text-emerald-700">
              Enregistrement automatique activé
            </span>
            <button
              type="button"
              onClick={handleCloseModal}
              className={`h-9 px-5 rounded-xl ${odfTheme.solidBtnClass} text-xs font-black uppercase tracking-wider transition-colors cursor-pointer shadow-xs`}
            >
              Fermer
            </button>
          </div>
        </div>
        </div>
      </div>

      {pendingConfirm && (
        <ConfirmDialog
          isOpen={true}
          title={
            pendingConfirm.kind === "delete_act"
              ? "Supprimer cet acte ?"
              : `Réinitialiser « ${pendingConfirm.tab} » ?`
          }
          message={
            pendingConfirm.kind === "delete_act"
              ? `Voulez-vous vraiment supprimer l'acte « ${pendingConfirm.label} » de la liste ?`
              : `Les actes et tarifs de « ${pendingConfirm.tab} » seront restaurés aux valeurs par défaut.`
          }
          type={pendingConfirm.kind === "delete_act" ? "danger" : "warning"}
          lang="fr"
          zIndex={10000}
          onConfirm={() => {
            if (pendingConfirm.kind === "delete_act") {
              handleDeleteRow(pendingConfirm.rowId);
            } else {
              handleResetTab(pendingConfirm.tab);
            }
            setPendingConfirm(null);
          }}
          onCancel={() => setPendingConfirm(null)}
        />
      )}
    </>
  );

  return typeof document !== "undefined"
    ? createPortal(modalNode, document.body)
    : modalNode;
}
