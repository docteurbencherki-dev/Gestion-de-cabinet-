export const COMMON_DISEASES = [
  { id: 'diabetes', fr: 'Diabète', ar: 'السكري', en: 'Diabetes', conduite: 'Contrôler la glycémie, éviter les infections, précautions lors des extractions.', conduiteAr: 'مراقبة نسبة السكر في الدم، تجنب الالتهابات، واتخاذ الاحتياطات أثناء خلع الأسنان.', conduiteEn: 'Monitor blood glucose levels, prevent infections, take extra precautions during extractions.' },
  { id: 'hypertension', fr: 'Hypertension', ar: 'ارتفاع ضغط الدم', en: 'Hypertension', conduite: 'Monitorage de la tension, limiter le stress, éviter l\'adrénaline si nécessaire.', conduiteAr: 'مراقبة ضغط الدم، الحد من التوتر، وتجنب الأدرينالين إذا لزم الأمر.', conduiteEn: 'Monitor blood pressure, limit stress, avoid epinephrine if medically necessary.' },
  { id: 'heart_disease', fr: 'Cardiopathie', ar: 'أمراض القلب', en: 'Heart Disease', conduite: 'Antibioprophylaxie si risque d\'endocardite, consulter le cardiologue.', conduiteAr: 'المضادات الحيوية الوقائية في حال خطر التهاب شغاف القلب، واستشارة طبيب القلب.', conduiteEn: 'Infectious endocarditis prophylaxis if indicated, consult cardiologist.' },
  { id: 'asthma', fr: 'Asthme', ar: 'الربو', en: 'Asthma', conduite: 'Avoir l\'inhalateur à portée, éviter les allergènes.', conduiteAr: 'إبقاء جهاز الاستنشاق في المتناول، وتجنب المسببات للحساسية.', conduiteEn: 'Ensure inhaler is readily available, avoid triggering allergens.' },
  { id: 'hepatitis', fr: 'Hépatite', ar: 'التهاب الكبد', en: 'Hepatitis', conduite: 'Précautions d\'hygiène strictes, bilan d\'hémostase si nécessaire.', conduiteAr: 'احتياطات نظافة صارمة، واختبار تخثر الدم إذا لزم الأمر.', conduiteEn: 'Strict hygiene precautions, haemostasis check if indicated.' },
  { id: 'hemophilia', fr: 'Hémophilia', ar: 'الهيموفيليا', en: 'Hemophilia', conduite: 'Risque hémorragique important, contacter l\'hématologue avant tout acte invasif.', conduiteAr: 'خطر نزيف كبير، الاتصال بأخصائي أمراض الدم قبل أي إجراء جراحي.', conduiteEn: 'Significant bleeding risk, contact general hematologist before any invasive procedure.' },
  { id: 'pregnancy', fr: 'Grossesse', ar: 'الحمل', en: 'Pregnancy', conduite: 'Éviter les radios au 1er trimestre, position semi-assise, limiter les médicaments.', conduiteAr: 'تجنب الأشعة في الثلث الأول، اعتماد وضعية نصف جلوس، والحد من الأدوية.', conduiteEn: 'Avoid radiography in first trimester, semi-seated position, minimize pharmacological agents.' },
  { id: 'allergy', fr: 'Allergie', ar: 'الحساسية', en: 'Allergy', conduite: 'Identifier l\'allergène, éviter les matériaux déclencheurs (latex, etc).', conduiteAr: 'تحديد مسبب الحساسية، وتجنب المواد المحفزة (مثل اللاتكس، إلخ).', conduiteEn: 'Identify allergen, avoid triggering materials (latex, etc.).' },
  { id: 'gastritis', fr: 'Gastrite', ar: 'التهاب المعدة', en: 'Gastritis', conduite: 'Éviter les AINS, prescrire des antalgiques doux.', conduiteAr: 'تجنب مضادات الالتهاب غير الستيروئيدية، ووصف مسكنات خفيفة.', conduiteEn: 'Avoid NSAIDs, prescribe gentle non-irritating analgesics.' },
  { id: 'epilepsy', fr: 'Épilepsie', ar: 'الصرع', en: 'Epilepsy', conduite: 'S\'informer sur la fréquence des crises, éviter les lumières fortes.', conduiteAr: 'الاستفسار عن تواتر النوبات، وتجنب الإضاءة القوية.', conduiteEn: 'Enquire about seizure frequency, avoid bright flashing lights.' },
  { id: 'thyroid', fr: 'Thyroïde', ar: 'الغدة الدرقية', en: 'Thyroid Disease', conduite: 'Surveiller les signes d\'hyper ou hypothyroïdie.', conduiteAr: 'مراقبة علامات فرط أو قصور الغدة الدرقية.', conduiteEn: 'Monitor clinical signs of hyperthyroidism or hypothyroidism.' },
  { id: 'anemia', fr: 'Anémie', ar: 'فقر الدم', en: 'Anemia', conduite: 'Vérifier la cicatrisation, précautions lors des anesthésies.', conduiteAr: 'التحقق من التئام الجروح، واتخاذ الاحتiaطات أثناء التخدير.', conduiteEn: 'Assess wound healing, take extra safety precautions during local anesthesia.' },
  { id: 'kidney', fr: 'Insuffisance rénale', ar: 'الفشل الكلوي', en: 'Kidney Failure', conduite: 'Adapter la posologie des médicaments, éviter la toxicité rénale.', conduiteAr: 'تعديل جرعة الأدوية وتجنب السمية الكلوية.', conduiteEn: 'Adjust pharmacological dosing, strictly avoid renal-toxic agents.' }
];

export const COMMON_DENTAL_ACTS: { id: string; fr: string; ar: string; en: string; isSystem?: boolean }[] = [];

export const DENTAL_ACT_PROTOCOLS: Record<string, { fr: string }> = {};

export interface SubAct {
  label: string;
  labelAr?: string;
  labelEn?: string;
  prices: number[];
  hiddenPrices?: boolean[];
  hidden?: boolean;
  isUrgent?: boolean;
  categoryName?: string;
  protocolName?: string;
}

export const DENTAL_ACT_SUB_OPTIONS: Record<string, { fr: SubAct[] }> = {};

export const DEFAULT_QUICK_PRICES = [500, 1000, 1500, 2000, 2500, 3000, 4000, 5000, 10000];

export const DOCTORS = [
  { id: 'dr_benali', name_fr: 'Dr. Benali', color: '#1a73e8' },
  { id: 'dr_mansouri', name_fr: 'Dr. Mansouri', color: '#188038' }
];
