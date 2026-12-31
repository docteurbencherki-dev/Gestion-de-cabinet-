/**
 * Extracts only the outer crown perimeter (distal -> occlusal -> mesial)
 * from a closed anatomical crown SVG path, omitting the initial cervical
 * segment that connects the crown to the root(s) and removing the closing Z.
 */
export function getCrownOuterPerimeterPath(crownPath: string): string {
  const trimmed = crownPath.trim();
  const match = trimmed.match(
    /^M\s+[-+]?\d*\.?\d+\s+[-+]?\d*\.?\d+\s+C\s+[-+]?\d*\.?\d+\s+[-+]?\d*\.?\d+\s*,\s*[-+]?\d*\.?\d+\s+[-+]?\d*\.?\d+\s*,\s*([-+]?\d*\.?\d+)\s+([-+]?\d*\.?\d+)\s+([\s\S]+)$/i
  );
  if (!match) {
    return trimmed.replace(/\s*Z\s*$/i, "");
  }
  const [, startX, startY, rest] = match;
  const openRest = rest.replace(/\s*Z\s*$/i, "").trim();
  return `M ${startX} ${startY} ${openRest}`;
}

export interface PreparedCrownPaths {
  stumpPath: string;
  collarLinePath: string;
  highlightPath: string;
}

/**
 * Builds an anatomical prepared-tooth stump ("dent taillée / moignon") SVG geometry
 * directly from the tooth's neck coordinates and occlusal height:
 * - Circumferential cervical shoulder ("congé / épaulement") at the neck
 * - Tapered axial convergence walls
 * - Reduced occlusal / incisal plateau (~33% vertical height reduction)
 */
export function buildPreparedCrownPaths(
  crownPath: string,
  occlusalY: number,
  isAnterior = false
): PreparedCrownPaths {
  const match = crownPath
    .trim()
    .match(
      /^M\s+([-+]?\d*\.?\d+)\s+([-+]?\d*\.?\d+)\s+C\s+[-+]?\d*\.?\d+\s+[-+]?\d*\.?\d+\s*,\s*[-+]?\d*\.?\d+\s+[-+]?\d*\.?\d+\s*,\s*([-+]?\d*\.?\d+)\s+([-+]?\d*\.?\d+)/i
    );

  const x1 = match ? parseFloat(match[1]) : 14;
  const y1 = match ? parseFloat(match[2]) : 58;
  const x2 = match ? parseFloat(match[3]) : 50;
  const y2 = match ? parseFloat(match[4]) : 58;

  const cx = (x1 + x2) / 2;
  const neckY = (y1 + y2) / 2;
  const neckHalfW = Math.max(8, (x2 - x1) / 2);
  const crownH = Math.max(24, occlusalY - neckY);

  const shoulderInset = Math.max(1.9, Math.min(3.4, neckHalfW * 0.15));
  const baseLeftX = +(x1 + shoulderInset).toFixed(2);
  const baseRightX = +(x2 - shoulderInset).toFixed(2);
  const shoulderY = +(neckY + 2.5).toFixed(2);

  const prepHeight = crownH * 0.66;
  const topY = +(neckY + prepHeight).toFixed(2);
  const topHalfW = (neckHalfW - shoulderInset) * (isAnterior ? 0.44 : 0.61);
  const topLeftX = +(cx - topHalfW).toFixed(2);
  const topRightX = +(cx + topHalfW).toFixed(2);
  const cornerR = isAnterior ? 1.9 : 2.5;
  const wallTopY = +(topY - cornerR).toFixed(2);

  const plateauCurve = isAnterior
    ? `Q ${cx.toFixed(2)} ${(topY + 1.1).toFixed(2)} ${(topLeftX + cornerR).toFixed(2)} ${topY}`
    : `Q ${cx.toFixed(2)} ${(topY - 1.9).toFixed(2)} ${(topLeftX + cornerR).toFixed(2)} ${topY}`;

  const stumpPath = [
    `M ${x1.toFixed(2)} ${y1.toFixed(2)}`,
    `Q ${cx.toFixed(2)} ${(neckY - 3.6).toFixed(2)} ${x2.toFixed(2)} ${y2.toFixed(2)}`,
    `L ${baseRightX} ${shoulderY}`,
    `L ${topRightX} ${wallTopY}`,
    `Q ${topRightX} ${topY} ${(topRightX - cornerR).toFixed(2)} ${topY}`,
    plateauCurve,
    `Q ${topLeftX} ${topY} ${topLeftX} ${wallTopY}`,
    `L ${baseLeftX} ${shoulderY}`,
    `Z`,
  ].join(" ");

  const collarLinePath = `M ${baseLeftX} ${shoulderY} Q ${cx.toFixed(2)} ${(shoulderY - 2.6).toFixed(2)} ${baseRightX} ${shoulderY}`;

  const hlX = +(cx - topHalfW * 0.45).toFixed(2);
  const hlXBottom = +(cx - (neckHalfW - shoulderInset) * 0.48).toFixed(2);
  const highlightPath = `M ${hlXBottom} ${(shoulderY + 3.2).toFixed(2)} L ${hlX} ${(topY - 4.0).toFixed(2)}`;

  return { stumpPath, collarLinePath, highlightPath };
}

