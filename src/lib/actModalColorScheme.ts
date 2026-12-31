export type QuickTariffTier = "free" | "low" | "mid" | "high";

export function getQuickTariffTier(amount: number): QuickTariffTier {
  if (amount <= 0) return "free";
  if (amount <= 1500) return "low";
  if (amount < 4000) return "mid";
  return "high";
}

export function getQuickTariffButtonClass(
  amount: number,
  isSelected: boolean
): string {
  const tier = getQuickTariffTier(amount);
  switch (tier) {
    case "free":
      return isSelected
        ? "bg-slate-700 border-slate-800 text-white shadow-sm ring-1 ring-slate-500/40"
        : "bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-700 hover:border-slate-700 hover:text-white";
    case "low":
      return isSelected
        ? "bg-sky-600 border-sky-700 text-white shadow-sm ring-1 ring-sky-400/50"
        : "bg-sky-50 border-sky-200 text-sky-900 hover:bg-sky-600 hover:border-sky-600 hover:text-white";
    case "mid":
      return isSelected
        ? "bg-teal-600 border-teal-700 text-white shadow-sm ring-1 ring-teal-400/50"
        : "bg-teal-50 border-teal-200 text-teal-900 hover:bg-teal-600 hover:border-teal-600 hover:text-white";
    case "high":
      return isSelected
        ? "bg-amber-600 border-amber-700 text-white shadow-sm ring-1 ring-amber-400/50"
        : "bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-600 hover:border-amber-600 hover:text-white";
  }
}

export function getActCategorySegmentClass(boxId: string): string {
  switch (boxId) {
    case "Visite et urgence":
      return "bg-sky-50 text-sky-900 hover:bg-sky-600 hover:text-white focus-visible:bg-sky-600 focus-visible:text-white";
    case "Soin dentaire":
      return "bg-emerald-50 text-emerald-900 hover:bg-emerald-600 hover:text-white focus-visible:bg-emerald-600 focus-visible:text-white";
    case "Chirurgie":
      return "bg-rose-50 text-rose-900 hover:bg-rose-600 hover:text-white focus-visible:bg-rose-600 focus-visible:text-white";
    case "Couronne":
      return "bg-indigo-50 text-indigo-900 hover:bg-indigo-600 hover:text-white focus-visible:bg-indigo-600 focus-visible:text-white";
    default:
      return "bg-slate-50 text-slate-800 hover:bg-[#0e7490] hover:text-white focus-visible:bg-[#0e7490] focus-visible:text-white";
  }
}
