/**
 * LE SEUL FICHIER À REMPLIR AVANT LA MISE EN LIGNE.
 * Tant qu'une valeur est vide, le site affiche son nom entre [CROCHETS]
 * ou désactive proprement la fonction concernée.
 */
export default {
  // Adresse finale, sans barre à la fin. Exemple : 'https://www.votre-domaine.fr'
  // Active l'adresse canonique, l'aperçu sur les réseaux, sitemap.xml et robots.txt.
  url: '',

  // Adresse du service qui reçoit le formulaire (envoi en JSON, méthode POST).
  // Vide : le formulaire l'indique et ne transmet rien.
  envoiFormulaire: '',

  // Lien de prise de rendez-vous (Calendly, Cal.com, etc.).
  // Vide : le bouton mène au formulaire et y coche la demande d'échange.
  lienRendezVous: '',

  // Textes affichés sur les pages
  textes: {
    EMAIL_CONTACT: '[E-MAIL DE CONTACT]',
    TELEPHONE: '[TÉLÉPHONE]',
    PRIX_ETUDE: 'Sur devis',
    PRIX_DIAGNOSTIC: 'Sur devis',
    PRIX_SUIVI: 'Sur devis',
    DELAI_SYNTHESE: '[DÉLAI DE RÉPONSE]',
    DELAI_ETUDE: '[DÉLAI DE LIVRAISON]',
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
