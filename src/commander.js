/**
 * Page « Composer une étude ». Un seul état, « etude », que chaque réglage modifie ;
 * afficher() met ensuite à jour la couverture, le prix, l'exemple et l'adresse de la page.
 */
import config from '../site.config.js';
import { $, brancherFormulaire } from './commun.js';
import { DEPARTEMENTS, DOMAINES, REGIONS, REPERES, VILLES, placer } from './catalogue.js';
import { lireThemes } from './donnees.js';
import { CONTOURS } from './scene/france.js';
import { DOUBLES, PH, PW } from './scene/pages.js';
import { COULEURS } from './scene/couleurs.js';

const MAX_ZONES = 5, MAX_THEMES = 12, HISTORIQUE = 36; // mois proposés, hors année de comparaison
const FORMULES = { etude: 'Étude complète', diagnostic: 'Diagnostic avant/après', suivi: 'Suivi trimestriel' };
const NIVEAUX = {
  ville: { nom: 'une ville', liste: Object.keys(VILLES).sort((a, b) => a.localeCompare(b, 'fr')), libre: true },
  departement: { nom: 'un département', liste: DEPARTEMENTS },
  region: { nom: 'une région', liste: REGIONS },
  france: { liste: [] },
};
const radio = (nom) => document.querySelector(`[name=${nom}]:checked`).value;
const cocher = (nom, valeur) => { const r = [...document.querySelectorAll(`[name=${nom}]`)].find((x) => x.value === valeur); if (r) r.checked = true; return !!r; };
const simple = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, ' ').replace(/-/g, ' ').toLowerCase().trim();
const majuscule = (t) => t[0].toUpperCase() + t.slice(1);
const element = (balise, texte, props = {}) => Object.assign(document.createElement(balise), { textContent: texte, ...props });
const euros = (n) => `${n.toLocaleString('fr-FR')}\u00a0€`;

