import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useCurrency, useSettings, APP_THEME_PALETTES, normalizeAppColorTheme } from '../context/SettingsContext';
import { getTranslation } from '../lib/translations';
import { 
  X,
  Package, 
  Plus, 
  Trash2, 
  Calendar, 
  Building, 
  Edit2,
  Pencil,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

export interface ConsommableItem {
  id: string;
  date: string; // YYYY-MM-DD
  label: string; // Qu'est-ce qu'on a acheté (Désignation)
  amount: number; // Prix d'achat en DA
  quantity: number; // Quantité
  supplier?: string; // Fournisseur / Dépôt dentaire
  notes?: string; // Remarques optionnelles
}

export const I18N_CONSOMMABLES: Record<string, any> = {
  fr: {
    addTitle: "Enregistrer un nouvel achat de consommable",
    editTitle: "Modifier l'achat de consommable",
    badgeConsommable: "Consommable",
    badgeEdit: "Édition",
    cancel: "Annuler",
    dateLabel: "Date de l'achat",
    itemLabel: "Article / Désignation",
    itemOptional: "(optionnel)",
    itemPlaceholder: "Ex: Composite A2, Boîte de gants...",
    priceLabel: "Prix d'achat total (DA)",
    supplierPlaceholder: "Fournisseur / Dépôt dentaire (optionnel)...",
    btnAdd: "Ajouter cet achat",
    btnUpdate: "Valider les modifications",
    totalCardTitle: "Total des consommables",
    totalCardSubtitle: "Dépenses cumulées sur la période",
    periodBadge: "Période",
    cumulativeTotal: "Total cumulé :",
    thisMonth: "Ce mois-ci",
    thisYear: (y: number) => `Année ${y}`,
    allHistory: "Tout l'historique",
    searchPlaceholder: "Rechercher un article ou fournisseur...",
    colDate: "Date",
    colItem: "Article / Désignation",
    colSupplier: "Fournisseur",
    colPrice: "Prix d'achat",
    colActions: "Actions",
    btnNewPurchase: "Nouvel achat",
    emptyState: "Aucun achat de consommable enregistré pour cette période.",
    emptyStateSub: "Cliquez sur 'Nouvel achat' pour ajouter vos achats de matériel et fournitures.",
    toastAdded: "Achat de consommable enregistré",
    toastUpdated: "Consommable modifié avec succès",
    currency: "DA",
    modalTitle: "Consommables du cabinet",
    printTooltip: "Imprimer le relevé des consommables",
    closeTooltip: "Fermer"
  },
  ar: {
    addTitle: "تسجيل شراء مستهلكات جديدة",
    editTitle: "تعديل شراء المستهلكات",
    badgeConsommable: "مستهلكات",
    badgeEdit: "تعديل",
    cancel: "إلغاء",
    dateLabel: "تاريخ الشراء",
    itemLabel: "المادة / التعيين",
    itemOptional: "(اختياري)",
    itemPlaceholder: "مثال: كومبوزيت A2، علبة قفازات...",
    priceLabel: "سعر الشراء الإجمالي (دج)",
    supplierPlaceholder: "المورد / مستودع طب الأسنان (اختياري)...",
    btnAdd: "إضافة هذا الشراء",
    btnUpdate: "تأكيد التعديلات",
    totalCardTitle: "إجمالي المستهلكات",
    totalCardSubtitle: "المصاريف المتراكمة خلال الفترة",
    periodBadge: "الفترة",
    cumulativeTotal: "المجموع التراكمي :",
    thisMonth: "هذا الشهر",
    thisYear: (y: number) => `سنة ${y}`,
    allHistory: "كامل السجل",
    searchPlaceholder: "بحث عن مادة أو مورد...",
    colDate: "التاريخ",
    colItem: "المادة / التعيين",
    colSupplier: "المورد",
    colPrice: "سعر الشراء",
    colActions: "الإجراءات",
    emptyState: "لا توجد مشتريات مستهلكات مسجلة لهذه الفترة.",
    emptyStateSub: "استخدم النموذج أعلاه لإضافة مشترياتك من المواد والمستلزمات الطبية.",
    toastAdded: "تم تسجيل شراء المستهلكات بنجاح",
    toastUpdated: "تم تعديل المستهلكات بنجاح",
    currency: "دج",
    modalTitle: "مستهلكات العيادة",
    printTooltip: "طباعة كشف المستهلكات",
    closeTooltip: "إغلاق"
  },
  en: {
    addTitle: "Record new consumable purchase",
    editTitle: "Edit consumable purchase",
    badgeConsommable: "Consumable",
    badgeEdit: "Editing",
    cancel: "Cancel",
    dateLabel: "Purchase Date",
    itemLabel: "Item / Description",
    itemOptional: "(optional)",
    itemPlaceholder: "Ex: Composite A2, Box of gloves...",
    priceLabel: "Total Purchase Price (DA)",
    supplierPlaceholder: "Supplier / Dental depot (optional)...",
    btnAdd: "Add this purchase",
    btnUpdate: "Save modifications",
    totalCardTitle: "Total Consumables",
    totalCardSubtitle: "Cumulative expenses for period",
    periodBadge: "Period",
    cumulativeTotal: "Cumulative Total:",
    thisMonth: "This Month",
    thisYear: (y: number) => `Year ${y}`,
    allHistory: "All History",
    searchPlaceholder: "Search item or supplier...",
    colDate: "Date",
    colItem: "Item / Description",
    colSupplier: "Supplier",
    colPrice: "Purchase Price",
    colActions: "Actions",
    emptyState: "No consumable purchases recorded for this period.",
    emptyStateSub: "Use the form above to add your supplies and dental equipment.",
    toastAdded: "Consumable purchase recorded",
    toastUpdated: "Consumable updated successfully",
    currency: "DA",
    modalTitle: "Clinic Consumables",
    printTooltip: "Print consumables summary",
    closeTooltip: "Close"
  }
};

export interface ConsommablesViewProps {
  onClose?: () => void;
  onMinimize?: () => void;
  onShowToast?: (toast: { show: boolean; message: string }) => void;
  onExpenseAdded?: (expense: { id: string; label: string; amount: number; date: string }) => void;
  lang?: 'fr' | 'ar' | 'en';
}

export const ConsommablesView: React.FC<ConsommablesViewProps> = ({
  onClose,
  onShowToast,
  onExpenseAdded,
  lang = 'fr'
}) => {
  const activeCurrency = useCurrency(lang);
  const ui = useMemo(() => getTranslation(lang).sharedUi, [lang]);
  const baseT = I18N_CONSOMMABLES[lang || 'fr'] || I18N_CONSOMMABLES.fr;
  const t = useMemo(() => ({
    ...baseT,
    currency: activeCurrency,
    priceLabel: String(baseT.priceLabel || '').replace(/\bDA\b|دج/g, activeCurrency),
  }), [baseT, activeCurrency]);
  const isRtl = lang === 'ar';
  const todayStr = new Date().toISOString().substring(0, 10);

  // Génération de consommables simulés pour le mois en cours et le mois précédent
  const getInitialSimulatedConsommables = (): ConsommableItem[] => {
    const prevDate = new Date();
    prevDate.setMonth(prevDate.getMonth() - 1);
    const pYear = prevDate.getFullYear();
    const pMonth = String(prevDate.getMonth() + 1).padStart(2, '0');
    const cYear = new Date().getFullYear();
    const cMonth = String(new Date().getMonth() + 1).padStart(2, '0');

    return [
      // 1. Achats de ce mois-ci (Mois en cours)
      { id: 'cons-this-1', date: `${cYear}-${cMonth}-27`, label: "Composite A2 universel & Résine flow", amount: 5000, quantity: 1, supplier: "Dépôt Dentaire Moderne" },
      { id: 'cons-this-2', date: `${cYear}-${cMonth}-27`, label: "Boîte de gants d'examen nitrile (x100)", amount: 3000, quantity: 1, supplier: "Comptoir Médical" },
      { id: 'cons-this-3', date: `${cYear}-${cMonth}-22`, label: "Cartouches anesthésiques Articaïne 4% (x50)", amount: 9500, quantity: 1, supplier: "Pharma Dental Algérie" },
      { id: 'cons-this-4', date: `${cYear}-${cMonth}-15`, label: "Fraises diamantées FG & Rouleaux salivaires", amount: 4200, quantity: 1, supplier: "Dépôt Dentaire El Bahdja" },
      { id: 'cons-this-5', date: `${cYear}-${cMonth}-08`, label: "Hypochlorite de sodium 3% & Canules d'aspiration", amount: 3800, quantity: 1, supplier: "Dépôt Médical" },

      // 2. Achats du mois passé (Mois précédent)
      { id: 'cons-prev-1', date: `${pYear}-${pMonth}-24`, label: "Alginate de prise rapide & Porte-empreintes", amount: 6400, quantity: 1, supplier: "Dépôt Dentaire Moderne" },
      { id: 'cons-prev-2', date: `${pYear}-${pMonth}-18`, label: "Ciment d'obturation CVI & Acide de mordançage", amount: 8200, quantity: 1, supplier: "Pharma Dental Algérie" },
      { id: 'cons-prev-3', date: `${pYear}-${pMonth}-12`, label: "Boîte d'aiguilles dentaires 30G & Masques chirurgicaux", amount: 4500, quantity: 1, supplier: "Comptoir Médical" },
      { id: 'cons-prev-4', date: `${pYear}-${pMonth}-05`, label: "Kit de polissage composite & Disques abrasifs", amount: 5600, quantity: 1, supplier: "Dépôt Dentaire El Bahdja" },
    ];
  };

  const [items, setItems] = useState<ConsommableItem[]>(() => {
    try {
      const saved = localStorage.getItem('clinic_consommables_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const prevDate = new Date();
          prevDate.setMonth(prevDate.getMonth() - 1);
          const pPrefix = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`;
          const hasPrevMonth = parsed.some((it: any) => it.date && it.date.startsWith(pPrefix));
          
          // Si l'utilisateur n'avait que les entrées placeholders "Achat consommable"
          const isGenericOnly = parsed.every((it: any) => it.label === 'Achat consommable' || !it.label);

          if (isGenericOnly || !hasPrevMonth) {
            const defaults = getInitialSimulatedConsommables();
            if (isGenericOnly) {
              localStorage.setItem('clinic_consommables_v1', JSON.stringify(defaults));
              return defaults;
            }
            const prevMonthItems = defaults.filter(d => d.date.startsWith(pPrefix));
            const merged = [...parsed, ...prevMonthItems];
            localStorage.setItem('clinic_consommables_v1', JSON.stringify(merged));
            return merged;
          }
          return parsed;
        }
      }
    } catch (e) {
      console.error('Erreur chargement consommables:', e);
    }
    const initialData = getInitialSimulatedConsommables();
    try {
      localStorage.setItem('clinic_consommables_v1', JSON.stringify(initialData));
    } catch {}
    return initialData;
  });

  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [selectedMonthIndex, setSelectedMonthIndex] = useState<number>(() => new Date().getMonth());
  const [isYearDropdownOpen, setIsYearDropdownOpen] = useState<boolean>(false);
  const yearDropdownRef = useRef<HTMLDivElement>(null);

  // États du formulaire d'ajout
  const [date, setDate] = useState<string>(todayStr);
  const [label, setLabel] = useState<string>('');
  const [amount, setAmount] = useState<string>('');
  const [supplier, setSupplier] = useState<string>('');
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const priceInputRef = useRef<HTMLInputElement>(null);

  // États de la modale contextuelle de modification
  const [editingItem, setEditingItem] = useState<ConsommableItem | null>(null);
  const [editDate, setEditDate] = useState<string>(todayStr);
  const [editLabel, setEditLabel] = useState<string>('');
  const [editAmount, setEditAmount] = useState<string>('');
  const [editSupplier, setEditSupplier] = useState<string>('');
  const editPriceInputRef = useRef<HTMLInputElement>(null);

  const formatDigitsDisplay = (val: string) => {
    if (!val) return '';
    const clean = String(val).replace(/\s+/g, '').replace(/[^\d]/g, '');
    if (!clean) return '';
    const num = parseInt(clean, 10);
    return isNaN(num) ? '' : num.toLocaleString('fr-FR');
  };

  const formattedAmountDisplay = useMemo(() => formatDigitsDisplay(amount), [amount]);
  const formattedEditAmountDisplay = useMemo(() => formatDigitsDisplay(editAmount), [editAmount]);

  const handleFormattedDigitChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (val: string) => void,
    inputRef: React.RefObject<HTMLInputElement | null>
  ) => {
    const input = e.target;
    const raw = input.value;
    const selectionEnd = input.selectionEnd ?? raw.length;
    const distanceToRight = raw.length - selectionEnd;
    const cleanDigits = raw.replace(/\s+/g, '').replace(/[^\d]/g, '');

    if (cleanDigits === '') {
      setter('');
      return;
    }

    const num = parseInt(cleanDigits, 10);
    if (isNaN(num)) {
      setter('');
      return;
    }

    const formatted = num.toLocaleString('fr-FR');
    setter(cleanDigits);

    requestAnimationFrame(() => {
      if (inputRef.current) {
        const newPos = Math.max(0, formatted.length - distanceToRight);
        inputRef.current.setSelectionRange(newPos, newPos);
      }
    });
  };

  // Sauvegarder dans localStorage
  useEffect(() => {
    try {
      localStorage.setItem('clinic_consommables_v1', JSON.stringify(items));
    } catch (e) {
      console.error('Erreur sauvegarde consommables:', e);
    }
  }, [items]);

  // Ajouter un nouveau consommable depuis la barre latérale
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = parseFloat(amount);
    if (isNaN(numericAmount) || numericAmount <= 0) return;
    const finalLabel = label.trim() || 'Achat consommable';

    const finalDate = date || todayStr;
    const newItem: ConsommableItem = {
      id: Date.now().toString(),
      date: finalDate,
      label: finalLabel,
      amount: numericAmount,
      quantity: 1,
      supplier: supplier.trim() || undefined
    };
    setItems(prev => [newItem, ...prev]);

    const itemYear = parseInt(finalDate.slice(0, 4), 10);
    const itemMonth = parseInt(finalDate.slice(5, 7), 10) - 1;
    if (!isNaN(itemYear)) {
      setSelectedYear(itemYear);
    }
    if (!isNaN(itemMonth) && itemMonth >= 0 && itemMonth < 12) {
      setSelectedMonthIndex(itemMonth);
    }

    // Informer le parent pour la comptabilité globale si nécessaire
    if (onExpenseAdded) {
      onExpenseAdded({
        id: newItem.id,
        label: `Consommable: ${newItem.label}`,
        amount: newItem.amount,
        date: new Date().toLocaleDateString('fr-FR')
      });
    }

    if (onShowToast) {
      onShowToast({ show: true, message: t.toastAdded });
    }

    // Réinitialiser le formulaire d'ajout
    setLabel('');
    setAmount('');
    setSupplier('');
    setIsAddModalOpen(false);
  };

  const handleEdit = (item: ConsommableItem) => {
    setEditingItem(item);
    setEditDate(item.date || todayStr);
    setEditLabel(item.label === 'Achat consommable' ? '' : item.label);
    setEditAmount(String(item.amount || ''));
    setEditSupplier(item.supplier || '');
    requestAnimationFrame(() => {
      editPriceInputRef.current?.focus();
      editPriceInputRef.current?.select();
    });
  };

  const handleCancelEdit = () => {
    setEditingItem(null);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    const numericAmount = parseFloat(editAmount);
    if (isNaN(numericAmount) || numericAmount <= 0) return;
    const finalLabel = editLabel.trim() || 'Achat consommable';

    const finalEditDate = editDate || todayStr;
    setItems(prev => prev.map(item => item.id === editingItem.id ? {
      ...item,
      date: finalEditDate,
      label: finalLabel,
      amount: numericAmount,
      quantity: item.quantity || 1,
      supplier: editSupplier.trim() || undefined
    } : item));

    const editedYear = parseInt(finalEditDate.slice(0, 4), 10);
    const editedMonth = parseInt(finalEditDate.slice(5, 7), 10) - 1;
    if (!isNaN(editedYear)) {
      setSelectedYear(editedYear);
    }
    if (!isNaN(editedMonth) && editedMonth >= 0 && editedMonth < 12) {
      setSelectedMonthIndex(editedMonth);
    }

    setEditingItem(null);
    if (onShowToast) {
      onShowToast({ show: true, message: "Consommable modifié avec succès" });
    }
  };

  const [itemToDelete, setItemToDelete] = useState<ConsommableItem | null>(null);

  useEffect(() => {
    if (!editingItem && !itemToDelete && !isAddModalOpen) return;
    const handlePopupEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopImmediatePropagation();
        if (itemToDelete) {
          setItemToDelete(null);
        } else if (editingItem) {
          setEditingItem(null);
        } else if (isAddModalOpen) {
          setIsAddModalOpen(false);
        }
      }
    };
    window.addEventListener('keydown', handlePopupEscape, true);
    return () => window.removeEventListener('keydown', handlePopupEscape, true);
  }, [editingItem, itemToDelete, isAddModalOpen]);

  const confirmDelete = () => {
    if (!itemToDelete) return;
    setItems(prev => prev.filter(item => item.id !== itemToDelete.id));
    if (editingItem?.id === itemToDelete.id) {
      handleCancelEdit();
    }
    if (onShowToast) {
      onShowToast({ show: true, message: "Achat supprimé avec succès" });
    }
    setItemToDelete(null);
  };

  useEffect(() => {
    if (!isYearDropdownOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (yearDropdownRef.current && !yearDropdownRef.current.contains(e.target as Node)) {
        setIsYearDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isYearDropdownOpen]);

  const availableYears = useMemo(() => {
    const yearsSet = new Set<number>();
    for (let y = currentYear; y >= 2020; y--) {
      yearsSet.add(y);
    }
    items.forEach(it => {
      if (it.date) {
        const yr = parseInt(it.date.slice(0, 4), 10);
        if (!isNaN(yr) && yr > 2000 && yr <= currentYear) yearsSet.add(yr);
      }
    });
    if (selectedYear <= currentYear) {
      yearsSet.add(selectedYear);
    }
    return Array.from(yearsSet).sort((a, b) => b - a);
  }, [items, currentYear, selectedYear]);

  // Liste des achats de l'année sélectionnée regroupés par mois (du plus récent au plus ancien)
  const filteredItems = useMemo(() => {
    const yearPrefix = `${selectedYear}-`;
    const indexed = items
      .map((item, idx) => ({ item, idx }))
      .filter(({ item }) => (item.date || '').startsWith(yearPrefix));
    indexed.sort((a, b) => {
      const mA = (a.item.date || '').slice(0, 7);
      const mB = (b.item.date || '').slice(0, 7);
      if (mA !== mB) return mB.localeCompare(mA);
      return a.idx - b.idx;
    });
    return indexed.map(entry => entry.item);
  }, [items, selectedYear]);

  const formatDateDisplay = (dateStr: string) => {
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      const [y, m, d] = dateStr.split('-');
      return `${d}/${m}/${y}`;
    }
    return dateStr || '—';
  };

  const monthsSummary = useMemo(() => {
    const buckets = Array.from({ length: 12 }, (_, mIdx) => {
      const mStr = String(mIdx + 1).padStart(2, '0');
      const monthName = ui.months[mIdx] || mStr;
      return {
        monthIndex: mIdx,
        monthKey: `${selectedYear}-${mStr}`,
        monthName,
        monthLabel: `${monthName} ${selectedYear}`,
        items: [] as ConsommableItem[],
        monthTotal: 0,
      };
    });

    filteredItems.forEach((item) => {
      const monthKey = (item.date || '').slice(0, 7);
      if (!/^\d{4}-\d{2}$/.test(monthKey)) return;
      const mIdx = parseInt(monthKey.slice(5, 7), 10) - 1;
      if (mIdx < 0 || mIdx >= 12) return;
      buckets[mIdx].items.push(item);
      buckets[mIdx].monthTotal += item.amount || 0;
    });

    return buckets;
  }, [filteredItems, selectedYear, ui.months]);

  const activeMonth = monthsSummary[selectedMonthIndex] || monthsSummary[0];

  // Totaux calculés
  const totals = useMemo(() => {
    const totalAmount = filteredItems.reduce((acc, item) => acc + (item.amount || 0), 0);
    const totalQuantity = filteredItems.reduce((acc, item) => acc + (item.quantity || 1), 0);
    const count = filteredItems.length;

    return {
      totalAmount,
      totalQuantity,
      count
    };
  }, [filteredItems]);

  const { receptionSettings } = useSettings();
  const appTheme = APP_THEME_PALETTES[normalizeAppColorTheme(receptionSettings?.interfaceConfig?.doctor?.appColorTheme)];

  return (
    <div className={`relative w-full h-full flex flex-col overflow-hidden ${appTheme.pageBgClass} select-none transition-colors duration-300`} dir={isRtl ? 'rtl' : 'ltr'}>
      {/* Corps principal */}
      <div className={`flex-1 flex flex-row min-h-0 overflow-hidden ${appTheme.pageBgClass} transition-colors duration-300`} dir={isRtl ? 'rtl' : 'ltr'}>

      {/* ZONE PRINCIPALE */}
      <div className="flex-1 flex flex-col h-full min-w-0 overflow-hidden" dir={isRtl ? 'rtl' : 'ltr'}>

        {/* Contenu défilant pleine largeur façon Rappels */}
        <div className={`flex-1 overflow-y-auto overscroll-contain w-full ${appTheme.pageBgClass} custom-scrollbar transition-colors duration-300`}>
          <div className="w-full px-3 sm:px-5 lg:px-6 pt-6 sm:pt-8 lg:pt-10 pb-36 sm:pb-24 space-y-3" dir={isRtl ? 'rtl' : 'ltr'}>

            {/* Mise en page en deux colonnes : Année + 12 mois + total alignés en haut avec le tableau */}
            <div
              className="grid grid-cols-1 lg:grid-cols-[290px_minmax(0,1fr)] xl:grid-cols-[320px_minmax(0,1fr)] gap-x-4 gap-y-3 items-stretch"
              dir="ltr"
            >
              {/* Colonne gauche : Sélecteur d'année + Grille des 12 mois (2 colonnes x 6 lignes) */}
              <div className="relative self-start flex flex-col gap-3 w-full">
                {/* Sélecteur d'année pleine largeur au-dessus des mois */}
                <div className="relative w-full" ref={yearDropdownRef}>
                  <button
                    type="button"
                    onClick={() => setIsYearDropdownOpen((prev) => !prev)}
                    aria-haspopup="listbox"
                    aria-expanded={isYearDropdownOpen}
                    aria-label={ui.chooseYear}
                    title={ui.chooseYear}
                    className="w-full inline-flex items-center justify-center gap-2 h-9 px-3 rounded-xl bg-white/95 hover:bg-white text-[#0f172b] border border-slate-300/80 shadow-xs text-xs sm:text-[13px] font-black uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0e7490]/40"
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
                      className="absolute top-full mt-2 left-0 right-0 z-50 bg-white rounded-xl shadow-xl border border-[#D5E0EB] py-1.5 max-h-64 overflow-y-auto normal-case tracking-normal"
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

                <div
                  role="tablist"
                  aria-label="Mois de l'année"
                  className="grid grid-cols-2 gap-2.5"
                >
                {monthsSummary.map((month) => {
                  const isSelected = month.monthIndex === activeMonth.monthIndex;
                  const count = month.items.length;
                  const hasItems = month.monthTotal > 0 || count > 0;

                  const badgeClass = isSelected
                    ? hasItems
                      ? 'bg-amber-300 text-slate-900'
                      : 'bg-white/20 text-white'
                    : hasItems
                      ? 'bg-amber-300 text-slate-900'
                      : 'bg-slate-200/80 text-slate-500';

                  return (
                    <button
                      key={month.monthKey}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => setSelectedMonthIndex(month.monthIndex)}
                      className={`group flex flex-col justify-between gap-1.5 rounded-[14px] px-3 py-2.5 text-left transition-all cursor-pointer active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0e7490]/50 ${
                        isSelected
                          ? 'bg-gradient-to-b from-[#138aa8] to-[#0b6279] border border-[#095367] text-white shadow-[0_12px_22px_-10px_rgba(11,98,121,0.55),inset_0_1px_0_rgba(255,255,255,0.28)]'
                          : 'bg-gradient-to-b from-white via-[#fcfdff] to-[#eff5f9] border border-white border-b-[3px] border-b-[#c5d4e0] text-[#0f172b] hover:border-b-[#0e7490]/50 hover:from-white hover:to-[#e6f2f6] shadow-[0_10px_18px_-10px_rgba(15,50,74,0.2),inset_0_1px_0_rgba(255,255,255,0.95)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5 w-full">
                        <span className="text-[11px] sm:text-xs font-extrabold uppercase tracking-wider truncate">
                          {month.monthName}
                        </span>
                        <span
                          className={`inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-md text-[10px] font-black font-mono tabular-nums leading-none shrink-0 ${badgeClass}`}
                        >
                          {count}
                        </span>
                      </div>
                      <span
                        dir="ltr"
                        className={`text-[10.5px] font-mono tabular-nums font-bold truncate ${
                          isSelected
                            ? hasItems
                              ? 'text-amber-200'
                              : 'text-cyan-100/85'
                            : hasItems
                              ? 'text-[#d30b1c]'
                              : 'text-slate-400'
                        }`}
                      >
                        {month.monthTotal.toLocaleString('fr-FR')} {t.currency}
                      </span>
                    </button>
                  );
                })}
                </div>
              </div>

              {/* Colonne droite : Tableau des consommables du mois sélectionné */}
              <section
                aria-label={`Consommables de ${activeMonth.monthLabel}`}
                dir={isRtl ? 'rtl' : 'ltr'}
                className="w-full h-full min-w-0 flex flex-col rounded-[15px] bg-gradient-to-b from-white via-[#fcfdff] to-[#eff5f9] border-none shadow-[0_22px_38px_-14px_rgba(15,50,74,0.26),0_8px_16px_-6px_rgba(15,50,74,0.14),inset_0_2px_0_rgba(255,255,255,0.98)] overflow-hidden"
              >
                {/* Bandeau titre du mois */}
                <div className="shrink-0 px-4 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 border-b bg-gradient-to-b from-[#e6eff5] to-[#d9e6f0] border-[#c2d4e3] text-[#0f2940] shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]">
                  <div className="flex items-center gap-2">
                    <Calendar
                      size={14}
                      className="shrink-0 text-[#0e7490]"
                      aria-hidden="true"
                    />
                    <h2 className="text-[11px] sm:text-xs font-extrabold uppercase tracking-wider leading-none">
                      {activeMonth.monthLabel}
                    </h2>
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-black font-mono tabular-nums leading-none bg-amber-300/90 text-slate-900 border border-amber-400/60">
                      {activeMonth.items.length} {activeMonth.items.length > 1 ? ui.consumables.purchasePlural : ui.consumables.purchaseSingular}
                    </span>
                  </div>
                </div>

                {activeMonth.items.length === 0 ? (
                  <div className="flex-1 px-6 py-14 text-center flex flex-col items-center justify-center">
                    <div className={`w-14 h-14 rounded-2xl ${appTheme.settingsBadge} flex items-center justify-center mb-3 border`}>
                      <Package size={26} />
                    </div>
                    <p className="text-sm font-black text-slate-700">
                      Aucun achat pour {activeMonth.monthLabel}
                    </p>
                    <p className="text-xs font-medium text-slate-400 mt-1 max-w-sm">
                      Ajoutez vos achats de matériel et fournitures pour ce mois.
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Tableau aligné sur la densité et hauteur des lignes de Les charges */}
                    <div className="flex-1 w-full overflow-x-auto table-scroll-container">
                      <table className="w-full border-collapse text-xs min-w-[680px]" dir={isRtl ? 'rtl' : 'ltr'}>
                        <thead>
                          <tr className="bg-gradient-to-b from-[#f8fbfd] to-[#ebf2f7] border-b-2 border-slate-300/90 shadow-[inset_0_-1px_0_rgba(255,255,255,0.9)]">
                            <th
                              scope="col"
                              className={`sticky z-10 bg-gradient-to-b from-[#f8fbfd] to-[#ebf2f7] px-3 py-2.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-600 border-slate-300 whitespace-nowrap w-[130px] ${
                                isRtl
                                  ? 'right-0 text-right border-l-2 shadow-[-6px_0_12px_-6px_rgba(15,42,60,0.12)]'
                                  : 'left-0 text-left border-r-2 shadow-[6px_0_12px_-6px_rgba(15,42,60,0.12)]'
                              }`}
                            >
                              {t.colDate}
                            </th>
                            <th
                              scope="col"
                              className="px-3 py-2.5 text-start text-[11px] font-extrabold uppercase tracking-wider text-slate-600 border-e border-slate-300/80"
                            >
                              {t.colItem}
                            </th>
                            <th
                              scope="col"
                              className="px-3 py-2.5 text-start text-[11px] font-extrabold uppercase tracking-wider text-slate-600 border-e border-slate-300/80 whitespace-nowrap w-[210px]"
                            >
                              {t.colSupplier}
                            </th>
                            <th
                              scope="col"
                              className={`px-3 py-2.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-600 whitespace-nowrap w-[140px] ${isRtl ? 'text-left' : 'text-right'}`}
                            >
                              {t.colPrice}
                            </th>
                            <th
                              scope="col"
                              className={`sticky z-10 px-3 py-2.5 text-center text-[11px] font-black uppercase tracking-wider text-slate-700 bg-gradient-to-b from-[#eef4f8] to-[#dfe9f1] border-slate-300 whitespace-nowrap w-[92px] ${
                                isRtl
                                  ? 'left-0 border-r-2 shadow-[6px_0_12px_-6px_rgba(15,42,60,0.14)]'
                                  : 'right-0 border-l-2 shadow-[-6px_0_12px_-6px_rgba(15,42,60,0.14)]'
                              }`}
                            >
                              {t.colActions}
                            </th>
                          </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-200/90">
                          {activeMonth.items.map((item, itemIdx) => {
                            const isEditingThis = editingItem?.id === item.id;
                            return (
                              <tr
                                key={`${item.id || 'consommable'}-${activeMonth.monthKey}-${itemIdx}`}
                                className={`transition-colors shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] ${
                                  isEditingThis
                                    ? 'bg-teal-50/75'
                                    : 'bg-white/95 hover:bg-sky-50/40'
                                }`}
                              >
                                {/* Date (colonne gauche figée) */}
                                <th
                                  scope="row"
                                  className={`sticky z-10 px-3 py-2 border-slate-300 whitespace-nowrap ${
                                    isRtl
                                      ? 'right-0 text-right border-l-2 shadow-[-6px_0_12px_-6px_rgba(15,42,60,0.1)] bg-gradient-to-l'
                                      : 'left-0 text-left border-r-2 shadow-[6px_0_12px_-6px_rgba(15,42,60,0.1)] bg-gradient-to-r'
                                  } from-white to-[#f6f9fc] font-bold text-slate-700`}
                                >
                                  <span className="inline-flex items-center gap-1.5 text-xs font-bold font-mono tabular-nums text-slate-700">
                                    <Calendar size={12} className="text-[#0e7490] shrink-0" />
                                    <span>{formatDateDisplay(item.date)}</span>
                                  </span>
                                </th>

                                {/* Article / Désignation */}
                                <td className="px-3 py-2 align-middle text-start border-e border-black/10">
                                  <p
                                    dir="auto"
                                    className="text-xs font-bold leading-snug break-words text-slate-800"
                                  >
                                    {item.label}
                                  </p>
                                </td>

                                {/* Fournisseur */}
                                <td className="px-3 py-2 align-middle text-slate-600 whitespace-nowrap border-e border-black/10">
                                  {item.supplier ? (
                                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
                                      <Building size={12} className="text-slate-400 shrink-0" />
                                      <span>{item.supplier}</span>
                                    </span>
                                  ) : (
                                    <span className="text-slate-300 text-xs">—</span>
                                  )}
                                </td>

                                {/* Prix d'achat */}
                                <td className={`px-3 py-2 align-middle ${isRtl ? 'text-left' : 'text-right'} whitespace-nowrap`}>
                                  <span dir={isRtl ? 'rtl' : 'ltr'} className="font-mono tabular-nums font-black text-[#d30b1c] text-xs inline-flex items-baseline gap-1">
                                    <span dir="ltr" className="inline-flex items-baseline">
                                      <span className="text-[#d30b1c]">{item.amount.toLocaleString('fr-FR')}</span>
                                      <span className="text-[0.8em] text-[#d30b1c]/80 font-semibold select-none">.00</span>
                                    </span>
                                    <span className="text-[11px] font-bold text-[#d30b1c]">{t.currency}</span>
                                  </span>
                                </td>

                                {/* Actions (colonne droite figée) */}
                                <td className={`sticky z-10 px-3 py-2 text-center whitespace-nowrap border-slate-300 bg-gradient-to-b from-[#f1f6fa] to-[#e4edf4] ${
                                  isRtl
                                    ? 'left-0 border-r-2 shadow-[6px_0_12px_-6px_rgba(15,42,60,0.12)]'
                                    : 'right-0 border-l-2 shadow-[-6px_0_12px_-6px_rgba(15,42,60,0.12)]'
                                }`}>
                                  <div className="inline-flex items-center justify-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => handleEdit(item)}
                                      title={ui.edit}
                                      aria-label={ui.edit}
                                      className="w-6 h-6 rounded-md bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 border border-slate-300/80 flex items-center justify-center transition-colors cursor-pointer"
                                    >
                                      <Pencil size={12} />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setItemToDelete(item)}
                                      title={ui.delete}
                                      aria-label={ui.delete}
                                      className="w-6 h-6 rounded-md bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200/80 flex items-center justify-center transition-colors cursor-pointer"
                                    >
                                      <Trash2 size={12} />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {/* Total du mois en bas du tableau */}
                    <div className="shrink-0 px-4 sm:px-5 py-2 flex items-center justify-end border-t border-slate-200/90 bg-gradient-to-b from-[#f8fbfd] to-[#ebf2f7]">
                      <div className="flex items-baseline gap-2 bg-white px-3 py-1 rounded-lg shadow-2xs border border-slate-200/80 whitespace-nowrap">
                        <span className="text-[11px] font-extrabold uppercase tracking-wide text-slate-500">
                          {ui.consumables.monthTotal}
                        </span>
                        <span dir="ltr" className="font-mono tabular-nums font-black text-xs sm:text-[13px] text-[#d30b1c] inline-flex items-baseline gap-1">
                          <span>
                            {activeMonth.monthTotal.toLocaleString('fr-FR')}
                            <span className="text-[10px] font-semibold text-[#d30b1c]/80">.00</span>
                          </span>
                          <span className="text-[11px] font-bold text-[#d30b1c]">{t.currency}</span>
                        </span>
                      </div>
                    </div>
                  </>
                )}
              </section>
            </div>

          </div>

        </div>

        {/* Barre inférieure : bouton Nouvel achat et total annuel à droite */}
        <div
          dir="ltr"
          className="absolute bottom-4 left-3 sm:left-5 lg:left-6 right-20 sm:right-24 z-20 flex flex-wrap sm:flex-nowrap items-stretch gap-3 pointer-events-none"
        >
          <button
            type="button"
            onClick={() => {
              const targetDate = todayStr.startsWith(activeMonth.monthKey)
                ? todayStr
                : `${activeMonth.monthKey}-01`;
              setDate(targetDate);
              setIsAddModalOpen(true);
              requestAnimationFrame(() => {
                priceInputRef.current?.focus();
              });
            }}
            className={`pointer-events-auto w-full sm:w-[290px] xl:w-[320px] shrink-0 inline-flex h-[60px] items-center justify-center gap-1.5 px-4 rounded-xl active:scale-95 font-bold text-xs transition-all cursor-pointer border shadow-md whitespace-nowrap ${appTheme.settingsSaveBtn}`}
            aria-label={ui.consumables.newPurchase}
          >
            <Plus size={14} className="stroke-[2.5]" />
            <span>{ui.consumables.newPurchase}</span>
          </button>

          <div
            data-testid="consommables-annual-total"
            className="pointer-events-auto inline-flex h-[60px] items-center gap-3 px-4 sm:px-5 rounded-xl bg-white/95 border border-slate-300/80 shadow-md whitespace-nowrap"
          >
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
              Consommable année {selectedYear}
            </span>
            <span className="w-px h-5 bg-slate-200 shrink-0" aria-hidden="true" />
            <span
              dir="ltr"
              className="font-mono tabular-nums font-black text-base sm:text-lg text-[#d30b1c] inline-flex items-baseline gap-1 normal-case tracking-normal whitespace-nowrap"
            >
              <span>
                {totals.totalAmount.toLocaleString('fr-FR')}
                <span className="text-xs font-semibold text-[#d30b1c]/80">.00</span>
              </span>
              <span className="text-xs sm:text-sm font-bold text-[#d30b1c]">{t.currency}</span>
            </span>
          </div>
        </div>

        {/* MODALE CONTEXTUELLE D'AJOUT D'UN NOUVEL ACHAT */}
        {isAddModalOpen && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
            <div className="fixed inset-0 -z-10" onClick={() => setIsAddModalOpen(false)} />
            <form
              onSubmit={handleSubmit}
              className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95 duration-150 text-left"
              dir="ltr"
            >
              <div className={`px-6 py-4 ${appTheme.odontogramDetailHeaderBg} border-b ${appTheme.tableHeadBorderClass} flex items-center justify-between gap-3`}>
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className={`w-9 h-9 rounded-xl ${appTheme.settingsIconBg} text-white flex items-center justify-center shrink-0 shadow-xs`}>
                    <Plus size={18} className="stroke-[2.5]" />
                  </div>
                  <h3 className={`text-base font-black ${appTheme.odontogramDetailText} truncate`}>
                    Nouvel achat
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="w-8 h-8 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-white/80 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  title="Fermer"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="p-5 sm:p-6 space-y-4">
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800 mb-1.5">
                    <Calendar size={12} className={`${appTheme.odontogramDetailPlus} shrink-0`} />
                    <span>Date de l&apos;achat</span>
                    <span className="text-rose-600 font-extrabold">*</span>
                  </label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-slate-500 focus:ring-2 focus:ring-black/5 outline-none text-sm font-bold text-slate-950 bg-white shadow-2xs transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-extrabold text-slate-800 mb-1.5">
                    Article / Désignation{' '}
                    <span className="text-slate-500 font-semibold text-[11px]">(optionnel)</span>
                  </label>
                  <textarea
                    rows={3}
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                    placeholder="Ex: Composite A2, Gants..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-slate-500 focus:ring-2 focus:ring-black/5 outline-none text-sm font-bold text-slate-950 bg-white placeholder:text-slate-400 placeholder:font-medium shadow-2xs transition-all resize-none leading-relaxed"
                  />
                </div>

                <div>
                  <label className="block text-xs font-extrabold text-slate-800 mb-1.5">
                    Fournisseur{' '}
                    <span className="text-slate-500 font-semibold text-[11px]">(optionnel)</span>
                  </label>
                  <input
                    type="text"
                    value={supplier}
                    onChange={(e) => setSupplier(e.target.value)}
                    placeholder="Dépôt dentaire, fournisseur..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-slate-500 focus:ring-2 focus:ring-black/5 outline-none text-sm font-bold text-slate-950 bg-white placeholder:text-slate-400 placeholder:font-medium shadow-2xs transition-all"
                  />
                </div>

                <div className={`p-3.5 rounded-2xl ${appTheme.historySummaryBgClass} border ${appTheme.tableHeadBorderClass}`}>
                  <label className="block text-xs font-extrabold text-slate-800 mb-1.5">
                    Prix d&apos;achat ({t.currency}) <span className="text-rose-600 font-extrabold">*</span>
                  </label>
                  <div
                    dir="ltr"
                    onClick={() => priceInputRef.current?.focus()}
                    className={`relative flex flex-row items-center justify-between gap-2 bg-white border-2 ${appTheme.tableHeadBorderClass} focus-within:ring-2 focus-within:ring-black/5 rounded-xl px-3 py-2 transition-all cursor-text shadow-2xs`}
                  >
                    <div dir="ltr" className="inline-flex items-baseline flex-1 min-w-0 justify-end">
                      <input
                        ref={priceInputRef}
                        type="text"
                        dir="ltr"
                        inputMode="numeric"
                        value={formattedAmountDisplay}
                        onChange={(e) => handleFormattedDigitChange(e, setAmount, priceInputRef)}
                        onFocus={(e) => {
                          if (e.target.value === '0') e.target.select();
                        }}
                        placeholder="0"
                        required
                        className="flex-1 min-w-0 w-full text-right font-mono font-black tabular-nums text-xl text-slate-950 bg-transparent outline-none placeholder:text-slate-400"
                      />
                      <span dir="ltr" className="font-mono font-bold text-slate-400 select-none pointer-events-none shrink-0 self-baseline text-xs">
                        .00
                      </span>
                    </div>

                    <span className={`font-sans font-extrabold text-xs px-2 py-0.5 rounded-lg border select-none pointer-events-none shrink-0 ${appTheme.settingsBadge}`}>
                      {t.currency}
                    </span>
                  </div>
                </div>
              </div>

              <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-200/70 border border-slate-200 bg-white transition-colors cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className={`px-5 py-2.5 rounded-xl active:scale-95 text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 border ${appTheme.settingsSaveBtn}`}
                >
                  <Plus size={15} className="stroke-[3]" />
                  <span>Nouvel achat</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {/* MODALE CONTEXTUELLE DE MODIFICATION D'UN ACHAT */}
        {editingItem && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
            <div className="fixed inset-0 -z-10" onClick={handleCancelEdit} />
            <form
              onSubmit={handleEditSubmit}
              className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95 duration-150 text-left"
              dir="ltr"
            >
              <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                    <Edit2 size={17} />
                  </div>
                  <h3 className="text-base font-black text-slate-900 truncate">
                    Modifier l&apos;achat
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="w-8 h-8 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  title="Fermer"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="p-5 sm:p-6 space-y-4">
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800 mb-1.5">
                    <Calendar size={12} className="text-emerald-700 shrink-0" />
                    <span>Date de l&apos;achat</span>
                    <span className="text-rose-600 font-extrabold">*</span>
                  </label>
                  <input
                    type="date"
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 outline-none text-sm font-bold text-slate-950 bg-white shadow-2xs transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-extrabold text-slate-800 mb-1.5">
                    Article / Désignation{' '}
                    <span className="text-slate-500 font-semibold text-[11px]">(optionnel)</span>
                  </label>
                  <input
                    type="text"
                    value={editLabel}
                    onChange={(e) => setEditLabel(e.target.value)}
                    placeholder="Ex: Composite A2, Gants..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 outline-none text-sm font-bold text-slate-950 bg-white placeholder:text-slate-400 placeholder:font-medium shadow-2xs transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-extrabold text-slate-800 mb-1.5">
                    Fournisseur{' '}
                    <span className="text-slate-500 font-semibold text-[11px]">(optionnel)</span>
                  </label>
                  <input
                    type="text"
                    value={editSupplier}
                    onChange={(e) => setEditSupplier(e.target.value)}
                    placeholder="Dépôt dentaire, fournisseur..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 outline-none text-sm font-bold text-slate-950 bg-white placeholder:text-slate-400 placeholder:font-medium shadow-2xs transition-all"
                  />
                </div>

                <div className="p-3.5 rounded-2xl bg-emerald-50/80 border border-emerald-200">
                  <label className="block text-xs font-extrabold text-slate-800 mb-1.5">
                    Prix d&apos;achat ({t.currency}) <span className="text-rose-600 font-extrabold">*</span>
                  </label>
                  <div
                    dir="ltr"
                    onClick={() => editPriceInputRef.current?.focus()}
                    className="relative flex flex-row items-center justify-between gap-2 bg-white border-2 border-emerald-300 focus-within:border-emerald-600 focus-within:ring-2 focus-within:ring-emerald-100 rounded-xl px-3 py-2 transition-all cursor-text shadow-2xs"
                  >
                    <div dir="ltr" className="inline-flex items-baseline flex-1 min-w-0 justify-end">
                      <input
                        ref={editPriceInputRef}
                        type="text"
                        dir="ltr"
                        inputMode="numeric"
                        value={formattedEditAmountDisplay}
                        onChange={(e) => handleFormattedDigitChange(e, setEditAmount, editPriceInputRef)}
                        onFocus={(e) => {
                          if (e.target.value === '0') e.target.select();
                        }}
                        placeholder="0"
                        required
                        className="flex-1 min-w-0 w-full text-right font-mono font-black tabular-nums text-xl text-slate-950 bg-transparent outline-none placeholder:text-slate-400"
                      />
                      <span dir="ltr" className="font-mono font-bold text-slate-400 select-none pointer-events-none shrink-0 self-baseline text-xs">
                        .00
                      </span>
                    </div>

                    <span className="font-sans font-extrabold text-xs text-emerald-900 px-2 py-0.5 rounded-lg bg-slate-100 border border-slate-200 select-none pointer-events-none shrink-0">
                      {t.currency}
                    </span>
                  </div>
                </div>
              </div>

              <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-200/70 border border-slate-200 bg-white transition-colors cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white text-xs font-black shadow-md shadow-emerald-600/20 transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <Check size={15} className="stroke-[3]" />
                  <span>Valider les modifications</span>
                </button>
              </div>
            </form>
          </div>
        )}

        {/* MODALE DE CONFIRMATION DE SUPPRESSION */}
        {itemToDelete && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
            <div className="fixed inset-0 -z-10" onClick={() => setItemToDelete(null)} />
            <div className="w-full max-w-sm bg-white rounded-3xl shadow-2xl border border-slate-200 p-6 text-center space-y-4 animate-in zoom-in-95 duration-150">
              <div className="w-14 h-14 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto shadow-2xs">
                <Trash2 size={26} className="stroke-[2.2]" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">
                  Confirmer la suppression
                </h3>
                <p className="text-xs text-slate-500 mt-1.5 font-medium leading-relaxed">
                  Êtes-vous sûr de vouloir supprimer cet achat : <br />
                  <strong className="text-slate-900 font-black">« {itemToDelete.label} »</strong> ?
                </p>
              </div>
              <div className="flex items-center justify-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setItemToDelete(null)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={confirmDelete}
                  className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 active:scale-95 text-white text-xs font-black shadow-md shadow-rose-600/20 transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <Trash2 size={13} />
                  <span>Supprimer</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  </div>
  );
};

export interface ConsommablesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onMinimize?: () => void;
  onShowToast?: (toast: { show: boolean; message: string }) => void;
  onExpenseAdded?: (expense: { id: string; label: string; amount: number; date: string }) => void;
  lang?: 'fr' | 'ar' | 'en';
}

export const ConsommablesModal: React.FC<ConsommablesModalProps> = ({
  isOpen,
  onClose,
  onMinimize,
  onShowToast,
  onExpenseAdded,
  lang = 'fr'
}) => {
  const isRtl = lang === 'ar';

  useEffect(() => {
    if (isOpen) {
      const prevOverflow = document.documentElement.style.overflow;
      document.documentElement.style.overflow = 'hidden';
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          onClose();
        }
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => {
        document.documentElement.style.overflow = prevOverflow;
        window.removeEventListener('keydown', handleKeyDown);
      };
    }
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-x-0 bottom-0 top-[var(--app-header-height,74px)] z-[90] w-full flex flex-col bg-slate-100 overflow-hidden m-0 p-0 select-none animate-in fade-in duration-150 print:top-0 print:h-auto print:static" 
      dir={isRtl ? 'rtl' : 'ltr'}
    >
      <ConsommablesView 
        onClose={onClose} 
        onMinimize={onMinimize}
        onShowToast={onShowToast} 
        onExpenseAdded={onExpenseAdded} 
        lang={lang} 
      />
    </div>
  );
};

export default ConsommablesModal;

