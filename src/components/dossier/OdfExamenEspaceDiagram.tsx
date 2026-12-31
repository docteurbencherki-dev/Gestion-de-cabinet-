import React from "react";
import { ODFDossierData } from "../../types";
import { getOdfTerm } from "../../lib/translations";
import { useOdfTheme } from "../../context/SettingsContext";

type EspaceData = ODFDossierData["examenEspaceEncombrement"];
type CrowdingLevel = EspaceData["encombrementArcadeSup"];
type DefinedCrowdingLevel = Exclude<CrowdingLevel, "">;
type Tone = "good" | "warn" | "alert" | "neutral";

function getToneClasses(
  tone: Tone,
  neutralHoverClass = "hover:bg-slate-200/70"
): {
  button: string;
} {
  if (tone === "neutral") {
    return {
      button: `bg-slate-100 ${neutralHoverClass} text-slate-500 border-slate-300 border-dashed`,
    };
  }
  if (tone === "good") {
    return {
      button:
        "bg-[#b1eace] hover:bg-[#9edfc1] text-[#063820] border-[#0f2e22]/80",
    };
  }
  if (tone === "warn") {
    return {
      button:
        "bg-[#fbbf24] hover:bg-[#f5b00b] text-[#3a2204] border-[#3d2506]/80",
    };
  }
  return {
    button:
      "bg-[#f78ea5] hover:bg-[#f37792] text-[#350512] border-[#3b0b18]/85",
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
  className?: string;
  title?: string;
}

function CompactDiagramButton<T extends string>({
  value,
  tone,
  onClick,
  formatLabel,
  className = "w-full",
  title = "Cliquer pour changer la valeur",
}: CompactControlProps<T>) {
  const odfTheme = useOdfTheme();
  const { button } = getToneClasses(tone, odfTheme.hoverSoftBg);

  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={`${className} h-9 px-2.5 rounded-xl border-[1.5px] flex items-center justify-center transition-all cursor-pointer active:scale-[0.98] shadow-2xs ${button}`}
    >
      <span className="w-full text-center text-[10.5px] sm:text-[11px] font-black uppercase tracking-wide whitespace-nowrap truncate">
        {formatLabel(value)}
      </span>
    </button>
  );
}

interface AnatomicalHygieneGraphicProps {
  hygiene: EspaceData["hygiene"];
  className?: string;
}

export const AnatomicalHygieneGraphic: React.FC<
  AnatomicalHygieneGraphicProps
