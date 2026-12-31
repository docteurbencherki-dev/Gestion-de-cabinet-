import { PatientPhoto, ToothStatus, Treatment } from "../types";

import simXrayEndoMolar from "../assets/images/sim_xray_endo_molar_1795962949745.jpg";
import simXrayExtractionWisdom from "../assets/images/sim_xray_extraction_wisdom_1795962950677.jpg";
import simPanoramicImg from "../assets/images/sim_ortho_panoramic_1795683195811.jpg";
import simPhotoCompositeMolar from "../assets/images/sim_photo_composite_molar_1795962951927.jpg";
import simPhotoCeramicCrown from "../assets/images/sim_photo_ceramic_crown_1795962951114.jpg";
import simPhotoEndoRestoration from "../assets/images/sim_photo_endo_restoration_1795962951802.jpg";
import simOcclusionImg from "../assets/images/sim_ortho_occlusion_1795683195351.jpg";

export interface SimulationDentalBundle {
  toothStatesByPatientId: Record<string, Record<string, ToothStatus>>;
  treatments: Treatment[];
  photos: PatientPhoto[];
}

interface ExtraTreatmentSpec {
  teeth: string[];
  type: string;
  acte: string;
  motif: string;
  desc: string;
  cardId?: "endoDone" | "cons" | "odontologie";
  price: number;
  paid?: number;
  isFinished?: boolean;
  monthsAgo: number;
  day: number;
  photoKind?: "composite" | "endo" | "anterior" | "occlusion";
  photoObs?: string;
  xrayKind?: "endo" | "extraction" | "panoramic";
  xrayObs?: string;
}

interface PatientDentalProfile {
  patientId: string;
  protheseTotaleArch?: "haut" | "bas" | "haut_bas";
  prothesePartielleArch?: "haut" | "bas" | "haut_bas";
  absentTeeth: string[];
  termineTeeth: string[];
  carieTeeth?: string[];
  delabreTeeth?: string[];
  existingToothAttachments?: {
    tooth: string;
    photoKind?: "composite" | "endo" | "anterior" | "occlusion";
    photoObs?: string;
    xrayKind?: "endo" | "extraction" | "panoramic";
    xrayObs?: string;
    monthsAgo: number;
    day: number;
  }[];
  extraTreatments: ExtraTreatmentSpec[];
}

const PHOTO_BY_KIND = {
  composite: simPhotoCompositeMolar,
  endo: simPhotoEndoRestoration,
  anterior: simPhotoCeramicCrown,
  occlusion: simOcclusionImg,
} as const;

const XRAY_BY_KIND = {
  endo: simXrayEndoMolar,
  extraction: simXrayExtractionWisdom,
  panoramic: simPanoramicImg,
} as const;

