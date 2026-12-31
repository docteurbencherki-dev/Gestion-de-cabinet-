import { DEFAULT_CURRENCY_CODE, getCurrencySymbol, getStoredCurrencyCode } from './currencies';

export type Language = 'fr' | 'ar' | 'en';

export interface TranslationSchema {
  common: {
    save: string;
    cancel: string;
    delete: string;
    edit: string;
    add: string;
    search: string;
    loading: string;
    confirm: string;
    success: string;
    error: string;
    actions: string;
    back: string;
    close: string;
    print: string;
    export: string;
  };
  navigation: {
    dashboard: string;
    patients: string;
    waitingRoom: string;
    calendar: string;
    odf: string;
    settings: string;
    prothese: string;
  };
  patient: {
    dossier: string;
    registration: string;
    name: string;
    phone: string;
    age: string;
    gender: string;
    address: string;
    bloodType: string;
    medicalHistory: string;
    patientHasDebts: string;
  };
  displaySettings: {
    title: string;
    subtitle: string;
    save: string;
    close: string;
    sections: {
      waitingRoomElements: string;
      paymentResponsibility: string;
      nurseCollects: string;
      nurseCollectsDesc: string;
      doctorCollects: string;
      doctorCollectsDesc: string;
    };
    fields: {
      showDailyNum?: { label: string; desc: string };
      showWaitDuration: { label: string; desc: string };
      showAnesthesia?: { label: string; desc: string };
      showReason: { label: string; desc: string };
      showAgeGender?: { label: string; desc: string };
      showPhone: { label: string; desc: string };
      showStatus?: { label: string; desc: string };
      showClock: { label: string; desc: string };
      showStats?: { label: string; desc: string };
      showIPAddress?: { label: string; desc: string };
      showQuranWidget: { label: string; desc: string };
      showSupplicationsWidget?: { label: string; desc: string };
      showDateTimeWidget?: { label: string; desc: string };
      enableAdhan?: { label: string; desc: string };
      showQuickPatientBubble: { label: string; desc: string };
      showCall?: { label: string; desc: string };
      showConfirmRdv?: { label: string; desc: string };
    };
  };
  audioSettings: {
    title: string;
    subtitle: string;
    enablePatientCall: { label: string; desc: string };
    enableDebtAlert: { label: string; desc: string };
    enableDiseaseAlert: { label: string; desc: string };
    enableSystemAlerts: { label: string; desc: string };
  };
  receiptModal: {
    receipt: string;
    date: string;
    patient: string;
    treatment: string;
    amount: string;
    paid: string;
    remaining: string;
    print: string;
    close: string;
    currency: string;
    thankYou: string;
    newTab: string;
    tooth: string;
    newTabPrintHelp: string;
    defaultClinicName: string;
    defaultAddress: string;
    defaultPhone: string;
  };
  globalMessageSettings: {
    title: string;
    whatsappPhone: string;
    smsPhone: string;
    defaultMessage: string;
    save: string;
    placeholderMessage: string;
    placeholderPhone: string;
    reminderPrefix: string;
  };
  photoModal: {
    title: string;
    modifyTitle: string;
    addLine: string;
    addCircle: string;
    addArrow: string;
    deleteShape: string;
    cancel: string;
    save: string;
    cameraErrorSupport: string;
    cameraErrorReady: string;
    captureFailed: string;
    cameraErrorDenied: string;
    cameraInactive: string;
    stopCamera: string;
    startCamera: string;
    importPhoto: string;
    hideQr: string;
    smartSolution: string;
    scanTitle: string;
    scanDesc: string;
    photoTypeTitle: string;
    timingTitle: string;
    timingBefore: string;
    timingAfter: string;
    noPhotos: string;
    confirmDelete: string;
    types: {
      general: string;
      xray: string;
      status: string;
      analysis: string;
    };
  };
  messageSettings: {
    title: string;
    patientPhoneMissing: string;
    langLabel: string;
    contentLabel: string;
    placeholderMessage: string;
    sendVia: string;
    whatsapp: string;
    sms: string;
    delete: string;
    clinicPhoneMissing: string;
    reminderText: string;
    confirmText: string;
  };
  treatmentSettings: {
    title: string;
    acts: string;
    diseases: string;
    restore: string;
    addAct: string;
    labelFr: string;
    paymentMode: string;
    totalPrice: string;
    id: string;
    save: string;
    delete: string;
    edit: string;
    cancel: string;
    restoreConfirm: string;
    addActTitle: string;
    actNameLabel: string;
    actNamePlaceholder: string;
    cancelLabel: string;
    addLabel: string;
    addSubActTitle: string;
    subActFor: string;
    addSubActBtn: string;
    subActLabel: string;
    subActNamePlaceholder: string;
    priceLabel: string;
    manageCategories: string;
    show: string;
    hide: string;
    systemAct: string;
    diseaseTitle: string;
    diseaseSubtitle: string;
    diseaseLabelFr: string;
    diseaseLabelAr: string;
    diseaseInstructionsLabel: string;
    diseaseInstructionsLabelAr: string;
    diseasePlaceholder: string;
    diseasePlaceholderAr: string;
    diseaseInstructionsPlaceholder: string;
    diseaseInstructionsPlaceholderAr: string;
    actNameLabelAr: string;
    actNamePlaceholderAr: string;
    customizeSuggestions: string;
    add: string;
    actCategories: string;
  };
  waitingRoomTable: {
    waitingRoom: string;
    time: string;
    arrivalTime: string;
    confirmAppointment: string;
    patient: string;
    reason: string;
    present: string;
    appointmentStatus: string;
    phone: string;
    patientReminder: string;
    messageSettings: string;
    waitingDuration: string;
    anesthesia: string;
    status: string;
    action: string;
    waitingRoomReport: string;
    noPatients: string;
    todayAppts: string;
    tomorrowAppts: string;
    today: string;
    tomorrow: string;
    confirmed: string;
    postponed: string;
    cancelled: string;
    notConfirmedYet: string;
    reset: string;
    years: string;
    man: string;
    woman: string;
    underAnesthesia: string;
    anesthesiaAction: string;
    notArrivedYet: string;
    appointmentTime: string;
    lateBy: string;
    morningAppAfternoonArrival: string;
    onTime: string;
    numberNotRegistered: string;
    addNumber: string;
    completed: string;
    inTreatment: string;
    waiting: string;
    doctorBusy: string;
    recall: string;
    called: string;
    recalled: string;
    call: string;
    addInfoPlaceholder: string;
    doctor: string;
    all: string;
    allDoctors: string;
    calendar: string;
    lateByLabel: string;
    phoneVisible: string;
    phoneHidden: string;
    callVisible: string;
    callHidden: string;
    showPhoneTooltip: string;
    hidePhoneTooltip: string;
    showCallTooltip: string;
    hideCallTooltip: string;
  };
  nurseDashboard: {
    registerPatient: string;
    newMedicalFile: string;
    messageToDoctor: string;
    writeMessagePlaceholder: string;
    sendNow: string;
    appointments: string;
    emergencyCall: string;
    emergencyPlaceholder: string;
    sendAlert: string;
    selectPatientFirst: string;
    noPhoneNumber: string;
    sendWindowOpened: string;
    messageSentSuccess: string;
  };
  odontogram: {
    title: string;
    clinicalMapping: string;
    adult: string;
    child: string;
    carie: string;
    instrumentFracture: string;
    rootDelabre: string;
    guttaOverfill: string;
    implant: string;
    onlay: string;
    inlay: string;
    inlayCore: string;
    facette: string;
    apex: string;
    rootFracture: string;
    toothAbsent: string;
    reset: string;
    back: string;
    mesial: string;
    distal: string;
    milieu: string;
    selectFaces: string;
    mesialLabel: string;
    milieuLabel: string;
    distalLabel: string;
    confirm: string;
    cancel: string;
    tooth: string;
    obturation: string;
  };
  odf: {
    bilan: string;
    cephalo: string;
    ai: string;
    sessions: string;
    finance: string;
    save: string;
    occlusion: string;
    cephalometry: string;
    vertical: string;
    horizontal: string;
    photoUpload: string;
    radioUpload: string;
    facialExam: string;
    dentalExam: string;
    hygiene: string;
    crowding: string;
    midline: string;
    diastema: string;
    profile: string;
    symmetry: string;
    lips: string;
    nasolabialAngle: string;
    addSession: string;
    workDone: string;
    notes: string;
    date: string;
    total: string;
    advance: string;
    remaining: string;
    addPayment: string;
    progress: string;
    compare: string;
    initial: string;
    latest: string;
    nextAppointment: string;
    nextAppointmentIn: string;
    sessionsCount: string;
    expected: string;
    lateBy: string;
    days: string;
    faceExam: string;
    profileExam: string;
    planFrancfort: string;
    egaliteEtages: string;
    treatmentPlan: string;
    applianceType: string;
    adjustments: string;
    method: string;
    select: string;
    gummySmile: string;
    lowerThird: string;
    others: string;
    archShape: string;
    overjet: string;
    overbite: string;
    molarRelation: string;
    molarRelationDroit: string;
    molarRelationGauche: string;
    canineRelation: string;
    canineRelationDroit: string;
    canineRelationGauche: string;
    obsFace: string;
    obsProfil: string;
    obsRelations: string;
    obsEspace: string;
    obsCliniques: string;
    obsPlaceholder: string;
    relationsOcclusionHeader: string;
    espaceEncombrementHeader: string;
    encombrementSup: string;
    encombrementInf: string;
    courbeSpee: string;
    otherMalocclusionsLabel: string;
    unknown: string;
    verticalLabel: string;
    none: string;
    sagittalLabel: string;
    applianceTypeLabel: string;
    medicalNotice: string;
    areYouSure: string;
    yes: string;
    no: string;
    back: string;
    restore: string;
    clickToPlace: string;
    plottingModeActive: string;
    startAnalysis: string;
    analysisResults: string;
    manualEntry: string;
    intelligentAnalysis: string;
    intelligentAnalysisDesc: string;
    copied: string;
    copyAnalysis: string;
    regenerateAnalysis: string;
    creatingAnalysis: string;
    creatingAnalysisDesc: string;
    failedAnalysis: string;
    retry: string;
    readyToAnalyze: string;
    readyToAnalyzeDesc: string;
    launchIntelligentAnalysis: string;
    finalReport: string;
    modelingBasedOnData: string;
    analyzedData: string;
    occlusionClassLabel: string;
    closeLabel: string;
    editSession: string;
    addSessionNew: string;
    editTodaySessionDetails: string;
    newSessionToday: string;
    update: string;
    add: string;
    timeline: string;
    nextAppointmentLabel: string;
    today: string;
    calendarRdv: string;
    sessionLabel: string;
    seancePrefix: string;
    wireChange: string;
    elastics: string;
    bracketBonding: string;
    canineTraction: string;
    hygieneLabel: string;
    hygieneGood: string;
    hygieneFair: string;
    hygienePoor: string;
    modifyPayment: string;
    saveBtn: string;
    cancelBtn: string;
    editBtn: string;
    deletePayment: string;
    disclaimerText: string;
    selectXrayToAnalyze: string;
    serverError: string;
    analysisError: string;
    confirmDelete: string;
    irreversibleAction: string;
    deleteDossierConfirm: string;
    confirmDeletePayment: string;
    deletePaymentTitle: string;
    deleteVersementConfirm: string;
    globalBoard: string;
    deleteSessionConfirm: string;
    agoDays: string;
    remainingDays: string;
    bref_info: string;
    patientOrthoHistory: string;
    motifConsultation: string;
    motifPlaceholder: string;
    medicalHistoryLabel: string;
    medicalHistoryPlaceholder: string;
    otherHistory: string;
    otherHistoryPlaceholder: string;
    orthoHistoryTitle: string;
    orthoHistoryQuestion: string;
    yesPriorFailure: string;
    detailsPlaceholder: string;
    applianceTypeCarried: string;
    selectOrEnterType: string;
    specifyAppliancePlaceholder: string;
    treatmentYear: string;
    treatmentYearPlaceholder: string;
    concernedArch: string;
    archUpper: string;
    archLower: string;
    archBoth: string;
    extractedTeethPriorOrtho: string;
    extractedTeethPriorPlaceholder: string;
    extractedTeethOtherReasons: string;
    extractedTeethOtherPlaceholder: string;
    treatmentResume: string;
    treatmentResumeQuestion: string;
    yesResumeConfrere: string;
    detailsResumePlaceholder: string;
    extractedTeethPriorOrthoShort: string;
    extractedTeethPriorOrthoShortPlaceholder: string;
    plotLandmarks: string;
    landmarksRequiredForAnalysis: string;
    analysisNotes: string;
    addObservationsHelp: string;
    therapeuticStrategy: string;
    expectedSessionsLabel: string;
    expectedSessionsPlaceholder: string;
    quickSuggestions: string;
    detailsTreatmentPlan: string;
    treatmentPlanPlaceholder: string;
    totalPaid: string;
    paymentAmount: string;
    financialStatus: string;
    sessionsProgress: string;
    currentEvolutionDuration: string;
    wireWearDuration: string;
    patientPhoto: string;
    wireChangeAction: string;
    elasticsAction: string;
    bracketFixAction: string;
    impactedCanineAction: string;
    miniscrewAction: string;
    orthoHistoryUnsuccessful: string;
    noPriorOrtho: string;
    unspecified: string;
    facialType: string;
    orthoDiagnostic: string;
    noClinicalPhoto: string;
    noXray: string;
    noClinicalNotes: string;
    noExtractionsSpecified: string;
    noOtherNotes: string;
    noSessionRecorded: string;
    noScrewsNoBracketFix: string;
    noSession: string;
    noWireRecorded: string;
    noWire: string;
    noPriorOrthoTreatmentInterrupted: string;
    concernedArchLabel: string;
    treatmentDurationLabel: string;
    teethExtractedPriorLabel: string;
    teethExtractedOtherLabel: string;
    addPhotosInstruction: string;
    addRadiosInstruction: string;
    initialClinicalNotes: string;
    generalDossierNotes: string;
    noMedicalHistory: string;
    anamneseBack: string;
    anamneseSub: string;
    archUpperFull: string;
    archLowerFull: string;
    archBothFull: string;
    wireDays: string;
    placedOn: string;
    subjectToReplacement: string;
    checkWireChangeInstruction: string;
    hygieneStatusDesc: string;
    rebondedBracketsDesc: string;
    punctualityDesc: string;
    noTeethExtracted: string;
  };
  protheseTotale: {
    bilan: string;
    suivi: string;
    finance: string;
    dvo: string;
    teinte: string;
    forme: string;
    observations: string;
    labInstructions: string;
    labName: string;
    labCost: string;
    totalPatient: string;
    advance: string;
    remaining: string;
    save: string;
    title: string;
    medecinResponsable: string;
    photo: string;
    voirPhoto: string;
    supprimerPhoto: string;
    modifierPhoto: string;
    prixEtape: string;
    montantRestant: string;
    reste: string;
    modifier: string;
    supprimer: string;
    premierVersement: string;
    modifierVersement: string;
    enregistrer: string;
    annuler: string;
    seance: string;
    confirmSuppression: string;
    confirmSuppressionLabel: string;
    modifierSeance: string;
    date: string;
    titreEtape: string;
    prix: string;
    notes: string;
    saveChanges: string;
    newStep: string;
    stepTitlePlaceholder: string;
    selectPredefined: string;
    confirmPayment: string;
    observationsPlaceholder: string;
    labInstructionsPlaceholder: string;
    saveBilan: string;
    photosSection: string;
    imageCount: string;
    chooseImage: string;
    deleteImage: string;
    noSteps: string;
    noStepsDesc: string;
    chronology: string;
    financialSummary: string;
    totalPatientDossier: string;
    paymentsReceived: string;
    remainingToPay: string;
    installmentTitle: string;
    installmentSubtitle: string;
    journalTitle: string;
    journalSubtitle: string;
    initialVersement: string;
    initialVersementNotes: string;
    paymentNotePlaceholder: string;
    selectPredefinedSteps: string;
    backBtn: string;
    clinicalDetails: string;
    selectTeinte: string;
    protheseType: string;
    labNotesPlaceholder: string;
    carre: string;
    oval: string;
    triangulaire: string;
    hautType: string;
    basType: string;
    completType: string;
    empreintePrimaire: string;
    ajustage: string;
    jointPeripherique: string;
    empreinteSecondaire: string;
    priseOcclusion: string;
    essayageCire: string;
    livraison: string;
    controleAdaptation: string;
    rebasage: string;
    reparation: string;
    predefined: string;
    cash: string;
    check: string;
    otherPayment: string;
    contratLabo: string;
    notesPlaceholder: string;
    moduleActif: string;
    photosDuCas: string;
    dvoPlaceholder: string;
    labNamePlaceholder: string;
    montantPlaceholder: string;
    noteLibellePlaceholder: string;
  };
  bridge: {
    plan: string;
    piliers: string;
    gestion: string;
    suivi: string;
    finance: string;
    material: string;
    limitType: string;
    articulator: string;
    teethSelection: string;
    occlusionNotes: string;
    labName: string;
    labCost: string;
    save: string;
    modifier: string;
    supprimer: string;
    modifierVersement: string;
    enregistrer: string;
    annuler: string;
    confirmSuppression: string;
    confirmSuppressionLabel: string;
    modifierSeance: string;
    date: string;
    titreEtape: string;
    prix: string;
    notes: string;
    title: string;
    premium: string;
    specialty: string;
    characteristics: string;
    instructions: string;
    selectedTeethCount: string;
    diagnosticImages: string;
    panoramicRadio: string;
    panoramicRadioDesc: string;
    initialSituation: string;
    initialSituationDesc: string;
    prepLimits: string;
    prepLimitsDesc: string;
    occlusionTryIn: string;
    occlusionTryInDesc: string;
    logStep: string;
    addTreatmentPhase: string;
    operationDate: string;
    clinicalStepLabel: string;
    clinicalStepPlaceholder: string;
    stepPriceOptional: string;
    stepPricePlaceholder: string;
    logClinicalStep: string;
    followUpClinicalSteps: string;
    timelineDesc: string;
    noStepLogged: string;
    timelineEmptyDesc: string;
    noExtraFees: string;
    totalPatientDossier: string;
    paymentsReceived: string;
    contractAndLab: string;
    pricingAndExtRelations: string;
    baseForfait: string;
    initial: string;
    labNameLabel: string;
    labNamePlaceholder: string;
    addPayment: string;
    logNewTransaction: string;
    amountDa: string;
    notesLabel: string;
    notesPlaceholder: string;
    paymentsJournal: string;
    transactionsHistory: string;
    initialPayment: string;
    downpaymentDesc: string;
    pilier: string;
    pontic: string;
    dent: string;
    remainingToPay: string;
    confirmPayment: string;
  };
  standardTreatment: {
    libelleActe: string;
    placeholderCreateChoose: string;
    dateIntervention: string;
    prixSeance: string;
    versementSeance: string;
    observationsCliniques: string;
    placeholderObservations: string;
    imagerieClicles: string;
    cliche: string;
    importer: string;
    agrandir: string;
    boutonEnregistrement: string;
    boutonMettreAJour: string;
    boutonEnregistrer: string;
    boutonAnnuler: string;
    choixActe: string;
    chronologie: string;
    selectionnerActePreremplir: string;
    aucuneSeance: string;
    aucuneSeanceDesc: string;
    seance: string;
    regle: string;
    budgetTotal: string;
    totalPaie: string;
    restant: string;
    traitementTermine: string;
    traitementEnCours: string;
    consignerSeance: string;
    modifierSeance: string;
    saisissezIntervention: string;
    cliquezFormulaire: string;
    supprimer: string;
    actePredefini: string;
    suiviFicheClinique: string;
  };
  financial: {
    portfolio: string;
    totalActs: string;
    paid: string;
    ongoingTreatments: string;
    finishedSessionDebt: string;
    toRecover: string;
    globalVersement: string;
    addPayment: string;
    amount: string;
    remaining: string;
    amountExceeds: string;
    use: string;
    paymentMethod: string;
    cash: string;
    card: string;
    check: string;
    confirming: string;
    confirmPayment: string;
  };
  calendar: {
    title: string;
    settings: string;
    firstDay: string;
    holidays: string;
    fullDay: string;
    halfDay: string;
    none: string;
    saturday: string;
    sunday: string;
    monday: string;
    search: string;
    day: string;
    week: string;
    month: string;
    add: string;
    patient: string;
    time: string;
    date: string;
    reason: string;
    save: string;
    cancel: string;
    selectPatient: string;
    startHour: string;
    endHour: string;
    eventLayout: string;
    overlap: string;
    sideBySide: string;
    scrollMode: string;
    scroll: string;
    full: string;
    motifs: string[];
    chooseDuration: string;
    chooseDoctor: string;
    chooseTime: string;
    choosePeriod: string;
    noReason: string;
    periodAndDate: string;
    clickToChoosePeriod: string;
    motifPlaceholder: string;
    timeNotSelected: string;
    doctorLabel: string;
    cancelApp: string;
    cancelAppConfirm: string;
    deleteApp: string;
    deleteAppConfirm: string;
    existingAppWarning: string;
    existingAppWarningMsg: string;
    oneHour: string;
    twoHours: string;
    patientAlreadyHasApp: string;
    bookingFor: string;
    treatmentDuration: string;
    minuteShort: string;
    prochainRdv: string;
    prochainRdvPlanned: string;
    selectAll: string;
    deselectAll: string;
    morning: string;
    evening: string;
    fullDaySlot: string;
    rdvDuration: string;
    hide: string;
    selectPatientError: string;
    selectDateError: string;
    duplicateRdvError: string;
  };
  app: {
    clinicName: string;
    nurseInterface: string;
    doctorDashboard: string;
    online: string;
    offline: string;
    scanQR: string;
    registerPatient: string;
    dailyList: string;
    patientsCount: string;
    time: string;
    patient: string;
    reason: string;
    status: string;
    sent: string;
    waiting: string;
    noPatients: string;
    fullName: string;
    ageInput: string;
    gender: string;
    man: string;
    woman: string;
    reasonLabel: string;
    historyLabel: string;
    saveBtn: string;
    mandatoryReason: string;
    modalSuccess: string;
    modalInstruction: string;
    modalSummary: string;
    modalBtn: string;
    modalNote: string;
    statsTotal: string;
    statsDate: string;
    doctorTableTitle: string;
    refresh: string;
    genderCol: string;
    historyCol: string;
    dateCol: string;
    years: string;
    placeholderName: string;
    placeholderAge: string;
    placeholderReason: string;
    placeholderHistory: string;
    address: string;
    placeholderAddress: string;
    footer: string;
    errorFetch: string;
    successSent: string;
    alertTitle: string;
    alertName: string;
    alertAge: string;
    alertGender: string;
    alertReason: string;
    alertHistory: string;
    alertReceived: string;
    emergencyCall: string;
    emergencyPlaceholder: string;
    sendAlert: string;
    emergencyTitle: string;
    gotIt: string;
    syncNow: string;
    syncing: string;
    syncSuccess: string;
    syncError: string;
    cleaning: string;
    cleanSuccess: string;
    accountError: string;
    activeAccount: string;
    lastSync: string;
    noAccount: string;
    waitingRoom: string;
    appointments: string;
    arrivalTime: string;
    waitingDuration: string;
    all: string;
    onlyAppointments: string;
    waitingOrder: string;
    present: string;
    notArrived: string;
    markArrived: string;
    appointmentAlert: string;
    appointmentTimeIs: string;
    remainingTime: string;
    lateBy: string;
    earlyBy: string;
    minutes: string;
    hours: string;
    dayShorthand: string;
    hourShorthand: string;
    logout: string;
    changeUser: string;
    transferToWaiting: string;
    takeAppointment: string;
    today: string;
    anotherDay: string;
    openFile: string;
    salleAttente: string;
    rdv: string;
    confirmAppointment: string;
    appointmentStatus: string;
    phone: string;
    patientReminder: string;
    messageSettings: string;
    anesthesia: string;
    action: string;
    waitingRoomReport: string;
    patientsInWaiting: string;
    method: string;
    sending: string;
    doctorNumber: string;
    numberNotRegistered: string;
    save: string;
    confirmed: string;
    postponed: string;
    cancelled: string;
    notConfirmedYet: string;
    reset: string;
    underAnesthesia: string;
    notArrivedYet: string;
    appointmentTime: string;
    onTime: string;
    morningAppAfternoonArrival: string;
    smartSearch: string;
    existingPatients: string;
    selectToImport: string;
    diseases: string;
    medication: string;
    registrationDate: string;
      generalInformation: string;
    firstVisit: string;
    lastVisit: string;
    medicalAlert: string;
    doctorNotesTitle: string;
    doctorNotesSubtitle: string;
    doctorNotesPlaceholder: string;
    doctorNotesSave: string;
    doctorNotesSaved: string;
    doctorNotesNote: string;
    confirmTitle: string;
    waitConfirmQuestion: string;
    yesConfirm: string;
    alreadyInWaiting: string;
    nurseCallTitle: string;
    writeIntercomPlaceholder: string;
    sendCallBtn: string;
    printCenterTitle: string;
    printCatClinical: string;
    printCatReport: string;
    printCatAbsence: string;
    printOptionPrescription: string;
    printOptionReferral: string;
    printOptionReport: string;
    printOptionAbsence: string;
    printOptionXray: string;
    editInfoTitle: string;
    saveChangesBtn: string;
    writeInfoPlaceholder: string;
    noInformation: string;
    medicalHistoryTitle: string;
    medicalHistoryPlaceholder: string;
    medicalHistoryComma: string;
    currentMedication: string;
    noMedicalHistory: string;
    appointmentsTitle: string;
    noAppointments: string;
    appointmentConfirmed: string;
    appointmentDefaultReason: string;
    treatmentDossierGeneral: string;
    treatmentDossierTooth: string;
    responsibleDoctor: string;
    quit: string;
    photosAndImaging: string;
    intercomCall: string;
    editInformation: string;
    flipCard: string;
    backOfDossier: string;
    fullNameField: string;
    firstNameField: string;
    lastNameField: string;
    ageField: string;
    genderField: string;
    manLabel: string;
    womanLabel: string;
    phoneField: string;
    addressField: string;
    birthDateField: string;
    yesterday: string;
    agoDays: string;
    galleryTitle: string;
    gallerySubTitle: string;
    takePhoto: string;
    importFile: string;
    allPhotos: string;
    clinicalPhotos: string;
    xrays: string;
    beforeLabel: string;
    afterLabel: string;
    xrayLabel: string;
    clinicalLabel: string;
    atHourLabel: string;
    noImagesFound: string;
    noImagesSub: string;
    cameraNotSupported: string;
    cameraAccessDenied: string;
    processingCamera: string;
    captureFail: string;
    confirmDeletePhoto: string;
    setAsProfile: string;
    profileActive: string;
    deletePhotoTitle: string;
    profileBadge: string;
    selectPatientAntecedents: string;
    diseaseDiabetes: string;
    diseaseHypertension: string;
    diseaseHeartDisease: string;
    diseaseAsthma: string;
    diseaseHepatitis: string;
    diseaseHemophilia: string;
    diseasePregnancy: string;
    diseaseAllergy: string;
    diseaseGastritis: string;
    diseaseEpilepsy: string;
    diseaseThyroid: string;
    diseaseAnemia: string;
    diseaseKidney: string;
  };
  acts: {
    omnipratique: string;
    chirurgie: string;
    parodontologie: string;
    implantologie: string;
    orthodontie: string;
    prothese: string;
    esthetique: string;
    radiologie: string;
    soin_dentaire: string;
    eclaircissement: string;
  };
  sharedUi: {
    months: string[];
    monthsShort: string[];
    weekdays: string[];
    weekdaysShort: string[];
    year: string;
    chooseYear: string;
    currentMonthBadge: string;
    indicator: string;
    total: string;
    today: string;
    tomorrow: string;
    otherDates: string;
    close: string;
    cancel: string;
    save: string;
    add: string;
    edit: string;
    delete: string;
    actions: string;
    powerMenu: {
      logout: string;
      quit: string;
      tooltip: string;
    };
    audio: {
      quran: string;
      radio: string;
      close: string;
      playing: string;
    };
    home: {
      appSubtitle: string;
      attendingDoctor: string;
      principalPractitioner: string;
      waitingRoom: string;
      openWaitingRoom: string;
      statistics: string;
      statsTitle: string;
      agenda: string;
      openAgenda: string;
      openReminders: string;
      noReminder: string;
      pendingSuffix: string;
      newPatient: string;
      addNewPatient: string;
      allPatients: string;
      viewAllPatients: string;
      charges: string;
      chargesSub: string;
      consumables: string;
      consumablesSub: string;
      settings: string;
      intercom: string;
      openIntercom: string;
      intercomCalling: string;
      intercomConnected: string;
    };
    statistics: {
      revenue: string;
      patientsCount: string;
      newPatients: string;
      consumables: string;
      charges: string;
      netAmount: string;
      patientSingular: string;
      patientPlural: string;
      newSingular: string;
      newPlural: string;
      dayDetails: string;
      totalCollected: string;
      totalPatients: string;
      newRegistered: string;
      payments: string;
      noPayments: string;
      dossiersAndAppts: string;
      newDossierCreated: string;
      apptAt: string;
      consumablesPurchased: string;
      quantity: string;
      supplier: string;
    };
    waitingRoomKpi: {
      ariaLabel: string;
      dailyRevenue: string;
      dayRevenue: string;
      collectedToday: string;
      collectedDay: string;
      remainingToPay: string;
      remainingSub: string;
      noRemaining: string;
      totalOfDay: string;
      totalBilledActs: string;
      totalActsPrefix: string;
      net: string;
      netShortRevenue: string;
      netShortConsu: string;
      netShortCharges: string;
      treatmentPerformed: string;
      noPatientsThatDay: string;
      noPatientsThatDayDesc: string;
      returnToToday: string;
      nextDay: string;
    };
    allPatients: {
      performedAct: string;
      nextAppointment: string;
      prothese: string;
      odf: string;
      filterAll: string;
      filterToday: string;
      filterTomorrow: string;
      filterWeek: string;
      filterMonth: string;
      filterCustomMonth: string;
      filterYear: string;
      filterLateAppt: string;
    };
    charges: {
      summaryTitle: string;
      perDay: string;
      perMonth: string;
      perYear: string;
      annual: string;
      perYearShort: string;
      annualAmount: string;
      rent: string;
      taxes: string;
      casnos: string;
      nurse: string;
      nurseInsurance: string;
      waste: string;
      electricityWater: string;
      telecom: string;
      addAssistant: string;
      removeAssistant: string;
      quarterPrefix: string;
    };
    consumables: {
      newPurchase: string;
      purchaseSingular: string;
      purchasePlural: string;
      monthTotal: string;
    };
    reminders: {
      reminderSingular: string;
      reminderPlural: string;
      pending: string;
      doneSingular: string;
      donePlural: string;
      done: string;
      snoozed: string;
      testSound: string;
      newReminder: string;
      editReminder: string;
      monthSummary: string;
      emptyYear: string;
      emptyYearSub: string;
      colDate: string;
      colTime: string;
      colTitle: string;
      colStatus: string;
      colActions: string;
      inPrefix: string;
      minuteShort: string;
      hourShort: string;
      daySingular: string;
      dayPlural: string;
      fieldTitle: string;
      fieldTitlePlaceholder: string;
      fieldDate: string;
      fieldTime: string;
      fieldNotes: string;
      fieldNotesPlaceholder: string;
      addReminderBtn: string;
      saveChangesBtn: string;
      confirmDeleteTitle: string;
      confirmDeleteMsg: string;
      alertBadge: string;
      alertDue: string;
      snooze5: string;
      snooze15: string;
      dismiss: string;
      soundActive: string;
      soundMuted: string;
      queueMore: string;
      testExampleTitle: string;
      testExampleNotes: string;
    };
  };
}