/* ---------- Mois : le dernier mois complet sert de repère ---------- */
const jour = new Date();
const mois = (recul) => new Date(jour.getFullYear(), jour.getMonth() - 1 - recul, 1);
const nomMois = (recul) => mois(recul).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
const codeMois = (recul) => { const d = mois(recul); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
for (let r = 0; r < HISTORIQUE; r++) {
  $('#debut').add(new Option(nomMois(r), r));
  $('#fin').add(new Option(nomMois(r), r));
}
$('#debut').value = 5;

/* ---------- État, repris de l'adresse ---------- */
const etude = { themes: [], ajoutes: [], zones: { ville: ['Lyon'], departement: [], region: [], france: [] } };
for (const [id, d] of Object.entries(DOMAINES)) $('#choix-domaine').add(new Option(d.nom, id));

const adresse = new URLSearchParams(location.search);
const liste = (cle) => (adresse.get(cle) ?? '').split('|').map((t) => t.trim().slice(0, 60)).filter(Boolean);
cocher('formule', adresse.get('formule'));
if (Object.hasOwn(DOMAINES, adresse.get('domaine'))) $('#choix-domaine').value = adresse.get('domaine');
if (cocher('niveau', adresse.get('niveau')) || adresse.has('zones')) {
  const n = radio('niveau');
  const zones = [...new Set(liste('zones').map((z) => reconnaitre(z, n)).filter(Boolean))].slice(0, MAX_ZONES);
  if (zones.length || adresse.has('zones')) etude.zones[n] = zones;
}
const themesDomaine = () => DOMAINES[$('#choix-domaine').value].themes;
const demandes = liste('themes').slice(0, MAX_THEMES + 8);
etude.ajoutes = demandes.filter((t) => !themesDomaine().includes(t)).slice(0, MAX_THEMES - themesDomaine().length);
etude.themes = demandes.length ? [...themesDomaine(), ...etude.ajoutes].filter((t) => demandes.includes(t)) : [...themesDomaine()];
cocher('periode', adresse.get('periode'));
for (const [cle, id] of [['du', '#debut'], ['au', '#fin']]) {
  const o = [...$(id).options].find((x) => codeMois(+x.value) === adresse.get(cle));
  if (o) $(id).value = o.value;
}
if (adresse.get('comparer') === 'non') $('#comparaison').checked = false;

/* ---------- Thèmes ---------- */
function dessinerThemes() {
  $('#themes').replaceChildren(...[...themesDomaine(), ...etude.ajoutes].map((t) => {
    const l = element('label', ''), c = element('input', '', { type: 'checkbox', value: t, checked: etude.themes.includes(t) });
    l.append(c, element('span', t));
    return l;
  }));
}
$('#themes').addEventListener('change', () => { etude.themes = [...document.querySelectorAll('#themes :checked')].map((c) => c.value); afficher(); });
$('#tous-themes').addEventListener('click', () => {
  etude.themes = etude.themes.length ? [] : [...themesDomaine(), ...etude.ajoutes];
  dessinerThemes(); afficher();
});
function ajouterTheme() {
  const champ = $('#autre-theme'), t = champ.value.trim();
  if (!t) { champ.focus(); return; }
  const tous = [...themesDomaine(), ...etude.ajoutes], connu = tous.find((x) => simple(x) === simple(t));
  if (!connu && tous.length >= MAX_THEMES) { afficher(); $('#compte-themes').textContent = `Une étude compte ${MAX_THEMES} thèmes au plus.`; return; }
  if (!connu) etude.ajoutes.push(majuscule(t));
  if (!etude.themes.includes(connu ?? majuscule(t))) etude.themes.push(connu ?? majuscule(t));
  champ.value = ''; champ.focus();
  dessinerThemes(); afficher();
}
$('#choix-domaine').addEventListener('change', () => { etude.ajoutes = []; etude.themes = [...themesDomaine()]; dessinerThemes(); afficher(); });

/* ---------- Territoire ---------- */
/** Nom exact d'un territoire ; une ville hors liste est acceptée telle quelle. */
function reconnaitre(texte, niveau) {
  const s = simple(texte);
  if (!s) return null;
  const { liste: noms, libre } = NIVEAUX[niveau];
  return noms.find((n) => simple(n) === s) ?? noms.find((n) => simple(n.replace(/ \(.*/, '')) === s) ?? noms.find((n) => n.endsWith(`(${texte.trim().toUpperCase()})`)) ?? (libre ? majuscule(texte.trim()) : null);
}
let erreurZone = '';
function dessinerZones() {
  const n = radio('niveau');
  $('#choix-zones').hidden = n === 'france';
  if (n !== 'france') $('#nom-zone').textContent = `Ajouter ${NIVEAUX[n].nom}`;
  $('#suggestions').replaceChildren(...NIVEAUX[n].liste.map((v) => element('option', '', { value: v })));
  $('#zones').replaceChildren(...etude.zones[n].map((z) => {
    const li = element('li', ''), b = element('button', 'Retirer', { type: 'button', className: 'texte' });
    b.setAttribute('aria-label', `Retirer ${z}`);
    b.addEventListener('click', () => { etude.zones[n] = etude.zones[n].filter((x) => x !== z); erreurZone = ''; dessinerZones(); afficher(); $('#zone').focus(); });
    li.append(element('span', z), b);
    return li;
  }));
}
function ajouterZone() {
  const n = radio('niveau'), champ = $('#zone'), zones = etude.zones[n];
  if (!champ.value.trim()) { champ.focus(); return; }
  const z = reconnaitre(champ.value, n);
  if (!z) erreurZone = `Ce nom n’est pas reconnu. Choisissez ${NIVEAUX[n].nom} dans la liste.`;
  else if (zones.includes(z)) { erreurZone = ''; champ.value = ''; }
  else if (zones.length >= MAX_ZONES) erreurZone = `Une étude compare ${MAX_ZONES} territoires au plus.`;
  else { erreurZone = ''; zones.push(z); champ.value = ''; }
  champ.focus();
  dessinerZones(); afficher();
}
for (const [champ, bouton, action] of [['#zone', '#ajouter-zone', ajouterZone], ['#autre-theme', '#ajouter-theme', ajouterTheme]]) {
  $(bouton).addEventListener('click', action);
  $(champ).addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); action(); } });
}
$('#niveaux').addEventListener('change', () => { erreurZone = ''; $('#zone').value = ''; dessinerZones(); afficher(); });

/* ---------- Temporalité ---------- */
function lirePeriode() {
  const p = radio('periode');
  const debut = p === 'dates' ? +$('#debut').value : +p - 1, fin = p === 'dates' ? +$('#fin').value : 0;
  return { debut, fin, duree: debut - fin + 1, juste: debut >= fin };
}

