import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useCurrency, useSettings, APP_THEME_PALETTES, normalizeAppColorTheme } from '../context/SettingsContext';
import { getTranslation } from '../lib/translations';
import {
  CLINIC_CHARGES_UPDATED_EVENT,
  distributeChargeItemAcrossMonths,
  getWorkingDaysWithoutFridays,
  isClinicSimulationActiveForCharges,
  normalizeChargeItem,
  resolveChargePeriodicity,
} from '../lib/clinicCharges';
import { 
  X, 
  Wallet, 
  Plus, 
  Trash2, 
  Calendar, 
  Receipt, 
  Building2, 
  Users, 
  Zap, 
  Droplet, 
  ShieldCheck, 
  FileText, 
  CheckCircle2, 
  Clock, 
  Tag, 
  Search,
  Filter,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Check,
  Layers,
  LayoutGrid,
  Wifi,
  Phone,
  Sparkles,
  Info,
  CreditCard,
  UserCheck,
  Edit2
} from 'lucide-react';

export interface ClinicChargeItem {
  id: string;
  date: string; // YYYY-MM-DD
  label: string; // Intitulé / Désignation de la charge
  category: string; // Loyer, Personnel, Énergie & Eau, Sécurité Sociale & Assurances, Impôts & Taxes, Autres
  supplier?: string; // Fournisseur / Organisme
  amount: number; // Montant en DA
  notes?: string;
  isFixed?: boolean;
  fixedKey?: 'loyer' | 'personnel' | 'impots' | 'assurance' | 'assurance_medecin' | 'assurance_infirmiere' | 'electricite' | 'eau' | 'dechets' | 'telecom';
  periodicity?: 'monthly' | 'quarterly' | 'annual';
  monthlyAmount?: number; // Montant mensuel (ex: loyer du mois)
  annualAmount?: number; // Montant annuel (ex: loyer de l'année sur 12 mois)
  assistants?: Array<{ id: string; name?: string; monthlySalary: number }>;
  quarterlyAmounts?: {
    q1?: number;
    q2?: number;
    q3?: number;
    q4?: number;
  };
}

// Fonction pour nettoyer les libellés (supprimer Sonelgaz, ADE, G50/IRG, et standardiser le libellé du loyer)
export const sanitizeChargeLabel = (label: string): string => {
  if (!label) return '';
  const sanitized = label
    .replace(/\s*\(\s*G50\s*\/\s*IRG\s*\)/gi, '')
    .replace(/\s*G50\s*\/\s*IRG/gi, '')
    .replace(/\s+Sonelgaz/gi, '')
    .replace(/\s+ADE/gi, '')
    .trim();
  if (
    sanitized.toLowerCase() === "loyer mensuel du cabinet dentaire" ||
    sanitized.toLowerCase() === "loyer mensuel du cabinet" ||
    sanitized.toLowerCase() === "loyer mensuel"
  ) {
    return "Loyer du cabinet dentaire";
  }
  return sanitized;
};

// Interfaces conservées pour rétrocompatibilité
export interface NurseSalaryItem {
  id: string;
  name: string;
  salary: number;
  insuranceQuarterly?: number;
}

export interface CustomChargeItem {
  id: string;
  name: string;
  amount: number;
  period: 'monthly' | 'quarterly' | 'annual';
}

export interface ClinicChargesData {
  year: number;
  rentMonthly: number;
  nurses: NurseSalaryItem[];
  insuranceQuarterly: number;
  electricity: { q1: number; q2: number; q3: number; q4: number };
  water: { q1: number; q2: number; q3: number; q4: number };
  annualTaxes: number;
  doctorInsuranceAnnual: number;
  customCharges: CustomChargeItem[];
  totalAnnual?: number;
}

export const DEFAULT_CHARGES: Omit<ClinicChargesData, 'year'> = {
  rentMonthly: 0,
  nurses: [{ id: '1', name: 'Infirmière principale', salary: 0, insuranceQuarterly: 0 }],
  insuranceQuarterly: 0,
  electricity: { q1: 0, q2: 0, q3: 0, q4: 0 },
  water: { q1: 0, q2: 0, q3: 0, q4: 0 },
  annualTaxes: 0,
  doctorInsuranceAnnual: 0,
  customCharges: []
};

export const CHARGE_AR_MAP: Record<string, string> = {
  "Loyer du cabinet dentaire": "إيجار عيادة الأسنان",
  "Loyer mensuel du cabinet dentaire": "الإيجار الشهري لعيادة الأسنان",
  "Loyer mensuel du cabinet": "الإيجار الشهري للعيادة",
  "Loyer": "الإيجار",
  "Salaire assistante dentaire (Infirmière)": "راتب مساعدة طبيب الأسنان (ممرضة)",
  "Salaire assistante dentaire": "راتب مساعدة طبيب الأسنان (ممرضة)",
  "Salaire": "الراتب",
  "Déclaration & Impôts": "التصريح والضرائب",
  "Déclaration annuelle des impôts": "التصريح السنوي للضرائب",
  "Impôts": "الضرائب",
  "Cotisation assurance médecin (CASNOS)": "اشتراك تأمين الطبيب (CASNOS - سنوي)",
  "Cotisation assurance assistante (CNAS)": "اشتراك تأمين مساعدة الطبيب (CNAS - كل 3 أشهر)",
  "Cotisation assurance infirmière (CNAS)": "اشتراك تأمين الممرضة (CNAS - كل 3 أشهر)",
  "Cotisation assurance (CNAS / CASNOS)": "اشتراكات التأمين (CNAS / CASNOS)",
  "Cotisation sécurité sociale CNAS": "اشتراك الضمان الاجتماعي CNAS",
  "Cotisation assurance médecin CASNOS": "اشتراك تأمين الطبيب CASNOS",
  "Facture Électricité": "فاتورة الكهرباء",
  "Facture Eau": "فاتورة الماء",
  "Abonnement Internet Fibre & Téléphonie": "اشتراك الإنترنت ألياف بصرية وهاتف",
  "Collecte & Traitement déchets médicaux DASRI": "جمع ومعالجة النفايات الطبية DASRI",
  "Collecte & Traitement déchets DASRI": "جمع ومعالجة النفايات الطبية DASRI",
  "Entretien & Maintenance compresseur": "صيانة الضاغط والمعدات"
};

export const CHARGE_EN_MAP: Record<string, string> = {
  "Loyer du cabinet dentaire": "Dental clinic rent",
  "Loyer mensuel du cabinet dentaire": "Monthly dental clinic rent",
  "Loyer mensuel du cabinet": "Monthly clinic rent",
  "Loyer": "Rent",
  "Salaire assistante dentaire (Infirmière)": "Dental assistant salary (Nurse)",
  "Salaire assistante dentaire": "Dental assistant salary (Nurse)",
  "Salaire": "Salary",
  "Déclaration & Impôts": "Tax & Declarations",
  "Déclaration annuelle des impôts": "Annual tax return",
  "Impôts": "Taxes",
  "Cotisation assurance médecin (CASNOS)": "Doctor insurance contribution (CASNOS)",
  "Cotisation assurance assistante (CNAS)": "Assistant insurance contribution (CNAS)",
  "Cotisation assurance infirmière (CNAS)": "Nurse insurance contribution (CNAS)",
  "Cotisation assurance (CNAS / CASNOS)": "Insurance contribution (CNAS / CASNOS)",
  "Cotisation sécurité sociale CNAS": "CNAS social security contribution",
  "Cotisation assurance médecin CASNOS": "CASNOS doctor insurance contribution",
  "Facture Électricité": "Electricity bill",
  "Facture Eau": "Water bill",
  "Abonnement Internet Fibre & Téléphonie": "Internet & phone subscription",
  "Collecte & Traitement déchets médicaux DASRI": "Medical waste collection (DASRI)",
  "Collecte & Traitement déchets DASRI": "Medical waste collection (DASRI)",
  "Entretien & Maintenance compresseur": "Compressor & equipment maintenance"
};

export const CHARGE_FR_MAP: Record<string, string> = {
  "شهري": "Charge mensuelle",
  "سنوي": "Charge annuelle",
  "فصلي": "Charge trimestrielle",
  "شرهري": "Charge mensuelle",
  "شهريا": "Charge mensuelle",
  "سنويا": "Charge annuelle",
  "فصليا": "Charge trimestrielle",
  "مصروف شهري": "Charge mensuelle",
  "مصروف سنوي": "Charge annuelle",
  "مصروف فصلي": "Charge trimestrielle",
  "مصاريف شهرية": "Charge mensuelle",
  "مصاريف سنوية": "Charge annuelle",
  "مصاريف فصلية": "Charge trimestrielle",
  "إيجار عيادة الأسنان": "Loyer du cabinet dentaire",
  "الإيجار الشهري لعيادة الأسنان": "Loyer du cabinet dentaire",
  "الإيجار الشهري للعيادة": "Loyer du cabinet dentaire",
  "الإيجار": "Loyer du cabinet dentaire",
  "كراء العيادة": "Loyer du cabinet dentaire",
  "راتب مساعدة طبيب الأسنان (ممرضة)": "Salaire assistante dentaire (Infirmière)",
  "راتب المساعدة (ممرضة)": "Salaire assistante dentaire (Infirmière)",
  "الراتب": "Salaire assistante dentaire (Infirmière)",
  "التصريح والضرائب": "Déclaration & Impôts",
  "التصريح السنوي للضرائب": "Déclaration & Impôts",
  "الضرائب": "Déclaration & Impôts",
  "تأمين الطبيب (CASNOS)": "Cotisation assurance médecin (CASNOS)",
  "اشتراك تأمين الطبيب (CASNOS - سنوي)": "Cotisation assurance médecin (CASNOS)",
  "اشتراك تأمين الطبيب CASNOS": "Cotisation assurance médecin (CASNOS)",
  "تأمين المساعدة (CNAS)": "Cotisation assurance assistante (CNAS)",
  "اشتراك تأمين مساعدة الطبيب (CNAS - كل 3 أشهر)": "Cotisation assurance assistante (CNAS)",
  "اشتراك تأمين الممرضة (CNAS - كل 3 أشهر)": "Cotisation assurance assistante (CNAS)",
  "فواتير الكهرباء": "Facture Électricité",
  "فاتورة الكهرباء": "Facture Électricité",
  "فواتير الماء": "Facture Eau",
  "فاتورة الماء": "Facture Eau",
  "الهاتف والانترنت": "Abonnement Internet Fibre & Téléphonie",
  "اشتراك الإنترنت ألياف بصرية وهاتف": "Abonnement Internet Fibre & Téléphonie",
  "النفايات الطبية (DASRI)": "Collecte & Traitement déchets médicaux DASRI",
  "جمع ومعالجة النفايات الطبية DASRI": "Collecte & Traitement déchets médicaux DASRI",
  "صيانة الضاغط والمعدات": "Entretien & Maintenance compresseur"
};

export const getDisplayChargeLabel = (rawLabel: string, langOrIsArabic: boolean | 'fr' | 'ar' | 'en'): string => {
  if (!rawLabel) return '';
  const sanitized = sanitizeChargeLabel(rawLabel).trim();
  const rawTrimmed = rawLabel.trim();

  if (langOrIsArabic === true || langOrIsArabic === 'ar') {
    return CHARGE_AR_MAP[sanitized] || CHARGE_AR_MAP[rawTrimmed] || CHARGE_AR_MAP[rawLabel] || sanitized;
  }
  if (langOrIsArabic === 'en') {
    return CHARGE_EN_MAP[sanitized] || CHARGE_EN_MAP[rawTrimmed] || CHARGE_EN_MAP[rawLabel] || CHARGE_FR_MAP[sanitized] || CHARGE_FR_MAP[rawTrimmed] || sanitized;
  }

  // En Français (par défaut)
  if (CHARGE_FR_MAP[sanitized]) return CHARGE_FR_MAP[sanitized];
  if (CHARGE_FR_MAP[rawTrimmed]) return CHARGE_FR_MAP[rawTrimmed];
  if (CHARGE_FR_MAP[rawLabel]) return CHARGE_FR_MAP[rawLabel];

  // Détection souple des mots clés arabes pour les charges personnalisées
  const cleanAr = rawTrimmed.replace(/[\u064B-\u065F]/g, '');
  if (cleanAr === 'شهري' || cleanAr === 'شرهري' || cleanAr === 'شهريا') return 'Charge mensuelle';
  if (cleanAr === 'سنوي' || cleanAr === 'سنويا') return 'Charge annuelle';
  if (cleanAr === 'فصلي' || cleanAr === 'فصليا') return 'Charge trimestrielle';
  if (cleanAr.includes('شهري') || cleanAr.includes('شرهري')) return 'Charge mensuelle';
  if (cleanAr.includes('سنوي')) return 'Charge annuelle';
  if (cleanAr.includes('فصلي')) return 'Charge trimestrielle';

  return sanitized;
};

