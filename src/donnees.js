/**
 * DONNÉES DE DÉMONSTRATION
 * Les thèmes sont réels, les niveaux sont fictifs : ils sont tirés d'un calcul
 * arbitraire à partir du nom du domaine et de la ville. Ils ne décrivent aucun
 * marché. Le site l'affiche partout où ils apparaissent.
 */
export const DOMAINES = {
  travail: { nom: 'Droit du travail', themes: ['Licenciement', 'Rupture conventionnelle', 'Harcèlement moral', 'Prud’hommes', 'Heures supplémentaires', 'Inaptitude'] },
  famille: { nom: 'Droit de la famille', themes: ['Divorce', 'Garde d’enfants', 'Pension alimentaire', 'Succession', 'Séparation', 'Adoption'] },
  immobilier: { nom: 'Droit immobilier', themes: ['Bail d’habitation', 'Loyers impayés', 'Vices cachés', 'Copropriété', 'Troubles de voisinage', 'Expulsion'] },
  penal: { nom: 'Droit pénal', themes: ['Garde à vue', 'Dépôt de plainte', 'Permis de conduire', 'Comparution immédiate', 'Casier judiciaire', 'Violences'] },
  affaires: { nom: 'Droit des affaires', themes: ['Création de société', 'Factures impayées', 'Bail commercial', 'Cession de fonds', 'Procédure collective', 'Litige entre associés'] },
  etrangers: { nom: 'Droit des étrangers', themes: ['Titre de séjour', 'Naturalisation', 'Regroupement familial', 'Obligation de quitter', 'Droit d’asile', 'Visa'] },
};

/** Thèmes du récit : plusieurs domaines à la fois, autour de Lyon. */
export const RECIT = [
  { nom: 'Bail d’habitation', valeur: 0.55, tendance: 'hausse' },
  { nom: 'Licenciement', valeur: 0.85, tendance: 'stable' },
  { nom: 'Divorce', valeur: 0.75, tendance: 'stable' },
  { nom: 'Succession', valeur: 0.5, tendance: 'stable' },
  { nom: 'Garde d’enfants', valeur: 0.35, tendance: 'stable' },
  { nom: 'Permis de conduire', valeur: 0.42, tendance: 'stable' },
];

/** Nombre pseudo-aléatoire stable (0 à 1) à partir d'un texte. */
export function tirage(texte) {
  let h = 2166136261;
  for (const c of texte) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Six thèmes, leur niveau et leur tendance, du plus au moins recherché. */
export function lireThemes(domaine, ville, noms = DOMAINES[domaine].themes) {
  const themes = noms.map((nom, i) => ({
    nom,
    valeur: 0.12 + 0.7 * tirage(`${domaine}/${ville}/${nom}`) + 0.18 * (1 - i / 5),
    tendance: 'stable',
  })).sort((a, b) => b.valeur - a.valeur);
  // Un seul sujet en hausse et un en baisse : la lecture reste claire.
  const hausse = Math.floor(tirage(`hausse/${domaine}/${ville}`) * 4);
  themes[hausse].tendance = 'hausse';
  themes[(hausse + 2 + Math.floor(tirage(`baisse/${domaine}/${ville}`) * 3)) % 6].tendance = 'baisse';
  return themes;
}

/** Niveau (0 à 1) d'une ville pour un domaine, vue de France entière. */
export const lireVille = (domaine, ville) =>
  Math.min(1, 0.15 + 0.6 * tirage(`${domaine}@${ville}`) + (ville === 'paris' ? 0.35 : 0));

export const niveauEnMots = (v) => (v > 0.72 ? 'Très forte' : v > 0.52 ? 'Forte' : v > 0.32 ? 'Moyenne' : 'Faible');
