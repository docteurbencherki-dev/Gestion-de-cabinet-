import React from "react";

interface IconProps {
  className?: string;
}

/** 1. Symétrie faciale : visage vu de face avec axe médian vertical */
export const FaceSymmetryIcon: React.FC<IconProps> = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 3C7.8 3 5.5 6.2 5.5 10.2C5.5 14.5 7.9 19.8 12 20.8C16.1 19.8 18.5 14.5 18.5 10.2C18.5 6.2 16.2 3 12 3Z"
      stroke="currentColor"
      strokeWidth="1.7"
      fill="currentColor"
      fillOpacity="0.1"
    />
    <line
      x1="12"
      y1="1.8"
      x2="12"
      y2="22.2"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeDasharray="2.2 1.8"
      strokeLinecap="round"
    />
    <circle cx="9.2" cy="10" r="0.9" fill="currentColor" />
    <circle cx="14.8" cy="10" r="0.9" fill="currentColor" />
    <path
      d="M9.8 15.2C10.5 15.9 13.5 15.9 14.2 15.2"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
  </svg>
);

/** 2. Égalité des étages : visage divisé en trois étages horizontaux */
export const FacialThirdsIcon: React.FC<IconProps> = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 3.2C8.2 3.2 6 6.2 6 10.2C6 14.3 8.3 19.5 12 20.6C15.7 19.5 18 14.3 18 10.2C18 6.2 15.8 3.2 12 3.2Z"
      stroke="currentColor"
      strokeWidth="1.7"
      fill="currentColor"
      fillOpacity="0.1"
    />
    <line x1="4" y1="8.2" x2="20" y2="8.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    <line x1="4" y1="13.8" x2="20" y2="13.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    <line x1="6.5" y1="19.5" x2="17.5" y2="19.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

/** 3. Sourire gingival : lèvres ouvertes montrant dents et gencive */
export const GummySmileIcon: React.FC<IconProps> = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M3.5 11.2C6.2 8.2 9.5 8.2 12 9.4C14.5 8.2 17.8 8.2 20.5 11.2C18.4 16.4 15.4 18.2 12 18.2C8.6 18.2 5.6 16.4 3.5 11.2Z"
      stroke="currentColor"
      strokeWidth="1.7"
      fill="currentColor"
      fillOpacity="0.15"
      strokeLinejoin="round"
    />
    <path
      d="M6.2 11.5H17.8"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
    <path
      d="M7 11.5V14.3C7 14.8 7.4 15.1 7.9 15.1H16.1C16.6 15.1 17 14.8 17 14.3V11.5"
      fill="white"
      fillOpacity="0.65"
      stroke="currentColor"
      strokeWidth="1.2"
    />
    <line x1="10" y1="11.6" x2="10" y2="15" stroke="currentColor" strokeWidth="1.1" />
    <line x1="12" y1="11.6" x2="12" y2="15" stroke="currentColor" strokeWidth="1.1" />
    <line x1="14" y1="11.6" x2="14" y2="15" stroke="currentColor" strokeWidth="1.1" />
  </svg>
);

/** 4. Étage inférieur : menton et tiers inférieur avec mesure verticale */
export const LowerThirdIcon: React.FC<IconProps> = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M7 4.5C7 4.5 6.5 9.5 6.5 12C6.5 16.2 8.7 19.8 12 20.8C15.3 19.8 17.5 16.2 17.5 12C17.5 9.5 17 4.5 17 4.5"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
    <path
      d="M7.2 13.2H16.8V14.8C16.2 17.8 14.4 20 12 20.8C9.6 20 7.8 17.8 7.2 14.8V13.2Z"
      fill="currentColor"
      fillOpacity="0.22"
    />
    <line x1="4.5" y1="13" x2="19.5" y2="13" stroke="currentColor" strokeWidth="1.4" strokeDasharray="2 1.5" />
    <path d="M19.5 13.5V20.5M18 15L19.5 13.5L21 15M18 19L19.5 20.5L21 19" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** 5. Profil facial : silhouette latérale du visage */
export const LateralProfileIcon: React.FC<IconProps> = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M15.5 3.5C11.2 3.5 8.5 6.2 8.2 9.4L6.2 12.6C5.8 13.2 6.2 13.9 7 13.9H8.3L8.2 15.6L9.1 16.3L8.5 17.4C8.4 18.6 9.3 19.8 11 20L11.8 21.5H16.8C17.8 18.5 18.5 14 18.5 10.5C18.5 6.2 17.4 3.5 15.5 3.5Z"
      fill="currentColor"
      fillOpacity="0.22"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
    />
  </svg>
);