export interface TenonPostPaths {
  fullPostPath: string;
  radicularPostPath: string;
  coronalHeadX: number;
  coronalHeadY: number;
  tipX: number;
  tipY: number;
  angleDeg: number;
}

export function buildTenonPostPaths(
  rootCanalPath: string,
  coronalFloorY: number,
  pulpFloorY: number,
  tStop = 0.72
): TenonPostPaths {
  const match = rootCanalPath
    .trim()
    .match(
      /^M\s+([-+]?\d*\.?\d+)\s+([-+]?\d*\.?\d+)\s+C\s+([-+]?\d*\.?\d+)\s+([-+]?\d*\.?\d+)\s*,\s*([-+]?\d*\.?\d+)\s+([-+]?\d*\.?\d+)\s*,\s*([-+]?\d*\.?\d+)\s+([-+]?\d*\.?\d+)/i
    );

  const x0 = match ? parseFloat(match[1]) : 32;
  const y0 = match ? parseFloat(match[2]) : pulpFloorY;
  const x1 = match ? parseFloat(match[3]) : x0;
  const y1 = match ? parseFloat(match[4]) : y0 - 15;
  const x2 = match ? parseFloat(match[5]) : x0;
  const y2 = match ? parseFloat(match[6]) : y0 - 30;
  const x3 = match ? parseFloat(match[7]) : x0;
  const y3 = match ? parseFloat(match[8]) : Math.max(8, y0 - 45);

  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

  const q0x = lerp(x0, x1, tStop);
  const q0y = lerp(y0, y1, tStop);
  const q1x = lerp(x1, x2, tStop);
  const q1y = lerp(y1, y2, tStop);
  const q2x = lerp(x2, x3, tStop);
  const q2y = lerp(y2, y3, tStop);

  const r0x = lerp(q0x, q1x, tStop);
  const r0y = lerp(q0y, q1y, tStop);
  const r1x = lerp(q1x, q2x, tStop);
  const r1y = lerp(q1y, q2y, tStop);

  const sx = +lerp(r0x, r1x, tStop).toFixed(2);
  const sy = +lerp(r0y, r1y, tStop).toFixed(2);

  const coronalHeadY = +Math.min(coronalFloorY + 5.5, pulpFloorY + 26).toFixed(2);
  const coronalHeadX = +((x0 + 32) / 2).toFixed(2);

  const dyTotal = coronalHeadY - sy;
  const entryX =
    Math.abs(dyTotal) > 0.01
      ? +(coronalHeadX + (sx - coronalHeadX) * ((coronalHeadY - y0) / dyTotal)).toFixed(2)
      : x0;

  const radicularPostPath = `M ${entryX} ${y0.toFixed(2)} L ${sx} ${sy}`;
  const fullPostPath = `M ${coronalHeadX} ${coronalHeadY} L ${sx} ${sy}`;
  const angleDeg = +(Math.atan2(sx - coronalHeadX, coronalHeadY - sy) * (180 / Math.PI)).toFixed(2);

  return {
    fullPostPath,
    radicularPostPath,
    coronalHeadX,
    coronalHeadY,
    tipX: sx,
    tipY: sy,
    angleDeg,
  };
}

export interface InlayCorePostPaths {
  fillPath: string;
  strokePath: string;
  highlightPath: string;
  baseX: number;
  baseY: number;
  tipX: number;
  tipY: number;
}

/**
 * Builds a closed tapered radicular post SVG geometry anchored seamlessly into
 * the cervical base of a cast metallic inlay-core / faux moignon stump.
 * `strokePath` omits the cervical base segment so the post fuses cleanly into
 * the metallic core without an artificial seam.
 */
