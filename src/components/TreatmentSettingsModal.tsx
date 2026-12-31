import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  X,
  Plus,
  Trash2,
  Settings,
  Activity,
  ShieldAlert,
  Search,
  Eye,
  EyeOff,
  RefreshCcw,
  Sparkles,
  BriefcaseMedical,
  ListChecks,
  Syringe,
  Layers,
  Heart,
  Camera,
  Zap,
  TrendingUp,
  Save,
} from "lucide-react";
import { COMMON_DISEASES } from "../constants";
import { getTranslation, Language, getActName } from "../lib/translations";
import { useCurrency } from "../context/SettingsContext";

interface Disease {
  id: string;
  fr: string;
  ar?: string;
  en?: string;
  conduite?: string;
  conduiteAr?: string;
  conduiteEn?: string;
  hidden?: boolean;
}

interface DentalAct {
  id: string;
  fr: string;
  ar?: string;
  en?: string;
  hidden?: boolean;
  isSystem?: boolean;
}

interface Protocol {
  fr: string;
}

interface SubAct {
  label: string;
  labelAr?: string;
  labelEn?: string;
  prices: number[];
  hiddenPrices?: boolean[];
  categoryName?: string;
  protocolName?: string;
}

interface TreatmentSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
  diseases: Disease[];
  setDiseases: (diseases: Disease[]) => void;
  acts: DentalAct[];
  setActs: (acts: DentalAct[]) => void;
  protocols: Record<string, Protocol>;
  setProtocols: (protocols: Record<string, Protocol>) => void;
  quickPrices: number[];
  setQuickPrices: (prices: number[]) => void;
  subOptions: Record<string, { fr: SubAct[] }>;
  setSubOptions: (options: Record<string, { fr: SubAct[] }>) => void;
  isInline?: boolean;
  forceTab?: "diseases" | "acts";
}

const getCategoryColors = (catId: string) => {
  const mapping: Record<
    string,
    {
      bg: string;
      bgHover: string;
      border: string;
      borderSelected: string;
      text: string;
      textSelected: string;
      badge: string;
      badgeText: string;
      accentBg: string;
      accentText: string;
      ring: string;
      subActBg: string;
    }
  > = {
    omnipratique: {
      bg: "bg-sky-50/95",
      bgHover: "hover:bg-sky-100",
      border: "border-sky-300",
      borderSelected: "border-sky-600",
      text: "text-sky-950 font-black",
      textSelected: "text-sky-950 font-black",
      badge: "bg-sky-200 border-sky-300",
      badgeText: "text-sky-900 font-extrabold",
      accentBg: "bg-sky-600 hover:bg-sky-700",
      accentText: "text-sky-700",
      ring: "focus:ring-sky-600/30 focus:border-sky-600 ring-sky-600/40",
      subActBg: "bg-sky-100/40 hover:bg-sky-100/70",
    },
    chirurgie: {
      bg: "bg-rose-50/95",
      bgHover: "hover:bg-rose-100",
      border: "border-rose-300",
      borderSelected: "border-rose-600",
      text: "text-rose-950 font-black",
      textSelected: "text-rose-950 font-black",
      badge: "bg-rose-200 border-rose-300",
      badgeText: "text-rose-900 font-extrabold",
      accentBg: "bg-rose-600 hover:bg-rose-700",
      accentText: "text-rose-700",
      ring: "focus:ring-rose-600/30 focus:border-rose-600 ring-rose-600/40",
      subActBg: "bg-rose-100/40 hover:bg-rose-100/70",
    },
    parodontologie: {
      bg: "bg-emerald-50/95",
      bgHover: "hover:bg-emerald-100",
      border: "border-emerald-300",
      borderSelected: "border-emerald-600",
      text: "text-emerald-950 font-black",
      textSelected: "text-emerald-950 font-black",
      badge: "bg-emerald-200 border-emerald-300",
      badgeText: "text-emerald-900 font-extrabold",
      accentBg: "bg-emerald-600 hover:bg-emerald-700",
      accentText: "text-emerald-700",
      ring: "focus:ring-emerald-600/30 focus:border-emerald-600 ring-emerald-600/40",
      subActBg: "bg-emerald-100/40 hover:bg-emerald-100/70",
    },
    implantologie: {
      bg: "bg-indigo-50/95",
      bgHover: "hover:bg-indigo-100",
      border: "border-indigo-300",
      borderSelected: "border-indigo-600",
      text: "text-indigo-950 font-black",
      textSelected: "text-indigo-950 font-black",
      badge: "bg-indigo-200 border-indigo-300",
      badgeText: "text-indigo-900 font-extrabold",
      accentBg: "bg-indigo-600 hover:bg-indigo-700",
      accentText: "text-indigo-700",
      ring: "focus:ring-indigo-600/30 focus:border-indigo-600 ring-indigo-600/40",
      subActBg: "bg-indigo-100/40 hover:bg-indigo-100/70",
    },
    orthodontie: {
      bg: "bg-amber-50/95",
      bgHover: "hover:bg-amber-100",
      border: "border-amber-300",
      borderSelected: "border-amber-600",
      text: "text-amber-950 font-black",
      textSelected: "text-amber-950 font-black",
      badge: "bg-amber-200 border-amber-300",
      badgeText: "text-amber-900 font-extrabold",
      accentBg: "bg-amber-600 hover:bg-amber-700",
      accentText: "text-amber-700",
      ring: "focus:ring-amber-600/30 focus:border-amber-600 ring-amber-600/40",
      subActBg: "bg-amber-100/40 hover:bg-amber-100/70",
    },
    prothese: {
      bg: "bg-purple-50/95",
      bgHover: "hover:bg-purple-100",
      border: "border-purple-300",
      borderSelected: "border-purple-600",
      text: "text-purple-950 font-black",
      textSelected: "text-purple-950 font-black",
      badge: "bg-purple-200 border-purple-300",
      badgeText: "text-purple-900 font-extrabold",
      accentBg: "bg-purple-600 hover:bg-purple-700",
      accentText: "text-purple-700",
      ring: "focus:ring-purple-600/30 focus:border-purple-600 ring-purple-600/40",
      subActBg: "bg-purple-100/40 hover:bg-purple-100/70",
    },
    esthetique: {
      bg: "bg-pink-50/95",
      bgHover: "hover:bg-pink-100",
      border: "border-pink-300",
      borderSelected: "border-pink-600",
      text: "text-pink-950 font-black",
      textSelected: "text-pink-950 font-black",
      badge: "bg-pink-200 border-pink-300",
      badgeText: "text-pink-900 font-extrabold",
      accentBg: "bg-pink-600 hover:bg-pink-700",
      accentText: "text-pink-700",
      ring: "focus:ring-pink-600/30 focus:border-pink-600 ring-pink-600/40",
      subActBg: "bg-pink-100/40 hover:bg-pink-100/70",
    },
    radiologie: {
      bg: "bg-violet-50/95",
      bgHover: "hover:bg-violet-100",
      border: "border-violet-300",
      borderSelected: "border-violet-600",
      text: "text-violet-950 font-black",
      textSelected: "text-violet-950 font-black",
      badge: "bg-violet-200 border-violet-300",
      badgeText: "text-violet-900 font-extrabold",
      accentBg: "bg-violet-600 hover:bg-violet-700",
      accentText: "text-violet-700",
      ring: "focus:ring-violet-600/30 focus:border-violet-600 ring-violet-600/40",
      subActBg: "bg-violet-100/40 hover:bg-violet-100/70",
    },
    soin_dentaire: {
      bg: "bg-teal-50/95",
      bgHover: "hover:bg-teal-100",
      border: "border-teal-300",
      borderSelected: "border-teal-600",
      text: "text-teal-950 font-black",
      textSelected: "text-teal-950 font-black",
      badge: "bg-teal-200 border-teal-300",
      badgeText: "text-teal-900 font-extrabold",
      accentBg: "bg-teal-600 hover:bg-teal-700",
      accentText: "text-teal-700",
      ring: "focus:ring-teal-600/30 focus:border-teal-600 ring-teal-600/40",
      subActBg: "bg-teal-100/40 hover:bg-teal-100/70",
    },
    eclaircissement: {
      bg: "bg-cyan-50/95",
      bgHover: "hover:bg-cyan-100",
      border: "border-cyan-300",
      borderSelected: "border-cyan-600",
      text: "text-cyan-950 font-black",
      textSelected: "text-cyan-950 font-black",
      badge: "bg-cyan-200 border-cyan-300",
      badgeText: "text-cyan-900 font-extrabold",
      accentBg: "bg-cyan-600 hover:bg-cyan-700",
      accentText: "text-cyan-700",
      ring: "focus:ring-cyan-600/30 focus:border-cyan-600 ring-cyan-600/40",
      subActBg: "bg-cyan-100/40 hover:bg-cyan-100/70",
    },
  };

  if (mapping[catId]) {
    return mapping[catId];
  }

  const fallbackPresets = [
    {
      bg: "bg-blue-50/95",
      bgHover: "hover:bg-blue-100",
      border: "border-blue-300",
      borderSelected: "border-blue-600",
      text: "text-blue-950 font-black",
      textSelected: "text-blue-950 font-black",
      badge: "bg-blue-200 border-blue-300",
      badgeText: "text-blue-900 font-extrabold",
      accentBg: "bg-blue-600 hover:bg-blue-700",
      accentText: "text-blue-700",
      ring: "focus:ring-blue-600/30 focus:border-blue-600 ring-blue-600/40",
      subActBg: "bg-blue-100/40 hover:bg-blue-100/70",
    },
    {
      bg: "bg-orange-50/95",
      bgHover: "hover:bg-orange-100",
      border: "border-orange-300",
      borderSelected: "border-orange-600",
      text: "text-orange-950 font-black",
      textSelected: "text-orange-950 font-black",
      badge: "bg-orange-200 border-orange-300",
      badgeText: "text-orange-900 font-extrabold",
      accentBg: "bg-orange-600 hover:bg-orange-700",
      accentText: "text-orange-700",
      ring: "focus:ring-orange-600/30 focus:border-orange-600 ring-orange-600/40",
      subActBg: "bg-orange-100/40 hover:bg-orange-100/70",
    },
    {
      bg: "bg-pink-50/95",
      bgHover: "hover:bg-pink-100",
      border: "border-pink-300",
      borderSelected: "border-pink-600",
      text: "text-pink-950 font-black",
      textSelected: "text-pink-950 font-black",
      badge: "bg-pink-200 border-pink-300",
      badgeText: "text-pink-900 font-extrabold",
      accentBg: "bg-pink-600 hover:bg-pink-700",
      accentText: "text-pink-700",
      ring: "focus:ring-pink-600/30 focus:border-pink-600 ring-pink-600/40",
      subActBg: "bg-pink-100/40 hover:bg-pink-100/70",
    },
    {
      bg: "bg-lime-50/95",
      bgHover: "hover:bg-lime-100",
      border: "border-lime-300",
      borderSelected: "border-lime-600",
      text: "text-lime-950 font-black",
      textSelected: "text-lime-950 font-black",
      badge: "bg-lime-200 border-lime-300",
      badgeText: "text-lime-900 font-extrabold",
      accentBg: "bg-lime-600 hover:bg-lime-700",
      accentText: "text-lime-700",
      ring: "focus:ring-lime-600/30 focus:border-lime-600 ring-lime-600/40",
      subActBg: "bg-lime-100/40 hover:bg-lime-100/70",
    },
    {
      bg: "bg-fuchsia-50/95",
      bgHover: "hover:bg-fuchsia-100",
      border: "border-fuchsia-300",
      borderSelected: "border-fuchsia-600",
      text: "text-fuchsia-950 font-black",
      textSelected: "text-fuchsia-950 font-black",
      badge: "bg-fuchsia-200 border-fuchsia-300",
      badgeText: "text-fuchsia-900 font-extrabold",
      accentBg: "bg-fuchsia-600 hover:bg-fuchsia-700",
      accentText: "text-fuchsia-700",
      ring: "focus:ring-fuchsia-600/30 focus:border-fuchsia-600 ring-fuchsia-600/40",
      subActBg: "bg-fuchsia-100/40 hover:bg-fuchsia-100/70",
    },
  ];

  let sum = 0;
  for (let i = 0; i < catId.length; i++) {
    sum += catId.charCodeAt(i);
  }
  return fallbackPresets[sum % fallbackPresets.length];
};

