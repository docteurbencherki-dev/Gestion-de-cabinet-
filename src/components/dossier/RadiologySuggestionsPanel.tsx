import React, { useState } from "react";
import { Check, Plus, Trash2 } from "lucide-react";

export interface RadiologySuggestionsPanelProps {
  selectedRadios: string[];
  setSelectedRadios: React.Dispatch<React.SetStateAction<string[]>>;
  customRadio: string;
  setCustomRadio: React.Dispatch<React.SetStateAction<string>>;
  standardRadios?: string[];
  radioNotes?: string;
  setRadioNotes?: (notes: string) => void;
}

const DEFAULT_RADIO_SUGGESTIONS = [
  "Panoramique dentaire (OPG)",
  "Scanner 3D (CBCT)",
  "Téléradiographie de Profil",
  "Téléradiographie de Face",
  "Bite-Wing (Interproximal)",
  "IRM des ATM",
  "Céphalométrie",
];

export const RadiologySuggestionsPanel: React.FC<RadiologySuggestionsPanelProps> = ({
  selectedRadios,
  setSelectedRadios,
  customRadio,
  setCustomRadio,
  standardRadios,
  radioNotes,
  setRadioNotes,
}) => {
  const [localCustom, setLocalCustom] = useState("");

  const handleToggleRadio = (radName: string) => {
    if (selectedRadios.includes(radName)) {
      setSelectedRadios(selectedRadios.filter((r) => r !== radName));
    } else {
      setSelectedRadios([...selectedRadios, radName]);
    }
  };

  const handleAddCustom = () => {
    const trimmed = localCustom.trim();
    if (!trimmed) return;
    if (!selectedRadios.includes(trimmed)) {
      setSelectedRadios([...selectedRadios, trimmed]);
    }
    setLocalCustom("");
  };

  return (
    <div className="w-full flex flex-col shrink-0 select-none">
      {/* Title placed alone above the options card, aligned with Aperçu bar on the right */}
      <div className="w-full flex items-center justify-between pb-1.5 px-1 select-none shrink-0 h-[34px]">
        <div className="flex items-center gap-2">
          <span className="text-xs font-black uppercase tracking-wider text-blue-600">
            Examens Radiologiques
          </span>
          {selectedRadios.length > 0 && (
            <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">
              {selectedRadios.length}
            </span>
          )}
        </div>
        {selectedRadios.length > 0 && (
          <button
            type="button"
            onClick={() => setSelectedRadios([])}
            className="text-xs font-black text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 px-2.5 py-1 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 shadow-xs uppercase tracking-wider"
            title="Effacer toutes les sélections"
          >
            <Trash2 size={13} className="stroke-[2.5]" />
            <span>Effacer</span>
          </button>
        )}
      </div>

      {/* The Card containing the boxes */}
      <div className="w-full bg-white rounded-2xl p-3.5 md:p-4 border border-slate-200/90 shadow-lg flex flex-col shrink-0 text-slate-800 overflow-hidden">
        {/* Tinted background container for the radio suggestions table/list */}
        <div className="p-2.5 bg-slate-100/90 rounded-2xl border border-slate-200/90 space-y-2 overflow-y-auto max-h-[380px] custom-scrollbar">
          {DEFAULT_RADIO_SUGGESTIONS.map((rad, radIdx) => {
            const isSelected = selectedRadios.includes(rad);
            return (
              <button
                key={`${rad}-${radIdx}`}
                type="button"
                onClick={() => handleToggleRadio(rad)}
                className={`w-full text-left p-3 rounded-xl border transition-all flex items-center justify-between gap-2.5 cursor-pointer active:scale-[0.98] ${
                  isSelected
                    ? "bg-blue-600 border-blue-600 text-white font-black shadow-md shadow-blue-500/20"
                    : "bg-white hover:bg-blue-50/70 border-slate-200/90 hover:border-blue-400 text-slate-800 font-bold shadow-2xs"
                }`}
              >
                <span className="text-xs uppercase tracking-wide leading-snug">
                  {rad}
                </span>
                <div
                  className={`w-5 h-5 rounded-lg flex items-center justify-center shrink-0 transition-all ${
                    isSelected
                      ? "bg-white text-blue-600 shadow-xs"
                      : "border-2 border-slate-300 bg-slate-50"
                  }`}
                >
                  {isSelected && <Check size={13} className="stroke-[3]" />}
                </div>
              </button>
            );
          })}
        </div>

        {/* Custom Radio Input - spaced by one box height (~48px gap) */}
        <div className="mt-10 pt-3.5 border-t border-slate-200/90 shrink-0 space-y-2">
          <label className="text-[11px] font-black uppercase tracking-wider text-black block">
            Ajouter un examen personnalisé
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={localCustom}
              onChange={(e) => setLocalCustom(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddCustom();
                }
              }}
              placeholder="Autre prescription de radio..."
              className="flex-1 bg-slate-50 focus:bg-white border-2 border-slate-200 focus:border-blue-500 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 placeholder-slate-400 outline-none transition-all shadow-xs"
            />
            <button
              type="button"
              onClick={handleAddCustom}
              disabled={!localCustom.trim()}
              className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-md active:scale-95 flex items-center gap-1 cursor-pointer shrink-0"
            >
              <Plus size={14} className="stroke-[3]" />
              <span>Ajouter</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RadiologySuggestionsPanel;