> = ({ hygiene, className = "w-36 sm:w-40 h-auto mx-auto drop-shadow-2xs" }) => {
  const isGood = hygiene === "Bonne";
  const isModerate = hygiene === "Moyenne";
  const isPoor = hygiene === "Insuffisante";

  const gumFill = isPoor ? "#e16b78" : isModerate ? "#eb8f95" : "#f19ea4";
  const gumStroke = isPoor ? "#9f1239" : "#9f4e45";

  return (
    <svg
      viewBox="0 0 180 74"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      {/* Gencive supérieure */}
      <path
        d="M22 25C45 11 135 11 158 25V34C144 37 136 31 124 34C112 37 104 30 90 30C76 30 68 37 56 34C44 31 36 37 22 34V25Z"
        fill={gumFill}
        stroke={gumStroke}
        strokeWidth="1.4"
        strokeLinejoin="round"
      />

      {/* Dents antérieures supérieures */}
      <rect x="74" y="29" width="15" height="25" rx="3.5" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.1" />
      <rect x="91" y="29" width="15" height="25" rx="3.5" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.1" />
      <rect x="57" y="30" width="14" height="23" rx="3.2" fill="#fcfaf8" stroke="#cbd5e1" strokeWidth="1.1" />
      <rect x="109" y="30" width="14" height="23" rx="3.2" fill="#fcfaf8" stroke="#cbd5e1" strokeWidth="1.1" />
      <rect x="41" y="31" width="13" height="21" rx="3" fill="#f7f3f1" stroke="#cbd5e1" strokeWidth="1" />
      <rect x="126" y="31" width="13" height="21" rx="3" fill="#f7f3f1" stroke="#cbd5e1" strokeWidth="1" />

      {/* Liséré gingival / inflammation */}
      {!isGood && (
        <path
          d="M39 33C46 37 52 36 57 32C64 36 70 36 74 31C80 35 86 35 90 31C94 35 100 35 106 31C110 36 116 36 123 32C128 36 134 37 141 33"
          stroke={isPoor ? "#e11d48" : "#d97706"}
          strokeWidth={isPoor ? "2.6" : "1.8"}
          strokeLinecap="round"
        />
      )}

      {/* Dépôts de plaque / tartre au collet */}
      {(isModerate || isPoor) && (
        <g>
          <path d="M75 32.5C79 34.5 84 34.5 88 32.5" stroke="#eab308" strokeWidth={isPoor ? "3.2" : "2.1"} strokeLinecap="round" />
          <path d="M92 32.5C96 34.5 101 34.5 105 32.5" stroke="#eab308" strokeWidth={isPoor ? "3.2" : "2.1"} strokeLinecap="round" />
          <path d="M58 33C61 35 67 35 70 33" stroke="#eab308" strokeWidth={isPoor ? "2.8" : "1.8"} strokeLinecap="round" />
          <path d="M110 33C113 35 119 35 122 33" stroke="#eab308" strokeWidth={isPoor ? "2.8" : "1.8"} strokeLinecap="round" />
        </g>
      )}

      {/* Taches supplémentaires si hygiène insuffisante */}
      {isPoor && (
        <g fill="#ca8a04" opacity="0.85">
          <circle cx="81" cy="39" r="1.4" />
          <circle cx="99" cy="40" r="1.5" />
          <circle cx="64" cy="40" r="1.3" />
          <circle cx="116" cy="39" r="1.3" />
        </g>
      )}

      {/* Éclats de propreté si bonne hygiène */}
      {isGood && (
        <g stroke="#10b981" strokeWidth="1.5" strokeLinecap="round">
          <path d="M81 10V15M78.5 12.5H83.5" />
          <path d="M134 14V18M132 16H136" />
          <path d="M46 14V18M44 16H48" />
        </g>
      )}

      {/* Gencive inférieure suggérée */}
      <path
        d="M28 57C56 64 124 64 152 57"
        stroke={gumStroke}
        strokeWidth="1.2"
        strokeDasharray="3 2.5"
        strokeLinecap="round"
        opacity="0.55"
      />
    </svg>
  );
};

interface ToothPlacement {
  x: number;
  y: number;
  w: number;
  h: number;
  rot: number;
}

const UPPER_POSTERIOR_TEETH: ToothPlacement[] = [
  { x: 41, y: 51, w: 11.5, h: 9.5, rot: -6 },
  { x: 43, y: 40.5, w: 11, h: 9, rot: -10 },
  { x: 46.5, y: 31, w: 9.5, h: 8, rot: -18 },
  { x: 51, y: 23, w: 9, h: 7.5, rot: -26 },
  { x: 139, y: 51, w: 11.5, h: 9.5, rot: 6 },
  { x: 137, y: 40.5, w: 11, h: 9, rot: 10 },
  { x: 133.5, y: 31, w: 9.5, h: 8, rot: 18 },
  { x: 129, y: 23, w: 9, h: 7.5, rot: 26 },
];