export const I18N_CHARGES = {
  fr: {
    tabConsommables: "Consommables",
    tabCharges: "Charges",
    save: "Enregistrer",
    saved: "Enregistré",
    printCharges: "Imprimer le bilan des charges",
    close: "Fermer",
    currency: "DA",
    cumulativeTotal: "Total cumulé :",
    thisMonth: "Ce mois-ci",
    thisYear: (y: number) => `Année ${y}`,
    allHistory: "Tout l'historique",
    btnNewCharge: "Nouvelle charge",
    colDate: "DATE",
    colItem: "ARTICLE / DÉSIGNATION",
    colSupplier: "FOURNISSEUR / ORGANISME",
    colPrice: "MONTANT",
    colActions: "ACTIONS",
    emptyState: "Aucune charge enregistrée pour cette période.",
    emptyStateSub: "Cliquez sur « + Nouvelle charge » pour ajouter une dépense de fonctionnement.",
    addModalTitle: "Enregistrer une nouvelle charge du cabinet",
    editModalTitle: "Modifier la charge",
    dateLabel: "Date de la charge",
    itemLabel: "Intitulé / Désignation de la charge",
    itemPlaceholder: "Ex: Loyer mensuel, Facture Électricité, Salaire assistante...",
    supplierLabel: "Fournisseur / Organisme",
    supplierPlaceholder: "Ex: Propriétaire, CNAS, CASNOS, Direction des Impôts...",
    categoryLabel: "Catégorie de charge",
    amountLabel: "Montant total (DA)",
    amountPlaceholder: "Montant en Dinars algériens",
    notesLabel: "Remarques (optionnel)",
    notesPlaceholder: "Numéro de chèque, reçu, période concernée...",
    btnAdd: "Ajouter cette charge",
    btnUpdate: "Valider les modifications",
    cancel: "Annuler",
    toastAdded: "Charge enregistrée avec succès !",
    toastUpdated: "Charge mise à jour avec succès !",
    toastDeleted: "Charge supprimée.",
    quickSuggestions: "Suggestions rapides :",
    dayLabel: "Jour :",
    monthLabel: "Mois :",
    yearLabel: "Année :",
    yearPrefix: "Année",
    chooseYear: "Choisir une année",
    fixedChargesBadge: "7 charges fixes permanentes",
    addedChargesSuffix: "charge(s) ajoutée(s)",
    editTooltip: "Modifier la charge",
    deleteTooltip: "Supprimer la charge",
    title: "Charges du cabinet",
    categories: "Catégories",
    catSynthese: "Moyen des charges",
    catImmobilierFiscal: "Loyer impot casnos",
    catPersonnel: "Personnel et couverture",
    catEnergieEau: "Électricité et eau",
    catHygiene: "Déchets médicaux",
    catTelecom: "Télécommunication",
    catAutres: "Autres charges",
    dailyExpenses: "Charges par jour",
    badgeDaily: "Journalier",
    workingDaysLabel: "Jours ouvrables (hors vendredi) :",
    daysCount: (days: number) => `~${days} jours`,
    monthlyExpenses: "Charges par mois",
    badgeMonthly: "Mensuel",
    referencePeriod: "Période de référence :",
    monthsRef: (y: number) => `12 mois (${y})`,
    yearlyExpenses: (y: number) => `Charges de l'année ${y}`,
    badgeYearly: "Annuel",
    fiscalYearLabel: "Exercice fiscal du cabinet :",
    fiscalYearVal: (y: number) => `Année ${y}`,
    rentDentalClinic: "Loyer du cabinet dentaire",
    taxesLabel: "Déclaration & Impôts",
    casnosLabel: "Assurance Médecin (CASNOS)",
    daPerMonth: "DA / mois",
    daPerYear: "DA / an",
    totalAnnual12m: "Total annuel (12 mois) :",
    monthlyAverage: "Moyenne mensuelle :",
    casnosContribution: "Cotisation CASNOS :",
    assistantSalary: "Salaire Assistante (Infirmière)",
    assistantCnas: "Assurance Assistante (CNAS)",
    addAssistant: "Ajouter une assistante",
    deleteAssistant: "Supprimer cette assistante",
    totalAnnualSalary: "Total annuel (12 mois) :",
    badgeQuarterly: "Trimestriel",
    totalAnnualCnas: "Total annuel CNAS :",
    waterBill: "Factures Eau",
    totalAnnualWater: "Total annuel Eau :",
    electricityBill: "Factures Électricité",
    totalAnnualElectricity: "Total annuel Électricité :",
    medicalWaste: "Déchets Médicaux (DASRI)",
    badgeAnnualContract: "Annuel / Contrat",
    totalAnnualDasri: "Total annuel DASRI :",
    telecomLabel: "Téléphone & Internet",
    totalAnnualTelecom: "Total annuel (12 mois) :",
    otherExpensesTitle: "Autres charges du cabinet",
    periodicityLabel: "Périodicité",
    optMonthly: "Mensuel (12 mois)",
    optQuarterly: "Trimestriel (4 trimestres)",
    optAnnual: "Annuel (1 fois par an)",
    monthlyAmountLabel: "Montant mensuel (DA) :",
    quarterlyAmountLabel: "Montants par trimestre (DA) :",
    annualAmountLabel: "Montant annuel unique (DA) :",
    totalAnnualCalculated: "Total annuel calculé :",
    suffixMonth: "DA / mois",
    suffixYear: "DA / an",
    trimestre1: "1er Trimestre (T1)",
    trimestre2: "2ème Trimestre (T2)",
    trimestre3: "3ème Trimestre (T3)",
    trimestre4: "4ème Trimestre (T4)"
  },
  ar: {
    tabConsommables: "المستهلكات",
    tabCharges: "المصاريف",
    save: "حفظ",
    saved: "تم الحفظ",
    printCharges: "طباعة تقرير المصاريف",
    close: "إغلاق",
    currency: "دج",
    cumulativeTotal: "المجموع التراكمي :",
    thisMonth: "هذا الشهر",
    thisYear: (y: number) => `سنة ${y}`,
    allHistory: "كل السجل",
    btnNewCharge: "مصروف جديد",
    colDate: "التاريخ",
    colItem: "البند / البيان",
    colSupplier: "المورد / الهيئة",
    colPrice: "المبلغ",
    colActions: "الإجراءات",
    emptyState: "لا توجد مصاريف مسجلة لهذه الفترة.",
    emptyStateSub: "انقر على « + مصروف جديد » لإضافة مصاريف العيادة.",
    addModalTitle: "تسجيل مصروف جديد للعيادة",
    editModalTitle: "تعديل المصروف",
    dateLabel: "تاريخ المصروف",
    itemLabel: "اسم / بيان المصروف",
    itemPlaceholder: "مثال: كراء العيادة، فاتورة الكهرباء، راتب المساعدة...",
    supplierLabel: "المورد / الهيئة",
    supplierPlaceholder: "مثال: المؤجر، CNAS، الضرائب...",
    categoryLabel: "فئة المصروف",
    amountLabel: "المبلغ الإجمالي (دج)",
    amountPlaceholder: "المبلغ بالدينار الجزائري",
    notesLabel: "ملاحظات (اختياري)",
    notesPlaceholder: "رقم الشيك، الوصل، الفترة المعنية...",
    btnAdd: "إضافة هذا المصروف",
    btnUpdate: "تأكيد التعديلات",
    cancel: "إلغاء",
    toastAdded: "تم تسجيل المصروف بنجاح !",
    toastUpdated: "تم تحديث المصروف بنجاح !",
    toastDeleted: "تم حذف المصروف.",
    quickSuggestions: "اقتراحات سريعة :",
    dayLabel: "اليوم :",
    monthLabel: "الشهر :",
    yearLabel: "السنة :",
    yearPrefix: "سنة",
    chooseYear: "اختر سنة",
    fixedChargesBadge: "7 مصاريف قارة ودائمة",
    addedChargesSuffix: "مصاريف إضافية",
    editTooltip: "تعديل المصروف",
    deleteTooltip: "حذف المصروف",
    title: "مصاريف العيادة",
    categories: "الفئات",
    catSynthese: "متوسط المصاريف",
    catImmobilierFiscal: "الكراء والضرائب والضمان",
    catPersonnel: "الموظفون والتأمين",
    catEnergieEau: "الكهرباء والماء",
    catHygiene: "النفايات الطبية",
    catTelecom: "الاتصالات والانترنت",
    catAutres: "مصاريف أخرى",
    dailyExpenses: "المصاريف باليوم",
    badgeDaily: "يومي",
    workingDaysLabel: "أيام العمل (باستثناء الجمعة) :",
    daysCount: (days: number) => `~${days} يوم`,
    monthlyExpenses: "المصاريف بالشهر",
    badgeMonthly: "شهري",
    referencePeriod: "الفترة المرجعية :",
    monthsRef: (y: number) => `12 شهر (${y})`,
    yearlyExpenses: (y: number) => `مصاريف سنة ${y}`,
    badgeYearly: "سنوي",
    fiscalYearLabel: "السنة المالية للعيادة :",
    fiscalYearVal: (y: number) => `سنة ${y}`,
    rentDentalClinic: "إيجار عيادة الأسنان",
    taxesLabel: "التصريح والضرائب",
    casnosLabel: "تأمين الطبيب (CASNOS)",
    daPerMonth: "دج / شهر",
    daPerYear: "دج / سنة",
    totalAnnual12m: "المجموع السنوي (12 شهر) :",
    monthlyAverage: "المعدل الشهري :",
    casnosContribution: "اشتراك CASNOS :",
    assistantSalary: "راتب المساعدة (ممرضة)",
    assistantCnas: "تأمين المساعدة (CNAS)",
    addAssistant: "إضافة مساعدة",
    deleteAssistant: "حذف هذه المساعدة",
    totalAnnualSalary: "المجموع السنوي (12 شهر) :",
    badgeQuarterly: "فصلي",
    totalAnnualCnas: "المجموع السنوي CNAS :",
    waterBill: "فواتير الماء",
    totalAnnualWater: "المجموع السنوي للماء :",
    electricityBill: "فواتير الكهرباء",
    totalAnnualElectricity: "المجموع السنوي للكهرباء :",
    medicalWaste: "النفايات الطبية (DASRI)",
    badgeAnnualContract: "سنوي / عقد",
    totalAnnualDasri: "المجموع السنوي DASRI :",
    telecomLabel: "الهاتف والانترنت",
    totalAnnualTelecom: "المجموع السنوي (12 شهر) :",
    otherExpensesTitle: "مصاريف أخرى للعيادة",
    periodicityLabel: "دورية الدفع",
    optMonthly: "شهري (12 شهر)",
    optQuarterly: "فصلي (4 فصول)",
    optAnnual: "سنوي (مرة في السنة)",
    monthlyAmountLabel: "المبلغ الشهري (دج) :",
    quarterlyAmountLabel: "المبالغ حسب الفصل (دج) :",
    annualAmountLabel: "المبلغ السنوي الإجمالي (دج) :",
    totalAnnualCalculated: "الإجمالي السنوي المحسوب :",
    suffixMonth: "دج / شهر",
    suffixYear: "دج / سنة",
    trimestre1: "الفصل الأول (ف1)",
    trimestre2: "الفصل الثاني (ف2)",
    trimestre3: "الفصل الثالث (ف3)",
    trimestre4: "الفصل الرابع (ف4)"
  },
  en: {
    tabConsommables: "Consumables",
    tabCharges: "Expenses",
    save: "Save",
    saved: "Saved",
    printCharges: "Print Expense Report",
    close: "Close",
    currency: "DA",
    cumulativeTotal: "Cumulative Total:",
    thisMonth: "This Month",
    thisYear: (y: number) => `Year ${y}`,
    allHistory: "All History",
    btnNewCharge: "New Expense",
    colDate: "DATE",
    colItem: "ITEM / DESIGNATION",
    colSupplier: "SUPPLIER / ORGANIZATION",
    colPrice: "AMOUNT",
    colActions: "ACTIONS",
    emptyState: "No expenses recorded for this period.",
    emptyStateSub: "Click on '+ New Expense' to add an operating expense.",
    addModalTitle: "Record a new clinic expense",
    editModalTitle: "Edit Expense",
    dateLabel: "Expense Date",
    itemLabel: "Title / Expense Designation",
    itemPlaceholder: "Ex: Monthly Rent, Electricity Bill, Assistant Salary...",
    supplierLabel: "Supplier / Organization",
    supplierPlaceholder: "Ex: Landlord, CNAS, CASNOS, Tax Office...",
    categoryLabel: "Expense Category",
    amountLabel: "Total Amount (DA)",
    amountPlaceholder: "Amount in Algerian Dinars",
    notesLabel: "Notes (optional)",
    notesPlaceholder: "Check number, receipt, period...",
    btnAdd: "Add this expense",
    btnUpdate: "Confirm Changes",
    cancel: "Cancel",
    toastAdded: "Expense recorded successfully!",
    toastUpdated: "Expense updated successfully!",
    toastDeleted: "Expense deleted.",
    quickSuggestions: "Quick suggestions:",
    dayLabel: "Day:",
    monthLabel: "Month:",
    yearLabel: "Year:",
    yearPrefix: "Year",
    chooseYear: "Choose a year",
    fixedChargesBadge: "7 permanent fixed expenses",
    addedChargesSuffix: "added expense(s)",
    editTooltip: "Edit expense",
    deleteTooltip: "Delete expense",
    title: "Clinic Expenses",
    categories: "Categories",
    catSynthese: "Average Expenses",
    catImmobilierFiscal: "Rent, Taxes & CASNOS",
    catPersonnel: "Staff & Coverage",
    catEnergieEau: "Electricity & Water",
    catHygiene: "Medical Waste",
    catTelecom: "Telecommunications",
    catAutres: "Other Expenses",
    dailyExpenses: "Expenses per day",
    badgeDaily: "Daily",
    workingDaysLabel: "Working days (excl. Friday):",
    daysCount: (days: number) => `~${days} days`,
    monthlyExpenses: "Expenses per month",
    badgeMonthly: "Monthly",
    referencePeriod: "Reference period:",
    monthsRef: (y: number) => `12 months (${y})`,
    yearlyExpenses: (y: number) => `Expenses of year ${y}`,
    badgeYearly: "Yearly",
    fiscalYearLabel: "Clinic fiscal year:",
    fiscalYearVal: (y: number) => `Year ${y}`,
    rentDentalClinic: "Dental Clinic Rent",
    taxesLabel: "Tax & Declarations",
    casnosLabel: "Doctor Insurance (CASNOS)",
    daPerMonth: "DA / month",
    daPerYear: "DA / year",
    totalAnnual12m: "Annual total (12 months):",
    monthlyAverage: "Monthly average:",
    casnosContribution: "CASNOS contribution:",
    assistantSalary: "Assistant Salary (Nurse)",
    assistantCnas: "Assistant Insurance (CNAS)",
    addAssistant: "Add an assistant",
    deleteAssistant: "Delete this assistant",
    totalAnnualSalary: "Annual total (12 months):",
    badgeQuarterly: "Quarterly",
    totalAnnualCnas: "Annual total CNAS:",
    waterBill: "Water Bill",
    totalAnnualWater: "Annual total Water:",
    electricityBill: "Electricity Bill",
    totalAnnualElectricity: "Annual total Electricity:",
    medicalWaste: "Medical Waste (DASRI)",
    badgeAnnualContract: "Annual / Contract",
    totalAnnualDasri: "Annual total DASRI:",
    telecomLabel: "Phone & Internet",
    totalAnnualTelecom: "Annual total (12 months):",
    otherExpensesTitle: "Other Clinic Expenses",
    periodicityLabel: "Periodicity",
    optMonthly: "Monthly (12 months)",
    optQuarterly: "Quarterly (4 quarters)",
    optAnnual: "Annual (once a year)",
    monthlyAmountLabel: "Monthly amount (DA):",
    quarterlyAmountLabel: "Amounts per quarter (DA):",
    annualAmountLabel: "Annual single amount (DA):",
    totalAnnualCalculated: "Calculated annual total:",
    suffixMonth: "DA / month",
    suffixYear: "DA / year",
    trimestre1: "1st Quarter (Q1)",
    trimestre2: "2nd Quarter (Q2)",
    trimestre3: "3rd Quarter (Q3)",
    trimestre4: "4th Quarter (Q4)"
  }
};

// Ordre de priorité strict pour les charges du cabinet
export const FIXED_CHARGES_ORDER: Record<string, number> = {
  'loyer': 1,
  'fixed-loyer': 1,
  'impots': 2,
  'fixed-impots': 2,
  'assurance_medecin': 3,
  'fixed-assurance-medecin': 3,
  'personnel': 4,
  'fixed-personnel': 4,
  'assurance_infirmiere': 5,
  'fixed-assurance-infirmiere': 5,
  'eau': 6,
  'fixed-eau': 6,
  'electricite': 7,
  'fixed-electricite': 7,
  'dechets': 8,
  'telecom': 9,
};

export interface ClinicChargesModalProps {
  isOpen: boolean;
  initialTab?: 'charges' | 'consommables';
  hideTabs?: boolean;
  onClose: () => void;
  onMinimize?: () => void;
  onShowToast?: (toast: { show: boolean; message: string }) => void;
  onExpenseAdded?: (expense: { id: string; label: string; amount: number; date: string }) => void;
  lang?: 'fr' | 'ar' | 'en';
  isSimulationActive?: boolean;
}