/* ---------- Prix ---------- */
function calculerPrix(formule, nbZones, duree) {
  const t = config.tarifs, annees = Math.max(0, Math.ceil(duree / 12) - 1), sup = Math.max(0, nbZones - 1);
  const connus = t[formule] != null && (!sup || t.zoneSupplementaire != null) && (!annees || t.anneeSupplementaire != null);
  if (!connus) return { total: 'Sur devis', detail: 'Prix et délai confirmés avant tout engagement.' };
  const lignes = [`Base ${euros(t[formule])}`], historique = annees * (t.anneeSupplementaire ?? 0);
  if (sup) lignes.push(`${sup} territoire${sup > 1 ? 's' : ''} en plus ${euros(sup * t.zoneSupplementaire)}`);
  let somme = t[formule] + sup * (t.zoneSupplementaire ?? 0), avant = '', apres = '';
  // Suivi : l'historique est relevé une fois, il ne se paie pas à chaque trimestre.
  if (formule === 'suivi') {
    avant = 'Par trimestre. ';
    if (annees) apres = ` Historique ${euros(historique)}, une seule fois.`;
  } else if (annees) { somme += historique; lignes.push(`historique ${euros(historique)}`); }
  return { total: `${euros(somme)} HT`, detail: `${avant}${lignes.join(', ')}.${apres} À confirmer par devis.` };
}

/* ---------- Carte de la couverture ---------- */
const SVG = 'http://www.w3.org/2000/svg';
const svg = (nom, attrs) => { const el = document.createElementNS(SVG, nom); for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v); return el; };
const contour = svg('path', { d: CONTOURS.map((c) => `M${c.map((p) => p.join(' ')).join('L')}Z`).join('') });
function dessinerCarte(niveau, zones) {
  const carte = $('#carte');
  carte.classList.toggle('plein', niveau === 'france');
  carte.replaceChildren(contour);
  if (niveau !== 'ville') return;
  const poses = [];
  for (const z of zones) {
    if (!VILLES[z]) continue; // commune hors liste : nommée sur la couverture, sans point
    const [x, y] = placer(VILLES[z]);
    // Le nom s'écrit vers l'intérieur du pays, ou de l'autre côté si la place est prise.
    let gauche = x > 0.8;
    if (poses.some((p) => p.gauche === gauche && Math.abs(p.y - y) < 0.75 && Math.abs(p.x - x) < 3)) gauche = !gauche;
    poses.push({ x, y, gauche });
    carte.append(svg('circle', { cx: x, cy: y, r: 0.16 }));
    const t = svg('text', { x: x + (gauche ? -0.32 : 0.32), y: y + 0.25, 'text-anchor': gauche ? 'end' : 'start' });
    t.textContent = z;
    carte.append(t);
  }
}

/* ---------- Exemple de rapport ---------- */
let partie = 0;
const boutons = [...document.querySelectorAll('#parties button')], toiles = [...document.querySelectorAll('.double canvas')];
boutons.forEach((b, i) => b.addEventListener('click', () => { partie = i; boutons.forEach((x, j) => x.setAttribute('aria-pressed', j === i)); dessinerExemple(); }));
function dessinerExemple() {
  const domaine = $('#choix-domaine').value, { lieuCourt } = decrire();
  // Six thèmes au plus sur une page ; complétés par ceux du domaine si le choix est court.
  const noms = [...new Set([...etude.themes, ...themesDomaine()])].slice(0, 6);
  const themes = lireThemes(domaine, lieuCourt, noms);
  const d = { domaine: DOMAINES[domaine].nom, ville: lieuCourt, themes, hausse: themes.find((t) => t.tendance === 'hausse').nom, baisse: themes.find((t) => t.tendance === 'baisse').nom };
  const echelle = Math.min(2, devicePixelRatio || 1) * 1.15;
  toiles.forEach((toile, i) => {
    toile.width = PW * echelle; toile.height = PH * echelle;
    const g = toile.getContext('2d');
    g.scale(echelle, echelle);
    g.fillStyle = COULEURS.papier; g.fillRect(0, 0, PW, PH);
    DOUBLES[partie][i](g, d, partie * 2 + 2 + i);
  });
  $('#double').setAttribute('aria-label', `Exemple de double page, partie ${partie + 1} : ${boutons[partie].textContent}. Données de démonstration.`);
}