const UPPER_ANTERIOR_BY_LEVEL: Record<DefinedCrowdingLevel, ToothPlacement[]> = {
  Aucun: [
    { x: 58, y: 16.5, w: 8.5, h: 7.5, rot: -38 },
    { x: 67.5, y: 12, w: 8, h: 7, rot: -20 },
    { x: 78.5, y: 9.8, w: 10, h: 7.5, rot: -7 },
    { x: 90, y: 9.5, w: 10, h: 7.5, rot: 0 },
    { x: 101.5, y: 9.8, w: 10, h: 7.5, rot: 7 },
    { x: 112.5, y: 12, w: 8, h: 7, rot: 20 },
    { x: 122, y: 16.5, w: 8.5, h: 7.5, rot: 38 },
  ],
  Léger: [
    { x: 58, y: 16.5, w: 8.5, h: 7.5, rot: -38 },
    { x: 67.5, y: 13.5, w: 8, h: 7, rot: -8 },
    { x: 78, y: 9.8, w: 10, h: 7.5, rot: -18 },
    { x: 90, y: 11.2, w: 10, h: 7.5, rot: 12 },
    { x: 101, y: 9.5, w: 10, h: 7.5, rot: -6 },
    { x: 112, y: 13, w: 8, h: 7, rot: 30 },
    { x: 122, y: 16.5, w: 8.5, h: 7.5, rot: 38 },
  ],
  Modéré: [
    { x: 57, y: 15, w: 8.5, h: 7.5, rot: -48 },
    { x: 68.5, y: 15, w: 8, h: 7, rot: 14 },
    { x: 77.5, y: 8.8, w: 10, h: 7.5, rot: -26 },
    { x: 89.5, y: 12.2, w: 10, h: 7.5, rot: 22 },
    { x: 100.5, y: 9, w: 10, h: 7.5, rot: -14 },
    { x: 111.5, y: 14.5, w: 8, h: 7, rot: 36 },
    { x: 123, y: 15.2, w: 8.5, h: 7.5, rot: 50 },
  ],
  Sévère: [
    { x: 55.5, y: 13.2, w: 8.5, h: 7.5, rot: -55 },
    { x: 68.5, y: 16.8, w: 8, h: 7, rot: 24 },
    { x: 77, y: 8, w: 10, h: 7.5, rot: -34 },
    { x: 88.5, y: 13.2, w: 10, h: 7.5, rot: 30 },
    { x: 99.5, y: 8.2, w: 10, h: 7.5, rot: -24 },
    { x: 110.5, y: 16.2, w: 8, h: 7, rot: 42 },
    { x: 124.5, y: 13.5, w: 8.5, h: 7.5, rot: 58 },
  ],
};

const AnatomicalUpperCrowdingGraphic: React.FC<{ level: CrowdingLevel }> = ({
  level,
}) => {
  const accentColor = !level
    ? "#94a3b8"
    : level === "Aucun"
    ? "#10b981"
    : level === "Léger"
    ? "#d97706"
    : "#e11d48";
  const anteriorTeeth =
    (level && UPPER_ANTERIOR_BY_LEVEL[level]) || UPPER_ANTERIOR_BY_LEVEL.Aucun;

  return (
    <svg
      viewBox="0 0 180 68"
      fill="none"
      className="w-36 sm:w-40 h-auto mx-auto drop-shadow-2xs"
      aria-hidden="true"
    >
      {/* Arcade maxillaire / palais (arcade supérieure vue occlusale) */}
      <path
        d="M34 59 C33 20, 58 5, 90 5 C122 5, 147 20, 146 59 C130 53, 114 48, 90 48 C66 48, 50 53, 34 59 Z"
        fill="#f0a8ad"
        stroke="#9f4e45"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
      {/* Raphé palatin médian & rugosités palatines */}
      <path
        d="M90 15V46M77 23C82 21 86 22 89 24M103 23C98 21 94 22 91 24M73 30C79 28 84 29 89 31M107 30C101 28 96 29 91 31"
        stroke="#cf737b"
        strokeWidth="1.15"
        strokeLinecap="round"
        opacity="0.7"
      />

      {/* Courbe guide d'arcade supérieure */}
      <path
        d="M42 54 C41 21, 61 10, 90 10 C119 10, 139 21, 138 54"
        fill="none"
        stroke={accentColor}
        strokeWidth="1.5"
        strokeDasharray={!level || level === "Aucun" ? "3.5 2.5" : "2.5 2"}
        strokeLinecap="round"
        opacity="0.85"
      />

      {/* Dents postérieures */}
      {UPPER_POSTERIOR_TEETH.map((t, i) => (
        <rect
          key={`up-post-${i}`}
          x={t.x - t.w / 2}
          y={t.y - t.h / 2}
          width={t.w}
          height={t.h}
          rx="3"
          transform={`rotate(${t.rot} ${t.x} ${t.y})`}
          fill="#fcfaf8"
          stroke="#cbd5e1"
          strokeWidth="1.05"
        />
      ))}

      {/* Dents antérieures (alignées ou encombrées selon l'état) */}
      {anteriorTeeth.map((t, i) => (
        <rect
          key={`up-ant-${i}`}
          x={t.x - t.w / 2}
          y={t.y - t.h / 2}
          width={t.w}
          height={t.h}
          rx="2.6"
          transform={`rotate(${t.rot} ${t.x} ${t.y})`}
          fill="#ffffff"
          stroke={!level || level === "Aucun" ? "#cbd5e1" : accentColor}
          strokeWidth={!level || level === "Aucun" ? "1.1" : "1.25"}
        />
      ))}
    </svg>
  );
};