export function buildInlayCorePostPaths(
  rootCanalPath: string,
  coronalFloorY: number,
  pulpFloorY: number,
  tStop = 0.7
): InlayCorePostPaths {
  const tenon = buildTenonPostPaths(rootCanalPath, coronalFloorY, pulpFloorY, tStop);
  const baseY = +Math.min(pulpFloorY + 3.5, Math.max(pulpFloorY + 1.2, coronalFloorY - 2)).toFixed(2);
  const dyTotal = tenon.coronalHeadY - tenon.tipY;
  const baseX =
    Math.abs(dyTotal) > 0.01
      ? +(tenon.coronalHeadX + (tenon.tipX - tenon.coronalHeadX) * ((tenon.coronalHeadY - baseY) / dyTotal)).toFixed(2)
      : tenon.coronalHeadX;

  const tipX = tenon.tipX;
  const tipY = tenon.tipY;
  const dx = tipX - baseX;
  const dy = tipY - baseY;
  const len = Math.max(1, Math.hypot(dx, dy));
  // Unit vector pointing toward apex and perpendicular pointing right (in screen coords)
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;

  const baseHalfW = 2.65;
  const tipHalfW = 1.05;
  const apexBack = 1.4;
  const shoulderTipX = tipX - ux * apexBack;
  const shoulderTipY = tipY - uy * apexBack;

  const lbX = +(baseX - nx * baseHalfW).toFixed(2);
  const lbY = +(baseY - ny * baseHalfW).toFixed(2);
  const rbX = +(baseX + nx * baseHalfW).toFixed(2);
  const rbY = +(baseY + ny * baseHalfW).toFixed(2);
  const ltX = +(shoulderTipX - nx * tipHalfW).toFixed(2);
  const ltY = +(shoulderTipY - ny * tipHalfW).toFixed(2);
  const rtX = +(shoulderTipX + nx * tipHalfW).toFixed(2);
  const rtY = +(shoulderTipY + ny * tipHalfW).toFixed(2);
  const apexX = +(tipX + ux * 0.35).toFixed(2);
  const apexY = +(tipY + uy * 0.35).toFixed(2);

  const strokePath = `M ${lbX} ${lbY} L ${ltX} ${ltY} Q ${apexX} ${apexY} ${rtX} ${rtY} L ${rbX} ${rbY}`;
  const fillPath = `${strokePath} Z`;
  const hlStartX = +(baseX - nx * 0.75 + ux * 1.4).toFixed(2);
  const hlStartY = +(baseY - ny * 0.75 + uy * 1.4).toFixed(2);
  const hlEndX = +(shoulderTipX - nx * 0.25 - ux * 1.0).toFixed(2);
  const hlEndY = +(shoulderTipY - ny * 0.25 - uy * 1.0).toFixed(2);
  const highlightPath = `M ${hlStartX} ${hlStartY} L ${hlEndX} ${hlEndY}`;

  return {
    fillPath,
    strokePath,
    highlightPath,
    baseX,
    baseY,
    tipX,
    tipY,
  };
}

export interface ComplexCompositePaths {
  fillPath: string;
  junctionLinePath: string;
  bevelLinePath: string;
  baseFloorY: number;
}

export function buildComplexCompositePaths(
  crownPath: string,
  tightX: number,
  tightWidth: number,
  occlusalY: number
): ComplexCompositePaths {
  const match = crownPath
    .trim()
    .match(
      /^M\s+([-+]?\d*\.?\d+)\s+([-+]?\d*\.?\d+)\s+C\s+[-+]?\d*\.?\d+\s+[-+]?\d*\.?\d+\s*,\s*[-+]?\d*\.?\d+\s+[-+]?\d*\.?\d+\s*,\s*([-+]?\d*\.?\d+)\s+([-+]?\d*\.?\d+)/i
    );

  const y1 = match ? parseFloat(match[2]) : 58;
  const y2 = match ? parseFloat(match[4]) : 58;
  const neckY = (y1 + y2) / 2;
  const crownH = Math.max(24, occlusalY - neckY);

  // Leave ~1mm (~15% of crown height, ~6.5 SVG units) of natural tooth structure at the cervical neck
  const leftX = +(tightX - 2).toFixed(2);
  const rightX = +(tightX + tightWidth + 2).toFixed(2);
  const lineY = +(neckY + Math.max(5.8, Math.min(7.8, crownH * 0.16))).toFixed(2);
  const bevelY = +(lineY + 1.45).toFixed(2);

  const junctionLinePath = `M ${leftX} ${lineY} L ${rightX} ${lineY}`;
  const bevelLinePath = `M ${leftX} ${bevelY} L ${rightX} ${bevelY}`;

  const topY = +(occlusalY + 8).toFixed(2);
  const fillPath = `${junctionLinePath} L ${rightX} ${topY} L ${leftX} ${topY} Z`;

  return {
    fillPath,
    junctionLinePath,
    bevelLinePath,
    baseFloorY: lineY,
  };
}

