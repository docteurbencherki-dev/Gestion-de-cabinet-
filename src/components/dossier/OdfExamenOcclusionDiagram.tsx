import React, { useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { ODFDossierData } from "../../types";
import odfIntraoralOcclusionImg from "../../assets/images/odf_intraoral_occlusion_1795511968199.jpg";
import { getOdfTerm } from "../../lib/translations";
import { useOdfTheme } from "../../context/SettingsContext";

type OcclusionData = ODFDossierData["examenRelationsOcclusion"];
type Tone = "good" | "warn" | "alert" | "neutral";

const MALOCCLUSION_OPTIONS = [
  "Béance",
  "Articulé croisé",
  "Supraclusion",
  "Bout à bout",
  "Inversion d'occlusion",
  "Latérodéviation",
] as const;

function getToneClasses(
  tone: Tone,
  neutralHoverClass = "hover:bg-slate-200/70"
): {
  button: string;
  badge: string;
} {
  if (tone === "neutral") {
    return {
      button: `bg-slate-100 ${neutralHoverClass} text-slate-500 border-slate-300 border-dashed`,
      badge: "bg-slate-500 text-white border-slate-500",
    };
  }
  if (tone === "good") {
    return {
      button:
        "bg-[#b1eace] hover:bg-[#9edfc1] text-[#063820] border-[#0f2e22]/80",
      badge: "bg-emerald-600 text-white border-emerald-600",
    };
  }
  if (tone === "warn") {
    return {
      button:
        "bg-[#fbbf24] hover:bg-[#f5b00b] text-[#3a2204] border-[#3d2506]/80",
      badge: "bg-amber-500 text-white border-amber-500",
    };
  }
  return {
    button:
      "bg-[#f78ea5] hover:bg-[#f37792] text-[#350512] border-[#3b0b18]/85",
    badge: "bg-rose-600 text-white border-rose-600",
  };
}

function cycleValue<T extends string>(
  current: string,
  options: readonly T[]
): T | "" {
  const idx = options.indexOf(current as T);
  if (idx === -1) return options[0];
  if (idx === options.length - 1) return "";
  return options[idx + 1];
}

interface CompactControlProps<T extends string> {
  value: T;
  tone: Tone;
  onClick: () => void;
  formatLabel: (val: T) => string;
  clickTitle?: string;
  className?: string;
}

function CompactDiagramButton<T extends string>({
  value,
  tone,
  onClick,
  formatLabel,
  clickTitle = "Cliquer pour changer la valeur",
  className = "w-full",
}: CompactControlProps<T>) {
  const odfTheme = useOdfTheme();
  const { button } = getToneClasses(tone, odfTheme.hoverSoftBg);

  return (
    <button
      type="button"
      onClick={onClick}
      title={clickTitle}
      className={`${className} h-9 px-2.5 rounded-xl border-[1.5px] flex items-center justify-center transition-all cursor-pointer active:scale-[0.98] shadow-2xs ${button}`}
    >
      <span className="w-full text-center text-[10.5px] sm:text-[11px] font-black uppercase tracking-wide whitespace-nowrap truncate">
        {formatLabel(value)}
      </span>
    </button>
  );
}

export interface OdfExamenOcclusionDiagramProps {
  value: OcclusionData;
  onChange: (next: OcclusionData) => void;
  lang?: string;
}

export const OdfExamenOcclusionDiagram: React.FC<
  OdfExamenOcclusionDiagramProps
> = ({ value, onChange, lang = "fr" }) => {
  const odfTheme = useOdfTheme();
  const l = lang === "ar" ? "ar" : lang === "en" ? "en" : "fr";
  const clickTitle =
    l === "ar"
      ? "انقر لتغيير القيمة"
      : l === "en"
      ? "Click to change value"
      : "Cliquer pour changer la valeur";
  const [isMalocclusionPickerOpen, setIsMalocclusionPickerOpen] =
    useState(false);

  const getClasseTone = (val: string): Tone =>
    !val ? "neutral" : val === "Classe I" ? "good" : "alert";
  const getLigneMedianeTone = (val: string): Tone =>
    !val ? "neutral" : val === "Centrée" ? "good" : "alert";
  const getCourbeSpeeTone = (val: string): Tone =>
    !val ? "neutral" : val === "Profonde" ? "alert" : "good";

  const relMolaireDroitTone = getClasseTone(value.relationMolaireDroit);
  const relMolaireGaucheTone = getClasseTone(value.relationMolaireGauche);
  const relCanineDroitTone = getClasseTone(value.relationCanineDroit);
  const relCanineGaucheTone = getClasseTone(value.relationCanineGauche);
  const ligneMedianeTone = getLigneMedianeTone(value.ligneMediane);
  const courbeSpeeTone = getCourbeSpeeTone(value.courbeDeSpee);

  const activeMalocclusions = value.malocclusions || [];
  const malocclusionLabel =
    activeMalocclusions.length > 0
      ? activeMalocclusions.map((m) => getOdfTerm(m, l)).join(" + ")
      : "Malocclusions · Non choisies";
  const malocclusionTone: Tone =
    activeMalocclusions.length > 0 ? "alert" : "neutral";
  const malocclusionClasses = getToneClasses(
    malocclusionTone,
    odfTheme.hoverSoftBg
  );

  const toggleMalocclusion = (item: string) => {
    const exists = activeMalocclusions.includes(item);
    const nextList = exists
      ? activeMalocclusions.filter((x) => x !== item)
      : [...activeMalocclusions, item];
    onChange({
      ...value,
      malocclusions: nextList,
    });
  };

  const midlineX =
    value.ligneMediane === "À droite"
      ? 47
      : value.ligneMediane === "À gauche"
      ? 53
      : 50;
  const midlineColor =
    ligneMedianeTone === "neutral"
      ? "#94a3b8"
      : ligneMedianeTone === "good"
      ? "#eab308"
      : "#e11d48";
  const speeColor =
    courbeSpeeTone === "neutral"
      ? "#94a3b8"
      : courbeSpeeTone === "good"
      ? "#eab308"
      : "#e11d48";
  const speePath =
    value.courbeDeSpee === "Plate"
      ? "M 10 49.5 Q 50 50 90 49.5"
      : value.courbeDeSpee === "Profonde"
      ? "M 10 45.5 Q 50 56 90 45.5"
      : "M 10 47.5 Q 50 51.8 90 47.5";

  const dotColor = (tone: Tone) =>
    tone === "neutral" ? "#94a3b8" : tone === "good" ? "#10b981" : "#e11d48";

  return (
    <div className="space-y-3">
      {/* 1. HAUT & CENTRE : Ligne médiane + Schéma à gauche | Droit & Gauche (Molaire / Canine) à droite */}
      <div className="flex flex-col sm:flex-row items-center sm:items-end justify-center gap-3">
        {/* Colonne gauche : Ligne médiane directement au-dessus du schéma dentaire */}
        <div className="w-40 sm:w-44 shrink-0 flex flex-col items-center">
          <CompactDiagramButton
            value={value.ligneMediane}
            tone={ligneMedianeTone}
            className="w-full"
            clickTitle={clickTitle}
            formatLabel={(v) =>
              !v
                ? "Ligne médiane · Non choisie"
                : l === "ar"
                ? `الخط المتوسط · ${getOdfTerm(v, l)}`
                : l === "en"
                ? `Midline · ${getOdfTerm(v, l)}`
                : `Ligne médiane · ${v}`
            }
            onClick={() =>
              onChange({
                ...value,
                ligneMediane: cycleValue(value.ligneMediane, [
                  "Centrée",
                  "À droite",
                  "À gauche",
                ] as const),
              })
            }
          />
          <div
            className="w-0.5 h-2.5 border-l-2 border-dashed"
            style={{ borderColor: midlineColor }}
          />

          {/* Illustration intra-orale + repères occlusaux SVG */}
          <div className="relative w-40 sm:w-44 aspect-square rounded-xl overflow-hidden bg-white border border-slate-200 shrink-0 shadow-2xs">
            <img
              src={odfIntraoralOcclusionImg}
              alt="Examen clinique des relations et de l'occlusion"
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain"
            />
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full pointer-events-none"
              aria-hidden="true"
            >
              {/* Ligne médiane inter-incisive */}
              <line
                x1={midlineX}
                y1="14"
                x2={midlineX}
                y2="86"
                stroke={midlineColor}
                strokeWidth="1.5"
                strokeDasharray="3.2 2.2"
              />

              {/* Courbe de Spee */}
              <path
                d={speePath}
                fill="none"
                stroke={speeColor}
                strokeWidth="1.45"
                strokeLinecap="round"
              />

              {/* Repères Molaire & Canine Droit (gauche écran) */}
              <circle
                cx="11"
                cy="48.5"
                r="2.2"
                fill={dotColor(relMolaireDroitTone)}
                stroke="#ffffff"
                strokeWidth="0.9"
              />
              <circle
                cx="25.5"
                cy="49.5"
                r="2.2"
                fill={dotColor(relCanineDroitTone)}
                stroke="#ffffff"
                strokeWidth="0.9"
              />

              {/* Repères Canine & Molaire Gauche (droite écran) */}
              <circle
                cx="74.5"
                cy="49.5"
                r="2.2"
                fill={dotColor(relCanineGaucheTone)}
                stroke="#ffffff"
                strokeWidth="0.9"
              />
              <circle
                cx="89"
                cy="48.5"
                r="2.2"
                fill={dotColor(relMolaireGaucheTone)}
                stroke="#ffffff"
                strokeWidth="0.9"
              />
            </svg>
          </div>
        </div>

        {/* Colonne droite : En-têtes Droit / Gauche + Relations Molaire & Canine */}
        <div className="flex-1 w-full min-w-0 flex flex-col justify-center gap-2.5 sm:min-h-[176px]">
          <div className="grid grid-cols-2 gap-2.5">
            <div className={`text-center py-1 rounded-lg bg-white/85 border ${odfTheme.subBorder} text-[10.5px] font-black uppercase tracking-wider ${odfTheme.accentText} shadow-2xs`}>
              {l === "ar" ? "الأيمن" : l === "en" ? "Right" : "Droit"}
            </div>
            <div className={`text-center py-1 rounded-lg bg-white/85 border ${odfTheme.subBorder} text-[10.5px] font-black uppercase tracking-wider ${odfTheme.accentText} shadow-2xs`}>
              {l === "ar" ? "الأيسر" : l === "en" ? "Left" : "Gauche"}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <CompactDiagramButton
              value={value.relationMolaireDroit}
              tone={relMolaireDroitTone}
              clickTitle={clickTitle}
              formatLabel={(v) =>
                !v
                  ? "Molaire · Non choisie"
                  : l === "ar"
                  ? `الرحى · ${getOdfTerm(v, l)}`
                  : l === "en"
                  ? `Molar · ${getOdfTerm(v, l)}`
                  : `Molaire · ${v}`
              }
              onClick={() =>
                onChange({
                  ...value,
                  relationMolaireDroit: cycleValue(
                    value.relationMolaireDroit,
                    ["Classe I", "Classe II", "Classe III"] as const
                  ),
                })
              }
            />
            <CompactDiagramButton
              value={value.relationMolaireGauche}
              tone={relMolaireGaucheTone}
              clickTitle={clickTitle}
              formatLabel={(v) =>
                !v
                  ? "Molaire · Non choisie"
                  : l === "ar"
                  ? `الرحى · ${getOdfTerm(v, l)}`
                  : l === "en"
                  ? `Molar · ${getOdfTerm(v, l)}`
                  : `Molaire · ${v}`
              }
              onClick={() =>
                onChange({
                  ...value,
                  relationMolaireGauche: cycleValue(
                    value.relationMolaireGauche,
                    ["Classe I", "Classe II", "Classe III"] as const
                  ),
                })
              }
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <CompactDiagramButton
              value={value.relationCanineDroit}
              tone={relCanineDroitTone}
              clickTitle={clickTitle}
              formatLabel={(v) =>
                !v
                  ? "Canine · Non choisie"
                  : l === "ar"
                  ? `الناب · ${getOdfTerm(v, l)}`
                  : l === "en"
                  ? `Canine · ${getOdfTerm(v, l)}`
                  : `Canine · ${v}`
              }
              onClick={() =>
                onChange({
                  ...value,
                  relationCanineDroit: cycleValue(value.relationCanineDroit, [
                    "Classe I",
                    "Classe II",
                    "Classe III",
                  ] as const),
                })
              }
            />
            <CompactDiagramButton
              value={value.relationCanineGauche}
              tone={relCanineGaucheTone}
              clickTitle={clickTitle}
              formatLabel={(v) =>
                !v
                  ? "Canine · Non choisie"
                  : l === "ar"
                  ? `الناب · ${getOdfTerm(v, l)}`
                  : l === "en"
                  ? `Canine · ${getOdfTerm(v, l)}`
                  : `Canine · ${v}`
              }
              onClick={() =>
                onChange({
                  ...value,
                  relationCanineGauche: cycleValue(
                    value.relationCanineGauche,
                    ["Classe I", "Classe II", "Classe III"] as const
                  ),
                })
              }
            />
          </div>
        </div>
      </div>

      {/* 2. BAS : Ligne pointillée + Courbe de Spee / Malocclusion & Overjet / Overbite aérés */}
      <div className="pt-2.5 border-t border-dashed border-amber-400/90 space-y-2.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-center">
          <CompactDiagramButton
            value={value.courbeDeSpee}
            tone={courbeSpeeTone}
            clickTitle={clickTitle}
            formatLabel={(v) =>
              !v
                ? "Spee · Non choisie"
                : l === "ar"
                ? `منحنى سبي · ${getOdfTerm(v, l)}`
                : l === "en"
                ? `Curve of Spee · ${getOdfTerm(v, l)}`
                : `Spee · ${v}`
            }
            onClick={() =>
              onChange({
                ...value,
                courbeDeSpee: cycleValue(value.courbeDeSpee, [
                  "Plate",
                  "Moyenne",
                  "Profonde",
                ] as const),
              })
            }
          />

          <button
            type="button"
            onClick={() => setIsMalocclusionPickerOpen((prev) => !prev)}
            title={malocclusionLabel}
            className={`w-full h-9 px-2.5 rounded-xl border-[1.5px] flex items-center justify-between gap-1.5 transition-all cursor-pointer active:scale-[0.98] shadow-2xs ${malocclusionClasses.button}`}
          >
            <span className="flex-1 text-center text-[10.5px] sm:text-[11px] font-black uppercase tracking-wide whitespace-nowrap truncate">
              {activeMalocclusions.length > 0
                ? malocclusionLabel
                : "Malocclusions · Non choisies"}
            </span>
            <ChevronDown
              size={13}
              className={`shrink-0 transition-transform ${
                isMalocclusionPickerOpen ? "rotate-180" : ""
              }`}
            />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5 items-center">
          <label className={`h-9 px-3 rounded-xl bg-white border border-white flex items-center justify-between gap-2 shadow-2xs focus-within:ring-2 ${odfTheme.focusWithinInput}`}>
            <span className={`text-[10.5px] font-extrabold uppercase tracking-wide ${odfTheme.accentText} whitespace-nowrap`}>
              {l === "ar" ? "البروز الأفقي" : "Overjet"}
            </span>
            <span className="flex items-center gap-1" dir="ltr">
              <input
                type="text"
                inputMode="decimal"
                value={value.overjet}
                onChange={(e) =>
                  onChange({ ...value, overjet: e.target.value })
                }
                placeholder="—"
                className="w-12 text-right bg-transparent text-xs font-black font-mono tabular-nums text-slate-800 placeholder:text-slate-400 outline-none"
              />
              <span className="text-[10px] font-bold text-slate-500">
                {l === "ar" ? "مم" : "mm"}
              </span>
            </span>
          </label>

          <label className={`h-9 px-3 rounded-xl bg-white border border-white flex items-center justify-between gap-2 shadow-2xs focus-within:ring-2 ${odfTheme.focusWithinInput}`}>
            <span className={`text-[10.5px] font-extrabold uppercase tracking-wide ${odfTheme.accentText} whitespace-nowrap`}>
              {l === "ar" ? "التغطية العمودية" : "Overbite"}
            </span>
            <span className="flex items-center gap-1" dir="ltr">
              <input
                type="text"
                inputMode="decimal"
                value={value.overbite}
                onChange={(e) =>
                  onChange({ ...value, overbite: e.target.value })
                }
                placeholder="—"
                className="w-12 text-right bg-transparent text-xs font-black font-mono tabular-nums text-slate-800 placeholder:text-slate-400 outline-none"
              />
              <span className="text-[10px] font-bold text-slate-500">
                {l === "ar" ? "مم" : "mm"}
              </span>
            </span>
          </label>
        </div>

        {isMalocclusionPickerOpen && (
          <div className={`p-2 rounded-xl bg-slate-50 border ${odfTheme.subBorder} flex flex-wrap gap-1.5 shadow-2xs`}>
            <button
              type="button"
              onClick={() => {
                onChange({ ...value, malocclusions: [] });
                setIsMalocclusionPickerOpen(false);
              }}
              className="px-2 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wide border transition-colors cursor-pointer bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
            >
              {getOdfTerm("Aucune", l)}
            </button>
            {MALOCCLUSION_OPTIONS.map((opt) => {
              const selected = activeMalocclusions.includes(opt);
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => toggleMalocclusion(opt)}
                  className={`px-2 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wide border flex items-center gap-1 transition-colors cursor-pointer ${
                    selected
                      ? "bg-rose-600 text-white border-rose-600"
                      : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {selected && <Check size={10} strokeWidth={3} />}
                  <span>{getOdfTerm(opt, l)}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default OdfExamenOcclusionDiagram;
