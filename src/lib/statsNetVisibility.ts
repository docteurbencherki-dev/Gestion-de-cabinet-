export interface StatsMonthActivity {
  patientCount: number;
  newPatientsCount?: number;
  revenue: number;
  consumablesTotal: number;
  chargesTotal: number;
}

export function shouldShowMonthlyNetAmount(month: StatsMonthActivity): boolean {
  const patients = Number(month.patientCount) || 0;
  const newPatients = Number(month.newPatientsCount) || 0;
  const revenue = Number(month.revenue) || 0;
  const consumables = Number(month.consumablesTotal) || 0;
  return patients > 0 || newPatients > 0 || revenue > 0 || consumables > 0;
}

export function computeYearlyVisibleNetTotal(months: StatsMonthActivity[]): {
  total: number;
  hasAnyActiveMonth: boolean;
} {
  let total = 0;
  let hasAnyActiveMonth = false;
  for (const m of months) {
    if (!shouldShowMonthlyNetAmount(m)) continue;
    hasAnyActiveMonth = true;
    total += (Number(m.revenue) || 0) - (Number(m.consumablesTotal) || 0) - (Number(m.chargesTotal) || 0);
  }
  return { total, hasAnyActiveMonth };
}
