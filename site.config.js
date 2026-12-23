/**
 * LE SEUL FICHIER À REMPLIR AVANT LA MISE EN LIGNE.
 * Tant qu'une valeur est vide, le site affiche son nom entre [CROCHETS]
 * ou désactive proprement la fonction concernée.
 */
export default {
  // Adresse finale, sans barre à la fin. Exemple : 'https://www.votre-domaine.fr'
  // Active l'adresse canonique, l'aperçu sur les réseaux, sitemap.xml et robots.txt.
  url: '',

  // Adresse du service qui reçoit les formulaires et vous les transmet par e-mail
  // (envoi en JSON, méthode POST). Exemple Formspree : 'https://formspree.io/f/abcdwxyz'
  // Vide : le formulaire l'indique et ne transmet rien.
  envoiFormulaire: '',

  // Lien de prise de rendez-vous (Calendly, Cal.com, etc.).
  // Vide : le bouton mène au formulaire et y coche la demande d'échange.
  lienRendezVous: '',

  // Prix en euros HT, repris sur l'accueil et sur la page « Composer une étude ».
  // Mettre null pour revenir à « Sur devis ».
  tarifs: {
    etude: 1490, // une zone, 12 mois de recherches
    diagnostic: 1990, // les deux relevés, avant et après
    suivi: 790, // par trimestre
    zoneSupplementaire: 290, // par ville, département ou région en plus
    anneeSupplementaire: 190, // par tranche de 12 mois au-delà de la première, une seule fois
  },

  // Textes affichés sur les pages
  textes: {
    EMAIL_CONTACT: '[E-MAIL DE CONTACT]',
    TELEPHONE: '[TÉLÉPHONE]',
    DELAI_SYNTHESE: '[DÉLAI DE RÉPONSE]',
    DELAI_ETUDE: '[DÉLAI DE LIVRAISON]',
    CONDITIONS_PAIEMENT: '[CONDITIONS DE PAIEMENT]',
    OUTILS_COLLECTE: '[SOURCES ET OUTILS UTILISÉS]',
    // Mentions légales et confidentialité
    RAISON_SOCIALE: '[RAISON SOCIALE]',
    FORME_CAPITAL: '[FORME JURIDIQUE ET CAPITAL]',
    ADRESSE: '[ADRESSE DU SIÈGE]',
    SIREN: '[SIREN ET VILLE DU RCS]',
    TVA: '[NUMÉRO DE TVA]',
    DIRECTEUR_PUBLICATION: '[DIRECTEUR DE LA PUBLICATION]',
    HEBERGEUR: '[NOM, ADRESSE ET TÉLÉPHONE DE L’HÉBERGEUR]',
    DUREE_CONSERVATION: '[DURÉE DE CONSERVATION]',
    BASE_LEGALE: '[BASE LÉGALE À CONFIRMER]',
    DESTINATAIRES: '[DESTINATAIRES ET SOUS-TRAITANTS]',
    DATE_MAJ: '[DATE DE MISE À JOUR]',
  },
};