// Fonction pour générer les 7 charges fixes pour une année donnée
export const getFixedChargesForYear = (year: number): ClinicChargeItem[] => {
  return [
    {
      id: `fixed-loyer-${year}`,
      date: `${year}-01-01`,
      label: "Loyer du cabinet dentaire",
      category: "Loyer",
      supplier: "Propriétaire",
      amount: 0,
      monthlyAmount: 0,
      annualAmount: 0,
      isFixed: true,
      fixedKey: 'loyer',
      periodicity: 'annual'
    },
    {
      id: `fixed-impots-${year}`,
      date: `${year}-01-15`,
      label: "Déclaration & Impôts",
      category: "Impôts & Taxes",
      supplier: "Direction des Impôts",
      amount: 0,
      annualAmount: 0,
      isFixed: true,
      fixedKey: 'impots',
      periodicity: 'annual'
    },
    {
      id: `fixed-assurance-medecin-${year}`,
      date: `${year}-01-15`,
      label: "Cotisation assurance médecin (CASNOS)",
      category: "Assurances & CASNOS",
      supplier: "CASNOS",
      amount: 0,
      annualAmount: 0,
      isFixed: true,
      fixedKey: 'assurance_medecin',
      periodicity: 'annual',
      notes: "Paiement annuel (1 fois par an)"
    },
    {
      id: `fixed-personnel-${year}`,
      date: `${year}-01-01`,
      label: "Salaire assistante dentaire (Infirmière)",
      category: "Personnel",
      supplier: "Personnel du cabinet",
      amount: 0,
      monthlyAmount: 0,
      annualAmount: 0,
      isFixed: true,
      fixedKey: 'personnel',
      periodicity: 'monthly',
      assistants: [{ id: '1', name: 'Assistante principale', monthlySalary: 0 }]
    },
    {
      id: `fixed-assurance-infirmiere-${year}`,
      date: `${year}-01-15`,
      label: "Cotisation assurance assistante (CNAS)",
      category: "Assurances & CNAS",
      supplier: "CNAS",
      amount: 0,
      annualAmount: 0,
      isFixed: true,
      fixedKey: 'assurance_infirmiere',
      periodicity: 'quarterly',
      quarterlyAmounts: { q1: 0, q2: 0, q3: 0, q4: 0 },
      notes: "Paiement trimestriel (tous les 3 mois)"
    },
    {
      id: `fixed-eau-${year}`,
      date: `${year}-01-08`,
      label: "Facture Eau",
      category: "Énergie & Eau",
      supplier: "Service des Eaux",
      amount: 0,
      annualAmount: 0,
      isFixed: true,
      fixedKey: 'eau',
      periodicity: 'quarterly',
      quarterlyAmounts: { q1: 0, q2: 0, q3: 0, q4: 0 }
    },
    {
      id: `fixed-electricite-${year}`,
      date: `${year}-01-05`,
      label: "Facture Électricité",
      category: "Énergie & Eau",
      supplier: "Service Électricité",
      amount: 0,
      annualAmount: 0,
      isFixed: true,
      fixedKey: 'electricite',
      periodicity: 'quarterly',
      quarterlyAmounts: { q1: 0, q2: 0, q3: 0, q4: 0 }
    }
  ];
};

// Charges fictives générées uniquement lors de l'activation du mode simulation
export const getSimulationChargesForYear = (year: number): ClinicChargeItem[] => {
  return [
    {
      id: `sim-fixed-loyer-${year}`,
      date: `${year}-01-01`,
      label: "Loyer du cabinet dentaire",
      category: "Loyer",
      supplier: "Propriétaire",
      amount: 540000,
      monthlyAmount: 45000,
      annualAmount: 540000,
      isFixed: true,
      fixedKey: 'loyer',
      periodicity: 'annual'
    },
    {
      id: `sim-fixed-impots-${year}`,
      date: `${year}-01-15`,
      label: "Déclaration & Impôts",
      category: "Impôts & Taxes",
      supplier: "Direction des Impôts",
      amount: 30000,
      annualAmount: 30000,
      isFixed: true,
      fixedKey: 'impots',
      periodicity: 'annual'
    },
    {
      id: `sim-fixed-assurance-medecin-${year}`,
      date: `${year}-01-15`,
      label: "Cotisation assurance médecin (CASNOS)",
      category: "Assurances & CASNOS",
      supplier: "CASNOS",
      amount: 32000,
      annualAmount: 32000,
      isFixed: true,
      fixedKey: 'assurance_medecin',
      periodicity: 'annual',
      notes: "Paiement annuel (1 fois par an)"
    },
    {
      id: `sim-fixed-personnel-${year}`,
      date: `${year}-01-01`,
      label: "Salaire assistante dentaire (Infirmière)",
      category: "Personnel",
      supplier: "Personnel du cabinet",
      amount: 264000,
      monthlyAmount: 22000,
      annualAmount: 264000,
      isFixed: true,
      fixedKey: 'personnel',
      periodicity: 'monthly',
      assistants: [{ id: '1', name: 'Assistante principale', monthlySalary: 22000 }]
    },
    {
      id: `sim-fixed-assurance-infirmiere-${year}`,
      date: `${year}-01-15`,
      label: "Cotisation assurance assistante (CNAS)",
      category: "Assurances & CNAS",
      supplier: "CNAS",
      amount: 0,
      annualAmount: 0,
      isFixed: true,
      fixedKey: 'assurance_infirmiere',
      periodicity: 'quarterly',
      quarterlyAmounts: { q1: 0, q2: 0, q3: 0, q4: 0 },
      notes: "Paiement trimestriel (tous les 3 mois)"
    },
    {
      id: `sim-fixed-eau-${year}`,
      date: `${year}-01-08`,
      label: "Facture Eau",
      category: "Énergie & Eau",
      supplier: "Service des Eaux",
      amount: 4200,
      annualAmount: 4200,
      isFixed: true,
      fixedKey: 'eau',
      periodicity: 'quarterly',
      quarterlyAmounts: { q1: 1050, q2: 1050, q3: 1050, q4: 1050 }
    },
    {
      id: `sim-fixed-electricite-${year}`,
      date: `${year}-01-05`,
      label: "Facture Électricité",
      category: "Énergie & Eau",
      supplier: "Service Électricité",
      amount: 18500,
      annualAmount: 18500,
      isFixed: true,
      fixedKey: 'electricite',
      periodicity: 'quarterly',
      quarterlyAmounts: { q1: 4625, q2: 4625, q3: 4625, q4: 4625 }
    },
    {
      id: `sim-ch-custom-2-${year}`,
      date: `${year}-01-25`,
      label: "Collecte & Traitement déchets médicaux DASRI",
      category: "Autres charges",
      amount: 0,
      annualAmount: 0,
      isFixed: false,
      fixedKey: 'dechets',
      periodicity: 'annual'
    },
    {
      id: `sim-ch-custom-1-${year}`,
      date: `${year}-01-20`,
      label: "Abonnement Internet Fibre & Téléphonie",
      category: "Autres charges",
      amount: 0,
      annualAmount: 0,
      isFixed: false,
      fixedKey: 'telecom',
      periodicity: 'monthly'
    }
  ];
};

// Fonction pour initialiser et maintenir les charges découpées par année indépendante
export const getFixedAndCustomCharges = (currentYear: number, currentMonth: number, isSimulation = false): ClinicChargeItem[] => {
  const pMonth = String(currentMonth).padStart(2, '0');

  if (isSimulation) {
    try {
      const savedSim = localStorage.getItem('clinic_charges_simulation_v1');
      if (savedSim) {
        const parsed = JSON.parse(savedSim);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const hasCurrentYear = parsed.some(it => it.date && it.date.startsWith(`${currentYear}`));
          if (hasCurrentYear) return parsed.map(normalizeChargeItem);
          return [...parsed.map(normalizeChargeItem), ...getSimulationChargesForYear(currentYear)];
        }
      }
    } catch (e) {
      console.error('Erreur chargement charges simulation:', e);
    }
    return getSimulationChargesForYear(currentYear);
  }

  try {
    const isCustomized = localStorage.getItem('clinic_charges_doctor_customized') === 'true';
    if (isCustomized) {
      const saved = localStorage.getItem('clinic_charges_table_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map(normalizeChargeItem);
        }
      }
    }
  } catch (e) {
    console.error('Erreur chargement charges fixes:', e);
  }

  // Initialisation par défaut : 7 fixes + DASRI + Téléphone & Internet
  return [
    ...getFixedChargesForYear(currentYear),
    {
      id: `ch-custom-2-${currentYear}`,
      date: `${currentYear}-${pMonth}-25`,
      label: "Collecte & Traitement déchets médicaux DASRI",
      category: "Autres charges",
      amount: 0,
      annualAmount: 0,
      isFixed: false,
      fixedKey: 'dechets',
      periodicity: 'annual'
    },
    {
      id: `ch-custom-1-${currentYear}`,
      date: `${currentYear}-${pMonth}-20`,
      label: "Abonnement Internet Fibre & Téléphonie",
      category: "Autres charges",
      amount: 0,
      annualAmount: 0,
      isFixed: false,
      fixedKey: 'telecom',
      periodicity: 'monthly'
    }
  ];
};



interface FormattedPriceInputProps {
  value: number | string | undefined;
  onChange: (val: string) => void;
  suffix?: string;
  suffixColorClass?: string;
  borderColorClass?: string;
  isCompact?: boolean;
  isLarge?: boolean;
  placeholder?: string;
  autoFocus?: boolean;
  isRtl?: boolean;
}

