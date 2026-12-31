import test from "node:test";
import assert from "node:assert/strict";
import { hasPatientOdf, hasPatientOdfDossierData } from "../logic";

const createBlankResetOdfDossier = () => ({
  motifConsultation: "",
  examenDeFace: {
    symetrie: "",
    egaliteEtages: "",
    etageInferieur: "",
    sourireGingival: "",
    observations: "",
  },
  examenDeProfil: {
    profil: "",
    planFrancfort: "",
    angleNasoLabial: "",
    levres: "",
    observations: "",
  },
  examenRelationsOcclusion: {
    relationMolaireGauche: "",
    relationMolaireDroit: "",
    relationCanineGauche: "",
    relationCanineDroit: "",
    ligneMediane: "",
    overjet: "",
    overbite: "",
    courbeDeSpee: "",
    malocclusions: [],
    observations: "",
  },
  examenEspaceEncombrement: {
    diasteme: "",
    encombrementArcadeSup: "",
    encombrementArcadeInf: "",
    formeArcade: "",
    hygiene: "",
    observations: "",
  },
  examenEtatDentaire: {
    demandesExo: {},
    demandesSoins: {},
    anomalies: {},
    demandeDetartrage: "",
    observations: "",
  },
  antecedentOrthodontique: {
    hasAntecedent: "Non",
    typeAppareil: "Aucun",
    typeAppareilAutre: "",
    anneeTraitement: "",
    arcade: "Non précisée",
    extractionsEffectuees: "Non",
    dentsExtraites: "",
    actesRealises: "",
    observations: "",
  },
  repriseTraitement: {
    isReprise: "Non",
    appareilDejaPose: "Non",
    typeAppareil: "Aucun",
    typeAppareilAutre: "",
    arcade: "Non précisée",
    anneeDebut: "",
    extractionsEffectuees: "Non",
    dentsExtraites: "",
    observations: "",
  },
  cephalometrie: {
    photoUrl: "",
    landmarks: [],
    results: [],
    notes: "",
  },
  planDeTraitement: {
    planText: "",
    dureeValeur: "",
    dureeMois: "",
    dureeSeances: "",
    dureeUnite: "Mois",
    prixTotal: "",
  },
  visibleSections: {
    etatDentaire: false,
    antecedent: false,
    repriseTraitement: false,
  },
  seances: [],
  collagesBrackets: [],
  versements: [],
  prochainRdv: {
    date: "",
    observations: "",
  },
  bilanCliniqueInitial: [
    { id: "bilan-1", titre: "Overjet / Overbite", description: "" },
  ],
  updatedAt: "2026-12-14T10:00:00.000Z",
});

test("hasPatientOdfDossierData returns false when odfDossier is missing, empty, or reset with updatedAt only", () => {
  assert.equal(hasPatientOdfDossierData(null), false);
  assert.equal(hasPatientOdfDossierData({ id: "p1" }), false);
  assert.equal(
    hasPatientOdfDossierData({ id: "p1", odfDossier: { updatedAt: "2026-12-14T10:00:00.000Z" } }),
    false
  );

  const resetPatient = { id: "p1", odfDossier: createBlankResetOdfDossier() };
  assert.equal(hasPatientOdfDossierData(resetPatient), false);
  assert.equal(hasPatientOdf(resetPatient, []), false);
});

test("hasPatientOdfDossierData returns true when any clinical, plan, cephalo, rdv, or session field is populated", () => {
  const withMotif = createBlankResetOdfDossier();
  withMotif.motifConsultation = "Encombrement incisif";
  assert.equal(hasPatientOdfDossierData({ odfDossier: withMotif }), true);

  const withFaceSelect = createBlankResetOdfDossier();
  withFaceSelect.examenDeFace.symetrie = "Symétrique";
  assert.equal(hasPatientOdfDossierData({ odfDossier: withFaceSelect }), true);

  const withProfilSelect = createBlankResetOdfDossier();
  withProfilSelect.examenDeProfil.profil = "Convexe";
  assert.equal(hasPatientOdfDossierData({ odfDossier: withProfilSelect }), true);

  const withOcclusion = createBlankResetOdfDossier();
  withOcclusion.examenRelationsOcclusion.relationMolaireGauche = "Classe II";
  assert.equal(hasPatientOdfDossierData({ odfDossier: withOcclusion }), true);

  const withHygiene = createBlankResetOdfDossier();
  withHygiene.examenEspaceEncombrement.hygiene = "Bonne";
  assert.equal(hasPatientOdfDossierData({ odfDossier: withHygiene }), true);

  const withAntecedent = createBlankResetOdfDossier();
  withAntecedent.antecedentOrthodontique.hasAntecedent = "Oui";
  assert.equal(hasPatientOdfDossierData({ odfDossier: withAntecedent }), true);

  const withCeph = createBlankResetOdfDossier();
  withCeph.cephalometrie.photoUrl = "data:image/png;base64,abc";
  assert.equal(hasPatientOdfDossierData({ odfDossier: withCeph }), true);

  const withPlanPrix = createBlankResetOdfDossier();
  withPlanPrix.planDeTraitement.prixTotal = "60000";
  assert.equal(hasPatientOdfDossierData({ odfDossier: withPlanPrix }), true);

  const withBilan = createBlankResetOdfDossier();
  withBilan.bilanCliniqueInitial[0].description = "Overjet 5mm";
  assert.equal(hasPatientOdfDossierData({ odfDossier: withBilan }), true);

  const withProchainRdv = createBlankResetOdfDossier();
  withProchainRdv.prochainRdv.date = "2026-12-20";
  assert.equal(hasPatientOdfDossierData({ odfDossier: withProchainRdv }), true);

  const withSeance = {
    ...createBlankResetOdfDossier(),
    seances: [{ id: "s1", date: "2026-12-14", hygiene: "Bonne", actesRealises: [], travailEffectue: "Pose" }],
  };
  assert.equal(hasPatientOdfDossierData({ odfDossier: withSeance }), true);
});
