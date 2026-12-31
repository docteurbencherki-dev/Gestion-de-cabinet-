import { SubAct } from "./constants";

export interface AppActivity {
  id: number;
  patient_id?: number | string;
  patient_name?: string;
  action: string;
  details: string;
  created_at: string;
}

export interface DashboardStats {
  totalPatients: number;
  patientsToday: number;
  revenueToday: number;
  revenueMonth: number;
  treatmentDistribution: { type: string; count: number }[];
  last7Days: { label: string; value: number }[];
  topDebtors: { full_name: string; debt: number }[];
}

export interface AdvancedStats {
  retention: {
    new: number;
    returning: number;
  };
  revenue: {
    new: number;
    returning: number;
  };
  gender: {
    gender: string;
    count: number;
    total_revenue: number;
  }[];
  acquisition: {
    month: string;
    count: number;
  }[];
  growthTrend: {
    month: string;
    new_count: number;
    returning_count: number;
  }[];
  loyalty: {
    visit_count: number;
    patient_count: number;
  }[];
}

export interface FinancialStats {
  overview: {
    today: number;
    yesterday: number;
    week: number;
    lastWeek: number;
    month: number;
    lastMonth: number;
    year: number;
    total: number;
  };
  byGender: {
    gender: string;
    revenue: number;
    percentage: number;
  }[];
  byType: {
    type: string;
    revenue: number;
    count: number;
  }[];
  byProcedure: {
    procedure: string;
    revenue: number;
    count: number;
  }[];
  monthlyTrend: {
    month: string;
    revenue: number;
  }[];
}

export interface Patient {
  id: string;
  full_name: string;
  firstName?: string;
  lastName?: string;
  phone: string;
  address?: string;
  age: number;
  birthDate?: string;
  gender?: 'man' | 'woman';
  reason?: string;
  generalHealth: string[];
  medicalAlerts?: string[];
  currentMedication?: string;
  information?: string;
  photo_url?: string;
  created_at?: string;
  registration_date?: string;
  arrival_time?: string;
  check_in_time?: string;
  called_at?: string;
  status?: 'waiting' | 'called' | 'finished' | 'abandoned' | 'appointment_future' | 'appointment_today';
  abandoned_at?: string;
  abandoned_dates?: string[] | string;
  abandonedDates?: string[];
  sent?: number;
  is_anesthetized?: boolean;
  anesthesia_time?: string;
  is_recalled?: boolean | number;
  recalled?: boolean | number;
  appointment_date?: string;
  appointment_time?: string;
  appointment_status?: 'confirmed' | 'postponed' | 'cancelled';
  referral_source?: string;
  nurse_note?: string;
  doctor?: string;
  doctorId?: string;
  walletBalance?: number;
  history?: string; // Missing in code usage
  name?: string; // Alias for full_name
  icon?: string; // Used in UI
  general_health?: string[]; // Alias for generalHealth
  general_info?: string; // Alias for information
  appointments?: any[];
  toothStates?: Record<string, ToothStatus>;
  tooth_states?: Record<string, ToothStatus> | string;
  odfDossier?: ODFDossierData;
}

export type ToothStatus = 'carie' | 'absent' | 'delabre' | 'termine';

export interface PaymentRecord {
  id: string;
  date: string;
  amount: number;
  method: 'cash' | 'card' | 'check' | 'wallet' | 'other';
  notes?: string;
}

export type PaymentMode = 'total_price';

export interface Treatment {
  id: string;
  patientId: string;
  toothNumber: string[];
  type: string;
  price: number;
  paid: number;
  date: string;
  motif?: string;
  origin_card_id?: "endo" | "endoDone" | "cons" | "crown" | "reconstitution" | "odontologie";
  motifConsultation?: string;
  description?: string;
  observation?: string;
  prochainRdv?: string;
  acte_realise?: string;
  isFinished?: boolean;
  isFree?: boolean;
  isRegistration?: boolean;
  isConservativeForceShow?: boolean;
  groupId?: string;
  globalEstimatedPrice?: number;
  isVersement?: boolean;
  note?: string; // Alias for observation
  observations?: string; // Alias for observation
  tooth_number?: string[]; // Alias for toothNumber
  cavityData?: {
    locations: string[]; // mesial, distal, milieu
    depth: string; // profonde, normale
  };
  odfData?: ODFData; // Added for ODF specific data
  protheseTotaleData?: ProtheseTotaleData;
  bridgeData?: BridgeData;
  implantologieData?: ImplantologieData;
  facetteCeramiqueData?: FacetteCeramiqueData;
  facetteEmaxData?: FacetteEmaxData;
  facetteCompositeData?: FacetteCompositeData;
  restaurationEsthetiqueData?: RestaurationEsthetiqueData;
  chirurgieData?: ChirurgieData;
  encaissePar?: "medecin" | "infermiere";
  parodontologieData?: ParodontologieData;
  kysteData?: KysteData;
  payments?: PaymentRecord[];
  subSessions?: SubSession[];
  doctor?: string;
  doctorId?: string;
  created_at?: string;
  updatedAt?: string;
  updated_at?: string;
}

