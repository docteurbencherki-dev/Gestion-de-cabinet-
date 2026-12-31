import { Prescription } from "../types";

export const isSimulationPatientId = (patientId?: string | number | null): boolean =>
  Boolean(patientId && String(patientId).startsWith("sim-"));

const formatDoctorShort = (doctorName?: string): string => {
  const cleaned = (doctorName || "").replace(/^Dr\.?\s*/i, "").trim();
  return cleaned || "Bencherki";
};

const makeRxIsoDate = (daysAgo: number, hour = 10, minute = 30): string => {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
};

const toDayKey = (value: string): string => {
  if (!value) return "";
  const trimmed = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const parsed = new Date(trimmed);
  if (!isNaN(parsed.getTime())) {
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, "0");
    const day = String(parsed.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }
  return trimmed.slice(0, 10);
};

const buildDefaultPrescriptionsMap = (doctorName?: string): Record<string, Prescription[]> => {
  const doc = formatDoctorShort(doctorName);

  return {
    // 1. Amine Boudiaf (19 ans) — Multi-attaches ODF, soins & extraction 14
    "sim-wait-1": [
      {
        id: "sim-rx-wait-1-a",
        patientId: "sim-wait-1",
        date: makeRxIsoDate(5, 11, 15),
        doctor: doc,
        notes: "Suivi orthodontique multi-attaches — irritation muqueuse jugale",
        medications: [
          {
            name: "EludrilPRO Bain de bouche (Chlorhexidine + Chlorobutanol)",
            dosage: "1 flacon — 15 ml dilués matin et soir après brossage",
            duration: "7 jours",
            instructions: "Ne pas rincer à l'eau après utilisation",
          },
          {
            name: "Cire orthodontique protectrice",
            dosage: "1 boîte — Appliquer une noisette sur les bagues irritantes",
            duration: "10 jours",
            instructions: "En cas de frottement des brackets",
          },
          {
            name: "Paracétamol 1000 mg (Comprimé)",
            dosage: "1 boîte — 1 comprimé toutes les 6 à 8h si douleur",
            duration: "3 jours",
            instructions: "Max 3 g/jour après activation de l'arc",
          },
        ],
      },
      {
        id: "sim-rx-wait-1-b",
        patientId: "sim-wait-1",
        date: makeRxIsoDate(115, 9, 45),
        doctor: doc,
        notes: "Suites post-extraction prémolaire 14 (indication ODF)",
        medications: [
          {
            name: "Amoxicilline 1 g (Comprimé dispersible)",
            dosage: "1 boîte — 1 comprimé matin et soir",
            duration: "6 jours",
            instructions: "À prendre au milieu des repas",
          },
          {
            name: "Paracétamol 1000 mg (Comprimé)",
            dosage: "1 boîte — 1 comprimé toutes les 8h en cas de douleur",
            duration: "4 jours",
            instructions: "Éviter les aliments chauds pendant 24h",
          },
        ],
      },
    ],

    // 2. Karim Haddad (56 ans, Diabète) — Extraction 48 & soins dentaires
    "sim-wait-2": [
      {
        id: "sim-rx-wait-2-a",
        patientId: "sim-wait-2",
        date: makeRxIsoDate(12, 10, 20),
        doctor: doc,
        notes: "Terrain diabétique : antibiothérapie adaptée + antalgique sans sucre",
        medications: [
          {
            name: "Augmentin 1 g (Amoxicilline / Acide clavulanique)",
            dosage: "2 boîtes — 1 sachet matin et soir",
            duration: "7 jours",
            instructions: "Au début des repas, poursuivre le traitement jusqu'au bout",
          },
          {
            name: "Paracétamol 1000 mg (Gélule / Comprimé non effervescent)",
            dosage: "1 boîte — 1 comprimé toutes les 8h si douleur",
            duration: "5 jours",
            instructions: "Forme sans sucre ni sodium",
          },
          {
            name: "Paroex 0,12% Bain de bouche (Chlorhexidine sans alcool)",
            dosage: "1 flacon — Bain de bouche pur 2 fois/jour (débuter 24h après l'acte)",
            duration: "7 jours",
            instructions: "Ne pas cracher violemment le premier jour",
          },
        ],
      },
      {
        id: "sim-rx-wait-2-b",
        patientId: "sim-wait-2",
        date: makeRxIsoDate(64, 15, 10),
        doctor: doc,
        notes: "Contrôle parodontal & sensibilité post-obturation",
        medications: [
          {
            name: "Sensodyne Rapide Action (Dentifrice désensibilisant)",
            dosage: "1 tube — Brossage doux matin et soir",
            duration: "30 jours",
          },
          {
            name: "EludrilCare Bain de bouche quotidien",
            dosage: "1 flacon — 15 ml pur après le brossage du soir",
            duration: "14 jours",
          },
        ],
      },
    ],

    // 3. Meriem Khelifi (41 ans) — Bridge 14-16 & extraction 18
    "sim-wait-3": [
      {
        id: "sim-rx-wait-3-a",
        patientId: "sim-wait-3",
        date: makeRxIsoDate(8, 14, 0),
        doctor: doc,
        notes: "Suite extraction dent de sagesse 18",
        medications: [
          {
            name: "Amoxicilline 1 g (Comprimé)",
            dosage: "1 boîte — 1 comprimé matin et soir",
            duration: "6 jours",
            instructions: "À prendre pendant les repas",
          },
          {
            name: "Ibuprofène 400 mg (Comprimé)",
            dosage: "1 boîte — 1 comprimé matin, midi et soir au milieu du repas",
            duration: "4 jours",
            instructions: "Arrêter dès disparition de l'œdème/douleur",
          },
          {
            name: "Chlorhexidine 0,12% Bain de bouche",
            dosage: "1 flacon — 15 ml 2 fois/jour après les repas",
            duration: "7 jours",
          },
        ],
      },
      {
        id: "sim-rx-wait-3-b",
        patientId: "sim-wait-3",
        date: makeRxIsoDate(42, 11, 30),
        doctor: doc,
        notes: "Préparation prothétique bridge céramo-métallique 14-16",
        medications: [
          {
            name: "Paracétamol 500 mg + Codéine 30 mg (Comprimé)",
            dosage: "1 boîte — 1 comprimé si douleur aiguë (max 3/jour)",
            duration: "3 jours",
            instructions: "Uniquement en cas de douleur persistante",
          },
        ],
      },
    ],

    // 4. Nadia Brahimi (45 ans, Asthme) — Parodontologie & extraction 38 (SANS AINS / Aspirine)
    "sim-wait-4": [
      {
        id: "sim-rx-wait-4-a",
        patientId: "sim-wait-4",
        date: makeRxIsoDate(6, 16, 15),
        doctor: doc,
        notes: "Patiente asthmatique : contre-indication stricte aux AINS et à l'aspirine",
        medications: [
          {
            name: "Spiramycine 1,5 MUI + Métronidazole 250 mg (Rodogyl / Birodogyl)",
            dosage: "2 boîtes — 1 comprimé matin, midi et soir",
            duration: "7 jours",
            instructions: "Association recommandée en parodontologie",
          },
          {
            name: "Paracétamol 1000 mg (Comprimé)",
            dosage: "1 boîte — 1 comprimé toutes les 6 à 8h si douleur",
            duration: "5 jours",
            instructions: "Antalgique de palier 1 sûr chez le sujet asthmatique",
          },
          {
            name: "Paroex 0,12% Gel gingival & Bain de bouche",
            dosage: "1 flacon — Bain de bouche 2 fois/jour après brossage souple",
            duration: "10 jours",
          },
        ],
      },
      {
        id: "sim-rx-wait-4-b",
        patientId: "sim-wait-4",
        date: makeRxIsoDate(75, 10, 0),
        doctor: doc,
        notes: "Traitement d'entretien parodontal",
        medications: [
          {
            name: "Meridol Parodont Expert (Dentifrice + Brosse chirurgicale)",
            dosage: "1 tube — Brossage doux 3 fois/jour pendant 2 minutes",
            duration: "30 jours",
          },
        ],
      },
    ],

    // 5. Walid Touati (48 ans) — Implantologie 46 & extraction 28
    "sim-wait-5": [
      {
        id: "sim-rx-wait-5-a",
        patientId: "sim-wait-5",
        date: makeRxIsoDate(10, 9, 30),
        doctor: doc,
        notes: "Protocole post-opératoire pose d'implant dent 46",
        medications: [
          {
            name: "Augmentin 1 g (Amoxicilline / Acide clavulanique)",
            dosage: "2 boîtes — 1 comprimé matin et soir",
            duration: "7 jours",
            instructions: "Débuter 1h avant l'intervention et poursuivre 7 jours",
          },
          {
            name: "Prednisolone 20 mg (Comprimé orodispersible)",
            dosage: "1 boîte — 2 comprimés le matin pendant 3 jours",
            duration: "3 jours",
            instructions: "À prendre le matin au petit-déjeuner (anti-œdémateux)",
          },
          {
            name: "Paracétamol 1000 mg (Comprimé)",
            dosage: "1 boîte — 1 comprimé toutes les 6 à 8h si douleur",
            duration: "5 jours",
          },
          {
            name: "Chlorhexidine 0,12% Bain de bouche",
            dosage: "1 flacon — Bain de bouche doux 2 fois/jour (à partir de J+1)",
            duration: "10 jours",
            instructions: "Éviter le brossage direct sur le site opératoire pendant 7 jours",
          },
        ],
      },
      {
        id: "sim-rx-wait-5-b",
        patientId: "sim-wait-5",
        date: makeRxIsoDate(88, 14, 45),
        doctor: doc,
        notes: "Avulsion molaire 28 pré-implantaire",
        medications: [
          {
            name: "Amoxicilline 1 g (Comprimé)",
            dosage: "1 boîte — 1 comprimé matin et soir",
            duration: "6 jours",
          },
          {
            name: "Paracétamol 1000 mg (Comprimé)",
            dosage: "1 boîte — 1 comprimé 3 fois/jour si besoin",
            duration: "4 jours",
          },
        ],
      },
    ],

    // 6. Prothèse Totale (62 ans, HTA) — Prothèse totale haut + bas (éviter sodium/AINS)
    "sim-wait-6": [
      {
        id: "sim-rx-wait-6-a",
        patientId: "sim-wait-6",
        date: makeRxIsoDate(4, 15, 0),
        doctor: doc,
        notes: "Adaptation prothétique (patient HTA : formes sans sodium ni AINS)",
        medications: [
          {
            name: "Pansoral Gel buccal apaisant",
            dosage: "1 tube — Appliquer en massage léger sur les zones d'appui 3 fois/jour",
            duration: "10 jours",
            instructions: "Avant la mise en place de la prothèse et le soir",
          },
          {
            name: "EludrilClassic Bain de bouche sans alcool",
            dosage: "1 flacon — 15 ml dilués matin et soir (prothèses retirées)",
            duration: "7 jours",
          },
          {
            name: "Paracétamol 1000 mg (Comprimé pelliculé, non effervescent)",
            dosage: "1 boîte — 1 comprimé matin et soir si gêne à la mastication",
            duration: "4 jours",
            instructions: "Éviter les comprimés effervescents (HTA)",
          },
        ],
      },
      {
        id: "sim-rx-wait-6-b",
        patientId: "sim-wait-6",
        date: makeRxIsoDate(31, 11, 0),
        doctor: doc,
        notes: "Hygiène & entretien de la prothèse totale amovible",
        medications: [
          {
            name: "Corega / Polident Comprimés nettoyants effervescents",
            dosage: "1 boîte — Trempage quotidien des prothèses 15 min dans l'eau tiède",
            duration: "30 jours",
            instructions: "Rincer abondamment avant remise en bouche",
          },
        ],
      },
    ],

    // 7. Prothèse Partielle (54 ans) — Prothèse partielle bas (stellite)
    "sim-wait-7": [
      {
        id: "sim-rx-wait-7-a",
        patientId: "sim-wait-7",
        date: makeRxIsoDate(7, 13, 40),
        doctor: doc,
        notes: "Mise en bouche stellite mandibulaire — protection dents supports & muqueuses",
        medications: [
          {
            name: "Pansoral Gel buccal",
            dosage: "1 tube — Application locale sur la crête édentée 2 à 3 fois/jour",
            duration: "8 jours",
          },
          {
            name: "Fluocaril Bi-Fluoré 250 mg (Dentifrice)",
            dosage: "1 tube — Brossage minutieux des dents supports après chaque repas",
            duration: "30 jours",
            instructions: "Prévention des caries au niveau des crochets",
          },
          {
            name: "Paracétamol 500 mg (Comprimé)",
            dosage: "1 boîte — 2 comprimés si sensibilité initiale",
            duration: "3 jours",
          },
        ],
      },
      {
        id: "sim-rx-wait-7-b",
        patientId: "sim-wait-7",
        date: makeRxIsoDate(50, 10, 15),
        doctor: doc,
        notes: "Détartrage & assainissement gingival pré-prothétique",
        medications: [
          {
            name: "Paroex 0,12% Bain de bouche",
            dosage: "1 flacon — 15 ml matin et soir pendant 7 jours",
            duration: "7 jours",
          },
        ],
      },
    ],
  };
};

