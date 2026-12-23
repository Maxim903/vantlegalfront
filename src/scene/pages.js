/**
 * Mise en page du rapport à feuilleter, dessinée sur des toiles.
 * Le contenu suit le domaine et la ville choisis dans la démonstration.
 * L'essentiel du propos figure aussi en HTML, à côté du livre.
 */
import { CONTOURS } from './france.js';
import { COULEURS as C } from './couleurs.js';
import { niveauEnMots } from '../donnees.js';

export const PW = 480, PH = 656; // format d'une page, en unités de dessin
const M = 46, LARGE = PW - 2 * M;
const TITRE = 'Besley, Georgia, serif', TEXTE = 'B612, Verdana, sans-serif';
const GRIS = '#465370', FILET = '#C9D1DD';

/* ---------- Outils de dessin ---------- */
const trait = (g, pts, coul, ep) => { g.strokeStyle = coul; g.lineWidth = ep; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
const rect = (g, x, y, w, h, coul) => { g.fillStyle = coul; g.fillRect(x, y, w, h); };
const rond = (g, x, y, r, coul) => { g.fillStyle = coul; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
// Espaces insécables devant la ponctuation haute.
const typo = (t) => t.replace(/ ([:;?!»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');

function mot(g, texte, x, y, { taille = 16, police = TEXTE, gras = 400, coul = C.encre, cote = 'left' } = {}) {
  g.font = `${gras} ${taille}px ${police}`;
  g.fillStyle = coul; g.textAlign = cote;
  g.fillText(typo(texte), x, y);
}
/** Écrit un paragraphe avec retours à la ligne ; renvoie l'ordonnée suivante. */
function paragraphe(g, texte, x, y, { largeur = LARGE, interligne = 25, ...style } = {}) {
  g.font = `${style.gras ?? 400} ${style.taille ?? 16}px ${style.police ?? TEXTE}`;
  let ligne = '';
  for (const m of typo(texte).split(' ')) {
    if (ligne && g.measureText(`${ligne} ${m}`).width > largeur) { mot(g, ligne, x, y, style); y += interligne; ligne = m; } else ligne = ligne ? `${ligne} ${m}` : m;
  }
  mot(g, ligne, x, y, style);
  return y + interligne;
}

/* ---------- Gabarit commun : titre courant, filet, folio ---------- */
function gabarit(g, d, folio) {
  const gauche = folio % 2 === 0;
  mot(g, gauche ? 'Vantedge Legal Intelligence' : `${d.domaine}, ${d.ville}`, gauche ? M : PW - M, 40, { taille: 12, coul: GRIS, cote: gauche ? 'left' : 'right' });
  trait(g, [[M, 52], [PW - M, 52]], FILET, 1);
  mot(g, String(folio), gauche ? M : PW - M, PH - 28, { taille: 14, police: TITRE, gras: 600, cote: gauche ? 'left' : 'right' });
  mot(g, 'Données de démonstration', gauche ? PW - M : M, PH - 28, { taille: 12, gras: 700, coul: C.bordeaux, cote: gauche ? 'right' : 'left' });
}
function pageTexte(titre, corps) {
  return (g, d, folio) => {
    gabarit(g, d, folio);
    let y = paragraphe(g, titre, M, 104, { taille: 31, police: TITRE, gras: 600, interligne: 37 }) + 12;
    for (const p of corps(d)) {
      if (p.note) {
        y += 10;
        trait(g, [[M, y - 20], [M + 70, y - 20]], C.bordeaux, 3);
        mot(g, p.note, M, y + 8, { taille: 16, gras: 700 });
        y = paragraphe(g, p.texte, M, y + 34) + 12;
      } else y = paragraphe(g, p, M, y) + 12;
    }
  };
}
const legende = (g, texte) => paragraphe(g, texte, M, 88, { taille: 17, police: TITRE, gras: 600, interligne: 23 });

/* ---------- Les cinq doubles pages : [texte à gauche, figure à droite] ---------- */
export const DOUBLES = [
  [
    pageTexte('Ce que les justiciables recherchent', (d) => [
      `Cette partie classe les thèmes recherchés sur Google. Périmètre : ${d.domaine.toLowerCase()}, ${d.ville}.`,
      'Un même thème réunit plusieurs formulations. Nous conservons les mots du public, même imprécis en droit.',
      { note: 'Lecture', texte: `« ${d.themes[0].nom} » arrive en tête. Ce rang indique un intérêt, pas un nombre de dossiers.` },
    ]),
    (g, d, folio) => {
      gabarit(g, d, folio);
      legende(g, 'Figure 1. Demande par thème');
      d.themes.forEach((t, i) => {
        const y = 138 + i * 76;
        mot(g, t.nom, M, y, { taille: 15 });
        mot(g, niveauEnMots(t.valeur), PW - M, y, { taille: 14, coul: GRIS, cote: 'right' });
        rect(g, M, y + 12, LARGE, 18, '#E6EAF0');
        rect(g, M, y + 12, LARGE * t.valeur, 18, t.tendance === 'hausse' ? C.bordeaux : C.ardoise);
      });
    },
  ],
  [
    pageTexte('Les sujets qui montent', (d) => [
      'La tendance compare deux périodes de même durée. Elle distingue les thèmes en hausse, stables ou en baisse.',
      `« ${d.hausse} » progresse. « ${d.baisse} » recule. Les autres thèmes restent stables.`,
      { note: 'Précaution', texte: 'Une hausse peut suivre une réforme ou une actualité. L’étude la constate. Elle ne prédit pas la suite.' },
    ]),
    (g, d, folio) => {
      gabarit(g, d, folio);
      legende(g, 'Figure 2. Évolution de la demande');
      for (let i = 0; i < 6; i++) trait(g, [[M, 150 + i * 76], [PW - M, 150 + i * 76]], '#DDE2EA', 1.5);
      const courbe = (f) => Array.from({ length: 30 }, (_, i) => [M + (i / 29) * LARGE, f(i / 29)]);
      [[0, 390], [2, 452]].forEach(([k, y]) => trait(g, courbe((t) => y + 9 * Math.sin(t * 13 + k) + 5 * Math.sin(t * 31 + k)), '#93A3BC', 3));
      trait(g, courbe((t) => 330 + 170 * t ** 1.4 + 5 * Math.sin(t * 24)), C.encre, 3);
      trait(g, courbe((t) => 500 - 310 * t ** 2.2 + 7 * Math.sin(t * 19) * (1 - t)), C.bordeaux, 6);
      rond(g, PW - M, 190, 8, C.bordeaux);
      mot(g, d.hausse, PW - M - 18, 184, { taille: 15, gras: 700, coul: C.bordeaux, cote: 'right' });
      mot(g, d.baisse, PW - M, 522, { taille: 14, coul: C.encre, cote: 'right' });
      mot(g, 'Période de référence', M, 562, { taille: 13, coul: GRIS });
      mot(g, 'Période étudiée', PW - M, 562, { taille: 13, coul: GRIS, cote: 'right' });
    },
  ],
  [
    pageTexte('Les sites visibles', () => [
      'Nous relevons les sites affichés pour chaque thème, puis nous les rangeons par famille : cabinets, annuaires, sites publics.',
      'Le rapport montre où les cabinets apparaissent, et où ils sont absents.',
      { note: 'Précaution', texte: 'L’affichage varie selon le lieu, l’appareil et le moment. Chaque relevé est donc daté et localisé.' },
    ]),
    (g, d, folio) => {
      gabarit(g, d, folio);
      legende(g, 'Figure 3. Familles de sites affichés');
      const familles = [['Cabinets', C.bordeaux], ['Annuaires', C.ardoise], ['Sites publics', C.encre]];
      d.themes.forEach((t, j) => {
        const y = 142 + j * 62;
        mot(g, t.nom, M, y, { taille: 13.5 });
        for (let i = 0; i < 10; i++) {
          const k = (i * 7 + j * 5 + t.nom.length) % 10; // répartition fictive
          rect(g, M + i * 39.2, y + 9, 35, 24, familles[k < 2 ? 0 : k < 6 ? 1 : 2][1]);
        }
      });
      let x = M;
      for (const [nom, coul] of familles) { rect(g, x, 534, 14, 14, coul); mot(g, nom, x + 21, 546, { taille: 14 }); x += 48 + g.measureText(nom).width; }
      mot(g, 'De gauche à droite : du premier au dixième résultat', M, 578, { taille: 12.5, coul: GRIS });
    },
  ],
  [
    pageTexte('Les réponses de l’IA de Google', () => [
      'Pour chaque question, nous notons si une réponse rédigée par l’IA s’affiche, ce qu’elle dit et qui elle cite.',
      'Un site bien classé n’est pas toujours cité. L’étude compare les deux listes.',
      { note: 'Précaution', texte: 'La réponse peut changer d’un jour à l’autre. Nous conservons le texte relevé et sa date.' },
    ]),
    (g, d, folio) => {
      gabarit(g, d, folio);
      legende(g, 'Figure 4. D’une question à ses sources');
      mot(g, 'Question posée', M, 128, { taille: 13, coul: GRIS });
      mot(g, `« ${d.themes[0].nom.toLowerCase()} : quels sont mes droits »`, M, 153, { taille: 15.5, gras: 700 });
      trait(g, [[M, 170], [PW - M, 170]], C.encre, 2);
      mot(g, 'Réponse de l’IA', M, 206, { taille: 13, coul: GRIS });
      paragraphe(g, '[Texte de la réponse relevée, reproduit à l’identique avec sa date]', M, 231, { taille: 15.5, interligne: 24 });
      trait(g, [[M, 284], [PW - M, 284]], FILET, 1.5);
      mot(g, 'Sources', M, 318, { taille: 13, coul: GRIS });
      [['Site public', 'Cité en premier'], ['Annuaire juridique', 'Cité'], ['Site d’information', 'Cité'], ['Cabinet d’avocat', 'Affiché, non cité']].forEach(([nom, etat], i) => {
        const y = 352 + i * 50, absent = i === 3;
        mot(g, nom, M, y, { taille: 15.5 });
        mot(g, etat, PW - M, y, { taille: 14, gras: absent ? 700 : 400, coul: absent ? C.bordeaux : GRIS, cote: 'right' });
        trait(g, [[M, y + 16], [PW - M, y + 16]], FILET, 1);
      });
    },
  ],
  [
    pageTexte('La méthode et ses limites', () => [
      'Chaque résultat est accompagné de sa source, de sa date et d’un degré de confiance.',
      'Les volumes sont des estimations. Ils donnent un ordre de grandeur, pas un décompte.',
      { note: 'À retenir', texte: 'Une recherche n’est pas un dossier. L’étude éclaire une décision, elle ne la remplace pas.' },
    ]),
    (g, d, folio) => {
      gabarit(g, d, folio);
      legende(g, 'Figure 5. Estimation et marge d’incertitude');
      d.themes.forEach((t, i) => {
        const y = 150 + i * 66, x = M + 60 + t.valeur * (LARGE - 120), m = 22 + (1 - t.valeur) * 38;
        mot(g, t.nom, M, y - 14, { taille: 14 });
        trait(g, [[M, y + 6], [PW - M, y + 6]], '#DDE2EA', 1.5);
        trait(g, [[x - m, y + 6], [x + m, y + 6]], C.ardoise, 5);
        for (const s of [-m, m]) trait(g, [[x + s, y - 2], [x + s, y + 14]], C.ardoise, 4);
        rond(g, x, y + 6, 7, C.encre);
      });
      mot(g, 'Plus le trait est long, moins l’estimation est sûre', M, 566, { taille: 13, coul: GRIS });
    },
  ],
];

export function couverture(g, d) {
  mot(g, 'Vantedge Legal Intelligence', M, 66, { taille: 17, police: TITRE, gras: 600, coul: C.parchemin });
  trait(g, [[M, 84], [PW - M, 84]], C.laiton, 1.5);
  let y = paragraphe(g, 'Étude de marché juridique', M, 146, { taille: 38, police: TITRE, gras: 600, interligne: 44, coul: '#fff' }) + 6;
  y = paragraphe(g, d.domaine, M, y, { taille: 20, coul: C.parchemin });
  mot(g, d.ville, M, y + 4, { taille: 20, coul: C.parchemin });
  for (const c of CONTOURS) trait(g, [...c, c[0]].map(([x, z]) => [PW / 2 + 70 + x * 25, 432 + z * 25]), C.laiton, 1.6);
  mot(g, 'Exemple. Données de démonstration', M, PH - 36, { taille: 13, coul: C.parchemin });
}
