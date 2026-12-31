export const ALWAYS_SHOW_RESTE_COLUMN = true;

export function getSpecialtyTableColumnCount(showToothColumn: boolean): number {
  return showToothColumn ? 7 : 6;
}

export function formatResteCellText(
  restVal: number,
  currency: string,
  options?: { isVersement?: boolean }
): string {
  const numericRest = Number(restVal);
  const safeRest = Math.max(0, Number.isFinite(numericRest) ? numericRest : 0);
  if (options?.isVersement && safeRest === 0) {
    return "—";
  }
  return `${safeRest.toLocaleString("fr-FR")} ${currency}`;
}
