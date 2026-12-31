import React from "react";
import { Check } from "lucide-react";
import { ODFDossierData } from "../../types";
import odfProfilLateralImg from "../../assets/images/odf_profil_lateral_portrait_1795525597289.jpg";
import { getOdfTerm } from "../../lib/translations";
import { useOdfTheme } from "../../context/SettingsContext";

type ProfilData = ODFDossierData["examenDeProfil"];
type Tone = "good" | "warn" | "alert" | "neutral";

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

interface AnatomicalProfileLipsProps {
  competence: ProfilData["levres"];
}

const AnatomicalProfileLipsGraphic: React.FC<AnatomicalProfileLipsProps> = ({
  competence,
}) => {
  const isIncompetent = competence === "Incompétentes";
  const isCompetent = !isIncompetent;

  return (
    <svg
      viewBox="0 0 180 78"
      fill="none"
      className="w-36 sm:w-40 h-auto mx-auto drop-shadow-2xs"
      aria-hidden="true"
    >
      {/* Contour facial latéral (base du nez -> lèvres -> menton) */}
      <path
        d={
          isCompetent
            ? "M54 8L82 18C90 21 92 27 83 30C78 32 76 34 78 38C82 41 85 43 82 46C85 48 84 53 78 56C74 58 76 64 78 69C79 73 71 76 58 75L34 73V8H54Z"
            : "M54 8L82 18C90 21 92 27 83 30C78 32 76 34 79 36C85 38 88 40 85 42C79 44 79 49 85 51C88 53 84 57 79 59C75 62 74 68 75 72C74 75 66 76 56 75L34 73V8H54Z"
        }
        fill="#f2d6c9"
        stroke="#9f685a"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />

      {/* Dent visible lorsque les lèvres sont incompétentes */}
      {!isCompetent && (
        <path
          d="M78 42.5H84.5C84.5 46.5 83.2 48.5 79.2 48.5H77.5V42.5Z"
          fill="#ffffff"
          stroke="#cbd5e1"
          strokeWidth="0.9"
        />
      )}

      {/* Lèvre supérieure */}
      <path
        d={
          isCompetent
            ? "M72 45.5C75 41 79 39 83.5 42.5C85 43.8 84 45.8 81.5 46C77.5 46.2 74.5 46 72 45.5Z"
            : "M72 42.5C75 38 80.5 36.5 85.5 39.5C87 40.5 86 42.3 83.2 42.6C79.2 43 75 42.8 72 42.5Z"
        }
        fill="#df8d83"
        stroke="#9f4e45"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />

      {/* Lèvre inférieure */}
      <path
        d={
          isCompetent
            ? "M72 46.2C75 46.2 79 46.2 82 47.2C84.5 48.5 83 52.8 78.2 53.4C75.2 53.8 73 50.2 72 46.2Z"
            : "M72 49.5C76 49.2 81.5 49.5 85.2 51.2C87.2 52.6 85.2 57.2 80 57.5C76.2 57.8 73.5 53.8 72 49.5Z"
        }
        fill="#e5978d"
        stroke="#9f4e45"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />

      {/* Repère visuel de jonction labiale (joint scellé vs espace d'inocclusion) */}
      {isCompetent ? (
        <line
          x1="92"
          y1="46"
          x2="148"
          y2="46"
          stroke={competence ? "#10b981" : "#94a3b8"}
          strokeWidth="1.8"
          strokeDasharray="3.5 2.5"
        />
      ) : (
        <g>
          <line
            x1="92"
            y1="42"
            x2="148"
            y2="42"
            stroke="#e11d48"
            strokeWidth="1.5"
            strokeDasharray="3 2.5"
          />
          <line
            x1="92"
            y1="50"
            x2="148"
            y2="50"
            stroke="#e11d48"
            strokeWidth="1.5"
            strokeDasharray="3 2.5"
          />
          <path
            d="M118 36V41M118 56V51"
            stroke="#e11d48"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </g>
      )}
    </svg>
  );
};

interface CompactControlProps<T extends string> {
  value: T;
  tone: Tone;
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
  const { button } = getToneClasses(tone, odfTheme.hoverSoftBg);

