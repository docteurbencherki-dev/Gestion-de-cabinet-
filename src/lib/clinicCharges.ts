export type ClinicChargePeriodicity = 'monthly' | 'quarterly' | 'annual';

export interface ClinicChargeLike {
  id?: string;
  date?: string;
  label?: string;
  category?: string;
  supplier?: string;
  amount?: number;
  monthlyAmount?: number;
  annualAmount?: number;
  isFixed?: boolean;
  fixedKey?: string;
  periodicity?: ClinicChargePeriodicity;
  quarterlyAmounts?: {
    q1?: number;
    q2?: number;
    q3?: number;
    q4?: number;
  };
  notes?: string;
  assistants?: Array<{ id: string; name?: string; monthlySalary: number }>;
}

export const CLINIC_CHARGES_UPDATED_EVENT = 'clinic-expenses-updated';
export const DEFAULT_SIMULATION_ANNUAL_CHARGES = 888700;

export const isClinicSimulationActiveForCharges = (): boolean => {
  try {
    return (
      localStorage.getItem('clinic_simulation_active') === 'true' &&
      localStorage.getItem('clinic_simulator_deleted') !== 'true'
    );
  } catch {
    return false;
  }
};

export const getWorkingDaysWithoutFridays = (year: number): number => {
  const isLeap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  const daysInYear = isLeap ? 366 : 365;
  let count = 0;
  const cursor = new Date(year, 0, 1);
  for (let i = 0; i < daysInYear; i++) {
    if (cursor.getDay() !== 5) count++;
    cursor.setDate(cursor.getDate() + 1);
  }
  return count || 313;
};

export const resolveChargePeriodicity = (item: ClinicChargeLike): ClinicChargePeriodicity => {
  const fk = item.fixedKey;
  if (fk === 'loyer' || fk === 'impots' || fk === 'assurance_medecin' || fk === 'dechets') {
    return 'annual';
  }
  if (fk === 'personnel' || fk === 'telecom') {
    return 'monthly';
  }
  if (fk === 'assurance_infirmiere' || fk === 'eau' || fk === 'electricite') {
    return 'quarterly';
  }

  const lwr = (item.label || '').toLowerCase();
  if (lwr.includes('loyer') || (item.label || '').includes('كراء')) return 'annual';
  if (lwr.includes('impôt') || lwr.includes('impot') || lwr.includes('fiscal') || (item.label || '').includes('ضرائب')) return 'annual';
  if (lwr.includes('casnos') || ((lwr.includes('médecin') || lwr.includes('medecin')) && lwr.includes('assurance'))) return 'annual';
  if (lwr.includes('déchet') || lwr.includes('dechet') || lwr.includes('dasri') || (item.label || '').includes('ديشي')) return 'annual';
  if ((lwr.includes('cnas') && !lwr.includes('casnos')) || (lwr.includes('assurance') && (lwr.includes('assistante') || lwr.includes('infirmi')))) return 'quarterly';
  if ((lwr.includes('eau') && !lwr.includes('tableau')) || lwr.includes('ade') || (item.label || '').includes('ماء')) return 'quarterly';
  if (lwr.includes('electricit') || lwr.includes('électricité') || lwr.includes('sonelgaz') || (item.label || '').includes('كهرباء')) return 'quarterly';
  if (lwr.includes('salaire') || (item.label || '').includes('راتب')) return 'monthly';
  if (lwr.includes('internet') || lwr.includes('téléphone') || lwr.includes('telephone') || lwr.includes('fibre') || lwr.includes('télécom') || lwr.includes('telecom')) return 'monthly';

  if (item.periodicity === 'monthly' || item.periodicity === 'quarterly' || item.periodicity === 'annual') {
    return item.periodicity;
  }

  if (item.quarterlyAmounts) {
    return 'quarterly';
  }

  if (typeof item.monthlyAmount === 'number' && item.monthlyAmount > 0) {
    const amt = Math.round(Number(item.amount) || 0);
    if (amt === 0 || Math.abs(item.monthlyAmount * 12 - amt) <= 12) {
      return 'monthly';
    }
  }

  return 'annual';
};

export const normalizeChargeItem = <T extends ClinicChargeLike>(item: T): T => {
  const periodicity = resolveChargePeriodicity(item);
  const rawAmt = Math.max(0, Math.round(Number(item.amount) || 0));

  if (periodicity === 'quarterly') {
    if (item.quarterlyAmounts) {
      const q1 = Math.max(0, Math.round(Number(item.quarterlyAmounts.q1) || 0));
      const q2 = Math.max(0, Math.round(Number(item.quarterlyAmounts.q2) || 0));
      const q3 = Math.max(0, Math.round(Number(item.quarterlyAmounts.q3) || 0));
      const q4 = Math.max(0, Math.round(Number(item.quarterlyAmounts.q4) || 0));
      const qSum = q1 + q2 + q3 + q4;
      if (qSum > 0) {
        return {
          ...item,
          periodicity: 'quarterly',
          quarterlyAmounts: { q1, q2, q3, q4 },
          amount: qSum,
          annualAmount: qSum,
        };
      }
      if (rawAmt > 0) {
        const defaultSplit = Math.round(rawAmt / 4);
        const splitQ = {
          q1: defaultSplit,
          q2: defaultSplit,
          q3: defaultSplit,
          q4: Math.max(0, rawAmt - defaultSplit * 3),
        };
        return {
          ...item,
          periodicity: 'quarterly',
          quarterlyAmounts: splitQ,
          amount: rawAmt,
          annualAmount: rawAmt,
        };
      }
      return {
        ...item,
        periodicity: 'quarterly',
        quarterlyAmounts: { q1: 0, q2: 0, q3: 0, q4: 0 },
        amount: 0,
        annualAmount: 0,
      };
    }

    const defaultSplit = Math.round(rawAmt / 4);
    const splitQ = {
      q1: defaultSplit,
      q2: defaultSplit,
      q3: defaultSplit,
      q4: Math.max(0, rawAmt - defaultSplit * 3),
    };
    return {
      ...item,
      periodicity: 'quarterly',
      quarterlyAmounts: splitQ,
      amount: rawAmt,
      annualAmount: rawAmt,
    };
  }

  if (periodicity === 'monthly') {
    const rawMonthly = typeof item.monthlyAmount === 'number' && !isNaN(item.monthlyAmount)
      ? Math.max(0, Math.round(item.monthlyAmount))
      : Math.round(rawAmt / 12);
    const monthly = rawMonthly > 0 ? rawMonthly : Math.round(rawAmt / 12);
    const annual = monthly * 12;
    const cleaned = { ...item, periodicity: 'monthly' as const, monthlyAmount: monthly, amount: annual, annualAmount: annual };
    delete cleaned.quarterlyAmounts;
    return cleaned;
  }

  // Annual: strictly use amount and remove any stale quarterlyAmounts
  const cleaned = {
    ...item,
    periodicity: 'annual' as const,
    amount: rawAmt,
    annualAmount: rawAmt,
    monthlyAmount: Math.round(rawAmt / 12),
  };
  delete cleaned.quarterlyAmounts;
  return cleaned;
};