const PROFILES: PatientDentalProfile[] = [
  // sim-wait-1: Amine Boudiaf — Orthodontie + Soins dentaires + 1 extraction (14) + 2 implants (15, 35)
  {
    patientId: "sim-wait-1",
    absentTeeth: [],
    termineTeeth: ["36", "46", "14", "15", "35"],
    carieTeeth: ["26"],
    extraTreatments: [
      {
        teeth: ["36"],
        type: "Soin dentaire",
        acte: "Obturation composite 36",
        motif: "Carie occlusale 36",
        desc: "Exérèse carieuse complète et restauration composite nano-hybride.",
        cardId: "cons",
        price: 3500,
        paid: 3500,
        isFinished: true,
        monthsAgo: 3,
        day: 12,
        photoKind: "composite",
        photoObs: "Restauration composite occlusale dent 36",
      },
      {
        teeth: ["46"],
        type: "Soin dentaire",
        acte: "Obturation composite 46",
        motif: "Carie occluso-mésiale 46",
        desc: "Nettoyage carieux et obturation composite stratifiée sur 46.",
        cardId: "cons",
        price: 4000,
        paid: 4000,
        isFinished: true,
        monthsAgo: 2,
        day: 16,
      },
      {
        teeth: ["14"],
        type: "Chirurgie",
        acte: "Extraction prémolaire 14",
        motif: "Avulsion orthodontique 14",
        desc: "Extraction simple de la 14 sous anesthésie locale avec hémostase.",
        cardId: "odontologie",
        price: 3000,
        paid: 3000,
        isFinished: true,
        monthsAgo: 4,
        day: 5,
        xrayKind: "extraction",
        xrayObs: "Cliché rétro-alvéolaire pré-extraction 14",
      },
      {
        teeth: ["15"],
        type: "Prothèse",
        acte: "Implant dentaire 15",
        motif: "Édentement prémolaire maxillaire 15",
        desc: "Pose d'un implant titane Ø3.7×10 mm en site 15 avec vis de cicatrisation.",
        price: 65000,
        paid: 65000,
        isFinished: true,
        monthsAgo: 2,
        day: 11,
        xrayKind: "panoramic",
        xrayObs: "Contrôle radiologique implant 15",
      },
      {
        teeth: ["35"],
        type: "Prothèse",
        acte: "Implant dentaire 35",
        motif: "Édentement prémolaire mandibulaire 35",
        desc: "Pose d'un implant titane Ø3.7×10 mm en site 35 sous anesthésie locale.",
        price: 65000,
        paid: 40000,
        isFinished: false,
        monthsAgo: 1,
        day: 19,
      },
    ],
  },

  // sim-wait-2: Karim Haddad — Orthodontie + Soins dentaires + 1 extraction (48) + 2 implants (36, 46)
  {
    patientId: "sim-wait-2",
    absentTeeth: [],
    termineTeeth: ["16", "26", "48", "36", "46"],
    carieTeeth: ["35"],
    extraTreatments: [
      {
        teeth: ["16"],
        type: "Soin dentaire",
        acte: "Traitement endodontique 16",
        motif: "Pulpite aiguë 16",
        desc: "Dévitalisation complète et obturation canalaire thermomécanique dent 16.",
        cardId: "endoDone",
        price: 5500,
        paid: 5500,
        isFinished: true,
        monthsAgo: 3,
        day: 9,
        photoKind: "endo",
        photoObs: "Restauration coronaire post-endodontique 16",
        xrayKind: "endo",
        xrayObs: "Contrôle obturation canalaire 16",
      },
      {
        teeth: ["26"],
        type: "Soin dentaire",
        acte: "Obturation composite 26",
        motif: "Carie profonde 26",
        desc: "Curetage dentinaire et restauration composite sur 26.",
        cardId: "cons",
        price: 4000,
        paid: 2500,
        isFinished: false,
        monthsAgo: 1,
        day: 14,
        photoKind: "composite",
        photoObs: "Obturation composite ajustée sur 26",
      },
      {
        teeth: ["48"],
        type: "Chirurgie",
        acte: "Extraction dent de sagesse 48",
        motif: "Péricoronarite récidivante 48",
        desc: "Avulsion sous anesthésie locale et suture résorbable dent 48.",
        cardId: "odontologie",
        price: 3500,
        paid: 3500,
        isFinished: true,
        monthsAgo: 2,
        day: 20,
        xrayKind: "extraction",
        xrayObs: "Cliché rétro-alvéolaire pré-avulsion 48",
      },
      {
        teeth: ["36"],
        type: "Prothèse",
        acte: "Implant dentaire 36",
        motif: "Édentement molaire mandibulaire 36",
        desc: "Pose d'un implant titane Ø4.1×10 mm en site 36 avec vis de cicatrisation.",
        price: 65000,
        paid: 65000,
        isFinished: true,
        monthsAgo: 2,
        day: 15,
        xrayKind: "panoramic",
        xrayObs: "Contrôle radiologique implant 36",
      },
      {
        teeth: ["46"],
        type: "Prothèse",
        acte: "Implant dentaire 46",
        motif: "Édentement molaire mandibulaire 46",
        desc: "Pose d'un implant titane Ø4.1×10 mm en site 46 sous anesthésie locale.",
        price: 65000,
        paid: 45000,
        isFinished: false,
        monthsAgo: 1,
        day: 18,
      },
    ],
  },

  // sim-wait-3: Meriem Khelifi — Orthodontie + Soins dentaires + Bridge + 1 extraction (18) + 2 implants (25, 46)
  {
    patientId: "sim-wait-3",
    absentTeeth: [],
    termineTeeth: ["14", "15", "16", "26", "36", "18", "25", "46"],
    extraTreatments: [
      {
        teeth: ["26"],
        type: "Soin dentaire",
        acte: "Traitement endodontique 26",
        motif: "Nécrose pulpaire 26",
        desc: "Traitement endodontique complet et reconstitution coronaire dent 26.",
        cardId: "endoDone",
        price: 5000,
        paid: 5000,
        isFinished: true,
        monthsAgo: 4,
        day: 6,
        photoKind: "endo",
        photoObs: "Restauration post-endodontique 26",
        xrayKind: "endo",
        xrayObs: "Contrôle radiologique obturation 26",
      },
      {
        teeth: ["36"],
        type: "Soin dentaire",
        acte: "Obturation composite 36",
        motif: "Carie occlusale 36",
        desc: "Exérèse carieuse et restauration composite nano-hybride sur 36.",
        cardId: "cons",
        price: 3500,
        paid: 3500,
        isFinished: true,
        monthsAgo: 2,
        day: 11,
        photoKind: "composite",
        photoObs: "Composite occlusal poli sur 36",
      },
      {
        teeth: ["14", "15", "16"],
        type: "Prothèse",
        acte: "Bridge céramo-métallique 3 éléments (14-15-16)",
        motif: "Édentement unitaire 15",
        desc: "Taille des piliers 14 et 16, empreinte au silicone, essai de l'armature métallique et scellement du bridge 14-16.",
        price: 45000,
        paid: 30000,
        isFinished: false,
        monthsAgo: 1,
        day: 15,
        photoKind: "anterior",
        photoObs: "Contrôle esthétique et marginal du bridge 14-16",
        xrayKind: "panoramic",
        xrayObs: "Bilan prothétique pré-bridge secteur 14-16",
      },
      {
        teeth: ["18"],
        type: "Chirurgie",
        acte: "Extraction dent de sagesse 18",
        motif: "Malposition et carie non restaurable 18",
        desc: "Extraction simple de la 18 sous anesthésie locale.",
        cardId: "odontologie",
        price: 3500,
        paid: 3500,
        isFinished: true,
        monthsAgo: 3,
        day: 18,
        xrayKind: "extraction",
        xrayObs: "Cliché pré-avulsion 18",
      },
      {
        teeth: ["25"],
        type: "Prothèse",
        acte: "Implant dentaire 25",
        motif: "Édentement prémolaire maxillaire 25",
        desc: "Pose d'un implant titane Ø3.7×10 mm en site 25 avec vis de cicatrisation.",
        price: 65000,
        paid: 65000,
        isFinished: true,
        monthsAgo: 2,
        day: 12,
      },
      {
        teeth: ["46"],
        type: "Prothèse",
        acte: "Implant dentaire 46",
        motif: "Édentement molaire mandibulaire 46",
        desc: "Pose d'un implant titane Ø4.1×10 mm en site 46 sous anesthésie locale.",
        price: 65000,
        paid: 50000,
        isFinished: false,
        monthsAgo: 1,
        day: 19,
      },
    ],
  },

  // sim-wait-4: Nadia Brahimi — Orthodontie + Soins dentaires + Paro + 1 extraction (38) + 2 implants (26, 36)
  {
    patientId: "sim-wait-4",
    absentTeeth: [],
    termineTeeth: ["16", "24", "33", "32", "31", "41", "42", "43", "38", "26", "36"],
    extraTreatments: [
      {
        teeth: ["16"],
        type: "Soin dentaire",
        acte: "Obturation composite 16",
        motif: "Carie occlusale 16",
        desc: "Exérèse carieuse et restauration composite nano-hybride sur 16.",
        cardId: "cons",
        price: 3500,
        paid: 3500,
        isFinished: true,
        monthsAgo: 3,
        day: 8,
        photoKind: "composite",
        photoObs: "Composite occlusal poli sur 16",
      },
      {
        teeth: ["24"],
        type: "Soin dentaire",
        acte: "Traitement endodontique 24",
        motif: "Pulpite irréversible 24",
        desc: "Dévitalisation et obturation canalaire étanche dent 24.",
        cardId: "endoDone",
        price: 4500,
        paid: 4500,
        isFinished: true,
        monthsAgo: 2,
        day: 12,
        xrayKind: "endo",
        xrayObs: "Contrôle canalaire dent 24",
      },
      {
        teeth: ["Général"],
        type: "Parodontologie",
        acte: "Détartrage complet ultrasonique & polissage",
        motif: "Gingivite tartrique généralisée",
        desc: "Détartrage sus et sous-gingival aux ultrasons suivi d'un polissage complet.",
        price: 3500,
        paid: 3500,
        isFinished: true,
        monthsAgo: 2,
        day: 14,
        photoKind: "occlusion",
        photoObs: "Assainissement gingival après détartrage complet",
      },
      {
        teeth: ["33", "32", "31", "41", "42", "43"],
        type: "Parodontologie",
        acte: "Contention parodontale fibrée 33-43",
        motif: "Mobilité incisive grade II",
        desc: "Pose d'une attelle de contention en fibre de verre collée en lingual de 33 à 43.",
        price: 9000,
        paid: 9000,
        isFinished: true,
        monthsAgo: 1,
        day: 21,
      },
      {
        teeth: ["38"],
        type: "Chirurgie",
        acte: "Extraction dent de sagesse 38",
        motif: "Péricoronarite 38",
        desc: "Avulsion simple de la 38 sous anesthésie locale et hémostase.",
        cardId: "odontologie",
        price: 3500,
        paid: 3500,
        isFinished: true,
        monthsAgo: 4,
        day: 9,
        xrayKind: "extraction",
        xrayObs: "Cliché pré-extraction 38",
      },
      {
        teeth: ["26"],
        type: "Prothèse",
        acte: "Implant dentaire 26",
        motif: "Édentement molaire maxillaire 26",
        desc: "Pose d'un implant titane Ø4.1×10 mm en site 26 avec vis de cicatrisation.",
        price: 65000,
        paid: 65000,
        isFinished: true,
        monthsAgo: 2,
        day: 17,
      },
      {
        teeth: ["36"],
        type: "Prothèse",
        acte: "Implant dentaire 36",
        motif: "Édentement molaire mandibulaire 36",
        desc: "Pose d'un implant titane Ø4.1×10 mm en site 36 sous anesthésie locale.",
        price: 65000,
        paid: 35000,
        isFinished: false,
        monthsAgo: 1,
        day: 22,
      },
    ],
  },

  // sim-wait-5: Walid Touati — Orthodontie + Soins dentaires + 2 implants (16, 46) + 1 extraction (28)
  {
    patientId: "sim-wait-5",
    absentTeeth: [],
    termineTeeth: ["14", "36", "46", "28", "16"],
    extraTreatments: [
      {
        teeth: ["14"],
        type: "Soin dentaire",
        acte: "Traitement endodontique 14",
        motif: "Pulpite aiguë 14",
        desc: "Traitement endodontique des deux canaux et obturation étanche dent 14.",
        cardId: "endoDone",
        price: 5000,
        paid: 5000,
        isFinished: true,
        monthsAgo: 3,
        day: 10,
        photoKind: "endo",
        photoObs: "Restauration post-endodontique 14",
        xrayKind: "endo",
        xrayObs: "Cliché contrôle endodontique 14",
      },
      {
        teeth: ["36"],
        type: "Soin dentaire",
        acte: "Obturation composite 36",
        motif: "Carie profonde 36",
        desc: "Curetage dentinaire, coiffage pulpaire et restauration composite sur 36.",
        cardId: "cons",
        price: 4000,
        paid: 4000,
        isFinished: true,
        monthsAgo: 2,
        day: 15,
        photoKind: "composite",
        photoObs: "Restauration composite occlusale dent 36",
      },
      {
        teeth: ["16"],
        type: "Prothèse",
        acte: "Implant dentaire 16",
        motif: "Édentement molaire maxillaire 16",
        desc: "Pose d'un implant titane Ø4.1×10 mm en site 16 avec vis de cicatrisation.",
        price: 65000,
        paid: 65000,
        isFinished: true,
        monthsAgo: 2,
        day: 12,
      },
      {
        teeth: ["46"],
        type: "Prothèse",
        acte: "Implant dentaire 46",
        motif: "Édentement molaire mandibulaire 46",
        desc: "Pose d'un implant titane Ø4.1×10 mm en site 46 sous anesthésie locale avec vis de cicatrisation.",
        price: 65000,
        paid: 40000,
        isFinished: false,
        monthsAgo: 1,
        day: 18,
        xrayKind: "panoramic",
        xrayObs: "Contrôle radiologique ostéo-intégration implant 46",
      },
      {
        teeth: ["28"],
        type: "Chirurgie",
        acte: "Extraction racine résiduelle 28",
        motif: "Délabrement radiculaire non restaurable 28",
        desc: "Extraction simple de la 28 et hémostase.",
        cardId: "odontologie",
        price: 3000,
        paid: 3000,
        isFinished: true,
        monthsAgo: 4,
        day: 7,
        xrayKind: "extraction",
        xrayObs: "Cliché pré-extraction 28",
      },
    ],
  },

  // sim-wait-6: Prothèse Totale + 2 implants de stabilisation (33, 43)
  {
    patientId: "sim-wait-6",
    protheseTotaleArch: "haut_bas",
    absentTeeth: [],
    termineTeeth: ["33", "43"],
    extraTreatments: [
      {
        teeth: ["Haut", "Bas"],
        type: "Prothèse",
        acte: "Prothèse totale haut + bas",
        motif: "Édentement complet bimaxillaire",
        desc: "Empreintes primaire et secondaire, enregistrement sur cire d'occlusion, essayage et pose des prothèses amovibles complètes haut et bas.",
        price: 60000,
        paid: 40000,
        isFinished: false,
        monthsAgo: 1,
        day: 12,
        photoKind: "occlusion",
        photoObs: "Essayage sur cire et équilibration prothèse totale haut + bas",
      },
      {
        teeth: ["Haut", "Bas"],
        type: "Prothèse",
        acte: "Contrôle & équilibrage occlusal prothèse totale",
        motif: "Contrôle post-pose prothèse totale",
        desc: "Vérification des zones de compression et retouche occlusale de la prothèse totale.",
        price: 5000,
        paid: 5000,
        isFinished: true,
        monthsAgo: 0,
        day: 14,
      },
      {
        teeth: ["33"],
        type: "Prothèse",
        acte: "Implant dentaire 33",
        motif: "Stabilisation prothèse amovible complète (implant 33)",
        desc: "Pose d'un implant symphysaire titane Ø3.7×11.5 mm en site 33 pour rétention sur bouton-pression.",
        price: 55000,
        paid: 55000,
        isFinished: true,
        monthsAgo: 2,
        day: 9,
      },
      {
        teeth: ["43"],
        type: "Prothèse",
        acte: "Implant dentaire 43",
        motif: "Stabilisation prothèse amovible complète (implant 43)",
        desc: "Pose d'un implant symphysaire titane Ø3.7×11.5 mm en site 43 pour rétention sur bouton-pression.",
        price: 55000,
        paid: 30000,
        isFinished: false,
        monthsAgo: 1,
        day: 17,
      },
    ],
  },

  // sim-wait-7: Prothèse Partielle + 2 implants maxillaires (16, 26)
  {
    patientId: "sim-wait-7",
    prothesePartielleArch: "bas",
    absentTeeth: ["36", "37", "46", "47"],
    termineTeeth: ["16", "26"],
    extraTreatments: [
      {
        teeth: ["Bas"],
        type: "Prothèse",
        acte: "Prothèse partielle bas (stellite)",
        motif: "Édentement partiel mandibulaire postérieur (36-37, 46-47)",
        desc: "Empreinte au silicone, coulée du châssis métallique stellite, essayage sur cire et pose de la prothèse amovible partielle bas.",
        price: 35000,
        paid: 20000,
        isFinished: false,
        monthsAgo: 1,
        day: 10,
        photoKind: "occlusion",
        photoObs: "Essayage châssis métallique et réglage prothèse partielle bas",
      },
      {
        teeth: ["Bas"],
        type: "Prothèse",
        acte: "Contrôle & réglage crochets prothèse partielle",
        motif: "Contrôle d'adaptation prothèse partielle",
        desc: "Ajustage des crochets, vérification de la rétention et équilibrage occlusal de la prothèse partielle.",
        price: 4000,
        paid: 4000,
        isFinished: true,
        monthsAgo: 0,
        day: 14,
      },
      {
        teeth: ["16"],
        type: "Prothèse",
        acte: "Implant dentaire 16",
        motif: "Édentement molaire maxillaire 16",
        desc: "Pose d'un implant titane Ø4.1×10 mm en site 16 avec vis de cicatrisation.",
        price: 65000,
        paid: 65000,
        isFinished: true,
        monthsAgo: 2,
        day: 11,
      },
      {
        teeth: ["26"],
        type: "Prothèse",
        acte: "Implant dentaire 26",
        motif: "Édentement molaire maxillaire 26",
        desc: "Pose d'un implant titane Ø4.1×10 mm en site 26 sous anesthésie locale.",
        price: 65000,
        paid: 40000,
        isFinished: false,
        monthsAgo: 1,
        day: 18,
      },
    ],
  },
];

