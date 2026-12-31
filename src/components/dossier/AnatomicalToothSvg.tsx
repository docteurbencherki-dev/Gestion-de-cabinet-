import React from "react";
import {
  buildPreparedCrownPaths,
  buildTenonPostPaths,
  buildInlayCorePostPaths,
  buildComplexCompositePaths,
  buildOnlayPaths,
  buildOverlayPaths,
  getCoiffageBaseBand,
  getPulpChamberRoofY,
  getPulpChamberSpanAtY,
  buildPulpotecRoundedPath,
} from "../../lib/toothSvgPaths";
import {
  hasImplantTreatment,
  hasCrownOnImplantTreatment,
  collectCrownOnImplantTeethSet,
} from "../../lib/implantOdontogramHelper";
import {
  getActShapeToothProps,
  getActShapeViewBox,
  isTenonStandaloneOptionIcon,
  isInlayCoreStandaloneOptionIcon,
  type ToothCropPart,
  type ToothClinicalCategoryKey,
  type ToothExtractionType,
} from "../../lib/actShapeToothProps";
import {
  isObturationCanalaireTreatment,
  hasEndoRootTreatment,
  getExtractionTypeFromTreatments,
  hasMedicatedCanalsTreatment,
  hasPreparedCanalsTreatment,
  hasPulpotecTreatment,
  getCoiffagePulpaireKind,
  hasCoiffagePulpaireTreatment,
  hasTemporaryDressingTreatment,
  hasOpenToothTreatment,
  hasAccessCavityTreatment,
  hasAmalgamFillingTreatment,
  hasCustomMaterialFillingTreatment,
  hasComplexCompositeTreatment,
  hasOnlayTreatment,
  hasOverlayTreatment,
  hasTenonPostTreatment,
  hasDefinitiveSoinTreatment,
  hasPlacedCrownTreatment,
  hasProvisionalCrownTreatment,
  hasCrownPreparationTreatment,
  hasInlayCoreTreatment,
  shouldShowProtheseCrownVisual,
  resolveToothCrownLayers,
} from "../../lib/toothPreviewProps";

export {
  hasImplantTreatment,
  hasCrownOnImplantTreatment,
  collectCrownOnImplantTeethSet,
  getActShapeToothProps,
  isObturationCanalaireTreatment,
  hasEndoRootTreatment,
  getExtractionTypeFromTreatments,
  hasMedicatedCanalsTreatment,
  hasPreparedCanalsTreatment,
  hasPulpotecTreatment,
  getCoiffagePulpaireKind,
  hasCoiffagePulpaireTreatment,
  hasTemporaryDressingTreatment,
  hasOpenToothTreatment,
  hasAccessCavityTreatment,
  hasAmalgamFillingTreatment,
  hasCustomMaterialFillingTreatment,
  hasComplexCompositeTreatment,
  hasOnlayTreatment,
  hasOverlayTreatment,
  hasTenonPostTreatment,
  hasDefinitiveSoinTreatment,
  hasPlacedCrownTreatment,
  hasProvisionalCrownTreatment,
  hasCrownPreparationTreatment,
  hasInlayCoreTreatment,
  shouldShowProtheseCrownVisual,
};

export type { ToothCropPart, ToothClinicalCategoryKey, ToothExtractionType };

interface AnatomicalToothSvgProps {
  toothNum: string;
  isSelected?: boolean;
  isCarie?: boolean;
  isAbsent?: boolean;
  isDelabre?: boolean;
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
  hasCoiffagePulpaire?: boolean;
  coiffageKind?: "direct" | "indirect" | null;
  isImplant?: boolean;
  isCrownOnImplant?: boolean;
  prostheticGumMode?: boolean;
  prostheticEndCap?: boolean;
  categoryKey?: ToothClinicalCategoryKey | null;
  tightViewBox?: boolean;
  cropPart?: ToothCropPart;
  className?: string;
}



import {
  TOOTH_SHAPES,
  getToothMorphology,
  buildChamberAccessPath,
} from "../../lib/anatomicalToothShapes";

const CATEGORY_PALETTE: Record<
  ToothClinicalCategoryKey,
  { crownTop: string; crownBottom: string; stroke: string; fissure: string }
> = {
  chirurgie: {
    crownTop: "#FFE4E6",
    crownBottom: "#FDA4AF",
    stroke: "#E11D48",
    fissure: "#BE123C",
  },
  soin: {
    crownTop: "#DBEAFE",
    crownBottom: "#93C5FD",
    stroke: "#2563EB",
    fissure: "#1D4ED8",
  },
  prothese: {
    crownTop: "#D1FAE5",
    crownBottom: "#6EE7B7",
    stroke: "#059669",
    fissure: "#047857",
  },
  parodontologie: {
    crownTop: "#CFFAFE",
    crownBottom: "#67E8F9",
    stroke: "#0891B2",
    fissure: "#0E7490",
  },
  odf: {
    crownTop: "#F3E8FF",
    crownBottom: "#D8B4FE",
    stroke: "#9333EA",
    fissure: "#7E22CE",
  },
  autre: {
    crownTop: "#FEF3C7",
    crownBottom: "#FCD34D",
    stroke: "#D97706",
    fissure: "#B45309",
  },
};



export const AnatomicalToothIcon: React.FC<{ className?: string }> = ({
  className = "w-4 h-4",
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.9}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M7.2 3.2C5.2 3.2 3.8 5 3.8 7.5c0 2.1.7 3.8 1.2 5.7.6 2.2 1.1 5.6 2.1 7.2.5.8 1.4.8 1.9-.1.6-1.1 1-3.3 1.7-4.5.4-.7 2.2-.7 2.6 0 .7 1.2 1.1 3.4 1.7 4.5.5.9 1.4.9 1.9.1 1-1.6 1.5-5 2.1-7.2.5-1.9 1.2-3.6 1.2-5.7 0-2.5-1.4-4.3-3.4-4.3-1.6 0-2.8.9-4.8.9s-3.2-.9-4.8-.9Z" />
  </svg>
);

export function getAnatomicalToothTightWidth(toothNum: string): number {
  const morphology = getToothMorphology(toothNum);
  return TOOTH_SHAPES[morphology].tightWidth;
}

