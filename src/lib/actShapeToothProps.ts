import { classifyImplantActIconKind } from "./implantActs";
import { isCustomMaterialActName } from "./quickActsConfig";

export type ToothCropPart = "full" | "crown" | "root";

export type ToothClinicalCategoryKey =
  | "chirurgie"
  | "soin"
  | "prothese"
  | "parodontologie"
  | "odf"
  | "autre";

export type ToothExtractionType = "simple" | "chirurgicale";

export interface ActShapeToothVisualProps {
  hasTreatments?: boolean;
  isExtracted?: boolean;
  extractionType?: ToothExtractionType | null;
  isCrowned?: boolean;
  isProvisionalCrown?: boolean;
  isPreparedCrown?: boolean;
  isInlayCore?: boolean;
  isRootTreated?: boolean;
  isCanalsMedicated?: boolean;
  isCanalsPrepared?: boolean;
  isPulpotec?: boolean;
  isTemporaryDressing?: boolean;
  isOpenTooth?: boolean;
  isAccessCavity?: boolean;
  isDefinitiveFilled?: boolean;
  isAmalgamFilled?: boolean;
  isCustomMaterialFilled?: boolean;
  isComplexComposite?: boolean;
  isOnlay?: boolean;
  isOverlay?: boolean;
  isTenonPost?: boolean;
  isImplant?: boolean;
  isCrownOnImplant?: boolean;
  prostheticGumMode?: boolean;
  categoryKey?: ToothClinicalCategoryKey | null;
  cropPart?: ToothCropPart;
}