/** 6. Plan de Francfort : profil avec ligne horizontale porion-orbitaire */
export const FrancfortPlaneIcon: React.FC<IconProps> = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M14.5 4C10.8 4 8.5 6.3 8.2 9.3L6.4 12.2C6 12.8 6.4 13.4 7.1 13.4H8.3L8.5 16.6C8.7 18.1 9.8 19.2 11.4 19.4L12 20.8H16.2C17.2 18 17.8 14 17.8 10.5C17.8 6.5 16.6 4 14.5 4Z"
      fill="currentColor"
      fillOpacity="0.14"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <line x1="3.5" y1="10.2" x2="20.5" y2="10.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <circle cx="9.8" cy="10.2" r="1.2" fill="currentColor" />
    <circle cx="15.4" cy="10.2" r="1.2" fill="currentColor" />
  </svg>
);

/** 7. Angle naso-labial : géométrie nez + lèvre supérieure avec arc d'angle */
export const NasolabialAngleIcon: React.FC<IconProps> = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M15.5 4L8.5 11.5L13.5 13L11.5 20"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M7 13H17.5"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeDasharray="2 1.8"
      strokeLinecap="round"
    />
    <path
      d="M10.4 12.2C10.1 14 10.8 15.6 12.4 16.4"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
  </svg>
);

/** 8. Lèvres : contour anatomique des lèvres supérieure et inférieure */
export const LipsIcon: React.FC<IconProps> = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M3 12C5.8 9.2 8.8 8.6 10.8 9.9C11.4 10.3 12.6 10.3 13.2 9.9C15.2 8.6 18.2 9.2 21 12C18.5 15.6 15.4 17 12 17C8.6 17 5.5 15.6 3 12Z"
      fill="currentColor"
      fillOpacity="0.22"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
    />
    <path
      d="M3.8 12C7.2 12.7 10 12.2 12 12.2C14 12.2 16.8 12.7 20.2 12"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
  </svg>
);

/** 9. Molaire : dent molaire anatomique (couronne large + doubles racines) */
export const MolarToothIcon: React.FC<IconProps> = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M6.2 5.2C4.8 6.4 4.5 9.2 5.4 11.4C6.1 13 6.5 15.2 6.8 18.8C6.9 20 8.2 20.5 9 19.6C9.8 18.6 10.5 16.3 11.4 14.8C11.7 14.3 12.3 14.3 12.6 14.8C13.5 16.3 14.2 18.6 15 19.6C15.8 20.5 17.1 20 17.2 18.8C17.5 15.2 17.9 13 18.6 11.4C19.5 9.2 19.2 6.4 17.8 5.2C16.5 4.1 14.5 4.3 13.2 5.1C12.5 5.5 11.5 5.5 10.8 5.1C9.5 4.3 7.5 4.1 6.2 5.2Z"
      fill="currentColor"
      fillOpacity="0.22"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
    />
    <path
      d="M8.5 7.4C10 8.3 14 8.3 15.5 7.4"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinecap="round"
    />
  </svg>
);

/** 10. Canine : dent canine anatomique (couronne pointue + longue racine unique) */
export const CanineToothIcon: React.FC<IconProps> = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 3.2C10 5 8.2 7.2 8.2 9.8C8.2 11.8 9.2 13.4 9.7 15.5C10.2 17.6 10.8 20.6 12 20.8C13.2 20.6 13.8 17.6 14.3 15.5C14.8 13.4 15.8 11.8 15.8 9.8C15.8 7.2 14 5 12 3.2Z"
      fill="currentColor"
      fillOpacity="0.22"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
    />
    <path
      d="M9.6 9.6C11 10.3 13 10.3 14.4 9.6"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinecap="round"
    />
  </svg>
);

/** 11. Ligne médiane : visage vu de face avec ligne verticale médiane nette */
export const FacialMidlineIcon: React.FC<IconProps> = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 3.5C8.2 3.5 6 6.4 6 10.2C6 14.2 8.3 19 12 20C15.7 19 18 14.2 18 10.2C18 6.4 15.8 3.5 12 3.5Z"
      fill="currentColor"
      fillOpacity="0.14"
      stroke="currentColor"
      strokeWidth="1.6"
    />
    <circle cx="9.4" cy="9.6" r="0.85" fill="currentColor" />
    <circle cx="14.6" cy="9.6" r="0.85" fill="currentColor" />
    <path d="M9.7 15H14.3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    <line
      x1="12"
      y1="1.8"
      x2="12"
      y2="22.2"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
    />
  </svg>
);