// Cache en mémoire isolé de la base SQLite pour la session de simulation
let sessionSimPrescriptions: Record<string, Prescription[]> | null = null;

const ensureInitialized = (doctorName?: string): Record<string, Prescription[]> => {
  if (!sessionSimPrescriptions) {
    sessionSimPrescriptions = buildDefaultPrescriptionsMap(doctorName);
  }
  return sessionSimPrescriptions;
};

export const resetSimulationPrescriptions = (): void => {
  sessionSimPrescriptions = null;
};

export const getSimulationPrescriptionsForPatient = (
  patientId: string,
  doctorName?: string
): Prescription[] => {
  const store = ensureInitialized(doctorName);
  const list = store[String(patientId)] || [];
  return [...list].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );
};

export const saveSimulationPrescription = (
  patientId: string,
  prescription: Partial<Prescription>
): Prescription & { deletedIds: string[]; deletedTreatmentIds: string[] } => {
  const store = ensureInitialized(prescription.doctor);
  const pid = String(patientId);
  const currentList = store[pid] ? [...store[pid]] : [];

  const rxId =
    prescription.id ||
    `sim-rx-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
  const rxDate = prescription.date || new Date().toISOString();
  const targetDay = toDayKey(rxDate);

  const superseded = currentList.filter(
    (row) =>
      String(row.id) !== String(rxId) &&
      targetDay !== "" &&
      toDayKey(row.date) === targetDay
  );
  const deletedIds = superseded.map((r) => String(r.id));
  const deletedSet = new Set(deletedIds);

  const savedRx: Prescription = {
    id: rxId,
    patientId: pid,
    date: rxDate,
    medications: prescription.medications || [],
    doctor: formatDoctorShort(prescription.doctor),
    notes: prescription.notes || "",
    createdAt: prescription.createdAt || new Date().toISOString(),
  };

  const remaining = currentList.filter(
    (row) => !deletedSet.has(String(row.id)) && String(row.id) !== String(rxId)
  );
  store[pid] = [savedRx, ...remaining];

  return {
    ...savedRx,
    deletedIds,
    deletedTreatmentIds: [],
  };
};

export const deleteSimulationPrescription = (prescriptionId: string): boolean => {
  if (!sessionSimPrescriptions) return false;
  let removed = false;
  for (const pid of Object.keys(sessionSimPrescriptions)) {
    const before = sessionSimPrescriptions[pid];
    const after = before.filter((rx) => String(rx.id) !== String(prescriptionId));
    if (after.length !== before.length) {
      sessionSimPrescriptions[pid] = after;
      removed = true;
    }
  }
  return removed;
};