export interface KysteData {
  dateOperation: string;
  chirurgien: string;
  anesthesieType: "Locale" | "Sédation" | string;
  anesthesieDose: string;
  techniqueEnucleation: boolean;
  techniqueMarsupialisation: boolean;
  techniqueNote?: string;
  odontogrammeText?: string;
  targetTooth: string;
  suivi: {
    id: string;
    evenement: string;
    datePrevue: string;
    dateRealisee: string;
    notes: string;
  }[];
  imageLink?: string;
}

export interface ChirurgieData {
  initialBilan: {
    photos: string[];
    typeAnesthesie?: string;
    saignement?: string;
    complications?: string;
    observations?: string;
  };
  steps: {
    id: string;
    date: string;
    step: string;
    notes: string;
    amount?: number;
    isVersement?: boolean;
    toothNumber?: string;
  }[];
  financial: {
    totalAgreement: number;
    advancePayment: number;
    installments: { date: string; amount: number; notes?: string }[];
  };
}

export interface ParodontologieData {
  initialBilan: {
    photos: string[];
    indicePlaque?: string; // Faible, Moyen, Élevé
    indiceTartre?: string; // Léger, Modéré, Sévère
    mobiliteDentaire?: string; // Classe I, Classe II, Classe III, Aucune
    saignementSondage?: string; // Oui, Non, Localisé
    observations?: string;
  };
  steps: {
    id: string;
    date: string;
    step: string;
    notes: string;
    amount?: number;
    isVersement?: boolean;
    toothNumber?: string;
  }[];
  financial: {
    totalAgreement: number;
    advancePayment: number;
    installments: { date: string; amount: number; notes?: string }[];
  };
}

export interface SubSession {
  id: string;
  date: string;
  title: string;
  price?: number;
  paid?: number;
  observation?: string;
  doctor?: string;
  doctorId?: string;
}

export interface ProtheseTotaleData {
  initialBilan: {
    photos: string[];
    dvo: string;
    teinte: string;
    forme: string; // Carré, Oval, Triangulaire
    observations: string;
    labNotes: string;
    protheseType?: 'haut' | 'bas' | 'complet' | string;
  };
  steps: {
    id: string;
    date: string;
    step: string;
    notes: string;
    amount?: number;
    isVersement?: boolean;
  }[];
  financial: {
    totalAgreement: number;
    advancePayment: number;
    labName: string;
    labCost: number;
    isLabPaid?: boolean;
    labPaidAmount?: number;
    installments: { date: string; amount: number; notes?: string }[];
  };
  status?: 'ongoing' | 'completed' | string;
}

export interface BridgeData {
  initialBilan: {
    photos: string[]; // Radio Panoramique, Preparation
    material: string; // Zircone, E-max, Métallo-céramique
    limitType: string;
    articulator: string;
    selectedTeeth: string[]; // For simplified dental chart
    occlusionNotes: string;
  };
  piliersDetails?: {
    [tooth: string]: {
      role: 'pilier' | 'pontic';
      vitality: 'vital' | 'depulpe';
      notes?: string;
    }
  };
  steps: {
    id: string;
    date: string;
    step: string;
    notes: string;
    amount?: number;
    isVersement?: boolean;
  }[];
  financial: {
    totalAgreement: number;
    advancePayment: number;
    labName: string;
    labCost: number;
    isLabPaid?: boolean;
    labPaidAmount?: number;
    installments: { date: string; amount: number; notes?: string }[];
  };
}

