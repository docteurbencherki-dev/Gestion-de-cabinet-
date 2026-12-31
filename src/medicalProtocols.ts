export interface Protocol {
  id: string;
  name_fr: string;
  content_fr: string;
}

export const DEFAULT_PROTOCOLS: Protocol[] = [
  {
    id: 'diabetes',
    name_fr: 'Diabète',
    content_fr: '1. Vérifier la glycémie avant le traitement.\n2. Préférer les rendez-vous le matin.\n3. Gestion du stress et de l\'anxiété.\n4. S\'assurer que le patient a pris son repas.\n5. Vigilance accrue sur les infections et la cicatrisation.\n6. En cas d\'urgence : avoir du glucose à portée de main.'
  },
  {
    id: 'hypertension',
    name_fr: 'Hypertension',
    content_fr: '1. Mesurer la tension artérielle avant l\'intervention.\n2. Réduire le stress au maximum.\n3. Éviter l\'anesthésie avec vasoconstricteur (adrénaline) si la tension est trop élevée.\n4. S\'assurer que le patient a pris ses médicaments.\n5. Relever le fauteuil lentement pour éviter l\'hypotension orthostatique.'
  },
  {
    id: 'heart_disease',
    name_fr: 'Cardiopathie',
    content_fr: '1. Consulter le cardiologue si nécessaire.\n2. Attention aux anticoagulants (risque hémorragique).\n3. Limiter l\'adrénaline dans l\'anesthésie.\n4. Surveillance des signes vitaux.\n5. Oxygène à disposition si besoin.'
  },
  {
    id: 'pregnancy',
    name_fr: 'Grossesse',
    content_fr: '1. Éviter les rayons X, surtout aux 1er et 3ème trimestres.\n2. Utiliser une anesthésie sans adrénaline si possible.\n3. Coordination avec le gynécologue.\n4. Position assise confortable (éviter la position allongée prolongée en fin de grossesse).'
  },
  {
    id: 'allergy',
    name_fr: 'Allergie',
    content_fr: '1. Identifier précisément le type d\'allergie (Pénicilline, Latex, etc.).\n2. Vérifier la disponibilité du kit d\'urgence (EpiPen).\n3. Éviter strictement les substances allergènes.'
  }
];