/** 12. Courbe de Spee : courbe occlusale antéro-postérieure */
export const CurveOfSpeeIcon: React.FC<IconProps> = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M3.5 8.5C4.5 11.8 8.2 14.5 12 14.5C15.8 14.5 19.5 11.8 20.5 8.5"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <rect x="4.5" y="6" width="2.6" height="3.2" rx="0.8" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth="1.2" />
    <rect x="8.3" y="8" width="2.6" height="3.2" rx="0.8" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth="1.2" />
    <rect x="12.1" y="8.4" width="2.6" height="3.2" rx="0.8" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth="1.2" />
    <rect x="16" y="6.8" width="2.6" height="3.2" rx="0.8" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth="1.2" />
    <line x1="3.5" y1="18" x2="20.5" y2="18" stroke="currentColor" strokeWidth="1.3" strokeDasharray="2 1.8" strokeLinecap="round" />
  </svg>
);

/** 13. Malocclusions : engrènement dentaire décalé haut/bas */
export const MalocclusionIcon: React.FC<IconProps> = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect x="4.5" y="4.5" width="4" height="5.2" rx="1.2" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.4" />
    <rect x="9.5" y="4.5" width="4" height="5.2" rx="1.2" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.4" />
    <rect x="14.5" y="5" width="4" height="5.2" rx="1.2" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.4" />
    <rect x="5.5" y="13.8" width="4" height="5.2" rx="1.2" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.4" />
    <rect x="10.5" y="14.3" width="4" height="5.2" rx="1.2" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.4" />
    <rect x="15.5" y="13.8" width="4" height="5.2" rx="1.2" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.4" />
    <path d="M4 11.8L20 11.8" stroke="currentColor" strokeWidth="1.4" strokeDasharray="2.2 1.6" strokeLinecap="round" />
  </svg>
);

/** 14. Diastème : deux incisives centrales séparées par un espace */
export const DiastemaIcon: React.FC<IconProps> = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect x="4" y="5.5" width="5.5" height="9" rx="1.6" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.6" />
    <rect x="14.5" y="5.5" width="5.5" height="9" rx="1.6" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.6" />
    <path d="M10.4 18.2H13.6M11.3 16.9L10 18.2L11.3 19.5M12.7 16.9L14 18.2L12.7 19.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** 15. Arcade supérieure : arcade en U orientée vers le haut */
export const UpperArchIcon: React.FC<IconProps> = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M5.5 18.5V12C5.5 7.4 8.4 4.5 12 4.5C15.6 4.5 18.5 7.4 18.5 12V18.5"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <circle cx="12" cy="4.6" r="1.4" fill="currentColor" />
    <circle cx="8.6" cy="5.8" r="1.3" fill="currentColor" />
    <circle cx="15.4" cy="5.8" r="1.3" fill="currentColor" />
    <circle cx="6.2" cy="9.2" r="1.3" fill="currentColor" />
    <circle cx="17.8" cy="9.2" r="1.3" fill="currentColor" />
    <circle cx="5.6" cy="13.4" r="1.3" fill="currentColor" />
    <circle cx="18.4" cy="13.4" r="1.3" fill="currentColor" />
  </svg>
);

/** 16. Arcade inférieure : arcade en U orientée vers le bas */
export const LowerArchIcon: React.FC<IconProps> = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M5.5 5.5V12C5.5 16.6 8.4 19.5 12 19.5C15.6 19.5 18.5 16.6 18.5 12V5.5"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <circle cx="12" cy="19.4" r="1.4" fill="currentColor" />
    <circle cx="8.6" cy="18.2" r="1.3" fill="currentColor" />
    <circle cx="15.4" cy="18.2" r="1.3" fill="currentColor" />
    <circle cx="6.2" cy="14.8" r="1.3" fill="currentColor" />
    <circle cx="17.8" cy="14.8" r="1.3" fill="currentColor" />
    <circle cx="5.6" cy="10.6" r="1.3" fill="currentColor" />
    <circle cx="18.4" cy="10.6" r="1.3" fill="currentColor" />
  </svg>
);