const categoryPillConfig: Record<
  string,
  {
    label: string;
    icon: React.ComponentType<any>;
    color: string;
    borderSelected: string;
    bgSelected: string;
  }
> = {
  prothese: {
    label: "PROTHÈSE",
    icon: Layers,
    color: "text-[#c2410c]",
    borderSelected: "border-[#c2410c]",
    bgSelected: "bg-[#fff7ed]",
  },
  implantologie: {
    label: "IMPLANTOLOGIE",
    icon: Syringe,
    color: "text-[#0f766e]",
    borderSelected: "border-[#0f766e]",
    bgSelected: "bg-[#f0fdfa]",
  },
  chirurgie: {
    label: "CHIRURGIE",
    icon: Activity,
    color: "text-[#be123c]",
    borderSelected: "border-[#be123c]",
    bgSelected: "bg-[#fff1f2]",
  },
  esthetique: {
    label: "ESTHÉTIQUE",
    icon: Sparkles,
    color: "text-[#a21caf]",
    borderSelected: "border-[#a21caf]",
    bgSelected: "bg-[#fdf4ff]",
  },
  parodontologie: {
    label: "PARODONTOLOGIE",
    icon: Heart,
    color: "text-[#4338ca]",
    borderSelected: "border-[#4338ca]",
    bgSelected: "bg-[#eef2ff]",
  },
  orthodontie: {
    label: "ORTHODONTIE",
    icon: TrendingUp,
    color: "text-[#047857]",
    borderSelected: "border-[#047857]",
    bgSelected: "bg-[#ecfdf5]",
  },
  radiologie: {
    label: "RADIOLOGIE",
    icon: Camera,
    color: "text-[#0369a1]",
    borderSelected: "border-[#0369a1]",
    bgSelected: "bg-[#f0f9ff]",
  },
  omnipratique: {
    label: "OMNIPRATIQUE",
    icon: BriefcaseMedical,
    color: "text-[#7c3aed]",
    borderSelected: "border-[#7c3aed]",
    bgSelected: "bg-[#faf5ff]",
  },
  eclaircissement: {
    label: "ÉCLAIRCISSEMENT",
    icon: Zap,
    color: "text-[#b45309]",
    borderSelected: "border-[#b45309]",
    bgSelected: "bg-[#fffbeb]",
  },
  soin_dentaire: {
    label: "SOIN DENTAIRE",
    icon: Sparkles,
    color: "text-[#0d9488]",
    borderSelected: "border-[#0d9488]",
    bgSelected: "bg-[#f0fdfa]",
  },
};

const getCategoryPillConfig = (id: string, name: string) => {
  if (categoryPillConfig[id]) {
    return categoryPillConfig[id];
  }
  const lowerName = name.toLowerCase();
  if (lowerName.includes("prothèse") || lowerName.includes("prothese"))
    return categoryPillConfig.prothese;
  if (lowerName.includes("implant")) return categoryPillConfig.implantologie;
  if (lowerName.includes("chirurg")) return categoryPillConfig.chirurgie;
  if (lowerName.includes("esthét") || lowerName.includes("esthet"))
    return categoryPillConfig.esthetique;
  if (lowerName.includes("parodont")) return categoryPillConfig.parodontologie;
  if (lowerName.includes("orthodont") || lowerName.includes("odf"))
    return categoryPillConfig.orthodontie;
  if (lowerName.includes("radio")) return categoryPillConfig.radiologie;
  if (lowerName.includes("omni")) return categoryPillConfig.omnipratique;
  if (lowerName.includes("éclair") || lowerName.includes("eclair"))
    return categoryPillConfig.eclaircissement;
  if (lowerName.includes("soin")) return categoryPillConfig.soin_dentaire;

  const colors = [
    {
      color: "text-[#0369a1]",
      borderSelected: "border-[#0369a1]",
      bgSelected: "bg-[#f0f9ff]",
      icon: ListChecks,
    },
    {
      color: "text-[#4f46e5]",
      borderSelected: "border-[#4f46e5]",
      bgSelected: "bg-[#f5f3ff]",
      icon: ListChecks,
    },
    {
      color: "text-[#0891b2]",
      borderSelected: "border-[#0891b2]",
      bgSelected: "bg-[#ecfeff]",
      icon: ListChecks,
    },
    {
      color: "text-[#2563eb]",
      borderSelected: "border-[#2563eb]",
      bgSelected: "bg-[#f0f9ff]",
      icon: ListChecks,
    },
  ];
  return colors[id.length % colors.length];
};

const _mapSoinDentaireTo4Levels = (
  subAct: any,
): { category: string; protocol: string } => {
  if (subAct && subAct.categoryName && subAct.protocolName) {
    return {
      category: subAct.categoryName,
      protocol: subAct.protocolName,
    };
  }
  const label = subAct && subAct.label ? subAct.label.toLowerCase() : "";
  if (
    label.includes("ouvert") ||
    label.includes("pulpectomie") ||
    label.includes("canalaire") ||
    label.includes("canal") ||
    label.includes("bio-pulpectomie")
  ) {
    return { category: "Endodontie", protocol: "Bio-Pulpectomie" };
  }
  if (
    label.includes("reprise") ||
    label.includes("retrait") ||
    label.includes("instrument")
  ) {
    return {
      category: "Endodontie",
      protocol: "Reprise et Retrait d'obstacle",
    };
  }
  if (
    label.includes("carie") ||
    label.includes("exérèse") ||
    label.includes("composite") ||
    label.includes("amalgame") ||
    label.includes("coiffage") ||
    label.includes("pulp")
  ) {
    return {
      category: "Dentisterie Restauratrice",
      protocol: "Traitement de Carie Simple",
    };
  }
  if (
    label.includes("inlay") ||
    label.includes("onlay") ||
    label.includes("coronaire") ||
    label.includes("tenon") ||
    label.includes("radiculaire") ||
    label.includes("complexe") ||
    label.includes("reconstitution")
  ) {
    return {
      category: "Dentisterie Restauratrice",
      protocol: "Reconstruction Coronaire",
    };
  }
  return { category: "Général", protocol: "Protocole Standard" };
};

const getSubActGroupId = (
  subAct: any,
): "endo" | "cons" | "reconstitution" => {
  if (subAct && subAct.categoryName) {
    const cat = subAct.categoryName.toLowerCase();
    if (cat.includes("endodontie") || cat === "endo") return "endo";
    if (cat.includes("reconstitution") || cat === "reconstitution") return "reconstitution";
    return "cons";
  }

  const label = (subAct.label || "").toLowerCase();

  if (
    [
      "inlay",
      "onlay",
      "fibre",
      "tenon",
      "reconstitution",
    ].some((k) => label.includes(k))
  ) {
    return "reconstitution";
  }

  if (
    [
      "pulpectomie",
      "parage",
      "cavité d'accès",
      "cavite d'acces",
      "canalaire",
      "canal",
      "reprise de traitement",
      "reprise de trt",
      "séance unique",
      "seance unique",
      "mise en forme",
      "bypass",
      "instrument",
      "endodontie",
      "endo",
    ].some((k) => label.includes(k))
  ) {
    return "endo";
  }

  return "cons";
};

const getSubGroupUIProps = (
  groupId: "endo" | "cons" | "reconstitution",
) => {
  switch (groupId) {
    case "endo":
      return {
        labelFr: "Endodontie",
        labelAr: "علاج العصب",
        bg: "bg-rose-50/95",
        bgHover: "hover:bg-rose-100",
        border: "border-rose-450",
        borderSelected: "border-rose-700",
        text: "text-rose-950 font-black",
        textSelected: "text-rose-950 font-black",
        badge: "bg-rose-600 border-rose-700 text-white shadow-sm font-black",
        badgeText: "text-rose-50 font-extrabold",
        accentBg: "bg-rose-700 hover:bg-rose-800",
        accentText: "text-rose-700",
      };
    case "cons":
      return {
        labelFr: "Odontologie",
        labelAr: "طب الأسنان",
        bg: "bg-blue-50/95",
        bgHover: "hover:bg-blue-100",
        border: "border-blue-450",
        borderSelected: "border-blue-700",
        text: "text-blue-950 font-black",
        textSelected: "text-blue-950 font-black",
        badge: "bg-blue-600 border-blue-700 text-white shadow-sm font-black",
        badgeText: "text-blue-50 font-extrabold",
        accentBg: "bg-blue-700 hover:bg-blue-800",
        accentText: "text-blue-600",
      };
    case "reconstitution":
      return {
        labelFr: "Reconstitution",
        labelAr: "إعادة بناء الأسنان",
        bg: "bg-teal-50/95",
        bgHover: "hover:bg-teal-100",
        border: "border-teal-450",
        borderSelected: "border-teal-700",
        text: "text-teal-950 font-black",
        textSelected: "text-teal-950 font-black",
        badge: "bg-teal-600 border-teal-700 text-white shadow-sm font-black",
        badgeText: "text-teal-50 font-extrabold",
        accentBg: "bg-teal-700 hover:bg-teal-800",
        accentText: "text-teal-600",
      };
  }
};