export interface ImplantologieData {
  initialBilan: {
    photos: string[];
    boneDensity: string; // D1, D2, D3, D4
    boneVolume: string; // Suffisant, Insuffisant, Nécessite greffe
    sinusAlert: string; // Proche, Éloigné, Greffe requise
    implantBrand: string; // Nobel, Straumann, etc.
    surgicalGuide: string; // guide type
    observations: string;
  };
  details: {
    toothNumber: string; // select tooth
    length: string; // mm
    diameter: string; // mm
    torque: string; // Ncm
    isqValue: string; // ISQ
    immediateLoading: boolean;
  };
  steps: {
    id: string;
    date: string;
    step: string;
    notes: string;
    amount?: number;
  }[];
  financial: {
    totalAgreement: number;
    advancePayment: number;
    labName: string;
    labCost: number;
    isLabPaid?: boolean;
    labPaidAmount?: number;
    installments: { date: string; amount: number; notes?: string }[];
  };
}

export interface FacetteCeramiqueData {
  initialBilan: {
    photos: string[];
    teinte: string;
    prepType: string;
    adaptation: string;
    translucency: string;
    selectedTeeth: string[];
    observations: string;
  };
  steps: {
    id: string;
    date: string;
    step: string;
    notes: string;
    amount?: number;
  }[];
  financial: {
    totalAgreement: number;
    advancePayment: number;
    labName: string;
    labCost: number;
    isLabPaid?: boolean;
    labPaidAmount?: number;
    installments: { date: string; amount: number; notes?: string }[];
  };
}

export interface FacetteEmaxData {
  initialBilan: {
    photos: string[];
    teinteMoignon: string; // Stump/Background shade is critical for E-max translucence
    teinteDefinite: string;
    selectedTeeth: string[];
    translucencyLevel: string; // High, Medium, Low Translucency
    prepStyle: string;
    observations: string;
  };
  steps: {
    id: string;
    date: string;
    step: string;
    notes: string;
    amount?: number;
  }[];
  financial: {
    totalAgreement: number;
    advancePayment: number;
    labName: string;
    labCost: number;
    isLabPaid?: boolean;
    labPaidAmount?: number;
    installments: { date: string; amount: number; notes?: string }[];
  };
}

export interface FacetteCompositeData {
  initialBilan: {
    photos: string[];
    selectedTeeth: string[];
    compositeTeinte: string;
    layeringMethod: string; // Stratification direct, modelage, etc.
    polishingBrand: string;
    observations: string;
  };
  steps: {
    id: string;
    date: string;
    step: string;
    notes: string;
    amount?: number;
  }[];
  financial: {
    totalAgreement: number;
    advancePayment: number;
    installments: { date: string; amount: number; notes?: string }[];
  };
}

export interface RestaurationEsthetiqueData {
  initialBilan: {
    photos: string[];
    selectedTeeth: string[];
    restorationType: string; // Diastema, Reconstitution angle, Composite esthétique class IV
    materialUsed: string;
    teinteSys: string;
    observations: string;
  };
  steps: {
    id: string;
    date: string;
    step: string;
    notes: string;
    amount?: number;
    isVersement?: boolean;
  }[];
  financial: {
    totalAgreement: number;
    advancePayment: number;
    installments: { date: string; amount: number; notes?: string }[];
  };
}

export interface ODFLandmark {
  id: string;
  name: string;
  x: number; // percentage 0-100
  y: number; // percentage 0-100
}

export interface ODFAnalysisResult {
  name: string;
  value: number;
  norm: string;
  interpretation: string;
}

export interface ODFCephalometry {
  photoUrl: string;
  landmarks: ODFLandmark[];
  results: ODFAnalysisResult[];
  notes?: string;
  classification?: 'Class I' | 'Class II' | 'Class III';
  imageAspect?: number;
}

export interface WireRecord {
  id: string;
  date: string;
  jaw: 'upper' | 'lower' | 'both';
  type: string; // e.g., NiTi 0.14
}

export interface ODFTimelineStage {
  id: string;
  name: string;
  label: string;
  completed: boolean;
  date?: string;
}

