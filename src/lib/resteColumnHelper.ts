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

export function parseInlineAmountDraft(draft: string): number {
  const cleanDigits = String(draft ?? "").replace(/[^\d]/g, "");
  if (cleanDigits === "") return 0;
  const parsed = parseInt(cleanDigits, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

export function computeLiveInlineReste(params: {
  savedRest: number;
  savedPaidSum: number;
  isEditingTotalPrice: boolean;
  totalPriceDraft: string;
  isEditingAnyPaid: boolean;
  previewCredit?: number;
}): number {
  if (params.isEditingAnyPaid && typeof params.previewCredit === "number") {
    return Math.max(0, Number.isFinite(params.previewCredit) ? params.previewCredit : 0);
  }
  if (params.isEditingTotalPrice) {
    const draftTotal = parseInlineAmountDraft(params.totalPriceDraft);
    const paidSum = Number.isFinite(params.savedPaidSum) ? params.savedPaidSum : 0;
    return Math.max(0, draftTotal - paidSum);
  }
  return Math.max(0, Number.isFinite(params.savedRest) ? params.savedRest : 0);
}

