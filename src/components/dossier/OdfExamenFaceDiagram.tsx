import React from "react";
import { Check } from "lucide-react";
import { ODFDossierData } from "../../types";
import odfExamenFaceImg from "../../assets/images/odf_examen_face_1795511464703.jpg";
import { getOdfTerm } from "../../lib/translations";
import { useOdfTheme } from "../../context/SettingsContext";

type FaceData = ODFDossierData["examenDeFace"];
type Tone = "good" | "warn" | "alert" | "neutral";
type CombinedEgaliteOption =
  | "Des étages égaux"
  | "Étage inf. diminué"
  | "Étage inf. augmenté";

const COMBINED_EGALITE_OPTIONS: readonly CombinedEgaliteOption[] = [
  "Des étages égaux",
  "Étage inf. diminué",
  "Étage inf. augmenté",
] as const;

function getToneClasses(
  tone: Tone,
  neutralHoverClass = "hover:bg-slate-200/70"
): {
  button: string;
  iconText: string;
  badge: string;
} {
  if (tone === "neutral") {
    return {
      button: `bg-slate-100 ${neutralHoverClass} text-slate-500 border-slate-300 border-dashed`,
      iconText: "text-slate-500",
      badge: "bg-slate-500 text-white border-slate-500",
    };
  }
  if (tone === "good") {
    return {
      button:
        "bg-[#b1eace] hover:bg-[#9edfc1] text-[#063820] border-[#0f2e22]/80",
      iconText: "text-[#063820]",
      badge: "bg-emerald-600 text-white border-emerald-600",
    };
  }
  if (tone === "warn") {
    return {
      button:
        "bg-[#fbbf24] hover:bg-[#f5b00b] text-[#3a2204] border-[#3d2506]/80",
      iconText: "text-[#3a2204]",
      badge: "bg-amber-500 text-white border-amber-500",
    };
  }
  return {
    button:
      "bg-[#f78ea5] hover:bg-[#f37792] text-[#350512] border-[#3b0b18]/85",
    iconText: "text-[#350512]",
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

interface AnatomicalSmileProps {
  level: FaceData["sourireGingival"];
}

const AnatomicalSmileGraphic: React.FC<AnatomicalSmileProps> = ({ level }) => {
  const gumExposure = level === "Sévère" ? 13 : level === "Modéré" ? 8 : 3.5;

  return (
    <svg
      viewBox="0 0 180 74"
      fill="none"
      className="w-36 sm:w-40 h-auto mx-auto drop-shadow-2xs"
      aria-hidden="true"
    >
      {/* Lèvre supérieure */}
      <path
        d="M12 29C32 15 58 8 76 15C83 18 97 18 104 15C122 8 148 15 168 29C152 24 130 22 90 22C50 22 28 24 12 29Z"
        fill="#d98c82"
        stroke="#9f4e45"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Cavité buccale / Gencive */}
      <path
        d="M20 28C48 22 132 22 160 28C144 57 120 63 90 63C60 63 36 57 20 28Z"
        fill="#e78c8f"
        stroke="#9f4e45"
        strokeWidth="1.4"
      />
      {/* Gencive supérieure (hauteur varie selon Absent / Modéré / Sévère) */}
      <path
        d={`M26 27C52 23 128 23 154 27V${28 + gumExposure}C128 ${
          26 + gumExposure
        } 52 ${26 + gumExposure} 26 ${28 + gumExposure}Z`}
        fill="#f0999d"
      />
      {/* Dents supérieures */}
      <g transform={`translate(0, ${gumExposure - 3})`}>
        <rect x="77" y="27" width="12.5" height="17" rx="2.5" fill="#ffffff" stroke="#d4cbc6" strokeWidth="1" />
        <rect x="90.5" y="27" width="12.5" height="17" rx="2.5" fill="#ffffff" stroke="#d4cbc6" strokeWidth="1" />
        <rect x="65" y="27.5" width="11" height="15.5" rx="2.5" fill="#fcfaf9" stroke="#d4cbc6" strokeWidth="1" />
        <rect x="104" y="27.5" width="11" height="15.5" rx="2.5" fill="#fcfaf9" stroke="#d4cbc6" strokeWidth="1" />
        <rect x="54" y="28.5" width="10" height="14" rx="2.5" fill="#f7f3f1" stroke="#d4cbc6" strokeWidth="1" />
        <rect x="116" y="28.5" width="10" height="14" rx="2.5" fill="#f7f3f1" stroke="#d4cbc6" strokeWidth="1" />
        <rect x="44" y="29.5" width="9" height="12" rx="2.2" fill="#f2ece9" stroke="#d4cbc6" strokeWidth="1" />
        <rect x="127" y="29.5" width="9" height="12" rx="2.2" fill="#f2ece9" stroke="#d4cbc6" strokeWidth="1" />
      </g>
      {/* Dents inférieures */}
      <g>
        <rect x="78" y="49" width="11.5" height="10" rx="2" fill="#f8f5f3" stroke="#d4cbc6" strokeWidth="0.9" />
        <rect x="90.5" y="49" width="11.5" height="10" rx="2" fill="#f8f5f3" stroke="#d4cbc6" strokeWidth="0.9" />
        <rect x="67" y="48.5" width="10" height="9.5" rx="2" fill="#f4efec" stroke="#d4cbc6" strokeWidth="0.9" />
        <rect x="103" y="48.5" width="10" height="9.5" rx="2" fill="#f4efec" stroke="#d4cbc6" strokeWidth="0.9" />
      </g>
      {/* Lèvre inférieure */}
      <path
        d="M12 29C34 61 60 69 90 69C120 69 146 61 168 29C145 55 120 60 90 60C60 60 35 55 12 29Z"
        fill="#df958b"
        stroke="#9f4e45"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
};

interface CompactControlProps<T extends string> {
  value: T;
  tone: Tone;
  icon?: React.ReactNode;
  options: readonly T[];
  isExpanded: boolean;
  getOptionTone: (opt: string) => Tone;
  onClick: () => void;
  onSelectOption: (opt: T) => void;
  formatLabel?: (val: T) => string;
  formatOption?: (val: T) => string;
  clickTitle?: string;
  compactWidthClass?: string;
}

function CompactDiagramControl<T extends string>({
  value,
  tone,
  icon,
  options,
  isExpanded,
  getOptionTone,
  onClick,
  onSelectOption,
  formatLabel,
  formatOption,
  clickTitle = "Cliquer pour changer la valeur",
  compactWidthClass = "w-full",
}: CompactControlProps<T>) {
  const odfTheme = useOdfTheme();
  const { button, iconText } = getToneClasses(tone, odfTheme.hoverSoftBg);

  return (
    <div className={compactWidthClass}>
      <button
        type="button"
        onClick={onClick}
        title={clickTitle}
        className={`w-full h-9 px-2 rounded-xl border-[1.5px] flex items-center gap-1.5 transition-all cursor-pointer active:scale-[0.98] shadow-2xs ${button}`}
      >
        {icon && (
          <span
            className={`w-6 h-6 rounded-md bg-white flex items-center justify-center shrink-0 ${iconText}`}
          >
            {icon}
          </span>
        )}
        <span
          className={`flex-1 text-center text-[11px] font-black uppercase tracking-wide whitespace-nowrap truncate ${
            icon ? "pr-0.5" : ""
          }`}
        >
          {formatLabel ? formatLabel(value) : value}
        </span>
      </button>

      {isExpanded && (
        <div className={`mt-1 p-1 rounded-lg bg-slate-50 border ${odfTheme.subBorder} flex flex-wrap gap-1 shadow-2xs`}>
          {options.map((opt) => {
            const selected = opt === value;
            const optTone = getOptionTone(opt);
            return (
              <button
                key={opt}
                type="button"
                onClick={() => onSelectOption(opt)}
                className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide border flex items-center gap-0.5 transition-colors cursor-pointer whitespace-nowrap ${
                  selected
                    ? getToneClasses(optTone).badge
                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
                }`}
              >
                {selected && <Check size={9} strokeWidth={3} />}
                <span>{formatOption ? formatOption(opt) : opt}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export interface OdfExamenFaceDiagramProps {
  value: FaceData;
  isExpanded: boolean;
  onChange: (next: FaceData) => void;
  lang?: string;
}

export const OdfExamenFaceDiagram: React.FC<OdfExamenFaceDiagramProps> = ({
  value,
  isExpanded,
  onChange,
  lang = "fr",
}) => {
  const odfTheme = useOdfTheme();
  const l = lang === "ar" ? "ar" : lang === "en" ? "en" : "fr";
  const clickTitle =
    l === "ar"
      ? "انقر لتغيير القيمة"
      : l === "en"
      ? "Click to change value"
      : "Cliquer pour changer la valeur";
  const getSymetrieTone = (val: string): Tone =>
    !val ? "neutral" : val === "Symétrique" ? "good" : "alert";
  const getEgaliteTone = (val: string): Tone =>
    !val ? "neutral" : val === "Des étages égaux" ? "good" : "alert";
  const getSourireTone = (val: string): Tone =>
    !val
      ? "neutral"
      : val === "Absent"
      ? "good"
      : val === "Modéré"
      ? "warn"
      : "alert";

  const currentEgaliteOption: CombinedEgaliteOption | "" =
    value.etageInferieur === "Diminué"
      ? "Étage inf. diminué"
      : value.etageInferieur === "Augmenté"
      ? "Étage inf. augmenté"
      : value.egaliteEtages === "Inégaux"
      ? "Étage inf. augmenté"
      : value.egaliteEtages === "Égaux" || value.etageInferieur === "Normal"
      ? "Des étages égaux"
      : "";

  const applyCombinedEgalite = (opt: CombinedEgaliteOption | "") => {
    if (!opt) {
      onChange({ ...value, egaliteEtages: "", etageInferieur: "" });
    } else if (opt === "Des étages égaux") {
      onChange({ ...value, egaliteEtages: "Égaux", etageInferieur: "Normal" });
    } else if (opt === "Étage inf. diminué") {
      onChange({
        ...value,
        egaliteEtages: "Inégaux",
        etageInferieur: "Diminué",
      });
    } else {
      onChange({
        ...value,
        egaliteEtages: "Inégaux",
        etageInferieur: "Augmenté",
      });
    }
  };

  const symetrieTone = getSymetrieTone(value.symetrie);
  const egaliteTone = getEgaliteTone(currentEgaliteOption);
  const sourireTone = getSourireTone(value.sourireGingival);

  const midlineColor =
    symetrieTone === "neutral"
      ? "#94a3b8"
      : symetrieTone === "good"
      ? "#eab308"
      : "#e11d48";
  const thirdsLineColor =
    egaliteTone === "neutral"
      ? "#94a3b8"
      : egaliteTone === "good"
      ? "#eab308"
      : "#e11d48";

  return (
    <div className="space-y-3">
      {/* HAUT & CENTRE : Colonne Symétrie + Visage | Colonne Égalité des étages */}
      <div className="flex flex-col sm:flex-row items-center sm:items-end justify-center gap-2.5">
        {/* Colonne gauche : Symétrie directement au-dessus du portrait */}
        <div className="w-40 sm:w-44 shrink-0 flex flex-col items-center">
          <div className="w-full flex flex-col items-center">
            <CompactDiagramControl
              value={value.symetrie}
              tone={symetrieTone}
              options={["Symétrique", "Asymétrique"] as const}
              isExpanded={isExpanded}
              getOptionTone={getSymetrieTone}
              formatLabel={(v) =>
                v ? getOdfTerm(v, l) : "Symétrie · Non choisie"
              }
              formatOption={(o) => getOdfTerm(o, l)}
              clickTitle={clickTitle}
              compactWidthClass="w-full"
              onSelectOption={(symetrie) => onChange({ ...value, symetrie })}
              onClick={() =>
                onChange({
                  ...value,
                  symetrie: cycleValue(value.symetrie, [
                    "Symétrique",
                    "Asymétrique",
                  ] as const),
                })
              }
            />
          </div>

          <div
            className="w-0.5 h-2.5 border-l-2 border-dashed"
            style={{ borderColor: midlineColor }}
          />

          {/* Portrait clinique + lignes anatomiques superposées */}
          <div className="relative w-40 sm:w-44 aspect-square rounded-xl overflow-hidden bg-[#e8e8ea] border border-slate-200 shrink-0 shadow-2xs">
            <img
              src={odfExamenFaceImg}
              alt="Examen clinique de face"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full pointer-events-none"
              aria-hidden="true"
            >
              {/* Axe vertical médian (Symétrie) */}
              <line
                x1="50"
                y1="0"
                x2="50"
                y2="100"
                stroke={midlineColor}
                strokeWidth="1.5"
                strokeDasharray="3.2 2.4"
              />
              {/* Ligne supérieure des étages (Ophryon / Sourcils) */}
              <line
                x1="4"
                y1="38"
                x2="100"
                y2="38"
                stroke={thirdsLineColor}
                strokeWidth="1.35"
              />
              {/* Ligne moyenne des étages (Base du nez) */}
              <line
                x1="4"
                y1="60"
                x2="100"
                y2="60"
                stroke={thirdsLineColor}
                strokeWidth="1.35"
              />
              {/* Ligne inférieure des étages (Menton) */}
              <line
                x1="4"
                y1="83"
                x2="100"
                y2="83"
                stroke={thirdsLineColor}
                strokeWidth="1.35"
              />
            </svg>
          </div>
        </div>

        {/* Repères des 3 étages + Égalité des étages */}
        <div className="flex-1 w-full min-w-0 flex items-stretch gap-2 sm:min-h-[176px]">
          {/* Colonne des flèches Haut / Moyen / Bas */}
          <div className="flex flex-col justify-between py-2 shrink-0">
            <div className={`flex items-center gap-1 text-[11px] font-extrabold ${odfTheme.accentText}`}>
              <span>→</span>
              <span>{l === "ar" ? "العلوي" : l === "en" ? "Upper" : "Haut"}</span>
            </div>

            <div className={`flex items-center gap-1 text-[11px] font-extrabold ${odfTheme.accentText}`}>
              <span>→</span>
              <span>{l === "ar" ? "الأوسط" : l === "en" ? "Middle" : "Moyen"}</span>
            </div>

            <div className={`flex items-center gap-1 text-[11px] font-extrabold ${odfTheme.accentText}`}>
              <span>→</span>
              <span>{l === "ar" ? "السفلي" : l === "en" ? "Lower" : "Bas"}</span>
            </div>
          </div>

          {/* Accolade visuelle reliant les 3 étages */}
          <div className="hidden sm:flex flex-col justify-between py-3 w-3 shrink-0">
            <div
              className="h-full border-y-2 border-r-2 rounded-r-md"
              style={{ borderColor: `${odfTheme.primaryHex}b3` }}
            />
          </div>

          {/* Contrôle unique Égalité des étages */}
          <div className="flex-1 min-w-0 flex flex-col justify-center py-0.5">
            <CompactDiagramControl
              value={currentEgaliteOption}
              tone={egaliteTone}
              options={COMBINED_EGALITE_OPTIONS}
              isExpanded={isExpanded}
              getOptionTone={getEgaliteTone}
              formatLabel={(v) =>
                v ? getOdfTerm(v, l) : "Étages · Non choisis"
              }
              formatOption={(o) => getOdfTerm(o, l)}
              clickTitle={clickTitle}
              onSelectOption={(opt) => {
                if (opt) applyCombinedEgalite(opt);
              }}
              onClick={() =>
                applyCombinedEgalite(
                  cycleValue(currentEgaliteOption, COMBINED_EGALITE_OPTIONS)
                )
              }
            />
          </div>
        </div>
      </div>

      {/* 3. BAS : Ligne pointillée + Sourire Gingival aligné sous le visage */}
      <div className="pt-2.5 border-t border-dashed border-amber-400/90 flex flex-col sm:flex-row items-center gap-2.5">
        <div className="w-40 sm:w-44 shrink-0 flex justify-center">
          <AnatomicalSmileGraphic level={value.sourireGingival} />
        </div>

        <div className="flex-1 w-full min-w-0 flex justify-center sm:justify-start">
          <div className="w-full max-w-[260px]">
            <CompactDiagramControl
              value={value.sourireGingival}
              tone={sourireTone}
              formatLabel={(v) =>
                !v
                  ? "Sourire gingival · Non choisi"
                  : l === "ar"
                  ? `ابتسامة لثوية: ${getOdfTerm(v, l)}`
                  : l === "en"
                  ? `Gummy smile: ${getOdfTerm(v, l)}`
                  : `Sourire gingival ${v}`
              }
              formatOption={(o) => getOdfTerm(o, l)}
              clickTitle={clickTitle}
              options={["Absent", "Modéré", "Sévère"] as const}
              isExpanded={isExpanded}
              getOptionTone={getSourireTone}
              onSelectOption={(sourireGingival) =>
                onChange({ ...value, sourireGingival })
              }
              onClick={() =>
                onChange({
                  ...value,
                  sourireGingival: cycleValue(value.sourireGingival, [
                    "Absent",
                    "Modéré",
                    "Sévère",
                  ] as const),
                })
              }
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default OdfExamenFaceDiagram;