export interface ODFSession {
  id: string;
  date: string;
  workDone: string;
  notes: string;
  scheduledDate?: string;
  daysLate?: number;
  nextScheduledDate?: string;
  amount?: number;
  photos?: string[];
  applianceAdjustments?: string;
  hygiene?: 'Good' | 'Fair' | 'Poor';
  quickActions?: string[]; // e.g., ["Wire Change", "Elastics"]
  wireChanged?: boolean;
  wireType?: string;
  wireSize?: string;
  elasticsActivated?: boolean;
  bracketRebonded?: boolean;
  rebondedToothSelection?: string;
  elasticType?: string;
  elasticAction?: string;
  elasticSize?: string;
  elasticForce?: string;
  targetTeethSelection?: string;
  canineTractionActive?: boolean;
  canineTractionAction?: string;
  canineTractionTooth?: string;
  miniScrewActive?: boolean;
  miniScrewLocation?: string;
  miniScrewAction?: string;
  delayMinutes?: number;
  delayDays?: number;
}

export interface ODFData {
  initialBilan: {
    photos: string[];
    radios: string[];
    cephalometry: {
      vertical: string;
      horizontal?: string;
      notes?: string;
      advanced?: ODFCephalometry; // New: advanced landmark-based analysis
    };
    occlusionClass: string;
    clinicalExam?: {
      profile?: 'Droit' | 'Convexe' | 'Concave' | '';
      symmetry?: 'Symétrique' | 'Asymétrique' | '';
      lips?: 'Compétentes' | 'Incompétentes' | '';
      nasolabialAngle?: 'Normal' | 'Ouvert' | 'Fermé' | '';
      planFrancfort?: string;
      egaliteEtages?: string;
      facial?: string;
      hygiene?: 'Bonne' | 'Moyenne' | 'Insuffisante' | '';
      crowding?: 'Aucun' | 'Microdontie' | 'Macrodontie' | 'Diastème' | 'Encombrement' | '';
      midline?: 'Centrée' | 'à Droite' | 'à Gauche' | '';
      diastema?: 'Présent' | 'Absent' | '';
      overjet?: string;
      overbite?: string;
      archShape?: 'Carré' | 'Oval' | 'Triangulaire' | '';
      spacingNote?: string;
      dental?: string;
      notes?: string;
      faceNotes?: string;
      profileNotes?: string;
      dentalNotes?: string;
      relationsNotes?: string;
      crowdingNotes?: string;
      lowerThird?: 'Normal' | 'Diminué' | 'Augmenté' | '';
      gummySmile?: 'Absent' | 'Modéré' | 'Sévère' | '';
      molarRelation?: 'Classe I' | 'Classe II' | 'Classe III' | '';
      canineRelation?: 'Classe I' | 'Classe II' | 'Classe III' | '';
      molarRelationDroit?: 'Classe I' | 'Classe II' | 'Classe III' | '';
      canineRelationDroit?: 'Classe I' | 'Classe II' | 'Classe III' | '';
      molarRelationGauche?: 'Classe I' | 'Classe II' | 'Classe III' | '';
      canineRelationGauche?: 'Classe I' | 'Classe II' | 'Classe III' | '';
      lowerArchCrowding?: 'Aucun' | 'Léger' | 'Modéré' | 'Sévère' | 'DDM Microdontie' | 'DDM Macrodontie' | 'DDM Diastème' | 'DDM Encombrement' | '';
      upperArchCrowding?: 'Aucun' | 'Léger' | 'Modéré' | 'Sévère' | 'DDM Microdontie' | 'DDM Macrodontie' | 'DDM Diastème' | 'DDM Encombrement' | '';
      otherMalocclusions?: string;
      curveOfSpee?: 'Flat' | 'Moderate' | 'Deep' | '';
      dentsPresentes?: string;
      dentsAbsentes?: string;
      dentsRestaurees?: string;
      dentsDelabrees?: string;
      dentsCariees?: string;
      teethDetailOptions?: Record<string, string[]>;
    };
    treatmentPlan?: string;
    applianceType?: string;
    expectedSessions?: string;
    history?: {
      motifConsultation?: string;
      medicalHistory?: string;
      orthoHistory?: string;
      orthoHistoryArch?: 'sup' | 'inf' | 'both' | ''; // New: Arcade concernée (Sup, Inf, Les deux)
      orthoApplianceType?: string; // New: Type d'appareil porté
      orthoApplianceTypeCustom?: string; // New: Type d'appareil personnalisé (si Autre est sélectionné)
      orthoYear?: string; // New: Année du traitement antérieur
      otherHistory?: string;
      previousExtractionsRefusal?: string;
      repriseApplianceType?: string; // New: Type d'appareil porté pour la reprise
      repriseApplianceTypeCustom?: string; // New: Type d'appareil personnalisé pour la reprise
      repriseYear?: string; // New: Année / Durée de la reprise
      repriseHistoryArch?: 'sup' | 'inf' | 'both' | ''; // New: Arcade concernée pour la reprise
      extractionsReason?: 'orthodontique' | 'pathologique' | ''; // New: Motif d'extraction ("Pour l'appareil" vs "Autre")
      extractedTeethForOrtho?: string; // New: Liste des dents extraites pour l'appareil
      extractedTeethOther?: string; // New: Liste des dents extraites pour d'autres raisons (caries, etc.)
      extractedTeethForOldOrtho?: string; // New: Liste des dents extraites pour l'ancien appareil (ODF antérieur)
    };
  };
  timeline: ODFTimelineStage[];
  wireTracker: WireRecord[];
  sessions: ODFSession[];
  financial: {
    totalAgreement: number;
    advancePayment: number;
    installments: { date: string; amount: number; notes?: string; method?: string }[];
  };
  expectedSessions: number;
  nextScheduledDate?: string;
  advancePayment?: number; // Alias for financial.advancePayment
  aiAnalysis?: string;
}