const FormattedPriceInput: React.FC<FormattedPriceInputProps> = ({
  value,
  onChange,
  suffix = 'DA',
  suffixColorClass = 'text-slate-500',
  borderColorClass = 'border-[#CEDBE8] focus-within:border-teal-600 focus-within:ring-teal-500/15',
  isCompact = false,
  isLarge = false,
  placeholder = '0',
  autoFocus = false,
  isRtl = false,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const isArabic = isRtl || Boolean(suffix && /[\u0600-\u06FF]/.test(suffix));

  // Calcule la valeur affichée avec séparateurs de milliers (espaces)
  const displayValue = useMemo(() => {
    if (value === undefined || value === null || value === '') return '';
    const clean = String(value).replace(/\s+/g, '').replace(/[^\d]/g, '');
    if (!clean) return '';
    const num = parseInt(clean, 10);
    return isNaN(num) ? '' : num.toLocaleString('fr-FR');
  }, [value]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const raw = input.value;
    const selectionEnd = input.selectionEnd ?? raw.length;
    const distanceToRight = raw.length - selectionEnd;

    // Conserver uniquement les chiffres
    const cleanDigits = raw.replace(/\s+/g, '').replace(/[^\d]/g, '');

    if (cleanDigits === '') {
      onChange('');
      return;
    }

    const num = parseInt(cleanDigits, 10);
    if (isNaN(num)) {
      onChange('');
      return;
    }

    const formatted = num.toLocaleString('fr-FR');
    onChange(cleanDigits);

    // Maintient la position du curseur stable par rapport à la droite
    requestAnimationFrame(() => {
      if (inputRef.current) {
        const newPos = Math.max(0, formatted.length - distanceToRight);
        inputRef.current.setSelectionRange(newPos, newPos);
      }
    });
  };

  const dynamicWidth = useMemo(() => {
    const chars = Math.max(displayValue ? displayValue.length : 1, 1);
    return `${chars + 0.8}ch`;
  }, [displayValue]);

  // En mode arabe (RTL), l'ordre de lecture de droite à gauche affiche le nombre en premier (à droite) et l'unité (دج / شهر) en second (à gauche).
  // Le nombre et ses centimes (.00) sont toujours groupés en bloc LTR : [ 22 000 ][ .00 ]
  if (isArabic) {
    return (
      <div
        dir="rtl"
        onClick={() => inputRef.current?.focus()}
        className={`relative flex flex-row items-center ${isCompact ? 'justify-between' : (isLarge ? 'justify-between' : 'justify-between')} gap-2 bg-[#F3F7FB] hover:bg-[#EBF2F8] focus-within:bg-white border transition-all duration-150 cursor-text focus-within:ring-3 ${borderColorClass} ${
          isCompact
            ? 'px-2.5 py-2 rounded-lg'
            : isLarge
              ? 'px-4 sm:px-5 py-3 sm:py-3.5 rounded-xl'
              : 'px-3.5 py-2.5 rounded-xl'
        }`}
      >
        <div dir="ltr" className={`inline-flex items-baseline ${isLarge ? 'flex-1 min-w-0 justify-start' : 'shrink-0'}`}>
          <input
            ref={inputRef}
            type="text"
            dir="ltr"
            inputMode="numeric"
            value={displayValue}
            onChange={handleChange}
            onFocus={(e) => {
              if (e.target.value === '0') e.target.select();
            }}
            placeholder={placeholder}
            autoFocus={autoFocus}
            style={isLarge ? undefined : { width: dynamicWidth, minWidth: '2.5ch', maxWidth: '100%' }}
            className={`${isLarge ? 'w-full text-left' : 'text-right'} font-mono tabular-nums font-bold text-slate-900 bg-transparent outline-none placeholder:text-slate-400 ${
              isCompact
                ? 'text-sm'
                : isLarge
                  ? 'text-2xl sm:text-3xl'
                  : 'text-base sm:text-lg'
            }`}
          />
          <span className={`font-mono tabular-nums font-semibold text-slate-400 select-none pointer-events-none self-baseline ${isLarge ? 'text-base sm:text-lg' : 'text-[0.72em]'}`}>
            .00
          </span>
        </div>

        {suffix && (
          <span
            dir="rtl"
            className={`font-sans font-semibold select-none pointer-events-none shrink-0 ${
              isCompact
                ? 'text-[11px]'
                : isLarge
                  ? 'text-sm px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-600'
                  : 'text-xs'
            } ${suffixColorClass}`}
          >
            {suffix}
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      dir="ltr"
      onClick={() => inputRef.current?.focus()}
      className={`relative flex flex-row items-center ${isLarge ? 'justify-between gap-3' : 'justify-between gap-2'} bg-[#F3F7FB] hover:bg-[#EBF2F8] focus-within:bg-white border transition-all duration-150 cursor-text focus-within:ring-3 ${borderColorClass} ${
        isCompact
          ? 'px-2.5 py-2 rounded-lg'
          : isLarge
            ? 'px-4 sm:px-5 py-3 sm:py-3.5 rounded-xl'
            : 'px-3.5 py-2.5 rounded-xl'
      }`}
    >
      <div className={`inline-flex items-baseline ${isLarge ? 'flex-1 min-w-0 justify-end' : 'flex-1 min-w-0 justify-end'}`}>
        <input
          ref={inputRef}
          type="text"
          dir="ltr"
          inputMode="numeric"
          value={displayValue}
          onChange={handleChange}
          onFocus={(e) => {
            if (e.target.value === '0') e.target.select();
          }}
          placeholder={placeholder}
          autoFocus={autoFocus}
          style={isLarge || isCompact ? undefined : { width: dynamicWidth, minWidth: '2.5ch', maxWidth: '100%' }}
          className={`text-right font-mono tabular-nums font-bold text-slate-900 bg-transparent outline-none placeholder:text-slate-400 ${
            isCompact
              ? 'w-full min-w-0 text-sm'
              : isLarge
                ? 'flex-1 min-w-0 w-full text-2xl sm:text-3xl'
                : 'text-base sm:text-lg'
          }`}
        />

        <span dir="ltr" className={`font-mono tabular-nums font-semibold text-slate-400 select-none pointer-events-none shrink-0 self-baseline ${isLarge ? 'text-base sm:text-lg' : 'text-[0.72em]'}`}>
          .00
        </span>
      </div>

      {suffix && (
        <span
          dir="ltr"
          className={`font-sans font-semibold select-none pointer-events-none shrink-0 ${
            isCompact
              ? 'text-[11px]'
              : isLarge
                ? 'text-sm px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-600'
                : 'text-xs'
          } ${suffixColorClass}`}
        >
          {suffix}
        </span>
      )}
    </div>
  );
};

interface PriceDisplayBadgeProps {
  amount: number;
  suffix?: string;
  className?: string;
  isRtl?: boolean;
}

const PriceDisplayBadge: React.FC<PriceDisplayBadgeProps> = ({
  amount,
  suffix = 'DA',
  className = 'text-sm text-slate-800',
  isRtl = false,
}) => {
  const isArabic = isRtl || Boolean(suffix && /[\u0600-\u06FF]/.test(suffix));

  if (isArabic) {
    return (
      <div dir="rtl" className={`font-mono tabular-nums font-bold inline-flex items-baseline gap-1.5 select-none ${className}`}>
        <span dir="ltr" className="inline-flex items-baseline">
          <span>{(amount || 0).toLocaleString('fr-FR')}</span>
          <span className="text-[0.75em] font-semibold opacity-60 select-none">.00</span>
        </span>
        {suffix && <span className="text-[0.82em] font-semibold opacity-75">{suffix}</span>}
      </div>
    );
  }

  return (
    <div dir="ltr" className={`font-mono tabular-nums font-bold inline-flex items-baseline gap-1.5 select-none ${className}`}>
      <span className="inline-flex items-baseline">
        <span>{(amount || 0).toLocaleString('fr-FR')}</span>
        <span className="text-[0.75em] font-semibold opacity-60 select-none">.00</span>
      </span>
      {suffix && <span className="text-[0.82em] font-semibold opacity-75">{suffix}</span>}
    </div>
  );
};

interface TablePriceCellInputProps {
  value: number | undefined;
  onChange: (cleanDigits: string) => void;
  ariaLabel: string;
  textColorClass?: string;
  focusRingClass?: string;
  placeholder?: string;
  align?: 'right' | 'center' | 'left';
  suffix?: string;
  prefixLabel?: string;
  isCurrentHighlight?: boolean;
  borderless?: boolean;
  isExplicitZero?: boolean;
}

const TablePriceCellInput: React.FC<TablePriceCellInputProps> = ({
  value,
  onChange,
  ariaLabel,
  textColorClass = 'text-slate-800',
  focusRingClass = 'focus-within:border-indigo-500 focus-within:ring-indigo-500/20',
  placeholder = '0',
  align = 'right',
  suffix,
  prefixLabel,
  isCurrentHighlight = false,
  borderless = false,
  isExplicitZero = false,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const numericVal = typeof value === 'number' && !isNaN(value) ? Math.round(value) : 0;
  const displayValue = numericVal > 0 ? numericVal.toLocaleString('fr-FR') : (isExplicitZero ? '0' : '');
  const hasVisibleValue = numericVal > 0 || isExplicitZero;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    const selectionEnd = e.target.selectionEnd ?? raw.length;
    const distanceToRight = raw.length - selectionEnd;
    const cleanDigits = raw.replace(/\s+/g, '').replace(/[^\d]/g, '');

    if (cleanDigits === '') {
      onChange('');
      return;
    }

    const num = parseInt(cleanDigits, 10);
    if (isNaN(num)) {
      onChange('');
      return;
    }

    const formatted = num.toLocaleString('fr-FR');
    onChange(cleanDigits);

    requestAnimationFrame(() => {
      if (inputRef.current) {
        const newPos = Math.max(0, formatted.length - distanceToRight);
        inputRef.current.setSelectionRange(newPos, newPos);
      }
    });
  };

  return (
    <div
      onClick={() => inputRef.current?.focus()}
      className={
        borderless
          ? `group flex items-center gap-1.5 w-full h-full px-2.5 py-2.5 transition-colors cursor-text bg-transparent hover:bg-white/30 focus-within:bg-white/85 focus-within:ring-2 focus-within:ring-inset focus-within:ring-[#0e7490]/50`
          : `group flex items-center gap-1.5 rounded-lg border px-2 py-1 transition-all cursor-text focus-within:bg-white focus-within:ring-2 ${
              isCurrentHighlight
                ? 'bg-white/80 border-cyan-400/70 hover:border-[#0e7490]'
                : 'bg-slate-50/75 border-slate-200/85 hover:border-slate-300 hover:bg-white'
            } ${focusRingClass}`
      }
    >
      {prefixLabel && (
        <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400 shrink-0 select-none pointer-events-none">
          {prefixLabel}
        </span>
      )}
      <input
        ref={inputRef}
        type="text"
        dir="ltr"
        inputMode="numeric"
        value={displayValue}
        onChange={handleChange}
        onFocus={(e) => e.target.select()}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className={`w-full min-w-[50px] bg-transparent outline-none font-mono tabular-nums text-[12px] font-bold ${
          align === 'center' ? 'text-center' : align === 'left' ? 'text-left' : 'text-right'
        } ${hasVisibleValue ? textColorClass : borderless ? 'text-slate-500' : 'text-slate-400'} ${
          borderless ? 'placeholder:text-slate-400/70' : 'placeholder:text-slate-300'
        } placeholder:font-medium`}
      />
      {suffix && (
        <span className="text-[10px] font-semibold text-slate-400 shrink-0 select-none pointer-events-none">
          {suffix}
        </span>
      )}
    </div>
  );
};

export const ClinicChargesModal: React.FC<ClinicChargesModalProps> = ({
  isOpen,
  onClose,
  onShowToast,
  onExpenseAdded,
  lang = 'fr',
  isSimulationActive
}) => {
  const activeCurrency = useCurrency(lang);
  const { receptionSettings } = useSettings();
  const appTheme = APP_THEME_PALETTES[normalizeAppColorTheme(receptionSettings?.interfaceConfig?.doctor?.appColorTheme)];
  const ui = useMemo(() => getTranslation(lang).sharedUi, [lang]);
  const baseT = lang === 'ar' ? I18N_CHARGES.ar : (lang === 'en' ? (I18N_CHARGES.en || I18N_CHARGES.fr) : I18N_CHARGES.fr);
  const t = useMemo(() => {
    const swap = (s: string) => s.replace(/\bDA\b|دج/g, activeCurrency);
    return {
      ...baseT,
      currency: activeCurrency,
      amountLabel: swap(baseT.amountLabel),
      daPerMonth: swap(baseT.daPerMonth),
      daPerYear: swap(baseT.daPerYear),
      monthlyAmountLabel: swap(baseT.monthlyAmountLabel),
      quarterlyAmountLabel: swap(baseT.quarterlyAmountLabel),
      annualAmountLabel: swap(baseT.annualAmountLabel),
      suffixMonth: swap(baseT.suffixMonth),
      suffixYear: swap(baseT.suffixYear),
    };
  }, [baseT, activeCurrency]);
  const isRtl = lang === 'ar';

  const today = new Date();
  const currentYear = today.getFullYear();
  const currentMonth = today.getMonth() + 1;
  const todayStr = today.toISOString().split('T')[0];

  const [internalSimActive, setInternalSimActive] = useState<boolean>(() => {
    return isClinicSimulationActiveForCharges();
  });

  const isSim = isSimulationActive !== undefined ? isSimulationActive : internalSimActive;

  // Notification subtile "Enregistré"
  const [showSavedIndicator, setShowSavedIndicator] = useState<boolean>(false);
  const saveTimeoutRef = useRef<any>(null);

  const triggerSavedFeedback = () => {
    setShowSavedIndicator(true);
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(() => {
      setShowSavedIndicator(false);
    }, 2000);
  };

  useEffect(() => {
    const handleSimToggle = () => {
      setInternalSimActive(isClinicSimulationActiveForCharges());
    };
    window.addEventListener("clinic-simulation-toggled", handleSimToggle);
    window.addEventListener("storage", handleSimToggle);
    return () => {
      window.removeEventListener("clinic-simulation-toggled", handleSimToggle);
      window.removeEventListener("storage", handleSimToggle);
    };
  }, []);

  const [items, setItems] = useState<ClinicChargeItem[]>(() => {
    const activeSim = isSimulationActive !== undefined ? isSimulationActive : isClinicSimulationActiveForCharges();
    return getFixedAndCustomCharges(currentYear, currentMonth, activeSim);
  });

  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [isYearDropdownOpen, setIsYearDropdownOpen] = useState<boolean>(false);
  const yearDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isYearDropdownOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (yearDropdownRef.current && !yearDropdownRef.current.contains(e.target as Node)) {
        setIsYearDropdownOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsYearDropdownOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isYearDropdownOpen]);

  const availableYears = useMemo(() => {
    const yearsSet = new Set<number>();
    for (let y = currentYear; y >= currentYear - 6; y--) {
      yearsSet.add(y);
    }
    items.forEach((it) => {
      if (it.date) {
        const yr = parseInt(it.date.substring(0, 4), 10);
        if (!isNaN(yr) && yr >= 2000 && yr <= currentYear + 5) {
          yearsSet.add(yr);
        }
      }
    });
    yearsSet.add(selectedYear);
    return Array.from(yearsSet).sort((a, b) => b - a);
  }, [items, currentYear, selectedYear]);

  useEffect(() => {
    setItems(getFixedAndCustomCharges(selectedYear, currentMonth, isSim));
  }, [isSim, selectedYear, currentMonth]);

  // Suivi des cellules explicitement remplies (y compris avec la valeur 0)
  const filledCellsStorageKey = isSim ? 'clinic_charges_filled_sim_v1' : 'clinic_charges_filled_v1';
  const [explicitlyFilledCells, setExplicitlyFilledCells] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem(filledCellsStorageKey);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      const saved = localStorage.getItem(filledCellsStorageKey);
      setExplicitlyFilledCells(saved ? JSON.parse(saved) : {});
    } catch {
      setExplicitlyFilledCells({});
    }
  }, [filledCellsStorageKey]);

  const markCellFilled = (cellKey: string, isFilled: boolean) => {
    setExplicitlyFilledCells((prev) => {
      if (Boolean(prev[cellKey]) === isFilled) return prev;
      const next = { ...prev };
      if (isFilled) {
        next[cellKey] = true;
      } else {
        delete next[cellKey];
      }
      try {
        localStorage.setItem(filledCellsStorageKey, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  // États du modal d'ajout / modification avancée
  const [date, setDate] = useState<string>(todayStr);
  const [label, setLabel] = useState<string>('');
  const [amount, setAmount] = useState<string>('');
  const [monthlyRent, setMonthlyRent] = useState<string>('');
  const [annualRent, setAnnualRent] = useState<string>('');
  const [applyAnnualMode, setApplyAnnualMode] = useState<boolean>(true);
  const [q1, setQ1] = useState<string>('');
  const [q2, setQ2] = useState<string>('');
  const [q3, setQ3] = useState<string>('');
  const [q4, setQ4] = useState<string>('');
  const [supplier, setSupplier] = useState<string>('');
  const [category, setCategory] = useState<string>('Autres charges');
  const [notes, setNotes] = useState<string>('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [periodicity, setPeriodicity] = useState<'monthly' | 'quarterly' | 'annual'>('monthly');
  const [assistants, setAssistants] = useState<Array<{ id: string; name: string; salary: string }>>([
    { id: '1', name: 'Assistante 1', salary: '' }
  ]);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  // S'assurer que les 9 charges standard existent toujours pour l'année sélectionnée
  useEffect(() => {
    setItems(prev => {
      const pMonth = String(currentMonth).padStart(2, '0');
      const standardList: ClinicChargeItem[] = isSim
        ? getSimulationChargesForYear(selectedYear)
        : [
            ...getFixedChargesForYear(selectedYear),
            {
              id: `ch-custom-2-${selectedYear}`,
              date: `${selectedYear}-${pMonth}-25`,
              label: "Collecte & Traitement déchets médicaux DASRI",
              category: "Autres charges",
              amount: 0,
              annualAmount: 0,
              isFixed: false,
              fixedKey: 'dechets',
              periodicity: 'annual'
            },
            {
              id: `ch-custom-1-${selectedYear}`,
              date: `${selectedYear}-${pMonth}-20`,
              label: "Abonnement Internet Fibre & Téléphonie",
              category: "Autres charges",
              amount: 0,
              annualAmount: 0,
              isFixed: false,
              fixedKey: 'telecom',
              periodicity: 'monthly'
            }
          ];

      const missing: ClinicChargeItem[] = [];

      standardList.forEach(std => {
        const exists = prev.some(it => {
          if (!it.date || !it.date.startsWith(`${selectedYear}`)) return false;
          if (it.id === std.id) return true;
          if (std.fixedKey && it.fixedKey === std.fixedKey) return true;
          const lwr = (it.label || '').toLowerCase();
          const stdLwr = (std.label || '').toLowerCase();
          if (std.fixedKey === 'dechets' && (lwr.includes('déchet') || lwr.includes('dasri'))) return true;
          if (std.fixedKey === 'telecom' && (lwr.includes('internet') || lwr.includes('téléphone') || lwr.includes('fibre'))) return true;
          return lwr === stdLwr;
        });

        if (!exists) {
          missing.push(std);
        }
      });

      if (missing.length === 0) return prev;
      return [...prev, ...missing];
    });
  }, [selectedYear, isSim, currentMonth]);

  // Sauvegarde dans localStorage et synchronisation financière
  useEffect(() => {
    try {
      if (isSim) {
        localStorage.setItem('clinic_charges_simulation_v1', JSON.stringify(items));
      } else {
        localStorage.setItem('clinic_charges_table_v1', JSON.stringify(items));
      }

      const yearsInItems = new Set<number>();
      yearsInItems.add(currentYear);
      yearsInItems.add(selectedYear);
      items.forEach(it => {
        if (it.date) {
          const yr = parseInt(it.date.substring(0, 4), 10);
          if (!isNaN(yr)) yearsInItems.add(yr);
        }
      });

      yearsInItems.forEach(y => {
        const yearItems = items.filter(it => it.date && it.date.startsWith(`${y}`));
        const totalYear = yearItems.reduce((acc, it) => acc + (it.amount || 0), 0);

        const legacyPayload = {
          year: y,
          totalAnnual: totalYear,
          rentMonthly: (() => {
            const r = yearItems.find(it => it.fixedKey === 'loyer' || (it.label || '').toLowerCase().includes('loyer'));
            return r?.monthlyAmount || (r?.amount ? Math.round(r.amount / 12) : 0);
          })(),
          nurses: (() => {
            const sal = yearItems.find(it => it.fixedKey === 'personnel' || (it.label || '').toLowerCase().includes('salaire'));
            if (sal?.assistants && sal.assistants.length > 0) {
              return sal.assistants.map((a, i) => ({
                id: a.id || `asst-${i}`,
                name: a.name || `Assistante ${i + 1}`,
                salary: a.monthlySalary || 0
              }));
            }
            return sal?.monthlyAmount ? [{ id: '1', name: 'Assistante principale', salary: sal.monthlyAmount }] : [];
          })(),
          electricity: (() => {
            const ele = yearItems.find(it => it.fixedKey === 'electricite' || (it.label || '').toLowerCase().includes('electricit'));
            return ele?.quarterlyAmounts ? {
              q1: ele.quarterlyAmounts.q1 || 0,
              q2: ele.quarterlyAmounts.q2 || 0,
              q3: ele.quarterlyAmounts.q3 || 0,
              q4: ele.quarterlyAmounts.q4 || 0
            } : { q1: 0, q2: 0, q3: 0, q4: 0 };
          })(),
          water: (() => {
            const w = yearItems.find(it => it.fixedKey === 'eau' || (it.label || '').toLowerCase().includes('eau'));
            return w?.quarterlyAmounts ? {
              q1: w.quarterlyAmounts.q1 || 0,
              q2: w.quarterlyAmounts.q2 || 0,
              q3: w.quarterlyAmounts.q3 || 0,
              q4: w.quarterlyAmounts.q4 || 0
            } : { q1: 0, q2: 0, q3: 0, q4: 0 };
          })(),
          annualTaxes: (() => {
            const imp = yearItems.find(it => it.fixedKey === 'impots' || (it.label || '').toLowerCase().includes('impot'));
            return imp?.amount || 0;
          })(),
          doctorInsuranceAnnual: (() => {
            const doc = yearItems.find(it => it.fixedKey === 'assurance_medecin' || (it.label || '').toLowerCase().includes('casnos'));
            return doc?.amount || 0;
          })(),
          insuranceQuarterly: (() => {
            const nurse = yearItems.find(it => it.fixedKey === 'assurance_infirmiere' || ((it.label || '').toLowerCase().includes('cnas') && !(it.label || '').toLowerCase().includes('casnos')));
            return nurse?.quarterlyAmounts?.q1 || (nurse?.amount ? Math.round(nurse.amount / 4) : 0);
          })(),
          customCharges: yearItems.filter(it => !it.isFixed).map(it => ({
            id: it.id,
            name: it.label,
            amount: it.amount,
            period: it.periodicity || 'annual'
          }))
        };
        const keyPrefix = isSim ? `clinic_charges_sim_` : `clinic_charges_`;
        localStorage.setItem(`${keyPrefix}${y}`, JSON.stringify(legacyPayload));
      });
      window.dispatchEvent(new CustomEvent(CLINIC_CHARGES_UPDATED_EVENT));
    } catch (e) {
      console.error('Erreur sauvegarde charges:', e);
    }
  }, [items, currentYear, selectedYear, isSim]);

  // Mise à jour directe d'une charge dans une carte
  const handleUpdateItemDirectly = (itemId: string, patch: Partial<ClinicChargeItem>) => {
    if (!isSim) {
      localStorage.setItem('clinic_charges_doctor_customized', 'true');
    }
    setItems(prev => prev.map(it => {
      if (it.id !== itemId) return it;
      const updated = normalizeChargeItem({ ...it, ...patch });
      return updated;
    }));
    triggerSavedFeedback();
  };

  // Mise à jour directe du prix mensuel (Loyer, Salaire, Téléphone...)
  const handleCardMonthlyPriceChange = (item: ClinicChargeItem, rawVal: string | number) => {
    const clean = typeof rawVal === 'number' ? rawVal : parseFloat(String(rawVal).replace(/\s+/g, ''));
    const monthly = !isNaN(clean) && clean >= 0 ? Math.round(clean) : 0;
    const annual = Math.round(monthly * 12);

    let patch: Partial<ClinicChargeItem> = {
      monthlyAmount: monthly,
      annualAmount: annual,
      amount: annual,
      periodicity: 'monthly',
      quarterlyAmounts: undefined,
    };

    if (item.fixedKey === 'personnel' || item.label.toLowerCase().includes('salaire')) {
      const currentAssts = item.assistants && item.assistants.length > 0
        ? item.assistants
        : [{ id: '1', name: 'Assistante principale', monthlySalary: monthly }];
      patch.assistants = currentAssts.map((a, i) => i === 0 ? { ...a, monthlySalary: monthly } : a);
    }

    handleUpdateItemDirectly(item.id, patch);
  };

  // Mise à jour directe du montant annuel
  const handleCardAnnualPriceChange = (item: ClinicChargeItem, rawVal: string | number) => {
    const clean = typeof rawVal === 'number' ? rawVal : parseFloat(String(rawVal).replace(/\s+/g, ''));
    const annual = !isNaN(clean) && clean >= 0 ? Math.round(clean) : 0;
    const monthly = Math.round(annual / 12);

    const patch: Partial<ClinicChargeItem> = {
      amount: annual,
      annualAmount: annual,
      monthlyAmount: monthly,
      periodicity: 'annual',
      quarterlyAmounts: undefined,
    };

    handleUpdateItemDirectly(item.id, patch);
  };

  // Mise à jour d'un trimestre pour les charges trimestrielles
  const handleCardQuarterlyChange = (item: ClinicChargeItem, quarter: 'q1' | 'q2' | 'q3' | 'q4', rawVal: string | number) => {
    const clean = typeof rawVal === 'number' ? rawVal : parseFloat(String(rawVal).replace(/\s+/g, ''));
    const num = !isNaN(clean) && clean >= 0 ? clean : 0;
    const defaultSplit = item.amount ? Math.round(item.amount / 4) : 0;
    const currentQ = item.quarterlyAmounts || { q1: defaultSplit, q2: defaultSplit, q3: defaultSplit, q4: defaultSplit };
    const nextQ = {
      ...currentQ,
      [quarter]: num
    };
    const sum = (nextQ.q1 || 0) + (nextQ.q2 || 0) + (nextQ.q3 || 0) + (nextQ.q4 || 0);

    handleUpdateItemDirectly(item.id, {
      quarterlyAmounts: nextQ,
      amount: sum,
      annualAmount: sum,
      periodicity: 'quarterly'
    });
  };

  // Mise à jour trimestrielle combinée pour Électricité & Eau
  const handleCombinedEnergyWaterQuarterlyChange = (quarter: 'q1' | 'q2' | 'q3' | 'q4', rawVal: string | number) => {
    const clean = typeof rawVal === 'number' ? rawVal : parseFloat(String(rawVal).replace(/\s+/g, ''));
    const num = !isNaN(clean) && clean >= 0 ? clean : 0;
    const primaryItem = cardElectricite || cardEau;
    if (!primaryItem) return;

    if (!isSim) {
      localStorage.setItem('clinic_charges_doctor_customized', 'true');
    }

    setItems(prev => prev.map(it => {
      if (it.id === primaryItem.id) {
        const defaultSplit = it.amount ? Math.round(it.amount / 4) : 0;
        const currentQ = it.quarterlyAmounts || { q1: defaultSplit, q2: defaultSplit, q3: defaultSplit, q4: defaultSplit };
        const nextQ = { ...currentQ, [quarter]: num };
        const sum = (nextQ.q1 || 0) + (nextQ.q2 || 0) + (nextQ.q3 || 0) + (nextQ.q4 || 0);
        return { ...it, quarterlyAmounts: nextQ, amount: sum, annualAmount: sum, periodicity: 'quarterly' };
      }
      if (cardElectricite && cardEau && it.id === cardEau.id) {
        const defaultSplit = it.amount ? Math.round(it.amount / 4) : 0;
        const currentQ = it.quarterlyAmounts || { q1: defaultSplit, q2: defaultSplit, q3: defaultSplit, q4: defaultSplit };
        const nextQ = { ...currentQ, [quarter]: 0 };
        const sum = (nextQ.q1 || 0) + (nextQ.q2 || 0) + (nextQ.q3 || 0) + (nextQ.q4 || 0);
        return { ...it, quarterlyAmounts: nextQ, amount: sum, annualAmount: sum, periodicity: 'quarterly' };
      }
      return it;
    }));
    triggerSavedFeedback();
  };

  // Éléments filtrés pour l'année sélectionnée
  const filteredItems = useMemo(() => {
    return items.filter(item => item.date && item.date.startsWith(`${selectedYear}`));
  }, [items, selectedYear]);

  // Totaux financiers (calculés avec exactement la même répartition mensuelle que Statistiques et Historique)
  const totalYear = useMemo(() => {
    return filteredItems.reduce((acc, item) => {
      const months = distributeChargeItemAcrossMonths(item);
      return acc + months.reduce((s, v) => s + v, 0);
    }, 0);
  }, [filteredItems]);

  const workingDaysInYearWithoutFridays = useMemo(() => {
    return getWorkingDaysWithoutFridays(selectedYear);
  }, [selectedYear]);

  const totalDay = useMemo(() => {
    if (!totalYear || workingDaysInYearWithoutFridays <= 0) return 0;
    return Math.round(totalYear / workingDaysInYearWithoutFridays);
  }, [totalYear, workingDaysInYearWithoutFridays]);

  const totalMonth = useMemo(() => {
    if (!totalYear) return 0;
    return Math.round(totalYear / 12);
  }, [totalYear]);

  // Identification précise des 9 cartes demandées
  // Groupe 1 (3 cartes) : Loyer, Impôts, Assurance Médecin
  const cardLoyer = useMemo(() => {
    return filteredItems.find(it => it.fixedKey === 'loyer' || (it.label || '').toLowerCase().includes('loyer') || (it.label || '').includes('كراء'));
  }, [filteredItems]);

  const cardImpots = useMemo(() => {
    return filteredItems.find(it => it.fixedKey === 'impots' || (it.label || '').toLowerCase().includes('impôt') || (it.label || '').toLowerCase().includes('impot') || (it.label || '').toLowerCase().includes('fiscal') || (it.label || '').includes('ضرائب'));
  }, [filteredItems]);

  const cardAssuranceMedecin = useMemo(() => {
    return filteredItems.find(it => it.fixedKey === 'assurance_medecin' || (it.label || '').toLowerCase().includes('casnos') || (((it.label || '').toLowerCase().includes('médecin') || (it.label || '').toLowerCase().includes('medecin')) && (it.label || '').toLowerCase().includes('assurance')));
  }, [filteredItems]);

  // Groupe 2 : Personnel & Couverture Sociale (Assistantes)
  const salaryCards = useMemo(() => {
    return filteredItems.filter(it => 
      (it.fixedKey === 'personnel' || (it.label || '').toLowerCase().includes('salaire') || (it.label || '').includes('راتب')) && 
      !((it.label || '').toLowerCase().includes('assurance') || (it.label || '').toLowerCase().includes('cnas'))
    );
  }, [filteredItems]);

  const cnasCards = useMemo(() => {
    return filteredItems.filter(it => 
      (it.fixedKey === 'assurance_infirmiere' || ((it.label || '').toLowerCase().includes('cnas') && !(it.label || '').toLowerCase().includes('casnos')) || ((it.label || '').toLowerCase().includes('assurance') && ((it.label || '').toLowerCase().includes('assistante') || (it.label || '').toLowerCase().includes('infirmi'))))
    );
  }, [filteredItems]);

  const assistantPairs = useMemo(() => {
    const maxCount = Math.max(salaryCards.length, cnasCards.length, 1);
    const pairs: Array<{
      index: number;
      name: string;
      salaryCard: ClinicChargeItem | undefined;
      cnasCard: ClinicChargeItem | undefined;
      isRemovable: boolean;
    }> = [];

    for (let i = 0; i < maxCount; i++) {
      pairs.push({
        index: i + 1,
        name: i === 0 ? "Assistante principale" : `Assistante ${i + 1}`,
        salaryCard: salaryCards[i],
        cnasCard: cnasCards[i],
        isRemovable: i > 0
      });
    }

    return pairs;
  }, [salaryCards, cnasCards]);

  // Groupe 3 (2 cartes) : Facture Eau, Facture Électricité
  const cardEau = useMemo(() => {
    return filteredItems.find(it => it.fixedKey === 'eau' || ((it.label || '').toLowerCase().includes('eau') && !(it.label || '').toLowerCase().includes('tableau')) || (it.label || '').toLowerCase().includes('ade') || (it.label || '').includes('ماء'));
  }, [filteredItems]);

  const cardElectricite = useMemo(() => {
    return filteredItems.find(it => it.fixedKey === 'electricite' || (it.label || '').toLowerCase().includes('electricit') || (it.label || '').toLowerCase().includes('électricité') || (it.label || '').toLowerCase().includes('sonelgaz') || (it.label || '').includes('كهرباء'));
  }, [filteredItems]);

  // Groupe 4 (2 cartes) : Déchets Médicaux DASRI, Téléphone & Internet
  const cardDechets = useMemo(() => {
    return filteredItems.find(it => it.fixedKey === 'dechets' || (it.label || '').toLowerCase().includes('déchet') || (it.label || '').toLowerCase().includes('dechet') || (it.label || '').toLowerCase().includes('dasri') || (it.label || '').includes('ديشي'));
  }, [filteredItems]);

  const cardTelecom = useMemo(() => {
    return filteredItems.find(it => it.fixedKey === 'telecom' || (it.label || '').toLowerCase().includes('internet') || (it.label || '').toLowerCase().includes('téléphone') || (it.label || '').toLowerCase().includes('telephone') || (it.label || '').toLowerCase().includes('fibre') || (it.label || '').toLowerCase().includes('télécom') || (it.label || '').toLowerCase().includes('telecom') || (it.label || '').includes('هاتف') || (it.label || '').includes('انترنات'));
  }, [filteredItems]);

  // Groupe 5 : Autres charges personnalisées ajoutées
  const customCards = useMemo(() => {
    const standardIds = new Set([
      cardLoyer?.id,
      cardImpots?.id,
      cardAssuranceMedecin?.id,
      ...salaryCards.map(it => it.id),
      ...cnasCards.map(it => it.id),
      cardEau?.id,
      cardElectricite?.id,
      cardDechets?.id,
      cardTelecom?.id,
    ].filter(Boolean));

    return filteredItems.filter(it => !standardIds.has(it.id));
  }, [filteredItems, cardLoyer, cardImpots, cardAssuranceMedecin, salaryCards, cnasCards, cardEau, cardElectricite, cardDechets, cardTelecom]);

  // Répartition mensuelle (12 mois) des charges pour le tableau interactif unique
  const chargesMonthlyMatrix = useMemo(() => {
    const monthNames = ui.months;

    const distributeItemAcrossMonths = (item: ClinicChargeItem): number[] => {
      return distributeChargeItemAcrossMonths(item);
    };

    type EditableChargeRow = {
      id: string;
      item: ClinicChargeItem;
      label: string;
      mode: 'monthly' | 'quarterly' | 'annual';
      colorClass: string;
      totalColorClass: string;
      focusRingClass: string;
      icon: React.ReactNode;
      months: number[];
      total: number;
      isAddAssistantRow?: boolean;
      removablePair?: { index: number; ids: string[] };
      isCustom?: boolean;
      quarterlyValues?: { q1: number; q2: number; q3: number; q4: number };
      onQuarterlyChange?: (quarter: 'q1' | 'q2' | 'q3' | 'q4', rawVal: string) => void;
    };

    const makeRow = (
      item: ClinicChargeItem,
      opts: Omit<EditableChargeRow, 'id' | 'item' | 'months' | 'total'>
    ): EditableChargeRow => ({
      id: item.id,
      item,
      ...opts,
      months: distributeItemAcrossMonths(item),
      total: Math.round(item.amount || 0),
    });

    const rows: EditableChargeRow[] = [];

    // 1. Loyer (annuel — 1 case)
    if (cardLoyer) {
      rows.push(
        makeRow(cardLoyer, {
          label: ui.charges.rent,
          mode: 'annual',
          colorClass: 'text-indigo-700',
          totalColorClass: 'text-indigo-700',
          focusRingClass: 'focus-within:border-indigo-500 focus-within:ring-indigo-500/20',
          icon: <Building2 size={14} className="text-indigo-600 shrink-0" />,
        })
      );
    }

    // 2. Impôts (annuel — 1 case)
    if (cardImpots) {
      rows.push(
        makeRow(cardImpots, {
          label: ui.charges.taxes,
          mode: 'annual',
          colorClass: 'text-violet-700',
          totalColorClass: 'text-violet-700',
          focusRingClass: 'focus-within:border-violet-500 focus-within:ring-violet-500/20',
          icon: <Receipt size={14} className="text-violet-600 shrink-0" />,
        })
      );
    }

    // 3. CASNOS (annuel — 1 case)
    if (cardAssuranceMedecin) {
      rows.push(
        makeRow(cardAssuranceMedecin, {
          label: ui.charges.casnos,
          mode: 'annual',
          colorClass: 'text-blue-700',
          totalColorClass: 'text-blue-700',
          focusRingClass: 'focus-within:border-blue-500 focus-within:ring-blue-500/20',
          icon: <ShieldCheck size={14} className="text-blue-600 shrink-0" />,
        })
      );
    }

    // 4. Infirmière(s) & Assurance infirmière (CNAS)
    assistantPairs.forEach((pair, idx) => {
      const idsToDelete = [pair.salaryCard?.id, pair.cnasCard?.id].filter(Boolean) as string[];
      if (pair.salaryCard) {
        rows.push(
          makeRow(pair.salaryCard, {
            label: `${ui.charges.nurse} ${pair.index}`,
            mode: 'monthly',
            colorClass: 'text-emerald-700',
            totalColorClass: 'text-emerald-700',
            focusRingClass: 'focus-within:border-emerald-500 focus-within:ring-emerald-500/20',
            icon: <Users size={14} className="text-emerald-600 shrink-0" />,
            isAddAssistantRow: idx === 0,
            removablePair: pair.isRemovable ? { index: pair.index, ids: idsToDelete } : undefined,
          })
        );
      }
      if (pair.cnasCard) {
        rows.push(
          makeRow(pair.cnasCard, {
            label: pair.index === 1 ? ui.charges.nurseInsurance : `${ui.charges.nurseInsurance} ${pair.index}`,
            mode: 'quarterly',
            colorClass: 'text-teal-700',
            totalColorClass: 'text-teal-700',
            focusRingClass: 'focus-within:border-teal-500 focus-within:ring-teal-500/20',
            icon: <UserCheck size={14} className="text-teal-600 shrink-0" />,
          })
        );
      }
    });

    // 5. Déchets (annuel — 1 case)
    if (cardDechets) {
      rows.push(
        makeRow(cardDechets, {
          label: ui.charges.waste,
          mode: 'annual',
          colorClass: 'text-rose-700',
          totalColorClass: 'text-rose-700',
          focusRingClass: 'focus-within:border-rose-500 focus-within:ring-rose-500/20',
          icon: <Trash2 size={14} className="text-rose-600 shrink-0" />,
        })
      );
    }

    // 6. Électricité & Eau regroupés (trimestriel — 4 cases de 3 mois)
    if (cardElectricite || cardEau) {
      const energyItems = [cardElectricite, cardEau].filter(Boolean) as ClinicChargeItem[];
      const getItemQ = (item: ClinicChargeItem) => {
        const defaultSplit = Math.round((item.amount || 0) / 4);
        return item.quarterlyAmounts || {
          q1: defaultSplit,
          q2: defaultSplit,
          q3: defaultSplit,
          q4: Math.round((item.amount || 0) - defaultSplit * 3),
        };
      };
      const combinedQ = { q1: 0, q2: 0, q3: 0, q4: 0 };
      const combinedMonths = new Array(12).fill(0);
      let combinedTotal = 0;

      energyItems.forEach((it) => {
        const q = getItemQ(it);
        combinedQ.q1 += q.q1 || 0;
        combinedQ.q2 += q.q2 || 0;
        combinedQ.q3 += q.q3 || 0;
        combinedQ.q4 += q.q4 || 0;
        const dist = distributeItemAcrossMonths(it);
        for (let i = 0; i < 12; i++) combinedMonths[i] += dist[i];
        combinedTotal += Math.round(it.amount || 0);
      });

      const primaryEnergyItem = cardElectricite || cardEau!;
      rows.push({
        id: 'combined-energie-eau',
        item: primaryEnergyItem,
        label: ui.charges.electricityWater,
        mode: 'quarterly',
        colorClass: 'text-amber-700',
        totalColorClass: 'text-amber-700',
        focusRingClass: 'focus-within:border-amber-500 focus-within:ring-amber-500/20',
        icon: <Zap size={14} className="text-amber-600 shrink-0" />,
        months: combinedMonths,
        total: combinedTotal,
        quarterlyValues: combinedQ,
        onQuarterlyChange: handleCombinedEnergyWaterQuarterlyChange,
      });
    }

    // 8. Télécom (mensuel — 12 cases synchronisées)
    if (cardTelecom) {
      rows.push(
        makeRow(cardTelecom, {
          label: ui.charges.telecom,
          mode: 'monthly',
          colorClass: 'text-cyan-700',
          totalColorClass: 'text-cyan-700',
          focusRingClass: 'focus-within:border-cyan-600 focus-within:ring-cyan-500/20',
          icon: <Wifi size={14} className="text-cyan-600 shrink-0" />,
        })
      );
    }

    // 9. Charges personnalisées ajoutées via « + Nouvelle charge »
    customCards.forEach((cItem) => {
      const mode: 'monthly' | 'quarterly' | 'annual' = resolveChargePeriodicity(cItem);
      rows.push(
        makeRow(cItem, {
          label: getDisplayChargeLabel(cItem.label, lang),
          mode,
          colorClass: 'text-slate-700',
          totalColorClass: 'text-slate-800',
          focusRingClass: 'focus-within:border-slate-500 focus-within:ring-slate-500/20',
          icon: <Tag size={14} className="text-slate-500 shrink-0" />,
          isCustom: true,
        })
      );
    });

    const totalsByMonth = new Array(12).fill(0);
    let grandTotal = 0;
    rows.forEach((r) => {
      for (let i = 0; i < 12; i++) totalsByMonth[i] += r.months[i];
      grandTotal += r.total;
    });

    return { monthNames, rows, totalsByMonth, grandTotal };
  }, [cardLoyer, cardImpots, cardAssuranceMedecin, assistantPairs, cardElectricite, cardEau, cardDechets, cardTelecom, customCards, lang, ui]);

  // Ouverture du modal de modification complète
  const handleEdit = (item: ClinicChargeItem) => {
    setEditingId(item.id);
    const itemDate = item.date && item.date.startsWith(`${selectedYear}`) ? item.date : `${selectedYear}-01-01`;
    setDate(itemDate);
    setLabel(sanitizeChargeLabel(item.label));
    setSupplier(item.supplier || '');
    setCategory(item.category || 'Autres charges');
    setNotes(item.notes || '');

    const resolvedMode = resolveChargePeriodicity(item);
    const isLoyerItem = item.fixedKey === 'loyer' || (item.label || '').toLowerCase().includes('loyer');
    const isSalaryItem = item.fixedKey === 'personnel' || (item.label || '').toLowerCase().includes('salaire');
    const isQuarterlyItem = resolvedMode === 'quarterly';

    if (isSalaryItem) {
      setPeriodicity('monthly');
      if (item.assistants && item.assistants.length > 0) {
        setAssistants(item.assistants.map((a, i) => ({
          id: a.id || `as-${i}`,
          name: a.name || `Assistante ${i + 1}`,
          salary: a.monthlySalary > 0 ? a.monthlySalary.toString() : ''
        })));
        const totM = item.assistants.reduce((s, a) => s + (a.monthlySalary || 0), 0);
        setMonthlyRent(totM > 0 ? totM.toString() : '');
        setAmount((totM * 12).toString());
      } else {
        const m = item.monthlyAmount || (item.amount > 0 ? Math.round(item.amount / 12) : 0);
        setAssistants([{ id: '1', name: 'Assistante principale', salary: m > 0 ? m.toString() : '' }]);
        setMonthlyRent(m > 0 ? m.toString() : '');
        setAmount((m * 12).toString());
      }
    } else if (isQuarterlyItem) {
      setPeriodicity('quarterly');
      setAmount(item.amount.toString());
      if (item.quarterlyAmounts) {
        setQ1(item.quarterlyAmounts.q1 ? item.quarterlyAmounts.q1.toString() : '');
        setQ2(item.quarterlyAmounts.q2 ? item.quarterlyAmounts.q2.toString() : '');
        setQ3(item.quarterlyAmounts.q3 ? item.quarterlyAmounts.q3.toString() : '');
        setQ4(item.quarterlyAmounts.q4 ? item.quarterlyAmounts.q4.toString() : '');
      } else {
        const perQ = Math.round(item.amount / 4);
        setQ1(perQ.toString());
        setQ2(perQ.toString());
        setQ3(perQ.toString());
        setQ4((item.amount - (perQ * 3)).toString());
      }
    } else if (isLoyerItem) {
      setPeriodicity('annual');
      setAmount(item.amount.toString());
      setAnnualRent(item.amount > 0 ? item.amount.toString() : '');
      setMonthlyRent(item.amount > 0 ? Math.round(item.amount / 12).toString() : '');
    } else if (item.periodicity === 'monthly' || (!item.periodicity && item.monthlyAmount)) {
      setPeriodicity('monthly');
      const m = item.monthlyAmount || (item.amount ? Math.round(item.amount / 12) : 0);
      setMonthlyRent(m > 0 ? m.toString() : '');
      setAnnualRent(item.amount > 0 ? item.amount.toString() : (m * 12).toString());
      setAmount(item.amount.toString());
    } else {
      setPeriodicity('annual');
      setAmount(item.amount.toString());
    }

    setIsAddModalOpen(true);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setDate(selectedYear === currentYear ? todayStr : `${selectedYear}-01-01`);
    setLabel('');
    setAmount('');
    setMonthlyRent('');
    setAnnualRent('');
    setAssistants([{ id: '1', name: 'Assistante 1', salary: '' }]);
    setQ1('');
    setQ2('');
    setQ3('');
    setQ4('');
    setSupplier('');
    setCategory('Autres charges');
    setNotes('');
    setPeriodicity('monthly');
    setIsAddModalOpen(false);
  };

  const handleAddAssistant = () => {
    const nextNum = assistantPairs.length + 1;
    const nowTs = Date.now();
    const newSalaryItem: ClinicChargeItem = {
      id: `ch-sal-asst-${nowTs}-${selectedYear}`,
      date: `${selectedYear}-${String(currentMonth).padStart(2, '0')}-01`,
      label: `Salaire Assistante ${nextNum} (Infirmière)`,
      category: "Personnel",
      amount: 0,
      monthlyAmount: 0,
      annualAmount: 0,
      isFixed: false,
      fixedKey: 'personnel',
      periodicity: 'monthly',
      notes: `assistante_${nextNum}`
    };

    const newCnasItem: ClinicChargeItem = {
      id: `ch-cnas-asst-${nowTs + 1}-${selectedYear}`,
      date: `${selectedYear}-${String(currentMonth).padStart(2, '0')}-01`,
      label: `Assurance Assistante ${nextNum} (CNAS)`,
      category: "Sécurité Sociale & Assurances",
      amount: 0,
      annualAmount: 0,
      isFixed: false,
      fixedKey: 'assurance_infirmiere',
      periodicity: 'quarterly',
      quarterlyAmounts: { q1: 0, q2: 0, q3: 0, q4: 0 },
      notes: `assistante_${nextNum}`
    };

    setItems(prev => [...prev, newSalaryItem, newCnasItem]);
    triggerSavedFeedback();
    if (onShowToast) {
      onShowToast({ show: true, message: `Assistante ${nextNum} ajoutée (Salaire et CNAS)` });
    }
  };

  const handleDelete = (id: string) => {
    const it = items.find(item => item.id === id);
    setDeleteConfirm({
      isOpen: true,
      title: "Confirmer la suppression",
      message: it ? `Êtes-vous sûr de vouloir supprimer la charge « ${sanitizeChargeLabel(it.label)} » ?` : "Êtes-vous sûr de vouloir supprimer cette charge ?",
      onConfirm: () => {
        setItems(prev => prev.filter(item => item.id !== id || item.isFixed));
        if (editingId === id) handleCancelEdit();
        if (onShowToast) onShowToast({ show: true, message: t.toastDeleted });
        setDeleteConfirm(null);
      }
    });
  };

  // Soumission du formulaire modal
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalLabel = sanitizeChargeLabel(label.trim()) || 'Charge du cabinet';
    let numericAmount = parseFloat(amount) || 0;
    let finalMonthlyAmount: number | undefined = undefined;
    let finalAnnualAmount: number | undefined = undefined;
    let quarterlyAmounts = undefined;
    let finalAssistants = undefined;

    if (periodicity === 'monthly') {
      const numM = parseFloat(monthlyRent) || 0;
      finalMonthlyAmount = numM;
      finalAnnualAmount = Math.round(numM * 12);
      numericAmount = finalAnnualAmount;
    } else if (periodicity === 'quarterly') {
      quarterlyAmounts = {
        q1: parseFloat(q1) || 0,
        q2: parseFloat(q2) || 0,
        q3: parseFloat(q3) || 0,
        q4: parseFloat(q4) || 0,
      };
      const qSum = quarterlyAmounts.q1 + quarterlyAmounts.q2 + quarterlyAmounts.q3 + quarterlyAmounts.q4;
      numericAmount = qSum;
      finalAnnualAmount = qSum;
    } else {
      numericAmount = parseFloat(amount) || 0;
      finalAnnualAmount = numericAmount;
    }

    if (!isSim) {
      localStorage.setItem('clinic_charges_doctor_customized', 'true');
    }

    if (editingId) {
      setItems(prev => prev.map(item => item.id === editingId ? normalizeChargeItem({
        ...item,
        label: finalLabel,
        amount: numericAmount,
        category: category || item.category || 'Autres charges',
        notes: notes.trim() || undefined,
        periodicity,
        monthlyAmount: finalMonthlyAmount !== undefined ? finalMonthlyAmount : item.monthlyAmount,
        annualAmount: finalAnnualAmount !== undefined ? finalAnnualAmount : item.annualAmount,
        assistants: finalAssistants !== undefined ? finalAssistants : item.assistants,
        quarterlyAmounts: periodicity === 'quarterly' ? (quarterlyAmounts || item.quarterlyAmounts) : undefined,
      }) : item));
      setEditingId(null);
      if (onShowToast) onShowToast({ show: true, message: t.toastUpdated });
    } else {
      const finalDate = (date && date.startsWith(`${selectedYear}`))
        ? date
        : (selectedYear === currentYear ? todayStr : `${selectedYear}-01-01`);

      const newItem: ClinicChargeItem = {
        id: 'ch-' + Date.now().toString(),
        date: finalDate,
        label: finalLabel,
        amount: numericAmount,
        category: category || 'Autres charges',
        notes: notes.trim() || undefined,
        isFixed: false,
        periodicity,
        monthlyAmount: finalMonthlyAmount,
        annualAmount: finalAnnualAmount,
        quarterlyAmounts
      };
      setItems(prev => [...prev, newItem]);

      if (onExpenseAdded) {
        onExpenseAdded({
          id: newItem.id,
          label: `Charge: ${newItem.label}`,
          amount: newItem.amount,
          date: new Date().toLocaleDateString('fr-FR')
        });
      }
      if (onShowToast) onShowToast({ show: true, message: t.toastAdded });
    }

    handleCancelEdit();
  };

  const prevIsOpenRef = useRef(false);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const isAddModalOpenRef = useRef(isAddModalOpen);
  isAddModalOpenRef.current = isAddModalOpen;
  const editingIdRef = useRef(editingId);
  editingIdRef.current = editingId;

  // Remettre le défilement en haut à la réouverture de la page des charges
  useEffect(() => {
    if (isOpen && !prevIsOpenRef.current) {
      requestAnimationFrame(() => {
        scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'auto' });
      });
    }
    prevIsOpenRef.current = isOpen;
  }, [isOpen]);

  // Gestion du scroll de l'arrière-plan et de la touche Échap sans casser sticky/fixed
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isAddModalOpenRef.current && !editingIdRef.current) {
        onCloseRef.current?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.documentElement.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-x-0 bottom-0 top-[var(--app-header-height,74px)] z-[90] w-full flex flex-col bg-[#a9c5eb] overflow-hidden m-0 p-0 select-none animate-in fade-in duration-150 print:top-0 print:h-auto print:static transition-colors duration-300" 
      dir="ltr"
    >
      {/* Corps principal pleine largeur sans barre latérale */}
      <div className={`flex-1 flex flex-col min-h-0 overflow-hidden ${appTheme.pageBgClass}`} dir="ltr">
        {/* ZONE PRINCIPALE */}
        <div className="flex-1 flex flex-col h-full min-w-0 overflow-hidden" dir={isRtl ? 'rtl' : 'ltr'}>

        {/* Indicateur de sauvegarde automatique */}
        {showSavedIndicator && (
          <div className={`fixed top-[calc(var(--app-header-height,74px)+14px)] ${isRtl ? 'left-4' : 'right-4'} z-50 inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 text-white text-xs font-bold rounded-xl shadow-lg border border-emerald-400/50 animate-in fade-in zoom-in duration-200`}>
            <CheckCircle2 size={14} className="text-emerald-100" />
            <span>{t.saved}</span>
          </div>
        )}

        {/* CONTENU DE LA PAGE DES CHARGES */}
        <div
          ref={scrollContainerRef}
          className={`flex-1 overflow-y-auto overscroll-contain w-full ${appTheme.pageBgClass} no-scrollbar`}
          dir={isRtl ? 'rtl' : 'ltr'}
        >
          <div className="w-full px-3 sm:px-5 lg:px-6 pt-6 sm:pt-8 lg:pt-10 pb-24 space-y-4">

            {/* ============================================================ */}
            {/* 1. SYNTHÈSE DES CHARGES : TABLEAU 12 MOIS + BILAN 3D         */}
            {/* ============================================================ */}
            <div data-charges-section="synthese" className="w-full flex flex-col gap-4 scroll-mt-4" dir={isRtl ? 'rtl' : 'ltr'}>
              {/* En-tête du tableau annuel façon Statistiques */}
              <section aria-label="Tableau mensuel des charges" className="w-full flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                  <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm font-black uppercase tracking-wider text-[#0f172b]">
                    <div ref={yearDropdownRef} className="relative">
                      <button
                        type="button"
                        onClick={() => setIsYearDropdownOpen((prev) => !prev)}
                        aria-haspopup="listbox"
                        aria-expanded={isYearDropdownOpen}
                        title={ui.chooseYear}
                        aria-label={ui.chooseYear}
                        className="inline-flex items-center gap-2 h-8 px-3 rounded-xl bg-white/95 hover:bg-white text-[#0f172b] border border-slate-300/80 shadow-xs text-xs sm:text-[13px] font-black uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0e7490]/40"
                      >
                        <Calendar size={15} className="text-[#0e7490] shrink-0" aria-hidden="true" />
                        <span className="font-stylish-numbers">{ui.year} {selectedYear}</span>
                        <ChevronDown
                          size={14}
                          className={`text-slate-500 shrink-0 transition-transform duration-150 ${isYearDropdownOpen ? 'rotate-180' : ''}`}
                          aria-hidden="true"
                        />
                      </button>

                      {isYearDropdownOpen && (
                        <div
                          role="listbox"
                          aria-label={ui.chooseYear}
                          className={`absolute top-full mt-2 ${isRtl ? 'right-0' : 'left-0'} z-50 w-44 bg-white rounded-xl shadow-xl border border-[#D5E0EB] py-1.5 max-h-64 overflow-y-auto normal-case tracking-normal`}
                        >
                          <div className="px-3.5 py-1.5 text-[11px] font-semibold text-slate-400 border-b border-slate-100">
                            {ui.chooseYear}
                          </div>
                          {availableYears.map((yr) => {
                            const isSelected = yr === selectedYear;
                            return (
                              <button
                                key={yr}
                                type="button"
                                role="option"
                                aria-selected={isSelected}
                                onClick={() => {
                                  setSelectedYear(yr);
                                  setIsYearDropdownOpen(false);
                                }}
                                className={`w-full flex items-center justify-between px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                                  isSelected
                                    ? `${appTheme.historySummaryBgClass} ${appTheme.odontogramDetailText} font-bold`
                                    : 'text-slate-700 hover:bg-slate-50'
                                }`}
                              >
                                <span className="font-mono tabular-nums">{ui.year} {yr}</span>
                                {isSelected && <Check size={14} className={`${appTheme.odontogramDetailPlus} stroke-[2.5]`} />}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Tableau 12 mois en relief 3D (identique à la page Statistiques) */}
                <div className="w-full rounded-3xl bg-gradient-to-b from-white via-[#fcfdff] to-[#eff5f9] border border-white border-b-[6px] border-b-[#c5d4e0] shadow-[0_22px_38px_-14px_rgba(15,50,74,0.26),0_8px_16px_-6px_rgba(15,50,74,0.14),inset_0_2px_0_rgba(255,255,255,0.98)] overflow-hidden">
                  <div className="w-full overflow-x-auto table-scroll-container">
                    <table className="w-full border-collapse text-xs min-w-[1020px]" dir={isRtl ? 'rtl' : 'ltr'}>
                      <thead>
                        <tr className="bg-gradient-to-b from-[#f8fbfd] to-[#ebf2f7] border-b-2 border-slate-300/90 shadow-[inset_0_-1px_0_rgba(255,255,255,0.9)]">
                          <th
                            scope="col"
                            className={`sticky z-10 bg-gradient-to-b from-[#f8fbfd] to-[#ebf2f7] px-3.5 py-3.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-600 border-slate-300 whitespace-nowrap min-w-[168px] ${
                              isRtl
                                ? 'right-0 text-right border-l-2 shadow-[-6px_0_12px_-6px_rgba(15,42,60,0.12)]'
                                : 'left-0 text-left border-r-2 shadow-[6px_0_12px_-6px_rgba(15,42,60,0.12)]'
                            }`}
                          >
                            {ui.indicator}
                          </th>
                          {chargesMonthlyMatrix.monthNames.map((mName) => (
                            <th
                              key={mName}
                              scope="col"
                              className={`px-2 py-2.5 ${isRtl ? 'text-left' : 'text-right'} text-[11.5px] whitespace-nowrap select-none text-slate-700 font-bold border-e border-slate-300 last:border-e-0`}
                            >
                              {mName}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200/90">
                        {chargesMonthlyMatrix.rows.map((row) => {
                          const nowMonth = new Date().getMonth();
                          const isCurrentYear = selectedYear === new Date().getFullYear();

                          return (
                            <tr
                              key={row.id}
                              className="bg-white/95 hover:bg-sky-50/40 transition-colors shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]"
                            >
                              <th
                                scope="row"
                                className={`sticky z-10 px-3 py-2 border-slate-300 whitespace-nowrap ${
                                  isRtl
                                    ? 'right-0 text-right border-l-2 shadow-[-6px_0_12px_-6px_rgba(15,42,60,0.1)] bg-gradient-to-l'
                                    : 'left-0 text-left border-r-2 shadow-[6px_0_12px_-6px_rgba(15,42,60,0.1)] bg-gradient-to-r'
                                } from-white to-[#f6f9fc] font-bold text-slate-700`}
                              >
                                <div className="flex items-center justify-between gap-2 min-w-[162px]">
                                  <div className="flex items-center gap-2 min-w-0">
                                    {row.icon}
                                    <span className="truncate">{row.label}</span>
                                  </div>
                                  {row.isAddAssistantRow && (
                                    <button
                                      type="button"
                                      onClick={handleAddAssistant}
                                      title={ui.charges.addAssistant}
                                      aria-label={ui.charges.addAssistant}
                                      className="w-6 h-6 rounded-md bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200/80 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                                    >
                                      <Plus size={12} className="stroke-[2.5]" />
                                    </button>
                                  )}
                                  {row.removablePair && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const pairInfo = row.removablePair!;
                                        setDeleteConfirm({
                                          isOpen: true,
                                          title: `${ui.charges.removeAssistant} ${pairInfo.index}`,
                                          message: `${ui.charges.removeAssistant} ${pairInfo.index} ?`,
                                          onConfirm: () => {
                                            setItems(prev => prev.filter(it => !pairInfo.ids.includes(it.id)));
                                            setDeleteConfirm(null);
                                            triggerSavedFeedback();
                                            if (onShowToast) onShowToast({ show: true, message: `${ui.charges.nurse} ${pairInfo.index}` });
                                          }
                                        });
                                      }}
                                      title={`${ui.charges.removeAssistant} ${row.removablePair.index}`}
                                      aria-label={`${ui.charges.removeAssistant} ${row.removablePair.index}`}
                                      className="w-6 h-6 rounded-md bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200/80 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                                    >
                                      <Trash2 size={12} />
                                    </button>
                                  )}
                                  {row.isCustom && (
                                    <div className="flex items-center gap-1 shrink-0">
                                      <button
                                        type="button"
                                        onClick={() => handleEdit(row.item)}
                                        title={`Modifier ${row.label}`}
                                        aria-label={`Modifier ${row.label}`}
                                        className="w-6 h-6 rounded-md text-slate-400 hover:text-slate-900 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer"
                                      >
                                        <Edit2 size={12} />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleDelete(row.item.id)}
                                        title={`Supprimer ${row.label}`}
                                        aria-label={`Supprimer ${row.label}`}
                                        className="w-6 h-6 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center transition-colors cursor-pointer"
                                      >
                                        <Trash2 size={12} />
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </th>

                              {row.mode === 'monthly' &&
                                chargesMonthlyMatrix.monthNames.map((mName, mIdx) => {
                                  const isCurrentCalendarMonth = mIdx === nowMonth && isCurrentYear;
                                  const monthlyVal =
                                    typeof row.item.monthlyAmount === 'number'
                                      ? row.item.monthlyAmount
                                      : Math.round((row.item.amount || 0) / 12);
                                  const cellKey = `${selectedYear}:${row.id}:monthly`;
                                  const isExplicitZero = monthlyVal === 0 && Boolean(explicitlyFilledCells[cellKey]);
                                  const isFilled = monthlyVal > 0 || isExplicitZero;
                                  return (
                                    <td
                                      key={mName}
                                      className={`p-0 whitespace-nowrap transition-colors border-e border-black/10 ${
                                        isFilled
                                          ? isCurrentCalendarMonth
                                            ? 'bg-[#eed3a3]'
                                            : 'bg-[#f3debb]'
                                          : 'bg-white'
                                      }`}
                                    >
                                      <TablePriceCellInput
                                        value={monthlyVal}
                                        onChange={(val) => {
                                          markCellFilled(cellKey, val !== '');
                                          handleCardMonthlyPriceChange(row.item, val);
                                        }}
                                        ariaLabel={`${row.label} — ${mName}`}
                                        textColorClass={row.colorClass}
                                        focusRingClass={row.focusRingClass}
                                        isCurrentHighlight={isCurrentCalendarMonth}
                                        borderless
                                        isExplicitZero={isExplicitZero}
                                      />
                                    </td>
                                  );
                                })}

                              {row.mode === 'quarterly' &&
                                ([
                                  { key: 'q1' as const, label: `${ui.charges.quarterPrefix}1`, full: `${ui.charges.quarterPrefix}1 (${ui.monthsShort[0]} - ${ui.monthsShort[2]})` },
                                  { key: 'q2' as const, label: `${ui.charges.quarterPrefix}2`, full: `${ui.charges.quarterPrefix}2 (${ui.monthsShort[3]} - ${ui.monthsShort[5]})` },
                                  { key: 'q3' as const, label: `${ui.charges.quarterPrefix}3`, full: `${ui.charges.quarterPrefix}3 (${ui.monthsShort[6]} - ${ui.monthsShort[8]})` },
                                  { key: 'q4' as const, label: `${ui.charges.quarterPrefix}4`, full: `${ui.charges.quarterPrefix}4 (${ui.monthsShort[9]} - ${ui.monthsShort[11]})` },
                                ]).map((qItem) => {
                                  const qVal = row.quarterlyValues
                                    ? row.quarterlyValues[qItem.key]
                                    : row.item.quarterlyAmounts?.[qItem.key];
                                  const qNumeric = typeof qVal === 'number' && !isNaN(qVal) ? Math.round(qVal) : 0;
                                  const cellKey = `${selectedYear}:${row.id}:${qItem.key}`;
                                  const isExplicitZero = qNumeric === 0 && Boolean(explicitlyFilledCells[cellKey]);
                                  const isFilled = qNumeric > 0 || isExplicitZero;
                                  return (
                                    <td
                                      key={qItem.key}
                                      colSpan={3}
                                      className={`px-1.5 py-1 whitespace-nowrap transition-colors border-e border-black/10 ${
                                        isFilled ? 'bg-[#88eb99]' : 'bg-white'
                                      }`}
                                    >
                                      <TablePriceCellInput
                                        value={qVal}
                                        onChange={(val) => {
                                          markCellFilled(cellKey, val !== '');
                                          if (row.onQuarterlyChange) {
                                            row.onQuarterlyChange(qItem.key, val);
                                          } else {
                                            handleCardQuarterlyChange(row.item, qItem.key, val);
                                          }
                                        }}
                                        ariaLabel={`${row.label} — ${qItem.full}`}
                                        prefixLabel={qItem.label}
                                        suffix={t.currency}
                                        textColorClass={row.colorClass}
                                        focusRingClass={row.focusRingClass}
                                        align="center"
                                        isExplicitZero={isExplicitZero}
                                      />
                                    </td>
                                  );
                                })}

                              {row.mode === 'annual' && (() => {
                                const annualNumeric = typeof row.item.amount === 'number' && !isNaN(row.item.amount) ? Math.round(row.item.amount) : 0;
                                const cellKey = `${selectedYear}:${row.id}:annual`;
                                const isExplicitZero = annualNumeric === 0 && Boolean(explicitlyFilledCells[cellKey]);
                                const isFilled = annualNumeric > 0 || isExplicitZero;
                                return (
                                  <td
                                    colSpan={12}
                                    className={`px-2 py-1.5 border-e border-black/10 transition-colors ${
                                      isFilled ? 'bg-[#96d1e1]' : 'bg-white'
                                    }`}
                                  >
                                    <div className="max-w-xs">
                                      <TablePriceCellInput
                                        value={row.item.amount}
                                        onChange={(val) => {
                                          markCellFilled(cellKey, val !== '');
                                          handleCardAnnualPriceChange(row.item, val);
                                        }}
                                        ariaLabel={`${row.label} — ${ui.charges.annualAmount}`}
                                        prefixLabel={ui.charges.annual}
                                        suffix={`${t.currency} / ${ui.charges.perYearShort}`}
                                        textColorClass={row.colorClass}
                                        focusRingClass={row.focusRingClass}
                                        align="right"
                                        isExplicitZero={isExplicitZero}
                                      />
                                    </div>
                                  </td>
                                );
                              })()}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </section>

              {/* ================= 2. BILAN DES CHARGES (JOURNALIER / MENSUEL / ANNUEL) ================= */}
              <section aria-label={ui.charges.summaryTitle} className="w-full shrink-0 space-y-2.5">
                <div className="flex items-center gap-2 px-1">
                  <LayoutGrid size={14} className="text-[#0e7490] shrink-0" aria-hidden="true" />
                  <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-700 leading-none whitespace-nowrap">
                    {ui.charges.summaryTitle}
                  </h2>
                </div>

                {/* 3 cartes indépendantes et bien espacées */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
                  {/* 1. Charges par jour (Cyan) */}
                  <div className="rounded-2xl px-4 py-3.5 xl:px-5 xl:py-4 flex items-center justify-between gap-4 bg-gradient-to-br from-[#e0f4fa] via-[#edf9fc] to-[#d6eff7] border border-[#9bd6e6]/80 border-b-[4px] border-b-[#0e7490] shadow-[0_12px_22px_-12px_rgba(14,116,144,0.28),inset_0_1px_0_rgba(255,255,255,0.95)] transition-colors hover:from-[#d7f0f8] hover:to-[#cceaf4]">
                    <div className="flex items-center gap-2.5 xl:gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-white/95 border border-[#9bd6e6] text-[#0e7490] shadow-2xs flex items-center justify-center shrink-0">
                        <Clock size={16} aria-hidden="true" />
                      </div>
                      <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#0c566b] leading-tight whitespace-nowrap">
                        {ui.charges.perDay}
                      </p>
                    </div>
                    <div className="shrink-0 text-right flex items-baseline gap-1 whitespace-nowrap">
                      <span className="font-mono tabular-nums text-lg xl:text-[22px] font-black text-[#0b4254] leading-none">
                        {totalDay.toLocaleString('fr-FR')}
                      </span>
                      <span className="text-[11px] font-extrabold text-[#0e7490]">
                        {t.currency}
                      </span>
                    </div>
                  </div>

                  {/* 2. Charges par mois (Émeraude) */}
                  <div className="rounded-2xl px-4 py-3.5 xl:px-5 xl:py-4 flex items-center justify-between gap-4 bg-gradient-to-br from-[#dcfce7] via-[#ecfdf5] to-[#ccf5dc] border border-emerald-300/80 border-b-[4px] border-b-emerald-600 shadow-[0_12px_22px_-12px_rgba(5,150,105,0.28),inset_0_1px_0_rgba(255,255,255,0.95)] transition-colors hover:from-[#d1f8df] hover:to-[#bfefd2]">
                    <div className="flex items-center gap-2.5 xl:gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-white/95 border border-emerald-300 text-emerald-700 shadow-2xs flex items-center justify-center shrink-0">
                        <Calendar size={16} aria-hidden="true" />
                      </div>
                      <p className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-800 leading-tight whitespace-nowrap">
                        {ui.charges.perMonth}
                      </p>
                    </div>
                    <div className="shrink-0 text-right flex items-baseline gap-1 whitespace-nowrap">
                      <span className="font-mono tabular-nums text-lg xl:text-[22px] font-black text-emerald-800 leading-none">
                        {totalMonth.toLocaleString('fr-FR')}
                      </span>
                      <span className="text-[11px] font-extrabold text-emerald-600">
                        {t.currency}
                      </span>
                    </div>
                  </div>

                  {/* 3. Charges par an (Rose) */}
                  <div className="rounded-2xl px-4 py-3.5 xl:px-5 xl:py-4 flex items-center justify-between gap-4 bg-gradient-to-br from-[#ffe4e6] via-[#fff1f2] to-[#ffd8dc] border border-rose-300/80 border-b-[4px] border-b-rose-600 shadow-[0_12px_22px_-12px_rgba(225,29,72,0.28),inset_0_1px_0_rgba(255,255,255,0.95)] transition-colors hover:from-[#ffd9dd] hover:to-[#ffccd2]">
                    <div className="flex items-center gap-2.5 xl:gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-white/95 border border-rose-300 text-rose-700 shadow-2xs flex items-center justify-center shrink-0">
                        <Wallet size={16} aria-hidden="true" />
                      </div>
                      <p className="text-[11px] font-extrabold uppercase tracking-wider text-rose-800 leading-tight whitespace-nowrap">
                        {ui.charges.perYear}
                      </p>
                    </div>
                    <div className="shrink-0 text-right flex items-baseline gap-1 whitespace-nowrap">
                      <span className="font-mono tabular-nums text-lg xl:text-[22px] font-black text-rose-800 leading-none">
                        {totalYear.toLocaleString('fr-FR')}
                      </span>
                      <span className="text-[11px] font-extrabold text-rose-600">
                        {t.currency}
                      </span>
                    </div>
                  </div>
                </div>
              </section>
            </div>

          </div>
        </div>
      </div>
      </div>

      {/* Bouton Nouvelle charge fixé en bas à gauche */}
      <button
        type="button"
        onClick={() => {
          handleCancelEdit();
          setIsAddModalOpen(true);
        }}
        className={`absolute bottom-4 left-3 sm:left-5 lg:left-6 z-20 w-[calc(100%-5.5rem)] sm:w-[290px] xl:w-[320px] inline-flex h-[60px] items-center justify-center gap-1.5 px-4 rounded-xl active:scale-95 font-bold text-xs transition-all cursor-pointer border shadow-md whitespace-nowrap print:hidden ${appTheme.settingsSaveBtn}`}
      >
        <Plus size={14} className="stroke-[2.5]" />
        <span>{t.btnNewCharge}</span>
      </button>

      {/* MODALE DE CONFIRMATION DE SUPPRESSION */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="fixed inset-0 -z-10" onClick={() => setDeleteConfirm(null)} />
          <div className="w-full max-w-sm bg-white rounded-3xl shadow-2xl border border-slate-200 p-6 text-center space-y-4 animate-in zoom-in-95 duration-150">
            <div className="w-14 h-14 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto shadow-2xs">
              <Trash2 size={26} className="stroke-[2.2]" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900">
                {deleteConfirm.title}
              </h3>
              <p className="text-xs text-slate-500 mt-1.5 font-medium leading-relaxed">
                {deleteConfirm.message}
              </p>
            </div>
            <div className="flex items-center justify-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeleteConfirm(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={deleteConfirm.onConfirm}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 active:scale-95 text-white text-xs font-black shadow-md shadow-rose-600/20 transition-all cursor-pointer flex items-center gap-1.5"
              >
                <Trash2 size={13} />
                <span>{lang === 'ar' ? 'حذف' : (lang === 'en' ? 'Delete' : 'Supprimer')}</span>
              </button>
            </div>
          </div>
        </div>
      )}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-3 sm:p-5 overflow-y-auto animate-in fade-in duration-100">
          <div className="bg-white rounded-3xl shadow-2xl border-2 border-slate-200 w-full max-w-3xl my-auto overflow-hidden animate-in zoom-in-95 duration-150" dir={isRtl ? 'rtl' : 'ltr'}>
            
            {/* Header */}
            <div className={`px-6 py-4 sm:px-7 sm:py-5 ${appTheme.settingsHeaderBg} text-white flex items-center justify-between shadow-xs`}>
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center text-white border border-white/25">
                  <Wallet size={20} />
                </div>
                <div>
                  <h3 className="font-extrabold text-base sm:text-xl tracking-tight text-white">
                    {editingId ? `${label?.trim() || t.editModalTitle} (${selectedYear})` : `${t.addModalTitle} (${selectedYear})`}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCancelEdit}
                className="w-9 h-9 rounded-xl bg-white/15 hover:bg-rose-600 text-white flex items-center justify-center transition-all cursor-pointer border border-white/20"
                title={t.close || 'Fermer'}
              >
                <X size={18} />
              </button>
            </div>

            {/* Formulaire */}
            <form onSubmit={handleSubmit} className="p-6 sm:p-7 space-y-5 sm:space-y-6 max-h-[85vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
                <div className="sm:col-span-7 md:col-span-8">
                  <label className="block text-sm sm:text-[15px] font-extrabold text-slate-900 mb-2">
                    {t.itemLabel}
                  </label>
                  <input
                    type="text"
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                    placeholder={t.itemPlaceholder}
                    className="w-full px-4 py-3 text-sm sm:text-base font-bold text-slate-950 rounded-xl border-2 border-slate-300 focus:border-blue-600 focus:ring-4 focus:ring-blue-100 placeholder:text-slate-500 placeholder:font-medium outline-none transition-all"
                    required
                  />
                </div>

                <div className="sm:col-span-5 md:col-span-4">
                  <label className="block text-sm sm:text-[15px] font-extrabold text-slate-900 mb-2">
                    {t.periodicityLabel}
                  </label>
                  <select
                    value={periodicity}
                    onChange={(e) => setPeriodicity(e.target.value as any)}
                    className="w-full px-4 py-3 text-sm sm:text-base font-bold text-slate-950 rounded-xl border-2 border-slate-300 focus:border-blue-600 focus:ring-4 focus:ring-blue-100 bg-white outline-none cursor-pointer transition-all"
                  >
                    <option value="monthly">{t.optMonthly}</option>
                    <option value="quarterly">{t.optQuarterly}</option>
                    <option value="annual">{t.optAnnual}</option>
                  </select>
                </div>
              </div>

              {/* Saisie montant selon périodicité */}
              {periodicity === 'monthly' ? (
                <div className="p-5 rounded-2xl bg-blue-50/80 border-2 border-blue-200 space-y-4">
                  <div>
                    <label className="block text-sm sm:text-[15px] font-extrabold text-slate-900 mb-2">
                      {t.monthlyAmountLabel}
                    </label>
                    <FormattedPriceInput
                      value={monthlyRent}
                      onChange={(cleanVal) => {
                        setMonthlyRent(cleanVal);
                        const m = parseFloat(cleanVal) || 0;
                        setAmount((m * 12).toString());
                      }}
                      suffix={t.suffixMonth}
                      suffixColorClass="text-blue-900"
                      borderColorClass="border-blue-400 focus-within:border-blue-700 focus-within:ring-blue-100"
                      isLarge={true}
                      isRtl={isRtl}
                      autoFocus
                    />
                  </div>
                  <div className="pt-3 border-t border-blue-200/80 flex items-center justify-between gap-3">
                    <span className="text-sm sm:text-base font-bold text-slate-900">
                      {t.totalAnnualCalculated}
                    </span>
                    <PriceDisplayBadge
                      amount={(parseFloat(monthlyRent) || 0) * 12}
                      suffix={t.currency}
                      isRtl={isRtl}
                      className="text-lg sm:text-xl font-extrabold text-blue-950 bg-white px-4 py-1.5 rounded-xl border border-blue-300 shadow-2xs"
                    />
                  </div>
                </div>
              ) : periodicity === 'quarterly' ? (
                <div className="p-5 rounded-2xl bg-amber-50/80 border-2 border-amber-200 space-y-4">
                  <label className="block text-sm sm:text-[15px] font-extrabold text-slate-900">
                    {t.quarterlyAmountLabel}
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {[
                      { label: t.trimestre1, val: q1, set: setQ1 },
                      { label: t.trimestre2, val: q2, set: setQ2 },
                      { label: t.trimestre3, val: q3, set: setQ3 },
                      { label: t.trimestre4, val: q4, set: setQ4 },
                    ].map((qObj, idx) => (
                      <div key={idx} className="flex flex-col gap-1.5">
                        <span className="text-xs sm:text-sm font-extrabold text-amber-950 block px-1">{qObj.label}</span>
                        <FormattedPriceInput
                          value={qObj.val}
                          onChange={(cleanVal) => qObj.set(cleanVal)}
                          suffix={t.currency}
                          suffixColorClass="text-amber-900"
                          borderColorClass="border-amber-300 focus-within:border-amber-600 focus-within:ring-amber-100"
                          isCompact={true}
                          isRtl={isRtl}
                        />
                      </div>
                    ))}
                  </div>
                  <div className="pt-3 border-t border-amber-200/80 flex items-center justify-between gap-3">
                    <span className="text-sm sm:text-base font-bold text-slate-900">
                      {t.totalAnnualCalculated}
                    </span>
                    <PriceDisplayBadge
                      amount={(parseFloat(q1) || 0) + (parseFloat(q2) || 0) + (parseFloat(q3) || 0) + (parseFloat(q4) || 0)}
                      suffix={t.currency}
                      isRtl={isRtl}
                      className="text-lg sm:text-xl font-extrabold text-amber-950 bg-white px-4 py-1.5 rounded-xl border border-amber-300 shadow-2xs"
                    />
                  </div>
                </div>
              ) : (
                <div className="p-5 rounded-2xl bg-emerald-50/80 border-2 border-emerald-200 space-y-2.5">
                  <label className="block text-sm sm:text-[15px] font-extrabold text-slate-900">
                    {t.annualAmountLabel}
                  </label>
                  <FormattedPriceInput
                    value={amount}
                    onChange={(cleanVal) => setAmount(cleanVal)}
                    suffix={t.suffixYear}
                    suffixColorClass="text-emerald-900"
                    borderColorClass="border-emerald-400 focus-within:border-emerald-700 focus-within:ring-emerald-100"
                    isLarge={true}
                    isRtl={isRtl}
                    autoFocus
                  />
                </div>
              )}

              {/* Boutons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="px-5 py-2.5 rounded-xl text-sm sm:text-base font-bold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 transition-all cursor-pointer"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  className={`px-6 py-2.5 rounded-xl font-extrabold text-sm sm:text-base active:scale-95 transition-all cursor-pointer border flex items-center gap-2 ${appTheme.settingsSaveBtn}`}
                >
                  <CheckCircle2 size={17} />
                  <span>{editingId ? t.btnUpdate : t.btnAdd}</span>
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default ClinicChargesModal;