/* ---------- Description en mots, puis affichage ---------- */
const enumerer = (t) => (t.length > 1 ? `${t.slice(0, -1).join(', ')} et ${t.at(-1)}` : t[0] ?? '');
function decrire() {
  const formule = radio('formule'), niveau = radio('niveau'), zones = etude.zones[niveau], periode = lirePeriode();
  const lieu = niveau === 'france' ? 'France entière' : enumerer(zones);
  const tous = etude.themes.length === themesDomaine().length + etude.ajoutes.length;
  return {
    formule, niveau, zones, periode, lieu,
    lieuCourt: niveau === 'france' ? 'France entière' : zones[0]?.replace(/ \(.*/, '') ?? 'Votre territoire',
    domaine: DOMAINES[$('#choix-domaine').value].nom,
    themes: !etude.themes.length ? 'À choisir' : tous && !etude.ajoutes.length ? `Les ${etude.themes.length} thèmes du domaine` : etude.themes.length > 3 ? `${etude.themes.slice(0, 2).join(', ')} et ${etude.themes.length - 2} autres` : enumerer(etude.themes),
    dates: !periode.juste ? 'À corriger' : periode.duree === 1 ? majuscule(nomMois(periode.fin)) : `${majuscule(nomMois(periode.debut))} à ${nomMois(periode.fin)}`,
  };
}
function precision(formule) {
  if (formule === 'suivi') return `, ${$('#duree').value} éditions`;
  if (formule === 'diagnostic') return `, ${$('#changement').value.toLowerCase()}`;
  return '';
}
function afficher() {
  const d = decrire(), nb = etude.themes.length;
  $('#reglage-diagnostic').hidden = d.formule !== 'diagnostic';
  $('#reglage-suivi').hidden = d.formule !== 'suivi';
  $('#dates').hidden = radio('periode') !== 'dates';
  $('#site-statut').textContent = d.formule === 'diagnostic' ? '(nécessaire)' : '(facultatif)';

  const date = $('#date-changement').value, aujourdhui = `${jour.getFullYear()}-${String(jour.getMonth() + 1).padStart(2, '0')}-${String(jour.getDate()).padStart(2, '0')}`;
  const passe = !!date && date <= aujourdhui;
  $('#aide-date').textContent = passe ? 'Cette date est passée : seules les recherches pourront être comparées. Les sites visibles et l’IA n’auront pas de relevé « avant ».' : 'Le relevé « avant » doit être fait avant cette date.';
  $('#aide-date').classList.toggle('alerte', passe);

  $('#compte-themes').textContent = nb ? `${nb} thème${nb > 1 ? 's' : ''} retenu${nb > 1 ? 's' : ''}` : 'Choisissez au moins un thème.';
  $('#compte-themes').classList.toggle('alerte', !nb);
  $('#tous-themes').textContent = nb ? 'Tout décocher' : 'Tout cocher';

  const sansZone = d.niveau !== 'france' && !d.zones.length;
  $('#aide-zone').textContent = erreurZone || (sansZone ? `Ajoutez au moins ${NIVEAUX[d.niveau].nom}.` : d.niveau === 'ville' ? 'Jusqu’à cinq territoires à comparer. Une petite ville peut fournir trop peu de recherches : nous vous le dirons.' : d.niveau === 'france' ? 'Une lecture nationale, sans détail par ville.' : 'Jusqu’à cinq territoires à comparer.');
  $('#aide-zone').classList.toggle('alerte', !!erreurZone || sansZone);

  const p = d.periode, compare = $('#comparaison').checked;
  $('#aide-periode').textContent = !p.juste ? 'Le début doit précéder la fin.' : `${d.dates}, soit ${p.duree} mois.${compare ? ` Comparaison à partir de ${nomMois(p.debut + 12)}.` : ''}`;
  $('#aide-periode').classList.toggle('alerte', !p.juste);

  const r = REPERES[$('#choix-domaine').value];
  $('#reperes-domaine').hidden = !r;
  if (r) $('#reperes-domaine').textContent = `Dans ce domaine, un particulier choisit son avocat d’abord sur ${r.criteres[0]}, puis ${r.criteres[1]} et ${r.criteres[2]}. ${r.specialise}\u00a0% cherchaient un avocat spécialisé ou ayant un domaine principal. Enquête Viavoice pour le CNB, 2026${r.indicatif ? ', tendance indicative sur un petit nombre de réponses' : ''}.`;
  $('#c-domaine').textContent = d.domaine;
  $('#c-lieu').textContent = d.lieu || 'Territoire à choisir';
  $('#r-formule').textContent = FORMULES[d.formule] + precision(d.formule);
  $('#r-themes').textContent = d.themes;
  $('#r-periode').textContent = d.dates;
  $('#r-lecture').textContent = `${$('#lecture').selectedOptions[0].text}${compare ? ', comparée à l’année précédente' : ''}`;
  $('#r-appareils').textContent = $('#appareils').selectedOptions[0].text;
  dessinerCarte(d.niveau, d.zones);

  const prix = calculerPrix(d.formule, d.zones.length, p.duree);
  if ($('#prix').textContent !== prix.total) $('#prix').textContent = prix.total;
  $('#detail-prix').textContent = prix.detail;
  $('#resume').textContent = `${FORMULES[d.formule]}. ${d.domaine}, ${d.lieu || 'territoire à choisir'}. ${d.dates}. Thèmes\u00a0: ${enumerer(etude.themes).toLowerCase() || 'à choisir'}.`;
  dessinerExemple();

  // L'adresse garde les réglages : elle peut être enregistrée ou transmise à un associé.
  const a = new URLSearchParams({ formule: d.formule, domaine: $('#choix-domaine').value, niveau: d.niveau });
  if (d.zones.length) a.set('zones', d.zones.join('|'));
  if (nb && (nb !== themesDomaine().length || etude.ajoutes.length)) a.set('themes', etude.themes.join('|'));
  a.set('periode', radio('periode'));
  if (radio('periode') === 'dates') { a.set('du', codeMois(p.debut)); a.set('au', codeMois(p.fin)); }
  if (!compare) a.set('comparer', 'non');
  try { history.replaceState(null, '', `?${a}${location.hash}`); } catch { /* page intégrée ailleurs : l'adresse reste telle quelle */ }
}
for (const s of ['[name=formule]', '[name=periode]', '#changement', '#date-changement', '#duree', '#debut', '#fin', '#lecture', '#comparaison', '#appareils']) {
  document.querySelectorAll(s).forEach((c) => c.addEventListener('change', afficher));
}
dessinerThemes(); dessinerZones(); afficher();
document.fonts?.ready.then(dessinerExemple); // les pages d'exemple attendent leurs caractères

/* ---------- Demande ---------- */
/** Premier réglage incomplet : [message, champ à atteindre]. */
function manque() {
  const d = decrire();
  if (d.formule === 'diagnostic' && !$('#date-changement').value) return ['Indiquez la date du changement à mesurer.', '#date-changement'];
  if (!etude.themes.length) return ['Choisissez au moins un thème.', '#bloc-themes'];
  if (d.niveau !== 'france' && !d.zones.length) return ['Ajoutez au moins un territoire.', '#zone'];
  if (!d.periode.juste) return ['Corrigez la période : le début doit précéder la fin.', '#debut'];
  if (d.formule === 'diagnostic' && !$('#site').value.trim()) return ['Indiquez l’adresse de votre site : le diagnostic en a besoin.', '#site'];
  return null;
}
brancherFormulaire({
  avant() {
    const m = manque();
    if (!m) return true;
    const lien = element('a', 'Compléter ce réglage', { href: '#composer' });
    lien.addEventListener('click', (e) => { e.preventDefault(); $(m[1]).focus({ preventScroll: true }); $(m[1]).scrollIntoView({ block: 'center' }); });
    $('#retour').replaceChildren(`${m[0]} `, lien);
    return false;
  },
  complement() {
    const d = decrire();
    return {
      _subject: `Demande de devis : ${d.domaine}, ${d.lieu}`, // objet de l'e-mail reçu
      prix_affiche: `${$('#prix').textContent}. ${$('#detail-prix').textContent}`,
      formule: FORMULES[d.formule], domaine: d.domaine, themes: etude.themes.join(', '),
      niveau: d.niveau, territoire: d.lieu,
      periode_debut: codeMois(d.periode.debut), periode_fin: codeMois(d.periode.fin),
      comparaison: $('#comparaison').checked ? 'année précédente' : 'non', lecture: $('#lecture').value, appareils: $('#appareils').value,
      site: $('#site').value.trim(), question: $('#question').value.trim(),
      ...(d.formule === 'diagnostic' && { changement: $('#changement').value, date_changement: $('#date-changement').value }),
      ...(d.formule === 'suivi' && { duree: `${$('#duree').value} trimestres` }),
      lien_etude: location.href.split('#')[0],
    };
  },
});