const getSubActSubGroupId = (subAct: any): string => {
  const label = (subAct.label || "").toLowerCase();
  
  if (subAct.protocolName) {
    const proto = subAct.protocolName.toLowerCase();
    if (proto.includes("bio")) return "biopulpectomie";
    if (proto.includes("necro") || proto.includes("nécro")) return "necropulpectomie";
    if (proto.includes("reprise")) return "reprise";
    if (proto.includes("initial")) return "restauration";
    if (proto.includes("refection") || proto.includes("réfection")) return "refection";
    if (proto.includes("deja") || proto.includes("déjà")) return "deja_deja";
    if (proto.includes("fibre")) return "fibre";
    if (proto.includes("inlay")) return "inlay";
    if (proto.includes("onlay")) return "onlay";
  }
  
  if (subAct.categoryName) {
    const cat = subAct.categoryName.toLowerCase();
    if (cat.includes("initial")) return "restauration";
    if (cat.includes("refection") || cat.includes("réfection")) return "refection";
    if (cat.includes("deja") || cat.includes("déjà")) return "deja_deja";
    if (cat.includes("fibre")) return "fibre";
    if (cat.includes("inlay")) return "inlay";
    if (cat.includes("onlay")) return "onlay";
  }

  // Reconstitution Group
  if (label.includes("fibre")) {
    return "fibre";
  }
  if (label.includes("inlay")) {
    return "inlay";
  }
  if (label.includes("onlay")) {
    return "onlay";
  }

  // Endodontie
  if (label.includes("biopulpectomie") || label.includes("bio-pulpectomie") || (label.includes("bio") && label.includes("pulp"))) {
    return "biopulpectomie";
  }
  if (label.includes("nécropulpectomie") || label.includes("necropulpectomie") || (label.includes("necro") && label.includes("pulp"))) {
    return "necropulpectomie";
  }
  if (label.includes("reprise") || label.includes("re-traitement") || label.includes("retraitement")) {
    return "reprise";
  }
  
  // Odontologie
  if (label.includes("deja") || label.includes("déjà")) {
    return "deja_deja";
  }
  if (label.includes("initiale") || label.includes("initial") || label.includes("composite") || label.includes("amalgame")) {
    return "restauration";
  }
  if (label.includes("réfection") || label.includes("refection") || label.includes("remplacement")) {
    return "refection";
  }

  // Default fallbacks based on group
  const group = getSubActGroupId(subAct);
  if (group === "endo") {
    return "biopulpectomie";
  } else if (group === "reconstitution") {
    return "fibre";
  } else {
    return "restauration";
  }
};