export interface ODFAntecedentOrthodontique {
  hasAntecedent: "Non" | "Oui";
  typeAppareil: string;
  typeAppareilAutre?: string;
  anneeTraitement: string;
  arcade: string;
  extractionsEffectuees: string;
  dentsExtraites: string;
  actesRealises: string;
  observations?: string;
}

export interface ODFRepriseTraitement {
  isReprise: "Non" | "Oui";
  appareilDejaPose: string;
  typeAppareil: string;
  typeAppareilAutre?: string;
  arcade: string;
  anneeDebut: string;
  extractionsEffectuees?: string;
  dentsExtraites?: string;
  observations?: string;
}

export type ODFToothExtractionDemand = "delabre" | "ortho";
export type ODFToothSoinDemand = "soigner" | "refaire";
export type ODFToothAnomalyType =
  | "Avulsion ancienne"
  | "Dent incluse"
  | "Agénésie"
  | "Dent ectopique"
  | "Dent en évolution"
  | "Dent soignée"
  | "Dent couronnée";

export interface ODFExamenEtatDentaire {
  demandesExo: Record<string, ODFToothExtractionDemand>;
  demandesSoins: Record<string, ODFToothSoinDemand>;
  anomalies: Record<string, ODFToothAnomalyType>;
  demandeDetartrage:
    | ""
    | "Oui"
    | "Bouche Complète"
    | "Arcade Supérieure"
    | "Arcade Inférieure";
  observations?: string;
}

export interface ODFPlanTraitement {
  planText: string;
  dureeValeur: string;
  dureeMois?: string;
  dureeSeances?: string;
  dureeUnite: "Mois" | "Séances";
  prixTotal?: string;
}

export interface ODFVisibleSections {
  etatDentaire?: boolean;
  antecedent?: boolean;
  repriseTraitement?: boolean;
}

export type ODFSeanceHygiene = "Bonne" | "Moyenne" | "Insuffisante";
export type ODFSeanceCooperation = "Excellente" | "Moyenne" | "Faible";
export type ODFProchainRdvUnite = "Jours" | "Semaines" | "Mois";