export interface IndirectRestorationPaths {
  fillPath: string;
  marginLinePath: string;
  bevelLinePath: string;
  baseFloorY: number;
}

export function buildOnlayPaths(
  crownPath: string,
  tightX: number,
  tightWidth: number,
  occlusalY: number
): IndirectRestorationPaths {
  const match = crownPath
    .trim()
    .match(
      /^M\s+([-+]?\d*\.?\d+)\s+([-+]?\d*\.?\d+)\s+C\s+[-+]?\d*\.?\d+\s+[-+]?\d*\.?\d+\s*,\s*[-+]?\d*\.?\d+\s+[-+]?\d*\.?\d+\s*,\s*([-+]?\d*\.?\d+)\s+([-+]?\d*\.?\d+)/i
    );

  const y1 = match ? parseFloat(match[2]) : 58;
  const y2 = match ? parseFloat(match[4]) : 58;
  const neckY = (y1 + y2) / 2;
  const crownH = Math.max(24, occlusalY - neckY);

  const leftX = +(tightX - 2).toFixed(2);
  const rightX = +(tightX + tightWidth + 2).toFixed(2);
  const cx = +((leftX + rightX) / 2).toFixed(2);
  const halfW = (rightX - leftX) / 2;

  const boxLeftX = +(cx - halfW * 0.34).toFixed(2);
  const boxInnerX = +(boxLeftX + 1.5).toFixed(2);
  const stepX = +(cx + halfW * 0.04).toFixed(2);
  const boxFloorY = +(neckY + crownH * 0.43).toFixed(2);
  const cuspMarginY = +(neckY + crownH * 0.56).toFixed(2);
  const topY = +(occlusalY + 8).toFixed(2);

  const marginLinePath = `M ${boxLeftX} ${topY} L ${boxInnerX} ${boxFloorY} L ${stepX} ${boxFloorY} L ${stepX} ${cuspMarginY} L ${rightX} ${cuspMarginY}`;
  const bevelLinePath = `M ${(boxLeftX + 1.3).toFixed(2)} ${topY} L ${(boxInnerX + 1.2).toFixed(2)} ${(boxFloorY + 1.5).toFixed(2)} L ${(stepX + 1.3).toFixed(2)} ${(boxFloorY + 1.5).toFixed(2)} L ${(stepX + 1.3).toFixed(2)} ${(cuspMarginY + 1.5).toFixed(2)} L ${rightX} ${(cuspMarginY + 1.5).toFixed(2)}`;
  const fillPath = `${marginLinePath} L ${rightX} ${topY} Z`;

  return {
    fillPath,
    marginLinePath,
    bevelLinePath,
    baseFloorY: boxFloorY,
  };
}

export function buildOverlayPaths(
  crownPath: string,
  tightX: number,
  tightWidth: number,
  occlusalY: number
): IndirectRestorationPaths {
  const match = crownPath
    .trim()
    .match(
      /^M\s+([-+]?\d*\.?\d+)\s+([-+]?\d*\.?\d+)\s+C\s+[-+]?\d*\.?\d+\s+[-+]?\d*\.?\d+\s*,\s*[-+]?\d*\.?\d+\s+[-+]?\d*\.?\d+\s*,\s*([-+]?\d*\.?\d+)\s+([-+]?\d*\.?\d+)/i
    );

  const y1 = match ? parseFloat(match[2]) : 58;
  const y2 = match ? parseFloat(match[4]) : 58;
  const neckY = (y1 + y2) / 2;
  const crownH = Math.max(24, occlusalY - neckY);

  const leftX = +(tightX - 2).toFixed(2);
  const rightX = +(tightX + tightWidth + 2).toFixed(2);
  const cx = +((leftX + rightX) / 2).toFixed(2);
  const marginY = +(neckY + crownH * 0.54).toFixed(2);
  const dipY = +(marginY - 2.6).toFixed(2);
  const bevelY = +(marginY + 1.55).toFixed(2);
  const bevelDipY = +(dipY + 1.55).toFixed(2);
  const topY = +(occlusalY + 8).toFixed(2);

  const marginLinePath = `M ${leftX} ${marginY} Q ${cx} ${dipY} ${rightX} ${marginY}`;
  const bevelLinePath = `M ${leftX} ${bevelY} Q ${cx} ${bevelDipY} ${rightX} ${bevelY}`;
  const fillPath = `${marginLinePath} L ${rightX} ${topY} L ${leftX} ${topY} Z`;

  return {
    fillPath,
    marginLinePath,
    bevelLinePath,
    baseFloorY: dipY,
  };
}