export function buildSimulationDentalData(
  makePastDateStr: (monthsAgo: number, dayOfMonth: number) => string,
  todayStr: string,
  doctorName: string
): SimulationDentalBundle {
  const toothStatesByPatientId: Record<string, Record<string, ToothStatus>> = {};
  const treatments: Treatment[] = [];
  const photos: PatientPhoto[] = [];

  for (const profile of PROFILES) {
    const states: Record<string, ToothStatus> = {};
    if (profile.protheseTotaleArch) {
      (states as Record<string, unknown>).__protheseTotaleArch =
        profile.protheseTotaleArch;
    }
    if (profile.prothesePartielleArch) {
      (states as Record<string, unknown>).__prothesePartielleArch =
        profile.prothesePartielleArch;
    }
    for (const absentTooth of profile.absentTeeth) {
      states[absentTooth] = "absent";
    }
    for (const termineTooth of profile.termineTeeth) {
      states[termineTooth] = "termine";
    }
    for (const carieTooth of profile.carieTeeth || []) {
      states[carieTooth] = "carie";
    }
    for (const delabreTooth of profile.delabreTeeth || []) {
      states[delabreTooth] = "delabre";
    }
    toothStatesByPatientId[profile.patientId] = states;

    profile.extraTreatments.forEach((spec, idx) => {
      const dateStr =
        spec.monthsAgo === 0
          ? todayStr
          : makePastDateStr(spec.monthsAgo, spec.day);
      const primaryTooth = spec.teeth[0] || "gen";
      const txId = `sim-trt-dental-${profile.patientId}-${primaryTooth}-${idx + 1}`;
      const paidAmount = spec.paid ?? spec.price;

      treatments.push({
        id: txId,
        patientId: profile.patientId,
        toothNumber: spec.teeth,
        tooth_number: spec.teeth,
        type: spec.type,
        acte_realise: spec.acte,
        description: spec.desc,
        motif: spec.motif,
        observation: spec.desc,
        origin_card_id: spec.cardId,
        price: spec.price,
        paid: paidAmount,
        date: dateStr,
        isFinished: spec.isFinished ?? true,
        payments:
          paidAmount > 0
            ? [
                {
                  id: `sim-pay-dental-${profile.patientId}-${primaryTooth}-${idx + 1}`,
                  amount: paidAmount,
                  date: dateStr,
                  method: "cash",
                },
              ]
            : [],
        doctor: doctorName,
      } as Treatment);

      const photoToothTag =
        /^\d+$/.test(primaryTooth) ? `Dent #${primaryTooth}` : primaryTooth;

      if (spec.photoKind) {
        photos.push({
          id: `sim-photo-dental-${profile.patientId}-${primaryTooth}-clin-${idx + 1}`,
          patientId: profile.patientId,
          treatmentKey: txId,
          type: "general",
          url: PHOTO_BY_KIND[spec.photoKind],
          date: dateStr,
          tag: `${photoToothTag} - Photo clinique | ${spec.photoObs || spec.acte}`,
          toothNumber: /^\d+$/.test(primaryTooth) ? primaryTooth : undefined,
        } as PatientPhoto);
      }

      if (spec.xrayKind) {
        const isPano = spec.xrayKind === "panoramic";
        photos.push({
          id: `sim-photo-dental-${profile.patientId}-${primaryTooth}-xray-${idx + 1}`,
          patientId: profile.patientId,
          treatmentKey: txId,
          type: "xray",
          url: XRAY_BY_KIND[spec.xrayKind],
          date: dateStr,
          tag: isPano
            ? `${photoToothTag} - Panoramique dentaire | ${spec.xrayObs || spec.acte}`
            : `${photoToothTag} - Radio rétro-alvéolaire | ${spec.xrayObs || spec.acte}`,
          toothNumber: /^\d+$/.test(primaryTooth) ? primaryTooth : undefined,
        } as PatientPhoto);
      }
    });

    (profile.existingToothAttachments || []).forEach((att, idx) => {
      const dateStr =
        att.monthsAgo === 0 ? todayStr : makePastDateStr(att.monthsAgo, att.day);

      if (att.photoKind) {
        photos.push({
          id: `sim-photo-dental-${profile.patientId}-ext-${att.tooth}-clin-${idx + 1}`,
          patientId: profile.patientId,
          type: "general",
          url: PHOTO_BY_KIND[att.photoKind],
          date: dateStr,
          tag: `Dent #${att.tooth} - Photo clinique Post-opératoire | ${att.photoObs || `Dent ${att.tooth} traitée`}`,
          toothNumber: att.tooth,
        } as PatientPhoto);
      }

      if (att.xrayKind) {
        const isPano = att.xrayKind === "panoramic";
        photos.push({
          id: `sim-photo-dental-${profile.patientId}-ext-${att.tooth}-xray-${idx + 1}`,
          patientId: profile.patientId,
          type: "xray",
          url: XRAY_BY_KIND[att.xrayKind],
          date: dateStr,
          tag: isPano
            ? `Dent #${att.tooth} - Panoramique dentaire | ${att.xrayObs || `Contrôle dent ${att.tooth}`}`
            : `Dent #${att.tooth} - Radio rétro-alvéolaire | ${att.xrayObs || `Contrôle dent ${att.tooth}`}`,
          toothNumber: att.tooth,
        } as PatientPhoto);
      }
    });
  }

  return {
    toothStatesByPatientId,
    treatments,
    photos,
  };
}