  return (
    <div className={compactWidthClass}>
      <button
        type="button"
        onClick={onClick}
        title={clickTitle}
        className={`w-full h-9 px-2.5 rounded-xl border-[1.5px] flex items-center justify-center transition-all cursor-pointer active:scale-[0.98] shadow-2xs ${button}`}
      >
        <span className="w-full text-center text-[10.5px] sm:text-[11px] font-black uppercase tracking-wide whitespace-nowrap truncate">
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

export interface OdfExamenProfilDiagramProps {
  value: ProfilData;
  isExpanded: boolean;
  onChange: (next: ProfilData) => void;
  lang?: string;
}

export const OdfExamenProfilDiagram: React.FC<OdfExamenProfilDiagramProps> = ({
  value,
  isExpanded,
  onChange,
  lang = "fr",
}) => {
  const l = lang === "ar" ? "ar" : lang === "en" ? "en" : "fr";
  const clickTitle =
    l === "ar"
      ? "انقر لتغيير القيمة"
      : l === "en"
      ? "Click to change value"
      : "Cliquer pour changer la valeur";
  const getProfilTone = (val: string): Tone =>
    !val ? "neutral" : val === "Droit" ? "good" : val === "Convexe" ? "warn" : "alert";
  const getFrancfortTone = (val: string): Tone =>
    !val ? "neutral" : val === "Normal" ? "good" : "alert";
  const getAngleNasoTone = (val: string): Tone =>
    !val ? "neutral" : val === "Normal" ? "good" : val === "Ouvert" ? "alert" : "warn";
  const getLevresTone = (val: string): Tone =>
    !val ? "neutral" : val === "Compétentes" ? "good" : "alert";

  const profilTone = getProfilTone(value.profil);
  const francfortTone = getFrancfortTone(value.planFrancfort);
  const angleNasoTone = getAngleNasoTone(value.angleNasoLabial);
  const levresTone = getLevresTone(value.levres);

  const profilColor =
    profilTone === "neutral"
      ? "#94a3b8"
      : profilTone === "good"
      ? "#eab308"
      : profilTone === "warn"
      ? "#d97706"
      : "#e11d48";
  const francfortColor =
    francfortTone === "neutral"
      ? "#94a3b8"
      : francfortTone === "good"
      ? "#eab308"
      : "#e11d48";
  const angleNasoColor =
    angleNasoTone === "neutral"
      ? "#94a3b8"
      : angleNasoTone === "good"
      ? "#eab308"
      : angleNasoTone === "warn"
      ? "#d97706"
      : "#e11d48";

  const profilPolylinePoints =
    value.profil === "Convexe"
      ? "73,18 74,35 80.5,56.5 71.5,76"
      : value.profil === "Concave"
      ? "76,18 75,35 72.5,56.5 80.5,76"
      : "75,18 75.5,35 76,56.5 76.5,76";

  const nasoRays =
    value.angleNasoLabial === "Ouvert"
      ? { tip: "83.5,52.5", lip: "77.5,64", arc: "M 80.2 54.4 A 5.2 5.2 0 0 1 77.2 61" }
      : value.angleNasoLabial === "Fermé"
      ? { tip: "83.5,55.5", lip: "80.8,63", arc: "M 80.5 56 A 4 4 0 0 1 79.4 59.8" }
      : { tip: "83.5,54", lip: "79,63.5", arc: "M 80.5 55.2 A 4.5 4.5 0 0 1 78.2 60" };

  return (
    <div className="space-y-3">
      {/* HAUT & CENTRE : Colonne Profil + Portrait | Colonne Plan de Francfort & Angle naso-labial */}
      <div className="flex flex-col sm:flex-row items-center sm:items-end justify-center gap-2.5">
        {/* Colonne gauche : Bouton Profil directement au-dessus du portrait latéral */}
        <div className="w-40 sm:w-44 shrink-0 flex flex-col items-center">
          <div className="w-full flex flex-col items-center">
            <CompactDiagramControl
              value={value.profil}
              tone={profilTone}
              formatLabel={(v) =>
                !v
                  ? "Profil · Non choisi"
                  : l === "ar"
                  ? `المظهر الجانبي ${getOdfTerm(v, l)}`
                  : l === "en"
                  ? `${getOdfTerm(v, l)} profile`
                  : `Profil ${v}`
              }
              formatOption={(o) => getOdfTerm(o, l)}
              clickTitle={clickTitle}
              options={["Droit", "Convexe", "Concave"] as const}
              isExpanded={isExpanded}
              getOptionTone={getProfilTone}
              compactWidthClass="w-full"
              onSelectOption={(profil) => onChange({ ...value, profil })}
              onClick={() =>
                onChange({
                  ...value,
                  profil: cycleValue(value.profil, [
                    "Droit",
                    "Convexe",
                    "Concave",
                  ] as const),
                })
              }
            />
          </div>

          <div
            className="w-0.5 h-2.5 border-l-2 border-dashed"
            style={{ borderColor: profilColor }}
          />

          {/* Portrait clinique latéral + tracés céphalométriques cutanés */}
          <div className="relative w-40 sm:w-44 aspect-square rounded-xl overflow-hidden bg-[#d4d5d7] border border-slate-200 shrink-0 shadow-2xs">
            <img
              src={odfProfilLateralImg}
              alt="Examen clinique de profil"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full pointer-events-none"
              aria-hidden="true"
            >
              {/* Plan de Francfort (Porion -> Orbitale) */}
              <line
                x1="38"
                y1={value.planFrancfort === "Incliné" ? "41" : "46"}
                x2="100"
                y2={value.planFrancfort === "Incliné" ? "51.5" : "46"}
                stroke={francfortColor}
                strokeWidth="1.45"
              />
              <circle
                cx="41.5"
                cy={value.planFrancfort === "Incliné" ? "41.7" : "46"}
                r="1.4"
                fill={francfortColor}
              />
              <circle
                cx="72"
                cy={value.planFrancfort === "Incliné" ? "46.8" : "46"}
                r="1.4"
                fill={francfortColor}
              />

              {/* Ligne de profil facial (Glabelle -> Sous-nasal -> Pogonion) */}
              <polyline
                points={profilPolylinePoints}
                fill="none"
                stroke={profilColor}
                strokeWidth="1.45"
                strokeDasharray="3 2.2"
              />

              {/* Angle naso-labial (Columelle -> Sous-nasal -> Lèvre sup.) */}
              <polyline
                points={`${nasoRays.tip} 76.5,56.5 ${nasoRays.lip}`}
                fill="none"
                stroke={angleNasoColor}
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={nasoRays.arc}
                fill="none"
                stroke={angleNasoColor}
                strokeWidth="1.3"
              />
              <line
                x1="76.5"
                y1="56.5"
                x2="100"
                y2="56.5"
                stroke={angleNasoColor}
                strokeWidth="1.15"
                strokeDasharray="2.5 2"
              />
            </svg>
          </div>
        </div>

        {/* Colonne droite : Contrôles Plan de Francfort & Angle naso-labial reliés par flèches */}
        <div className="flex-1 w-full min-w-0 flex flex-col justify-center gap-4 sm:min-h-[176px]">
          <div className="flex items-center gap-1.5">
            <span
              className="hidden sm:inline-block text-xs font-black shrink-0"
              style={{ color: francfortColor }}
              aria-hidden="true"
            >
              ←
            </span>
            <div className="flex-1 min-w-0">
              <CompactDiagramControl
                value={value.planFrancfort}
                tone={francfortTone}
                formatLabel={(v) =>
                  !v
                    ? "Plan de Francfort · Non choisi"
                    : l === "ar"
                    ? `مستوى فرانكفورت: ${getOdfTerm(v, l)}`
                    : l === "en"
                    ? `Frankfort plane: ${getOdfTerm(v, l)}`
                    : `Plan de Francfort ${v}`
                }
                formatOption={(o) => getOdfTerm(o, l)}
                clickTitle={clickTitle}
                options={["Normal", "Incliné"] as const}
                isExpanded={isExpanded}
                getOptionTone={getFrancfortTone}
                onSelectOption={(planFrancfort) =>
                  onChange({ ...value, planFrancfort })
                }
                onClick={() =>
                  onChange({
                    ...value,
                    planFrancfort: cycleValue(value.planFrancfort, [
                      "Normal",
                      "Incliné",
                    ] as const),
                  })
                }
              />
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <span
              className="hidden sm:inline-block text-xs font-black shrink-0"
              style={{ color: angleNasoColor }}
              aria-hidden="true"
            >
              ←
            </span>
            <div className="flex-1 min-w-0">
              <CompactDiagramControl
                value={value.angleNasoLabial}
                tone={angleNasoTone}
                formatLabel={(v) =>
                  !v
                    ? "Angle naso-labial · Non choisi"
                    : l === "ar"
                    ? `الزاوية الأنفية الشفوية: ${getOdfTerm(v, l)}`
                    : l === "en"
                    ? `Nasolabial angle: ${getOdfTerm(v, l)}`
                    : `Angle naso-labial ${v}`
                }
                formatOption={(o) => getOdfTerm(o, l)}
                clickTitle={clickTitle}
                options={["Normal", "Ouvert", "Fermé"] as const}
                isExpanded={isExpanded}
                getOptionTone={getAngleNasoTone}
                onSelectOption={(angleNasoLabial) =>
                  onChange({ ...value, angleNasoLabial })
                }
                onClick={() =>
                  onChange({
                    ...value,
                    angleNasoLabial: cycleValue(value.angleNasoLabial, [
                      "Normal",
                      "Ouvert",
                      "Fermé",
                    ] as const),
                  })
                }
              />
            </div>
          </div>
        </div>
      </div>

      {/* BAS : Ligne pointillée + Compétence labiale alignée sous le portrait */}
      <div className="pt-2.5 border-t border-dashed border-amber-400/90 flex flex-col sm:flex-row items-center gap-2.5">
        <div className="w-40 sm:w-44 shrink-0 flex justify-center">
          <AnatomicalProfileLipsGraphic competence={value.levres} />
        </div>

        <div className="flex-1 w-full min-w-0 flex justify-center sm:justify-start">
          <div className="w-full max-w-[260px]">
            <CompactDiagramControl
              value={value.levres}
              tone={levresTone}
              formatLabel={(v) =>
                !v
                  ? "Lèvres · Non choisies"
                  : l === "ar"
                  ? `الشفاه: ${getOdfTerm(v, l)}`
                  : l === "en"
                  ? `Lips: ${getOdfTerm(v, l)}`
                  : `Lèvres ${v}`
              }
              formatOption={(o) => getOdfTerm(o, l)}
              clickTitle={clickTitle}
              options={["Compétentes", "Incompétentes"] as const}
              isExpanded={isExpanded}
              getOptionTone={getLevresTone}
              onSelectOption={(levres) => onChange({ ...value, levres })}
              onClick={() =>
                onChange({
                  ...value,
                  levres: cycleValue(value.levres, [
                    "Compétentes",
                    "Incompétentes",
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

export default OdfExamenProfilDiagram;