const LOWER_POSTERIOR_TEETH: ToothPlacement[] = [
  { x: 41, y: 17, w: 11.5, h: 9.5, rot: 6 },
  { x: 43, y: 27.5, w: 11, h: 9, rot: 10 },
  { x: 46.5, y: 37, w: 9.5, h: 8, rot: 18 },
  { x: 51.5, y: 45, w: 8.8, h: 7.5, rot: 26 },
  { x: 139, y: 17, w: 11.5, h: 9.5, rot: -6 },
  { x: 137, y: 27.5, w: 11, h: 9, rot: -10 },
  { x: 133.5, y: 37, w: 9.5, h: 8, rot: -18 },
  { x: 128.5, y: 45, w: 8.8, h: 7.5, rot: -26 },
];

const LOWER_ANTERIOR_BY_LEVEL: Record<DefinedCrowdingLevel, ToothPlacement[]> = {
  Aucun: [
    { x: 59, y: 51.5, w: 8, h: 7, rot: 38 },
    { x: 69, y: 55.8, w: 7.2, h: 6.5, rot: 20 },
    { x: 79.5, y: 58, w: 7.5, h: 6.5, rot: 8 },
    { x: 90, y: 58.5, w: 7.5, h: 6.5, rot: 0 },
    { x: 100.5, y: 58, w: 7.5, h: 6.5, rot: -8 },
    { x: 111, y: 55.8, w: 7.2, h: 6.5, rot: -20 },
    { x: 121, y: 51.5, w: 8, h: 7, rot: -38 },
  ],
  Léger: [
    { x: 59, y: 51.5, w: 8, h: 7, rot: 38 },
    { x: 69, y: 54.5, w: 7.2, h: 6.5, rot: 10 },
    { x: 79.5, y: 58.2, w: 7.5, h: 6.5, rot: 20 },
    { x: 90, y: 56.8, w: 7.5, h: 6.5, rot: -14 },
    { x: 100.5, y: 58.4, w: 7.5, h: 6.5, rot: 10 },
    { x: 111, y: 54.8, w: 7.2, h: 6.5, rot: -28 },
    { x: 121, y: 51.5, w: 8, h: 7, rot: -38 },
  ],
  Modéré: [
    { x: 58, y: 53, w: 8, h: 7, rot: 46 },
    { x: 69.5, y: 53.2, w: 7.2, h: 6.5, rot: -14 },
    { x: 78.5, y: 59, w: 7.5, h: 6.5, rot: 26 },
    { x: 89.5, y: 55.6, w: 7.5, h: 6.5, rot: -24 },
    { x: 100.5, y: 58.8, w: 7.5, h: 6.5, rot: 20 },
    { x: 110.5, y: 53.5, w: 7.2, h: 6.5, rot: -34 },
    { x: 122, y: 52.8, w: 8, h: 7, rot: -48 },
  ],
  Sévère: [
    { x: 56.5, y: 54.8, w: 8, h: 7, rot: 54 },
    { x: 69.5, y: 51.6, w: 7.2, h: 6.5, rot: -26 },
    { x: 78, y: 59.8, w: 7.5, h: 6.5, rot: 34 },
    { x: 89, y: 54.2, w: 7.5, h: 6.5, rot: -32 },
    { x: 99.5, y: 59.5, w: 7.5, h: 6.5, rot: 28 },
    { x: 110.5, y: 51.8, w: 7.2, h: 6.5, rot: -40 },
    { x: 123.5, y: 54.5, w: 8, h: 7, rot: -56 },
  ],
};

