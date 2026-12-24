/**
 * CE QUI EST PROPOSÉ À LA VENTE : domaines, thèmes et territoires.
 * Modifiable librement. Les clés des domaines figurent dans les liens : évitez de les renommer.
 */
import { DOMAINES as DEMO } from './donnees.js';

const plus = (id, ...themes) => ({ nom: DEMO[id].nom, themes: [...DEMO[id].themes, ...themes] });
export const DOMAINES = {
  travail: plus('travail', 'Discrimination', 'Accident du travail'),
  famille: plus('famille', 'Autorité parentale', 'Tutelle et curatelle'),
  immobilier: plus('immobilier', 'Travaux et malfaçons', 'Permis de construire'),
  penal: plus('penal', 'Escroquerie', 'Stupéfiants'),
  affaires: plus('affaires', 'Concurrence déloyale', 'Rupture de contrat'),
  etrangers: plus('etrangers', 'Carte de résident', 'Refus de séjour'),
  dommage: { nom: 'Dommage corporel', themes: ['Accident de la route', 'Erreur médicale', 'Indemnisation', 'Expertise médicale', 'Agression', 'Préjudice corporel', 'Accident de la vie', 'Refus d’assurance'] },
  consommation: { nom: 'Droit de la consommation', themes: ['Surendettement', 'Crédit à la consommation', 'Litige avec un vendeur', 'Démarchage', 'Garantie légale', 'Fraude bancaire', 'Résiliation de contrat', 'Achat de véhicule'] },
  fiscal: { nom: 'Droit fiscal', themes: ['Contrôle fiscal', 'Redressement', 'Impôt sur le revenu', 'Droits de succession', 'Plus-value immobilière', 'TVA', 'Réclamation', 'Résidence fiscale'] },
  social: { nom: 'Sécurité sociale', themes: ['Arrêt de travail', 'Invalidité', 'Maladie professionnelle', 'Handicap', 'Contrôle Urssaf', 'Retraite', 'Indemnités journalières', 'Trop-perçu'] },
  public: { nom: 'Droit public et urbanisme', themes: ['Recours administratif', 'Permis de construire', 'Fonction publique', 'Expropriation', 'Marchés publics', 'Plan local d’urbanisme', 'Sanction disciplinaire', 'Responsabilité hospitalière'] },
  numerique: { nom: 'Propriété intellectuelle et numérique', themes: ['Dépôt de marque', 'Contrefaçon', 'Droit d’auteur', 'Données personnelles', 'Diffamation en ligne', 'Droit à l’image', 'Avis en ligne', 'Contrat informatique'] },
};

/**
 * Enquête Viavoice pour le Conseil national des barreaux, juin 2026 (pages 12, 25 et 33).
 * criteres : les trois premiers du choix final ; specialise : part cherchant un avocat spécialisé
 * ou ayant un domaine principal ; indicatif : base faible signalée par l'institut.
 * Les domaines sans équivalent dans l'enquête n'y figurent pas.
 */
export const REPERES = {
  famille: { criteres: ['l’expertise', 'l’écoute', 'la clarté des explications'], specialise: 70 },
  penal: { criteres: ['l’expertise', 'la clarté des explications', 'la confiance'], specialise: 59 },
  immobilier: { criteres: ['l’expertise', 'l’écoute', 'la clarté des explications'], specialise: 66 },
  travail: { criteres: ['l’expertise', 'la confiance', 'l’écoute'], specialise: 83 },
  dommage: { criteres: ['l’expertise', 'la clarté des explications', 'la stratégie proposée'], specialise: 65 },
  affaires: { criteres: ['l’expertise', 'l’écoute', 'la confiance'], specialise: 59, indicatif: true },
  fiscal: { criteres: ['l’expertise', 'l’écoute', 'l’honnêteté'], specialise: 71, indicatif: true },
  etrangers: { criteres: ['l’expertise', 'l’écoute', 'la confiance'], specialise: 79, indicatif: true },
  public: { criteres: ['l’expertise', 'l’écoute', 'la confiance'], specialise: 79, indicatif: true },
};