/** 17. Forme d'arcade : contour géométrique d'arcade dentaire */
export const ArchShapeIcon: React.FC<IconProps> = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M5.5 18.5C5.5 12.2 6.8 4.8 12 4.8C17.2 4.8 18.5 12.2 18.5 18.5"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <path
      d="M8.5 18.5C8.5 13.8 9.4 8.2 12 8.2C14.6 8.2 15.5 13.8 15.5 18.5"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeDasharray="2 1.8"
      strokeLinecap="round"
    />
  </svg>
);

/** 18. Hygiène bucco-dentaire : dent propre avec brosse à dents */
export const DentalHygieneIcon: React.FC<IconProps> = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M7.5 6.2C6 7.3 5.8 9.8 6.8 12C7.4 13.3 7.8 15.5 8 18.5C8.1 19.6 9.3 20 9.9 19.1L11.6 15.4C11.8 15 12.2 15 12.4 15.4L14.1 19.1C14.7 20 15.9 19.6 16 18.5C16.2 15.5 16.6 13.3 17.2 12C18.2 9.8 18 7.3 16.5 6.2C15.2 5.2 13.6 5.5 12.6 6.1C12.2 6.3 11.8 6.3 11.4 6.1C10.4 5.5 8.8 5.2 7.5 6.2Z"
      fill="currentColor"
      fillOpacity="0.22"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <path d="M3.5 4.2H11.5M5 4.2V6M7 4.2V6M9 4.2V6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

/** 19. Appareil orthodontique : arcade avec attaches et fil orthodontique */
export const OrthodonticBracesIcon: React.FC<IconProps> = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect x="4" y="7" width="4.5" height="9" rx="1.4" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="1.4" />
    <rect x="9.75" y="7" width="4.5" height="9" rx="1.4" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="1.4" />
    <rect x="15.5" y="7" width="4.5" height="9" rx="1.4" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="1.4" />
    <line x1="2.5" y1="11.5" x2="21.5" y2="11.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    <rect x="5.3" y="10.4" width="1.9" height="2.2" rx="0.4" fill="currentColor" />
    <rect x="11.05" y="10.4" width="1.9" height="2.2" rx="0.4" fill="currentColor" />
    <rect x="16.8" y="10.4" width="1.9" height="2.2" rx="0.4" fill="currentColor" />
  </svg>
);

/** 20. Extraction dentaire : dent avec flèche d'avulsion / retrait */
export const ToothExtractionIcon: React.FC<IconProps> = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M7.5 8.5C6.3 9.5 6.1 11.7 7 13.6C7.5 14.8 7.9 16.8 8.1 19.2C8.2 20.1 9.2 20.5 9.8 19.7L11.5 16.4C11.7 16 12.3 16 12.5 16.4L14.2 19.7C14.8 20.5 15.8 20.1 15.9 19.2C16.1 16.8 16.5 14.8 17 13.6C17.9 11.7 17.7 9.5 16.5 8.5C15.3 7.6 13.8 7.8 12.8 8.4C12.3 8.7 11.7 8.7 11.2 8.4C10.2 7.8 8.7 7.6 7.5 8.5Z"
      fill="currentColor"
      fillOpacity="0.2"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <path d="M12 2.2V6.2M12 2.2L9.8 4.4M12 2.2L14.2 4.4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** 21. Reprise de traitement : flèche de transfert / continuité thérapeutique */
export const RepriseTransferIcon: React.FC<IconProps> = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M19.2 9.5A7.5 7.5 0 0 0 6.2 6.8L4.5 8.5"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M4.5 4.5V8.5H8.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    <path
      d="M4.8 14.5A7.5 7.5 0 0 0 17.8 17.2L19.5 15.5"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M19.5 19.5V15.5H15.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** 22. Arcades maxillaire et mandibulaire */
export const JawArchBothIcon: React.FC<IconProps> = ({ className = "w-5 h-5" }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path d="M5.5 10.5C5.5 6.4 8.4 4 12 4C15.6 4 18.5 6.4 18.5 10.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M5.5 13.5C5.5 17.6 8.4 20 12 20C15.6 20 18.5 17.6 18.5 13.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <line x1="4" y1="12" x2="20" y2="12" stroke="currentColor" strokeWidth="1.3" strokeDasharray="2 1.8" strokeLinecap="round" />
  </svg>
);