export interface ODFSeanceRecord {
  id: string;
  numero?: number;
  date: string;
  datePrevue?: string;
  retardJours?: number;
  hygiene: ODFSeanceHygiene;
  hygieneNotes?: string;
  actesRealises: string[];
  travailEffectue: string;
  filHaut?: string;
  filBas?: string;
  elastiques?: string;
  dentsRecollees?: string;
  incidents?: string;
  cooperation?: ODFSeanceCooperation;
  prochainRdvValeur?: number;
  prochainRdvUnite?: ODFProchainRdvUnite;
  prochainRdvDate?: string;
  prochainRdvObjectif?: string;
  montantVerse?: number;
  observations?: string;
  doctor?: string;
  doctorId?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ODFCollageBracketRecord {
  id: string;
  date: string;
  dents: string[];
  isGratuit: boolean;
  montant?: number;
  note?: string;
  doctor?: string;
  doctorId?: string;
  createdAt?: string;
}

export interface ODFVersementRecord {
  id: string;
  date: string;
  montant: number;
  note?: string;
  doctor?: string;
  doctorId?: string;
  createdAt?: string;
}

export interface ODFBilanCliniqueRow {
  id: string;
  titre: string;
  description: string;
}

export interface ODFDossierData {
  motifConsultation: string;
  examenDeFace: {
    symetrie: "Symétrique" | "Asymétrique" | "";
    egaliteEtages: "Égaux" | "Inégaux" | "";
    etageInferieur: "Normal" | "Augmenté" | "Diminué" | "";
    sourireGingival: "Absent" | "Modéré" | "Sévère" | "";
    observations?: string;
  };
  examenDeProfil: {
    profil: "Droit" | "Convexe" | "Concave" | "";
    planFrancfort: "Normal" | "Incliné" | "";
    angleNasoLabial: "Normal" | "Ouvert" | "Fermé" | "";
    levres: "Compétentes" | "Incompétentes" | "";
    observations?: string;
  };
  examenRelationsOcclusion: {
    relationMolaireGauche: "Classe I" | "Classe II" | "Classe III" | "";
    relationMolaireDroit: "Classe I" | "Classe II" | "Classe III" | "";
    relationCanineGauche: "Classe I" | "Classe II" | "Classe III" | "";
    relationCanineDroit: "Classe I" | "Classe II" | "Classe III" | "";
    ligneMediane: "Centrée" | "À droite" | "À gauche" | "";
    overjet: string;
    overbite: string;
    courbeDeSpee: "Plate" | "Moyenne" | "Profonde" | "";
    malocclusions: string[];
    observations?: string;
  };
  examenEspaceEncombrement: {
    diasteme: "Absent" | "Présent" | "";
    encombrementArcadeSup: "Aucun" | "Léger" | "Modéré" | "Sévère" | "";
    encombrementArcadeInf: "Aucun" | "Léger" | "Modéré" | "Sévère" | "";
    formeArcade: "Oval" | "Carrée" | "Triangulaire" | "";
    hygiene: "Bonne" | "Moyenne" | "Insuffisante" | "";
    observations?: string;
  };
  examenEtatDentaire?: ODFExamenEtatDentaire;
  antecedentOrthodontique?: ODFAntecedentOrthodontique;
  repriseTraitement?: ODFRepriseTraitement;
  cephalometrie?: ODFCephalometry;
  planDeTraitement?: ODFPlanTraitement;
  bilanCliniqueInitial?: ODFBilanCliniqueRow[];
  visibleSections?: ODFVisibleSections;
  seances?: ODFSeanceRecord[];
  collagesBrackets?: ODFCollageBracketRecord[];
  versements?: ODFVersementRecord[];
  prochainRdv?: {
    date?: string;
    observations?: string;
  };
  updatedAt?: string;
}

export interface PatientPhoto {
  id: string;
  patientId: string;
  treatmentKey?: string;
  type: 'general' | 'xray' | 'status' | 'analysis' | 'session_photo_1' | 'session_photo_2';
  url: string;
  date: string;
  tag?: 'before' | 'after' | string;
  rotation?: number;
}

export interface Medication {
  category?: string;
  name?: string;
  dosage: string;
  form?: string;
  boxCount?: string;
  dailyQty?: string;
  duration: string;
  instructions?: string;
}

export interface Prescription {
  id: string;
  patientId: string;
  date: string;
  medications: Medication[];
  doctor?: string;
  notes?: string;
  createdAt?: string;
}

export interface Appointment {
  id: string;
  patientId: string;
  patientName: string;
  date: string;
  time: string;
  duration?: number;
  reason: string;
  diseases?: string;
  doctor?: string;
  status: 'scheduled' | 'confirmed' | 'completed' | 'cancelled';
  created_at?: string;
}

export interface UserAccount {
  id: string;
  name: string;
  password: string;
  role: 'doctor' | 'nurse';
  active: boolean;
}

export interface DoctorAccount {
  id: string;
  name: string;
  username: string;
  visible: boolean;
  hasPassword: boolean;
  isPrimary: boolean;
  treatmentCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface DoctorDirectoryItem {
  id: string;
  name: string;
  visible: boolean;
  isPrimary: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface FormCustomization {
  nameFormat: 'full' | 'split';
  birthFormat: 'full' | 'year';
  genderStyle: 'binary' | 'custom' | 'multi';
  hiddenGenders: string[];
  showMedicalAlerts: boolean;
  showMedication: boolean;
  showGeneralInfo: boolean;
  showDoctorSelection: boolean;
  showReason: boolean;
  showAddress: boolean;
}

export interface Nurse {
  id: string;
  name: string;
  start_date?: string;
  active: number;
}

export interface NurseAttendance {
  nurse_id: string;
  date: string;
  status: 'absent';
  note?: string;
  created_at?: string;
}

export interface PatientDossierProps {
  patient: Patient;
  patients?: Patient[];
  onBack: () => void;
  role: "doctor" | "nurse";
  readOnly?: boolean;
  storage: {
    getPatient?: (patientId: string) => Promise<Patient | null>;
    getPatientTreatments: (patientId: string) => Treatment[];
    updateTreatment: (updated: Treatment) => Promise<any>;
    saveTreatment: (treatment: Treatment) => Promise<any>;
    deleteTreatment: (treatmentId: string) => Promise<any>;
    deleteTreatmentBulk?: (treatmentIds: string[]) => Promise<any>;
    getPatientPhotos: (patientId: string) => PatientPhoto[];
    savePhoto: (photo: PatientPhoto) => void;
    deletePhoto: (photoId: string) => void;
    searchPatients: (query: string) => Promise<Patient[]>;
    updatePatient: (updated: Patient) => Promise<Patient>;
  };
  onStatusUpdate?: (status: "waiting" | "called" | "finished" | "abandoned", doctor?: string, reason?: string) => void;
  onSendToWaitingRoom?: (patientId: string, doctor?: string, reason?: string) => Promise<void> | void;
  onRemoveFromWaitingRoom?: (patientId: string) => Promise<void> | void;
  onAnesthesia?: (patientId: string) => void | Promise<void>;
  appointments?: Appointment[];
  onScheduleAppointment?: () => void;
  onAddAppointment?: (appointment: Appointment) => void;
  onOpenCalendar?: (appointment?: Appointment, isMoving?: boolean, isEditing?: boolean, autoAdd?: boolean, doctorName?: string | null, reason?: string | null) => void;
  onUpdateAppointment?: (updated: Appointment) => void;
  onDeleteAppointment?: (id: string) => void;
  onNavigateToPatient?: (patientId: string) => void;
  onUpdatePatient?: (updated: Patient) => void;
  onDeletePatient?: (patientId: string) => void;
  onPrintDocument?: (type: string, data?: any) => void;
  lockedDoctorName?: string | null;
  settings: any;
  treatmentTypes?: {
    id: string;
    nameAr?: string;
    nameFr: string;
    defaultPrice: number;
  }[];
  dentalActs?: { id: string; ar: string; fr: string; en?: string; hidden?: boolean }[];
  protocols?: Record<string, { ar: string; fr: string }>;
  diseaseList?: {
    id: string;
    ar: string;
    fr: string;
    en?: string;
    conduite?: string;
    conduiteAr?: string;
    conduiteEn?: string;
  }[];
  initialShowAppointments?: boolean;
  quickPrices?: number[];
  subOptions?: Record<string, { fr: SubAct[] }>;
  onOpenSettings?: () => void;
  setSuccessToast?: (toast: {
    show: boolean;
    message: string;
    type?: "success" | "warning" | "error" | "info";
  }) => void;
  usageCounts?: Record<string, number>;
  paymentMode?: PaymentMode;
  isSpecialDisplayMode?: boolean;
  isOverlayHidden?: boolean;
  onToggleSpecialDisplayMode?: () => void;
  onWorkspaceActiveChange?: (active: boolean) => void;
  isOdontogramOpen?: boolean;
  onToggleOdontogram?: () => void;
  onCloseOdontogram?: () => void;
  onMinimize?: () => void;
  lang?: "fr" | "ar" | "en";
  t?: any;
}

export interface Laboratory {
  id?: number;
  name: string;
  address?: string;
  phone?: string;
  whatsapp?: string;
  created_at?: string;
}