const AnatomicalLowerCrowdingGraphic: React.FC<{ level: CrowdingLevel }> = ({
  level,
}) => {
  const accentColor = !level
    ? "#94a3b8"
    : level === "Aucun"
    ? "#10b981"
    : level === "Léger"
    ? "#d97706"
    : "#e11d48";
  const anteriorTeeth =
    (level && LOWER_ANTERIOR_BY_LEVEL[level]) || LOWER_ANTERIOR_BY_LEVEL.Aucun;

  return (
    <svg
      viewBox="0 0 180 68"
      fill="none"
      className="w-36 sm:w-40 h-auto mx-auto drop-shadow-2xs"
      aria-hidden="true"
    >
      {/* Arcade mandibulaire en fer à cheval (arcade inférieure vue occlusale) */}
      <path
        d="M34 9 C33 48, 58 63, 90 63 C122 63, 147 48, 146 9 L130 9 C130 37, 114 48, 90 48 C66 48, 50 37, 50 9 Z"
        fill="#f0a8ad"
        stroke="#9f4e45"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
      {/* Plancher buccal & frein lingual */}
      <path
        d="M57 14 C57 36, 70 44, 90 44 C110 44, 123 36, 123 14"
        fill="#f5c0c4"
        opacity="0.65"
      />
      <line
        x1="90"
        y1="32"
        x2="90"
        y2="46"
        stroke="#cf737b"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.7"
      />

      {/* Courbe guide d'arcade inférieure */}
      <path
        d="M42 14 C41 47, 61 58, 90 58 C119 58, 139 47, 138 14"
        fill="none"
        stroke={accentColor}
        strokeWidth="1.5"
        strokeDasharray={!level || level === "Aucun" ? "3.5 2.5" : "2.5 2"}
        strokeLinecap="round"
        opacity="0.85"
      />

      {/* Dents postérieures */}
      {LOWER_POSTERIOR_TEETH.map((t, i) => (
        <rect
          key={`low-post-${i}`}
          x={t.x - t.w / 2}
          y={t.y - t.h / 2}
          width={t.w}
          height={t.h}
          rx="3"
          transform={`rotate(${t.rot} ${t.x} ${t.y})`}
          fill="#fcfaf8"
          stroke="#cbd5e1"
          strokeWidth="1.05"
        />
      ))}

      {/* Dents antérieures (alignées ou encombrées selon l'état) */}
      {anteriorTeeth.map((t, i) => (
        <rect
          key={`low-ant-${i}`}
          x={t.x - t.w / 2}
          y={t.y - t.h / 2}
          width={t.w}
          height={t.h}
          rx="2.3"
          transform={`rotate(${t.rot} ${t.x} ${t.y})`}
          fill="#ffffff"
          stroke={!level || level === "Aucun" ? "#cbd5e1" : accentColor}
          strokeWidth={!level || level === "Aucun" ? "1.1" : "1.25"}
        />
      ))}
    </svg>
  );
};

interface AnatomicalDiastemaGraphicProps {
  diasteme: EspaceData["diasteme"];
}

const AnatomicalDiastemaGraphic: React.FC<AnatomicalDiastemaGraphicProps> = ({
  diasteme,
}) => {
  const hasDiastema = diasteme === "Présent";

  return (
    <svg
      viewBox="0 0 180 62"
      fill="none"
      className="w-36 sm:w-40 h-auto mx-auto drop-shadow-2xs"
      aria-hidden="true"
    >
      {/* Gencive supérieure */}
      <path
        d="M24 22C50 8 130 8 156 22V30C140 33 130 27 118 30C106 33 98 26 90 27C82 26 74 33 62 30C50 27 40 33 24 30V22Z"
        fill="#f0999d"
        stroke="#9f4e45"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />

      {/* Canines & incisives latérales */}
      <rect x="34" y="28" width="13" height="21" rx="3.2" fill="#f7f3f1" stroke="#cbd5e1" strokeWidth="1.1" />
      <rect x="133" y="28" width="13" height="21" rx="3.2" fill="#f7f3f1" stroke="#cbd5e1" strokeWidth="1.1" />
      <rect
        x={hasDiastema ? "51" : "55"}
        y="27"
        width="14.5"
        height="23"
        rx="3.2"
        fill="#fcfaf8"
        stroke="#cbd5e1"
        strokeWidth="1.1"
      />
      <rect
        x={hasDiastema ? "114.5" : "110.5"}
        y="27"
        width="14.5"
        height="23"
        rx="3.2"
        fill="#fcfaf8"
        stroke="#cbd5e1"
        strokeWidth="1.1"
      />

      {/* Incisives centrales (collées si Absent, écartées si Présent) */}
      <rect
        x={hasDiastema ? "69" : "73"}
        y="26"
        width="16"
        height="26"
        rx="3.5"
        fill="#ffffff"
        stroke="#cbd5e1"
        strokeWidth="1.2"
      />
      <rect
        x={hasDiastema ? "95" : "91"}
        y="26"
        width="16"
        height="26"
        rx="3.5"
        fill="#ffffff"
        stroke="#cbd5e1"
        strokeWidth="1.2"
      />

      {/* Repère inter-incisif */}
      {hasDiastema ? (
        <g>
          <line
            x1="90"
            y1="16"
            x2="90"
            y2="56"
            stroke="#e11d48"
            strokeWidth="1.5"
            strokeDasharray="2.5 2"
          />
          <path
            d="M86 39H94M87.5 37L85.5 39L87.5 41M92.5 37L94.5 39L92.5 41"
            stroke="#e11d48"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      ) : (
        <line
          x1="90"
          y1="22"
          x2="90"
          y2="54"
          stroke={!diasteme ? "#94a3b8" : "#10b981"}
          strokeWidth="1.5"
          strokeDasharray="2.5 2"
        />
      )}
    </svg>
  );
};

