import React from "react";
import type { ProtheseCircleKey } from "../../lib/protheseCirclesState";

interface ProtheseCircleIllustrationProps {
  category: ProtheseCircleKey;
}

export const ProtheseCircleIllustration: React.FC<ProtheseCircleIllustrationProps> = ({
  category,
}) => {
  if (category === "Prothèse totale") {
    return (
      <div className="w-full h-full bg-gradient-to-b from-sky-50 via-white to-rose-50 flex items-center justify-center p-2">
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          {/* Base prothétique rose (arcade complète) */}
          <path
            d="M10 38 C10 18, 20 12, 32 12 C44 12, 54 18, 54 38 C54 45, 48 49, 43 49 C39 49, 38 42, 32 42 C26 42, 25 49, 21 49 C16 49, 10 45, 10 38 Z"
            fill="#f47296"
            stroke="#db4d77"
            strokeWidth="1.6"
          />
          <path
            d="M17 37 C17 24, 23 19, 32 19 C41 19, 47 24, 47 37"
            fill="none"
            stroke="#fbcfe0"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          {/* Arcade complète de dents blanches */}
          <rect x="28.5" y="14" width="7" height="9.5" rx="2.2" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
          <rect x="21.5" y="15.5" width="6.5" height="9" rx="2" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
          <rect x="36" y="15.5" width="6.5" height="9" rx="2" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
          <rect x="15.5" y="20" width="6" height="8.5" rx="2" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1" />
          <rect x="42.5" y="20" width="6" height="8.5" rx="2" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1" />
          <rect x="12" y="27.5" width="6.5" height="7.5" rx="2" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1" />
          <rect x="45.5" y="27.5" width="6.5" height="7.5" rx="2" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1" />
          <rect x="11.5" y="34.5" width="7" height="7" rx="2" fill="#f1f5f9" stroke="#cbd5e1" strokeWidth="1" />
          <rect x="45.5" y="34.5" width="7" height="7" rx="2" fill="#f1f5f9" stroke="#cbd5e1" strokeWidth="1" />
        </svg>
      </div>
    );
  }

  if (category === "Prothèse partielle") {
    return (
      <div className="w-full h-full bg-gradient-to-b from-indigo-50 via-white to-slate-100 flex items-center justify-center p-2">
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          {/* Châssis métallique stellite + crochets */}
          <path
            d="M15 39 C15 24, 22 18, 32 18 C42 18, 49 24, 49 39"
            fill="none"
            stroke="#64748b"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <path
            d="M20 42 C24 38, 40 38, 44 42"
            fill="none"
            stroke="#94a3b8"
            strokeWidth="3"
            strokeLinecap="round"
          />
          {/* Selles prothétiques roses partielles */}
          <rect x="11" y="25" width="11" height="19" rx="5" fill="#f47296" stroke="#db4d77" strokeWidth="1.4" />
          <rect x="42" y="25" width="11" height="19" rx="5" fill="#f47296" stroke="#db4d77" strokeWidth="1.4" />
          {/* Dents prothétiques latérales */}
          <rect x="13" y="27" width="7" height="7" rx="2" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
          <rect x="13" y="35" width="7" height="7" rx="2" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1" />
          <rect x="44" y="27" width="7" height="7" rx="2" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
          <rect x="44" y="35" width="7" height="7" rx="2" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1" />
          {/* Crochets métalliques */}
          <path d="M22 26 C25 22, 28 22, 29 26" fill="none" stroke="#475569" strokeWidth="2" strokeLinecap="round" />
          <path d="M42 26 C39 22, 36 22, 35 26" fill="none" stroke="#475569" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </div>
    );
  }

  if (category === "Bridge") {
    return (
      <div className="w-full h-full bg-gradient-to-b from-violet-50 via-white to-rose-50 flex items-center justify-center p-2">
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          {/* Gencive */}
          <path
            d="M8 38 Q32 33 56 38 L56 56 L8 56 Z"
            fill="#fda4af"
            opacity="0.45"
          />
          {/* Piliers / racines des dents supports */}
          <path d="M13 33 L15 51 C15.5 53, 18.5 53, 19 51 L21 33 Z" fill="#d6c096" stroke="#a68d60" strokeWidth="1.2" />
          <path d="M43 33 L45 51 C45.5 53, 48.5 53, 49 51 L51 33 Z" fill="#d6c096" stroke="#a68d60" strokeWidth="1.2" />
          {/* Bridge 3 éléments reliés */}
          <path
            d="M11 22 C11 16, 15 14, 21 15 C23 15.3, 24 16.5, 25 16.5 C27 15, 37 15, 39 16.5 C40 16.5, 41 15.3, 43 15 C49 14, 53 16, 53 22 L52 34 C51.5 36.5, 43 36.5, 41 34 C38 35.5, 26 35.5, 23 34 C21 36.5, 12.5 36.5, 12 34 Z"
            fill="#ffffff"
            stroke="#7c3aed"
            strokeWidth="1.8"
          />
          {/* Séparations des 3 couronnes */}
          <path d="M23.5 17 L23.5 34" stroke="#cbd5e1" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M40.5 17 L40.5 34" stroke="#cbd5e1" strokeWidth="1.3" strokeLinecap="round" />
          {/* Reflet céramique */}
          <path d="M15 20 Q17 18 19 20" fill="none" stroke="#ddd6fe" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M29 20 Q32 18 35 20" fill="none" stroke="#ddd6fe" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M45 20 Q47 18 49 20" fill="none" stroke="#ddd6fe" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      </div>
    );
  }

  // Implant
  return (
    <div className="w-full h-full bg-gradient-to-b from-teal-50 via-white to-sky-50 flex items-center justify-center p-2">
      <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
        {/* Vis titane */}
        <path
          d="M25 32 L39 32 L36.5 53 C36 55.5, 28 55.5, 27.5 53 Z"
          fill="#94a3b8"
          stroke="#475569"
          strokeWidth="1.4"
        />
        <path d="M25.5 36 L38.5 38 M26 41 L38 43 M26.5 46 L37.5 48 M27.5 50.5 L36.5 52" stroke="#334155" strokeWidth="1.4" strokeLinecap="round" />
        {/* Pilier prothétique */}
        <path d="M26 27 L38 27 L36 32 L28 32 Z" fill="#cbd5e1" stroke="#64748b" strokeWidth="1.2" />
        {/* Couronne sur implant */}
        <path
          d="M21 18 C21 12, 26 10, 32 11 C38 10, 43 12, 43 18 L41 27 C40.5 29, 23.5 29, 23 27 Z"
          fill="#ffffff"
          stroke="#0d9488"
          strokeWidth="1.8"
        />
        <path d="M26 15 Q32 13 38 15" fill="none" stroke="#99f6e4" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    </div>
  );
};

export default ProtheseCircleIllustration;