export function getActShapeToothProps(
  actName: string
): ActShapeToothVisualProps | null {
  const norm = (actName || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

  if (!norm) return null;

  if (/\bpulpotec\b|\bpulpotomie\b/.test(norm)) {
    return { isPulpotec: true, cropPart: "crown" };
  }
  if (/\bal+esage\b/.test(norm)) {
    return { isCanalsPrepared: true, isAccessCavity: true, cropPart: "root" };
  }
  if (/\bdesobturation\b/.test(norm)) {
    return { isCanalsPrepared: true, isAccessCavity: true, cropPart: "full" };
  }
  if (
    (/\bmedication\b/.test(norm) && /\bcanalaire\b|\bcanau/.test(norm)) ||
    /\bhydroxyde\s+de\s+calcium\b|\bca\(oh\)2\b/.test(norm)
  ) {
    return { isCanalsMedicated: true, isAccessCavity: true, cropPart: "root" };
  }
  if (
    /\bobturation\s+canalaire\b|\btraitement\s+endodontique\b/.test(norm) &&
    !/\bdesobturation\b/.test(norm)
  ) {
    return { isRootTreated: true, isAccessCavity: true, cropPart: "root" };
  }
  if (/\bcavite\s*d['’ ]?\s*acces\b|\bouverture\s+de\s+chambre\b/.test(norm)) {
    return { isAccessCavity: true, cropPart: "crown" };
  }
  if (/\blais{1,2}er\s+la\s+dent\s+ouverte\b|\bdent\s+ouverte\b/.test(norm)) {
    return { isOpenTooth: true, isAccessCavity: true, cropPart: "crown" };
  }
  if (/\bpansement\s+provisoire\b/.test(norm)) {
    return { isTemporaryDressing: true, cropPart: "crown" };
  }
  if (/\bcalmant\b|\beugenate\b|\birm\b|\bcavit\b/.test(norm)) {
    return { isTemporaryDressing: true, cropPart: "crown" };
  }
  if (/\bpansement\b/.test(norm)) {
    return { isTemporaryDressing: true, isAccessCavity: true, cropPart: "crown" };
  }
  if (isCustomMaterialActName(actName)) {
    return {
      isDefinitiveFilled: true,
      isCustomMaterialFilled: true,
      cropPart: "crown",
    };
  }
  if (/\bamalgame\b/.test(norm)) {
    return { isDefinitiveFilled: true, isAmalgamFilled: true, cropPart: "crown" };
  }
  if (/\btenon\b/.test(norm)) {
    return {
      isDefinitiveFilled: true,
      isAccessCavity: true,
      isTenonPost: true,
      cropPart: "full",
    };
  }
  if (
    /\breconstitution\b/.test(norm) &&
    /\bcomposite\b/.test(norm) &&
    !/\bfacette\b/.test(norm)
  ) {
    return {
      isDefinitiveFilled: true,
      isComplexComposite: true,
      cropPart: "crown",
    };
  }
  if (/\bobturation\s+composite\b/.test(norm)) {
    return { isDefinitiveFilled: true, cropPart: "crown" };
  }
  if (/\binlay[\s-]*core\b|\bfaux[\s-]*moignon\b/.test(norm)) {
    return { isInlayCore: true, cropPart: "full" };
  }
  if (/\boverlay\b/.test(norm)) {
    return { isOverlay: true, cropPart: "crown" };
  }
  if (/\bonlay\b/.test(norm)) {
    return { isOnlay: true, cropPart: "crown" };
  }
  if (/\bextraction\b/.test(norm)) {
    return {
      isExtracted: true,
      extractionType: /\bchirurgic/.test(norm) ? "chirurgicale" : "simple",
      cropPart: "root",
    };
  }
  const implantIconKind = classifyImplantActIconKind(actName);
  const isProvisionalCrown =
    /\bcouronne\b/.test(norm) &&
    /\bprovisoire\b/.test(norm) &&
    !/\brescellement\b|\brecellement\b|\bdescelle|\bdepose\b/.test(norm);
  if (implantIconKind === "crown_on_implant") {
    return {
      isImplant: true,
      isCrownOnImplant: true,
      ...(isProvisionalCrown ? { isProvisionalCrown: true } : {}),
      cropPart: "crown",
    };
  }
  if (/\bpreparation\b/.test(norm) && /\bempreinte\b/.test(norm)) {
    return {
      isPreparedCrown: true,
      hasTreatments: true,
      cropPart: "crown",
    };
  }
  if (
    /\bcouronne\b/.test(norm) &&
    !/\brescellement\b|\brecellement\b|\bdescelle|\bdepose\b|\bpreparation\b/.test(norm)
  ) {
    return {
      isCrowned: true,
      ...(isProvisionalCrown ? { isProvisionalCrown: true } : {}),
      hasTreatments: true,
      categoryKey: "prothese",
      cropPart: "crown",
    };
  }
  if (implantIconKind === "implant") {
    return { isImplant: true, cropPart: "root" };
  }
  if (/\bprothese\s+amovible\s+complete\b|\b\(pac\)\b/.test(norm)) {
    return { prostheticGumMode: true, cropPart: "full" };
  }
  return null;
}

export function getActShapeViewBox(
  spec: { tightX: number; tightWidth: number },
  isUpper: boolean,
  tightViewBox: boolean,
  cropPart: ToothCropPart = "full"
): string {
  const xStart = tightViewBox ? spec.tightX : 0;
  const xWidth = tightViewBox ? spec.tightWidth : 64;

  if (cropPart === "crown") {
    const yStart = isUpper ? 50 : 4;
    return `${xStart} ${yStart} ${xWidth} 58`;
  }
  if (cropPart === "root") {
    const yStart = isUpper ? 3 : 48;
    return `${xStart} ${yStart} ${xWidth} 61`;
  }
  return `${xStart} 0 ${xWidth} 112`;
}

export function isTenonStandaloneOptionIcon(
  props: ActShapeToothVisualProps | null | undefined
): boolean {
  return Boolean(props?.isTenonPost);
}

export function isInlayCoreStandaloneOptionIcon(
  props: ActShapeToothVisualProps | null | undefined
): boolean {
  return Boolean(props?.isInlayCore);
}