interface AnatomicalArchFormGraphicProps {
  formeArcade: EspaceData["formeArcade"];
}

const AnatomicalArchFormGraphic: React.FC<AnatomicalArchFormGraphicProps> = ({
  formeArcade,
}) => {
  const archPath =
    formeArcade === "Carrée"
      ? "M44 54 L46 24 Q47 13 60 13 L120 13 Q133 13 134 24 L136 54"
      : formeArcade === "Triangulaire"
      ? "M40 54 L79 16 Q90 9 101 16 L140 54"
      : "M43 54 C42 22, 62 11, 90 11 C118 11, 138 22, 137 54";

  const gumPath =
    formeArcade === "Carrée"
      ? "M37 55 L40 23 Q41 8 58 8 L122 8 Q139 8 140 23 L143 55 C124 47 56 47 37 55 Z"
      : formeArcade === "Triangulaire"
      ? "M33 55 L76 13 Q90 4 104 13 L147 55 C124 47 56 47 33 55 Z"
      : "M36 55 C35 18, 59 6, 90 6 C121 6, 145 18, 144 55 C124 47 56 47 36 55 Z";

  const teethPositions: Array<{ cx: number; cy: number; r: number }> =
    formeArcade === "Carrée"
      ? [
          { cx: 45, cy: 49, r: 5 },
          { cx: 46, cy: 38, r: 4.8 },
          { cx: 47, cy: 28, r: 4.3 },
          { cx: 52, cy: 18, r: 4 },
          { cx: 63, cy: 13.5, r: 3.8 },
          { cx: 75, cy: 13, r: 4 },
          { cx: 85, cy: 13, r: 4.3 },
          { cx: 95, cy: 13, r: 4.3 },
          { cx: 105, cy: 13, r: 4 },
          { cx: 117, cy: 13.5, r: 3.8 },
          { cx: 128, cy: 18, r: 4 },
          { cx: 133, cy: 28, r: 4.3 },
          { cx: 134, cy: 38, r: 4.8 },
          { cx: 135, cy: 49, r: 5 },
        ]
      : formeArcade === "Triangulaire"
      ? [
          { cx: 42, cy: 50, r: 5 },
          { cx: 49, cy: 41, r: 4.7 },
          { cx: 56, cy: 33, r: 4.3 },
          { cx: 63, cy: 25, r: 4 },
          { cx: 70, cy: 18.5, r: 3.8 },
          { cx: 78, cy: 14, r: 4 },
          { cx: 85.5, cy: 11.5, r: 4.2 },
          { cx: 94.5, cy: 11.5, r: 4.2 },
          { cx: 102, cy: 14, r: 4 },
          { cx: 110, cy: 18.5, r: 3.8 },
          { cx: 117, cy: 25, r: 4 },
          { cx: 124, cy: 33, r: 4.3 },
          { cx: 131, cy: 41, r: 4.7 },
          { cx: 138, cy: 50, r: 5 },
        ]
      : [
          { cx: 44, cy: 49, r: 5 },
          { cx: 46, cy: 38, r: 4.7 },
          { cx: 50, cy: 28, r: 4.3 },
          { cx: 57, cy: 20, r: 4 },
          { cx: 66, cy: 14.5, r: 3.8 },
          { cx: 76, cy: 11.8, r: 4 },
          { cx: 85.5, cy: 11, r: 4.3 },
          { cx: 94.5, cy: 11, r: 4.3 },
          { cx: 104, cy: 11.8, r: 4 },
          { cx: 114, cy: 14.5, r: 3.8 },
          { cx: 123, cy: 20, r: 4 },
          { cx: 130, cy: 28, r: 4.3 },
          { cx: 134, cy: 38, r: 4.7 },
          { cx: 136, cy: 49, r: 5 },
        ];

  return (
    <svg
      viewBox="0 0 180 62"
      fill="none"
      className="w-36 sm:w-40 h-auto mx-auto drop-shadow-2xs"
      aria-hidden="true"
    >
      {/* Arcade gingivale / palais */}
      <path
        d={gumPath}
        fill="#f0a8ad"
        stroke="#9f4e45"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />

      {/* Couronnes dentaires disposées selon la forme d'arcade */}
      {teethPositions.map((t, idx) => (
        <circle
          key={idx}
          cx={t.cx}
          cy={t.cy}
          r={t.r}
          fill="#ffffff"
          stroke="#cbd5e1"
          strokeWidth="1"
        />
      ))}

      {/* Courbe géométrique de forme d'arcade */}
      <path
        d={archPath}
        fill="none"
        stroke={!formeArcade ? "#94a3b8" : "#10b981"}
        strokeWidth="1.8"
        strokeDasharray="3.5 2.5"
        strokeLinecap="round"
      />
    </svg>
  );
};