export const AnatomicalToothSvg: React.FC<AnatomicalToothSvgProps> = ({
  toothNum,
  isSelected = false,
  isCarie = false,
  isAbsent = false,
  isDelabre = false,
  hasTreatments = false,
  isExtracted = false,
  extractionType = null,
  isCrowned = false,
  isProvisionalCrown = false,
  isPreparedCrown = false,
  isInlayCore = false,
  isRootTreated = false,
  isCanalsMedicated = false,
  isCanalsPrepared = false,
  isPulpotec = false,
  isTemporaryDressing = false,
  isOpenTooth = false,
  isAccessCavity = false,
  isDefinitiveFilled = false,
  isAmalgamFilled = false,
  isCustomMaterialFilled = false,
  isComplexComposite = false,
  isOnlay = false,
  isOverlay = false,
  isTenonPost = false,
  hasCoiffagePulpaire = false,
  coiffageKind = null,
  isImplant = false,
  isCrownOnImplant = false,
  prostheticGumMode = false,
  prostheticEndCap = false,
  categoryKey = null,
  tightViewBox = false,
  cropPart = "full",
  className = "w-full h-full",
}) => {
  const num = Number(toothNum);
  const quadrant = Math.floor(num / 10);
  const isUpper = quadrant === 1 || quadrant === 2 || quadrant === 5 || quadrant === 6;
  const isLeftSide = quadrant === 2 || quadrant === 3 || quadrant === 6 || quadrant === 7;

  const morphology = getToothMorphology(toothNum);
  const spec = TOOTH_SHAPES[morphology];
  const viewBoxStr = getActShapeViewBox(spec, isUpper, tightViewBox, cropPart);
  const showRootsSection = cropPart !== "crown";
  const showCrownSection = cropPart !== "root";

  const hasCrownVisual =
    !prostheticGumMode &&
    !prostheticEndCap &&
    !isAbsent &&
    !isDelabre &&
    (isCrowned || (hasTreatments && categoryKey === "prothese"));

  const showInlayCoreVisual =
    !prostheticGumMode &&
    !prostheticEndCap &&
    !isAbsent &&
    !isDelabre &&
    !isImplant &&
    categoryKey !== "chirurgie" &&
    isInlayCore;

  const showPreparedCrownStump =
    !prostheticGumMode &&
    !prostheticEndCap &&
    !isAbsent &&
    !isDelabre &&
    !isImplant &&
    !hasCrownVisual &&
    !showInlayCoreVisual &&
    isPreparedCrown;

  const hasPreparedStumpGeometry =
    showPreparedCrownStump || showInlayCoreVisual || hasCrownVisual;
  const isPreparedToothAnterior =
    morphology.startsWith("incisor") || morphology.startsWith("canine");
  const preparedStumpPaths = hasPreparedStumpGeometry
    ? buildPreparedCrownPaths(
        spec.crown,
        spec.occlusalY,
        isPreparedToothAnterior
      )
    : null;

  const palette =
    !prostheticGumMode &&
    hasTreatments &&
    categoryKey &&
    categoryKey !== "soin" &&
    categoryKey !== "autre" &&
    categoryKey !== "prothese"
      ? CATEGORY_PALETTE[categoryKey]
      : null;

  const instanceId = React.useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const crownGradId = `crown-grad-${toothNum}-${instanceId}`;
  const prepGradId = `prep-grad-${toothNum}-${instanceId}`;
  const rootGradId = `root-grad-${toothNum}-${instanceId}`;
  const backRootGradId = `back-root-grad-${toothNum}-${instanceId}`;
  const dentinCoreGradId = `dentin-core-grad-${toothNum}-${instanceId}`;
  const pulpGradId = `pulp-grad-${toothNum}-${instanceId}`;
  const canalRedGradId = `canal-red-grad-${toothNum}-${instanceId}`;
  const canalYellowGradId = `canal-yellow-grad-${toothNum}-${instanceId}`;
  const pulpotecPurpleGradId = `pulpotec-purple-grad-${toothNum}-${instanceId}`;
  const directCoiffageGradId = `direct-coiffage-grad-${toothNum}-${instanceId}`;
  const canalRootClipId = `canal-root-clip-${toothNum}-${instanceId}`;
  const pulpotecChamberClipId = `pulpotec-chamber-clip-${toothNum}-${instanceId}`;
  const pulpotecPathClipId = `pulpotec-path-clip-${toothNum}-${instanceId}`;
  const dentinClipId = `dentin-clip-${toothNum}-${instanceId}`;
  const waxGradId = `wax-grad-${toothNum}-${instanceId}`;
  const fillingGradId = `filling-grad-${toothNum}-${instanceId}`;
  const customFillingGradId = `custom-filling-grad-${toothNum}-${instanceId}`;
  const complexFillingGradId = `complex-filling-grad-${toothNum}-${instanceId}`;
  const indirectCeramicGradId = `indirect-ceramic-grad-${toothNum}-${instanceId}`;
  const tenonPostGradId = `tenon-post-grad-${toothNum}-${instanceId}`;
  const inlayCoreGradId = `inlay-core-grad-${toothNum}-${instanceId}`;
  const coiffageGradId = `coiffage-grad-${toothNum}-${instanceId}`;
  const coiffageClipId = `coiffage-clip-${toothNum}-${instanceId}`;
  const coiffageStrokeClipId = `coiffage-stroke-clip-${toothNum}-${instanceId}`;
  const accessMaskId = `access-mask-${toothNum}-${instanceId}`;
  const crownClipId = `crown-clip-${toothNum}-${instanceId}`;
  const stumpClipId = `stump-clip-${toothNum}-${instanceId}`;
  const crownOcclusalClipId = `crown-occ-clip-${toothNum}-${instanceId}`;
  const activeCrownClipId = hasPreparedStumpGeometry ? stumpClipId : crownClipId;

  const effectiveCoiffageKind: "direct" | "indirect" | null =
    coiffageKind || (hasCoiffagePulpaire ? "indirect" : null);
  const showCoiffageBase = effectiveCoiffageKind !== null;

  const {
    hasDeepAccessHistory,
    hasPulpotomyHistory,
    showInlayCore,
    showIndirectCeramicRestoration,
    showDefinitiveFilling,
    showTemporaryDressing,
    showOpenSunkenCavity,
    showAccessMask,
  } = resolveToothCrownLayers({
    prostheticGumMode,
    prostheticEndCap,
    isAbsent,
    isDelabre,
    hasTreatments,
    categoryKey,
    isAccessCavity,
    isOpenTooth,
    isCanalsPrepared,
    isCanalsMedicated,
    isRootTreated,
    isTenonPost,
    isPulpotec,
    isTemporaryDressing,
    isDefinitiveFilled,
    isAmalgamFilled,
    isCustomMaterialFilled,
    isComplexComposite,
    isOnlay,
    isOverlay,
    isInlayCore: showInlayCoreVisual,
  });

  const renderCoiffageDefs =
    showCrownSection &&
    showCoiffageBase &&
    effectiveCoiffageKind === "indirect" &&
    (showDefinitiveFilling || showIndirectCeramicRestoration || showTemporaryDressing);

  const accessCx = 32;
  const accessWOcc = spec.accessHalfWidth;
  const accessOccY = spec.occlusalY;
  const pulpFloorY = spec.pulpFloorY;
  const pulpotecBottomY = pulpFloorY - 0.8;
  const pulpotecTopY = pulpFloorY + 11.0;
  const pulpotecRoundedPath = isPulpotec
    ? buildPulpotecRoundedPath(spec.pulpChamber, pulpotecBottomY, pulpotecTopY, 3.2)
    : null;
  const coronalFloorY = spec.coronalFloorY;
  const pulpChamberRoofY = getPulpChamberRoofY(spec.pulpChamber);
  const showIndirectCoiffageBase =
    showCoiffageBase && effectiveCoiffageKind === "indirect";
  const showDirectCoiffagePlug =
    showCoiffageBase &&
    effectiveCoiffageKind === "direct" &&
    !prostheticGumMode &&
    !isAbsent &&
    !isDelabre &&
    !isRootTreated &&
    !showInlayCore &&
    !isPulpotec;
  const directCoiffagePlugTopY = +(
    (pulpChamberRoofY ?? pulpFloorY + 11.0) - 0.4
  ).toFixed(2);
  const directCoiffagePlugBottomY = +Math.max(
    pulpFloorY + 2.0,
    directCoiffagePlugTopY - 9.2
  ).toFixed(2);
  const directCoiffageRoundedPath = showDirectCoiffagePlug
    ? buildPulpotecRoundedPath(
        spec.pulpChamber,
        directCoiffagePlugBottomY,
        directCoiffagePlugTopY,
        3.2
      )
    : null;
  const directCoiffagePlugSpan = showDirectCoiffagePlug
    ? getPulpChamberSpanAtY(spec.pulpChamber, directCoiffagePlugTopY - 3.2)
    : null;
  const directCoiffageCoronalFloorY =
    showDirectCoiffagePlug && pulpChamberRoofY !== null
      ? +(directCoiffagePlugTopY - 3.2).toFixed(2)
      : showCoiffageBase && effectiveCoiffageKind === "direct" && pulpChamberRoofY !== null
      ? Math.min(coronalFloorY, pulpChamberRoofY)
      : coronalFloorY;
  const buildDirectCoiffageContinuityPath = (
    topY: number,
    topHalfW: number,
    floorY: number,
    closePath: boolean = true
  ): string => {
    const strokeInset = 0.65;
    const plugL =
      directCoiffagePlugSpan
        ? directCoiffagePlugSpan.l + strokeInset
        : accessCx - Math.max(2.7, topHalfW * 0.76);
    const plugR =
      directCoiffagePlugSpan
        ? directCoiffagePlugSpan.r - strokeInset
        : accessCx + Math.max(2.7, topHalfW * 0.76);
    const plugHalfW = (plugR - plugL) / 2;
    const plugCx = (plugL + plugR) / 2;
    const effectiveTopHalfW = Math.max(topHalfW, plugHalfW + 0.35);
    const xL = +(plugCx - effectiveTopHalfW).toFixed(2);
    const xR = +(plugCx + effectiveTopHalfW).toFixed(2);
    const endCmd = closePath ? " Z" : "";
    return `M ${xL} ${topY} L ${+plugL.toFixed(2)} ${floorY} L ${+plugR.toFixed(2)} ${floorY} L ${xR} ${topY}${endCmd}`;
  };
  const isMultiCanal =
    spec.rootCanals.length > 1 || Boolean(spec.backRootCanals?.length);

  const buildDeepAccessPath = (
    topY: number,
    topHalfW: number,
    closedTop: boolean,
    targetFloorY: number = pulpFloorY,
    closePath: boolean = true
  ): string =>
    buildChamberAccessPath({
      spec,
      cx: accessCx,
      topY,
      topHalfW,
      floorY: targetFloorY,
      isMultiCanal,
      closedTop,
      closePath,
    });

  const buildCoronalCavityPath = (
    topY: number,
    topHalfW: number,
    closedTop: boolean,
    targetFloorY: number = coronalFloorY,
    closePath: boolean = true
  ): string => {
    const xL = accessCx - topHalfW;
    const xR = accessCx + topHalfW;
    const baseHalfW = Math.max(2.7, topHalfW * 0.76);
    const topCap = closePath && closedTop ? ` Q ${accessCx} ${topY - 1.6} ${xL} ${topY}` : "";
    const endCmd = closePath ? `${topCap} Z` : "";
    return `M ${xL} ${topY} L ${accessCx - baseHalfW} ${targetFloorY + 3.4} Q ${accessCx - baseHalfW} ${targetFloorY} ${accessCx} ${targetFloorY} Q ${accessCx + baseHalfW} ${targetFloorY} ${accessCx + baseHalfW} ${targetFloorY + 3.4} L ${xR} ${topY}${endCmd}`;
  };

  const rootTop = isAbsent ? "#E2E8F0" : "#F5E7C4";
  const rootBottom = isAbsent ? "#F1F5F9" : "#DFC28B";
  const rootStroke = isAbsent
    ? "#94A3B8"
    : isSelected
    ? "#2563EB"
    : isDelabre
    ? "#8B6C3E"
    : "#454E5A";

  const isYellowProvisionalCrown = hasCrownVisual && isProvisionalCrown;

  const crownTop =
    isAbsent && !prostheticGumMode
      ? "#F8FAFC"
      : isYellowProvisionalCrown
      ? "#FEF08A"
      : hasCrownVisual
      ? "#A7F3D0"
      : palette
      ? palette.crownTop
      : "#FDFCF8";
  const crownBottom =
    isAbsent && !prostheticGumMode
      ? "#F1F5F9"
      : isYellowProvisionalCrown
      ? "#EAB308"
      : hasCrownVisual
      ? "#10B981"
      : palette
      ? palette.crownBottom
      : prostheticGumMode
      ? "#F3EFE0"
      : "#EAE3D2";
  const crownStroke =
    isAbsent && !prostheticGumMode
      ? "#94A3B8"
      : isSelected
      ? "#1D4ED8"
      : isYellowProvisionalCrown
      ? "#A16207"
      : hasCrownVisual
      ? "#047857"
      : palette
      ? palette.stroke
      : prostheticGumMode
      ? "#7D7567"
      : "#454E5A";
  const fissureColor = isYellowProvisionalCrown
    ? "#854D0E"
    : hasCrownVisual
    ? "#047857"
    : palette
    ? palette.fissure
    : "#B4A484";

  const canalVisualState: "obturation" | "medication" | "prepared" | null =
    !prostheticGumMode && !isAbsent
      ? isRootTreated
        ? "obturation"
        : isCanalsMedicated
        ? "medication"
        : isCanalsPrepared
        ? "prepared"
        : null
      : null;

  const canalFill =
    canalVisualState === "obturation"
      ? `url(#${canalRedGradId})`
      : canalVisualState === "medication"
      ? `url(#${canalYellowGradId})`
      : "#FFFFFF";
  const canalBackFill =
    canalVisualState === "obturation"
      ? "#DC2626"
      : canalVisualState === "medication"
      ? "#FACC15"
      : "#FFFFFF";
  const canalStroke =
    canalVisualState === "obturation"
      ? "#991B1B"
      : canalVisualState === "medication"
      ? "#B45309"
      : "#64748B";
  const canalBackOpacity =
    canalVisualState === "obturation"
      ? 0.84
      : canalVisualState === "medication"
      ? 0.9
      : 0.94;

  const showNaturalPulp =
    !prostheticGumMode &&
    !isAbsent &&
    !isDelabre &&
    !hasCrownVisual &&
    !showPreparedCrownStump &&
    !showInlayCore &&
    !canalVisualState &&
    !isPulpotec &&
    !palette;

  const transformParts: string[] = [];
  if (!isUpper) {
    transformParts.push("translate(0, 112) scale(1, -1)");
  }
  if (isLeftSide) {
    transformParts.push("translate(64, 0) scale(-1, 1)");
  }
  const transformAttr =
    transformParts.length > 0 ? transformParts.join(" ") : undefined;

  const showImplantSymbol = !prostheticGumMode && isImplant;

  if (showImplantSymbol) {
    const implantGradId = `implant-grad-${toothNum}-${instanceId}`;
    const collarGradId = `implant-collar-grad-${toothNum}-${instanceId}`;
    const abutmentGradId = `implant-abutment-grad-${toothNum}-${instanceId}`;
    const implantCrownGradId = `implant-crown-grad-${toothNum}-${instanceId}`;
    const screwHalfTop = Math.min(10.2, Math.max(7.6, spec.tightWidth * 0.235));
    const screwHalfTip = screwHalfTop * 0.6;
    const collarHalfW = screwHalfTop * 1.16;
    const abutmentBaseW = screwHalfTop * 0.94;
    const abutmentTopW = screwHalfTop * 0.68;
    const screwTopY = 14;
    const screwNeckY = isCrownOnImplant ? 50.5 : 66;
    const collarBottomY = isCrownOnImplant ? 56.5 : 72.5;
    const abutmentTopY = 96;
    const threadCount = isCrownOnImplant ? 5 : 6;
    const threadYs = Array.from({ length: threadCount }, (_, idx) => {
      const ratio = (idx + 0.6) / (threadCount + 0.35);
      return screwTopY + 5 + ratio * (screwNeckY - screwTopY - 8);
    });
    const strokeMain = isSelected ? "#0F766E" : "#334155";
    const collarStroke = isSelected ? "#0D9488" : "#0F766E";

    const effectiveViewBox =
      cropPart === "root" && !isCrownOnImplant
        ? `${tightViewBox ? spec.tightX : 0} ${isUpper ? 12 : 36} ${tightViewBox ? spec.tightWidth : 64} 64`
        : viewBoxStr;

    return (
      <svg
        viewBox={effectiveViewBox}
        className={className}
        aria-hidden="true"
        data-implant-symbol={isCrownOnImplant ? "crown-on-implant" : "true"}
      >
        <defs>
          <linearGradient id={implantGradId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#7C8A9A" />
            <stop offset="28%" stopColor="#EDF2F7" />
            <stop offset="62%" stopColor="#9EABB9" />
            <stop offset="100%" stopColor="#526071" />
          </linearGradient>
          <linearGradient id={collarGradId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#168F78" />
            <stop offset="35%" stopColor="#65E5C9" />
            <stop offset="72%" stopColor="#26B99A" />
            <stop offset="100%" stopColor="#137563" />
          </linearGradient>
          <linearGradient id={abutmentGradId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#94A3B8" />
            <stop offset="32%" stopColor="#F8FAFC" />
            <stop offset="70%" stopColor="#CBD5E1" />
            <stop offset="100%" stopColor="#64748B" />
          </linearGradient>
          {isCrownOnImplant && (
            <linearGradient id={implantCrownGradId} x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="0%"
                stopColor={isProvisionalCrown ? "#FEF08A" : "#A7F3D0"}
              />
              <stop
                offset="100%"
                stopColor={isProvisionalCrown ? "#EAB308" : "#10B981"}
              />
            </linearGradient>
          )}
        </defs>
        <g transform={transformAttr}>
          {/* Corps fileté de l'implant en titane (vis intra-osseuse) */}
          <path
            d={`M ${32 - screwHalfTop} ${screwNeckY} L ${32 - screwHalfTip} ${screwTopY + 4} Q 32 ${screwTopY - 1.5} ${32 + screwHalfTip} ${screwTopY + 4} L ${32 + screwHalfTop} ${screwNeckY} Z`}
            fill={`url(#${implantGradId})`}
            stroke={strokeMain}
            strokeWidth={1.35}
            strokeLinejoin="round"
          />

          {/* Filetage hélicoïdal (spires de l'implant) */}
          {threadYs.map((ty, idx) => {
            const progress = (ty - screwTopY) / (screwNeckY - screwTopY);
            const halfW =
              screwHalfTip + (screwHalfTop - screwHalfTip) * progress + 1.05;
            return (
              <g key={`implant-thread-${idx}`}>
                <line
                  x1={32 - halfW}
                  y1={ty - 1.3}
                  x2={32 + halfW}
                  y2={ty + 1.3}
                  stroke="#F8FAFC"
                  strokeOpacity={0.75}
                  strokeWidth={1.65}
                  strokeLinecap="round"
                />
                <line
                  x1={32 - halfW}
                  y1={ty - 0.5}
                  x2={32 + halfW}
                  y2={ty + 2.1}
                  stroke={strokeMain}
                  strokeWidth={1.35}
                  strokeLinecap="round"
                />
              </g>
            );
          })}

          {/* Col transgingival / plateforme prothétique */}
          <rect
            x={32 - collarHalfW}
            y={screwNeckY - 1}
            width={collarHalfW * 2}
            height={collarBottomY - screwNeckY + 1}
            rx={1.8}
            fill={`url(#${collarGradId})`}
            stroke={collarStroke}
            strokeWidth={1.25}
          />

          {isCrownOnImplant ? (
            <g>
              {/* Couronne prothétique montée sur l'implant (complète la forme autour du pilier sans bordure épaisse) */}
              <path
                d={spec.crown}
                fill={`url(#${implantCrownGradId})`}
                stroke={
                  isSelected
                    ? "#1D4ED8"
                    : isProvisionalCrown
                    ? "#A16207"
                    : "#047857"
                }
                strokeWidth={isSelected ? 2.0 : 1.5}
                strokeLinejoin="round"
                data-provisional-crown={isProvisionalCrown ? "true" : undefined}
              />
              {/* Pilier visible à l'intérieur de la couronne sur implant */}
              <path
                d={`M ${32 - abutmentBaseW} ${collarBottomY} L ${32 - abutmentTopW} ${abutmentTopY - 6.5} Q 32 ${abutmentTopY - 4} ${32 + abutmentTopW} ${abutmentTopY - 6.5} L ${32 + abutmentBaseW} ${collarBottomY} Z`}
                fill={`url(#${abutmentGradId})`}
                stroke={strokeMain}
                strokeWidth={1.25}
                strokeLinejoin="round"
              />
              <path
                d={spec.highlight}
                fill="none"
                stroke="#FFFFFF"
                strokeWidth={2.0}
                strokeLinecap="round"
                opacity={0.55}
              />
            </g>
          ) : (
            <>
              {/* Pilier prothétique (abutment) */}
              <path
                d={`M ${32 - abutmentBaseW} ${collarBottomY} L ${32 - abutmentTopW} ${abutmentTopY - 2.5} Q 32 ${abutmentTopY} ${32 + abutmentTopW} ${abutmentTopY - 2.5} L ${32 + abutmentBaseW} ${collarBottomY} Z`}
                fill={`url(#${abutmentGradId})`}
                stroke={strokeMain}
                strokeWidth={1.35}
                strokeLinejoin="round"
              />

              {/* Rainure / puits de vissage du pilier */}
              <line
                x1={32}
                y1={collarBottomY + 4}
                x2={32}
                y2={abutmentTopY - 6}
                stroke="#475569"
                strokeOpacity={0.45}
                strokeWidth={1.35}
                strokeLinecap="round"
              />
              <line
                x1={32 - abutmentTopW * 0.55}
                y1={abutmentTopY - 4}
                x2={32 + abutmentTopW * 0.55}
                y2={abutmentTopY - 4}
                stroke={collarStroke}
                strokeOpacity={0.85}
                strokeWidth={1.2}
                strokeLinecap="round"
              />
            </>
          )}
        </g>
      </svg>
    );
  }

  const showExtractedMark =
    !prostheticGumMode && (isExtracted || (hasTreatments && categoryKey === "chirurgie"));

  if (showExtractedMark) {
    const isChirurgicale = extractionType === "chirurgicale";
    const traceStroke = isSelected ? "#2563EB" : "#E11D48";
    const traceFill = "#FECDD3";
    const traceFillOpacity = 0.32;
    const rootStrokeOpacity = isSelected ? 0.95 : 0.88;
    const backRootStrokeOpacity = isSelected ? 0.72 : 0.62;
    const crestY = pulpFloorY + 1.3;
    const neckHalfW = Math.min(21.5, Math.max(11.0, spec.tightWidth * 0.38));
    const stitchCount = neckHalfW < 13.5 ? 2 : 3;
    const stitchXs =
      stitchCount === 2
        ? [32 - neckHalfW * 0.44, 32 + neckHalfW * 0.44]
        : [32 - neckHalfW * 0.62, 32, 32 + neckHalfW * 0.62];

    return (
      <svg
        viewBox={viewBoxStr}
        className={className}
        aria-hidden="true"
      >
        <g transform={transformAttr}>
          {/* Trace de la racine palatine / arrière si présente */}
          {spec.backRoots?.map((d, idx) => (
            <path
              key={`extracted-back-root-${idx}`}
              d={d}
              fill={traceFill}
              fillOpacity={traceFillOpacity * 0.68}
              stroke={traceStroke}
              strokeOpacity={backRootStrokeOpacity}
              strokeWidth={1.35}
              strokeDasharray="2.6 2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}

          {/* Trace uniquement de la/des racine(s) (aucune couronne) */}
          {spec.roots.map((d, idx) => (
            <path
              key={`extracted-root-${idx}`}
              d={d}
              fill={traceFill}
              fillOpacity={traceFillOpacity}
              stroke={traceStroke}
              strokeOpacity={rootStrokeOpacity}
              strokeWidth={1.75}
              strokeDasharray="3.2 2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}

          {/* Extraction chirurgicale : fermeture crestale + points de suture chirurgicaux */}
          {isChirurgicale && (
            <g>
              <line
                x1={32 - neckHalfW - 0.8}
                y1={crestY}
                x2={32 + neckHalfW + 0.8}
                y2={crestY}
                stroke={traceStroke}
                strokeOpacity={rootStrokeOpacity}
                strokeWidth={1.65}
                strokeLinecap="round"
              />
              {stitchXs.map((sx, idx) => (
                <g key={`suture-${idx}`}>
                  <line
                    x1={sx - 2.2}
                    y1={crestY - 3.1}
                    x2={sx + 2.2}
                    y2={crestY + 3.3}
                    stroke="#FFF1F2"
                    strokeWidth={2.7}
                    strokeLinecap="round"
                    opacity={0.9}
                  />
                  <line
                    x1={sx + 2.2}
                    y1={crestY - 3.1}
                    x2={sx - 2.2}
                    y2={crestY + 3.3}
                    stroke="#FFF1F2"
                    strokeWidth={2.7}
                    strokeLinecap="round"
                    opacity={0.9}
                  />
                  <line
                    x1={sx - 2.2}
                    y1={crestY - 3.1}
                    x2={sx + 2.2}
                    y2={crestY + 3.3}
                    stroke="#1E293B"
                    strokeOpacity={0.92}
                    strokeWidth={1.65}
                    strokeLinecap="round"
                  />
                  <line
                    x1={sx + 2.2}
                    y1={crestY - 3.1}
                    x2={sx - 2.2}
                    y2={crestY + 3.3}
                    stroke="#1E293B"
                    strokeOpacity={0.92}
                    strokeWidth={1.65}
                    strokeLinecap="round"
                  />
                </g>
              ))}
            </g>
          )}
        </g>
      </svg>
    );
  }

  if (!prostheticGumMode && isAbsent && !showExtractedMark && !showImplantSymbol) {
    return (
      <svg
        viewBox={viewBoxStr}
        className={className}
        aria-hidden="true"
        data-absent-outline="true"
      >
        <g transform={transformAttr}>
          {showRootsSection && spec.absentBackOutline && (
            <path
              d={spec.absentBackOutline}
              fill="none"
              stroke={isSelected ? "#3B82F6" : "#CBD5E1"}
              strokeWidth={1.15}
              strokeDasharray="2.8 2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
          <path
            d={spec.absentOutline}
            fill="none"
            stroke={isSelected ? "#3B82F6" : "#AEB8C4"}
            strokeWidth={1.35}
            strokeDasharray="3.2 2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      </svg>
    );
  }

  const waxXStart = spec.tightX - 0.6;
  const waxXEnd = spec.tightX + spec.tightWidth + 0.6;
  const waxXMid = 32;

  return (
    <svg
      viewBox={viewBoxStr}
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={rootGradId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#E6CC97" />
          <stop offset="30%" stopColor={rootTop} />
          <stop offset="72%" stopColor="#EBD4A5" />
          <stop offset="100%" stopColor={rootBottom} />
        </linearGradient>
        <linearGradient id={backRootGradId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#DEC38F" />
          <stop offset="48%" stopColor="#EED9AE" />
          <stop offset="100%" stopColor="#D5B57D" />
        </linearGradient>
        <linearGradient id={dentinCoreGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#EBD4A3" />
          <stop offset="55%" stopColor="#F4E5C0" />
          <stop offset="100%" stopColor="#F7ECD0" />
        </linearGradient>
        <linearGradient id={pulpGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#E39DA4" />
          <stop offset="48%" stopColor="#F1B8BE" />
          <stop offset="100%" stopColor="#F7D4D8" />
        </linearGradient>
        <linearGradient id={canalRedGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#B91C1C" />
          <stop offset="45%" stopColor="#DC2626" />
          <stop offset="100%" stopColor="#EF4444" />
        </linearGradient>
        <linearGradient id={canalYellowGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#EAB308" />
          <stop offset="50%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#FEF08A" />
        </linearGradient>
        <linearGradient id={pulpotecPurpleGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#9333EA" />
          <stop offset="50%" stopColor="#A855F7" />
          <stop offset="100%" stopColor="#D8B4FE" />
        </linearGradient>
        <linearGradient id={directCoiffageGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#CBD5E1" />
          <stop offset="48%" stopColor="#E2E8F0" />
          <stop offset="100%" stopColor="#F8FAFC" />
        </linearGradient>
        <clipPath id={canalRootClipId}>
          <rect x="0" y="0" width="64" height={pulpFloorY + 0.8} />
        </clipPath>
        <clipPath id={pulpotecChamberClipId}>
          <rect
            x="0"
            y={pulpotecBottomY}
            width="64"
            height={pulpotecTopY - pulpotecBottomY}
          />
        </clipPath>
        <clipPath id={pulpotecPathClipId}>
          <path d={spec.pulpChamber} />
        </clipPath>
        <clipPath id={dentinClipId}>
          <path d={spec.dentinCore} />
        </clipPath>
        <linearGradient id={crownGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={crownBottom} />
          <stop offset="28%" stopColor={crownTop} />
          <stop offset="82%" stopColor={crownTop} />
          <stop offset="100%" stopColor={crownBottom} />
        </linearGradient>
        <linearGradient id={prepGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F6E6C4" />
          <stop offset="55%" stopColor="#EAD09A" />
          <stop offset="100%" stopColor="#DEC084" />
        </linearGradient>
        <linearGradient id={waxGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#D96585" />
          <stop offset="48%" stopColor="#EE87A3" />
          <stop offset="100%" stopColor="#F5A4BA" />
        </linearGradient>
        <linearGradient id={fillingGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#60A5FA" />
          <stop offset="100%" stopColor="#3B82F6" />
        </linearGradient>
        <linearGradient id={customFillingGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2DD4BF" />
          <stop offset="100%" stopColor="#0D9488" />
        </linearGradient>
        <linearGradient id={complexFillingGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2563EB" />
          <stop offset="45%" stopColor="#3B82F6" />
          <stop offset="100%" stopColor="#60A5FA" />
        </linearGradient>
        <linearGradient id={indirectCeramicGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#D97706" />
          <stop offset="45%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#FDE68A" />
        </linearGradient>
        <linearGradient id={tenonPostGradId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#94A3B8" />
          <stop offset="45%" stopColor="#F8FAFC" />
          <stop offset="100%" stopColor="#64748B" />
        </linearGradient>
        <linearGradient id={inlayCoreGradId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#64748B" />
          <stop offset="28%" stopColor="#E2E8F0" />
          <stop offset="48%" stopColor="#F8FAFC" />
          <stop offset="76%" stopColor="#94A3B8" />
          <stop offset="100%" stopColor="#475569" />
        </linearGradient>
        {renderCoiffageDefs && (
          <linearGradient id={coiffageGradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#CBD5E1" />
            <stop offset="48%" stopColor="#E2E8F0" />
            <stop offset="100%" stopColor="#F8FAFC" />
          </linearGradient>
        )}
        {(showDefinitiveFilling ||
          showIndirectCeramicRestoration ||
          showTemporaryDressing ||
          showOpenSunkenCavity ||
          hasCrownVisual ||
          showPreparedCrownStump ||
          showInlayCore) && (
          <>
            <clipPath id={crownClipId}>
              <path d={spec.crown} />
            </clipPath>
            {preparedStumpPaths && (
              <clipPath id={stumpClipId}>
                <path d={preparedStumpPaths.stumpPath} />
              </clipPath>
            )}
            <clipPath id={crownOcclusalClipId}>
              <rect x="0" y="61" width="64" height="54" />
            </clipPath>
          </>
        )}
        {showAccessMask && (
          <mask id={accessMaskId}>
            <rect x="0" y="0" width="64" height="112" fill="white" />
            <path
              d={
                hasDeepAccessHistory
                  ? buildDeepAccessPath(112, accessWOcc, false)
                  : hasPulpotomyHistory
                  ? buildDeepAccessPath(112, accessWOcc, false, 63.5)
                  : buildCoronalCavityPath(112, accessWOcc, false)
              }
              fill="black"
            />
          </mask>
        )}
      </defs>

      <g
        transform={transformAttr}
        opacity={isAbsent && !prostheticGumMode ? 0.55 : 1}
        strokeDasharray={isAbsent && !prostheticGumMode ? "3 2.5" : undefined}
      >
        {/* Mode prothèse totale : la cire rose (fausse gencive) remplace les racines */}
        {prostheticGumMode && (
          <g>
            {prostheticEndCap ? (
              <>
                {/* Talon distal arrondi de la prothèse en cire rose */}
                <path
                  d={`M ${waxXEnd} 7 C ${waxXMid + 3} 8, ${waxXStart + 10} 18, ${waxXStart + 6} 40 C ${waxXStart + 4} 53, ${waxXMid - 2} 62, ${waxXEnd} 66 Z`}
                  fill={`url(#${waxGradId})`}
                  stroke="#C94E70"
                  strokeWidth={1.35}
                  strokeLinejoin="round"
                />
                <path
                  d={`M ${waxXEnd - 1} 14 C ${waxXMid + 2} 16, ${waxXStart + 13} 25, ${waxXStart + 11} 40`}
                  fill="none"
                  stroke="#FDE2EA"
                  strokeWidth={1.8}
                  strokeLinecap="round"
                  opacity={0.4}
                />
              </>
            ) : (
              <>
                {/* Base en cire rose continue avec papilles interdentaires */}
                <path
                  d={`M ${waxXStart} 7 L ${waxXEnd} 7 L ${waxXEnd} 67 Q ${waxXMid} 61 ${waxXStart} 67 Z`}
                  fill={`url(#${waxGradId})`}
                />
                {/* Bord supérieur de la fausse gencive */}
                <line
                  x1={waxXStart}
                  y1={7}
                  x2={waxXEnd}
                  y2={7}
                  stroke="#C94E70"
                  strokeWidth={1.5}
                />
                {/* Relief gingival subtil en bosse radiculaire (aspect cire / gencive modelée) */}
                <ellipse
                  cx={waxXMid}
                  cy={32}
                  rx={Math.max(6, spec.tightWidth * 0.24)}
                  ry={16}
                  fill="#F9C1D0"
                  opacity={0.28}
                />
                <path
                  d={`M ${waxXStart + 2} 14 Q ${waxXMid} 12 ${waxXEnd - 2} 14`}
                  fill="none"
                  stroke="#FCE7EE"
                  strokeWidth={1.6}
                  strokeLinecap="round"
                  opacity={0.35}
                />
                {/* Ombre de sertissage cervical autour du collet de la dent */}
                <path
                  d={`M ${waxXStart} 64 Q ${waxXMid} 47 ${waxXEnd} 64`}
                  fill="none"
                  stroke="#BA4567"
                  strokeWidth={1.8}
                  opacity={0.3}
                />
              </>
            )}
          </g>
        )}

        {/* Back / palatal root (masquée en mode prothèse totale ou couronne seule) */}
        {showRootsSection &&
          !prostheticGumMode &&
          spec.backRoots?.map((d, idx) => (
            <path
              key={`back-root-${idx}`}
              d={cropPart === "root" ? `${d} Z` : d}
              fill={isAbsent ? "#E2E8F0" : `url(#${backRootGradId})`}
              stroke={rootStroke}
              strokeWidth={1.35}
              strokeLinejoin="round"
            />
          ))}

        {/* Back/palatal root canal: natural pink or empty state-colored shape (no lines) */}
        {showRootsSection && spec.backPulpCanal && (showNaturalPulp || canalVisualState) && (
          <path
            d={spec.backPulpCanal}
            fill={showNaturalPulp ? `url(#${pulpGradId})` : canalBackFill}
            stroke={showNaturalPulp ? "#C67C85" : canalStroke}
            strokeWidth={showNaturalPulp ? 0.53 : 0.72}
            strokeLinejoin="round"
            opacity={showNaturalPulp ? 0.56 : canalBackOpacity}
            data-canals-medicated={canalVisualState === "medication" ? "true" : undefined}
            data-canal-state={canalVisualState || undefined}
          />
        )}

        {/* Primary roots (masquées en mode prothèse totale ou couronne seule) */}
        {showRootsSection &&
          !prostheticGumMode &&
          spec.roots.map((d, idx) => (
            <path
              key={`root-${idx}`}
              d={isDelabre || cropPart === "root" ? `${d} Z` : d}
              fill={`url(#${rootGradId})`}
              stroke={rootStroke}
              strokeWidth={isDelabre ? 1.65 : 1.45}
              strokeLinejoin="round"
            />
          ))}

        {/* Root-only canal state fallback (when crown is hidden, e.g. act shape icon) */}
        {showRootsSection && !showCrownSection && canalVisualState && (
          <path
            d={spec.pulpChamber}
            fill={canalFill}
            stroke={canalStroke}
            strokeWidth={0.8}
            strokeLinejoin="round"
            clipPath={`url(#${canalRootClipId})`}
            data-canals-medicated={canalVisualState === "medication" ? "true" : undefined}
            data-canal-state={canalVisualState}
          />
        )}

        {/* Crown + fissures + highlight (ou moignon taillé, ou faux moignon métallique inlay-core, ou couronne colorée complétant le moignon) */}
        {showCrownSection && (showPreparedCrownStump || (showInlayCore && !hasCrownVisual)) && preparedStumpPaths && (
          <g
            data-prepared-tooth={showPreparedCrownStump ? "true" : undefined}
            data-inlay-core={showInlayCore ? "true" : undefined}
            data-inlay-core-stump={showInlayCore ? "true" : undefined}
          >
            <path
              d={preparedStumpPaths.stumpPath}
              fill={`url(#${showInlayCore ? inlayCoreGradId : prepGradId})`}
              stroke={
                isSelected
                  ? "#1D4ED8"
                  : showInlayCore
                  ? "#1E293B"
                  : "#8F6B3A"
              }
              strokeWidth={isSelected ? 2.0 : showInlayCore ? 1.75 : 1.65}
              strokeLinejoin="round"
            />
            <path
              d={preparedStumpPaths.collarLinePath}
              fill="none"
              stroke={
                isSelected
                  ? "#2563EB"
                  : showInlayCore
                  ? "#334155"
                  : "#A67C46"
              }
              strokeWidth={showInlayCore ? 1.25 : 1.15}
              strokeLinecap="round"
              opacity={showInlayCore ? 0.85 : 0.78}
            />
            <path
              d={preparedStumpPaths.highlightPath}
              fill="none"
              stroke={showInlayCore ? "#FFFFFF" : "#FFFBEB"}
              strokeWidth={showInlayCore ? 2.1 : 1.9}
              strokeLinecap="round"
              opacity={showInlayCore ? 0.82 : 0.72}
            />
          </g>
        )}

        {showCrownSection && !showPreparedCrownStump && hasCrownVisual && preparedStumpPaths && (
          <g
            data-crowned-over-prep="true"
            data-provisional-crown={isYellowProvisionalCrown ? "true" : undefined}
            data-inlay-core={showInlayCore ? "true" : undefined}
          >
            {/* Reste de la dent complété avec la couleur de la couronne (sans trait épais) */}
            <path
              d={spec.crown}
              fill={`url(#${crownGradId})`}
              stroke={crownStroke}
              strokeWidth={isSelected ? 2.1 : 1.5}
              strokeLinejoin="round"
            />
            {/* Moignon préparé ou faux moignon métallique conservé visible à l'intérieur de la couronne */}
            <path
              d={preparedStumpPaths.stumpPath}
              fill={`url(#${showInlayCore ? inlayCoreGradId : prepGradId})`}
              stroke={showInlayCore ? "#1E293B" : "#8F6B3A"}
              strokeWidth={showInlayCore ? 1.55 : 1.45}
              strokeLinejoin="round"
            />
            <path
              d={preparedStumpPaths.collarLinePath}
              fill="none"
              stroke={showInlayCore ? "#334155" : "#A67C46"}
              strokeWidth={showInlayCore ? 1.15 : 1.05}
              strokeLinecap="round"
              opacity={0.82}
            />
            <path
              d={preparedStumpPaths.highlightPath}
              fill="none"
              stroke={showInlayCore ? "#FFFFFF" : "#FFFBEB"}
              strokeWidth={1.7}
              strokeLinecap="round"
              opacity={showInlayCore ? 0.8 : 0.72}
            />
            {/* Reflet discret sur la partie périphérique de la couronne */}
            <path
              d={spec.highlight}
              fill="none"
              stroke="#FFFFFF"
              strokeWidth={1.9}
              strokeLinecap="round"
              opacity={0.48}
            />
          </g>
        )}

        {showCrownSection && !showPreparedCrownStump && !showInlayCore && !hasCrownVisual && (
          <g mask={showAccessMask ? `url(#${accessMaskId})` : undefined}>
          {/* Crown outer enamel cap (supprimée si dent délabrée ou talon distal absent) */}
          {!prostheticEndCap && (!isDelabre || prostheticGumMode) && (
            <path
              d={spec.crown}
              fill={`url(#${crownGradId})`}
              stroke={crownStroke}
              strokeWidth={isSelected ? 2.1 : 1.5}
              strokeLinejoin="round"
              data-provisional-crown={isYellowProvisionalCrown ? "true" : undefined}
            />
          )}

          {/* Inner anatomical dentin core + subtle radial dentinal tubules */}
          {!prostheticEndCap &&
            !prostheticGumMode &&
            (!isAbsent) &&
            (!isDelabre) &&
            !palette && (
              <g data-anatomical-dentin="true">
                <path
                  d={spec.dentinCore}
                  fill={`url(#${dentinCoreGradId})`}
                  stroke={spec.isIncisor ? "#E2CEA4" : "#D4BC8D"}
                  strokeWidth={spec.isIncisor ? 0.45 : 0.55}
                  strokeOpacity={spec.isIncisor ? 0.42 : 0.58}
                  strokeLinejoin="round"
                />
                <g clipPath={`url(#${dentinClipId})`}>
                  {spec.dentinTubules.map((d, idx) => (
                    <path
                      key={`tubule-${idx}`}
                      d={d}
                      fill="none"
                      stroke="#C4A36C"
                      strokeWidth={0.48}
                      strokeLinecap="round"
                      opacity={0.22}
                    />
                  ))}
                </g>
              </g>
            )}

          {/* Subtle occlusal / developmental grooves */}
          {!prostheticEndCap &&
            (!isAbsent || prostheticGumMode) &&
            (!isDelabre || prostheticGumMode) &&
            spec.fissures?.map((d, idx) => (
              <path
                key={`fissure-${idx}`}
                d={d}
                fill="none"
                stroke={fissureColor}
                strokeWidth={1.05}
                strokeLinecap="round"
                opacity={0.68}
              />
            ))}

          {/* Faint labial developmental lobe contours */}
          {!prostheticEndCap &&
            (!isAbsent || prostheticGumMode) &&
            (!isDelabre || prostheticGumMode) &&
            spec.subtleGrooves?.map((d, idx) => (
              <path
                key={`subtle-${idx}`}
                d={d}
                fill="none"
                stroke={fissureColor}
                strokeWidth={0.9}
                strokeLinecap="round"
                opacity={0.28}
              />
            ))}

          {/* Gloss highlight on outer enamel */}
          {!prostheticEndCap &&
            (!isAbsent || prostheticGumMode) &&
            (!isDelabre || prostheticGumMode) && (
              <path
                d={spec.highlight}
                fill="none"
                stroke="#FFFFFF"
                strokeWidth={1.9}
                strokeLinecap="round"
                opacity={0.65}
              />
            )}
          </g>
        )}

        {/* Textbook anatomical coral-pink pulp chamber, branching vascular filaments & apical vessels */}
        {showNaturalPulp && (
          <g data-anatomical-pulp="true" pointerEvents="none">
            <path
              d={spec.pulpChamber}
              fill={`url(#${pulpGradId})`}
              fillOpacity={0.82}
              stroke="#CD838C"
              strokeWidth={0.55}
              strokeOpacity={0.62}
              strokeLinejoin="round"
              strokeLinecap="round"
              clipPath={showOpenSunkenCavity ? `url(#${canalRootClipId})` : undefined}
            />
            {!showOpenSunkenCavity &&
              spec.pulpFilaments.map((d, idx) => (
                <path
                  key={`pulp-filament-${idx}`}
                  d={d}
                  fill="none"
                  stroke="#BF656F"
                  strokeWidth={idx < 2 ? 0.68 : 0.52}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity={0.56}
                />
              ))}
            {showRootsSection &&
              spec.apicalVessels.map((d, idx) => (
                <path
                  key={`apical-vessel-${idx}`}
                  d={d}
                  fill="none"
                  stroke="#C5707A"
                  strokeWidth={0.56}
                  strokeLinecap="round"
                  opacity={0.54}
                />
              ))}
          </g>
        )}

        {/* Canal-state empty anatomical pulp/canal shape (red obturation, yellow medication, white prepared — no lines) */}
        {canalVisualState && showCrownSection && (
          <path
            d={spec.pulpChamber}
            fill={canalFill}
            stroke={canalStroke}
            strokeWidth={canalVisualState === "prepared" ? 0.85 : 0.78}
            strokeLinejoin="round"
            strokeLinecap="round"
            clipPath={
              hasCrownVisual ||
              showPreparedCrownStump ||
              showInlayCore ||
              showOpenSunkenCavity ||
              (hasDeepAccessHistory && (showDefinitiveFilling || showTemporaryDressing))
                ? `url(#${canalRootClipId})`
                : undefined
            }
            data-canals-medicated={canalVisualState === "medication" ? "true" : undefined}
            data-canal-state={canalVisualState}
            pointerEvents="none"
          />
        )}

        {/* Soft residual pulp outline for pulpotec (remains visible with fillings, dressings, onlays/overlays, and open cavities) */}
        {!prostheticGumMode &&
          !isAbsent &&
          !isDelabre &&
          !hasCrownVisual &&
          !showPreparedCrownStump &&
          !showInlayCore &&
          !palette &&
          !canalVisualState &&
          isPulpotec &&
          showCrownSection && (
            <path
              d={spec.pulpChamber}
              fill={`url(#${pulpGradId})`}
              fillOpacity={0.28}
              stroke="#BA5662"
              strokeWidth={0.55}
              strokeOpacity={0.38}
              data-pulpotec-residual-pulp="true"
              pointerEvents="none"
            />
          )}

        {/* Obturation définitive (composite simple, composite complexe large stratifié, ou amalgame noir) */}
        {showCrownSection && showDefinitiveFilling && (() => {
          const useCustomMaterialStyle = isCustomMaterialFilled;
          const useComplexStyle =
            !useCustomMaterialStyle && !isAmalgamFilled && isComplexComposite;
          const cavityFill = useCustomMaterialStyle
            ? `url(#${customFillingGradId})`
            : isAmalgamFilled
            ? "#18181B"
            : useComplexStyle
            ? `url(#${complexFillingGradId})`
            : `url(#${fillingGradId})`;
          const cavityStroke = useCustomMaterialStyle
            ? "#115E59"
            : isAmalgamFilled
            ? "#09090B"
            : useComplexStyle
            ? "#1E3A8A"
            : "#1D4ED8";
          const complexPaths = useComplexStyle
            ? buildComplexCompositePaths(
                spec.crown,
                spec.tightX,
                spec.tightWidth,
                spec.occlusalY
              )
            : null;
          const fillingFloorY = hasDeepAccessHistory
            ? pulpFloorY
            : hasPulpotomyHistory
            ? 63.5
            : directCoiffageCoronalFloorY;
          const fillingPath = hasDeepAccessHistory
            ? buildDeepAccessPath(112, accessWOcc, false)
            : hasPulpotomyHistory
            ? buildDeepAccessPath(112, accessWOcc, false, 63.5)
            : showDirectCoiffagePlug && directCoiffagePlugSpan
            ? buildDirectCoiffageContinuityPath(112, accessWOcc, directCoiffageCoronalFloorY)
            : buildCoronalCavityPath(112, accessWOcc, false, directCoiffageCoronalFloorY);
          const coiffageFill = `url(#${coiffageGradId})`;
          const coiffageClipPathD = complexPaths
            ? complexPaths.fillPath
            : fillingPath;
          const coiffageBand = showIndirectCoiffageBase
            ? getCoiffageBaseBand(
                complexPaths ? complexPaths.baseFloorY : fillingFloorY,
                effectiveCoiffageKind,
                complexPaths ? "complex" : "coronal"
              )
            : null;

          return (
            <g
              data-definitive-filling="true"
              data-clipped-to-stump={hasPreparedStumpGeometry ? "true" : undefined}
              data-complex-composite={useComplexStyle ? "true" : undefined}
            >
              {showIndirectCoiffageBase && coiffageBand && (
                <defs>
                  <clipPath id={coiffageClipId}>
                    <path d={coiffageClipPathD} />
                  </clipPath>
                  <clipPath id={coiffageStrokeClipId}>
                    <rect x="0" y={coiffageBand.topY} width="64" height="112" />
                  </clipPath>
                </defs>
              )}
              <g clipPath={`url(#${activeCrownClipId})`}>
                {complexPaths ? (
                  <>
                    {hasDeepAccessHistory && (
                      <path
                        d={fillingPath}
                        fill={cavityFill}
                        stroke={cavityStroke}
                        strokeWidth={1.35}
                        strokeLinejoin="round"
                      />
                    )}
                    <path
                      d={complexPaths.fillPath}
                      fill={cavityFill}
                      stroke="none"
                    />
                    {!hasPreparedStumpGeometry &&
                      spec.fissures?.map((d, idx) => (
                        <path
                          key={`complex-fissure-${idx}`}
                          d={d}
                          fill="none"
                          stroke="#DBEAFE"
                          strokeWidth={1.1}
                          strokeLinecap="round"
                          opacity={0.48}
                        />
                      ))}
                    {!hasPreparedStumpGeometry && (
                      <path
                        d={spec.highlight}
                        fill="none"
                        stroke="#FFFFFF"
                        strokeWidth={2.0}
                        strokeLinecap="round"
                        opacity={0.48}
                      />
                    )}
                    {showIndirectCoiffageBase && coiffageBand && (
                      <g
                        clipPath={`url(#${coiffageClipId})`}
                        data-coiffage-base="true"
                        data-coiffage-kind={effectiveCoiffageKind || undefined}
                      >
                        <rect
                          x="0"
                          y={coiffageBand.y}
                          width="64"
                          height={coiffageBand.height}
                          fill={coiffageFill}
                        />
                      </g>
                    )}
                    <path
                      d={complexPaths.bevelLinePath}
                      fill="none"
                      stroke="#BAE6FD"
                      strokeWidth={0.95}
                      strokeLinejoin="round"
                      strokeLinecap="round"
                      opacity={showIndirectCoiffageBase ? 0.35 : 0.85}
                    />
                    <path
                      d={complexPaths.junctionLinePath}
                      fill="none"
                      stroke="#1E3A8A"
                      strokeWidth={1.65}
                      strokeLinejoin="round"
                      strokeLinecap="round"
                    />
                  </>
                ) : (
                  <>
                    <path
                      d={fillingPath}
                      fill={cavityFill}
                      stroke={showIndirectCoiffageBase && coiffageBand ? "none" : cavityStroke}
                      strokeWidth={1.45}
                      strokeLinejoin="round"
                    />
                    {showIndirectCoiffageBase && coiffageBand && (
                      <>
                        <g
                          clipPath={`url(#${coiffageClipId})`}
                          data-coiffage-base="true"
                          data-coiffage-kind={effectiveCoiffageKind || undefined}
                        >
                          <rect
                            x="0"
                            y={coiffageBand.y}
                            width="64"
                            height={coiffageBand.height}
                            fill={coiffageFill}
                          />
                        </g>
                        <path
                          d={fillingPath}
                          fill="none"
                          stroke={cavityStroke}
                          strokeWidth={1.45}
                          strokeLinejoin="round"
                          clipPath={`url(#${coiffageStrokeClipId})`}
                        />
                      </>
                    )}
                  </>
                )}
              </g>
              <g clipPath={`url(#${crownOcclusalClipId})`}>
                {hasPreparedStumpGeometry && preparedStumpPaths ? (
                  <path
                    d={preparedStumpPaths.stumpPath}
                    fill="none"
                    stroke={hasCrownVisual ? "#8F6B3A" : isSelected ? "#1D4ED8" : "#8F6B3A"}
                    strokeWidth={hasCrownVisual ? 1.45 : isSelected ? 2.0 : 1.65}
                    strokeLinejoin="round"
                  />
                ) : (
                  <path
                    d={spec.crown}
                    fill="none"
                    stroke={crownStroke}
                    strokeWidth={isSelected ? 2.2 : 1.65}
                    strokeLinejoin="round"
                  />
                )}
              </g>
            </g>
          );
        })()}

        {/* Restauration indirecte partielle : Onlay (1 cuspide + boîte) ou Overlay (plateau occlusal complet) */}
        {showCrownSection &&
          showIndirectCeramicRestoration &&
          (() => {
            const indirectPaths = isOverlay
              ? buildOverlayPaths(
                  spec.crown,
                  spec.tightX,
                  spec.tightWidth,
                  spec.occlusalY
                )
              : buildOnlayPaths(
                  spec.crown,
                  spec.tightX,
                  spec.tightWidth,
                  spec.occlusalY
                );
            const indirectCoiffageBand =
              showIndirectCoiffageBase && !showDefinitiveFilling
                ? getCoiffageBaseBand(
                    indirectPaths.baseFloorY,
                    effectiveCoiffageKind,
                    "indirect"
                  )
                : null;
            return (
              <g
                data-onlay={isOnlay && !isOverlay ? "true" : undefined}
                data-overlay={isOverlay ? "true" : undefined}
              >
                {indirectCoiffageBand && (
                  <defs>
                    <clipPath id={coiffageClipId}>
                      <path d={indirectPaths.fillPath} />
                    </clipPath>
                  </defs>
                )}
                <g clipPath={`url(#${activeCrownClipId})`}>
                  <path
                    d={indirectPaths.fillPath}
                    fill={`url(#${indirectCeramicGradId})`}
                    stroke="none"
                  />
                  {!hasPreparedStumpGeometry &&
                    spec.fissures?.map((d, idx) => (
                      <path
                        key={`indirect-fissure-${idx}`}
                        d={d}
                        fill="none"
                        stroke="#FEF3C7"
                        strokeWidth={1.1}
                        strokeLinecap="round"
                        opacity={0.55}
                      />
                    ))}
                  {indirectCoiffageBand && (
                    <g
                      clipPath={`url(#${coiffageClipId})`}
                      data-coiffage-base="true"
                      data-coiffage-kind={effectiveCoiffageKind || undefined}
                    >
                      <rect
                        x="0"
                        y={indirectCoiffageBand.y}
                        width="64"
                        height={indirectCoiffageBand.height}
                        fill={`url(#${coiffageGradId})`}
                      />
                    </g>
                  )}
                  <path
                    d={indirectPaths.bevelLinePath}
                    fill="none"
                    stroke="#FEF3C7"
                    strokeWidth={1.0}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    opacity={indirectCoiffageBand ? 0.35 : 0.85}
                  />
                  <path
                    d={indirectPaths.marginLinePath}
                    fill="none"
                    stroke="#92400E"
                    strokeWidth={1.65}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                </g>
                <g clipPath={`url(#${crownOcclusalClipId})`}>
                  {hasPreparedStumpGeometry && preparedStumpPaths ? (
                    <path
                      d={preparedStumpPaths.stumpPath}
                      fill="none"
                      stroke={hasCrownVisual ? "#8F6B3A" : isSelected ? "#1D4ED8" : "#8F6B3A"}
                      strokeWidth={hasCrownVisual ? 1.45 : isSelected ? 2.0 : 1.65}
                      strokeLinejoin="round"
                    />
                  ) : (
                    <path
                      d={spec.crown}
                      fill="none"
                      stroke={crownStroke}
                      strokeWidth={isSelected ? 2.2 : 1.65}
                      strokeLinejoin="round"
                    />
                  )}
                </g>
              </g>
            );
          })()}

        {/* Inlay-core / Faux moignon : tenon radiculaire coulé conique solidaire du moignon métallique */}
        {showRootsSection &&
          showInlayCore &&
          spec.rootCanals.length > 0 &&
          (() => {
            const corePost = buildInlayCorePostPaths(
              spec.rootCanals[spec.rootCanals.length - 1],
              coronalFloorY,
              pulpFloorY
            );
            return (
              <g data-inlay-core="true" data-inlay-core-post="true">
                <path
                  d={corePost.fillPath}
                  fill={`url(#${inlayCoreGradId})`}
                  stroke="none"
                />
                <path
                  d={corePost.strokePath}
                  fill="none"
                  stroke="#1E293B"
                  strokeWidth={1.45}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d={corePost.highlightPath}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth={0.9}
                  strokeLinecap="round"
                  opacity={0.85}
                />
              </g>
            );
          })()}

        {/* Reconstitution avec tenon (fibré ou métallique) : pivot radiculaire ancré dans le canal + tête rétentive coronaire */}
        {!prostheticGumMode &&
          !prostheticEndCap &&
          !isAbsent &&
          !isDelabre &&
          !showInlayCore &&
          categoryKey !== "chirurgie" &&
          isTenonPost &&
          spec.rootCanals.length > 0 &&
          (() => {
            const tenonPaths = buildTenonPostPaths(
              spec.rootCanals[spec.rootCanals.length - 1],
              coronalFloorY,
              pulpFloorY
            );
            const postShaftPath = showCrownSection
              ? tenonPaths.fullPostPath
              : tenonPaths.radicularPostPath;
            return (
              <g data-tenon-post="true">
                {showRootsSection && (
                  <>
                    <path
                      d={postShaftPath}
                      fill="none"
                      stroke="#1E293B"
                      strokeWidth={3.9}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d={postShaftPath}
                      fill="none"
                      stroke={`url(#${tenonPostGradId})`}
                      strokeWidth={2.2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d={postShaftPath}
                      fill="none"
                      stroke="#FFFFFF"
                      strokeWidth={0.7}
                      strokeLinecap="round"
                      opacity={0.85}
                    />
                  </>
                )}
                {showCrownSection && (
                  <g clipPath={`url(#${activeCrownClipId})`}>
                    <g
                      transform={`rotate(${tenonPaths.angleDeg}, ${tenonPaths.coronalHeadX}, ${tenonPaths.coronalHeadY})`}
                    >
                      <rect
                        x={tenonPaths.coronalHeadX - 3.3}
                        y={tenonPaths.coronalHeadY - 2.4}
                        width={6.6}
                        height={4.8}
                        rx={1.4}
                        fill={`url(#${tenonPostGradId})`}
                        stroke="#1E293B"
                        strokeWidth={1.25}
                      />
                      <line
                        x1={tenonPaths.coronalHeadX - 1.8}
                        y1={tenonPaths.coronalHeadY - 0.8}
                        x2={tenonPaths.coronalHeadX + 1.8}
                        y2={tenonPaths.coronalHeadY - 0.8}
                        stroke="#FFFFFF"
                        strokeWidth={0.9}
                        strokeLinecap="round"
                        opacity={0.9}
                      />
                    </g>
                  </g>
                )}
              </g>
            );
          })()}

        {/* Pansement / Calmant (blanc avec parois de cavité grises, sans ligne supérieure reliant mésial et distal) */}
        {showCrownSection && showTemporaryDressing && (() => {
          const dressingFloorY = hasDeepAccessHistory
            ? pulpFloorY
            : hasPulpotomyHistory
            ? 63.5
            : directCoiffageCoronalFloorY;
          const dressingFillPath = hasDeepAccessHistory
            ? buildDeepAccessPath(112, accessWOcc, false)
            : hasPulpotomyHistory
            ? buildDeepAccessPath(112, accessWOcc, false, 63.5)
            : showDirectCoiffagePlug && directCoiffagePlugSpan
            ? buildDirectCoiffageContinuityPath(112, accessWOcc, directCoiffageCoronalFloorY)
            : buildCoronalCavityPath(112, accessWOcc, false, directCoiffageCoronalFloorY);
          const dressingWallOutlinePath = hasDeepAccessHistory
            ? buildDeepAccessPath(112, accessWOcc, false, pulpFloorY, false)
            : hasPulpotomyHistory
            ? buildDeepAccessPath(112, accessWOcc, false, 63.5, false)
            : showDirectCoiffagePlug && directCoiffagePlugSpan
            ? buildDirectCoiffageContinuityPath(112, accessWOcc, directCoiffageCoronalFloorY, false)
            : buildCoronalCavityPath(112, accessWOcc, false, directCoiffageCoronalFloorY, false);
          const dressingCoiffageBand = showIndirectCoiffageBase
            ? getCoiffageBaseBand(dressingFloorY, effectiveCoiffageKind, "coronal")
            : null;
          return (
            <g data-temporary-dressing="true">
              {dressingCoiffageBand && (
                <defs>
                  <clipPath id={coiffageClipId}>
                    <path d={dressingFillPath} />
                  </clipPath>
                  <clipPath id={coiffageStrokeClipId}>
                    <rect x="0" y={dressingCoiffageBand.topY} width="64" height="112" />
                  </clipPath>
                </defs>
              )}
              <g clipPath={`url(#${activeCrownClipId})`}>
                <path
                  d={dressingFillPath}
                  fill="#FFFFFF"
                  stroke="none"
                />
                {dressingCoiffageBand && (
                  <g
                    clipPath={`url(#${coiffageClipId})`}
                    data-coiffage-base="true"
                    data-coiffage-kind={effectiveCoiffageKind || undefined}
                  >
                    <rect
                      x="0"
                      y={dressingCoiffageBand.y}
                      width="64"
                      height={dressingCoiffageBand.height}
                      fill={`url(#${coiffageGradId})`}
                    />
                  </g>
                )}
                <path
                  d={dressingWallOutlinePath}
                  fill="none"
                  stroke="#64748B"
                  strokeWidth={1.5}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  clipPath={dressingCoiffageBand ? `url(#${coiffageStrokeClipId})` : undefined}
                />
              </g>
            </g>
          );
        })()}

        {/* Cavité d'accès ouverte / Alésage / Dent ouverte (sans pansement) : ouverte vers la face occlusale sans ligne horizontale supérieure */}
        {showCrownSection && showOpenSunkenCavity && (() => {
          const openFillPath = hasDeepAccessHistory
            ? buildDeepAccessPath(112, accessWOcc, false)
            : hasPulpotomyHistory
            ? buildDeepAccessPath(112, accessWOcc, false, 63.5)
            : buildCoronalCavityPath(112, accessWOcc, false);
          const openWallOutlinePath = hasDeepAccessHistory
            ? buildDeepAccessPath(112, accessWOcc, false, pulpFloorY, false)
            : hasPulpotomyHistory
            ? buildDeepAccessPath(112, accessWOcc, false, 63.5, false)
            : buildCoronalCavityPath(112, accessWOcc, false, coronalFloorY, false);
          return (
            <g data-open-sunken-cavity="true">
              {/* Cavité ouverte blanche sans trait supérieur reliant mésial et distal */}
              <g clipPath={`url(#${activeCrownClipId})`}>
                <path
                  d={openFillPath}
                  fill="#FFFFFF"
                  stroke="none"
                />
                <path
                  d={openWallOutlinePath}
                  fill="none"
                  stroke="#64748B"
                  strokeWidth={1.5}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              </g>
              {/* Seamless anatomical canal entry opening directly into the curved chamber floor */}
              {hasDeepAccessHistory && !isPulpotec && canalVisualState && showRootsSection && (
                <path
                  d={spec.pulpChamber}
                  fill={canalFill}
                  stroke={canalStroke}
                  strokeWidth={canalVisualState === "prepared" ? 0.85 : 0.78}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  clipPath={`url(#${canalRootClipId})`}
                  pointerEvents="none"
                />
              )}
            </g>
          );
        })()}

        {/* Pulpotec : obturation camérale violette à bords et coins arrondis épousant la chambre pulpaire */}
        {showCrownSection &&
          !prostheticGumMode &&
          !isAbsent &&
          !isDelabre &&
          !isRootTreated &&
          !showInlayCore &&
          isPulpotec && (
            <g
              clipPath={hasPreparedStumpGeometry ? `url(#${stumpClipId})` : undefined}
              data-pulpotec-chamber="true"
            >
              {pulpotecRoundedPath ? (
                <path
                  d={pulpotecRoundedPath}
                  fill={`url(#${pulpotecPurpleGradId})`}
                  stroke="#6D28D9"
                  strokeWidth={1.5}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  data-pulpotec-fill="purple"
                  data-pulpotec-rounded="true"
                />
              ) : (
                <>
                  <g clipPath={`url(#${pulpotecChamberClipId})`}>
                    <path
                      d={spec.pulpChamber}
                      fill={`url(#${pulpotecPurpleGradId})`}
                      stroke="#6D28D9"
                      strokeWidth={1.2}
                      strokeLinejoin="round"
                      strokeLinecap="round"
                      data-pulpotec-fill="purple"
                    />
                  </g>
                  <g clipPath={`url(#${pulpotecPathClipId})`}>
                    <line
                      x1="0"
                      y1={pulpotecBottomY}
                      x2="64"
                      y2={pulpotecBottomY}
                      stroke="#6D28D9"
                      strokeWidth={1.6}
                      data-pulpotec-bottom-line="true"
                    />
                    <line
                      x1="0"
                      y1={pulpotecTopY}
                      x2="64"
                      y2={pulpotecTopY}
                      stroke="#6D28D9"
                      strokeWidth={1.6}
                      data-pulpotec-top-line="true"
                    />
                  </g>
                </>
              )}
            </g>
          )}

        {/* Coiffage pulpaire direct : capuchon arrondi blanc cassé/gris clair de type Pulpotec touchant le plafond pulpaire, tout en gardant la pulpe et les nerfs vitaux visibles */}
        {showCrownSection &&
          showDirectCoiffagePlug &&
          directCoiffageRoundedPath && (
            <g
              clipPath={hasPreparedStumpGeometry ? `url(#${stumpClipId})` : undefined}
              data-direct-coiffage-plug="true"
              data-coiffage-base="true"
              data-coiffage-kind="direct"
            >
              <path
                d={directCoiffageRoundedPath}
                fill={`url(#${directCoiffageGradId})`}
                stroke="none"
                data-direct-coiffage-rounded="true"
                data-direct-coiffage-fill="offwhite-gray"
              />
            </g>
          )}

        {/* Carious lesion marker */}
        {showCrownSection && !prostheticGumMode && isCarie && !isAbsent && !isDelabre && (
          <g clipPath={hasPreparedStumpGeometry ? `url(#${stumpClipId})` : undefined}>
            <circle
              cx={spec.carieCx}
              cy={spec.carieCy}
              r={spec.carieR + 1.15}
              fill="#64748B"
              opacity={0.38}
            />
            <circle
              cx={spec.carieCx}
              cy={spec.carieCy}
              r={spec.carieR}
              fill="#232A33"
              stroke="#4B5563"
              strokeWidth={0.6}
            />
            <circle
              cx={spec.carieCx}
              cy={spec.carieCy + 0.35}
              r={Math.max(1.5, spec.carieR * 0.72)}
              fill="#11151B"
              opacity={0.75}
            />
          </g>
        )}
      </g>
    </svg>
  );
};

export function hasActOdontogramShapeIcon(actName: string): boolean {
  return Boolean(getActShapeToothProps(actName));
}

const TenonPostOptionIcon: React.FC = () => {
  const gradId = React.useId();
  return (
    <svg
      viewBox="0 0 40 46"
      className="w-full h-full"
      fill="none"
      data-tenon-option-only="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#94A3B8" />
          <stop offset="32%" stopColor="#F8FAFC" />
          <stop offset="68%" stopColor="#CBD5E1" />
          <stop offset="100%" stopColor="#64748B" />
        </linearGradient>
      </defs>
      {/* Tapered radicular tenon shaft (straight, centered, no tooth) */}
      <path
        d="M 16.5 14.5 L 23.5 14.5 L 21.8 39.2 C 21.7 40.7 20.9 41.6 20 41.6 C 19.1 41.6 18.3 40.7 18.2 39.2 Z"
        fill={`url(#${gradId})`}
        stroke="#1E293B"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Subtle retention serrations along upper-mid shaft */}
      <line x1="17.1" y1="19" x2="22.9" y2="19" stroke="#475569" strokeWidth="1.15" strokeLinecap="round" />
      <line x1="17.4" y1="23.2" x2="22.6" y2="23.2" stroke="#475569" strokeWidth="1.15" strokeLinecap="round" />
      <line x1="17.7" y1="27.4" x2="22.3" y2="27.4" stroke="#475569" strokeWidth="1.15" strokeLinecap="round" />
      {/* Coronal retentive head / cap */}
      <rect
        x="13.5"
        y="4.5"
        width="13"
        height="10"
        rx="2.3"
        fill={`url(#${gradId})`}
        stroke="#1E293B"
        strokeWidth="1.6"
      />
      {/* Specular highlights */}
      <line
        x1="16.2"
        y1="7.5"
        x2="23.8"
        y2="7.5"
        stroke="#FFFFFF"
        strokeWidth="1.35"
        strokeLinecap="round"
        opacity="0.92"
      />
      <line
        x1="19"
        y1="16.5"
        x2="19.5"
        y2="38"
        stroke="#FFFFFF"
        strokeWidth="1.05"
        strokeLinecap="round"
        opacity="0.82"
      />
    </svg>
  );
};

const InlayCoreOptionIcon: React.FC = () => {
  const gradId = React.useId();
  return (
    <svg
      viewBox="0 0 44 46"
      className="w-full h-full"
      fill="none"
      data-inlay-core-option-only="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#64748B" />
          <stop offset="28%" stopColor="#E2E8F0" />
          <stop offset="48%" stopColor="#F8FAFC" />
          <stop offset="76%" stopColor="#94A3B8" />
          <stop offset="100%" stopColor="#475569" />
        </linearGradient>
      </defs>
      {/* Cast metallic faux moignon core + fused smooth tapered radicular post */}
      <path
        d="M 14.2 6.5 Q 22 4.8 29.8 6.5 Q 31.6 6.9 32.1 8.8 L 35.8 22.4 L 27.6 25.0 L 25.0 40.0 C 24.6 41.8 23.4 42.6 22 42.6 C 20.6 42.6 19.4 41.8 19.0 40.0 L 16.4 25.0 L 8.2 22.4 L 11.9 8.8 Q 12.4 6.9 14.2 6.5 Z"
        fill={`url(#${gradId})`}
        stroke="#1E293B"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      {/* Cervical shoulder / collar bevel line */}
      <path
        d="M 9.2 21.8 Q 22 24.4 34.8 21.8"
        fill="none"
        stroke="#334155"
        strokeWidth="1.3"
        strokeLinecap="round"
        opacity="0.88"
      />
      {/* Specular highlights on core and radicular post */}
      <line
        x1="16.2"
        y1="9.2"
        x2="13.9"
        y2="19.0"
        stroke="#FFFFFF"
        strokeWidth="1.9"
        strokeLinecap="round"
        opacity="0.9"
      />
      <line
        x1="20.2"
        y1="26.2"
        x2="21.0"
        y2="39.2"
        stroke="#FFFFFF"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.85"
      />
    </svg>
  );
};

export function renderActShapeIcon(
  actName: string,
  size: "md" | "dense" | "compact" | "mobile" | "sm" | "settings" = "md"
): React.ReactNode {
  const toothProps = getActShapeToothProps(actName);
  if (!toothProps) return null;

  const boxClass =
    size === "sm"
      ? "w-7 h-8 rounded-lg p-0.5 border"
      : size === "settings"
      ? "w-14 sm:w-16 self-stretch py-1 px-1.5 border-r"
      : size === "mobile"
      ? "w-11 self-stretch py-1 px-1 border-r"
      : size === "compact"
      ? "w-8 sm:w-9 self-stretch py-0.5 px-1 border-r"
      : size === "dense"
      ? "w-10 sm:w-11 self-stretch py-1 px-1 border-r"
      : "w-12 sm:w-14 self-stretch py-1 px-1.5 border-r";

  const bgClass = toothProps.isCrownOnImplant
    ? "bg-[#73b35d] border-[#5f9a4b]/60"
    : toothProps.isImplant
    ? "bg-teal-50 border-teal-200"
    : toothProps.isExtracted
    ? toothProps.extractionType === "chirurgicale"
      ? "bg-rose-100/80 border-rose-300"
      : "bg-rose-50 border-rose-200"
    : "bg-[#73b35d] border-[#5f9a4b]/60";

  return (
    <span
      className={`${boxClass} ${bgClass} flex items-center justify-center shrink-0`}
      aria-hidden="true"
    >
      {isTenonStandaloneOptionIcon(toothProps) ? (
        <TenonPostOptionIcon />
      ) : isInlayCoreStandaloneOptionIcon(toothProps) ? (
        <InlayCoreOptionIcon />
      ) : (
        <AnatomicalToothSvg
          toothNum="46"
          tightViewBox={true}
          className="w-full h-full"
          {...toothProps}
        />
      )}
    </span>
  );
}