const TreatmentSettingsModal: React.FC<TreatmentSettingsModalProps> = ({
  isOpen,
  onClose,
  lang,
  diseases,
  setDiseases,
  acts,
  setActs,
  protocols,
  setProtocols,
  quickPrices,
  setQuickPrices,
  subOptions,
  setSubOptions,
  isInline,
  forceTab,
}) => {
  const [activeTab, setActiveTab] = useState<"diseases" | "acts">(
    forceTab || "acts",
  );
  const [_fourLevelMode, _setFourLevelMode] = useState<boolean>(true);
  const [newSubActCategory, _setNewSubActCategory] =
    useState<string>("Endodontie");
  const [newSubActProtocol, _setNewSubActProtocol] = useState<string>(
    "Bio-Pulpectomie",
  );

  useEffect(() => {
    if (forceTab) {
      setActiveTab(forceTab);
    }
  }, [forceTab]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(
    null,
  );
  const [selectedSubActLabel, setSelectedSubActLabel] = useState<string | null>(
    null,
  );
  const [selectedSoinSubGroup, setSelectedSoinSubGroup] = useState<
    "all" | "endo" | "cons" | "reconstitution"
  >("all");
  const [selectedSoinSubSubGroup, setSelectedSoinSubSubGroup] = useState<
    "all" | "biopulpectomie" | "necropulpectomie" | "reprise" | "restauration" | "refection" | "deja_deja" | "fibre" | "inlay" | "onlay"
  >("all");

  // Search filter states
  const [actSearchQuery, _setActSearchQuery] = useState("");
  const [subActSearchQuery, _setSubActSearchQuery] = useState("");
  const [diseaseSearchQuery, setDiseaseSearchQuery] = useState("");

  // Modals / Quick Actions state
  const [isAddingAct, setIsAddingAct] = useState(false);
  const [newActName, setNewActName] = useState("");
  const [newActNameAr, setNewActNameAr] = useState("");

  const [isAddingSubAct, setIsAddingSubAct] = useState(false);
  const [newSubActName, setNewSubActName] = useState("");
  const [newSubActNameAr, setNewSubActNameAr] = useState("");
  const [newSubActPrices, setNewSubActPrices] = useState<number[]>([0, 0, 0]);

  const [isAddingDisease, setIsAddingDisease] = useState(false);
  const [newDiseaseName, setNewDiseaseName] = useState("");
  const [newDiseaseConduite, setNewDiseaseConduite] = useState("");

  const trans = getTranslation(lang);
  const t = trans.treatmentSettings;
  const currency = useCurrency(lang);

  // Initialize selectedCategoryId to the first available category if not set
  useEffect(() => {
    if (!selectedCategoryId && acts.length > 0) {
      setSelectedCategoryId(acts[0].id);
    }
  }, [acts, selectedCategoryId]);

  useEffect(() => {
    setSelectedSubActLabel(null);
    setSelectedSoinSubGroup("all");
    setSelectedSoinSubSubGroup("all");
  }, [selectedCategoryId]);

  const handleAddDisease = () => {
    setIsAddingDisease(true);
    setNewDiseaseName("");
    setNewDiseaseConduite("");
  };

  const handleConfirmAddDisease = () => {
    if (!newDiseaseName.trim()) return;
    const name = newDiseaseName.trim();
    const info = newDiseaseConduite.trim();
    const id = `disease_${Date.now()}`;

    // Language specifics
    let dObject: any = { id, hidden: false };
    if (lang === "ar") {
      dObject.ar = name;
      dObject.fr = name; // fallback
      dObject.conduiteAr = info;
      dObject.conduite = info; // fallback
    } else if (lang === "en") {
      dObject.en = name;
      dObject.fr = name; // fallback
      dObject.conduiteEn = info;
      dObject.conduite = info; // fallback
    } else {
      dObject.fr = name;
      dObject.conduite = info;
    }

    setDiseases([...diseases, dObject]);
    setIsAddingDisease(false);
    setNewDiseaseName("");
    setNewDiseaseConduite("");
  };

  const _handleAddAct = () => {
    setIsAddingAct(true);
    setNewActName("");
    setNewActNameAr("");
  };

  const handleConfirmAddAct = () => {
    if (!newActName.trim() && !newActNameAr.trim()) return;
    const finalFr = newActName.trim() || newActNameAr.trim();
    const finalAr = newActNameAr.trim() || newActName.trim();
    const id = `act_${Date.now()}`;

    setActs([...acts, { id, fr: finalFr, ar: finalAr }]);
    setIsAddingAct(false);
    setNewActName("");
    setNewActNameAr("");
    setSelectedCategoryId(id);
  };

  const handleAddSubAct = () => {
    setNewSubActName("");
    setNewSubActNameAr("");
    setNewSubActPrices([0, 0, 0]);

    if (selectedCategoryId === "soin_dentaire") {
      if (selectedSoinSubGroup === "endo") {
        _setNewSubActCategory("Endodontie");
        if (selectedSoinSubSubGroup === "necropulpectomie") {
          _setNewSubActProtocol("Nécropulpectomie");
        } else if (selectedSoinSubSubGroup === "reprise") {
          _setNewSubActProtocol("Reprise de traitement");
        } else {
          _setNewSubActProtocol("Biopulpectomie");
        }
      } else if (selectedSoinSubGroup === "cons") {
        _setNewSubActCategory("Odontologie");
        if (selectedSoinSubSubGroup === "refection") {
          _setNewSubActProtocol("réfection de restauration");
        } else if (selectedSoinSubSubGroup === "deja_deja") {
          _setNewSubActProtocol("deja fait");
        } else {
          _setNewSubActProtocol("restauration initial");
        }
      } else if (selectedSoinSubGroup === "reconstitution") {
        _setNewSubActCategory("Reconstitution");
        if (selectedSoinSubSubGroup === "inlay") {
          _setNewSubActProtocol("inlay");
        } else if (selectedSoinSubSubGroup === "onlay") {
          _setNewSubActProtocol("onlay");
        } else {
          _setNewSubActProtocol("fibre");
        }
      } else {
        _setNewSubActCategory("Endodontie");
        _setNewSubActProtocol("Biopulpectomie");
      }
    }

    setIsAddingSubAct(true);
  };

  const handleConfirmAddSubAct = () => {
    if (
      (!newSubActName.trim() && !newSubActNameAr.trim()) ||
      !selectedCategoryId
    )
      return;

    const finalFr = newSubActName.trim() || newSubActNameAr.trim();
    const finalAr = newSubActNameAr.trim() || newSubActName.trim();
    const current = subOptions[selectedCategoryId]?.fr || [];

    // Add extra properties for 4 levels
    const extraProps =
      selectedCategoryId === "soin_dentaire"
        ? {
            categoryName: newSubActCategory,
            protocolName: newSubActProtocol,
          }
        : {};

    const updated = [
      ...current,
      {
        label: finalFr,
        labelAr: finalAr,
        prices: newSubActPrices,
        ...extraProps,
      },
    ];

    setSubOptions({
      ...subOptions,
      [selectedCategoryId]: { fr: updated },
    });

    setIsAddingSubAct(false);
    setNewSubActName("");
    setNewSubActNameAr("");
    setNewSubActPrices([0, 0, 0]);
  };

  const _updateDisease = (id: string, field: keyof Disease, value: string) => {
    setDiseases(
      diseases.map((d) => (d.id === id ? { ...d, [field]: value } : d)),
    );
  };

  const _updateAct = (id: string, field: keyof DentalAct, value: any) => {
    setActs(acts.map((a) => (a.id === id ? { ...a, [field]: value } : a)));
  };

  const _deleteDisease = (id: string) => {
    setDiseases(diseases.filter((d) => d.id !== id));
  };

  const deleteAct = (id: string, isSystem: boolean) => {
    if (isSystem) return;
    setActs(acts.filter((a) => a.id !== id));

    // Clean associated protocols and sub-acts to avoid orphaned data
    const newProtocols = { ...protocols };
    delete newProtocols[id];
    setProtocols(newProtocols);

    const newSubOptions = { ...subOptions };
    delete newSubOptions[id];
    setSubOptions(newSubOptions);

    if (selectedCategoryId === id) {
      const remaining = acts.filter((a) => a.id !== id);
      setSelectedCategoryId(remaining.length > 0 ? remaining[0].id : null);
    }
  };

  // Filter lists based on search keys
  const filteredActs = acts.filter((act) => {
    const term = actSearchQuery.toLowerCase();
    return (
      act.fr.toLowerCase().includes(term) ||
      (act.ar && act.ar.toLowerCase().includes(term))
    );
  });

  const filteredDiseases = diseases.filter((disease) => {
    const term = diseaseSearchQuery.toLowerCase();
    return (
      disease.fr.toLowerCase().includes(term) ||
      (disease.ar && disease.ar.toLowerCase().includes(term)) ||
      (disease.conduite && disease.conduite.toLowerCase().includes(term))
    );
  });

  const activeCategory = acts.find((a) => a.id === selectedCategoryId);
  const rawSubActs = selectedCategoryId
    ? subOptions[selectedCategoryId]?.fr || []
    : [];
  const filteredSubActs = rawSubActs.filter((sub) => {
    const term = subActSearchQuery.toLowerCase();
    const matchesSearch =
      sub.label.toLowerCase().includes(term) ||
      (sub.labelAr && sub.labelAr.toLowerCase().includes(term));
    if (!matchesSearch) return false;

    if (selectedCategoryId === "soin_dentaire") {
      if (selectedSoinSubGroup !== "all") {
        const group = getSubActGroupId(sub);
        if (group !== selectedSoinSubGroup) return false;

        if (selectedSoinSubSubGroup !== "all") {
          const subGroup = getSubActSubGroupId(sub);
          if (subGroup !== selectedSoinSubSubGroup) return false;
        }
      }
    } else {
      if (selectedSubActLabel && sub.label !== selectedSubActLabel)
        return false;
    }
    return true;
  });

  if (!isOpen && !isInline) return null;

  const content = (
    <>
      <div
        className={
          isInline
            ? forceTab === "acts"
              ? "relative w-full max-w-full bg-white border border-slate-200 rounded-[1.5rem] shadow-sm flex flex-col overflow-hidden text-start h-[85vh] md:h-[88vh]"
              : "w-full flex flex-col text-start gap-5"
            : "relative w-full h-full bg-slate-50 flex flex-col overflow-hidden text-start"
        }
      >
        {/* Top Header */}
        {(!isInline || forceTab !== "diseases") && (
          <div className="px-6 py-4 border-b border-slate-200 bg-white flex flex-col lg:flex-row lg:items-center justify-between gap-4 shrink-0 shadow-sm">
            {forceTab === "acts" ? (
              <div className="flex-1 flex flex-col md:flex-row md:items-center justify-between gap-4 w-full">
                {/* 5-col Grid layout representing categories stack */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 flex-1 max-w-5xl">
                  {filteredActs.map((act, actIdx) => {
                    const isSelected = selectedCategoryId === act.id;
                    const actName = getActName(act, lang);
                    const pillConfig = getCategoryPillConfig(act.id, actName);
                    const IconComponent = pillConfig.icon;
                    const qty = subOptions[act.id]?.fr?.length || 0;

                    return (
                      <button
                        key={`${act.id || "act"}-${actIdx}`}
                        type="button"
                        onClick={() => setSelectedCategoryId(act.id)}
                        className={`flex items-center gap-2 px-3 py-2 rounded-xl border transition-all text-left font-black text-[10px] uppercase tracking-wider shadow-sm active:scale-95 ${
                          isSelected
                            ? `${pillConfig.bgSelected} ${pillConfig.borderSelected} ${pillConfig.color} border-2 shadow-md`
                            : `bg-slate-50 hover:bg-slate-100 text-slate-600 border-slate-200/80`
                        } ${act.hidden ? "opacity-40" : ""}`}
                      >
                        <IconComponent
                          size={13}
                          className={isSelected ? "" : "text-slate-400"}
                        />
                        <span className="truncate">{actName}</span>
                        <span
                          className={`text-[9px] px-1.5 py-0.5 rounded-full border leading-none ml-auto shrink-0 ${
                            isSelected
                              ? `${pillConfig.borderSelected} bg-white font-bold`
                              : "border-slate-200 bg-white text-slate-400"
                          }`}
                        >
                          {qty}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Config & Close actions */}
                <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                  <button
                    type="button"
                    onClick={onClose}
                    id="treatment-settings-save-btn"
                    className="px-5 py-2.5 bg-blue-600 border border-blue-700 hover:bg-blue-700 text-white rounded-xl font-bold transition-all shadow-md active:scale-95 flex items-center gap-2 text-xs"
                  >
                    <Save size={14} />
                    <span>Enregistrer les modifications</span>
                  </button>

                  {activeCategory && !activeCategory.isSystem && (
                    <button
                      type="button"
                      onClick={() => {
                        const actName = getActName(activeCategory, lang);
                        const confirmMsg =
                          lang === "ar"
                            ? `هل تريد حقًا حذف الفئة "${actName}" بجميع علاجاتها؟`
                            : `Voulez-vous vraiment supprimer la catégorie "${actName}" avec tous ses tarifs ?`;
                        if (confirm(confirmMsg)) {
                          deleteAct(activeCategory.id, false);
                        }
                      }}
                      className="p-3 text-rose-500 bg-rose-50 hover:bg-rose-100 hover:text-rose-600 rounded-xl transition-all border border-rose-100 shadow-sm active:scale-95"
                      title="Supprimer la catégorie active"
                    >
                      <Trash2 size={15} />
                    </button>
                  )}

                  {!isInline && (
                    <button
                      type="button"
                      onClick={onClose}
                      id="treatment-settings-close-btn"
                      className="w-11 h-11 bg-slate-100 text-slate-500 rounded-xl flex items-center justify-center hover:bg-rose-500 hover:text-white transition-all shadow-sm border border-slate-200 group active:scale-95 animate-fade-in"
                    >
                      <X
                        size={20}
                        className="group-hover:rotate-90 transition-transform duration-300"
                      />
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-emerald-500/10 text-emerald-600 rounded-2xl flex items-center justify-center shadow-sm">
                    <Settings
                      size={24}
                      className="animate-spin-slow text-emerald-500"
                    />
                  </div>
                  <div>
                    <h2 className="text-xl font-black text-slate-800 tracking-tight leading-none mb-1">
                      {forceTab === "diseases"
                        ? "Gestion des Pathologies"
                        : t.title}
                    </h2>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                      {forceTab === "diseases"
                        ? "Personnalisez votre liste d'alertes médicales"
                        : t.customizeSuggestions}
                    </p>
                  </div>
                </div>

                {/* Quick Segment Controls */}
                {!forceTab && (
                  <div className="hidden sm:flex bg-slate-100 p-1 rounded-2xl border border-slate-200">
                    <button
                      type="button"
                      onClick={() => setActiveTab("acts")}
                      className={`flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${
                        activeTab === "acts"
                          ? "bg-white text-emerald-600 shadow-sm"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      <BriefcaseMedical size={14} />
                      {t.acts}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab("diseases")}
                      className={`flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${
                        activeTab === "diseases"
                          ? "bg-white text-rose-600 shadow-sm"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      <ShieldAlert size={14} />
                      {t.diseases}
                    </button>
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    id="treatment-settings-save-btn"
                    className="px-5 py-2.5 bg-blue-600 border border-blue-700 hover:bg-blue-700 text-white rounded-xl font-bold transition-all shadow-md active:scale-95 flex items-center gap-2 text-xs"
                  >
                    <Save size={14} />
                    <span>Enregistrer</span>
                  </button>

                  {!isInline && (
                    <button
                      type="button"
                      onClick={onClose}
                      id="treatment-settings-close-btn"
                      className="w-10 h-10 bg-slate-100 text-slate-500 rounded-xl flex items-center justify-center hover:bg-rose-500 hover:text-white transition-all shadow-sm border border-slate-200/50 group"
                    >
                      <X
                        size={20}
                        className="group-hover:rotate-90 transition-transform duration-300"
                      />
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {/* Mobile Tab controls */}
        {!forceTab && (
          <div className="flex sm:hidden bg-slate-100 p-1 border-b border-slate-200">
            <button
              type="button"
              onClick={() => setActiveTab("acts")}
              className={`flex-1 flex items-center justify-center gap-2 py-3 text-xs font-black uppercase tracking-wider transition-all ${
                activeTab === "acts"
                  ? "bg-white text-emerald-600 border-b-2 border-emerald-500"
                  : "text-slate-500"
              }`}
            >
              <BriefcaseMedical size={14} />
              {t.acts}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("diseases")}
              className={`flex-1 flex items-center justify-center gap-2 py-3 text-xs font-black uppercase tracking-wider transition-all ${
                activeTab === "diseases"
                  ? "bg-white text-rose-600 border-b-2 border-rose-500"
                  : "text-slate-500"
              }`}
            >
              <ShieldAlert size={14} />
              {t.diseases}
            </button>
          </div>
        )}

        {/* Content Wrapper */}
        <div className="flex-1 overflow-hidden flex flex-col">
          {activeTab === "acts" ? (
            <div className="flex-1 flex flex-col overflow-hidden bg-slate-100/40">
              {/* BOTTOM DETAILS CANVAS: Sub-acts with Premium Pricing Lists */}
              <div className="flex-1 bg-slate-50 p-6 flex flex-col gap-6 overflow-y-auto custom-scrollbar">
                {activeCategory ? (
                  (() => {
                    const activeCategoryColors = getCategoryColors(
                      activeCategory.id,
                    );
                    return (
                      <>
                        {/* Active category panel header info */}
                        {/* Active category panel header info */}
                        <div
                          className={`p-4 rounded-[2rem] border flex flex-col gap-4 shadow-sm transition-all ${activeCategoryColors.bg} ${activeCategoryColors.border}`}
                        >
                          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div className="flex-1 flex items-center gap-2 overflow-x-auto pb-1.5 pt-1.5 px-2 max-w-full custom-scrollbar self-stretch md:self-auto">
                              {activeCategory.id === "soin_dentaire" ? (
                                <>
                                  {/* "Tous" option for soin_dentaire */}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedSoinSubGroup("all");
                                      setSelectedSoinSubSubGroup("all");
                                    }}
                                    className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all whitespace-nowrap active:scale-95 border ${
                                      selectedSoinSubGroup === "all"
                                        ? `${activeCategoryColors.badge} ${activeCategoryColors.borderSelected} ${activeCategoryColors.textSelected} border-2 shadow-sm font-black`
                                        : "bg-white hover:bg-slate-100 text-slate-600 border-slate-200"
                                    } shadow-sm`}
                                  >
                                    {lang === "ar" ? "الكل" : "Tous"}
                                  </button>

                                  {(["endo", "cons", "reconstitution"] as const).map(
                                    (subGrpId) => {
                                      const isSelected =
                                        selectedSoinSubGroup === subGrpId;
                                      const subGrpProps =
                                        getSubGroupUIProps(subGrpId);
                                      const labelText =
                                        lang === "ar"
                                          ? subGrpProps.labelAr
                                          : subGrpProps.labelFr;
                                      const qty = rawSubActs.filter(
                                        (sub) =>
                                          getSubActGroupId(sub) === subGrpId,
                                      ).length;

                                      return (
                                        <button
                                          key={subGrpId}
                                          type="button"
                                          onClick={() => {
                                            setSelectedSoinSubGroup(
                                              isSelected ? "all" : subGrpId,
                                            );
                                            setSelectedSoinSubSubGroup("all");
                                          }}
                                          className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all whitespace-nowrap active:scale-95 border flex items-center gap-2 ${
                                            isSelected
                                              ? `${subGrpProps.badge} ${subGrpProps.borderSelected} ${subGrpProps.textSelected} border-2 shadow-sm font-black`
                                              : "bg-white hover:bg-slate-100 text-slate-600 border-slate-200"
                                          } shadow-sm`}
                                        >
                                          <span>{labelText}</span>
                                          <span
                                            className={`text-[10px] px-1.5 py-0.5 rounded-full border leading-none ml-1 shrink-0 ${
                                              isSelected
                                                ? `${subGrpProps.borderSelected} bg-white font-bold`
                                                : "border-slate-200 bg-slate-50 text-slate-400 font-bold"
                                            }`}
                                          >
                                            {qty}
                                          </span>
                                        </button>
                                      );
                                    },
                                  )}
                                </>
                              ) : (
                                <>
                                  {/* "Tous" option */}
                                  <button
                                    type="button"
                                    onClick={() => setSelectedSubActLabel(null)}
                                    className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all whitespace-nowrap active:scale-95 border ${
                                      selectedSubActLabel === null
                                        ? `${activeCategoryColors.badge} ${activeCategoryColors.borderSelected} ${activeCategoryColors.textSelected} border-2 shadow-sm font-black`
                                        : "bg-white hover:bg-slate-100 text-slate-600 border-slate-200"
                                    } shadow-sm`}
                                  >
                                    {lang === "ar" ? "الكل" : "Tous"}
                                  </button>

                                  {Array.from(new Set(rawSubActs.map(s => s.label))).map((uniqueLabel) => {
                                    const matchingSubAct = rawSubActs.find(s => s.label === uniqueLabel);
                                    if (!matchingSubAct) return null;
                                    const isSelected =
                                      selectedSubActLabel === uniqueLabel;
                                    const subActName =
                                      lang === "ar"
                                        ? matchingSubAct.labelAr || uniqueLabel
                                        : uniqueLabel || matchingSubAct.labelAr;
                                    return (
                                      <button
                                        key={uniqueLabel}
                                        type="button"
                                        onClick={() =>
                                          setSelectedSubActLabel(
                                            isSelected ? null : uniqueLabel,
                                          )
                                        }
                                        className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all whitespace-nowrap active:scale-95 border ${
                                          isSelected
                                            ? `${activeCategoryColors.badge} ${activeCategoryColors.borderSelected} ${activeCategoryColors.textSelected} border-2 shadow-sm font-black`
                                            : "bg-white hover:bg-slate-100 text-slate-600 border-slate-200"
                                        } shadow-sm`}
                                      >
                                        {subActName}
                                      </button>
                                    );
                                  })}
                                </>
                              )}
                            </div>

                            {/* Always visible Add button to manage sub-acts/procedures */}
                            <button
                              type="button"
                              onClick={handleAddSubAct}
                              className={`px-4 py-2 text-xs font-black uppercase tracking-wider rounded-xl transition-all hover:opacity-90 active:scale-95 flex items-center gap-1.5 border shrink-0 ${activeCategoryColors.badge} ${activeCategoryColors.badgeText}`}
                            >
                              <Plus size={13} />
                              <span>
                                {lang === "ar" ? "إضافة خيار" : "Ajouter un acte"}
                              </span>
                            </button>
                          </div>

                          {/* Level 2 Sub-Sub-Group Nested Menu (soin_dentaire only when a group is active) */}
                          {activeCategory.id === "soin_dentaire" && selectedSoinSubGroup !== "all" && (
                            <div className="flex flex-col gap-2 border-t border-slate-200/40 pt-3 animate-fadeIn">
                              <span className="text-[9px] font-black tracking-widest text-[#536580]/60 uppercase">
                                {lang === "ar" ? "تصفية حسب الفئة الفرعية" : "Filtrer par sous-catégorie"}
                              </span>
                              <div className="flex items-center gap-2 overflow-x-auto pb-1 max-w-full custom-scrollbar">
                                {(() => {
                                  const subGrpProps = getSubGroupUIProps(selectedSoinSubGroup);
                                  const list = selectedSoinSubGroup === "endo" 
                                    ? [
                                        { id: "all", fr: "Tous", ar: "الكل" },
                                        { id: "biopulpectomie", fr: "Biopulpectomie", ar: "Biopulpectomie" },
                                        { id: "necropulpectomie", fr: "Nécropulpectomie", ar: "Nécropulpectomie" },
                                        { id: "reprise", fr: "Reprise de traitement", ar: "Reprise de traitement" }
                                      ] as const
                                    : selectedSoinSubGroup === "reconstitution"
                                    ? [
                                        { id: "all", fr: "Tous", ar: "الكل" },
                                        { id: "fibre", fr: "Fibre", ar: "Fibre" },
                                        { id: "inlay", fr: "Inlay", ar: "Inlay" },
                                        { id: "onlay", fr: "Onlay", ar: "Onlay" }
                                      ] as const
                                    : [
                                        { id: "all", fr: "Tous", ar: "الكل" },
                                        { id: "restauration", fr: "restauration initial", ar: "restauration initial" },
                                        { id: "refection", fr: "réfection de restauration", ar: "réfection de restauration" },
                                        { id: "deja_deja", fr: "deja fait", ar: "deja fait" }
                                      ] as const;

                                  return list.map((item) => {
                                    const isSubGrpSelected = selectedSoinSubSubGroup === item.id;
                                    const itemLabel = lang === "ar" ? item.ar : item.fr;
                                    
                                    // Count quantity of sub-acts in this level-2 group
                                    const qty = item.id === "all"
                                      ? rawSubActs.filter(sub => getSubActGroupId(sub) === selectedSoinSubGroup).length
                                      : rawSubActs.filter(sub => getSubActGroupId(sub) === selectedSoinSubGroup && getSubActSubGroupId(sub) === item.id).length;

                                    return (
                                      <button
                                        key={item.id}
                                        type="button"
                                        onClick={() => setSelectedSoinSubSubGroup(item.id)}
                                        className={`px-3 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-wider transition-all whitespace-nowrap active:scale-95 border flex items-center gap-1.5 ${
                                          isSubGrpSelected
                                            ? `${subGrpProps.badge} ${subGrpProps.borderSelected} ${subGrpProps.textSelected} shadow-sm scale-[1.02]`
                                            : "bg-white hover:bg-slate-100 text-slate-500 border-slate-200"
                                        }`}
                                      >
                                        <span>{itemLabel}</span>
                                        <span
                                          className={`text-[9px] px-1.5 py-0.2 rounded-full border leading-tight ${
                                            isSubGrpSelected
                                              ? `${subGrpProps.borderSelected} bg-white text-slate-700 font-bold`
                                              : "border-slate-200 bg-slate-50 text-slate-400 font-bold"
                                          }`}
                                        >
                                          {qty}
                                        </span>
                                      </button>
                                    );
                                  });
                                })()}
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Pricing list layout */}
                        <div className="grid grid-cols-1 gap-4">
                          {filteredSubActs.length === 0 ? (
                            <div className="bg-white rounded-3xl p-10 text-center border border-slate-200/50">
                              <Plus
                                size={36}
                                className="mx-auto text-slate-300 mb-3"
                              />
                              <h4 className="text-sm font-bold text-slate-600 mb-1">
                                {lang === "ar"
                                  ? "لا يوجد أي إجراء مخصص لهذه الفئة"
                                  : lang === "en"
                                    ? "No specific acts defined for this category"
                                    : "Aucun acte précis encadré pour cette catégorie"}
                              </h4>
                              <p className="text-xs text-slate-400 max-w-sm mx-auto mb-4">
                                {lang === "ar"
                                  ? "قم بإضافة إجراءات فرعية مخصصة وحدد ما يصل إلى 3 أسعار لكل منها."
                                  : lang === "en"
                                    ? "Add sub-acts and set up to 3 prices for this dental act."
                                    : "Ajoutez des sous-actes et fixez jusqu'à 3 tarifs pour cet acte dentaire."}
                              </p>
                              <button
                                onClick={handleAddSubAct}
                                className={`px-5 py-2.5 ${activeCategoryColors.badge} ${activeCategoryColors.badgeText} text-xs font-black uppercase tracking-wider rounded-xl transition-all hover:opacity-90`}
                              >
                                {lang === "ar"
                                  ? "إنشاء الإجراء الأول"
                                  : lang === "en"
                                    ? "Create first act"
                                    : "Créer le premier acte"}
                              </button>
                            </div>
                          ) : (
                            filteredSubActs.map((subAct, _idx) => {
                              // Find matching original index to modify parent state cleanly
                              const originalIdx = rawSubActs.findIndex(
                                (s) => s.label === subAct.label &&
                                  (s.categoryName || "").toLowerCase() === (subAct.categoryName || "").toLowerCase() &&
                                  (s.protocolName || "").toLowerCase() === (subAct.protocolName || "").toLowerCase()
                              );
                              if (originalIdx === -1) return null;

                              const cardColors =
                                selectedCategoryId === "soin_dentaire"
                                  ? getSubGroupUIProps(getSubActGroupId(subAct))
                                  : activeCategoryColors;

                              return (
                                <div
                                  key={`${subAct.label}-${subAct.protocolName || ""}-${originalIdx}`}
                                  className={`rounded-xl border py-1.5 px-3 md:py-2 md:px-4 shadow-sm hover:shadow-md transition-all flex flex-col gap-1 relative ${
                                    (subAct as any).hidden
                                      ? "opacity-55 bg-slate-100/50 border-slate-200"
                                      : `${cardColors.bg} ${cardColors.border}`
                                  }`}
                                >
                                  {/* Header Section of Act card */}
                                  <div className="flex items-center justify-between gap-2">
                                    {/* Subact label - Read Only */}
                                    <div className="flex-1 text-start flex items-center gap-1.5 min-w-0">
                                      <span
                                        className={`text-[8px] font-black uppercase ${cardColors.badgeText} ${cardColors.badge} px-1.5 py-0.5 rounded border border-current font-mono shrink-0`}
                                      >
                                        {lang === "ar"
                                          ? "AR"
                                          : lang === "en"
                                            ? "EN"
                                            : "FR"}
                                      </span>
                                      <h4
                                        className={`text-xs font-black leading-tight truncate min-w-0 flex-1 ${cardColors.textSelected}`}
                                        title={subAct.label}
                                      >
                                        {lang === "ar"
                                          ? subAct.labelAr || subAct.label
                                          : lang === "en"
                                            ? subAct.labelEn || subAct.label
                                            : subAct.label || subAct.labelAr}
                                      </h4>
                                    </div>

                                    <div className="flex items-center gap-1 shrink-0">
                                      {/* Overall Visibility Eye Toggle Button */}
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const updatedFr = [...rawSubActs];
                                          (
                                            updatedFr[originalIdx] as any
                                          ).hidden = !(
                                            updatedFr[originalIdx] as any
                                          ).hidden;
                                          setSubOptions({
                                            ...subOptions,
                                            [selectedCategoryId!]: {
                                              fr: updatedFr,
                                            },
                                          });
                                        }}
                                        className={`p-1 rounded-lg transition-all ${
                                          (subAct as any).hidden
                                            ? "text-rose-500 bg-rose-50 hover:bg-rose-100/80"
                                            : "text-slate-400 bg-slate-50/80 hover:text-slate-600 hover:bg-slate-100"
                                        }`}
                                        title={
                                          (subAct as any).hidden
                                            ? lang === "ar"
                                              ? "عرض الإجراء"
                                              : lang === "en"
                                                ? "Show act"
                                                : "Afficher l'acte"
                                            : lang === "ar"
                                              ? "إخفاء الإجراء"
                                              : lang === "en"
                                                ? "Hide act"
                                                : "Masquer l'acte"
                                        }
                                      >
                                        {(subAct as any).hidden ? (
                                          <EyeOff size={11} />
                                        ) : (
                                          <Eye size={11} />
                                        )}
                                      </button>

                                      {/* Trash action button */}
                                      <button
                                        onClick={() => {
                                          const labelText =
                                            lang === "ar"
                                              ? subAct.labelAr || subAct.label
                                              : lang === "en"
                                                ? subAct.labelEn || subAct.label
                                                : subAct.label ||
                                                  subAct.labelAr;
                                          const confirmMsg =
                                            lang === "ar"
                                              ? `هل تريد حقًا حذف هذا الإجراء: "${labelText}"؟`
                                              : lang === "en"
                                                ? `Are you sure you want to delete the act: "${labelText}"?`
                                                : `Voulez-vous vraiment supprimer l'acte: "${labelText}"?`;
                                          if (confirm(confirmMsg)) {
                                            const updatedFr = rawSubActs.filter(
                                              (_, i) => i !== originalIdx,
                                            );
                                            setSubOptions({
                                              ...subOptions,
                                              [selectedCategoryId!]: {
                                                fr: updatedFr,
                                              },
                                            });
                                          }
                                        }}
                                        className="p-1 text-rose-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors shrink-0"
                                      >
                                        <Trash2 size={12} />
                                      </button>
                                    </div>
                                  </div>

                                  {/* Premium 3 Prices Grid Deck */}
                                  <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-slate-100/70">
                                    {[0, 1, 2].map((priceIdx) => {
                                      const isHidden =
                                        subAct.hiddenPrices?.[priceIdx];

                                      // Custom colors for price visual categorization
                                      const cardTheme =
                                        priceIdx === 0
                                          ? {
                                              label:
                                                lang === "ar"
                                                  ? "Tarif Normal"
                                                  : lang === "en"
                                                    ? "Tarif A"
                                                    : "Tarif Normal",
                                              border: "border-slate-100",
                                              active:
                                                "focus-within:border-emerald-500 focus-within:ring-emerald-500/10",
                                              text: "text-emerald-500",
                                              bg: "bg-emerald-50 hover:bg-emerald-100/50",
                                            }
                                          : priceIdx === 1
                                            ? {
                                                label:
                                                  lang === "ar"
                                                    ? "Tarif Mutuelle"
                                                    : lang === "en"
                                                      ? "Tarif B"
                                                      : "Tarif Mutuelle",
                                                border: "border-slate-100",
                                                active:
                                                  "focus-within:border-amber-500 focus-within:ring-amber-500/10",
                                                text: "text-amber-500",
                                                bg: "bg-amber-50 hover:bg-amber-100/50",
                                              }
                                            : {
                                                label:
                                                  lang === "ar"
                                                    ? "Tarif Spécial"
                                                    : lang === "en"
                                                      ? "Tarif C"
                                                      : "Tarif Spécial",
                                                border: "border-slate-100",
                                                active:
                                                  "focus-within:border-indigo-500 focus-within:ring-indigo-500/10",
                                                text: "text-indigo-500",
                                                bg: "bg-indigo-50 hover:bg-indigo-100/50",
                                              };

                                      return (
                                        <div
                                          key={priceIdx}
                                          className={`px-2 py-0.5 bg-white rounded-lg border flex items-center gap-1 h-8 ${cardTheme.border} ${cardTheme.active} transition-all`}
                                        >
                                          <div className="flex-1 relative flex items-center min-w-0">
                                            <input
                                              type="number"
                                              value={
                                                subAct.prices?.[priceIdx] ?? ""
                                              }
                                              onChange={(e) => {
                                                const updatedFr = [
                                                  ...rawSubActs,
                                                ];
                                                const updatedPrices = [
                                                  ...(updatedFr[originalIdx]
                                                    .prices || [0, 0, 0]),
                                                ];
                                                updatedPrices[priceIdx] =
                                                  e.target.value === ""
                                                    ? 0
                                                    : Number(e.target.value);
                                                updatedFr[originalIdx].prices =
                                                  updatedPrices;
                                                setSubOptions({
                                                  ...subOptions,
                                                  [selectedCategoryId!]: {
                                                    fr: updatedFr,
                                                  },
                                                });
                                              }}
                                              className={`w-full bg-transparent text-[11px] font-black outline-none transition-all text-start leading-none min-w-0 pr-5 ${
                                                isHidden
                                                  ? "text-slate-400 opacity-40 line-through"
                                                  : "text-slate-800"
                                              }`}
                                              style={{ padding: 0 }}
                                              placeholder="0"
                                            />
                                            <span className="absolute right-0 text-[8px] font-bold text-slate-400 tracking-tight pointer-events-none">
                                              {currency}
                                            </span>
                                          </div>

                                          <button
                                            type="button"
                                            onClick={() => {
                                              const updatedFr = [
                                                ...rawSubActs,
                                              ];
                                              const currentHidden = [
                                                ...(updatedFr[originalIdx]
                                                  .hiddenPrices || [
                                                  false,
                                                  false,
                                                  false,
                                                ]),
                                              ];
                                              currentHidden[priceIdx] =
                                                !currentHidden[priceIdx];
                                              updatedFr[
                                                originalIdx
                                              ].hiddenPrices = currentHidden;
                                              setSubOptions({
                                                ...subOptions,
                                                [selectedCategoryId!]: {
                                                  fr: updatedFr,
                                                },
                                              });
                                            }}
                                            className={`p-0.5 rounded shrink-0 transition-all ${
                                              isHidden
                                                ? "text-rose-500 bg-rose-50"
                                                : "text-slate-300 hover:text-slate-600 hover:bg-slate-100"
                                            }`}
                                            title={
                                              isHidden
                                                ? lang === "ar"
                                                  ? "تفعيل"
                                                  : "Activer"
                                                : lang === "ar"
                                                  ? "إخفاء"
                                                  : "Masquer"
                                            }
                                          >
                                            {isHidden ? (
                                              <EyeOff size={10} />
                                            ) : (
                                              <Eye size={10} />
                                            )}
                                          </button>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>
                      </>
                    );
                  })()
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center p-8 bg-white rounded-3xl border border-slate-200/50">
                    <BriefcaseMedical
                      size={42}
                      className="text-slate-300 mb-3"
                    />
                    <h4 className="text-sm font-black text-slate-700">
                      {lang === "ar"
                        ? "لم يتم تحديد أي فئة"
                        : lang === "en"
                          ? "No category selected"
                          : "Aucune catégorie sélectionnée"}
                    </h4>
                    <p className="text-xs text-slate-400 mt-1 max-w-xs text-center">
                      {lang === "ar"
                        ? "اختر فئة من اللوحة الجانبية اليسرى لتكوين تسعير عيادتك المخصصة."
                        : lang === "en"
                          ? "Choose a category from the left panel to configure its clinical pricing."
                          : "Choisissez une catégorie sur le panneau de gauche pour configurer ses devis cliniques."}
                    </p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* TAB 2: Paths & Chronic Contraindication alerts */
            <div
              className={`flex-1 ${isInline ? "p-0" : "p-6 bg-slate-50"} overflow-y-auto flex flex-col gap-5 custom-scrollbar`}
            >
              {isInline ? (
                <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-4 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-rose-50 text-rose-600 rounded-xl flex items-center justify-center border border-rose-100 shadow-sm shrink-0">
                      <ShieldAlert
                        size={20}
                        className="text-rose-500 animate-pulse"
                      />
                    </div>
                    <div className="text-start">
                      <h3 className="text-sm font-black text-slate-800 tracking-tight leading-none mb-1">
                        {t.diseaseTitle}
                      </h3>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none">
                        {t.diseaseSubtitle}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-auto shrink-0 flex-wrap sm:flex-nowrap">
                    <div className="relative flex-1 sm:w-56">
                      <Search
                        size={14}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                      />
                      <input
                        type="text"
                        value={diseaseSearchQuery}
                        onChange={(e) => setDiseaseSearchQuery(e.target.value)}
                        placeholder={
                          lang === "ar"
                            ? "البحث عن سوابق..."
                            : "Rechercher pathologie..."
                        }
                        className="w-full pl-8 pr-3 py-2 bg-white border border-slate-200/80 rounded-xl text-xs font-bold text-slate-700 outline-none focus:border-rose-500 transition-all placeholder:text-slate-400"
                      />
                    </div>

                    <button
                      onClick={handleAddDisease}
                      className="flex items-center justify-center gap-1.5 px-3.5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-[10px] font-black uppercase transition-all shadow-md shadow-rose-200/40 shrink-0"
                    >
                      <Plus size={12} />
                      {lang === "ar"
                        ? "إضافة مرض جديد"
                        : lang === "en"
                          ? "Add Pathology"
                          : "Ajouter pathologie"}
                    </button>

                    <button
                      onClick={() => {
                        if (confirm(t.restoreConfirm)) {
                          setDiseases(COMMON_DISEASES as any);
                        }
                      }}
                      className="flex items-center justify-center gap-1.5 px-3.5 py-2.5 bg-white text-slate-600 border border-slate-200/80 rounded-xl text-[10px] font-black uppercase hover:bg-slate-100 transition-all shadow-sm shrink-0"
                    >
                      <RefreshCcw size={12} />
                      {t.restore}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center bg-rose-500/5 p-6 rounded-[2rem] border border-rose-500/10 gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-rose-600 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-rose-200/50 shrink-0 animate-pulse">
                      <ShieldAlert size={24} />
                    </div>
                    <div>
                      <h3 className="text-base font-black text-slate-800 leading-tight">
                        {t.diseaseTitle}
                      </h3>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">
                        {t.diseaseSubtitle}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 w-full md:w-auto shrink-0 flex-wrap md:flex-nowrap">
                    <div className="relative flex-1 md:w-56">
                      <Search
                        size={14}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                      />
                      <input
                        type="text"
                        value={diseaseSearchQuery}
                        onChange={(e) => setDiseaseSearchQuery(e.target.value)}
                        placeholder={
                          lang === "ar"
                            ? "البحث عن سوابق..."
                            : "Rechercher pathologie..."
                        }
                        className="w-full pl-8 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none focus:border-rose-500 transition-all placeholder:text-slate-400"
                      />
                    </div>

                    <button
                      onClick={handleAddDisease}
                      className="flex items-center justify-center gap-1.5 px-3.5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-[10px] font-black uppercase transition-all shadow-md shadow-rose-200/40 shrink-0"
                    >
                      <Plus size={12} />
                      {lang === "ar"
                        ? "إضافة مرض جديد"
                        : lang === "en"
                          ? "Add Pathology"
                          : "Ajouter pathologie"}
                    </button>

                    <button
                      onClick={() => {
                        if (confirm(t.restoreConfirm)) {
                          setDiseases(COMMON_DISEASES as any);
                        }
                      }}
                      className="flex items-center justify-center gap-1.5 px-3.5 py-2.5 bg-white text-slate-600 border border-slate-200/80 rounded-xl text-[10px] font-black uppercase hover:bg-slate-100 transition-all shadow-sm shrink-0"
                    >
                      <RefreshCcw size={12} />
                      {t.restore}
                    </button>
                  </div>
                </div>
              )}

              {/* Pathologies Cards Deck */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredDiseases.length === 0 ? (
                  <div className="col-span-full py-12 text-center bg-white border border-slate-200/50 rounded-3xl">
                    <ShieldAlert
                      size={36}
                      className="mx-auto text-slate-300 mb-2"
                    />
                    <p className="text-xs font-bold text-slate-400">
                      {lang === "ar"
                        ? "لم يتم العثور على أي مرض أو سوابق طبية"
                        : "Aucun antécédent médical configuré"}
                    </p>
                  </div>
                ) : (
                  filteredDiseases.map((disease, dIdx) => {
                    const _mainName =
                      lang === "ar"
                        ? disease.ar || disease.fr
                        : disease.fr || disease.ar;
                    const _altName = lang === "ar" ? disease.fr : disease.ar;
                    const _mainConduite =
                      lang === "ar"
                        ? disease.conduiteAr || disease.conduite
                        : disease.conduite || disease.conduiteAr;
                    const _altConduite =
                      lang === "ar" ? disease.conduite : disease.conduiteAr;

                    return (
                      <div
                        key={`${disease.id || "disease"}-${dIdx}`}
                        className={`bg-white p-5 rounded-3xl border border-slate-200/80 shadow-sm hover:shadow-md transition-all relative overflow-visible flex flex-col justify-between ${
                          disease.hidden ? "opacity-55 bg-slate-50/50" : ""
                        }`}
                      >
                        <div className="flex flex-col gap-4">
                          {/* Disease Display Block according to current application language */}
                          <div className="space-y-3.5">
                            {/* Disease Name & Toggle */}
                            <div className="flex items-start justify-between gap-4">
                              <div className="min-w-0 flex-1 space-y-1">
                                <span className="text-[9px] font-black uppercase text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-100/50 font-mono tracking-wider">
                                  {lang === "ar"
                                    ? "المرض"
                                    : lang === "en"
                                      ? "Pathology"
                                      : "Pathologie"}
                                </span>
                                {lang === "ar" ? (
                                  <div className="flex items-center gap-1.5 mt-1 text-right justify-start flex-row-reverse">
                                    <h4 className="text-xs font-black text-slate-800 leading-snug">
                                      {disease.ar || disease.fr}
                                    </h4>
                                  </div>
                                ) : lang === "en" ? (
                                  <div className="flex items-center gap-1.5 mt-1">
                                    <h4 className="text-xs font-black text-slate-800 leading-snug">
                                      {disease.en || disease.fr}
                                    </h4>
                                  </div>
                                ) : (
                                  <div className="flex items-center gap-1.5 mt-1">
                                    <h4 className="text-xs font-black text-slate-800 leading-snug">
                                      {disease.fr}
                                    </h4>
                                  </div>
                                )}
                              </div>

                              {/* Visibility Toggle Switch */}
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setDiseases(
                                      diseases.map((d) =>
                                        d.id === disease.id
                                          ? { ...d, hidden: !d.hidden }
                                          : d,
                                      ),
                                    );
                                  }}
                                  className={`p-2 rounded-xl transition-all ${
                                    disease.hidden
                                      ? "text-rose-500 bg-rose-50 hover:bg-rose-100/80"
                                      : "text-slate-400 bg-slate-50 hover:text-slate-600 hover:bg-slate-100"
                                  }`}
                                  title={
                                    disease.hidden
                                      ? lang === "ar"
                                        ? "عرض المرض"
                                        : "Afficher"
                                      : lang === "ar"
                                        ? "إخفاء المرض"
                                        : "Masquer"
                                  }
                                >
                                  {disease.hidden ? (
                                    <EyeOff size={15} />
                                  ) : (
                                    <Eye size={15} />
                                  )}
                                </button>
                              </div>
                            </div>

                            {/* Precautions / Conduite à tenir Block */}
                            <div className="p-4 bg-rose-50 rounded-2xl border border-rose-200 space-y-2 shadow-sm">
                              <span className="text-[8.5px] font-extrabold text-rose-500 uppercase tracking-widest block font-mono">
                                {lang === "ar"
                                  ? "الاحتياطات والتوجيهات"
                                  : lang === "en"
                                    ? "Instructions & Precautions"
                                    : "Instructions & Précautions"}
                              </span>

                              {lang === "ar" ? (
                                <div className="space-y-0.5 text-right">
                                  <p className="text-[11px] font-extrabold text-rose-950 leading-relaxed font-sans">
                                    {disease.conduiteAr ||
                                      disease.conduite ||
                                      "لا توجد احتياطات مسجلة"}
                                  </p>
                                </div>
                              ) : lang === "en" ? (
                                <div className="space-y-0.5">
                                  <p className="text-[11px] font-extrabold text-rose-950 leading-relaxed">
                                    {disease.conduiteEn ||
                                      disease.conduite ||
                                      "No instructions or precautions registered."}
                                  </p>
                                </div>
                              ) : (
                                <div className="space-y-0.5">
                                  <p className="text-[11px] font-extrabold text-rose-950 leading-relaxed">
                                    {disease.conduite ||
                                      "Aucune précaution spécifique enregistrée."}
                                  </p>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>


      </div>

      {/* DIALOG 1: Inside floating portal for Adding New Act Group */}
      <AnimatePresence>
        {isAddingAct && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAddingAct(false)}
              className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 15 }}
              className="relative w-full max-w-md bg-white rounded-[2.5rem] shadow-2xl border border-slate-200 p-8 flex flex-col gap-6"
              dir={lang === "ar" ? "rtl" : "ltr"}
            >
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center shrink-0">
                  <Plus size={22} className="text-emerald-500" />
                </div>
                <div className="text-start">
                  <h3 className="text-base font-black text-slate-800 leading-none mb-1">
                    {lang === "ar"
                      ? "فئة علاجية جديدة"
                      : lang === "en"
                        ? "New Act Category"
                        : "Nouvelle Catégorie d'Actes"}
                  </h3>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                    {lang === "ar"
                      ? "حدد اسم المجموعة العلاجية"
                      : lang === "en"
                        ? "Specify the dental group name"
                        : "Spécifiez le nom du groupe dentaire"}
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5 text-start">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">
                    {lang === "ar"
                      ? "الاسم بالفرنسية (الرئيسي)"
                      : lang === "en"
                        ? "French Name (Primary)"
                        : "Nom Français (Principal)"}
                  </label>
                  <input
                    autoFocus
                    type="text"
                    value={newActName}
                    onChange={(e) => setNewActName(e.target.value)}
                    onKeyDown={(e) =>
                      e.key === "Enter" && handleConfirmAddAct()
                    }
                    placeholder="Ex: Chirurgie Orale, Parodontologie..."
                    className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-4 py-3 text-xs font-bold text-slate-800 focus:border-emerald-500 focus:bg-white outline-none transition-all placeholder:text-slate-300"
                  />
                </div>

                <div className="space-y-1.5 text-start">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">
                    {lang === "ar"
                      ? "الاسم بالعربية"
                      : lang === "en"
                        ? "Arabic Name (Optional)"
                        : "Nom Arabe (Optionnel)"}
                  </label>
                  <input
                    type="text"
                    value={newActNameAr}
                    onChange={(e) => setNewActNameAr(e.target.value)}
                    onKeyDown={(e) =>
                      e.key === "Enter" && handleConfirmAddAct()
                    }
                    placeholder="Ex: جراحة الفم..."
                    className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-4 py-3 text-xs font-bold text-slate-800 focus:border-emerald-500 focus:bg-white outline-none transition-all placeholder:text-slate-300 text-start"
                    dir="rtl"
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => setIsAddingAct(false)}
                    className="flex-1 py-4 bg-slate-50 hover:bg-slate-100 text-slate-500 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all"
                  >
                    {t.cancel ||
                      (lang === "ar"
                        ? "إلغاء"
                        : lang === "en"
                          ? "Cancel"
                          : "Annuler")}
                  </button>
                  <button
                    onClick={handleConfirmAddAct}
                    className="flex-1 py-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-lg shadow-emerald-100 transition-all active:scale-95"
                  >
                    {lang === "ar"
                      ? "إنشاء"
                      : lang === "en"
                        ? "Create"
                        : "Créer"}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* DIALOG 2: Inside floating portal for Adding New Sub-Act */}
      <AnimatePresence>
        {isAddingSubAct && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAddingSubAct(false)}
              className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 15 }}
              className="relative w-full max-w-md bg-white rounded-[2.5rem] shadow-2xl border border-slate-200 p-8 flex flex-col gap-6"
              dir={lang === "ar" ? "rtl" : "ltr"}
            >
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center shrink-0">
                  <Plus size={22} className="text-emerald-500" />
                </div>
                <div className="text-start">
                  <h3 className="text-base font-black text-slate-800 leading-none mb-1">
                    {lang === "ar"
                      ? "إجراء فرعي جديد / خدمة"
                      : lang === "en"
                        ? "New Sub-Act / Procedure"
                        : "Nouveau Sous-Acte / Prestation"}
                  </h3>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                    {t.subActFor || "Pour"}{" "}
                    {activeCategory ? getActName(activeCategory, lang) : ""}
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5 text-start">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">
                    {lang === "ar"
                      ? "اسم الإجراء بالفرنسية"
                      : lang === "en"
                        ? "Act Name (French)"
                        : "Nom de l'Acte (Français)"}
                  </label>
                  <input
                    autoFocus
                    type="text"
                    value={newSubActName}
                    onChange={(e) => setNewSubActName(e.target.value)}
                    placeholder="Ex: Pulpectomie d'une molaire..."
                    className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-4 py-3 text-xs font-bold text-slate-800 focus:border-emerald-500 focus:bg-white outline-none transition-all placeholder:text-slate-300"
                  />
                </div>

                <div className="space-y-1.5 text-start">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">
                    {lang === "ar"
                      ? "اسم الإجراء بالعربية"
                      : lang === "en"
                        ? "Arabic Name (Optional)"
                        : "اسم الإجراء بالعربية"}
                  </label>
                  <input
                    type="text"
                    value={newSubActNameAr}
                    onChange={(e) => setNewSubActNameAr(e.target.value)}
                    placeholder="Ex: علاج جذر الضرس..."
                    className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-4 py-3 text-xs font-bold text-slate-800 focus:border-emerald-500 focus:bg-white outline-none transition-all placeholder:text-slate-300 text-start"
                    dir="rtl"
                  />
                </div>

                {/* 3 Input prices setup */}
                <div className="space-y-1.5 text-start">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1 block">
                    {lang === "ar"
                      ? "شبكة الأسعار الأولية (اختياري)"
                      : lang === "en"
                        ? "Initial Pricing Grid (Optional)"
                        : "Grille Tarifaire Initiale (Optionnel)"}
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[0, 1, 2].map((i) => (
                      <div key={i} className="space-y-1">
                        <span className="text-[8px] font-bold text-slate-400 uppercase tracking-wider block text-center">
                          {i === 0
                            ? lang === "ar"
                              ? "أ (عادي)"
                              : lang === "en"
                                ? "A (Normal)"
                                : "A (Normal)"
                            : i === 1
                              ? lang === "ar"
                                ? "ب (تأمين)"
                                : lang === "en"
                                  ? "B (Insurance)"
                                  : "B (Mutuelle)"
                              : lang === "ar"
                                ? "ج (خاص)"
                                : lang === "en"
                                  ? "C (Special)"
                                  : "C (Spécial)"}
                        </span>
                        <div className="relative flex items-center">
                          <input
                            type="number"
                            value={
                              newSubActPrices[i] === 0 ? "" : newSubActPrices[i]
                            }
                            onChange={(e) => {
                              const val =
                                e.target.value === ""
                                  ? 0
                                  : Number(e.target.value);
                              const updated = [...newSubActPrices];
                              updated[i] = val;
                              setNewSubActPrices(updated);
                            }}
                            placeholder="0"
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-bold text-center outline-none focus:border-emerald-500"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => setIsAddingSubAct(false)}
                    className="flex-1 py-4 bg-slate-50 hover:bg-slate-100 text-slate-500 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all"
                  >
                    {t.cancel ||
                      (lang === "ar"
                        ? "إلغاء"
                        : lang === "en"
                          ? "Cancel"
                          : "Annuler")}
                  </button>
                  <button
                    onClick={handleConfirmAddSubAct}
                    className="flex-1 py-4 bg-slate-900 border border-slate-950 hover:bg-slate-800 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all shadow-sm"
                  >
                    {lang === "ar"
                      ? "إنشاء"
                      : lang === "en"
                        ? "Create"
                        : "Créer"}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* DIALOG 3: Inside floating portal for Adding New Disease/Pathology */}
      <AnimatePresence>
        {isAddingDisease && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAddingDisease(false)}
              className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 15 }}
              className="relative w-full max-w-md bg-white rounded-[2.5rem] shadow-2xl border border-slate-200 p-8 flex flex-col gap-6"
              dir={lang === "ar" ? "rtl" : "ltr"}
            >
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center shrink-0">
                  <ShieldAlert size={22} className="text-rose-500" />
                </div>
                <div className="text-start">
                  <h3 className="text-base font-black text-slate-800 leading-none mb-1">
                    {lang === "ar"
                      ? "إضافة مرض / سابقة طبية جديدة"
                      : lang === "en"
                        ? "New Pathology / Alarm"
                        : "Nouvel Antécédent / Pathologie"}
                  </h3>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                    {lang === "ar"
                      ? "أضف مرضاً جديداً لتنبيه الكادر الطبي"
                      : lang === "en"
                        ? "Add clinical warning and precaution layout"
                        : "Ajoutez un avertissement médical personnalisé"}
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5 text-start">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">
                    {lang === "ar"
                      ? "اسم المرض"
                      : lang === "en"
                        ? "Pathology Name"
                        : "Nom de la Pathologie / Antécédent"}
                  </label>
                  <input
                    autoFocus
                    type="text"
                    value={newDiseaseName}
                    onChange={(e) => setNewDiseaseName(e.target.value)}
                    placeholder={
                      lang === "ar"
                        ? "مثال: حساسية البنسلين..."
                        : lang === "en"
                          ? "Ex: Heart Disease, Penicillin Allergy..."
                          : "Ex: Diabète, Cardiopathie, Hémophilie..."
                    }
                    className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-4 py-3 text-xs font-bold text-slate-800 focus:border-rose-500 focus:bg-white outline-none transition-all placeholder:text-slate-300"
                  />
                </div>

                <div className="space-y-1.5 text-start">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">
                    {lang === "ar"
                      ? "التوجيهات والاحتياطات (معلومات)"
                      : lang === "en"
                        ? "Instructions & Precautions"
                        : "Instructions & Précautions à suivre"}
                  </label>
                  <textarea
                    rows={3}
                    value={newDiseaseConduite}
                    onChange={(e) => setNewDiseaseConduite(e.target.value)}
                    placeholder={
                      lang === "ar"
                        ? "أدخل هنا التدابير الواجب اتخاذها عند علاج هذا المريض..."
                        : lang === "en"
                          ? "Enter what clinical measurements should be followed for this condition..."
                          : "Saisir les conduites à tenir spécifiques pour ce type d'antécédents..."
                    }
                    className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-4 py-3 text-xs font-bold text-slate-800 focus:border-rose-500 focus:bg-white outline-none transition-all placeholder:text-slate-300 custom-scrollbar resize-none"
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => setIsAddingDisease(false)}
                    className="flex-1 py-4 bg-slate-50 hover:bg-slate-100 text-slate-500 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all"
                  >
                    {lang === "ar"
                      ? "إلغاء"
                      : lang === "en"
                        ? "Cancel"
                        : "Annuler"}
                  </button>
                  <button
                    onClick={handleConfirmAddDisease}
                    className="flex-1 py-4 bg-rose-600 hover:bg-rose-700 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all shadow-md shadow-rose-200/40"
                  >
                    {lang === "ar"
                      ? "إنشاء"
                      : lang === "en"
                        ? "Create"
                        : "Créer"}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );

  if (isInline) {
    return content;
  }

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[600] flex items-stretch justify-stretch bg-slate-50">
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 15 }}
          className="w-full h-full flex flex-col overflow-hidden"
        >
          {content}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default TreatmentSettingsModal;