export interface CoiffageBaseBand {
  y: number;
  height: number;
  topY: number;
}

/**
 * Computes the vertical SVG band for the dark pulp capping base layer ("coiffage pulpaire")
 * placed directly at the deepest/pulpal floor underneath a filling or temporary dressing.
 * In the local upper-tooth coordinate space (flipped vertically for lower teeth), smaller Y
 * values sit closer to the pulp/root and larger Y values sit toward the occlusal surface.
 */
export function getCoiffageBaseBand(
  floorY: number,
  coiffageKind: "direct" | "indirect" | null | undefined,
  variant: "coronal" | "complex" | "indirect" = "coronal"
): CoiffageBaseBand {
  const isDirect = coiffageKind === "direct";
  const height =
    variant === "complex"
      ? isDirect
        ? 6.4
        : 5.2
      : variant === "indirect"
      ? isDirect
        ? 5.8
        : 4.8
      : isDirect
      ? 7.2
      : 5.8;
  const y = +(floorY - 0.8).toFixed(2);
  const topY = +(y + height).toFixed(2);
  return {
    y,
    height,
    topY,
  };
}

/**
 * Samples the cubic Bézier segments of an anatomical `pulpChamber` SVG path
 * to find the occlusal roof Y coordinate at the tooth midline (`cx = 32`).
 * Used to anchor direct pulp capping ("coiffage pulpaire direct") flush against
 * the top line of the pulp chamber while leaving indirect capping slightly above it.
 */
export function getPulpChamberRoofY(
  pulpChamberPath: string,
  cx = 32
): number | null {
  const nums = pulpChamberPath.match(/-?\d*\.?\d+/g)?.map(Number) || [];
  const cmds = pulpChamberPath.match(/[MLCQZ]/gi) || [];
  if (nums.length < 2 || cmds.length < 2) return null;

  let curX = nums[0];
  let curY = nums[1];
  let idx = 2;
  let roofY = -Infinity;

  for (let ci = 1; ci < cmds.length && idx < nums.length; ci++) {
    const cmd = cmds[ci].toUpperCase();
    if (cmd === "C" && idx + 5 < nums.length) {
      const x1 = nums[idx];
      const y1 = nums[idx + 1];
      const x2 = nums[idx + 2];
      const y2 = nums[idx + 3];
      const x3 = nums[idx + 4];
      const y3 = nums[idx + 5];
      idx += 6;
      for (let i = 0; i <= 40; i++) {
        const t = i / 40;
        const u = 1 - t;
        const x =
          u * u * u * curX +
          3 * u * u * t * x1 +
          3 * u * t * t * x2 +
          t * t * t * x3;
        const y =
          u * u * u * curY +
          3 * u * u * t * y1 +
          3 * u * t * t * y2 +
          t * t * t * y3;
        if (Math.abs(x - cx) <= 0.8 && y > roofY) {
          roofY = y;
        }
      }
      curX = x3;
      curY = y3;
    } else if (cmd === "L" && idx + 1 < nums.length) {
      curX = nums[idx];
      curY = nums[idx + 1];
      idx += 2;
    } else if (cmd === "Z") {
      break;
    }
  }

  return Number.isFinite(roofY) ? +roofY.toFixed(2) : null;
}

/**
 * Builds a single closed SVG path for the Pulpotec chamber plug that follows
 * the anatomical left/right walls of `pulpChamberPath` between `bottomY` and `topY`
 * with smoothly rounded corners on all four edges (no sharp intersections or clip seams).
 */