/** Villes suggérées : [longitude, latitude]. Toute autre commune peut être saisie. */
export const VILLES = {
  Paris: [2.352, 48.857], Marseille: [5.37, 43.297], Lyon: [4.835, 45.758], Toulouse: [1.444, 43.605], Nice: [7.262, 43.71],
  Nantes: [-1.554, 47.218], Montpellier: [3.877, 43.611], Strasbourg: [7.752, 48.573], Bordeaux: [-0.58, 44.838], Lille: [3.057, 50.629],
  Rennes: [-1.678, 48.117], Toulon: [5.93, 43.125], Reims: [4.032, 49.258], 'Saint-Étienne': [4.387, 45.44], 'Le Havre': [0.108, 49.494],
  Dijon: [5.042, 47.322], Grenoble: [5.724, 45.188], Angers: [-0.554, 47.478], Nîmes: [4.36, 43.837], 'Clermont-Ferrand': [3.087, 45.777],
  'Aix-en-Provence': [5.447, 43.53], 'Le Mans': [0.199, 48.006], Brest: [-4.486, 48.39], Tours: [0.685, 47.394], Amiens: [2.296, 49.894],
  Annecy: [6.129, 45.899], Limoges: [1.261, 45.834], Metz: [6.176, 49.119], Perpignan: [2.895, 42.699], Besançon: [6.024, 47.238],
  Orléans: [1.909, 47.903], Rouen: [1.1, 49.443], Mulhouse: [7.339, 47.75], Caen: [-0.371, 49.183], Nancy: [6.184, 48.692],
  Avignon: [4.806, 43.949], Poitiers: [0.34, 46.58], 'La Rochelle': [-1.152, 46.16], Pau: [-0.371, 43.295], Bayonne: [-1.475, 43.493],
  Troyes: [4.074, 48.297], Chambéry: [5.918, 45.564], Lorient: [-3.37, 47.748], Quimper: [-4.098, 47.996], Valence: [4.892, 44.933],
  Ajaccio: [8.738, 41.919], Bastia: [9.45, 42.7], Versailles: [2.13, 48.804], Bourges: [2.399, 47.081], Agen: [0.62, 44.203],
};

export const REGIONS = ['Auvergne-Rhône-Alpes', 'Bourgogne-Franche-Comté', 'Bretagne', 'Centre-Val de Loire', 'Corse', 'Grand Est', 'Guadeloupe', 'Guyane', 'Hauts-de-France', 'Île-de-France', 'La Réunion', 'Martinique', 'Mayotte', 'Normandie', 'Nouvelle-Aquitaine', 'Occitanie', 'Pays de la Loire', 'Provence-Alpes-Côte d’Azur'];

export const DEPARTEMENTS = 'Ain (01);Aisne (02);Allier (03);Alpes-de-Haute-Provence (04);Hautes-Alpes (05);Alpes-Maritimes (06);Ardèche (07);Ardennes (08);Ariège (09);Aube (10);Aude (11);Aveyron (12);Bouches-du-Rhône (13);Calvados (14);Cantal (15);Charente (16);Charente-Maritime (17);Cher (18);Corrèze (19);Corse-du-Sud (2A);Haute-Corse (2B);Côte-d’Or (21);Côtes-d’Armor (22);Creuse (23);Dordogne (24);Doubs (25);Drôme (26);Eure (27);Eure-et-Loir (28);Finistère (29);Gard (30);Haute-Garonne (31);Gers (32);Gironde (33);Hérault (34);Ille-et-Vilaine (35);Indre (36);Indre-et-Loire (37);Isère (38);Jura (39);Landes (40);Loir-et-Cher (41);Loire (42);Haute-Loire (43);Loire-Atlantique (44);Loiret (45);Lot (46);Lot-et-Garonne (47);Lozère (48);Maine-et-Loire (49);Manche (50);Marne (51);Haute-Marne (52);Mayenne (53);Meurthe-et-Moselle (54);Meuse (55);Morbihan (56);Moselle (57);Nièvre (58);Nord (59);Oise (60);Orne (61);Pas-de-Calais (62);Puy-de-Dôme (63);Pyrénées-Atlantiques (64);Hautes-Pyrénées (65);Pyrénées-Orientales (66);Bas-Rhin (67);Haut-Rhin (68);Rhône (69);Haute-Saône (70);Saône-et-Loire (71);Sarthe (72);Savoie (73);Haute-Savoie (74);Paris (75);Seine-Maritime (76);Seine-et-Marne (77);Yvelines (78);Deux-Sèvres (79);Somme (80);Tarn (81);Tarn-et-Garonne (82);Var (83);Vaucluse (84);Vendée (85);Vienne (86);Haute-Vienne (87);Vosges (88);Yonne (89);Territoire de Belfort (90);Essonne (91);Hauts-de-Seine (92);Seine-Saint-Denis (93);Val-de-Marne (94);Val-d’Oise (95);Guadeloupe (971);Martinique (972);Guyane (973);La Réunion (974);Mayotte (976)'.split(';');

/** Position d'une ville sur le contour de src/scene/france.js (Lambert 93, 1 unité = 100 km). */
const rad = Math.PI / 180, e = 0.0818191910428158;
const m = (p) => Math.cos(p) / Math.sqrt(1 - e ** 2 * Math.sin(p) ** 2);
const t = (p) => Math.tan(Math.PI / 4 - p / 2) / ((1 - e * Math.sin(p)) / (1 + e * Math.sin(p))) ** (e / 2);
const n = Math.log(m(44 * rad) / m(49 * rad)) / Math.log(t(44 * rad) / t(49 * rad));
const k = (63.78137 * m(44 * rad)) / (n * t(44 * rad) ** n);
export function placer([lon, lat]) {
  const r = k * t(lat * rad) ** n, a = n * (lon - 3) * rad;
  return [r * Math.sin(a) + 0.35, r * Math.cos(a) - k * t(46.5 * rad) ** n];
}