export interface OdfExamenEspaceDiagramProps {
  value: EspaceData;
  onChange: (next: EspaceData) => void;
  lang?: string;
}

export const OdfExamenEspaceDiagram: React.FC<OdfExamenEspaceDiagramProps> = ({
  value,
  onChange,
  lang = "fr",
}) => {
  const l = lang === "ar" ? "ar" : lang === "en" ? "en" : "fr";
  const getDiastemeTone = (val: string): Tone =>
    !val ? "neutral" : val === "Absent" ? "good" : "alert";
  const getEncombrementTone = (val: string): Tone =>
    !val ? "neutral" : val === "Aucun" ? "good" : val === "Léger" ? "warn" : "alert";
  const getFormeArcadeTone = (val: string): Tone =>
    !val ? "neutral" : "good";

  const diastemeTone = getDiastemeTone(value.diasteme);
  const encSupTone = getEncombrementTone(value.encombrementArcadeSup);
  const encInfTone = getEncombrementTone(value.encombrementArcadeInf);
  const formeArcadeTone = getFormeArcadeTone(value.formeArcade);

  const toneDot = (tone: Tone) =>
    tone === "neutral"
      ? "#94a3b8"
      : tone === "good"
      ? "#10b981"
      : tone === "warn"
      ? "#d97706"
      : "#e11d48";

  return (
    <div className="space-y-3">
      {/* HAUT : Arcade Supérieure seule (gauche) -> Encombrement sup. (droite) */}
      <div className="space-y-2.5">
        <div className="flex flex-col sm:flex-row items-center gap-2.5">
          <div className="w-40 sm:w-44 shrink-0 flex justify-center">
            <AnatomicalUpperCrowdingGraphic level={value.encombrementArcadeSup} />
          </div>

          <div className="flex-1 w-full min-w-0 flex items-center gap-1.5">
            <span
              className="hidden sm:inline-block text-xs font-black shrink-0"
              style={{ color: toneDot(encSupTone) }}
              aria-hidden="true"
            >
              ←
            </span>
            <div className="flex-1 min-w-0 max-w-[260px]">
              <CompactDiagramButton
                value={value.encombrementArcadeSup}
                tone={encSupTone}
                title={
                  l === "ar"
                    ? "تزاحم القوس العلوي — انقر للتغيير"
                    : l === "en"
                    ? "Upper arch crowding — Click to change"
                    : "Encombrement arcade supérieure — Cliquer pour changer"
                }
                formatLabel={(v) =>
                  !v
                    ? "Encombrement sup. · Non choisi"
                    : `${
                        l === "ar"
                          ? "تزاحم علوي"
                          : l === "en"
                          ? "Upper crowding"
                          : "Encombrement sup."
                      } · ${getOdfTerm(v, l)}`
                }
                onClick={() =>
                  onChange({
                    ...value,
                    encombrementArcadeSup: cycleValue(
                      value.encombrementArcadeSup,
                      ["Aucun", "Léger", "Modéré", "Sévère"] as const
                    ),
                  })
                }
              />
            </div>
          </div>
        </div>

        {/* Arcade Inférieure seule (gauche) -> Encombrement inf. (droite) */}
        <div className="flex flex-col sm:flex-row items-center gap-2.5">
          <div className="w-40 sm:w-44 shrink-0 flex justify-center">
            <AnatomicalLowerCrowdingGraphic level={value.encombrementArcadeInf} />
          </div>

          <div className="flex-1 w-full min-w-0 flex items-center gap-1.5">
            <span
              className="hidden sm:inline-block text-xs font-black shrink-0"
              style={{ color: toneDot(encInfTone) }}
              aria-hidden="true"
            >
              ←
            </span>
            <div className="flex-1 min-w-0 max-w-[260px]">
              <CompactDiagramButton
                value={value.encombrementArcadeInf}
                tone={encInfTone}
                title={
                  l === "ar"
                    ? "تزاحم القوس السفلي — انقر للتغيير"
                    : l === "en"
                    ? "Lower arch crowding — Click to change"
                    : "Encombrement arcade inférieure — Cliquer pour changer"
                }
                formatLabel={(v) =>
                  !v
                    ? "Encombrement inf. · Non choisi"
                    : `${
                        l === "ar"
                          ? "تزاحم سفلي"
                          : l === "en"
                          ? "Lower crowding"
                          : "Encombrement inf."
                      } · ${getOdfTerm(v, l)}`
                }
                onClick={() =>
                  onChange({
                    ...value,
                    encombrementArcadeInf: cycleValue(
                      value.encombrementArcadeInf,
                      ["Aucun", "Léger", "Modéré", "Sévère"] as const
                    ),
                  })
                }
              />
            </div>
          </div>
        </div>
      </div>

      {/* BAS : Ligne pointillée + Diastème et Forme d'arcade (images à gauche, boutons à droite) */}
      <div className="pt-2.5 border-t border-dashed border-amber-400/90 space-y-2.5">
        <div className="flex flex-col sm:flex-row items-center gap-2.5">
          <div className="w-40 sm:w-44 shrink-0 flex justify-center">
            <AnatomicalDiastemaGraphic diasteme={value.diasteme} />
          </div>

          <div className="flex-1 w-full min-w-0 flex justify-center sm:justify-start sm:pl-[18px]">
            <div className="w-full max-w-[260px]">
              <CompactDiagramButton
                value={value.diasteme}
                tone={diastemeTone}
                title={
                  l === "ar"
                    ? "فراغ بين الأسنان — انقر للتغيير"
                    : l === "en"
                    ? "Diastema — Click to change"
                    : "Diastème — Cliquer pour changer"
                }
                formatLabel={(v) =>
                  !v
                    ? "Diastème · Non choisi"
                    : `${
                        l === "ar"
                          ? "فراغ الأسنان"
                          : l === "en"
                          ? "Diastema"
                          : "Diastème"
                      } · ${getOdfTerm(v, l)}`
                }
                onClick={() =>
                  onChange({
                    ...value,
                    diasteme: cycleValue(value.diasteme, [
                      "Absent",
                      "Présent",
                    ] as const),
                  })
                }
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-2.5">
          <div className="w-40 sm:w-44 shrink-0 flex justify-center">
            <AnatomicalArchFormGraphic formeArcade={value.formeArcade} />
          </div>

          <div className="flex-1 w-full min-w-0 flex justify-center sm:justify-start sm:pl-[18px]">
            <div className="w-full max-w-[260px]">
              <CompactDiagramButton
                value={value.formeArcade}
                tone={formeArcadeTone}
                title={
                  l === "ar"
                    ? "شكل القوس السني — انقر للتغيير"
                    : l === "en"
                    ? "Arch form — Click to change"
                    : "Forme d'arcade — Cliquer pour changer"
                }
                formatLabel={(v) =>
                  !v
                    ? "Forme · Non choisie"
                    : `${
                        l === "ar"
                          ? "شكل القوس"
                          : l === "en"
                          ? "Arch form"
                          : "Forme"
                      } · ${getOdfTerm(v, l)}`
                }
                onClick={() =>
                  onChange({
                    ...value,
                    formeArcade: cycleValue(value.formeArcade, [
                      "Oval",
                      "Carrée",
                      "Triangulaire",
                    ] as const),
                  })
                }
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OdfExamenEspaceDiagram;