export const dictionaries: Record<Language, TranslationSchema> = {
  fr: {
    common: {
      save: "Enregistrer",
      cancel: "Annuler",
      delete: "Supprimer",
      edit: "Modifier",
      add: "Ajouter",
      search: "Rechercher",
      loading: "Chargement...",
      confirm: "Confirmer",
      success: "Succès",
      error: "Erreur",
      actions: "Actions",
      back: "Retour",
      close: "Fermer",
      print: "Imprimer",
      export: "Exporter"
    },
    navigation: {
      dashboard: "Tableau de bord",
      patients: "Patients",
      waitingRoom: "Salle d'attente",
      calendar: "Calendrier",
      odf: "ODF",
      settings: "Paramètres",
      prothese: "Prothèse"
    },
    patient: {
      dossier: "Dossier Patient",
      registration: "Inscription Patient",
      name: "Nom complet",
      phone: "N° de téléphone",
      age: "Âge",
      gender: "Genre",
      address: "Adresse",
      bloodType: "Groupe sanguin",
      medicalHistory: "Antécédents médicaux",
      patientHasDebts: "Ce patient a des dettes"
    },
    displaySettings: {
      title: "Paramètres d'affichage",
      subtitle: "Contrôlez les informations affichées dans le tableau",
      save: "Enregistrer les modifications",
      close: "Fermer",
      sections: {
        waitingRoomElements: "Éléments affichés en salle d'attente",
        paymentResponsibility: "Responsabilité d'encaissement des paiements",
        nurseCollects: "L'infirmière encaisse",
        nurseCollectsDesc: "L'infirmière gère les paiements et encaissements depuis la réception.",
        doctorCollects: "Le docteur encaisse",
        doctorCollectsDesc: "Le docteur gère et encaisse lui-même les paiements en cabinet."
      },
      fields: {
        showWaitDuration: {
          label: "Durée d'attente",
          desc: "Afficher le temps écoulé depuis l'arrivée"
        },
        showReason: {
          label: "Motif de visite",
          desc: "Afficher le motif de la consultation"
        },
        showPhone: {
          label: "Numéro de téléphone",
          desc: "Afficher le numéro de téléphone"
        },
        showClock: {
          label: "Horloge",
          desc: "Afficher l'heure d'arrivée ou RDV"
        },
        showQuranWidget: {
          label: "Lecteur de Coran (Coran)",
          desc: "Afficher ou masquer le lecteur du Saint Coran"
        },
        showQuickPatientBubble: {
          label: "Bouton d'accès rapide aux patients",
          desc: "Afficher une bulle flottante en bas à gauche de la liste des patients pour un accès direct"
        },
        showCall: {
          label: "Appel (Boutons et colonne d'appel)",
          desc: "Afficher ou masquer les boutons et options d'appel dans la clinique et la salle d'attente"
        },
        showConfirmRdv: {
          label: "Confirmer RDV",
          desc: "Afficher ou masquer la colonne de confirmation des rendez-vous (Confirmé, Non confirmé, Annulé)"
        }
      }
    },
    audioSettings: {
      title: "Paramètres Audio & Vocaux",
      subtitle: "Gérez et configurez la synthese vocale et les alertes de l'application.",
      enablePatientCall: {
        label: "Appel vocal du patient",
        desc: "Prononcer le nom du patient par haut-parleur au moment de l'appel."
      },
      enableDebtAlert: {
        label: "Alerte vocale des dettes",
        desc: "Annoncer de vive voix si le patient a des dettes à l'ouverture de sa fiche."
      },
      enableDiseaseAlert: {
        label: "Alerte vocale des maladies",
        desc: "Annoncer de vive voix si le patient a une maladie ou un antécédent médical à l'ouverture de sa fiche."
      },
      enableSystemAlerts: {
        label: "Sons et alarmes du système",
        desc: "Jouer des sons d'avertissement pour les appels de l'infirmière ou de l'assistant."
      }
    },
    receiptModal: {
      receipt: "Reçu de Paiement",
      date: "Date",
      patient: "Patient",
      treatment: "Traitement",
      amount: "Montant Total",
      paid: "Montant Payé",
      remaining: "Reste à payer",
      print: "Imprimer le reçu",
      close: "Fermer",
      currency: "DA",
      thankYou: "Merci de votre confiance",
      newTab: "Nouvel Onglet",
      tooth: "Dent",
      newTabPrintHelp: "Ouvrir dans une nouvelle fenêtre si l'impression ne fonctionne pas",
      defaultClinicName: "Clinique Alyakeen Dentaire",
      defaultAddress: "Adresse de la clinique",
      defaultPhone: "05XX XX XX XX"
    },
    globalMessageSettings: {
      title: "Paramètres des messages automatiques",
      whatsappPhone: "Numéro WhatsApp Clinique",
      smsPhone: "Numéro SMS Clinique",
      defaultMessage: "Message par défaut",
      save: "Enregistrer les paramètres",
      placeholderMessage: "Écrivez le message par défaut ici...",
      placeholderPhone: "05XX XX XX XX",
      reminderPrefix: "Rappel: Vous avez un rendez-vous demain à [Heure] 🕒"
    },
    photoModal: {
      title: "Photos",
      modifyTitle: "Modifier la photo",
      addLine: "Ajouter ligne",
      addCircle: "Ajouter cercle",
      addArrow: "Ajouter flèche",
      deleteShape: "Supprimer",
      cancel: "Annuler",
      save: "Enregistrer",
      cameraErrorSupport: "La caméra n'est pas supportée ou nécessite HTTPS",
      cameraErrorReady: "Caméra pas encore prête, attendez quelques secondes",
      captureFailed: "Capture échouée",
      cameraErrorDenied: "Accès à la caméra refusé. Veuillez vérifier les permissions de votre navigateur.",
      cameraInactive: "Caméra non active",
      stopCamera: "Arrêter caméra",
      startCamera: "Activer caméra",
      importPhoto: "Importer photo",
      hideQr: "Masquer QR",
      smartSolution: "Solution Intelligente (Scanner)",
      scanTitle: "Prendre avec votre téléphone",
      scanDesc: "Scannez ce code pour transformer votre smartphone en caméra et envoyer les photos ici en temps réel.",
      photoTypeTitle: "TYPE DE PHOTO",
      timingTitle: "TIMING",
      timingBefore: "Avant",
      timingAfter: "Après",
      noPhotos: "Aucune photo",
      confirmDelete: "Confirmer la suppression?",
      types: {
        general: "Général",
        xray: "Radio",
        status: "État",
        analysis: "Analyse"
      }
    },
    messageSettings: {
      title: "Paramètres du message",
      patientPhoneMissing: "Numéro du patient non enregistré",
      langLabel: "Langue du message",
      contentLabel: "Contenu du message",
      placeholderMessage: "Écrivez la suite du message ici...",
      sendVia: "Envoyer via",
      whatsapp: "WhatsApp",
      sms: "SMS",
      delete: "Supprimer",
      clinicPhoneMissing: "Numéro de la clinique non enregistré",
      reminderText: "Rappel: Vous avez un rendez-vous demain à {time} 🕒",
      confirmText: "N'oubliez pas. Pour confirmer ou annuler, veuillez nous contacter."
    },
    treatmentSettings: {
      title: "Configuration du Cabinet",
      acts: "Types d'actes",
      diseases: "Pathologies",
      restore: "Restaurer",
      addAct: "Ajouter un type d'acte",
      labelFr: "Libellé Français",
      paymentMode: "Mode de Paiement",
      totalPrice: "Prix Global du Traitement",
      id: "Identifiant (ID)",
      save: "Enregistrer les modifications",
      delete: "Supprimer",
      edit: "Modifier",
      cancel: "Annuler",
      restoreConfirm: "Restaurer la liste par défaut ?",
      addActTitle: "Ajouter un type d'acte ou une catégorie",
      actNameLabel: "Nom de la catégorie",
      actNamePlaceholder: "Ex: Chirurgie Plus...",
      cancelLabel: "Annuler",
      addLabel: "Ajouter",
      addSubActTitle: "Ajouter un acte réalisé",
      subActFor: "Pour",
      addSubActBtn: "Ajouter un acte réalisé",
      subActLabel: "Nom de l'acte réalisé...",
      subActNamePlaceholder: "Nom de l'acte réalisé...",
      priceLabel: "Prix",
      manageCategories: "Gérer les catégories",
      show: "Afficher",
      hide: "Masquer",
      systemAct: "Acte système (Non supprimable)",
      diseaseTitle: "Gestion des Pathologies",
      diseaseSubtitle: "PERSONNALISEZ VOTRE LISTE D'ALERTES MÉDICALES",
      diseaseLabelFr: "Nom de la pathologie (Français)",
      diseaseLabelAr: "Nom de la pathologie (Arabe)",
      diseaseInstructionsLabel: "Conduite à tenir (Français)",
      diseaseInstructionsLabelAr: "Conduite à tenir (Arabe)",
      diseasePlaceholder: "Ex: Diabète...",
      diseasePlaceholderAr: "Ex: السكري...",
      diseaseInstructionsPlaceholder: "Écrivez ici la conduite à tenir en Français...",
      diseaseInstructionsPlaceholderAr: "Écrivez ici la conduite à tenir en Arabe...",
      actNameLabelAr: "Nom de la catégorie (Arabe)",
      actNamePlaceholderAr: "Ex: تقويم الأسنان...",
      customizeSuggestions: "PERSONNALISATION DES SUGGESTIONS",
      add: "Ajouter",
      actCategories: "Type d'actes (Catégories)"
    },
    waitingRoomTable: {
      waitingRoom: "Salle d'attente",
      time: "Heure",
      arrivalTime: "Heure d'arrivée",
      confirmAppointment: "Confirmer RDV",
      patient: "Patient",
      reason: "Motif de consultation",
      present: "Présent",
      appointmentStatus: "Statut du RDV",
      phone: "Téléphone",
      patientReminder: "Rappel Patient",
      messageSettings: "Paramètres des messages",
      waitingDuration: "Durée d'attente",
      anesthesia: "Anesthésie",
      status: "Statut",
      action: "Action",
      waitingRoomReport: "Rapport Salle d'attente",
      noPatients: "Aucun patient aujourd'hui",
      todayAppts: "RDV d'aujourd'hui",
      tomorrowAppts: "RDV de demain",
      today: "Aujourd'hui",
      tomorrow: "Demain",
      confirmed: "Confirmé",
      postponed: "Reporté",
      cancelled: "Annulé",
      notConfirmedYet: "Non confirmé",
      reset: "Réinitialiser",
      years: "ans",
      man: "Homme",
      woman: "Femme",
      underAnesthesia: "Sous Anesthésie",
      anesthesiaAction: "Anesthésie",
      notArrivedYet: "Pas encore arrivé",
      appointmentTime: "Heure du RDV",
      lateBy: "Retard de : ",
      morningAppAfternoonArrival: "RDV matin, arrivée après-midi",
      onTime: "À l'heure",
      numberNotRegistered: "Numéro non enregistré",
      addNumber: "Enregistrer le numéro",
      completed: "Traité",
      inTreatment: "Au cours de soins",
      waiting: "En attente",
      doctorBusy: "Docteur occupé",
      recall: "Rappeler",
      called: "Appelé",
      recalled: "Rappelé",
      call: "Appeler",
      addInfoPlaceholder: "Ajouter infos rapides...",
      doctor: "DOCTEUR",
      all: "Historique d'aujourd'hui",
      allDoctors: "Tous les médecins",
      calendar: "Agenda",
      lateByLabel: "En retard de",
      phoneVisible: "Tél visible",
      phoneHidden: "Tél masqué",
      callVisible: "Appel visible",
      callHidden: "Appel masqué",
      showPhoneTooltip: "Afficher le numéro de téléphone",
      hidePhoneTooltip: "Masquer le numéro de téléphone",
      showCallTooltip: "Afficher le bouton et colonne Appel",
      hideCallTooltip: "Masquer le bouton et colonne Appel"
    },
    nurseDashboard: {
      registerPatient: "Nouveau Patient",
      newMedicalFile: "Nouveau dossier médical",
      messageToDoctor: "Message au Docteur",
      writeMessagePlaceholder: "Écrivez votre message...",
      sendNow: "Envoyer maintenant",
      appointments: "Rendez-vous",
      emergencyCall: "Appel d'urgence",
      emergencyPlaceholder: "Écrivez le message de détresse...",
      sendAlert: "Envoyer l'alerte",
      selectPatientFirst: "Veuillez d'abord sélectionner le patient",
      noPhoneNumber: "Pas de numéro de téléphone",
      sendWindowOpened: "Fenêtre d'envoi ouverte",
      messageSentSuccess: "Message envoyé avec succès"
    },
    odontogram: {
      title: "Odontogramme Anatomique Interactif",
      clinicalMapping: "Clinical Mapping",
      adult: "Adulte",
      child: "Enfant",
      carie: "Carie",
      instrumentFracture: "Instrument fracture",
      rootDelabre: "Rcine delabre",
      guttaOverfill: "Dépassement gutta",
      implant: "Implant",
      onlay: "Onlay",
      inlay: "Inlay",
      inlayCore: "Inlay Core",
      facette: "Facette",
      apex: "Apex",
      rootFracture: "Racine fracture",
      toothAbsent: "Dent absent",
      reset: "Reset",
      back: "Retour",
      mesial: "Mesial",
      distal: "Distal",
      milieu: "Milieu",
      selectFaces: "Sélection des faces",
      mesialLabel: "Mésial (M)",
      milieuLabel: "Milieu (O)",
      distalLabel: "Distal (D)",
      confirm: "Confirmer",
      cancel: "Annuler",
      tooth: "Dent",
      obturation: "Obturation"
    },
    odf: {
      bilan: "Dossier Patient",
      cephalo: "Analyse Céphalo",
      ai: "Analyse IA",
      sessions: "Séances/Suivi",
      finance: "Finances",
      save: "Enregistrer",
      occlusion: "Classe d'occlusion",
      cephalometry: "Céphalométrie (Landmarks)",
      vertical: "Analyse Verticale",
      horizontal: "Analyse Horizontale",
      photoUpload: "Photos Cliniques",
      radioUpload: "Radiographies",
      facialExam: "Examen Facial",
      dentalExam: "Examen Intra-Oral",
      hygiene: "Hygiène",
      crowding: "DDM",
      midline: "Ligne médiane",
      diastema: "Diastème",
      profile: "Profil",
      symmetry: "Symétrie",
      lips: "Lèvres",
      nasolabialAngle: "Angle naso-labial",
      addSession: "Ajouter une séance",
      workDone: "Travail effectué",
      notes: "Notes",
      date: "Date",
      total: "Total Agreement",
      advance: "Apport Initial",
      remaining: "Reste à payer",
      addPayment: "Ajouter un paiement",
      progress: "Progression",
      compare: "Comparaison",
      initial: "Initial",
      latest: "Dernière",
      nextAppointment: "Prochain RDV",
      nextAppointmentIn: "Prochain RDV dans (jours)",
      sessionsCount: "Nb de séances",
      expected: "Prévu",
      lateBy: "En retard de",
      days: "jours",
      faceExam: "Examen de Face",
      profileExam: "Examen de Profil",
      planFrancfort: "Plan de Francfort",
      egaliteEtages: "Égalité des étages",
      treatmentPlan: "Plan de Traitement",
      applianceType: "Type d'Appareil",
      adjustments: "Réglages d'appareil",
      method: "Mode de paiement",
      select: "Sélectionner...",
      gummySmile: "Sourire Gingival",
      lowerThird: "Étage Inférieur",
      others: "Autres observations...",
      archShape: "Forme Arcade",
      overjet: "Overjet",
      overbite: "Overbite",
      molarRelation: "Relation molaire",
      molarRelationDroit: "Relation molaire droit",
      molarRelationGauche: "Relation molaire gauche",
      canineRelation: "Relation canine",
      canineRelationDroit: "Relation canine droit",
      canineRelationGauche: "Relation canine gauche",
      obsFace: "Observations - Examen de Face",
      obsProfil: "Observations - Examen de Profil",
      obsRelations: "Observations - Relations & Occlusion",
      obsEspace: "Observations - Espace & Encombrement",
      obsCliniques: "Observations cliniques",
      obsPlaceholder: "Saisissez vos observations ou notes de traitement ici...",
      relationsOcclusionHeader: "EXAMEN INTRA-ORAL / RELATIONS & OCCLUSION",
      espaceEncombrementHeader: "EXAMEN INTRA-ORAL / ESPACE & ENCOMBREMENT",
      encombrementSup: "Encombrement arcade sup.",
      encombrementInf: "Encombrement arcade inf.",
      courbeSpee: "Courbe de Spee",
      otherMalocclusionsLabel: "Malocclusions",
      unknown: "Inconnu",
      verticalLabel: "Vertical",
      none: "Aucun",
      sagittalLabel: "Sagittal",
      applianceTypeLabel: "Appareillage",
      medicalNotice: "Notice Médicale",
      areYouSure: "Confirmer ?",
      yes: "Oui",
      no: "Non",
      back: "Retour",
      restore: "Restaurer",
      clickToPlace: "Cliquer pour placer :",
      plottingModeActive: "Mode de tracé actif",
      startAnalysis: "Lancer l'analyse",
      analysisResults: "Résultats de l'analyse",
      manualEntry: "Saisie Manuelle",
      intelligentAnalysis: "Analyse Orthodontique Assistée par IA",
      intelligentAnalysisDesc: "Génération automatique de diagnostic et suggestions thérapeutiques basées sur l'examen clinique et la céphalométrie.",
      copied: "Copié !",
      copyAnalysis: "Copier l'analyse",
      regenerateAnalysis: "Régénérer l'analyse",
      creatingAnalysis: "Création de l'analyse clinique en cours...",
      creatingAnalysisDesc: "Modélisation des relations occlusales, des données faciales, de la divervence squelettique et alignements d'arcwire...",
      failedAnalysis: "Échec de la génération de l'analyse",
      retry: "Réessayer",
      readyToAnalyze: "Prêt à analyser le cas orthodontique",
      readyToAnalyzeDesc: "L'intelligence artificielle va étudier les mesures squelettiques sagittales et verticales saisies, la classification d'occlusion, l'encombrement dentaire et le type d'appareil afin de vous d'étayer une suggestion clinique d'orthodontie sur mesure.",
      launchIntelligentAnalysis: "Lancer l'analyse orthodontique",
      finalReport: "Rapport d'analyse clinique final d'ODF",
      modelingBasedOnData: "Modélisation basée sur les entrées cliniques",
      analyzedData: "Données Cliniques Prises en Compte",
      occlusionClassLabel: "Classe Occl.",
      closeLabel: "Fermer",
      editSession: "Modifier la séance",
      addSessionNew: "Ajouter une Séance",
      editTodaySessionDetails: "Nouvelle intervention pour aujourd'hui",
      newSessionToday: "Nouvelle séance du jour",
      update: "Mettre à jour",
      add: "Ajouter",
      timeline: "Chronologie des Interventions",
      nextAppointmentLabel: "Prochain RDV :",
      today: "Auj",
      calendarRdv: "Calendrier RDV",
      sessionLabel: "Séance",
      seancePrefix: "S",
      wireChange: "Fil",
      elastics: "Élastiques",
      bracketBonding: "Recollage",
      canineTraction: "Traction Canine",
      hygieneLabel: "Hygiène",
      hygieneGood: "Excellent",
      hygieneFair: "Moyen",
      hygienePoor: "Mauvais",
      modifyPayment: "Modifier le Versement",
      saveBtn: "Enregistrer",
      cancelBtn: "Annuler",
      editBtn: "Modifier",
      deletePayment: "Supprimer",
      disclaimerText: "Les analyses cliniques générées par notre IA ne constituent pas un avis médical définitif. Valisez toujours cliniquement avant d'entamer le traitement.",
      selectXrayToAnalyze: "Sélectionnez une radiographie pour commencer l'analyse",
      serverError: "Échec de la connexion au serveur",
      analysisError: "Une erreur est survenue lors de l'analyse",
      confirmDelete: "Confirmer la suppression",
      irreversibleAction: "Action irréversible",
      deleteDossierConfirm: "Êtes-vous sûr de vouloir supprimer définitivement ce dossier d'orthodontie ?",
      confirmDeletePayment: "Confirmer la suppression du versement",
      deletePaymentTitle: "Suppression de versement",
      deleteVersementConfirm: "Êtes-vous sûr de vouloir supprimer ce versement de {amount} DA ?",
      globalBoard: "Tableau global",
      deleteSessionConfirm: "Êtes-vous sûr de vouloir supprimer cette séance ?",
      agoDays: "-{days}j",
      remainingDays: "{days}j rest.",
      bref_info: "Bref Info",
      patientOrthoHistory: "Historique médical, et orthodontique",
      motifConsultation: "Motif de Consultation",
      motifPlaceholder: "Ex: Encombrement, chevauchement, inclinaison des incisives...",
      medicalHistoryLabel: "Maladies",
      medicalHistoryPlaceholder: "Ex: Diabète, asthme, allergies, pathologies cardiaques...",
      otherHistory: "Autres Antécédents",
      otherHistoryPlaceholder: "Spécifiez d'autres observations, habitudes (succion du pouce, etc.)...",
      orthoHistoryTitle: "Antécédent Orthodontique",
      orthoHistoryQuestion: "Le patient a-t-il déjà porté un appareil sans succès ?",
      yesPriorFailure: "Oui, échec antérieur",
      detailsPlaceholder: "(Ex: Appareil amovible porté pendant 1 an)",
      applianceTypeCarried: "Type d'appareil porté",
      selectOrEnterType: "Choisir ou saisir un type...",
      specifyAppliancePlaceholder: "Préciser le type d'appareil...",
      treatmentYear: "Année de traitement / Durée",
      treatmentYearPlaceholder: "Ex: 2022, 2024 ou il y a 3 ans",
      concernedArch: "Mâchoire / Arcade concernée",
      archUpper: "Haut",
      archLower: "Bas",
      archBoth: "Les deux",
      extractedTeethPriorOrtho: "Dents extraites pour cet appareil antérieur",
      extractedTeethPriorPlaceholder: "Ex: 14, 24 ou aucune",
      extractedTeethOtherReasons: "Dents extraites pour d'autres raisons (caries, trauma, etc.)",
      extractedTeethOtherPlaceholder: "Spécifier les dents (Ex: 36, 46)",
      treatmentResume: "Reprise de traitement",
      treatmentResumeQuestion: "Le patient a-t-il un historique de traitement interrompu ou d'extractions préalables ?",
      yesResumeConfrere: "Oui, traitement interrompu chez un confrère",
      detailsResumePlaceholder: "(Ex: Extractions prémolaires non suivies de correction)",
      extractedTeethPriorOrthoShort: "Dents extraites à cause de l'appareil (ODF antérieur)",
      extractedTeethPriorOrthoShortPlaceholder: "Spécifier les dents (Ex: 14, 24, 34, 44)",
      plotLandmarks: "Placer les Repères Cephalométriques",
      landmarksRequiredForAnalysis: "Les points landmarks sont requis pour l'analyse automatique",
      analysisNotes: "Notes d'analyse",
      addObservationsHelp: "Complétez vos observations ici...",
      therapeuticStrategy: "Stratégie thérapeutique & organisation",
      expectedSessionsLabel: "Séances prévues",
      expectedSessionsPlaceholder: "Ex: 15 séances",
      quickSuggestions: "Suggestions & Idées rapides",
      detailsTreatmentPlan: "Détails du Plan de Traitement thérapeutique",
      treatmentPlanPlaceholder: "Saisissez ou cliquez sur les suggestions ci-contre pour structurer la stratégie thérapeutique clinique du patient...",
      totalPaid: "Total Payé",
      paymentAmount: "Montant du Paiement",
      financialStatus: "Règlement Financier",
      sessionsProgress: "Progression des Séances",
      currentEvolutionDuration: "Durée Actuelle d'Évolution",
      wireWearDuration: "Durée d'Usure du Fil",
      patientPhoto: "Photo Patient",
      wireChangeAction: "Changement de Fil",
      elasticsAction: "Élastiques",
      bracketFixAction: "Bracket Fix",
      impactedCanineAction: "Canine Incluse",
      miniscrewAction: "Mini-vis",
      orthoHistoryUnsuccessful: "Antécédent d'orthodontie infructueuse",
      noPriorOrtho: "Le patient n'a jamais porté d'appareil dentaire auparavant.",
      unspecified: "Non spécifié",
      facialType: "Type Facial",
      orthoDiagnostic: "Diagnostic Orthodontique",
      noClinicalPhoto: "Aucune photo clinique",
      noXray: "Aucune radiographie",
      noClinicalNotes: "Aucune note clinique enregistrée dans le bilan initial.",
      noExtractionsSpecified: "Aucune extraction dentaire n'a été spécifiée ou consignée dans l'historique de suivi de ce traitement d'orthodontie.",
      noOtherNotes: "Aucune autre observation",
      noSessionRecorded: "Aucune séance enregistrée",
      noScrewsNoBracketFix: "Aucun recollage",
      noSession: "Aucune séance",
      noWireRecorded: "Aucun fil enregistré",
      noWire: "Aucun fil",
      noPriorOrthoTreatmentInterrupted: "Aucun historique de traitement interrompu ou d'extractions préalables.",
      concernedArchLabel: "Arcade concernée",
      treatmentDurationLabel: "Année de traitement / Durée",
      teethExtractedPriorLabel: "Dents extraites pour l'appareil (ODF antérieur)",
      teethExtractedOtherLabel: "Dents extraites pour d'autres raisons",
      addPhotosInstruction: "Cliquez sur le bouton (+) ci-dessus pour ajouter jusqu'à 8 photos cliniques",
      addRadiosInstruction: "Cliquez sur le bouton (+) ci-dessus pour charger vos fichiers radio panoramiques ou céphalométriques",
      initialClinicalNotes: "Notes Cliniques Initiales",
      generalDossierNotes: "Notes Générales Dossier",
      noMedicalHistory: "Aucun antécédent médical signalé",
      anamneseBack: "Anamnèse & Antécédents",
      anamneseSub: "Suivi de l'historique et motif de consultation",
      archUpperFull: "Haut (Maxillaire)",
      archLowerFull: "Bas (Mandibulaire)",
      archBothFull: "Les deux (Bi-maxillaire)",
      wireDays: "{days} jours de pose",
      placedOn: "Posé le : {date}",
      subjectToReplacement: "Sujet à remplacement régulier",
      checkWireChangeInstruction: "Cochez 'Changement Fil' en séance",
      hygieneStatusDesc: "L'état de propreté sera listé ici à chaque consultation.",
      rebondedBracketsDesc: "Les recollages de brackets saisis lors des séances s'afficheront ici.",
      punctualityDesc: "Le suivi de ponctualité de chaque séance s'affichera ici.",
      noTeethExtracted: "Aucune"
    },
    protheseTotale: {
      bilan: "Bilan Prothétique",
      suivi: "Suivi des Étapes",
      finance: "Suivi Financier",
      dvo: "DVO (Dimension Verticale)",
      teinte: "Teinte des Dents",
      forme: "Forme des Dents",
      observations: "Observations d'essayage",
      labInstructions: "Instructions Laboratoire",
      labName: "Nom du Laboratoire",
      labCost: "Coût Laboratoire",
      totalPatient: "Total Patient",
      advance: "Avance",
      remaining: "Solde Restant",
      save: "Enregistrer",
      title: "Unité Prothèse Totale",
      medecinResponsable: "Médecin Responsable",
      photo: "Photo",
      voirPhoto: "Voir la photo",
      supprimerPhoto: "Supprimer la photo",
      modifierPhoto: "Modifier la photo",
      prixEtape: "Prix de l'étape (DA)",
      montantRestant: "Montant restant",
      reste: "Reste",
      modifier: "Modifier",
      supprimer: "Supprimer",
      premierVersement: "Premier versement d'ouverture",
      modifierVersement: "Modifier le Versement",
      enregistrer: "Enregistrer",
      annuler: "Annuler",
      seance: "Séance",
      confirmSuppression: "Confirmation de suppression",
      confirmSuppressionLabel: "Êtes-vous sûr de vouloir supprimer cet élément ?",
      modifierSeance: "Modifier la Séance / Étape",
      date: "Date",
      titreEtape: "Titre de l'Étape",
      prix: "Prix (DA)",
      notes: "Notes",
      saveChanges: "Enregistrer les modifications",
      newStep: "Nouvelle Étape",
      stepTitlePlaceholder: "Titre de l'étape (ex: Empreinte secondaire)",
      selectPredefined: "Sélectionner des étapes prédéfinies",
      confirmPayment: "Confirmer le Versement",
      observationsPlaceholder: "Observations d'essayage et de traitement...",
      labInstructionsPlaceholder: "Instructions pour le laboratoire...",
      saveBilan: "Enregistrer le Bilan",
      photosSection: "PHOTOS DE DIAGNOSTIC & ESSAYAGE",
      imageCount: "{count} photo(s) chargée(s)",
      chooseImage: "Choisir une photo",
      deleteImage: "Supprimer",
      noSteps: "Aucune étape consignée",
      noStepsDesc: "Ajoutez des étapes à gauche pour alimenter la chronologie clinique.",
      chronology: "Chronologie du Cas",
      financialSummary: "Récapitulatif Financier",
      totalPatientDossier: "Total Dossier Patient",
      paymentsReceived: "Paiements Reçus",
      remainingToPay: "Reste à payer",
      installmentTitle: "Versement complémentaire",
      installmentSubtitle: "Transaction enregistrée",
      journalTitle: "Journal des Versements",
      journalSubtitle: "Historique des paiements",
      initialVersement: "Versement Initial",
      initialVersementNotes: "Acompte d'ouverture de dossier",
      paymentNotePlaceholder: "Ex: Versement CB, Espèces...",
      selectPredefinedSteps: "Sélection des Étapes Cliniques",
      backBtn: "Retour au suivi",
      clinicalDetails: "DÉTAILS CLINIQUES & TECHNIQUES",
      selectTeinte: "Sélectionner une teinte",
      protheseType: "Type de Prothèse Totale",
      labNotesPlaceholder: "Instructions spécifiques pour le Laboratoire...",
      carre: "Carré",
      oval: "Oval",
      triangulaire: "Triangulaire",
      hautType: "Haut",
      basType: "Bas",
      completType: "Complet",
      empreintePrimaire: "Empreinte primaire",
      ajustage: "Ajustage",
      jointPeripherique: "Joint périphérique",
      empreinteSecondaire: "Empreinte secondaire",
      priseOcclusion: "prise d occlusion",
      essayageCire: "Essayage en cire",
      livraison: "Livraison",
      controleAdaptation: "Contrôle d'adaptation & équilibration",
      rebasage: "Rebasage",
      reparation: "reparation",
      predefined: "Prédéfini",
      cash: "Espèces",
      check: "Chèque",
      otherPayment: "Autre",
      contratLabo: "Contrat & Labo",
      notesPlaceholder: "Mise en bouche, ajustements...",
      moduleActif: "Module Actif",
      photosDuCas: "PHOTOS DU CAS",
      dvoPlaceholder: "Ex: 56 mm",
      labNamePlaceholder: "Ex: Labo Dentaire El-Amel",
      montantPlaceholder: "Montant (DA)",
      noteLibellePlaceholder: "Note / Libellé"
    },
    bridge: {
      plan: "Plan de Traitement",
      piliers: "Détails des Piliers",
      gestion: "Gestion du Cas",
      suivi: "Suivi des Étapes",
      finance: "Suivi Financier",
      material: "Type de Matériau",
      limitType: "Type de Limite",
      articulator: "Articulateur Utilisé",
      teethSelection: "Sélection des dents (Piliers/Pontics)",
      occlusionNotes: "Note sur l'occlusion finale",
      labName: "Nom de Laboratoire",
      labCost: "Coût Laboratoire",
      save: "Enregistrer",
      modifier: "Modifier",
      supprimer: "Supprimer",
      modifierVersement: "Modifier le Versement",
      enregistrer: "Enregistrer",
      annuler: "Annuler",
      confirmSuppression: "Confirmation de suppression",
      confirmSuppressionLabel: "Êtes-vous sûr de vouloir supprimer cette étape ? Cette action est irréversible.",
      modifierSeance: "Modifier la Séance / Étape",
      date: "Date",
      titreEtape: "Titre de l'Étape",
      prix: "Prix (DA)",
      notes: "Notes",
      title: "Unité Bridge / Fixe",
      premium: "Haut de Gamme",
      specialty: "Spécialité Prothétique",
      characteristics: "CARACTÉRISTIQUES DU BRIDGE",
      instructions: "Clic gauche : Pilier • Clic droit : Choisir le rôle (Pontic...)",
      selectedTeethCount: "{count} dent(s) sélectionnée(s)",
      diagnosticImages: "IMAGES DE DIAGNOSTIC",
      panoramicRadio: "Radio Panoramique",
      panoramicRadioDesc: "Cliché panoramique ou rétro-alvéolaire",
      initialSituation: "Situation Initiale",
      initialSituationDesc: "Photo intra-orale avant traitement",
      prepLimits: "Taille & Limites",
      prepLimitsDesc: "Photo des piliers préparés",
      occlusionTryIn: "Occlusion / Essayage",
      occlusionTryInDesc: "Rapport d'occlusion ou essayage",
      logStep: "Consigner une Étape",
      addTreatmentPhase: "Ajouter une phase de traitement",
      operationDate: "Date de l'opération",
      clinicalStepLabel: "Libellé de l'Étape Clinique",
      clinicalStepPlaceholder: "Ex: Taille des piliers, Empreinte de précision, Essayage...",
      stepPriceOptional: "Prix de l'Étape (Optionnel)",
      stepPricePlaceholder: "0 (Laissez vide si inclus dans le forfait)",
      logClinicalStep: "Consigner l'étape clinique",
      followUpClinicalSteps: "Suivi des Étapes Cliniques",
      timelineDesc: "Historique chronologique et coûts associés",
      noStepLogged: "Aucune étape consignée",
      timelineEmptyDesc: "Ajoutez des étapes à gauche pour alimenter le dossier clinique du patient.",
      noExtraFees: "Sans frais suppl.",
      totalPatientDossier: "Total Dossier Patient",
      paymentsReceived: "Paiements Reçus",
      contractAndLab: "Contrat & Laboratoire",
      pricingAndExtRelations: "Tarification globale et relations externes",
      baseForfait: "Base Forfait",
      initial: "Initial",
      labNameLabel: "Nom du Laboratoire",
      labNamePlaceholder: "Ex: Laboratoire Dentaire Horizon",
      addPayment: "Ajouter un Versement",
      logNewTransaction: "Enregistrer une nouvelle transaction pour ce cas",
      amountDa: "Montant (DA)",
      notesLabel: "Libellé / Note",
      notesPlaceholder: "Ex: Versement complémentaire, Chèque...",
      paymentsJournal: "Journal des Paiements",
      transactionsHistory: "Historique des transactions enregistrées",
      initialPayment: "Versement Initial",
      downpaymentDesc: "Acompte d'ouverture",
      pilier: "Pilier",
      pontic: "Pontic",
      dent: "dent",
      remainingToPay: "Reste à payer",
      confirmPayment: "Confirmer le Versement"
    },
    standardTreatment: {
      libelleActe: "Libellé de l'acte clinique",
      placeholderCreateChoose: "Créer ou choisir...",
      dateIntervention: "Date de l'intervention",
      prixSeance: "Prix payé",
      versementSeance: "Prix payé",
      observationsCliniques: "Observations / Notes cliniques",
      placeholderObservations: "Carie profonde, composite...",
      imagerieClicles: "Imagerie & Clichés",
      cliche: "Cliché",
      importer: "Importer",
      agrandir: "Agrandir",
      boutonEnregistrement: "Enregistrement...",
      boutonMettreAJour: "Mettre à jour",
      boutonEnregistrer: "Enregistrer",
      boutonAnnuler: "Annuler",
      choixActe: "Choix de l'acte clinique",
      chronologie: "Chronologie des Interventions",
      selectionnerActePreremplir: "Sélectionnez un acte clinique pour préremplir le formulaire de gauche :",
      aucuneSeance: "Aucune séance consignée",
      aucuneSeanceDesc: "Utilisez le formulaire à gauche pour enregistrer les soins de ce patient, ou cliquez sur l'icône dans le champ d'acte pour choisir parmi les actes suggérés.",
      seance: "Séance:",
      regle: "Réglé:",
      budgetTotal: "Budget Total",
      totalPaie: "Total Payé",
      restant: "Restant",
      traitementTermine: "Traitement terminé",
      traitementEnCours: "Traitement en cours",
      consignerSeance: "Consigner une séance",
      modifierSeance: "Modifier la séance",
      saisissezIntervention: "Saisissez l'intervention.",
      cliquezFormulaire: "Cliquez pour ouvrir le formulaire.",
      supprimer: "Supprimer",
      actePredefini: "Actes cliniques prédéfinis",
      suiviFicheClinique: "Fiche Clinique"
    },
    financial: {
      portfolio: "Portefeuille",
      totalActs: "total",
      paid: "paye",
      ongoingTreatments: "rest traitement non terminé",
      finishedSessionDebt: "Rest traitement terminé",
      toRecover: "À RÉCUPÉRER",
      globalVersement: "Portefeuille / Versement Global",
      addPayment: "Ajouter Paiement",
      amount: "Montant",
      remaining: "Reste",
      amountExceeds: "Le montant dépasse le reste. Si vous avez augmenté le prix, modifiez le budget global.",
      use: "Utiliser",
      paymentMethod: "Mode de paiement",
      cash: "Espèces",
      card: "Tpe",
      check: "Chèque",
      confirming: "Confirmation...",
      confirmPayment: "Confirmer le paiement"
    },
    calendar: {
      title: "Agenda Médical",
      settings: "Paramètres",
      firstDay: "Premier jour de la semaine",
      holidays: "Jours fériés",
      fullDay: "Journée entière",
      halfDay: "Demi-journée",
      none: "Aucun",
      saturday: "Samedi",
      sunday: "Dimanche",
      monday: "Lundi",
      search: "Rechercher patient...",
      day: "Jour",
      week: "Semaine",
      month: "Mois",
      add: "Nouveau RDV",
      patient: "Patient",
      time: "Heure",
      date: "Date",
      reason: "Motif",
      save: "Enregistrer",
      cancel: "Annuler",
      selectPatient: "Sélectionner Patient",
      startHour: "Heure de début",
      endHour: "Heure de fin",
      eventLayout: "Disposition",
      overlap: "Superposé",
      sideBySide: "Côte à côte",
      scrollMode: "Mode d'affichage",
      scroll: "Défilant",
      full: "Tout afficher",
      motifs: ["Consultation", "Extraction", "Détartrage", "Soin", "Prothèse", "ODF", "Radio", "Urgence", "Obturation"],
      chooseDuration: "Choisir la durée",
      chooseDoctor: "Choisir le médecin",
      chooseTime: "Choisir l'heure",
      choosePeriod: "Choisir la période",
      noReason: "Sans motif",
      periodAndDate: "Période & Date",
      clickToChoosePeriod: "Cliquer pour choisir la période préférée",
      motifPlaceholder: "Motif de visite...",
      timeNotSelected: "Temps non sélectionné",
      doctorLabel: "Médecin traitant ?",
      cancelApp: "Annuler le RDV",
      cancelAppConfirm: "Annuler le rendez-vous de {name} ?",
      deleteApp: "Supprimer le RDV",
      deleteAppConfirm: "Supprimer définitivement le rendez-vous de {name} ?",
      existingAppWarning: "Attention : RDV déjà existant",
      existingAppWarningMsg: "Il y a déjà un rendez-vous planifié à cette heure. Voulez-vous continuer ?",
      oneHour: "1 heure",
      twoHours: "2 heures",
      patientAlreadyHasApp: "Le patient {name} a déjà un rendez-vous ce jour-là ({time}). Vous ne pouvez pas en ajouter un autre.",
      bookingFor: "Rendez-vous pour",
      treatmentDuration: "Durée du traitement",
      minuteShort: "min",
      prochainRdv: "Prochain RDV",
      prochainRdvPlanned: "Prochain RDV prévu ({count})",
      selectAll: "Tout sélectionner",
      deselectAll: "Tout désélectionner",
      morning: "Matin",
      evening: "Soir",
      fullDaySlot: "Journée",
      rdvDuration: "Durée du RDV",
      hide: "Masquer",
      selectPatientError: "Veuillez sélectionner un patient",
      selectDateError: "Veuillez sélectionner une date",
      duplicateRdvError: "Ce patient a déjà un rendez-vous ce jour-là à cette heure"
    },
    app: {
      clinicName: "Clinique Alyakeen Dentaire",
      nurseInterface: "Interface Infirmière",
      doctorDashboard: "Dashboard Docteur",
      online: "En ligne",
      offline: "Hors-ligne",
      scanQR: "Scannez pour mobile",
      registerPatient: "Nouveau Patient",
      dailyList: "Registre des patients du jour",
      patientsCount: "patients",
      time: "Heure",
      patient: "Patient",
      reason: "Motif",
      status: "Statut",
      sent: "Envoyé",
      waiting: "En attente",
      noPatients: "Aucun patient aujourd'hui",
      fullName: "Nom et Prénom",
      ageInput: "Année ou Âge",
      gender: "Sexe",
      man: "Homme",
      woman: "Femme",
      reasonLabel: "Motif de visite",
      historyLabel: "Antécédents",
      saveBtn: "Enregistrer le patient",
      mandatoryReason: "Veuillez saisir le motif",
      modalSuccess: "Enregistré avec succès !",
      modalInstruction: "Envoyez le rapport maintenant.",
      modalSummary: "Résumé du patient :",
      modalBtn: "Envoyer via WhatsApp",
      modalNote: "* Fermeture après envoi uniquement.",
      statsTotal: "Total Patients",
      statsDate: "Date du jour",
      doctorTableTitle: "Registre Quotidien",
      refresh: "Actualiser",
      genderCol: "Sexe",
      historyCol: "Antécédents",
      dateCol: "Date",
      years: "ans",
      placeholderName: "Ex: Mohamed Benali",
      placeholderAge: "Ex: 1995 ou 31",
      placeholderReason: "Saisissez le motif ici...",
      placeholderHistory: "Notes médicales...",
      address: "Adresse",
      placeholderAddress: "Ex: Alger, Rue 123",
      footer: "© 2026 Clinique Alyakeen - Gestion Locale",
      errorFetch: "Échec du chargement des données",
      successSent: "✅ Message envoyé avec succès au médecin",
      alertTitle: "🚨 Nouveau Patient",
      alertName: "Nom",
      alertAge: "Âge",
      alertGender: "Sexe",
      alertReason: "Motif",
      alertHistory: "Antécédents",
      alertReceived: "Reçu",
      emergencyCall: "Appel d'Urgence",
      emergencyPlaceholder: "Message rapide pour le médecin",
      sendAlert: "Alerter",
      emergencyTitle: "⚠️ APPEL D'URGENCE DE L'INFIRMIÈRE",
      gotIt: "Compris",
      syncNow: "Synchroniser Maintenant",
      syncing: "Synchronisation...",
      syncSuccess: "Synchronisé avec succès ☁️",
      syncError: "Échec de synchronisation ❌",
      cleaning: "Nettoyage intelligent 🧹",
      cleanSuccess: "Anciennes copies nettoyées",
      accountError: "⚠️ Veuillez vous connecter à Google",
      activeAccount: "Compte Actif",
      lastSync: "Dernière Sync",
      noAccount: "Aucun compte Google trouvé",
      waitingRoom: "Salle d'attente",
      appointments: "RDV Futurs",
      arrivalTime: "Heure d'arrivée",
      waitingDuration: "Durée d'attente",
      all: "Tous",
      onlyAppointments: "RDV uniquement",
      waitingOrder: "Ordre",
      present: "Présent",
      notArrived: "Pas arrivé",
      markArrived: "Arrivée",
      appointmentAlert: "Alerte RDV du jour",
      appointmentTimeIs: "L'heure du RDV est :",
      remainingTime: "Temps restant :",
      lateBy: "Retard de :",
      earlyBy: "Avance de :",
      minutes: "minutes",
      hours: "heures",
      dayShorthand: "j",
      hourShorthand: "h",
      logout: "Déconnexion",
      changeUser: "Changer d'utilisateur",
      transferToWaiting: "Transférer à la salle d'attente",
      takeAppointment: "Prendre RDV",
      today: "Aujourd'hui",
      anotherDay: "Un autre jour",
      openFile: "Ouvrir",
      salleAttente: "Salle d'attente",
      rdv: "RDV",
      confirmAppointment: "Confirmer RDV",
      appointmentStatus: "Statut du RDV",
      phone: "Téléphone",
      patientReminder: "Rappel Patient",
      messageSettings: "Paramètres des messages",
      anesthesia: "Anesthésie",
      action: "Action",
      waitingRoomReport: "Rapport Salle d'attente",
      patientsInWaiting: "patients en attente",
      method: "Méthode",
      sending: "Envoi",
      doctorNumber: "Numéro Docteur",
      numberNotRegistered: "Numéro non enregistré",
      save: "Enregistrer",
      confirmed: "Confirmé",
      postponed: "Reporté",
      cancelled: "Annulé",
      notConfirmedYet: "Non confirmé",
      reset: "Réinitialiser",
      underAnesthesia: "Sous Anesthésie",
      notArrivedYet: "Pas encore arrivé",
      appointmentTime: "Heure du RDV",
      onTime: "À l'heure",
      morningAppAfternoonArrival: "RDV matin, arrivée après-midi",
      smartSearch: "Recherche intelligente",
      existingPatients: "Patients existants",
      selectToImport: "Sélectionnez pour importer",
      diseases: "Maladie / Antécédents",
      medication: "Médicaments",
      registrationDate: "Date d'inscription",
      generalInformation: "Informations générales",
      firstVisit: "1ère visite",
      lastVisit: "Dernière visite",
      medicalAlert: "Alerte médicale",
      doctorNotesTitle: "Notes du Docteur",
      doctorNotesSubtitle: "Espace libre & mémo rapide",
      doctorNotesPlaceholder: "Écrivez vos notes ici...",
      doctorNotesSave: "Enregistrer la Note",
      doctorNotesSaved: "Enregistré !",
      doctorNotesNote: "Ces notes sont persistées dans le dossier patient",
      confirmTitle: "Confirmation",
      waitConfirmQuestion: "Voulez-vous envoyer le patient à la salle d'attente ?",
      yesConfirm: "Oui, confirmer",
      alreadyInWaiting: "Le patient est déjà dans la salle d'attente",
      nurseCallTitle: "demande une appel",
      writeIntercomPlaceholder: "Message pour l'infirmière...",
      sendCallBtn: "Envoyer l'appel",
      printCenterTitle: "Centre d'impression",
      printCatClinical: "Actes & Radiographie",
      printCatReport: "Courriers & Certificats",
      printCatAbsence: "Suivi des Absences",
      printOptionPrescription: "Ordonnance",
      printOptionReferral: "Lettre d'Orientation",
      printOptionReport: "Rapport / Certificat",
      printOptionAbsence: "Justification / Arrêt",
      printOptionXray: "Demande de radio",
      editInfoTitle: "Modifier Infos",
      saveChangesBtn: "Enregistrer la modification",
      writeInfoPlaceholder: "Saisir les informations...",
      noInformation: "Aucune information",
      medicalHistoryTitle: "Antécédents Médicaux",
      medicalHistoryPlaceholder: "Choisir les alertes ou écrire...",
      medicalHistoryComma: "Antécédents (séparez par virgule)",
      currentMedication: "Médication Actuelle",
      noMedicalHistory: "Aucun antécédent médical enregistré",
      appointmentsTitle: "Rendez-vous",
      noAppointments: "Aucun RDV",
      appointmentConfirmed: "Confirmé",
      appointmentDefaultReason: "Consultation",
      treatmentDossierGeneral: "Dossier de Traitement : Soin Général",
      treatmentDossierTooth: "Dossier de Traitement : Dent {tooth}",
      responsibleDoctor: "Médecin Responsable",
      quit: "Quitter",
      photosAndImaging: "Photos & Imagerie",
      intercomCall: "Appel Interphone",
      editInformation: "Modifier les informations",
      flipCard: "Retourner la carte",
      backOfDossier: "Dos du Dossier",
      fullNameField: "Nom Complet",
      firstNameField: "Prénom",
      lastNameField: "Nom",
      ageField: "Âge",
      genderField: "Genre",
      manLabel: "Homme",
      womanLabel: "Femme",
      phoneField: "Téléphone",
      addressField: "Adresse",
      birthDateField: "Date de naissance",
      yesterday: "Hier",
      agoDays: "Il y a {days} jours",
      galleryTitle: "Galerie Médicale & Imagerie",
      gallerySubTitle: "Gerez les photos cliniques et radiographies de {name}",
      takePhoto: "Prendre une Photo",
      importFile: "Importer Fichier",
      allPhotos: "Toutes",
      clinicalPhotos: "Photos Cliniques",
      xrays: "Radiographies",
      beforeLabel: "Avant",
      afterLabel: "Après",
      xrayLabel: "Radio",
      clinicalLabel: "Clinique",
      atHourLabel: "à",
      noImagesFound: "Aucune image trouvée",
      noImagesSub: "Importez ou prenez une photo pour commencer",
      cameraNotSupported: "La caméra n'est pas supportée sur ce navigateur ou nécessite une connexion sécurisée (HTTPS).",
      cameraAccessDenied: "Accès à la caméra refusé. Veuillez vérifier les permissions de votre navigateur.",
      processingCamera: "Caméra en cours d'initialisation, veuillez réessayer.",
      captureFail: "Impossible de capturer l'image.",
      confirmDeletePhoto: "Êtes-vous sûr de vouloir supprimer cette photo ?",
      setAsProfile: "Définir comme photo de profil",
      profileActive: "Photo de profil active",
      deletePhotoTitle: "Supprimer la photo",
      profileBadge: "Profil",
      selectPatientAntecedents: "Sélectionnez les antécédents du patient",
      diseaseDiabetes: "Diabète",
      diseaseHypertension: "Hypertension",
      diseaseHeartDisease: "Cardiopathie",
      diseaseAsthma: "Asthme",
      diseaseHepatitis: "Hépatite",
      diseaseHemophilia: "Hémophilie",
      diseasePregnancy: "Grossesse",
      diseaseAllergy: "Allergie",
      diseaseGastritis: "Gastrite",
      diseaseEpilepsy: "Épilepsie",
      diseaseThyroid: "Thyroïde",
      diseaseAnemia: "Anémie",
      diseaseKidney: "Insuffisance rénale"
    },
    acts: {
      omnipratique: "Omnipratique",
      chirurgie: "Chirurgie",
      parodontologie: "Parodontologie",
      implantologie: "Implantologie",
      orthodontie: "Orthodontie",
      prothese: "Prothèse",
      esthetique: "Esthétique",
      radiologie: "Radiologie",
      soin_dentaire: "Soin dentaire",
      eclaircissement: "Éclaircissement"
    },
    sharedUi: {
      months: ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"],
      monthsShort: ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."],
      weekdays: ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"],
      weekdaysShort: ["dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."],
      year: "Année",
      chooseYear: "Choisir une année",
      currentMonthBadge: "En cours",
      indicator: "Indicateur",
      total: "Total",
      today: "Aujourd'hui",
      tomorrow: "Demain",
      otherDates: "Autres dates",
      close: "Fermer",
      cancel: "Annuler",
      save: "Enregistrer",
      add: "Ajouter",
      edit: "Modifier",
      delete: "Supprimer",
      actions: "Actions",
      powerMenu: {
        logout: "Déconnexion",
        quit: "Quitter le programme",
        tooltip: "Déconnexion / Quitter le programme"
      },
      audio: {
        quran: "Coran",
        radio: "Radio",
        close: "Fermer",
        playing: "en lecture"
      },
      home: {
        appSubtitle: "Logiciel de gestion de cabinet dentaire",
        attendingDoctor: "Médecin traitant",
        principalPractitioner: "Praticien principal",
        waitingRoom: "Salle d'attente",
        openWaitingRoom: "Ouvrir la salle d'attente",
        statistics: "Statistiques",
        statsTitle: "Nombre de malades et revenus",
        agenda: "Agenda",
        openAgenda: "Ouvrir l'agenda",
        openReminders: "Ouvrir les rappels",
        noReminder: "Aucun rappel",
        pendingSuffix: "en attente",
        newPatient: "Nouveau patient",
        addNewPatient: "Ajouter un nouveau patient",
        allPatients: "Tous les patients",
        viewAllPatients: "Voir tous les patients",
        charges: "Les charges",
        chargesSub: "Dépenses du cabinet",
        consumables: "Consommables",
        consumablesSub: "Stock dentaire",
        settings: "Paramètres",
        intercom: "Interphone",
        openIntercom: "Ouvrir l'interphone",
        intercomCalling: "Appel en cours • Cliquer pour raccrocher",
        intercomConnected: "Interphone connecté • Raccrocher"
      },
      statistics: {
        revenue: "Recette",
        patientsCount: "Nombre de malades",
        newPatients: "Nouveaux malades",
        consumables: "Consommables",
        charges: "Charges",
        netAmount: "Montant net",
        patientSingular: "malade",
        patientPlural: "malades",
        newSingular: "nouveau",
        newPlural: "nouveaux",
        dayDetails: "Détail de la journée",
        totalCollected: "Total encaissé",
        totalPatients: "Total des malades",
        newRegistered: "Nouveaux inscrits",
        payments: "Versements",
        noPayments: "Aucun encaissement enregistré à cette date.",
        dossiersAndAppts: "Dossiers & Rendez-vous de la journée",
        newDossierCreated: "Nouveau dossier créé",
        apptAt: "RDV à",
        consumablesPurchased: "Consommables achetés",
        quantity: "Quantité :",
        supplier: "Fournisseur :"
      },
      waitingRoomKpi: {
        ariaLabel: "Revenus du jour",
        dailyRevenue: "Recette du jour",
        dayRevenue: "Recette de la journée",
        collectedToday: "Montant encaissé aujourd'hui",
        collectedDay: "Montant encaissé ce jour",
        remainingToPay: "Reste à payer",
        remainingSub: "Solde restant à encaisser",
        noRemaining: "Aucun reste à payer",
        totalOfDay: "Total du jour",
        totalBilledActs: "Total des actes facturés",
        totalActsPrefix: "Total actes",
        net: "Net",
        netShortRevenue: "Recette",
        netShortConsu: "Conso",
        netShortCharges: "Charges",
        treatmentPerformed: "ACTE RÉALISÉ",
        noPatientsThatDay: "Aucun patient ce jour-là",
        noPatientsThatDayDesc: "Aucun patient enregistré, vu ou traité à cette date.",
        returnToToday: "Revenir à aujourd'hui",
        nextDay: "Jour suivant"
      },
      allPatients: {
        performedAct: "Acte réalisé",
        nextAppointment: "Prochain RDV",
        prothese: "Prothèse",
        odf: "ODF",
        filterAll: "Tous",
        filterToday: "Aujourd'hui",
        filterTomorrow: "Demain",
        filterWeek: "Cette semaine",
        filterMonth: "Ce mois",
        filterCustomMonth: "Mois spécifique",
        filterYear: "Toute l'année",
        filterLateAppt: "Retard RDV"
      },
      charges: {
        summaryTitle: "Bilan des charges",
        perDay: "Charges par jour",
        perMonth: "Charges par mois",
        perYear: "Charges par an",
        annual: "Annuel",
        perYearShort: "an",
        annualAmount: "Montant annuel",
        rent: "Loyer",
        taxes: "Impôts",
        casnos: "CASNOS",
        nurse: "Infirmière",
        nurseInsurance: "Assurance infirmière",
        waste: "Déchets",
        electricityWater: "Électricité & Eau",
        telecom: "Télécom",
        addAssistant: "Ajouter une assistante",
        removeAssistant: "Supprimer l'assistante",
        quarterPrefix: "T"
      },
      consumables: {
        newPurchase: "Nouvel achat",
        purchaseSingular: "achat",
        purchasePlural: "achats",
        monthTotal: "Total du mois :"
      },
      reminders: {
        reminderSingular: "rappel",
        reminderPlural: "rappels",
        pending: "en attente",
        doneSingular: "terminé",
        donePlural: "terminés",
        done: "Terminé",
        snoozed: "Reporté",
        testSound: "Tester la sonnerie",
        newReminder: "Nouveau rappel",
        editReminder: "Modifier le rappel",
        monthSummary: "Bilan du mois :",
        emptyYear: "Aucun rappel enregistré en",
        emptyYearSub: "Ajoutez un rappel en cliquant sur « Nouveau rappel ».",
        colDate: "Date",
        colTime: "Heure",
        colTitle: "Objet du rappel",
        colStatus: "Statut",
        colActions: "Actions",
        inPrefix: "Dans",
        minuteShort: "min",
        hourShort: "h",
        daySingular: "jour",
        dayPlural: "jours",
        fieldTitle: "Objet du rappel",
        fieldTitlePlaceholder: "Ex : Appeler le laboratoire, commander gants...",
        fieldDate: "Date",
        fieldTime: "Heure",
        fieldNotes: "Détails / Note (optionnel)",
        fieldNotesPlaceholder: "Informations complémentaires...",
        addReminderBtn: "Ajouter le rappel",
        saveChangesBtn: "Enregistrer les modifications",
        confirmDeleteTitle: "Confirmer la suppression",
        confirmDeleteMsg: "Êtes-vous sûr de vouloir supprimer ce rappel :",
        alertBadge: "Rappel programmé",
        alertDue: "C'est l'heure du rappel",
        snooze5: "Rappeler dans 5 min",
        snooze15: "Rappeler dans 15 min",
        dismiss: "Compris / Terminer",
        soundActive: "Sonnerie active",
        soundMuted: "Son coupé",
        queueMore: "en attente",
        testExampleTitle: "Exemple : Appeler le laboratoire",
        testExampleNotes: "Aperçu de la notification de rappel programmé."
      }
    }
  },
  ar: {
    common: {
      save: "حفظ",
      cancel: "إلغاء",
      delete: "حذف",
      edit: "تعديل",
      add: "إضافة",
      search: "بحث",
      loading: "جاري التحميل...",
      confirm: "تأكيد",
      success: "تم بنجاح",
      error: "خطأ",
      actions: "الإجراءات",
      back: "رجوع",
      close: "إغلاق",
      print: "طباعة",
      export: "تصدير"
    },
    navigation: {
      dashboard: "لوحة التحكم",
      patients: "المرضى",
      waitingRoom: "قاعة الانتظار",
      calendar: "المواعيد",
      odf: "تقويم الأسنان (ODF)",
      settings: "الإعدادات",
      prothese: "طقم الأسنان"
    },
    patient: {
      dossier: "ملف المريض",
      registration: "تسجيل المريض",
      name: "الاسم الكامل",
      phone: "رقم الهاتف",
      age: "العمر",
      gender: "الجنس",
      address: "العنوان",
      bloodType: "فصيلة الدم",
      medicalHistory: "السوابق الطبية",
      patientHasDebts: "هذا المريض لديه ديون"
    },
    displaySettings: {
      title: "إعدادات العرض",
      subtitle: "التحكم في المعلومات المعروضة في الجدول",
      save: "حفظ التغييرات",
      close: "إغلاق",
      sections: {
        waitingRoomElements: "عناصر العرض في قاعة الانتظار",
        paymentResponsibility: "مسؤولية تحصيل المبالغ والمدفوعات",
        nurseCollects: "الممرضة تستلم المدفوعات",
        nurseCollectsDesc: "الممرضة تدير كافة المقبوضات والمدفوعات مباشرة عند الاستقبال.",
        doctorCollects: "الطبيب يستلم المدفوعات",
        doctorCollectsDesc: "يتولى الطبيب تسجيل واستلام المدفوعات بشكل مستقل داخل العيادة."
      },
      fields: {
        showWaitDuration: {
          label: "مدة الانتظار",
          desc: "عرض الوقت المنقضي منذ الوصول"
        },
        showReason: {
          label: "سبب الزيارة",
          desc: "عرض سبب الاستشارة"
        },
        showPhone: {
          label: "رقم الهاتف",
          desc: "عرض رقم الهاتف"
        },
        showClock: {
          label: "الساعة",
          desc: "عرض وقت الوصول أو الموعد"
        },
        showQuranWidget: {
          label: "شريط القرآن",
          desc: "إظهار أو إخفاء قارئ القرآن الكريم"
        },
        showQuickPatientBubble: {
          label: "زر الوصول السريع للمرضى",
          desc: "إظهار فقاعة عائمة أسفل يسار الشاشة للوصول المباشر إلى قائمة المرضى"
        },
        showCall: {
          label: "نداء المريض (Appel)",
          desc: "إظهار أو إخفاء زر وعمود النداء في جدول قاعة الانتظار"
        },
        showConfirmRdv: {
          label: "تأكيد الموعد (Confirmer RDV)",
          desc: "إظهار أو إخفاء خانة تأكيد المواعيد (مؤكد، غير مؤكد، ملغى)"
        }
      }
    },
    audioSettings: {
      title: "إعدادات الصوت والنداء",
      subtitle: "إدارة وتكوين التنبيهات الصوتية ونظام النداء التلقائي داخل العيادة.",
      enablePatientCall: {
        label: "النداء الصوتي للمريض",
        desc: "نطق اسم المريض عبر مكبرات الصوت عند ندائه."
      },
      enableDebtAlert: {
        label: "تنبيه ديون المريض",
        desc: "تنبيه صوتي فوري عند فتح ملف مريض لديه مستحقات غير مدفوعة."
      },
      enableDiseaseAlert: {
        label: "التنبيه الصوتي للأمراض والسوابق",
        desc: "تنبيه صوتي عند فتح ملف المريض في حال وجود مرض مزمن أو سابقة طبية."
      },
      enableSystemAlerts: {
        label: "أصوات وتنبيهات النظام",
        desc: "تشغيل أصوات رنين وتنبيه لاستدعاء الممرضة أو المساعد."
      }
    },
    receiptModal: {
      receipt: "وصل الدفع",
      date: "التاريخ",
      patient: "المريض",
      treatment: "العلاج",
      amount: "المبلغ الإجمالي",
      paid: "المبلغ المدفوع",
      remaining: "المبلغ المتبقي",
      print: "طباعة الوصل",
      close: "إغلاق",
      currency: "دج",
      thankYou: "شكراً لثقتكم",
      newTab: "نافذة جديدة",
      tooth: "السن",
      newTabPrintHelp: "افتح في نافذة جديدة إذا لم تعمل الطباعة",
      defaultClinicName: "عيادة اليقين لطب الأسنان",
      defaultAddress: "عنوان العيادة",
      defaultPhone: "05XX XX XX XX"
    },
    globalMessageSettings: {
      title: "إعدادات الرسائل التلقائية",
      whatsappPhone: "رقم الوتساب الخاص بالعيادة",
      smsPhone: "رقم الهاتف الخاص بالرسائل القصيرة",
      defaultMessage: "الرسالة الافتراضية",
      save: "حفظ الإعدادات",
      placeholderMessage: "اكتب الرسالة الافتراضية هنا...",
      placeholderPhone: "05XX XX XX XX",
      reminderPrefix: "تذكير: لديكم موعد غدا على الساعة [الوقت] 🕒"
    },
    photoModal: {
      title: "الصور",
      modifyTitle: "تعديل الصورة",
      addLine: "إضافة خط",
      addCircle: "إضافة دائرة",
      addArrow: "إضافة سهم",
      deleteShape: "حذف الشكل",
      cancel: "إلغاء",
      save: "حفظ",
      cameraErrorSupport: "الكاميرا غير مدعومة أو تتطلب اتصالاً آمناً HTTPS",
      cameraErrorReady: "الكاميرا ليست جاهزة بعد، يرجى الانتظار بضع ثوانٍ",
      captureFailed: "فشلت عملية الالتقاط",
      cameraErrorDenied: "تم رفض الوصول إلى الكاميرا. يرجى التحقق من أذونات المتصفح الخاص بك.",
      cameraInactive: "الكاميرا غير نشطة",
      stopCamera: "إيقاف الكاميرا",
      startCamera: "تشغيل الكاميرا",
      importPhoto: "استيراد صورة",
      hideQr: "إخفاء رمز الـ QR",
      smartSolution: "الحل الذكي (المسح الضوئي)",
      scanTitle: "التقاط بواسطة هاتفك",
      scanDesc: "امسح هذا الرمز لتشغيل كاميرا الهاتف الذكي وإرسال الصور هنا مباشرة في الوقت الفعلي.",
      photoTypeTitle: "نوع الصورة",
      timingTitle: "التوقيت",
      timingBefore: "قبل",
      timingAfter: "بعد",
      noPhotos: "لا توجد صور",
      confirmDelete: "هل أنت متأكد من الحذف؟",
      types: {
        general: "عام",
        xray: "أشعة",
        status: "حالة",
        analysis: "تحليل"
      }
    },
    messageSettings: {
      title: "إعدادات الرسالة",
      patientPhoneMissing: "رقم هاتف المريض غير مسجل",
      langLabel: "لغة الرسالة",
      contentLabel: "محتوى الرسالة",
      placeholderMessage: "اكتب بقية الرسالة هنا...",
      sendVia: "إرسال عبر",
      whatsapp: "واتساب",
      sms: "رسالة نصية",
      delete: "حذف",
      clinicPhoneMissing: "رقم هاتف العيادة غير مسجل",
      reminderText: "تذكير: لديكم موعد غدا على الساعة {time} 🕒",
      confirmText: "يرجى عدم النسيان. لتأكيد أو إلغاء الموعد يرجى الاتصال بنا."
    },
    treatmentSettings: {
      title: "إعدادات العيادة",
      acts: "أنواع العلاج",
      diseases: "الأمراض والتحذيرات",
      restore: "استعادة",
      addAct: "إضافة نوع علاج جديد",
      labelFr: "الاسم بالفرنسية",
      paymentMode: "طريقة الدفع",
      totalPrice: "السعر الإجمالي للعلاج",
      id: "المعرف (ID)",
      save: "حفظ التغييرات",
      delete: "حذف",
      edit: "تعديل",
      cancel: "إلغاء",
      restoreConfirm: "هل تريد بالتأكيد استعادة القائمة الافتراضية؟",
      addActTitle: "إضافة نوع علاج أو فئة جديدة",
      actNameLabel: "اسم الفئة",
      actNamePlaceholder: "مثال: جراحة...",
      cancelLabel: "إلغاء",
      addLabel: "إضافة",
      addSubActTitle: "إضافة إجراء علاجي فرعي",
      subActFor: "لـ",
      addSubActBtn: "إضافة إجراء فرعي",
      subActLabel: "اسم الإجراء الفرعي...",
      subActNamePlaceholder: "اسم الإجراء الفرعي...",
      priceLabel: "السعر",
      manageCategories: "إدارة الفئات",
      show: "عرض",
      hide: "إخفاء",
      systemAct: "إجراء نظام (غير قابل للحذف)",
      diseaseTitle: "إدارة الأمراض والتحذيرات",
      diseaseSubtitle: "تخصيص قائمة التنبيهات والأمراض المزمنة",
      diseaseLabelFr: "اسم المرض (بالفرنسية)",
      diseaseLabelAr: "اسم المرض (بالعربية)",
      diseaseInstructionsLabel: "الاحتياطات والتعليمات (بالفرنسية)",
      diseaseInstructionsLabelAr: "الاحتياطات والتعليمات (بالعربية)",
      diseasePlaceholder: "مثال: Diabète...",
      diseasePlaceholderAr: "مثال: مريض السكري...",
      diseaseInstructionsPlaceholder: "اكتب الاحتياطات بالفرنسية هنا...",
      diseaseInstructionsPlaceholderAr: "اكتب الاحتياطات المتبعة باللغة العربية هنا...",
      actNameLabelAr: "اسم الفئة (بالعربية)",
      actNamePlaceholderAr: "مثال: تقويم الأسنان...",
      customizeSuggestions: "تخصيص الاقتراحات",
      add: "إضافة",
      actCategories: "أنواع العلاج (الفئات)"
    },
    waitingRoomTable: {
      waitingRoom: "قاعة الانتظار",
      time: "الوقت",
      arrivalTime: "وقت الوصول",
      confirmAppointment: "تأكيد الموعد",
      patient: "المريض",
      reason: "سبب الاستشارة",
      present: "حاضر",
      appointmentStatus: "حالة الموعد",
      phone: "الهاتف",
      patientReminder: "تذكير المريض",
      messageSettings: "إعدادات الرسائل",
      waitingDuration: "الانتظار",
      anesthesia: "التخدير",
      status: "الحالة",
      action: "الإجراء",
      waitingRoomReport: "تقرير قاعة الانتظار",
      noPatients: "لا يوجد مرضى اليوم",
      todayAppts: "مواعيد اليوم",
      tomorrowAppts: "مواعيد الغد",
      today: "اليوم",
      tomorrow: "غداً",
      confirmed: "مؤكد",
      postponed: "مؤجل",
      cancelled: "ملغى",
      notConfirmedYet: "غير مؤكد",
      reset: "إعادة تعيين",
      years: "سنة",
      man: "ذكر",
      woman: "أنثى",
      underAnesthesia: "تحت التخدير",
      anesthesiaAction: "تخدير المريض",
      notArrivedYet: "لم يصل بعد",
      appointmentTime: "وقت الموعد",
      lateBy: "تأخر بـ: ",
      morningAppAfternoonArrival: "موعد صباحي، وصول مسائي",
      onTime: "في الوقت المحدد",
      numberNotRegistered: "الرقم غير مسجل",
      addNumber: "حفظ الرقم",
      completed: "منتهي",
      inTreatment: "في العيادة",
      waiting: "انتظار",
      doctorBusy: "الطبيب مشغول",
      recall: "إعادة نداء",
      called: "منادى عليه",
      recalled: "تمت إعادة النداء",
      call: "نداء",
      addInfoPlaceholder: "إضافة ملاحظات سريعة...",
      doctor: "طبيب",
      all: "السجل",
      allDoctors: "جميع الأطباء",
      calendar: "الجدول",
      lateByLabel: "تأخر بـ",
      phoneVisible: "الهاتف ظاهر",
      phoneHidden: "الهاتف مخفي",
      callVisible: "النداء ظاهر",
      callHidden: "النداء مخفي",
      showPhoneTooltip: "إظهار رقم الهاتف",
      hidePhoneTooltip: "إخفاء رقم الهاتف",
      showCallTooltip: "إظهار زر وعمود النداء",
      hideCallTooltip: "إخفاء زر وعمود النداء"
    },
    nurseDashboard: {
      registerPatient: "مريض جديد",
      newMedicalFile: "ملف طبي جديد",
      messageToDoctor: "رسالة إلى الطبيب",
      writeMessagePlaceholder: "اكتب رسالتك ليرسلها النظام...",
      sendNow: "إرسال الآن",
      appointments: "المواعيد",
      emergencyCall: "نداء عاجل",
      emergencyPlaceholder: "اكتب رسالة النداء العاجل...",
      sendAlert: "إرسال التنبيه",
      selectPatientFirst: "يرجى تحديد المريض أولاً",
      noPhoneNumber: "لا يوجد رقم هاتف",
      sendWindowOpened: "تم فتح نافذة الإرسال",
      messageSentSuccess: "تم إرسال الرسالة بنجاح"
    },
    odontogram: {
      title: "مخطط الأسنان التشريحي التفاعلي",
      clinicalMapping: "رسم خرائط العيادة",
      adult: "بالغ",
      child: "طفل",
      carie: "تسوس",
      instrumentFracture: "أداة مكسورة",
      rootDelabre: "جذر متهالك",
      guttaOverfill: "تجاوز حشو القناة",
      implant: "زرع سن",
      onlay: "أونلاي",
      inlay: "إنلاي",
      inlayCore: "حشو أساسي (Inlay Core)",
      facette: "فينير (عدسة)",
      apex: "ذروة السن",
      rootFracture: "جذر مكسور",
      toothAbsent: "سن غائب",
      reset: "إعادة تعيين",
      back: "رجوع",
      mesial: "إنسي (M)",
      distal: "وحشي (D)",
      milieu: "وسط (O)",
      selectFaces: "تحديد الأسطح",
      mesialLabel: "إنسي (M)",
      milieuLabel: "وسط (O)",
      distalLabel: "وحشي (D)",
      confirm: "تأكيد",
      cancel: "إلغاء",
      tooth: "السن",
      obturation: "حشو"
    },
    odf: {
      bilan: "ملف المريض",
      cephalo: "تحليل الصور",
      ai: "التحليل الذكي",
      sessions: "المتابعة",
      finance: "المالية",
      save: "حفظ",
      occlusion: "فئة الإطباق",
      cephalometry: "قياسات الرأس",
      vertical: "التحليل العمودي",
      horizontal: "التحليل الأفقي",
      photoUpload: "الصور السريرية",
      radioUpload: "الأشعة السينيا",
      facialExam: "الفحص الوجهي",
      dentalExam: "الفحص السني",
      hygiene: "النظافة",
      crowding: "سوء التوافق السني الفكي (DDM)",
      midline: "الخط المتوسط",
      diastema: "الفلجة (Diastème)",
      profile: "الجانب (Profil)",
      symmetry: "التناظر",
      lips: "الشفاه",
      nasolabialAngle: "الزاوية الأنفية الشفوية",
      addSession: "إضافة جلسة",
      workDone: "العمل المنجز",
      notes: "ملاحظات",
      date: "التاريخ",
      total: "الإجمالي",
      advance: "دفع مقدم",
      remaining: "المتبقي",
      addPayment: "إضافة دفعة",
      progress: "التقدم",
      compare: "مقارنة",
      initial: "أولي",
      latest: "الأحدث",
      nextAppointment: "الموعد القادم",
      nextAppointmentIn: "الموعد القادم خلال (أيام)",
      sessionsCount: "عدد الجلسات",
      expected: "متوقع",
      lateBy: "متأخر بـ",
      days: "أيام",
      faceExam: "فحص الوجه (Face)",
      profileExam: "فحص الملف الشخصي (Profil)",
      planFrancfort: "مستوى فرانكفورت (Francfort)",
      egaliteEtages: "تناسق الطوابق (Étages)",
      treatmentPlan: "خطة العلاج",
      applianceType: "نوع الجهاز",
      adjustments: "تعديلات الجهاز",
      method: "طريقة الدفع",
      select: "اختر...",
      gummySmile: "الابتسامة اللثوية",
      lowerThird: "الارتفاع الرأسي",
      others: "ملاحظات أخرى...",
      archShape: "شكل القوس",
      overjet: "الاوفر جيت",
      overbite: "الاوفر بايت",
      molarRelation: "علاقة الأضراس",
      molarRelationDroit: "علاقة الأضراس اليمنى",
      molarRelationGauche: "علاقة الأضراس اليسرى",
      canineRelation: "علاقة الأنياب",
      canineRelationDroit: "علاقة الأنياب اليمنى",
      canineRelationGauche: "علاقة الأنياب اليسرى",
      obsFace: "ملاحظات - فحص الوجه",
      obsProfil: "ملاحظات - فحص الملف الشخصي",
      obsRelations: "ملاحظات - العلاقات والإطباق",
      obsEspace: "ملاحظات - المساحة والازدحام",
      obsCliniques: "الملاحظات السريرية",
      obsPlaceholder: "أدخل ملاحظاتك أو ملاحظات العلاج هنا...",
      relationsOcclusionHeader: "العلاقات والإطباق",
      espaceEncombrementHeader: "المساحة والازدحام",
      encombrementSup: "ازدحام القوس العلوي",
      encombrementInf: "ازدحام القوس السفلي",
      courbeSpee: "منحنى سبي (Spee)",
      otherMalocclusionsLabel: "سوء الإطباق",
      unknown: "مجهول",
      verticalLabel: "تحليل عمودي",
      none: "غير مسجل",
      sagittalLabel: "تحليل أفقي-سهمي",
      applianceTypeLabel: "نوع الجهاز",
      medicalNotice: "إخلاء مسؤولية طبي",
      areYouSure: "هل أنت متأكد؟",
      yes: "نعم",
      no: "لا",
      back: "تراجع",
      restore: "إعادة تعيين",
      clickToPlace: "انقر لتعيين:",
      plottingModeActive: "التعيين نشط",
      startAnalysis: "بدء التحليل",
      analysisResults: "نتائج التحليل",
      manualEntry: "إدخال يدوي",
      intelligentAnalysis: "التحليل السريري الذكي للتقويم",
      intelligentAnalysisDesc: "تشخيص متقدم واقتراح خطط علاجية مبني على معطيات المريض والقياسات الرأسية.",
      copied: "تم النسخ!",
      copyAnalysis: "نسخ التحليل",
      regenerateAnalysis: "إعادة التحليل",
      creatingAnalysis: "جاري إنشاء التحليل الذكي...",
      creatingAnalysisDesc: "جاري تحليل الإطباق، الأبعاد الوجهية، والقياسات الرأسية واقتراح الترتيب الأمثل للأسلاك والأجهزة...",
      failedAnalysis: "فشل إنشاء التحليل",
      retry: "أعد المحاولة",
      readyToAnalyze: "جاهز لتحليل حالة التقويم",
      readyToAnalyzeDesc: "سيقوم الذكاء الاصطناعي بدراسة القياسات السهمية والعمودية التي قمت بإدخالها وصنف الإطباق وصور الأشعة وخط العلاج لاقتراح خطة علاجية مخصصة للتقويم.",
      launchIntelligentAnalysis: "إطلاق التحليل الذكي للتقويم",
      finalReport: "تقرير التشخيص وتقويم الأسنان",
      modelingBasedOnData: "تحليل مبني على المعطيات المدخلة",
      analyzedData: "البيانات التي تم تحليلها",
      occlusionClassLabel: "صنف الإطباق",
      closeLabel: "إغلاق",
      editSession: "تعديل الحصة",
      addSessionNew: "إضافة حصة جديدة",
      editTodaySessionDetails: "تعديل تفاصيل الحصة الحالية",
      newSessionToday: "حصة جديدة اليوم",
      update: "تحديث",
      add: "إضافة",
      timeline: "تسلسل التدخلات",
      nextAppointmentLabel: "الموعد القادم :",
      today: "اليوم",
      calendarRdv: "جدولة موعد",
      sessionLabel: "الحصة",
      seancePrefix: "ح",
      wireChange: "تغيير السلك",
      elastics: "تفعيل المطاط",
      bracketBonding: "إلصاق حاصرة",
      canineTraction: "سحب ناب منطمر",
      hygieneLabel: "النظافة",
      hygieneGood: "جيدة",
      hygieneFair: "متوسطة",
      hygienePoor: "سيئة",
      modifyPayment: "تعديل الدفع",
      saveBtn: "حفظ",
      cancelBtn: "إلغاء",
      editBtn: "تعديل",
      deletePayment: "حذف الدفع",
      disclaimerText: "التحليل الذكي هو أداة مساعدة فقط. القرار النهائي والخطة العلاجية تقع بالكامل تحت مسؤولية الطبيب المعالج.",
      selectXrayToAnalyze: "اختر صورة من قسم الأشعة لبدء التحليل",
      serverError: "فشل الاتصال بالخادم",
      analysisError: "حدث خطأ أثناء معالجة البيانات",
      confirmDelete: "تأكيد الحذف",
      irreversibleAction: "إجراء غير قابل للتراجع",
      deleteDossierConfirm: "هل أنت متأكد من رغبتك في حذف هذا الملف بالكامل؟",
      confirmDeletePayment: "تأكيد حذف الدفع",
      deletePaymentTitle: "حذف دفعة (Acompte)",
      deleteVersementConfirm: "هل أنت متأكد من حذف دفعة قيمتها {amount} دج؟",
      globalBoard: "المواعيد الضائعة",
      deleteSessionConfirm: "هل أنت متأكد من حذف هذه الحصة؟",
      agoDays: "منذ {days}ج",
      remainingDays: "متبقي {days}ج",
      bref_info: "ملخص سريع",
      patientOrthoHistory: "التاريخ الطبي والسنّي وتقويم الأسنان للمريض",
      motifConsultation: "سبب الاستشارة",
      motifPlaceholder: "مثال: ازدحام، تراكب، ميلان القواطع...",
      medicalHistoryLabel: "الأمراض والاعتلالات",
      medicalHistoryPlaceholder: "مثال: السكري، الربو، الحساسية، أمراض القلب...",
      otherHistory: "سوابق أخرى",
      otherHistoryPlaceholder: "حدد ملاحظات أخرى، عادات (مثل مص الإبهام، إلخ)...",
      orthoHistoryTitle: "سوابق تقويم الأسنان",
      orthoHistoryQuestion: "هل سبق للمريض أن وضع جهاز تقويم أسنان دون نجاح؟",
      yesPriorFailure: "نعم، فشل تقويم سابق",
      detailsPlaceholder: "(مثال: جهاز متحرك تم ارتداؤه لمدة عام)",
      applianceTypeCarried: "نوع الجهاز المستخدم",
      selectOrEnterType: "اختر أو أدخل نوعاً...",
      specifyAppliancePlaceholder: "حدد نوع جهاز التقويم...",
      treatmentYear: "سنة العلاج / المدة",
      treatmentYearPlaceholder: "مثال: 2022، 2024 أو منذ 3 سنوات",
      concernedArch: "الفك / القوس المعني",
      archUpper: "العلوي",
      archLower: "السفلي",
      archBoth: "كلاهما",
      extractedTeethPriorOrtho: "الأسنان المقلوعة لهذا التقويم السابق",
      extractedTeethPriorPlaceholder: "مثال: 14، 24 أو لا يوجد",
      extractedTeethOtherReasons: "الأسنان المقلوعة لأسباب أخرى (تسوس، رضاك، إلخ)",
      extractedTeethOtherPlaceholder: "حدد الأسنان (مثال: 36، 46)",
      treatmentResume: "استئناف العلاج",
      treatmentResumeQuestion: "هل لدى المريض سوابق علاج منقطع أو قلع مسبق؟",
      yesResumeConfrere: "نعم، علاج منقطع عند طبيب آخر",
      detailsResumePlaceholder: "(مثال: قلع الضواحك دون استكمال العلاج)",
      extractedTeethPriorOrthoShort: "الأسنان المقلوعة بسبب جهاز التقويم السابق",
      extractedTeethPriorOrthoShortPlaceholder: "حدد الأسنان المقلوعة (مثال: 14، 24، 34، 44)",
      plotLandmarks: "تحديد النقاط المرجعية للقياسات",
      landmarksRequiredForAnalysis: "مطلوب تحديد النقاط المرجعية للتحليل التلقائي",
      analysisNotes: "ملاحظات التحليل",
      addObservationsHelp: "أكمل ملاحظاتك هنا...",
      therapeuticStrategy: "الخطة العلاجية والتنظيمية",
      expectedSessionsLabel: "الحصص المقررة",
      expectedSessionsPlaceholder: "مثال: 15 حصة",
      quickSuggestions: "اقتراحات سريعة",
      detailsTreatmentPlan: "تفاصيل خطة العلاج التقويمي",
      treatmentPlanPlaceholder: "أدخل أو اختر من الاقتراحات المقابلة لهيكلة الاستراتيجية العلاجية للمريض...",
      totalPaid: "إجمالي المدفوع",
      paymentAmount: "مبلغ الدفعة",
      financialStatus: "التسوية المالية",
      sessionsProgress: "تقدم الجلسات",
      currentEvolutionDuration: "مدة التطور الحالية",
      wireWearDuration: "مدة بقاء السلك",
      patientPhoto: "صورة المريض",
      wireChangeAction: "تغيير السلك",
      elasticsAction: "أربطة مطاطية",
      bracketFixAction: "إعادة تثبيت الحاصرة",
      impactedCanineAction: "ناب منطمر",
      miniscrewAction: "زرع برغي صغير",
      orthoHistoryUnsuccessful: "تاريخ تقويم أسنان غير ناجح",
      noPriorOrtho: "لم يرتد المريض أي جهاز تقويم من قبل.",
      unspecified: "غير محدد",
      facialType: "نوع الوجه",
      orthoDiagnostic: "تشخيص تقويم الأسنان",
      noClinicalPhoto: "لا توجد صورة سريرية",
      noXray: "لا توجد صور أشعة",
      noClinicalNotes: "لم يتم تسجيل أي ملاحظات سريرية في التشخيص الأولي.",
      noExtractionsSpecified: "لم يتم تحديد أو تسجيل أي قلع أسنان في سجل متابعة هذا العلاج التقويمي.",
      noOtherNotes: "لا توجد أي ملاحظات أخرى",
      noSessionRecorded: "لم يتم تسجيل أي حصة بعد",
      noScrewsNoBracketFix: "لا توجد حاصرة معادة التثبيت",
      noSession: "لا توجد حصص",
      noWireRecorded: "لم يتم تسجيل أي سلك",
      noWire: "لا يوجد سلك",
      noPriorOrthoTreatmentInterrupted: "لا توجد سوابق لعلاج منقطع أو قلع مسبق للأجهزة.",
      concernedArchLabel: "الفك المعني",
      treatmentDurationLabel: "سنة العلاج / المدة",
      teethExtractedPriorLabel: "الأسنان المقلوعة للجهاز التقويمي السابق",
      teethExtractedOtherLabel: "الأسنان المقلوعة لأسباب أخرى",
      addPhotosInstruction: "انقر على زر (+) أعلاه لإضافة ما يصل إلى 8 صور سريرية",
      addRadiosInstruction: "انقر على زر (+) أعلاه لتحميل صور الأشعة البانورامية أو الأمامية السهمية",
      initialClinicalNotes: "الملاحظات السريرية الأولية",
      generalDossierNotes: "ملاحظات الملف العامة",
      noMedicalHistory: "لم يتم الإبلاغ عن سوابق طبية",
      anamneseBack: "السيرة المرضية والسابقة",
      anamneseSub: "متابعة السيرة الطبية وسبب الاستشارة",
      archUpperFull: "علوي (فك علوي)",
      archLowerFull: "سفلي (فك سفلي)",
      archBothFull: "كلاهما (فكين عظميين)",
      wireDays: "{days} يومًا من التركيب",
      placedOn: "تم التركيب في : {date}",
      subjectToReplacement: "خاضع للاستبدال المنتظم",
      checkWireChangeInstruction: "ضع علامة 'تغيير السلك' في الجلسة",
      hygieneStatusDesc: "سيتم عرض حالة النظافة هنا عند كل معاينة.",
      rebondedBracketsDesc: "ستظهر عمليات إعادة تثبيت الحاصرات المسجلة في الجلسات هنا.",
      punctualityDesc: "سيظهر سجل الالتزام بالمواعيد لكل جلسة هنا.",
      noTeethExtracted: "لا توجد"
    },
    protheseTotale: {
      bilan: "التشخيص التعويضي",
      suivi: "متابعة المراحل",
      finance: "المتابعة المالية",
      dvo: "البعد العمودي (DVO)",
      teinte: "لون الأسنان (Teinte)",
      forme: "شكل الأسنان (Forme)",
      observations: "ملاحظات التجربة",
      labInstructions: "تعليمات المخبر",
      labName: "اسم المخبر",
      labCost: "تكلفة المخبر",
      totalPatient: "المجموع للمريض",
      advance: "التسبيق",
      remaining: "المتبقي",
      save: "حفظ",
      title: "وحدة التعويضات الكاملة",
      medecinResponsable: "الطبيب المعالج",
      photo: "صورة",
      voirPhoto: "عرض الصورة",
      supprimerPhoto: "حذف الصورة",
      modifierPhoto: "تعديل الصورة",
      prixEtape: "ثمن الحصة (دج)",
      montantRestant: "المبلغ المتبقي",
      reste: "المتبقي",
      modifier: "تعديل",
      supprimer: "حذف",
      premierVersement: "الدفعة الأولى لافتتاح الحالة",
      modifierVersement: "تعديل الدفع",
      enregistrer: "حفظ",
      annuler: "إلغاء",
      seance: "حصة",
      confirmSuppression: "تأكيد الحذف",
      confirmSuppressionLabel: "هل أنت متأكد من رغبتك في حذف هذا العنصر؟",
      modifierSeance: "تعديل الحصة",
      date: "التاريخ",
      titreEtape: "عنوان الحصة",
      prix: "السعر (دج)",
      notes: "ملاحظات",
      saveChanges: "حفظ التغييرات",
      newStep: "مرحلة جديدة",
      stepTitlePlaceholder: "عنوان المرحلة (مثال: طبعة ثانوية)",
      selectPredefined: "اختيار مراحل محددة مسبقاً",
      confirmPayment: "تأكيد الدفعة",
      observationsPlaceholder: "ملاحظات القياس والتشخيص...",
      labInstructionsPlaceholder: "تعليمات للمخبر...",
      saveBilan: "حفظ الحصيلة",
      photosSection: "صور التشخيص والقياس",
      imageCount: "{count} صورة مضافة",
      chooseImage: "اختر صورة",
      deleteImage: "حذف",
      noSteps: "لا توجد مراحل مسجلة",
      noStepsDesc: "أضف مراحل على اليمين لبدء التسجيل وتغذية خطة العلاج السريري.",
      chronology: "الخط الزمني للحالة",
      financialSummary: "الملخص المالي للحالة",
      totalPatientDossier: "إجمالي ملف المريض",
      paymentsReceived: "المبالغ المستلمة",
      remainingToPay: "المبلغ المتبقي للدفعة",
      installmentTitle: "دفعة إضافية",
      installmentSubtitle: "دفعة مسجلة في النظام",
      journalTitle: "سجل الدفعات",
      journalSubtitle: "تاريخ وسجل الدفعات الحالية",
      initialVersement: "الدفعة الأولية لتفعيل الملف",
      initialVersementNotes: "تسبيق لولوج وافتتاح ملف المريض",
      paymentNotePlaceholder: "مثال: دفع نقدي، شيك...",
      selectPredefinedSteps: "تحديد المراحل العيادية",
      backBtn: "الرجوع إلى المتابعة",
      clinicalDetails: "التفاصيل السريرية والتقنية",
      selectTeinte: "اختر لون الأسنان",
      protheseType: "نوع بدلة الأسنان الكاملة",
      labNotesPlaceholder: "تعليمات خاصة للمخبر...",
      carre: "مربع (Carré)",
      oval: "بيضاوي (Oval)",
      triangulaire: "مثلث (Triangulaire)",
      hautType: "علوي (Haut)",
      basType: "سفلي (Bas)",
      completType: "كامل (Complet)",
      empreintePrimaire: "طبعة أولية (Empreinte primaire)",
      ajustage: "ضبط وملاءمة (Ajustage)",
      jointPeripherique: "الختم المحيطي (Joint périphérique)",
      empreinteSecondaire: "طبعة ثانوية (Empreinte secondaire)",
      priseOcclusion: "تسجيل الإطباق (Prise d'occlusion)",
      essayageCire: "قياس الشمع (Essayage en cire)",
      livraison: "التسليم النهائي (Livraison)",
      controleAdaptation: "مراقبة التطابق والموازنة (Contrôle)",
      rebasage: "إعادة تبطين البدلة (Rebasage)",
      reparation: "إصلاح البدلة (Réparation)",
      predefined: "محدد مسبقاً",
      cash: "نقداً",
      check: "شيك",
      otherPayment: "آخر",
      contratLabo: "العقد والمخبر",
      notesPlaceholder: "ملاحظات وتعديلات...",
      moduleActif: "الوحدة نشطة",
      photosDuCas: "صور الحالة",
      dvoPlaceholder: "مثال: 56 ملم",
      labNamePlaceholder: "مثال: مختبر الأمل لتعويضات الأسنان",
      montantPlaceholder: "المبلغ (دج)",
      noteLibellePlaceholder: "ملاحظة / الوصف"
    },
    bridge: {
      plan: "خطة العلاج",
      piliers: "تفاصيل الدعامات",
      gestion: "إدارة الحالة",
      suivi: "متابعة المراحل",
      finance: "متابعة مالية",
      material: "نوع المادة",
      limitType: "نوع الحدود",
      articulator: "المنسق المستخدم",
      teethSelection: "تحديد الأسنان",
      occlusionNotes: "ملاحظات الإطباق النهائي",
      labName: "اسم المختبر",
      labCost: "تكلفة المختبر",
      save: "حفظ",
      modifier: "تعديل",
      supprimer: "حذف",
      modifierVersement: "تعديل الدفع",
      enregistrer: "حفظ",
      annuler: "إلغاء",
      confirmSuppression: "تأكيد الحذف",
      confirmSuppressionLabel: "هل أنت متأكد من رغبتك في حذف هذه الحصة؟ لا يمكن التراجع عن هذا الإجراء.",
      modifierSeance: "تعديل الحصة",
      date: "التاريخ",
      titreEtape: "عنوان الحصة",
      prix: "السعر (دج)",
      notes: "ملاحظات",
      title: "وحدة الجسر والتركيبات الثابتة (Bridge)",
      premium: "ممتاز (Haut de Gamme)",
      specialty: "تخصص التعويضات السنية (Prothèse)",
      characteristics: "خصائص ومميزات الجسر",
      instructions: "نقرة يسار: دعامة (Pilier) • نقرة يمين: اختيار الدور (Pontic...)",
      selectedTeethCount: "{count} أسنان محددة",
      diagnosticImages: "صور وتوثيق الحالة",
      panoramicRadio: "الأشعة البانورامية (Radio)",
      panoramicRadioDesc: "صورة أشعة بانورامية أو ذروية مرافقة",
      initialSituation: "الحالة الأولية والتشخيص",
      initialSituationDesc: "صورة الفم والأسنان عند البدء",
      prepLimits: "تحضير وحدود الدعامات",
      prepLimitsDesc: "صورة سريرية للدعامات المبرودة والمهيأة",
      occlusionTryIn: "علاقة الإطباق والتجريب",
      occlusionTryInDesc: "حالة وعلاقة الإطباق النهائي",
      logStep: "تسجيل مرحلة علاجية جديدة",
      addTreatmentPhase: "إدخال مرحلة أو جلسة للجسر",
      operationDate: "تاريخ العملية والخطوة",
      clinicalStepLabel: "اسم المرحلة السريرية",
      clinicalStepPlaceholder: "مثال: برد ودعامات، طبعة دقيقة، تجريب الإطار السيراميكي...",
      stepPriceOptional: "تكلفة المرحلة (اختياري)",
      stepPricePlaceholder: "0 (اتركه فارغاً إذا كان مشمولاً في السعر الإجمالي للجسر)",
      logClinicalStep: "تسجيل المرحلة السريرية",
      followUpClinicalSteps: "متابعة المراحل والخطوات السريرية",
      timelineDesc: "التسلسل والخط الزمني للمراحل العيادية للجسر",
      noStepLogged: "لا توجد مراحل مسجلة حالياً",
      timelineEmptyDesc: "أضف مراحل في النموذج الخاص بالمراحل للجسر لبدء تسجيل خطة العلاج.",
      noExtraFees: "بدون رسوم إضافية",
      totalPatientDossier: "إجمالي ملف المريض المالي",
      paymentsReceived: "المدفوعات والمستلمات",
      contractAndLab: "التعاقد وأعمال المخبر",
      pricingAndExtRelations: "تفاصيل التسعير الإجمالي والتعاملات الخارجية",
      baseForfait: "السعر الأساسي المتفق عليه",
      initial: "أولي (Initial)",
      labNameLabel: "اسم مخبر تعويض الأسنان",
      labNamePlaceholder: "مثال: مخبر الوفاء لتعويض الأسنان",
      addPayment: "تسجيل دفعة جديدة (Versement)",
      logNewTransaction: "تسجيل عملية دفع مالية مرافقة لهذا الجسر",
      amountDa: "المبلغ المقبوض (دج)",
      notesLabel: "البيان / تفصيل الدفعة",
      notesPlaceholder: "مثال: دفعة تكميلية، شيك بنكي...",
      paymentsJournal: "سجل الدفعات المالية الموثقة",
      transactionsHistory: "الأرشيف الكامل للعمليات والمدفوعات المسجلة",
      initialPayment: "الدفعة الأولية المسددة",
      downpaymentDesc: "مبلغ التسبيق لافتتاح الملف",
      pilier: "دعامة (Pilier)",
      pontic: "جسر معلق (Pontic)",
      dent: "سن (Dent)",
      remainingToPay: "المتبقي للدفع",
      confirmPayment: "تأكيد الدفعة"
    },
    standardTreatment: {
      libelleActe: "اسم التدخل أو العمل العلاجي السريري",
      placeholderCreateChoose: "أدخل عملاً جديداً أو اختر من القائمة...",
      dateIntervention: "تاريخ التدخل السريري",
      prixSeance: "تكلفة وسعر الحصة (اختياري)",
      versementSeance: "مبلغ الدفع المقبوض خلال هذه الحصة (إن وجد)",
      observationsCliniques: "ملاحظات سريرية وتوضيحات حول التدخل",
      placeholderObservations: "مثال: تسوس عميق، علاج عصب، حشوة ضوئية...",
      imagerieClicles: "الصور واللقطات السريرية والأشعة",
      cliche: "لقطة سريرية",
      importer: "اضغط للاستيراد",
      agrandir: "توسيع وعرض",
      boutonEnregistrement: "جاري الحفظ...",
      boutonMettreAJour: "تعديل وتحديث الحصة",
      boutonEnregistrer: "حفظ وتسجيل الحصة",
      boutonAnnuler: "إلغاء وإعادة تعيين",
      choixActe: "اختيار التدخل السريري",
      chronologie: "سجل المتابعة والتدخلات السريرية",
      selectionnerActePreremplir: "اختر تدخلاً سريرياً جاهزاً لملء تفاصيل النموذج بالكامل بسرعة :",
      aucuneSeance: "لا توجد أي جلسة علاجية مسجلة بعد لهذه الحالة",
      aucuneSeanceDesc: "استخدم نموذج التسجيل على اليمين لتوثيق علاج المريض الحالي، أو حدد عملاً علاجياً سريعاً من الاقتراحات المتاحة في الأعلى.",
      seance: "الحصة العلاجية:",
      regle: "المستلم منها للعيادة:",
      budgetTotal: "الميزانية الإجمالية المخصصة",
      totalPaie: "إجمالي المستلم والمدفوع",
      restant: "المتبقي الكلي",
      traitementTermine: "العلاج مكتمل ومغلق",
      traitementEnCours: "العلاج قيد المتابعة",
      consignerSeance: "تسجيل وتوثيق حصة علاجية",
      modifierSeance: "تعديل وتحديث الحصة السريرية",
      saisissezIntervention: "سجل بيانات الحصة الحالية لتغذية الملف.",
      cliquezFormulaire: "انقر لفتح نموذج تسجيل الحصص العلاجية.",
      supprimer: "حذف",
      actePredefini: "الأعمال السريرية النموذجية",
      suiviFicheClinique: "الملف السريري للأسنان"
    },
    financial: {
      portfolio: "محفظة المريض",
      totalActs: "إجمالي الأعمال",
      paid: "المدفوع",
      ongoingTreatments: "علاجات قيد الإنجاز",
      finishedSessionDebt: "ديون الحصص المنتهية",
      toRecover: "يجب التحصيل",
      globalVersement: "محفظة المريض / تسديد شامل",
      addPayment: "إضافة دفع",
      amount: "المبلغ",
      remaining: "المتبقي",
      amountExceeds: "المبلغ يتجاوز المتبقي. إذا قمت بزيادة السعر، يرجى تعديل الميزانية الإجمالية.",
      use: "استخدام",
      paymentMethod: "طريقة الدفع",
      cash: "نقداً",
      card: "بطاقة",
      check: "شيك",
      confirming: "تأكيد...",
      confirmPayment: "تأكيد الدفع"
    },
    calendar: {
      title: "الجدول الطبي",
      settings: "الإعدادات",
      firstDay: "أول يوم في الأسبوع",
      holidays: "العطل الرسمية",
      fullDay: "يوم كامل",
      halfDay: "نصف يوم",
      none: "بلا",
      saturday: "السبت",
      sunday: "الأحد",
      monday: "الإثنين",
      search: "البحث عن مريض...",
      day: "يوم",
      week: "أسبوع",
      month: "شهر",
      add: "موعد جديد",
      patient: "المريض",
      time: "الوقت",
      date: "التاريخ",
      reason: "السبب",
      save: "حفظ",
      cancel: "إلغاء",
      selectPatient: "اختر المريض",
      startHour: "ساعة البدء",
      endHour: "ساعة الانتهاء",
      eventLayout: "تخطيط المواعيد",
      overlap: "متداخل",
      sideBySide: "جنباً إلى جنب",
      scrollMode: "وضع العرض",
      scroll: "شريط تصفح",
      full: "عرض الكل",
      motifs: ["استشارة", "قلع", "تنظيف أسنان", "علاج", "تركيب أسنان", "تقويم أسنان", "أشعة راديو", "حالة مستعجلة", "حشو"],
      chooseDuration: "اختر المدة",
      chooseDoctor: "اختر الطبيب",
      chooseTime: "اختر الوقت",
      choosePeriod: "اختر الفترة",
      noReason: "بدون سبب",
      periodAndDate: "الفترة والتاريخ",
      clickToChoosePeriod: "انقر لاختيار الفترة المفضلة",
      motifPlaceholder: "سبب الزيارة...",
      timeNotSelected: "الوقت غير محدد",
      doctorLabel: "الطبيب المعالج ؟",
      cancelApp: "إلغاء الموعد",
      cancelAppConfirm: "هل تريد إلغاء موعد {name} ؟",
      deleteApp: "حذف الموعد",
      deleteAppConfirm: "هل تريد حذف موعد {name} نهائياً ؟",
      existingAppWarning: "تنبيه: يوجد موعد بالفعل",
      existingAppWarningMsg: "يوجد موعد محجوز بالفعل في هذا الوقت. هل تريد الاستمرار؟",
      oneHour: "ساعة واحدة",
      twoHours: "ساعتان",
      patientAlreadyHasApp: "المريض {name} لديه موعد بالفعل في هذا اليوم ({time}). لا يمكنك إضافة موعد آخر.",
      bookingFor: "حجز موعد لـ",
      treatmentDuration: "مدة العلاج",
      minuteShort: "د",
      prochainRdv: "الموعد القادم",
      prochainRdvPlanned: "الموعد القادم المبرمج ({count})",
      selectAll: "تحديد الكل",
      deselectAll: "إلغاء تحديد الكل",
      morning: "صباحاً",
      evening: "مساءً",
      fullDaySlot: "يوم",
      rdvDuration: "مدة الموعد",
      hide: "إخفاء",
      selectPatientError: "يرجى اختيار المريض",
      selectDateError: "يرجى اختيار التاريخ",
      duplicateRdvError: "هذا المريض لديه موعد بالفعل في هذا اليوم وهذه الساعة"
    },
    app: {
      clinicName: "عيادة اليقين لطب الأسنان",
      nurseInterface: "واجهة الممرضة",
      doctorDashboard: "لوحة تحكم الطبيب",
      online: "متصل عبر الإنترنت",
      offline: "غير متصل",
      scanQR: "امسح للهاتف",
      registerPatient: "مريض جديد",
      dailyList: "سجل مرضى اليوم",
      patientsCount: "مرضى",
      time: "الوقت",
      patient: "المريض",
      reason: "السبب",
      status: "الحالة",
      sent: "مرسل",
      waiting: "في الانتظار",
      noPatients: "لا يوجد مرضى اليوم",
      fullName: "الاسم واللقب",
      ageInput: "السنة أو العمر",
      gender: "الجنس",
      man: "ذكر",
      woman: "أنثى",
      reasonLabel: "سبب الزيارة",
      historyLabel: "السوابق الطبية",
      saveBtn: "حفظ المريض",
      mandatoryReason: "يرجى إدخال سبب الزيارة",
      modalSuccess: "تم الحفظ بنجاح!",
      modalInstruction: "يرجى إرسال التقرير الآن.",
      modalSummary: "ملخص المريض :",
      modalBtn: "إرسال عبر واتساب",
      modalNote: "* لا يمكن الإغلاق إلا بعد الإرسال.",
      statsTotal: "إجمالي المرضى",
      statsDate: "تاريخ اليوم",
      doctorTableTitle: "سجل المعاينات اليومي",
      refresh: "تحديث",
      genderCol: "الجنس",
      historyCol: "السوابق",
      dateCol: "التاريخ",
      years: "سنة",
      placeholderName: "مثال: محمد بن علي",
      placeholderAge: "مثال: 1995 أو 31",
      placeholderReason: "أدخل سبب الزيارة هنا...",
      placeholderHistory: "ملاحظات طبية...",
      address: "العنوان",
      placeholderAddress: "مثال: الجزائر، حي 123",
      footer: "© 2026 عيادة اليقين - نظام التسيير المحلي",
      errorFetch: "فشل تحميل البيانات",
      successSent: "✅ تم إرسال الرسالة بنجاح إلى الطبيب",
      alertTitle: "🚨 مريض جديد",
      alertName: "الاسم",
      alertAge: "العمر",
      alertGender: "الجنس",
      alertReason: "السبب",
      alertHistory: "السوابق",
      alertReceived: "تم الاستلام",
      emergencyCall: "نداء مستعجل",
      emergencyPlaceholder: "رسالة سريعة للطبيب",
      sendAlert: "تنبيه",
      emergencyTitle: "⚠️ نداء استغاثة مستعجل من الممرضة",
      gotIt: "مفهوم",
      syncNow: "مزامنة الآن",
      syncing: "جاري المزامنة...",
      syncSuccess: "تمت المزامنة بنجاح ☁️",
      syncError: "فشلت المزامنة ❌",
      cleaning: "تنظيف ذكي 🧹",
      cleanSuccess: "تم تنظيف النسخ القديمة",
      accountError: "⚠️ يرجى تسجيل الدخول إلى جوجل",
      activeAccount: "الحساب النشط",
      lastSync: "آخر مزامنة",
      noAccount: "لم يتم العثور على حساب جوجل",
      waitingRoom: "قاعة الانتظار",
      appointments: "المواعيد القادمة",
      arrivalTime: "وقت الوصول",
      waitingDuration: "الانتظار",
      all: "الكل",
      onlyAppointments: "المواعيد فقط",
      waitingOrder: "الترتيب",
      present: "حاضر",
      notArrived: "لم يصل بعد",
      markArrived: "وصول",
      appointmentAlert: "تنبيه بمواعيد اليوم",
      appointmentTimeIs: "وقت الموعد هو:",
      remainingTime: "الوقت المتبقي:",
      lateBy: "تأخر بـ:",
      earlyBy: "تقدم بـ:",
      minutes: "دقائق",
      hours: "ساعات",
      dayShorthand: "ي",
      hourShorthand: "سا",
      logout: "تسجيل الخروج",
      changeUser: "تغيير المستخدم",
      transferToWaiting: "تحويل إلى قاعة الانتظار",
      takeAppointment: "أخذ موعد",
      today: "اليوم",
      anotherDay: "يوم آخر",
      openFile: "فتح الملف",
      salleAttente: "قاعة الانتظار",
      rdv: "المواعيد",
      confirmAppointment: "تأكيد الموعد",
      appointmentStatus: "حالة الموعد",
      phone: "الهاتف",
      patientReminder: "تذكير المريض",
      messageSettings: "إعدادات الرسائل",
      anesthesia: "التخدير",
      action: "الإجراء",
      waitingRoomReport: "تقرير قاعة الانتظار",
      patientsInWaiting: "مرضى في الانتظار",
      method: "الطريقة",
      sending: "جاري الإرسال...",
      doctorNumber: "رقم الطبيب",
      numberNotRegistered: "رقم غير مسجل",
      save: "حفظ",
      confirmed: "مؤكد",
      postponed: "مؤجل",
      cancelled: "ملغي",
      notConfirmedYet: "غير مؤكد بعد",
      reset: "إعادة تعيين",
      underAnesthesia: "تحت التخدير",
      notArrivedYet: "لم يأتِ بعد",
      appointmentTime: "وقت الموعد",
      onTime: "في الوقت المحدد",
      morningAppAfternoonArrival: "موعد صباحي، وصول مسائي",
      smartSearch: "البحث الذكي",
      existingPatients: "المرضى الحاليين",
      selectToImport: "اختر للاستيراد",
      diseases: "الأمراض / السوابق",
      medication: "الأدوية",
      registrationDate: "تاريخ التسجيل",
      generalInformation: "معلومات عامة",
      firstVisit: "الزيارة الأولى",
      lastVisit: "الزيارة الأخيرة",
      medicalAlert: "تنبيه طبي",
      doctorNotesTitle: "ملاحظات الطبيب",
      doctorNotesSubtitle: "مساحة حرة للأفكار",
      doctorNotesPlaceholder: "اكتب ملاحظاتك هنا...",
      doctorNotesSave: "حفظ الملاحظات",
      doctorNotesSaved: "تم الحفظ !",
      doctorNotesNote: "يتم حفظ هذه الملاحظات في ملف المريض",
      confirmTitle: "تأكيد",
      waitConfirmQuestion: "هل تريد إرسال المريض إلى غرفة الانتظار؟",
      yesConfirm: "نعم، تأكيد",
      alreadyInWaiting: "المريض موجود بالفعل في غرفة الانتظار",
      nurseCallTitle: "نداء الممرضة",
      writeIntercomPlaceholder: "اكتب رسالة للممرضة...",
      sendCallBtn: "إرسال النداء",
      printCenterTitle: "مركز الطباعة",
      printCatClinical: "الخدمات والتشخيص",
      printCatReport: "التقارير والشهادات",
      printCatAbsence: "الإعفاءات والغياب",
      printOptionPrescription: "وصفة طبية",
      printOptionReferral: "رسالة توجيه",
      printOptionReport: "تقرير / شهادة طبية",
      printOptionAbsence: "تبرير غياب / عطلة",
      printOptionXray: "طلب أشعة",
      editInfoTitle: "تعديل المعلومات",
      saveChangesBtn: "حفظ التغييرات",
      writeInfoPlaceholder: "اكتب المعلومات هنا...",
      noInformation: "لا توجد معلومات",
      medicalHistoryTitle: "السوابق الطبية",
      medicalHistoryPlaceholder: "اختر التنبيهات أو اكتب هنا...",
      medicalHistoryComma: "السوابق (افصل بينها بفاصلة)",
      currentMedication: "الأدوية الحالية",
      noMedicalHistory: "لا توجد سوابق طبية مسجلة",
      appointmentsTitle: "المواعيد",
      noAppointments: "لا توجد مواعيد",
      appointmentConfirmed: "مؤكد",
      appointmentDefaultReason: "فحص",
      treatmentDossierGeneral: "ملف لعلاج سن عام",
      treatmentDossierTooth: "سجل علاج السن: {tooth}",
      responsibleDoctor: "الطبيب المعالج",
      quit: "خروج",
      photosAndImaging: "الصور والأشعة",
      intercomCall: "نداء الداخلي",
      editInformation: "تعديل المعلومات",
      flipCard: "قلب البطاقة",
      backOfDossier: "الجهة الخلفية",
      fullNameField: "الاسم الكامل",
      firstNameField: "الاسم",
      lastNameField: "اللقب",
      ageField: "العمر",
      genderField: "الجنس",
      manLabel: "ذكر",
      womanLabel: "أنثى",
      phoneField: "الهاتف",
      addressField: "العنوان",
      birthDateField: "تاريخ الميلاد",
      yesterday: "أمس",
      agoDays: "منذ {days} أيام",
      galleryTitle: "معرض الصور والأشعة الطبية",
      gallerySubTitle: "إدارة الصور السريرية والأشعة الخاصة بـ {name}",
      takePhoto: "التقاط صورة",
      importFile: "استيراد ملف",
      allPhotos: "الكل",
      clinicalPhotos: "الصور السريرية",
      xrays: "الأشعة",
      beforeLabel: "قبل",
      afterLabel: "بعد",
      xrayLabel: "أشعة",
      clinicalLabel: "سريري",
      atHourLabel: "على الساعة",
      noImagesFound: "لم يتم العثور على أي صور",
      noImagesSub: "قم باستيراد ملف أو التقاط صورة للبدء",
      cameraNotSupported: "الكاميرا غير مدعومة في هذا المتصفح أو تتطلب اتصالاً آمناً (HTTPS).",
      cameraAccessDenied: "تم رفض الوصول إلى الكاميرا. يرجى التحقق من أذونات المتصفح الخاص بك.",
      processingCamera: "جاري تشغيل الكاميرا، يرجى المحاولة مرة أخرى.",
      captureFail: "فشل في التقاط الصورة.",
      confirmDeletePhoto: "هل أنت متأكد من رغبتك في حذف هذه الصورة؟",
      setAsProfile: "تعيين كصورة للملف الشخصي",
      profileActive: "صورة الملف الشخصي النشطة",
      deletePhotoTitle: "حذف الصورة",
      profileBadge: "الملف الشخصي",
      selectPatientAntecedents: "حدد الأمراض التي يعاني منها المريض لإدراجها في ملفه",
      diseaseDiabetes: "السكري",
      diseaseHypertension: "ارتفاع ضغط الدم",
      diseaseHeartDisease: "أمراض القلب",
      diseaseAsthma: "الربو",
      diseaseHepatitis: "التهاب الكبد",
      diseaseHemophilia: "الهيموفيليا",
      diseasePregnancy: "الحمل",
      diseaseAllergy: "الحساسية",
      diseaseGastritis: "التهاب المعدة",
      diseaseEpilepsy: "الصرع",
      diseaseThyroid: "الغدة الدرقية",
      diseaseAnemia: "فقر الدم",
      diseaseKidney: "الفشل الكلوي"
    },
    acts: {
      omnipratique: "طب الأسنان العام",
      chirurgie: "الجراحة",
      parodontologie: "أمراض اللثة",
      implantologie: "زراعة الأسنان",
      orthodontie: "تقويم الأسنان",
      prothese: "بدلات الأسنان",
      esthetique: "طب الأسنان التجميلي",
      radiologie: "الأشعة السينية",
      soin_dentaire: "علاج الأسنان",
      eclaircissement: "تبييض الأسنان"
    },
    sharedUi: {
      months: ["جانفي", "فيفري", "مارس", "أفريل", "ماي", "جوان", "جويلية", "أوت", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"],
      monthsShort: ["جانفي", "فيفري", "مارس", "أفريل", "ماي", "جوان", "جويلية", "أوت", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"],
      weekdays: ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"],
      weekdaysShort: ["أحد", "إثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت"],
      year: "سنة",
      chooseYear: "اختر سنة",
      currentMonthBadge: "الشهر الحالي",
      indicator: "المؤشر",
      total: "المجموع",
      today: "اليوم",
      tomorrow: "غداً",
      otherDates: "تواريخ أخرى",
      close: "إغلاق",
      cancel: "إلغاء",
      save: "حفظ",
      add: "إضافة",
      edit: "تعديل",
      delete: "حذف",
      actions: "الإجراءات",
      powerMenu: {
        logout: "تسجيل الخروج",
        quit: "إغلاق البرنامج",
        tooltip: "تسجيل الخروج / إغلاق البرنامج"
      },
      audio: {
        quran: "القرآن",
        radio: "الراديو",
        close: "إغلاق",
        playing: "قيد التشغيل"
      },
      home: {
        appSubtitle: "برنامج إدارة عيادة طب الأسنان",
        attendingDoctor: "الطبيب المعالج",
        principalPractitioner: "الطبيب الرئيسي",
        waitingRoom: "قاعة الانتظار",
        openWaitingRoom: "فتح قاعة الانتظار",
        statistics: "الإحصائيات",
        statsTitle: "عدد المرضى والمداخيل",
        agenda: "المفكرة",
        openAgenda: "فتح المفكرة",
        openReminders: "فتح التذكيرات",
        noReminder: "لا توجد تذكيرات",
        pendingSuffix: "في الانتظار",
        newPatient: "مريض جديد",
        addNewPatient: "إضافة مريض جديد",
        allPatients: "جميع المرضى",
        viewAllPatients: "عرض جميع المرضى",
        charges: "المصاريف",
        chargesSub: "نفقات العيادة",
        consumables: "المستهلكات",
        consumablesSub: "مخزون العيادة",
        settings: "الإعدادات",
        intercom: "الأنترفون",
        openIntercom: "فتح الأنترفون",
        intercomCalling: "جاري الاتصال • اضغط للإنهاء",
        intercomConnected: "الأنترفون متصل • إنهاء"
      },
      statistics: {
        revenue: "المداخيل",
        patientsCount: "عدد المرضى",
        newPatients: "المرضى الجدد",
        consumables: "المستهلكات",
        charges: "المصاريف",
        netAmount: "الصافي",
        patientSingular: "مريض",
        patientPlural: "مرضى",
        newSingular: "جديد",
        newPlural: "جدد",
        dayDetails: "تفاصيل اليوم",
        totalCollected: "إجمالي المقبوضات",
        totalPatients: "إجمالي المرضى",
        newRegistered: "المسجلون الجدد",
        payments: "المدفوعات",
        noPayments: "لا توجد مقبوضات مسجلة في هذا التاريخ.",
        dossiersAndAppts: "الملفات والمواعيد لهذا اليوم",
        newDossierCreated: "ملف جديد تم إنشاؤه",
        apptAt: "موعد على",
        consumablesPurchased: "المستهلكات المشتراة",
        quantity: "الكمية:",
        supplier: "المورّد:"
      },
      waitingRoomKpi: {
        ariaLabel: "مداخيل اليوم",
        dailyRevenue: "مداخيل اليوم",
        dayRevenue: "مداخيل هذا اليوم",
        collectedToday: "المبلغ المحصّل اليوم",
        collectedDay: "المبلغ المحصّل في هذا اليوم",
        remainingToPay: "المتبقي للدفع",
        remainingSub: "الرصيد المتبقي للتحصيل",
        noRemaining: "لا يوجد متبقٍ للدفع",
        totalOfDay: "إجمالي اليوم",
        totalBilledActs: "إجمالي العلاجات المفوترة",
        totalActsPrefix: "إجمالي العلاجات",
        net: "الصافي",
        netShortRevenue: "المداخيل",
        netShortConsu: "المستهلكات",
        netShortCharges: "المصاريف",
        treatmentPerformed: "العلاج المنجز",
        noPatientsThatDay: "لا يوجد مرضى في هذا اليوم",
        noPatientsThatDayDesc: "لا يوجد أي مريض مسجل أو تمت معالجته في هذا التاريخ.",
        returnToToday: "العودة إلى اليوم",
        nextDay: "اليوم التالي"
      },
      allPatients: {
        performedAct: "العلاج المنجز",
        nextAppointment: "الموعد القادم",
        prothese: "التعويضات",
        odf: "تقويم الأسنان",
        filterAll: "الكل",
        filterToday: "اليوم",
        filterTomorrow: "غداً",
        filterWeek: "هذا الأسبوع",
        filterMonth: "هذا الشهر",
        filterCustomMonth: "شهر محدد",
        filterYear: "كامل السنة",
        filterLateAppt: "مواعيد متأخرة"
      },
      charges: {
        summaryTitle: "ملخص المصاريف",
        perDay: "المصاريف باليوم",
        perMonth: "المصاريف بالشهر",
        perYear: "المصاريف بالسنة",
        annual: "سنوي",
        perYearShort: "سنة",
        annualAmount: "المبلغ السنوي",
        rent: "الكراء",
        taxes: "الضرائب",
        casnos: "تأمين الطبيب (CASNOS)",
        nurse: "المساعدة",
        nurseInsurance: "تأمين المساعدة",
        waste: "النفايات الطبية",
        electricityWater: "الكهرباء والماء",
        telecom: "الاتصالات",
        addAssistant: "إضافة مساعدة",
        removeAssistant: "حذف المساعدة",
        quarterPrefix: "ف"
      },
      consumables: {
        newPurchase: "شراء جديد",
        purchaseSingular: "عملية شراء",
        purchasePlural: "عمليات شراء",
        monthTotal: "إجمالي الشهر :"
      },
      reminders: {
        reminderSingular: "تذكير",
        reminderPlural: "تذكيرات",
        pending: "في الانتظار",
        doneSingular: "مكتمل",
        donePlural: "مكتملة",
        done: "مكتمل",
        snoozed: "مؤجّل",
        testSound: "تجربة الرنين",
        newReminder: "تذكير جديد",
        editReminder: "تعديل التذكير",
        monthSummary: "حصيلة الشهر :",
        emptyYear: "لا توجد تذكيرات مسجلة في سنة",
        emptyYearSub: "أضف تذكيراً بالضغط على « تذكير جديد ».",
        colDate: "التاريخ",
        colTime: "الساعة",
        colTitle: "موضوع التذكير",
        colStatus: "الحالة",
        colActions: "الإجراءات",
        inPrefix: "بعد",
        minuteShort: "د",
        hourShort: "سا",
        daySingular: "يوم",
        dayPlural: "أيام",
        fieldTitle: "موضوع التذكير",
        fieldTitlePlaceholder: "مثال: الاتصال بالمخبر، طلب قفازات...",
        fieldDate: "التاريخ",
        fieldTime: "الساعة",
        fieldNotes: "تفاصيل / ملاحظة (اختياري)",
        fieldNotesPlaceholder: "معلومات إضافية...",
        addReminderBtn: "إضافة التذكير",
        saveChangesBtn: "حفظ التعديلات",
        confirmDeleteTitle: "تأكيد الحذف",
        confirmDeleteMsg: "هل أنت متأكد من حذف هذا التذكير :",
        alertBadge: "تذكير مبرمج",
        alertDue: "حان وقت التذكير",
        snooze5: "تذكير بعد 5 دقائق",
        snooze15: "تذكير بعد 15 دقيقة",
        dismiss: "تم / إنهاء",
        soundActive: "الرنين مفعّل",
        soundMuted: "الصوت مكتوم",
        queueMore: "في الانتظار",
        testExampleTitle: "مثال: الاتصال بالمخبر",
        testExampleNotes: "معاينة إشعار التذكير المبرمج."
      }
    }
  },
  en: {
    common: {
      save: "Save",
      cancel: "Cancel",
      delete: "Delete",
      edit: "Edit",
      add: "Add",
      search: "Search",
      loading: "Loading...",
      confirm: "Confirm",
      success: "Success",
      error: "Error",
      actions: "Actions",
      back: "Back",
      close: "Close",
      print: "Print",
      export: "Export"
    },
    navigation: {
      dashboard: "Dashboard",
      patients: "Patients",
      waitingRoom: "Waiting Room",
      calendar: "Calendar",
      odf: "ODF",
      settings: "Settings",
      prothese: "Prosthesis"
    },
    patient: {
      dossier: "Patient Dossier",
      registration: "Patient Registration",
      name: "Full Name",
      phone: "Phone Number",
      age: "Age",
      gender: "Gender",
      address: "Address",
      bloodType: "Blood Type",
      medicalHistory: "Medical History",
      patientHasDebts: "This patient has debts"
    },
    displaySettings: {
      title: "Display Settings",
      subtitle: "Control information displayed in the table",
      save: "Save Changes",
      close: "Close",
      sections: {
        waitingRoomElements: "Waiting room display elements",
        paymentResponsibility: "Payment collection responsibility",
        nurseCollects: "Nurse collects payment",
        nurseCollectsDesc: "The nurse manages and collects payments directly at reception.",
        doctorCollects: "Doctor collects payment",
        doctorCollectsDesc: "The doctor records and collects payments independently in-office."
      },
      fields: {
        showWaitDuration: {
          label: "Wait Duration",
          desc: "Show wait time elapsed since arrival"
        },
        showReason: {
          label: "Visit Reason",
          desc: "Show the reason for the visit"
        },
        showPhone: {
          label: "Phone Number",
          desc: "Show the phone number"
        },
        showClock: {
          label: "Clock",
          desc: "Show arrival or appointment time"
        },
        showQuranWidget: {
          label: "Quran Widget",
          desc: "Show or hide the Holy Quran audio player"
        },
        showQuickPatientBubble: {
          label: "Quick patient access button",
          desc: "Show a floating bubble at the bottom left for direct access to the patient list"
        },
        showCall: {
          label: "Patient Call (Appel)",
          desc: "Show or hide the call button and column in the waiting room table"
        },
        showConfirmRdv: {
          label: "Confirm Appointment (Confirmer RDV)",
          desc: "Show or hide the appointment confirmation column (Confirmed, Not confirmed, Cancelled)"
        }
      }
    },
    audioSettings: {
      title: "Audio & Voice Settings",
      subtitle: "Manage and configure text-to-speech announcements and alerts.",
      enablePatientCall: {
        label: "Voice call patient",
        desc: "Pronounce the patient's name over speakers when called."
      },
      enableDebtAlert: {
        label: "Patient debt voice alert",
        desc: "Immediately alert if the patient has outstanding balance when opening dossier."
      },
      enableDiseaseAlert: {
        label: "Medical condition voice alert",
        desc: "Announce aloud when opening a dossier if the patient has a disease or medical history."
      },
      enableSystemAlerts: {
        label: "System sounds and alarms",
        desc: "Play chime & bell sounds for nurse or assistant alerts."
      }
    },
    receiptModal: {
      receipt: "Payment Receipt",
      date: "Date",
      patient: "Patient",
      treatment: "Treatment",
      amount: "Total Amount",
      paid: "Paid Amount",
      remaining: "Remaining Balance",
      print: "Print Receipt",
      close: "Close",
      currency: "DA",
      thankYou: "Thank you for your trust",
      newTab: "New Tab",
      tooth: "Tooth",
      newTabPrintHelp: "Open in a new window if printing does not work",
      defaultClinicName: "Alyakeen Dental Clinic",
      defaultAddress: "Clinic Address",
      defaultPhone: "05XX XX XX XX"
    },
    globalMessageSettings: {
      title: "Automatic Message Settings",
      whatsappPhone: "Clinic WhatsApp Number",
      smsPhone: "Clinic SMS Number",
      defaultMessage: "Default Message",
      save: "Save Settings",
      placeholderMessage: "Write default message here...",
      placeholderPhone: "05XX XX XX XX",
      reminderPrefix: "Reminder: You have an appointment tomorrow at [Time] 🕒"
    },
    photoModal: {
      title: "Photos",
      modifyTitle: "Modify photo",
      addLine: "Add line",
      addCircle: "Add circle",
      addArrow: "Add arrow",
      deleteShape: "Delete",
      cancel: "Cancel",
      save: "Save",
      cameraErrorSupport: "Camera not supported or requires secure HTTPS connection",
      cameraErrorReady: "Camera not ready yet, wait a few seconds",
      captureFailed: "Capture failed",
      cameraErrorDenied: "Camera access denied. Please check your browser permissions.",
      cameraInactive: "Camera inactive",
      stopCamera: "Stop Camera",
      startCamera: "Start Camera",
      importPhoto: "Import photo",
      hideQr: "Hide QR code",
      smartSolution: "Smart Solution (Scan)",
      scanTitle: "Take with your phone",
      scanDesc: "Scan this code to turn your smartphone into a camera and send photos here in real-time.",
      photoTypeTitle: "PHOTO TYPE",
      timingTitle: "TIMING",
      timingBefore: "Before",
      timingAfter: "After",
      noPhotos: "No photos",
      confirmDelete: "Confirm deletion?",
      types: {
        general: "General",
        xray: "X-Ray",
        status: "Status",
        analysis: "Analysis"
      }
    },
    messageSettings: {
      title: "Message Settings",
      patientPhoneMissing: "Patient phone number not registered",
      langLabel: "Message Language",
      contentLabel: "Message Content",
      placeholderMessage: "Write message continuation here...",
      sendVia: "Send via",
      whatsapp: "WhatsApp",
      sms: "SMS",
      delete: "Delete",
      clinicPhoneMissing: "Clinic phone number not registered",
      reminderText: "Reminder: You have an appointment tomorrow at {time} 🕒",
      confirmText: "Please do not forget. To confirm or cancel, please contact us."
    },
    treatmentSettings: {
      title: "Clinic Configuration",
      acts: "Act Types",
      diseases: "Pathologies & Alerts",
      restore: "Restore",
      addAct: "Add new act type",
      labelFr: "French Name",
      paymentMode: "Payment Method",
      totalPrice: "Global Treatment Price",
      id: "Identifier (ID)",
      save: "Save Changes",
      delete: "Delete",
      edit: "Edit",
      cancel: "Cancel",
      restoreConfirm: "Are you sure you want to restore the default list?",
      addActTitle: "Add New Act Type or Category",
      actNameLabel: "Category Name",
      actNamePlaceholder: "Ex: Surgery Plus...",
      cancelLabel: "Cancel",
      addLabel: "Add",
      addSubActTitle: "Add Realized Act",
      subActFor: "For",
      addSubActBtn: "Add Realized Act",
      subActLabel: "Realized act name...",
      subActNamePlaceholder: "Realized act name...",
      priceLabel: "Price",
      manageCategories: "Manage Categories",
      show: "Show",
      hide: "Hide",
      systemAct: "System Act (Cannot be deleted)",
      diseaseTitle: "Pathologies Management",
      diseaseSubtitle: "CUSTOMIZE YOUR MEDICAL ALERTS LIST",
      diseaseLabelFr: "Pathology Name (French)",
      diseaseLabelAr: "Pathology Name (Arabic)",
      diseaseInstructionsLabel: "Instructions / Guidelines (French)",
      diseaseInstructionsLabelAr: "Instructions / Guidelines (Arabic)",
      diseasePlaceholder: "Ex: Diabetes...",
      diseasePlaceholderAr: "Ex: السكري...",
      diseaseInstructionsPlaceholder: "Write clinical guidelines or treatment precautions in French here...",
      diseaseInstructionsPlaceholderAr: "Write clinical guidelines or treatment precautions in Arabic here...",
      actNameLabelAr: "Category Name (Arabic)",
      actNamePlaceholderAr: "Ex: Orthodontics (Arabic)...",
      customizeSuggestions: "PERSONALIZE SUGGESTIONS",
      add: "Add",
      actCategories: "Treatments & Categories"
    },
    waitingRoomTable: {
      waitingRoom: "Waiting Room",
      time: "Time",
      arrivalTime: "Arrival Time",
      confirmAppointment: "Confirm Appt",
      patient: "Patient",
      reason: "Consultation Reason",
      present: "Present",
      appointmentStatus: "Status",
      phone: "Phone",
      patientReminder: "Patient Reminder",
      messageSettings: "Message Settings",
      waitingDuration: "Wait",
      anesthesia: "Anesthesia",
      status: "Status",
      action: "Action",
      waitingRoomReport: "Waiting Room Report",
      noPatients: "No patients today",
      todayAppts: "Today's Appts",
      tomorrowAppts: "Tomorrow's Appts",
      today: "Today",
      tomorrow: "Tomorrow",
      confirmed: "Confirmed",
      postponed: "Postponed",
      cancelled: "Cancelled",
      notConfirmedYet: "Not confirmed",
      reset: "Reset",
      years: "y/o",
      man: "Man",
      woman: "Woman",
      underAnesthesia: "Under Anesthesia",
      anesthesiaAction: "Anesthetize",
      notArrivedYet: "Not arrived yet",
      appointmentTime: "Appointment Time",
      lateBy: "Late by: ",
      morningAppAfternoonArrival: "Morning Appt, afternoon arrival",
      onTime: "On time",
      numberNotRegistered: "Number not registered",
      addNumber: "Save number",
      completed: "Completed",
      inTreatment: "In cabinet",
      waiting: "Waiting",
      doctorBusy: "Doctor Busy",
      recall: "Recall",
      called: "Called",
      recalled: "Recalled",
      call: "Call",
      addInfoPlaceholder: "Add quick notes...",
      doctor: "DOCTOR",
      all: "History",
      allDoctors: "All doctors",
      calendar: "Calendar",
      lateByLabel: "Late by",
      phoneVisible: "Phone visible",
      phoneHidden: "Phone hidden",
      callVisible: "Call visible",
      callHidden: "Call hidden",
      showPhoneTooltip: "Show phone number",
      hidePhoneTooltip: "Hide phone number",
      showCallTooltip: "Show Call button and column",
      hideCallTooltip: "Hide Call button and column"
    },
    nurseDashboard: {
      registerPatient: "New Patient",
      newMedicalFile: "New medical record",
      messageToDoctor: "Message to Doctor",
      writeMessagePlaceholder: "Write your message...",
      sendNow: "Send now",
      appointments: "Appointments",
      emergencyCall: "Emergency Call",
      emergencyPlaceholder: "Write the emergency message...",
      sendAlert: "Send Alert",
      selectPatientFirst: "Please select the patient first",
      noPhoneNumber: "No phone number",
      sendWindowOpened: "Send window opened",
      messageSentSuccess: "Message sent successfully"
    },
    odontogram: {
      title: "Interactive Anatomical Odontogram",
      clinicalMapping: "Clinical Mapping",
      adult: "Adult",
      child: "Child",
      carie: "Caries",
      instrumentFracture: "Fractured Instrument",
      rootDelabre: "Delabré Root",
      guttaOverfill: "Gutta Overfill",
      implant: "Implant",
      onlay: "Onlay",
      inlay: "Inlay",
      inlayCore: "Inlay Core",
      facette: "Veneer",
      apex: "Apex",
      rootFracture: "Fractured Root",
      toothAbsent: "Absent Tooth",
      reset: "Reset",
      back: "Back",
      mesial: "Mesial",
      distal: "Distal",
      milieu: "Middle",
      selectFaces: "Select Faces",
      mesialLabel: "Mesial (M)",
      milieuLabel: "Middle (O)",
      distalLabel: "Distal (D)",
      confirm: "Confirm",
      cancel: "Cancel",
      tooth: "Tooth",
      obturation: "Restoration"
    },
    odf: {
      bilan: "Patient Record",
      cephalo: "Cephalo Analysis",
      ai: "AI Analysis",
      sessions: "Sessions / Follow-up",
      finance: "Finance",
      save: "Save",
      occlusion: "Occlusion Class",
      cephalometry: "Cephalometry (Landmarks)",
      vertical: "Vertical Analysis",
      horizontal: "Horizontal Analysis",
      photoUpload: "Clinical Photos",
      radioUpload: "Radiographies",
      facialExam: "Facial Exam",
      dentalExam: "Dental Exam",
      hygiene: "Hygiene",
      crowding: "DDM (Dento-Maxillary Disharmony)",
      midline: "Midline",
      diastema: "Diastema",
      profile: "Profile",
      symmetry: "Symmetry",
      lips: "Lips",
      nasolabialAngle: "Nasolabial Angle",
      addSession: "Add Session",
      workDone: "Work Done",
      notes: "Notes",
      date: "Date",
      total: "Total Agreement",
      advance: "Initial Contribution",
      remaining: "To Pay",
      addPayment: "Add Payment",
      progress: "Progression",
      compare: "Comparison",
      initial: "Initial",
      latest: "Latest",
      nextAppointment: "Next Appointment",
      nextAppointmentIn: "Next appointment in (days)",
      sessionsCount: "Sessions Count",
      expected: "Expected",
      lateBy: "Late by",
      days: "days",
      faceExam: "Facial Exam (Face)",
      profileExam: "Profile Exam (Profil)",
      planFrancfort: "Frankfort Plane",
      egaliteEtages: "Equality of thirds (Stages)",
      treatmentPlan: "Treatment Plan",
      applianceType: "Appliance Type",
      adjustments: "Appliance Adjustments",
      method: "Payment Method",
      select: "Select...",
      gummySmile: "Gummy Smile",
      lowerThird: "Lower Third",
      others: "Other observations...",
      archShape: "Arch Shape",
      overjet: "Overjet",
      overbite: "Overbite",
      molarRelation: "Molar relation",
      molarRelationDroit: "Right molar relation",
      molarRelationGauche: "Left molar relation",
      canineRelation: "Canine relation",
      canineRelationDroit: "Right canine relation",
      canineRelationGauche: "Left canine relation",
      obsFace: "Observations - Face Exam",
      obsProfil: "Observations - Profile Exam",
      obsRelations: "Observations - Relations & Occlusion",
      obsEspace: "Observations - Space & Crowding",
      obsCliniques: "Clinical observations",
      obsPlaceholder: "Enter your observations or treatment notes here...",
      relationsOcclusionHeader: "RELATIONS & OCCLUSION",
      espaceEncombrementHeader: "SPACE & CROWDING",
      encombrementSup: "Upper arch crowding",
      encombrementInf: "Lower arch crowding",
      courbeSpee: "Curve of Spee",
      otherMalocclusionsLabel: "Malocclusions",
      unknown: "Unknown",
      verticalLabel: "Vertical Analysis",
      none: "None",
      sagittalLabel: "Sagittal Analysis",
      applianceTypeLabel: "Appliance Type",
      medicalNotice: "Medical Notice",
      areYouSure: "Are you sure?",
      yes: "Yes",
      no: "No",
      back: "Back",
      restore: "Restore",
      clickToPlace: "Click to place:",
      plottingModeActive: "Plotting Mode Active",
      startAnalysis: "Start Analysis",
      analysisResults: "Analysis Results",
      manualEntry: "Manual Entry",
      intelligentAnalysis: "AI Orthodontic Analysis",
      intelligentAnalysisDesc: "Automatic generation of clinical diagnosis and therapeutic suggestions based on clinical examination and cephalometry.",
      copied: "Copied!",
      copyAnalysis: "Copy Analysis",
      regenerateAnalysis: "Regenerate Analysis",
      creatingAnalysis: "Generating smart analysis...",
      creatingAnalysisDesc: "Modelling occlusal relationships, facial ratios, skeletal divergence, and custom archwire sequence recommendations...",
      failedAnalysis: "Analysis generation failed",
      retry: "Retry",
      readyToAnalyze: "Ready to analyze orthodontic case",
      readyToAnalyzeDesc: "The artificial intelligence will analyze sagittal and vertical skeletal relations, dental occlusion, tooth-arch discrepancies, and appliance types to formulate custom orthodontic therapeutic guidance.",
      launchIntelligentAnalysis: "Launch AI Analysis",
      finalReport: "Final ODF Clinical Analysis Report",
      modelingBasedOnData: "Modeling based on clinical inputs",
      analyzedData: "Analyzed Clinical Data",
      occlusionClassLabel: "Occlusion Class",
      closeLabel: "Close",
      editSession: "Edit Session",
      addSessionNew: "Add New Session",
      editTodaySessionDetails: "Edit current session details",
      newSessionToday: "New session today",
      update: "Update",
      add: "Add",
      timeline: "Chronology of Interventions",
      nextAppointmentLabel: "Next RDV:",
      today: "Today",
      calendarRdv: "Schedule Appointment",
      sessionLabel: "Session",
      seancePrefix: "S",
      wireChange: "Wire Change",
      elastics: "Elastics Activation",
      bracketBonding: "Bracket Rebonding",
      canineTraction: "Canine Traction",
      hygieneLabel: "Hygiene",
      hygieneGood: "Good",
      hygieneFair: "Fair",
      hygienePoor: "Poor",
      modifyPayment: "Modify Payment",
      saveBtn: "Save",
      cancelBtn: "Cancel",
      editBtn: "Edit",
      deletePayment: "Delete Payment",
      disclaimerText: "The smart analysis is an assistant tool only. The final decision and treatment plan remain full responsibility of the attending orthodontist.",
      selectXrayToAnalyze: "Select an X-ray to start analysis",
      serverError: "Server connection failed",
      analysisError: "An error occurred during analysis",
      confirmDelete: "Confirm delete",
      irreversibleAction: "Irreversible action",
      deleteDossierConfirm: "Are you sure you want to permanently delete this orthodontic record?",
      confirmDeletePayment: "Confirm payment deletion",
      deletePaymentTitle: "Payment deletion",
      deleteVersementConfirm: "Are you sure you want to delete this payment of {amount} DA?",
      globalBoard: "Global Board",
      deleteSessionConfirm: "Are you sure you want to delete this session?",
      agoDays: "-{days}d",
      remainingDays: "{days}d left",
      bref_info: "Quick Info",
      patientOrthoHistory: "Medical, Orthodontic & Dental Patient History",
      motifConsultation: "Reason for Consultation",
      motifPlaceholder: "e.g., Crowding, spacing, protrusion of incisors...",
      medicalHistoryLabel: "Diseases & Conditions",
      medicalHistoryPlaceholder: "e.g., Diabetes, asthma, allergies, heart problems...",
      otherHistory: "Other History",
      otherHistoryPlaceholder: "Specify other habits or observations (thumb sucking, etc.)...",
      orthoHistoryTitle: "Orthodontic History",
      orthoHistoryQuestion: "Has the patient ever worn an orthodontic appliance unsuccessfully?",
      yesPriorFailure: "Yes, prior failure",
      detailsPlaceholder: "(e.g., Removable appliance worn for 1 year)",
      applianceTypeCarried: "Appliance Type Worn",
      selectOrEnterType: "Choose or enter type...",
      specifyAppliancePlaceholder: "Specify the type of appliance...",
      treatmentYear: "Year of Treatment / Duration",
      treatmentYearPlaceholder: "e.g., 2022, 2024, or 3 years ago",
      concernedArch: "Concerned Arch / Jaw",
      archUpper: "Upper",
      archLower: "Lower",
      archBoth: "Both",
      extractedTeethPriorOrtho: "Teeth Extracted for Prior Ortho",
      extractedTeethPriorPlaceholder: "e.g., 14, 24, or none",
      extractedTeethOtherReasons: "Teeth Extracted for Other Reasons (caries, trauma, etc.)",
      extractedTeethOtherPlaceholder: "e.g., 36, 46",
      treatmentResume: "Resume Treatment",
      treatmentResumeQuestion: "Does the patient have a history of interrupted treatment or prior extractions?",
      yesResumeConfrere: "Yes, treatment interrupted at another clinic",
      detailsResumePlaceholder: "(e.g., Interrupted premolar extraction case)",
      extractedTeethPriorOrthoShort: "Teeth Extracted Due to Appliance (Prior Ortho)",
      extractedTeethPriorOrthoShortPlaceholder: "Specify teeth (e.g., 14, 24, 34, 44)",
      plotLandmarks: "Plot Landmarks",
      landmarksRequiredForAnalysis: "Landmarks required for automatic analysis",
      analysisNotes: "Analysis Notes",
      addObservationsHelp: "Enter observations here...",
      therapeuticStrategy: "Therapeutic strategy & organization",
      expectedSessionsLabel: "Expected sessions",
      expectedSessionsPlaceholder: "e.g., 15 sessions",
      quickSuggestions: "Quick Suggestions",
      detailsTreatmentPlan: "Details of the Treatment Plan",
      treatmentPlanPlaceholder: "Enter or select suggestions to structure the patient's therapeutic strategy...",
      totalPaid: "Total Paid",
      paymentAmount: "Payment Amount",
      financialStatus: "Financial Status",
      sessionsProgress: "Sessions Progress",
      currentEvolutionDuration: "Current Evolution Duration",
      wireWearDuration: "Wire Wear Duration",
      patientPhoto: "Patient Photo",
      wireChangeAction: "Wire Change",
      elasticsAction: "Elastics",
      bracketFixAction: "Bracket Fix",
      impactedCanineAction: "Impacted Canine",
      miniscrewAction: "Mini-screw",
      orthoHistoryUnsuccessful: "Unsuccessful prior orthodontics history",
      noPriorOrtho: "The patient has never worn orthodontic appliances before.",
      unspecified: "Unspecified",
      facialType: "Facial Type",
      orthoDiagnostic: "Orthodontic Diagnosis",
      noClinicalPhoto: "No clinical photo",
      noXray: "No X-Ray",
      noClinicalNotes: "No clinical notes recorded in the initial assessment.",
      noExtractionsSpecified: "No tooth extractions have been specified or logged in this orthodontic treatment's follow-up history.",
      noOtherNotes: "No other observations",
      noSessionRecorded: "No session recorded",
      noScrewsNoBracketFix: "No rebonded bracket",
      noSession: "No session",
      noWireRecorded: "No wire recorded",
      noWire: "No wire",
      noPriorOrthoTreatmentInterrupted: "No prior history of interrupted treatment or extractions.",
      concernedArchLabel: "Concerned Arch",
      treatmentDurationLabel: "Year of Treatment / Duration",
      teethExtractedPriorLabel: "Teeth Extracted for Prior Appliance",
      teethExtractedOtherLabel: "Teeth Extracted for Other Reasons",
      addPhotosInstruction: "Click the (+) button above to add up to 8 clinical photos",
      addRadiosInstruction: "Click the (+) button above to upload panoramic or cephalometric radiographic files",
      initialClinicalNotes: "Initial Clinical Notes",
      generalDossierNotes: "General Dossier Notes",
      noMedicalHistory: "No medical history reported",
      anamneseBack: "Medical History & Background",
      anamneseSub: "History tracking and consultation motive",
      archUpperFull: "Upper (Maxillary)",
      archLowerFull: "Lower (Mandibular)",
      archBothFull: "Both (Bi-maxillary)",
      wireDays: "{days} days of wear",
      placedOn: "Placed on: {date}",
      subjectToReplacement: "Subject to regular replacement",
      checkWireChangeInstruction: "Check 'Wire Change' during session",
      hygieneStatusDesc: "Hygiene status will be listed here at each consultation.",
      rebondedBracketsDesc: "Rebonded brackets entered during sessions will appear here.",
      punctualityDesc: "Punctuality tracking for each session will appear here.",
      noTeethExtracted: "None"
    },
    protheseTotale: {
      bilan: "Prosthetic Bilan",
      suivi: "Steps Follow-up",
      finance: "Financial Follow-up",
      dvo: "DVO (Vertical Dimension)",
      teinte: "Tooth Shade",
      forme: "Tooth Shape",
      observations: "Fitting Observations",
      labInstructions: "Lab Instructions",
      labName: "Lab Name",
      labCost: "Lab Cost",
      totalPatient: "Patient Total",
      advance: "Advance",
      remaining: "Remaining Balance",
      save: "Save",
      title: "Complete Denture Unit",
      medecinResponsable: "Acting Doctor",
      photo: "Photo",
      voirPhoto: "View Photo",
      supprimerPhoto: "Delete Photo",
      modifierPhoto: "Change Photo",
      prixEtape: "Step Price (DA)",
      montantRestant: "Remaining Amount",
      reste: "Remaining",
      modifier: "Edit",
      supprimer: "Delete",
      premierVersement: "Downpayment (Opening)",
      modifierVersement: "Edit Payment",
      enregistrer: "Save",
      annuler: "Cancel",
      seance: "Session",
      confirmSuppression: "Confirm Deletion",
      confirmSuppressionLabel: "Are you sure you want to delete this item?",
      modifierSeance: "Edit Session",
      date: "Date",
      titreEtape: "Step Title",
      prix: "Price (DA)",
      notes: "Notes",
      saveChanges: "Save Changes",
      newStep: "New Step",
      stepTitlePlaceholder: "Step title (e.g. Secondary Impression)",
      selectPredefined: "Select predefined steps",
      confirmPayment: "Confirm Payment",
      observationsPlaceholder: "Fitting and treatment observations...",
      labInstructionsPlaceholder: "Instructions for the lab...",
      saveBilan: "Save Diagnosis",
      photosSection: "DIAGNOSTIC & FITTING PHOTOS",
      imageCount: "{count} photo(s) uploaded",
      chooseImage: "Choose a Photo",
      deleteImage: "Delete",
      noSteps: "No steps recorded",
      noStepsDesc: "Add clinical steps on the left to feed the timeline.",
      chronology: "Case Chronology",
      financialSummary: "Financial Summary",
      totalPatientDossier: "Total Patient Dossier",
      paymentsReceived: "Payments Received",
      remainingToPay: "Remaining to pay",
      installmentTitle: "Complementary payment",
      installmentSubtitle: "Transaction recorded",
      journalTitle: "Payment Journal",
      journalSubtitle: "Transaction history",
      initialVersement: "Initial Downpayment",
      initialVersementNotes: "Downpayment on file open",
      paymentNotePlaceholder: "Ex: Cash, Card...",
      selectPredefinedSteps: "Select Predefined Steps",
      backBtn: "Back to follow-up",
      clinicalDetails: "CLINICAL & TECHNICAL DETAILS",
      selectTeinte: "Select shade",
      protheseType: "Complete Denture Type",
      labNotesPlaceholder: "Instructions for the Laboratory & Specific Notes...",
      carre: "Carré",
      oval: "Oval",
      triangulaire: "Triangulaire",
      hautType: "Haut",
      basType: "Bas",
      completType: "Complet",
      empreintePrimaire: "Empreinte primaire",
      ajustage: "Ajustage",
      jointPeripherique: "Joint périphérique",
      empreinteSecondaire: "Empreinte secondaire",
      priseOcclusion: "prise d occlusion",
      essayageCire: "Essayage en cire",
      livraison: "Livraison",
      controleAdaptation: "Contrôle d'adaptation & équilibration",
      rebasage: "Rebasage",
      reparation: "reparation",
      predefined: "Predefined",
      cash: "Cash",
      check: "Check",
      otherPayment: "Other",
      contratLabo: "Contract & Lab",
      notesPlaceholder: "Adjustments, observations...",
      moduleActif: "Active Module",
      photosDuCas: "CASE PHOTOS",
      dvoPlaceholder: "e.g., 56 mm",
      labNamePlaceholder: "e.g., El-Amel Dental Lab",
      montantPlaceholder: "Amount (DA)",
      noteLibellePlaceholder: "Note / Label"
    },
    bridge: {
      plan: "Treatment Plan",
      piliers: "Pillar Details",
      gestion: "Case Management",
      suivi: "Steps Follow-up",
      finance: "Financial Follow-up",
      material: "Material Type",
      limitType: "Limit Type",
      articulator: "Articulator",
      teethSelection: "Teeth Selection",
      occlusionNotes: "Final Occlusion Note",
      labName: "Lab Name",
      labCost: "Lab Cost",
      save: "Save",
      modifier: "Edit",
      supprimer: "Delete",
      modifierVersement: "Edit Payment",
      enregistrer: "Save",
      annuler: "Cancel",
      confirmSuppression: "Confirm Deletion",
      confirmSuppressionLabel: "Are you sure you want to delete this step? This action is irreversible.",
      modifierSeance: "Edit Session",
      date: "Date",
      titreEtape: "Step Title",
      prix: "Price (DA)",
      notes: "Notes",
      title: "Bridge / Fixed Unit",
      premium: "Premium Design",
      specialty: "Prosthetic Specialization",
      characteristics: "BRIDGE CHARACTERISTICS",
      instructions: "Left click: Pillar • Right click: Choose role (Pontic...)",
      selectedTeethCount: "{count} tooth/teeth selected",
      diagnosticImages: "DIAGNOSTIC IMAGES",
      panoramicRadio: "Panoramic Radiograph",
      panoramicRadioDesc: "Panoramic or retro-alveolar radiograph",
      initialSituation: "Initial Situation",
      initialSituationDesc: "Intraoral photo before treatment",
      prepLimits: "Size & Limits",
      prepLimitsDesc: "Photo of prepared pillars",
      occlusionTryIn: "Occlusion / Fitting",
      occlusionTryInDesc: "Occlusion report or fitting photo",
      logStep: "Log a Step",
      addTreatmentPhase: "Add treatment phase",
      operationDate: "Operation date",
      clinicalStepLabel: "Clinical Step Label",
      clinicalStepPlaceholder: "Ex: Pillar prep, Precision prep, Fitting...",
      stepPriceOptional: "Step Price (Optional)",
      stepPricePlaceholder: "0 (Leave blank if included in case budget)",
      logClinicalStep: "Record clinical step",
      followUpClinicalSteps: "Clinical Follow-up",
      timelineDesc: "Chronological list and related costs",
      noStepLogged: "No clinical steps recorded",
      timelineEmptyDesc: "Add steps on the left to complete patient history.",
      noExtraFees: "Included / No extra fee",
      totalPatientDossier: "Patient Dossier Total",
      paymentsReceived: "Payments Received",
      contractAndLab: "Contract & Lab Details",
      pricingAndExtRelations: "Global pricing and external relations",
      baseForfait: "Flat Rate Base",
      initial: "Initial",
      labNameLabel: "Laboratory Name",
      labNamePlaceholder: "Ex: Horizon Dental Lab",
      addPayment: "Add a Payment",
      logNewTransaction: "Record a new transaction for this case",
      amountDa: "Amount (DA)",
      notesLabel: "Label / Description",
      notesPlaceholder: "Ex: Complementary payment, Check...",
      paymentsJournal: "Payments Ledger",
      transactionsHistory: "History of logged transactions",
      initialPayment: "Downpayment",
      downpaymentDesc: "Downpayment on file open",
      pilier: "Pillar",
      pontic: "Pontic",
      dent: "tooth",
      remainingToPay: "Remaining to Pay",
      confirmPayment: "Confirm Payment"
    },
    standardTreatment: {
      libelleActe: "Clinical Act Label",
      placeholderCreateChoose: "Create or choose...",
      dateIntervention: "Intervention Date",
      prixSeance: "Session Price (Optional)",
      versementSeance: "Session Payment (If applicable)",
      observationsCliniques: "Observations / Clinical Notes",
      placeholderObservations: "Deep decay, root canal, composite...",
      imagerieClicles: "Imaging & Clichés",
      cliche: "Clinical Photo",
      importer: "Import Photo",
      agrandir: "Enlarge",
      boutonEnregistrement: "Saving...",
      boutonMettreAJour: "Update Session",
      boutonEnregistrer: "Save Session",
      boutonAnnuler: "Cancel",
      choixActe: "Choose Clinical Act",
      chronologie: "Intervention Chronology",
      selectionnerActePreremplir: "Select a predefined clinical act to autofill the form on the left:",
      aucuneSeance: "No session recorded",
      aucuneSeanceDesc: "Use the form on the left to record treatment sessions for this patient, or select a predefined act from the suggestions above.",
      seance: "Session:",
      regle: "Paid:",
      budgetTotal: "Total Budget",
      totalPaie: "Total Paid",
      restant: "Remaining Balance",
      traitementTermine: "Treatment completed",
      traitementEnCours: "Treatment in progress",
      consignerSeance: "Record a session",
      modifierSeance: "Edit treatment session",
      saisissezIntervention: "Enter the intervention details.",
      cliquezFormulaire: "Click to open the form.",
      supprimer: "Remove",
      actePredefini: "Predefined Clinical Acts",
      suiviFicheClinique: "Clinical Chart"
    },
    financial: {
      portfolio: "Portfolio",
      totalActs: "total",
      paid: "paye",
      ongoingTreatments: "rest treatment non terminé",
      finishedSessionDebt: "Rest treatment completed",
      toRecover: "TO RECOUP",
      globalVersement: "Portfolio / Global Versement",
      addPayment: "Add Payment",
      amount: "Amount",
      remaining: "Remaining",
      amountExceeds: "The amount exceeds the remaining. If you increased the price, please modify the global budget.",
      use: "Use",
      paymentMethod: "Payment Method",
      cash: "Cash",
      card: "Card",
      check: "Check",
      confirming: "Confirming...",
      confirmPayment: "Confirm Payment"
    },
    calendar: {
      title: "Medical Agenda",
      settings: "Settings",
      firstDay: "First Day of Week",
      holidays: "Holidays",
      fullDay: "Full Day",
      halfDay: "Half Day",
      none: "None",
      saturday: "Saturday",
      sunday: "Sunday",
      monday: "Monday",
      search: "Search patient...",
      day: "Day",
      week: "Week",
      month: "Month",
      add: "New Appointment",
      patient: "Patient",
      time: "Time",
      date: "Date",
      reason: "Reason",
      save: "Save",
      cancel: "Cancel",
      selectPatient: "Select Patient",
      startHour: "Start Hour",
      endHour: "End Hour",
      eventLayout: "Event Layout",
      overlap: "Overlap",
      sideBySide: "Side by Side",
      scrollMode: "View Mode",
      scroll: "Scrollable",
      full: "Show All",
      motifs: ["Consultation", "Extraction", "Scaling", "Treatment", "Prosthesis", "ODF", "X-Ray", "Urgency", "Filling"],
      chooseDuration: "Choose duration",
      chooseDoctor: "Choose doctor",
      chooseTime: "Choose time",
      choosePeriod: "Choose period",
      noReason: "No reason",
      periodAndDate: "Period & Date",
      clickToChoosePeriod: "Click to choose preferred period",
      motifPlaceholder: "Reason for visit...",
      timeNotSelected: "Time not selected",
      doctorLabel: "Treating doctor ?",
      cancelApp: "Cancel Appointment",
      cancelAppConfirm: "Cancel appointment for {name}?",
      deleteApp: "Delete Appointment",
      deleteAppConfirm: "Permanently delete appointment for {name}?",
      existingAppWarning: "Warning: Existing Appointment",
      existingAppWarningMsg: "There is already an appointment scheduled at this time. Do you want to continue?",
      oneHour: "1 hour",
      twoHours: "2 hours",
      patientAlreadyHasApp: "Patient {name} already has an appointment on this day ({time}). You cannot add another one.",
      bookingFor: "Booking for",
      treatmentDuration: "Treatment duration",
      minuteShort: "min",
      prochainRdv: "Next Appt",
      prochainRdvPlanned: "Scheduled next appts ({count})",
      selectAll: "Select all",
      deselectAll: "Deselect all",
      morning: "Morning",
      evening: "Evening",
      fullDaySlot: "Day",
      rdvDuration: "Appointment duration",
      hide: "Hide",
      selectPatientError: "Please select a patient",
      selectDateError: "Please select a date",
      duplicateRdvError: "This patient already has an appointment on this day at this time"
    },
    app: {
      clinicName: "Alyakeen Dental Clinic",
      nurseInterface: "Nurse Interface",
      doctorDashboard: "Doctor Dashboard",
      online: "Online",
      offline: "Offline",
      scanQR: "Scan QR for Mobile",
      registerPatient: "New Patient",
      dailyList: "Today's Patient Register",
      patientsCount: "patients",
      time: "Time",
      patient: "Patient",
      reason: "Reason",
      status: "Status",
      sent: "Sent",
      waiting: "Waiting",
      noPatients: "No patients today",
      fullName: "Full Name",
      ageInput: "Year or Age",
      gender: "Gender",
      man: "Man",
      woman: "Woman",
      reasonLabel: "Reason for Visit",
      historyLabel: "Medical History",
      saveBtn: "Save Patient",
      mandatoryReason: "Please enter visit reason",
      modalSuccess: "Saved successfully!",
      modalInstruction: "Please send the report now.",
      modalSummary: "Patient Summary:",
      modalBtn: "Send via WhatsApp",
      modalNote: "* Closing available only after sending.",
      statsTotal: "Total Patients",
      statsDate: "Today's Date",
      doctorTableTitle: "Daily Treatment Registry",
      refresh: "Refresh",
      genderCol: "Gender",
      historyCol: "Medical History",
      dateCol: "Date",
      years: "years",
      placeholderName: "Ex: John Doe",
      placeholderAge: "Ex: 1995 or 31",
      placeholderReason: "Enter the reason here...",
      placeholderHistory: "Medical notes...",
      address: "Address",
      placeholderAddress: "Ex: Algiers, 123 Street",
      footer: "© 2026 Alyakeen Clinic - Local Management",
      errorFetch: "Failed to load data",
      successSent: "✅ Message successfully sent to doctor",
      alertTitle: "🚨 New Patient Alert",
      alertName: "Name",
      alertAge: "Age",
      alertGender: "Gender",
      alertReason: "Reason",
      alertHistory: "History",
      alertReceived: "Received",
      emergencyCall: "Emergency Call",
      emergencyPlaceholder: "Quick message for the doctor",
      sendAlert: "Alert",
      emergencyTitle: "⚠️ EMERGENCY CALL FROM THE NURSE",
      gotIt: "Got it",
      syncNow: "Sync Now",
      syncing: "Syncing...",
      syncSuccess: "Successfully synced ☁️",
      syncError: "Sync failed ❌",
      cleaning: "Smart cleaning 🧹",
      cleanSuccess: "Old backups cleared",
      accountError: "⚠️ Please log in with Google to secure data",
      activeAccount: "Active Account",
      lastSync: "Last Sync",
      noAccount: "No Google account found",
      waitingRoom: "Waiting Room",
      appointments: "Future Appointments",
      arrivalTime: "Arrival Time",
      waitingDuration: "Wait Duration",
      all: "All",
      onlyAppointments: "Appointments Only",
      waitingOrder: "Order",
      present: "Present",
      notArrived: "Not Arrived",
      markArrived: "Arrived",
      appointmentAlert: "Today's Appt Alert",
      appointmentTimeIs: "Appointment time is:",
      remainingTime: "Remaining time:",
      lateBy: "Late by:",
      earlyBy: "Early by:",
      minutes: "minutes",
      hours: "hours",
      dayShorthand: "d",
      hourShorthand: "h",
      logout: "Logout",
      changeUser: "Change User",
      transferToWaiting: "Transfer to Waiting Room",
      takeAppointment: "Book Appointment",
      today: "Today",
      anotherDay: "Another Day",
      openFile: "Open",
      salleAttente: "Waiting Room",
      rdv: "Appointments",
      confirmAppointment: "Confirm Appt",
      appointmentStatus: "Appt Status",
      phone: "Phone",
      patientReminder: "Patient Reminder",
      messageSettings: "Message Settings",
      anesthesia: "Anesthesia",
      action: "Action",
      waitingRoomReport: "Waiting Room Report",
      patientsInWaiting: "patients in waiting",
      method: "Method",
      sending: "Sending...",
      doctorNumber: "Doctor Number",
      numberNotRegistered: "Number not registered",
      save: "Save",
      confirmed: "Confirmed",
      postponed: "Postponed",
      cancelled: "Cancelled",
      notConfirmedYet: "Not confirmed yet",
      reset: "Reset",
      underAnesthesia: "Under Anesthesia",
      notArrivedYet: "Not arrived yet",
      appointmentTime: "Appt Time",
      onTime: "On time",
      morningAppAfternoonArrival: "Morning appt, afternoon arrival",
      smartSearch: "Smart Search",
      existingPatients: "Existing Patients",
      selectToImport: "Select to import",
      diseases: "Diseases / Medical History",
      medication: "Medications",
      registrationDate: "Registration Date",
      generalInformation: "General information",
      firstVisit: "1st visit",
      lastVisit: "Last visit",
      medicalAlert: "Medical alert",
      doctorNotesTitle: "Doctor's Notes",
      doctorNotesSubtitle: "Free space & quick memo",
      doctorNotesPlaceholder: "Write your notes here...",
      doctorNotesSave: "Save Note",
      doctorNotesSaved: "Saved !",
      doctorNotesNote: "These notes are saved in the patient file",
      confirmTitle: "Confirmation",
      waitConfirmQuestion: "Do you want to send the patient to the waiting room?",
      yesConfirm: "Yes, confirm",
      alreadyInWaiting: "The patient is already in the waiting room",
      nurseCallTitle: "Nurse call",
      writeIntercomPlaceholder: "Write message to nurse...",
      sendCallBtn: "Send call",
      printCenterTitle: "Print Center",
      printCatClinical: "Clinical & Imaging",
      printCatReport: "Letters & Reports",
      printCatAbsence: "Absence & Rest",
      printOptionPrescription: "Prescription",
      printOptionReferral: "Referral Letter",
      printOptionReport: "Report / Certificate",
      printOptionAbsence: "Absence Justification",
      printOptionXray: "X-Ray Request",
      editInfoTitle: "Edit Information",
      saveChangesBtn: "Save Changes",
      writeInfoPlaceholder: "Write information here...",
      noInformation: "No information",
      medicalHistoryTitle: "Medical History",
      medicalHistoryPlaceholder: "Choose alerts or write here...",
      medicalHistoryComma: "Medical History (comma separated)",
      currentMedication: "Current Medication",
      noMedicalHistory: "No medical history registered",
      appointmentsTitle: "Appointments",
      noAppointments: "No appointments",
      appointmentConfirmed: "Confirmed",
      appointmentDefaultReason: "Consultation",
      treatmentDossierGeneral: "Treatment Record: General Care",
      treatmentDossierTooth: "Treatment Record: Tooth {tooth}",
      responsibleDoctor: "Responsible Doctor",
      quit: "Quit",
      photosAndImaging: "Photos & Imaging",
      intercomCall: "Intercom Call",
      editInformation: "Edit Patient Info",
      flipCard: "Flip Card",
      backOfDossier: "Back of Dossier",
      fullNameField: "Full Name",
      firstNameField: "First Name",
      lastNameField: "Last Name",
      ageField: "Age",
      genderField: "Gender",
      manLabel: "Male",
      womanLabel: "Female",
      phoneField: "Phone",
      addressField: "Address",
      birthDateField: "Birth Date",
      yesterday: "Yesterday",
      agoDays: "{days} days ago",
      galleryTitle: "Medical Gallery & Imaging",
      gallerySubTitle: "Manage clinical photos and xways of {name}",
      takePhoto: "Take a Photo",
      importFile: "Import File",
      allPhotos: "All",
      clinicalPhotos: "Clinical Photos",
      xrays: "X-Rays",
      beforeLabel: "Before",
      afterLabel: "After",
      xrayLabel: "X-Ray",
      clinicalLabel: "Clinical",
      atHourLabel: "at",
      noImagesFound: "No images found",
      noImagesSub: "Import or take a photo to start",
      cameraNotSupported: "Camera is not supported on this browser or requires a secure connection (HTTPS).",
      cameraAccessDenied: "Access to camera denied. Please check your browser permissions.",
      processingCamera: "Camera is initializing, please try again.",
      captureFail: "Failed to capture image.",
      confirmDeletePhoto: "Are you sure you want to delete this photo?",
      setAsProfile: "Set as profile picture",
      profileActive: "Active profile photo",
      deletePhotoTitle: "Delete Photo",
      profileBadge: "Profile",
      selectPatientAntecedents: "Select the patient's medical history",
      diseaseDiabetes: "Diabetes",
      diseaseHypertension: "Hypertension",
      diseaseHeartDisease: "Heart Disease",
      diseaseAsthma: "Asthma",
      diseaseHepatitis: "Hepatitis",
      diseaseHemophilia: "Hemophilia",
      diseasePregnancy: "Pregnancy",
      diseaseAllergy: "Allergy",
      diseaseGastritis: "Gastritis",
      diseaseEpilepsy: "Epilepsy",
      diseaseThyroid: "Thyroid",
      diseaseAnemia: "Anemia",
      diseaseKidney: "Kidney Failure"
    },
    acts: {
      omnipratique: "General Dentistry",
      chirurgie: "Oral Surgery",
      parodontologie: "Periodontics",
      implantologie: "Implantology",
      orthodontie: "Orthodontics",
      prothese: "Prosthodontics",
      esthetique: "Aesthetic Dentistry",
      radiologie: "Dental Radiology",
      soin_dentaire: "Dental Care",
      eclaircissement: "Teeth Whitening"
    },
    sharedUi: {
      months: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
      monthsShort: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
      weekdays: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
      weekdaysShort: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
      year: "Year",
      chooseYear: "Choose a year",
      currentMonthBadge: "Current",
      indicator: "Indicator",
      total: "Total",
      today: "Today",
      tomorrow: "Tomorrow",
      otherDates: "Other dates",
      close: "Close",
      cancel: "Cancel",
      save: "Save",
      add: "Add",
      edit: "Edit",
      delete: "Delete",
      actions: "Actions",
      powerMenu: {
        logout: "Log out",
        quit: "Quit program",
        tooltip: "Log out / Quit program"
      },
      audio: {
        quran: "Quran",
        radio: "Radio",
        close: "Close",
        playing: "playing"
      },
      home: {
        appSubtitle: "Dental clinic management software",
        attendingDoctor: "Attending doctor",
        principalPractitioner: "Lead practitioner",
        waitingRoom: "Waiting Room",
        openWaitingRoom: "Open waiting room",
        statistics: "Statistics",
        statsTitle: "Patients count and revenue",
        agenda: "Agenda",
        openAgenda: "Open agenda",
        openReminders: "Open reminders",
        noReminder: "No reminders",
        pendingSuffix: "pending",
        newPatient: "New patient",
        addNewPatient: "Add a new patient",
        allPatients: "All patients",
        viewAllPatients: "View all patients",
        charges: "Expenses",
        chargesSub: "Clinic overhead",
        consumables: "Consumables",
        consumablesSub: "Dental stock",
        settings: "Settings",
        intercom: "Intercom",
        openIntercom: "Open intercom",
        intercomCalling: "Calling • Click to hang up",
        intercomConnected: "Intercom connected • Hang up"
      },
      statistics: {
        revenue: "Revenue",
        patientsCount: "Patients count",
        newPatients: "New patients",
        consumables: "Consumables",
        charges: "Expenses",
        netAmount: "Net amount",
        patientSingular: "patient",
        patientPlural: "patients",
        newSingular: "new",
        newPlural: "new",
        dayDetails: "Day details",
        totalCollected: "Total collected",
        totalPatients: "Total patients",
        newRegistered: "Newly registered",
        payments: "Payments",
        noPayments: "No payments recorded on this date.",
        dossiersAndAppts: "Files & Appointments for the day",
        newDossierCreated: "New file created",
        apptAt: "Appt at",
        consumablesPurchased: "Consumables purchased",
        quantity: "Quantity:",
        supplier: "Supplier:"
      },
      waitingRoomKpi: {
        ariaLabel: "Daily revenue",
        dailyRevenue: "Today's Revenue",
        dayRevenue: "Day Revenue",
        collectedToday: "Amount collected today",
        collectedDay: "Amount collected this day",
        remainingToPay: "Balance due",
        remainingSub: "Remaining balance to collect",
        noRemaining: "No balance due",
        totalOfDay: "Day Total",
        totalBilledActs: "Total billed treatments",
        totalActsPrefix: "Total acts",
        net: "Net",
        netShortRevenue: "Rev",
        netShortConsu: "Cons",
        netShortCharges: "Exp",
        treatmentPerformed: "TREATMENT",
        noPatientsThatDay: "No patients on that day",
        noPatientsThatDayDesc: "No patient registered, seen or treated on this date.",
        returnToToday: "Return to today",
        nextDay: "Next day"
      },
      allPatients: {
        performedAct: "Treatment",
        nextAppointment: "Next Appt",
        prothese: "Prosthetics",
        odf: "Orthodontics",
        filterAll: "All",
        filterToday: "Today",
        filterTomorrow: "Tomorrow",
        filterWeek: "This week",
        filterMonth: "This month",
        filterCustomMonth: "Specific month",
        filterYear: "Full year",
        filterLateAppt: "Overdue Appt"
      },
      charges: {
        summaryTitle: "Expenses Summary",
        perDay: "Expenses per day",
        perMonth: "Expenses per month",
        perYear: "Expenses per year",
        annual: "Annual",
        perYearShort: "yr",
        annualAmount: "Annual amount",
        rent: "Rent",
        taxes: "Taxes",
        casnos: "CASNOS",
        nurse: "Assistant",
        nurseInsurance: "Assistant insurance",
        waste: "Medical waste",
        electricityWater: "Electricity & Water",
        telecom: "Telecom",
        addAssistant: "Add an assistant",
        removeAssistant: "Remove assistant",
        quarterPrefix: "Q"
      },
      consumables: {
        newPurchase: "New purchase",
        purchaseSingular: "purchase",
        purchasePlural: "purchases",
        monthTotal: "Month total:"
      },
      reminders: {
        reminderSingular: "reminder",
        reminderPlural: "reminders",
        pending: "pending",
        doneSingular: "done",
        donePlural: "done",
        done: "Done",
        snoozed: "Snoozed",
        testSound: "Test sound",
        newReminder: "New reminder",
        editReminder: "Edit reminder",
        monthSummary: "Month summary:",
        emptyYear: "No reminders recorded in",
        emptyYearSub: "Add a reminder by clicking \"New reminder\".",
        colDate: "Date",
        colTime: "Time",
        colTitle: "Reminder subject",
        colStatus: "Status",
        colActions: "Actions",
        inPrefix: "In",
        minuteShort: "min",
        hourShort: "h",
        daySingular: "day",
        dayPlural: "days",
        fieldTitle: "Reminder subject",
        fieldTitlePlaceholder: "Ex: Call the lab, order gloves...",
        fieldDate: "Date",
        fieldTime: "Time",
        fieldNotes: "Details / Note (optional)",
        fieldNotesPlaceholder: "Additional information...",
        addReminderBtn: "Add reminder",
        saveChangesBtn: "Save changes",
        confirmDeleteTitle: "Confirm deletion",
        confirmDeleteMsg: "Are you sure you want to delete this reminder:",
        alertBadge: "Scheduled reminder",
        alertDue: "It's time for your reminder",
        snooze5: "Remind in 5 min",
        snooze15: "Remind in 15 min",
        dismiss: "Got it / Done",
        soundActive: "Sound active",
        soundMuted: "Sound muted",
        queueMore: "pending",
        testExampleTitle: "Example: Call the lab",
        testExampleNotes: "Preview of scheduled reminder notification."
      }
    }
  }
};

/**
 * Returns the dictionary corresponding to the requested language.
 * Defaults to French ('fr') if the language is not found.
 */
const translationCurrencyCache = new Map<string, TranslationSchema>();

function applyCurrencyToDict<T>(node: T, symbol: string): T {
  if (typeof node === 'string') {
    if (!/\bDA\b|دج/.test(node)) return node;
    return node.replace(/\bDA\b|دج/g, symbol) as unknown as T;
  }
  if (Array.isArray(node)) {
    return node.map((item) => applyCurrencyToDict(item, symbol)) as unknown as T;
  }
  if (node && typeof node === 'object') {
    let changed = false;
    const out: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(node as Record<string, unknown>)) {
      const next = key === 'currency' && typeof value === 'string'
        ? symbol
        : applyCurrencyToDict(value, symbol);
      if (next !== value) changed = true;
      out[key] = next;
    }
    return (changed ? out : node) as T;
  }
  return node;
}

export function getTranslation(lang: Language = 'fr'): TranslationSchema {
  const base = dictionaries[lang] || dictionaries['fr'];
  const code = getStoredCurrencyCode();
  if (!code || code === DEFAULT_CURRENCY_CODE) {
    return base;
  }
  const symbol = getCurrencySymbol(code, lang);
  const cacheKey = `${lang}:${code}:${symbol}`;
  const cached = translationCurrencyCache.get(cacheKey);
  if (cached) return cached;
  const transformed = applyCurrencyToDict(base, symbol);
  translationCurrencyCache.set(cacheKey, transformed);
  return transformed;
}

export function getActName(act: any, lang: Language): string {
  if (!act) return "";
  const idKey = act.id;
  const trans = getTranslation(lang);
  if (trans && trans.acts && (trans.acts as any)[idKey]) {
    return (trans.acts as any)[idKey];
  }
  // Fallbacks:
  if (lang === "ar") return act.ar || act.fr;
  if (lang === "en") return act.en || act.fr;
  return act.fr;
}

export function getDiseaseName(disease: any, lang: Language): string {
  if (!disease) return "";
  
  if (lang === "ar" && disease.ar && disease.ar.trim() !== "") {
    return disease.ar;
  }
  if (lang === "en" && disease.en && disease.en.trim() !== "") {
    return disease.en;
  }
  if (disease.fr && disease.fr.trim() !== "") {
    return disease.fr;
  }
  
  const idKey = disease.id;
  const trans = getTranslation(lang);
  const t = trans.app;
  if (idKey === 'diabetes') return t.diseaseDiabetes;
  if (idKey === 'hypertension') return t.diseaseHypertension;
  if (idKey === 'heart_disease') return t.diseaseHeartDisease;
  if (idKey === 'asthma') return t.diseaseAsthma;
  if (idKey === 'hepatitis') return t.diseaseHepatitis;
  if (idKey === 'hemophilia') return t.diseaseHemophilia;
  if (idKey === 'pregnancy') return t.diseasePregnancy;
  if (idKey === 'allergy') return t.diseaseAllergy;
  if (idKey === 'gastritis') return t.diseaseGastritis;
  if (idKey === 'epilepsy') return t.diseaseEpilepsy;
  if (idKey === 'thyroid') return t.diseaseThyroid;
  if (idKey === 'anemia') return t.diseaseAnemia;
  if (idKey === 'kidney') return t.diseaseKidney;
  
  if (lang === "ar") return disease.ar || disease.fr;
  if (lang === "en") return disease.en || disease.fr;
  return disease.fr;
}

export function getDiseaseInstructions(disease: any, lang: Language): string {
  if (!disease) return "";
  
  if (lang === "ar" && disease.conduiteAr && disease.conduiteAr.trim() !== "") {
    return disease.conduiteAr;
  }
  if (lang === "en" && disease.conduiteEn && disease.conduiteEn.trim() !== "") {
    return disease.conduiteEn;
  }
  if (disease.conduite && disease.conduite.trim() !== "") {
    return disease.conduite;
  }
  
  const idKey = disease.id;
  const instructions: Record<string, Record<Language, string>> = {
    diabetes: {
      fr: "Contrôler la glycémie, éviter les infections, précautions lors des extractions.",
      ar: "مراقبة نسبة السكر في الدم، تجنب الالتهابات، واتخاذ الاحتياطات أثناء خلع الأسنان.",
      en: "Monitor blood glucose levels, prevent infections, take extra precautions during extractions."
    },
    hypertension: {
      fr: "Monitorage de la tension, limiter le stress, éviter l'adrénaline si nécessaire.",
      ar: "مراقبة ضغط الدم، الحد من التوتر، وتجنب الأدرينالين إذا لزم الأمر.",
      en: "Monitor blood pressure, limit stress, avoid epinephrine if medically necessary."
    },
    heart_disease: {
      fr: "Antibioprophylaxie si risque d'endocardite, consulter le cardiologue.",
      ar: "المضادات الحيوية الوقائية في حال خطر التهاب شغاف القلب، واستشارة طبيب القلب.",
      en: "Infectious endocarditis prophylaxis if indicated, consult cardiologist."
    },
    asthma: {
      fr: "Avoir l'inhalateur à portée, éviter les allergènes.",
      ar: "إبقاء جهاز الاستنشاق في المتناول، وتجنب المسببات للحساسية.",
      en: "Ensure inhaler is readily available, avoid triggering allergens."
    },
    hepatitis: {
      fr: "Précautions d'hygiène strictes, bilan d'hémostase si nécessaire.",
      ar: "احتياطات نظافة صارمة، واختبار تخثر الدم إذا لزم الأمر.",
      en: "Strict hygiene precautions, haemostasis check if indicated."
    },
    hemophilia: {
      fr: "Risque hémorragique important, contacter l'hématologue avant tout acte invasif.",
      ar: "خطر نزيف كبير، الاتصال بأخصائي أمراض الدم قبل أي إجراء جراحي.",
      en: "Significant bleeding risk, contact general hematologist before any invasive procedure."
    },
    pregnancy: {
      fr: "Éviter les radios au 1er trimestre, position semi-assise, limiter les médicaments.",
      ar: "تجنب الأشعة في الثلث الأول، اعتماد وضعية نصف جلوس، والحد من الأدوية.",
      en: "Avoid radiography in first trimester, semi-seated position, minimize pharmacological agents."
    },
    allergy: {
      fr: "Identifier l'allergène, éviter les matériaux déclencheurs (latex, etc).",
      ar: "تحديد مسبب الحساسية، وتجنب المواد المحفزة (مثل اللاتكس، إلخ).",
      en: "Identify allergen, avoid triggering materials (latex, etc.)."
    },
    gastritis: {
      fr: "Éviter les AINS, prescrire des antalgiques doux.",
      ar: "تجنب مضادات الالتهاب غير الستيروئيدية، ووصف مسكنات خفيفة.",
      en: "Avoid NSAIDs, prescribe gentle non-irritating analgesics."
    },
    epilepsy: {
      fr: "S'informer sur la fréquence des crises, éviter les lumières fortes.",
      ar: "الاستفسار عن تواتر النوبات، وتجنب الإضاءة القوية.",
      en: "Enquire about seizure frequency, avoid bright flashing lights."
    },
    thyroid: {
      fr: "Surveiller les signes d'hyper ou hypothyroïdie.",
      ar: "مراقبة علامات فرط أو قصور الغدة الدرقية.",
      en: "Monitor clinical signs of hyperthyroidism or hypothyroidism."
    },
    anemia: {
      fr: "Vérifier la cicatrisation, précautions lors des anesthésies.",
      ar: "التحقق من التئام الجروح، واتخاذ الاحتياطات أثناء التخدير.",
      en: "Assess wound healing, take extra safety precautions during local anesthesia."
    },
    kidney: {
      fr: "Adapter la posologie des médicaments, éviter la toxicité rénale.",
      ar: "تعديل جرعة الأدوية وتجنب السمية الكلوية.",
      en: "Adjust pharmacological dosing, strictly avoid renal-toxic agents."
    }
  };

  if (instructions[idKey]) {
    return instructions[idKey][lang] || instructions[idKey]['fr'];
  }

  if (lang === "ar") return disease.conduiteAr || disease.conduite;
  if (lang === "en") return disease.conduiteEn || disease.conduite;
  return disease.conduite;
}

export const CLINICAL_ACT_TRANSLATIONS: Record<string, { ar: string; en: string }> = {
  "Ouverture de chambre pulpaire (Urgence)": {
    ar: "فتح حجرة اللب (طوارئ)",
    en: "Pulp chamber opening (Emergency)",
  },
  "Pansement calmant (Eugénate / IRM)": {
    ar: "ضمادة مهدئة (أوجينات / IRM)",
    en: "Sedative dressing (Eugenol / IRM)",
  },
  "Drainage d'abcès / Incision": {
    ar: "تصريف الخراج / شق جراحي",
    en: "Abscess drainage / Incision",
  },
  "Traitement d'alvéolite": {
    ar: "علاج التهاب السنخ",
    en: "Dry socket treatment",
  },
  "Extraction d'urgence": {
    ar: "قلع استعجالي",
    en: "Emergency extraction",
  },
  "Recellement / Dépose provisoire": {
    ar: "إعادة تثبيت / نزع مؤقت",
    en: "Recementation / Temporary removal",
  },
  "Suture / Hémostase d'urgence": {
    ar: "خياطة / إيقاف النزيف الاستعجالي",
    en: "Emergency suture / Hemostasis",
  },
  "Soulagement douleur aiguë / Prescription": {
    ar: "تخفيف الألم الحاد / وصفة طبية",
    en: "Acute pain relief / Prescription",
  },
  "Consultation / Bilan dentaire": {
    ar: "استشارة / فحص شامل للأسنان",
    en: "Dental consultation / Check-up",
  },
  "Visite de contrôle": {
    ar: "زيارة مراقبة",
    en: "Follow-up visit",
  },
  "Contrôle post-opératoire": {
    ar: "مراقبة ما بعد الجراحة",
    en: "Post-operative check-up",
  },
  "Devis / Plan de traitement": {
    ar: "تقدير التكلفة / خطة العلاج",
    en: "Treatment plan / Quote",
  },
  "Lecture radiographique / Avis": {
    ar: "قراءة الأشعة / رأي طبي",
    en: "Radiograph reading / Opinion",
  },
  "Certificat / Orientation médicale": {
    ar: "شهادة / توجيه طبي",
    en: "Medical certificate / Referral",
  },
  "Pulpotec": {
    ar: "علاج اللب (Pulpotec)",
    en: "Pulpotec",
  },
  "Alésage des canaux": {
    ar: "توسيع وتحضير القنوات",
    en: "Root canal shaping",
  },
  "Obturation canalaire": {
    ar: "حشو القنوات الجذرية",
    en: "Root canal obturation",
  },
  "Coiffage pulpaire direct": {
    ar: "تغطية اللب المباشرة",
    en: "Direct pulp capping",
  },
  "Coiffage pulpaire indirect": {
    ar: "تغطية اللب غير المباشرة",
    en: "Indirect pulp capping",
  },
  "Obturation composite": {
    ar: "حشو تجميلي (كمبوزيت)",
    en: "Composite filling",
  },
  "Obturation amalgame": {
    ar: "حشو معدني (أملغم)",
    en: "Amalgam filling",
  },
  "Cavité d'accès": {
    ar: "فتح حجرة اللب",
    en: "Access cavity",
  },
  "Pansement": {
    ar: "ضمادة مؤقتة",
    en: "Temporary dressing",
  },
  "Calmant": {
    ar: "مهدئ للألم",
    en: "Sedative dressing",
  },
  "Laisser la dent ouverte": {
    ar: "ترك السن مفتوحة",
    en: "Leave tooth open",
  },
  "Cavité d'accès + Pansement": {
    ar: "فتح حجرة اللب + ضمادة",
    en: "Access cavity + Dressing",
  },
  "Curetage + Pansement": {
    ar: "تجريف + ضمادة",
    en: "Curettage + Dressing",
  },
  "Curetage + calmant": {
    ar: "تجريف + مهدئ للألم",
    en: "Curettage + Sedative dressing",
  },
  "Extraction simple": {
    ar: "قلع بسيط",
    en: "Simple extraction",
  },
  "Extraction chirurgicale": {
    ar: "قلع جراحي",
    en: "Surgical extraction",
  },
  "Détartrage et polissage": {
    ar: "تنظيف الأسنان وإزالة الجير والتلميع",
    en: "Scaling and polishing",
  },
  "Surfaçage radiculaire": {
    ar: "كشط وتنعيم الجذور",
    en: "Root planing",
  },
  "Curetage parodontal": {
    ar: "تجريف لثوي",
    en: "Periodontal curettage",
  },
  "Gingivectomie": {
    ar: "استئصال اللثة",
    en: "Gingivectomy",
  },
  "Traitement de poche parodontale": {
    ar: "علاج الجيب اللثوي",
    en: "Periodontal pocket treatment",
  },
  "Irrigation sous-gingivale": {
    ar: "غسل وتطهير تحت اللثة",
    en: "Subgingival irrigation",
  },
  "Attelle de contention parodontale": {
    ar: "جبيرة تثبيت الأسنان",
    en: "Periodontal splint",
  },
  "Élongation coronaire": {
    ar: "إطالة التاج السريري",
    en: "Crown lengthening",
  },
  "Greffe gingivale": {
    ar: "زراعة / ترقيع اللثة",
    en: "Gingival graft",
  },
  "Maintenance parodontale": {
    ar: "متابعة وصيانة اللثة",
    en: "Periodontal maintenance",
  },
  "Couronne céramo-métallique": {
    ar: "تاج خزفي معدني",
    en: "PFM crown",
  },
  "Couronne zircone": {
    ar: "تاج زيركون",
    en: "Zirconia crown",
  },
  "Couronne E-max": {
    ar: "تاج E-max",
    en: "E-max crown",
  },
  "Bridge dentaire": {
    ar: "جسر أسنان",
    en: "Dental bridge",
  },
  "Prothèse amovible partielle (PAP)": {
    ar: "طقم أسنان جزئي متحرك",
    en: "Removable partial denture",
  },
  "Prothèse amovible complète (PAC)": {
    ar: "طقم أسنان كامل متحرك",
    en: "Complete denture",
  },
  "Prothèse adjointe sur stellite": {
    ar: "طقم معدني متحرك (ستيليت)",
    en: "Cast partial denture",
  },
  "Inlay-core / Faux moignon": {
    ar: "دعامة جذرية (Inlay-core)",
    en: "Post and core",
  },
  "Prothèse provisoire": {
    ar: "تركيب مؤقت",
    en: "Temporary prosthesis",
  },
  "Réparation / Rebasage de prothèse": {
    ar: "إصلاح / تبطين طقم الأسنان",
    en: "Denture repair / relining",
  },
  "Bilan orthodontique (ODF)": {
    ar: "تقييم تقويم الأسنان",
    en: "Orthodontic assessment",
  },
  "Appareil multi-attaches (ODF)": {
    ar: "جهاز تقويم ثابت",
    en: "Fixed braces",
  },
  "Appareil amovible (ODF)": {
    ar: "جهاز تقويم متحرك",
    en: "Removable orthodontic appliance",
  },
  "Aligneurs transparents": {
    ar: "قوالب التقويم الشفافة",
    en: "Clear aligners",
  },
  "Activation / Contrôle ODF": {
    ar: "تعديل ومراقبة التقويم",
    en: "Orthodontic activation / check",
  },
  "Contention orthodontique": {
    ar: "مثبت تقويم الأسنان",
    en: "Orthodontic retainer",
  },
  "Disjoncteur / Mainteneur d'espace": {
    ar: "موسع الفك / حافظ المسافة",
    en: "Palatal expander / Space maintainer",
  },
  "Éclaircissement dentaire (Blanchiment)": {
    ar: "تبييض الأسنان",
    en: "Teeth whitening",
  },
  "Facette céramique": {
    ar: "قشرة خزفية (فينير)",
    en: "Ceramic veneer",
  },
  "Facette E-max": {
    ar: "قشرة E-max",
    en: "E-max veneer",
  },
  "Facette composite": {
    ar: "قشرة كمبوزيت",
    en: "Composite veneer",
  },
  "Restauration esthétique antérieure": {
    ar: "ترميم تجميلي للأسنان الأمامية",
    en: "Anterior aesthetic restoration",
  },
  "Bijou dentaire": {
    ar: "جوهرة / زينة الأسنان",
    en: "Tooth gem",
  },
  "Fermeture de diastème": {
    ar: "إغلاق الفراغ بين الأسنان",
    en: "Diastema closure",
  },
  "Obturation définitive": {
    ar: "حشو نهائي",
    en: "Permanent filling",
  },
  "Traitement canalaire": {
    ar: "علاج الجذور",
    en: "Root canal treatment",
  },
  "Traitement endodontique": {
    ar: "علاج الجذور",
    en: "Endodontic treatment",
  },
  "Préparation / Empreinte": {
    ar: "تحضير / أخذ الطبعة",
    en: "Preparation / Impression",
  },
  "Pose de couronne": {
    ar: "تركيب التاج",
    en: "Crown placement",
  },
  "Contrôle": {
    ar: "مراقبة",
    en: "Follow-up",
  },
  "Détartrage": {
    ar: "تنظيف الأسنان",
    en: "Scaling",
  },
  "Extraction": {
    ar: "قلع",
    en: "Extraction",
  },
  "Chirurgie": {
    ar: "جراحة / قلع",
    en: "Surgery",
  },
  "Soin dentaire": {
    ar: "علاج الأسنان",
    en: "Dental care",
  },
  "Parodontologie": {
    ar: "أمراض اللثة",
    en: "Periodontics",
  },
  "Prothèse": {
    ar: "تركيبات الأسنان",
    en: "Prosthodontics",
  },
  "Orthodontie": {
    ar: "تقويم الأسنان",
    en: "Orthodontics",
  },
  "Esthétique": {
    ar: "تجميل الأسنان",
    en: "Aesthetics",
  },
  "Visite": {
    ar: "كشف",
    en: "Visit",
  },
  "Urgence": {
    ar: "طوارئ",
    en: "Emergency",
  },
  "Autre acte général": {
    ar: "إجراء عام آخر",
    en: "Other general procedure",
  },
};

const CLINICAL_ACT_LOWER_INDEX: Record<string, { ar: string; en: string }> = Object.fromEntries(
  Object.entries(CLINICAL_ACT_TRANSLATIONS).map(([k, v]) => [k.trim().toLowerCase(), v])
);

export function getClinicalActLabel(name: string, lang: string = "fr"): string {
  const raw = String(name || "").trim();
  if (!raw || lang === "fr" || (lang !== "ar" && lang !== "en")) return name;
  const direct = CLINICAL_ACT_TRANSLATIONS[raw] || CLINICAL_ACT_LOWER_INDEX[raw.toLowerCase()];
  if (direct) return direct[lang];
  const suffixMatch = raw.match(/^(.+?)\s+(\d{2}(?:\s*[,/-]\s*\d{2})*)$/);
  if (suffixMatch) {
    const baseKey = suffixMatch[1].trim().toLowerCase();
    const matchedBase = CLINICAL_ACT_LOWER_INDEX[baseKey];
    if (matchedBase) {
      return `${matchedBase[lang]} ${suffixMatch[2]}`;
    }
  }
  return name;
}

export const ODF_TERM_TRANSLATIONS: Record<string, { ar: string; en: string }> = {
  "Symétrique": { ar: "متناظر", en: "Symmetrical" },
  "Asymétrique": { ar: "غير متناظر", en: "Asymmetrical" },
  "Des étages égaux": { ar: "أثلاث متساوية", en: "Equal facial thirds" },
  "Étage inf. diminué": { ar: "الثلث السفلي منخفض", en: "Decreased lower third" },
  "Étage inf. augmenté": { ar: "الثلث السفلي مرتفع", en: "Increased lower third" },
  "Égaux": { ar: "متساوية", en: "Equal" },
  "Inégaux": { ar: "غير متساوية", en: "Unequal" },
  "Normal": { ar: "عادي", en: "Normal" },
  "Normale": { ar: "عادية", en: "Normal" },
  "Normales": { ar: "عادية", en: "Normal" },
  "Diminué": { ar: "منخفض", en: "Decreased" },
  "Augmenté": { ar: "مرتفع", en: "Increased" },
  "Absent": { ar: "غائب", en: "Absent" },
  "Modéré": { ar: "متوسط", en: "Moderate" },
  "Sévère": { ar: "شديد", en: "Severe" },
  "Droit": { ar: "مستقيم", en: "Straight" },
  "Convexe": { ar: "محدب", en: "Convex" },
  "Concave": { ar: "مقعر", en: "Concave" },
  "Incliné": { ar: "مائل", en: "Inclined" },
  "Ouvert": { ar: "مفتوح", en: "Open" },
  "Fermé": { ar: "مغلق", en: "Closed" },
  "Compétentes": { ar: "مطبقة (طبيعية)", en: "Competent" },
  "Incompétentes": { ar: "غير مطبقة", en: "Incompetent" },
  "Centrée": { ar: "متمركزة", en: "Centered" },
  "À droite": { ar: "نحو اليمين", en: "To the right" },
  "À gauche": { ar: "نحو اليسار", en: "To the left" },
  "Classe I": { ar: "الصنف I", en: "Class I" },
  "Classe II": { ar: "الصنف II", en: "Class II" },
  "Classe III": { ar: "الصنف III", en: "Class III" },
  "Class I": { ar: "الصنف I", en: "Class I" },
  "Class II": { ar: "الصنف II", en: "Class II" },
  "Class III": { ar: "الصنف III", en: "Class III" },
  "Plate": { ar: "مسطحة", en: "Flat" },
  "Moyenne": { ar: "متوسطة", en: "Moderate" },
  "Profonde": { ar: "عميقة", en: "Deep" },
  "Aucun": { ar: "لا يوجد", en: "None" },
  "Aucune": { ar: "لا توجد", en: "None" },
  "Léger": { ar: "خفيف", en: "Mild" },
  "Présent": { ar: "موجود", en: "Present" },
  "Oval": { ar: "بيضاوي", en: "Oval" },
  "Carrée": { ar: "مربع", en: "Square" },
  "Triangulaire": { ar: "مثلثي", en: "Triangular" },
  "Bonne": { ar: "جيدة", en: "Good" },
  "Insuffisante": { ar: "غير كافية", en: "Insufficient" },
  "Oui": { ar: "نعم", en: "Yes" },
  "Non": { ar: "لا", en: "No" },
  "Non précisée": { ar: "غير محددة", en: "Unspecified" },
  "Supérieure": { ar: "العلوي", en: "Upper" },
  "Inférieure": { ar: "السفلي", en: "Lower" },
  "Les deux": { ar: "كلاهما", en: "Both" },
  "Mois": { ar: "أشهر", en: "Months" },
  "Séances": { ar: "حصص", en: "Sessions" },
  "Béance": { ar: "عضة مفتوحة", en: "Open bite" },
  "Articulé croisé": { ar: "إطباق متصالب", en: "Crossbite" },
  "Supraclusion": { ar: "تغطية زائدة (عضة عميقة)", en: "Deep overbite" },
  "Bout à bout": { ar: "تطابق حد لحد", en: "Edge-to-edge" },
  "Inversion d'occlusion": { ar: "انقلاب الإطباق", en: "Inverted occlusion" },
  "Latérodéviation": { ar: "انحراف جانبي", en: "Lateral shift" },
  "Multi-attaches métallique": { ar: "حاصرات معدنية ثابتة", en: "Metal braces" },
  "Multi-attaches céramique": { ar: "حاصرات خزفية ثابتة", en: "Ceramic braces" },
  "Multi-attaches autoligaturant": { ar: "حاصرات ذاتية الربط", en: "Self-ligating braces" },
  "Appareil amovible": { ar: "جهاز متحرك", en: "Removable appliance" },
  "Aligneurs": { ar: "قوالب شفافة", en: "Clear aligners" },
  "Appareil fonctionnel": { ar: "جهاز وظيفي", en: "Functional appliance" },
  "Disjoncteur": { ar: "موسع فكي", en: "Palatal expander" },
  "Contention": { ar: "مثبت تقويم", en: "Retainer" },
  "Autre": { ar: "أخرى", en: "Other" },
  "Avulsion ancienne": { ar: "قلع قديم", en: "Prior extraction" },
  "Dent incluse": { ar: "سن منطمرة", en: "Impacted tooth" },
  "Agénésie": { ar: "انعدام خلقي للسن", en: "Agenesis" },
  "Dent ectopique": { ar: "سن منتبذة", en: "Ectopic tooth" },
  "Dent en évolution": { ar: "سن في طور البزوغ", en: "Erupting tooth" },
};

const ODF_TERM_LOWER_INDEX: Record<string, { ar: string; en: string }> = Object.fromEntries(
  Object.entries(ODF_TERM_TRANSLATIONS).map(([k, v]) => [k.trim().toLowerCase(), v])
);

export function getOdfTerm(value: string, lang: string = "fr"): string {
  const raw = String(value || "").trim();
  if (!raw || lang === "fr" || (lang !== "ar" && lang !== "en")) return value;
  const hit = ODF_TERM_TRANSLATIONS[raw] || ODF_TERM_LOWER_INDEX[raw.toLowerCase()];
  return hit ? hit[lang] : value;
}