export const distributeAnnualTotalAcrossMonths = (totalAmt: number): number[] => {
  const arr = new Array(12).fill(0);
  const rounded = Math.max(0, Math.round(totalAmt || 0));
  if (rounded <= 0) return arr;
  const base = Math.floor(rounded / 12);
  const rem = rounded - base * 12;
  for (let i = 0; i < 12; i++) {
    arr[i] = i === 11 ? base + rem : base;
  }
  return arr;
};

export const distributeChargeItemAcrossMonths = (item: ClinicChargeLike): number[] => {
  const arr = new Array(12).fill(0);
  const normalized = normalizeChargeItem(item);
  const period = normalized.periodicity || 'annual';
  const totalAmt = Math.max(0, Math.round(Number(normalized.amount) || 0));

  if (period === 'quarterly') {
    const q = normalized.quarterlyAmounts || { q1: 0, q2: 0, q3: 0, q4: 0 };
    const quarters = [
      Math.max(0, Math.round(Number(q.q1) || 0)),
      Math.max(0, Math.round(Number(q.q2) || 0)),
      Math.max(0, Math.round(Number(q.q3) || 0)),
      Math.max(0, Math.round(Number(q.q4) || 0)),
    ];
    quarters.forEach((qVal, qIdx) => {
      const base = Math.floor(qVal / 3);
      const rem = qVal - base * 3;
      arr[qIdx * 3] = base;
      arr[qIdx * 3 + 1] = base;
      arr[qIdx * 3 + 2] = base + rem;
    });
    return arr;
  }

  if (period === 'monthly') {
    const mVal = Math.max(0, Math.round(Number(normalized.monthlyAmount) || 0));
    if (mVal > 0) {
      for (let i = 0; i < 12; i++) arr[i] = mVal;
      return arr;
    }
    return distributeAnnualTotalAcrossMonths(totalAmt);
  }

  return distributeAnnualTotalAcrossMonths(totalAmt);
};

export const getMonthlyClinicCharges = (year: number): number[] => {
  const totals = new Array(12).fill(0);
  try {
    const isSim = isClinicSimulationActiveForCharges();
    let rawTable: string | null = null;

    if (isSim) {
      rawTable = localStorage.getItem('clinic_charges_simulation_v1');
    } else {
      const isCustomized = localStorage.getItem('clinic_charges_doctor_customized') === 'true';
      if (!isCustomized) {
        return totals;
      }
      rawTable = localStorage.getItem('clinic_charges_table_v1');
    }

    if (rawTable) {
      const items = JSON.parse(rawTable);
      if (Array.isArray(items) && items.length > 0) {
        const yearItems = items.filter((it: ClinicChargeLike) => it?.date && String(it.date).startsWith(`${year}`));
        if (yearItems.length > 0) {
          yearItems.forEach((item: ClinicChargeLike) => {
            const dist = distributeChargeItemAcrossMonths(item);
            for (let i = 0; i < 12; i++) totals[i] += dist[i];
          });
          return totals;
        }
      }
    }

    if (isSim) {
      return distributeAnnualTotalAcrossMonths(DEFAULT_SIMULATION_ANNUAL_CHARGES);
    }

    const saved = localStorage.getItem(`clinic_charges_${year}`);
    if (!saved) return totals;
    const parsed = JSON.parse(saved);
    if (parsed.totalAnnual !== undefined && !isNaN(Number(parsed.totalAnnual))) {
      return distributeAnnualTotalAcrossMonths(Number(parsed.totalAnnual));
    }
    return totals;
  } catch {
    return totals;
  }
};

export const getAnnualClinicCharges = (year: number): number => {
  return getMonthlyClinicCharges(year).reduce((sum, v) => sum + v, 0);
};

export const getDailyClinicCharge = (year: number): number => {
  const annual = getAnnualClinicCharges(year);
  if (annual <= 0) return 0;
  const workingDays = getWorkingDaysWithoutFridays(year);
  return workingDays > 0 ? Math.round(annual / workingDays) : 0;
};

export const getMonthlyAverageClinicCharge = (year: number): number => {
  const annual = getAnnualClinicCharges(year);
  if (annual <= 0) return 0;
  return Math.round(annual / 12);
};