function samplePulpChamberPoints(pulpChamberPath: string): Array<[number, number]> | null {
  const nums = pulpChamberPath.match(/-?\d*\.?\d+/g)?.map(Number) || [];
  const cmds = pulpChamberPath.match(/[MLCQZ]/gi) || [];
  if (nums.length < 2 || cmds.length < 2) return null;

  const pts: Array<[number, number]> = [];
  let curX = nums[0];
  let curY = nums[1];
  let idx = 2;
  pts.push([curX, curY]);

  for (let ci = 1; ci < cmds.length && idx < nums.length; ci++) {
    const cmd = cmds[ci].toUpperCase();
    if (cmd === "C" && idx + 5 < nums.length) {
      const [x1, y1, x2, y2, x3, y3] = nums.slice(idx, idx + 6);
      idx += 6;
      for (let i = 1; i <= 50; i++) {
        const t = i / 50;
        const u = 1 - t;
        pts.push([
          u * u * u * curX + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3,
          u * u * u * curY + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3,
        ]);
      }
      curX = x3;
      curY = y3;
    } else if (cmd === "L" && idx + 1 < nums.length) {
      curX = nums[idx];
      curY = nums[idx + 1];
      idx += 2;
      pts.push([curX, curY]);
    } else if (cmd === "Z") {
      pts.push([nums[0], nums[1]]);
      break;
    }
  }
  return pts;
}

function getSpanFromPointsAtY(
  pts: Array<[number, number]>,
  y: number
): { l: number; r: number } | null {
  const xs: number[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[i + 1];
    if ((y1 <= y && y2 >= y) || (y1 >= y && y2 <= y)) {
      if (Math.abs(y2 - y1) > 1e-6) {
        const t = (y - y1) / (y2 - y1);
        xs.push(x1 + t * (x2 - x1));
      }
    }
  }
  if (xs.length < 2) return null;
  return { l: Math.min(...xs), r: Math.max(...xs) };
}

/**
 * Returns the leftmost and rightmost X coordinates of `pulpChamberPath` at height `y`.
 */
export function getPulpChamberSpanAtY(
  pulpChamberPath: string,
  y: number
): { l: number; r: number } | null {
  const pts = samplePulpChamberPoints(pulpChamberPath);
  if (!pts) return null;
  return getSpanFromPointsAtY(pts, y);
}

export function buildPulpotecRoundedPath(
  pulpChamberPath: string,
  bottomY: number,
  topY: number,
  maxCornerRadius = 3.2
): string | null {
  if (!(topY > bottomY)) return null;
  const pts = samplePulpChamberPoints(pulpChamberPath);
  if (!pts) return null;

  const getSpanAtY = (y: number): { l: number; r: number } | null =>
    getSpanFromPointsAtY(pts, y);

  const botSpan = getSpanAtY(bottomY);
  const topSpan = getSpanAtY(topY);
  if (!botSpan || !topSpan) return null;

  const h = topY - bottomY;
  const minW = Math.min(botSpan.r - botSpan.l, topSpan.r - topSpan.l);
  const r = Math.max(0.8, Math.min(maxCornerRadius, h * 0.36, minW * 0.35));

  const yStart = bottomY + r;
  const yEnd = topY - r;
  const wallSteps = 6;
  const rightPts: Array<[number, number]> = [];
  const leftPts: Array<[number, number]> = [];
  for (let i = 0; i <= wallSteps; i++) {
    const y = yStart + ((yEnd - yStart) * i) / wallSteps;
    const span = getSpanAtY(y);
    if (span) {
      rightPts.push([span.r, y]);
      leftPts.push([span.l, y]);
    }
  }
  if (!rightPts.length || !leftPts.length) return null;

  const f = (n: number) => n.toFixed(2);
  const parts: string[] = [
    `M ${f(botSpan.l + r)} ${f(bottomY)}`,
    `L ${f(botSpan.r - r)} ${f(bottomY)}`,
    `Q ${f(botSpan.r)} ${f(bottomY)} ${f(rightPts[0][0])} ${f(rightPts[0][1])}`,
  ];
  for (let i = 1; i < rightPts.length; i++) {
    parts.push(`L ${f(rightPts[i][0])} ${f(rightPts[i][1])}`);
  }
  parts.push(
    `Q ${f(topSpan.r)} ${f(topY)} ${f(topSpan.r - r)} ${f(topY)}`,
    `L ${f(topSpan.l + r)} ${f(topY)}`,
    `Q ${f(topSpan.l)} ${f(topY)} ${f(leftPts[leftPts.length - 1][0])} ${f(leftPts[leftPts.length - 1][1])}`
  );
  for (let i = leftPts.length - 2; i >= 0; i--) {
    parts.push(`L ${f(leftPts[i][0])} ${f(leftPts[i][1])}`);
  }
  parts.push(
    `Q ${f(botSpan.l)} ${f(bottomY)} ${f(botSpan.l + r)} ${f(bottomY)}`,
    "Z"
  );

  return parts.join(" ");
}


