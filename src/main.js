/**
 * Comportement de la page. La 3D est chargée à part, après l'affichage du texte.
 */
import config from '../site.config.js';
import { DOMAINES, lireThemes, niveauEnMots } from './donnees.js';
import { VILLES } from './scene/france.js';

const $ = (s) => document.querySelector(s);
const params = new URLSearchParams(location.search);
const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
let scene = null;

/* ---------- Menu ---------- */
const menu = $('#menu'), boutonMenu = $('.menu-bouton');
const ouvrirMenu = (oui) => { menu.classList.toggle('ouvert', oui); boutonMenu.setAttribute('aria-expanded', oui); };
boutonMenu.addEventListener('click', () => ouvrirMenu(!menu.classList.contains('ouvert')));
menu.addEventListener('click', (e) => e.target.closest('a') && ouvrirMenu(false));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('ouvert')) { ouvrirMenu(false); boutonMenu.focus(); } });

/* ---------- Rendez-vous : lien externe, sinon case du formulaire ---------- */
for (const lien of document.querySelectorAll('[data-rendez-vous]')) {
  if (config.lienRendezVous) lien.href = config.lienRendezVous;
  else lien.addEventListener('click', () => { $('#echange').checked = true; });
}

/* ---------- Démonstration ---------- */
const choixDomaine = $('#demo-domaine'), choixVille = $('#demo-ville');
const VILLES_DEMO = ['paris', 'lyon', 'marseille', 'toulouse', 'bordeaux', 'lille', 'nantes', 'strasbourg', 'rennes', 'montpellier', 'nice', 'dijon', 'clermont-ferrand', 'rouen'];
const nomVille = (id) => VILLES.find((v) => v.id === id)?.nom ?? 'Toute la France';
for (const [id, d] of Object.entries(DOMAINES)) {
  choixDomaine.add(new Option(d.nom, id));
  $('#liste-domaines').append(new Option(d.nom, d.nom));
}
for (const id of [...VILLES_DEMO].sort((a, b) => nomVille(a).localeCompare(nomVille(b), 'fr'))) choixVille.add(new Option(nomVille(id), id));
choixVille.add(new Option('Toute la France', 'france'));
choixDomaine.value = 'travail';
choixVille.value = 'lyon';

const TENDANCES = { hausse: 'En hausse', stable: 'Stable', baisse: 'En baisse' };
function afficherDemo() {
  const d = choixDomaine.value, v = choixVille.value;
  const themes = lireThemes(d, v);
  $('#demo-table').innerHTML = themes.map((t) => `<tr class="${t.tendance}"><th scope="row">${t.nom}</th><td><span class="jauge" aria-hidden="true"><i style="width:${Math.round(t.valeur * 100)}%"></i></span>${niveauEnMots(t.valeur)}</td><td>${TENDANCES[t.tendance]}</td></tr>`).join('');
  $('#demo-resume').textContent = `${DOMAINES[d].nom}, ${v === 'france' ? 'toute la France' : nomVille(v)}. Le plus recherché\u00a0: ${themes[0].nom}. En hausse\u00a0: ${themes.find((t) => t.tendance === 'hausse').nom}.`;
  scene?.choisir(d, v);
}
choixDomaine.addEventListener('change', afficherDemo);
choixVille.addEventListener('change', afficherDemo);
afficherDemo();
// Le choix fait dans la démonstration préremplit le formulaire.
$('#demo-action').addEventListener('click', () => {
  $('#domaine').value = DOMAINES[choixDomaine.value].nom;
  if (choixVille.value !== 'france') $('#ville').value = nomVille(choixVille.value);
});

/* ---------- Rapport à feuilleter ---------- */
const articles = [...document.querySelectorAll('#feuillets article')];
let double = 1;
$('#feuillets').classList.add('actif');
function tourner(n) {
  double = Math.min(articles.length, Math.max(1, n));
  articles.forEach((a, i) => a.classList.toggle('ouvert', i + 1 === double));
  $('#page-numero').textContent = `${double} sur ${articles.length}`;
  $('#page-avant').disabled = double === 1;
  $('#page-apres').disabled = double === articles.length;
  scene?.tournerPage(double);
}
$('#page-avant').addEventListener('click', () => { tourner(double - 1); if (double === 1) $('#page-apres').focus(); });
$('#page-apres').addEventListener('click', () => { tourner(double + 1); if (double === articles.length) $('#page-avant').focus(); });
tourner(1);

/* ---------- Défilement : position dans le récit ---------- */
const sections = [...document.querySelectorAll('[data-station]')];
const segments = [...document.querySelectorAll('.echelle i')];
const commandes = $('#commandes'), suite = $('#suite');
let reperes = [];
function mesurer() {
  const vh = innerHeight;
  reperes = sections.map((s) => { const r = s.getBoundingClientRect(); const h = r.top + scrollY; return { debut: h, fin: h + Math.max(0, r.height - vh) }; });
  suivre();
}
function suivre() {
  const y = scrollY;
  let pos = 0;
  const avance = reperes.map((r) => (r.fin > r.debut ? Math.min(1, Math.max(0, (y - r.debut) / (r.fin - r.debut))) : +(y >= r.debut)));
  reperes.forEach((r, i) => {
    if (y >= r.debut) pos = i;
    const suivant = reperes[i + 1];
    if (suivant && y > r.fin && y < suivant.debut) pos = i + (y - r.fin) / (suivant.debut - r.fin);
  });
  segments.forEach((s, i) => s.style.setProperty('--p', Math.min(1, Math.max(0, pos - i)).toFixed(3)));
  if (!scene) return;
  scene.defiler(pos, avance);
  const haut = suite.getBoundingClientRect().top;
  scene.voir(haut > 0); // la 3D s'arrête dès que la suite la recouvre
  commandes.hidden = pos > 4.6 || haut < innerHeight * 0.9; // devant le rapport, plus rien ne bouge seul
  // « Passer » n'a de sens que pendant le récit.
  $('#passer').hidden = pos > 3.6;
}
addEventListener('scroll', suivre, { passive: true });
new ResizeObserver(mesurer).observe(document.body);
addEventListener('resize', mesurer);
mesurer();

$('#passer').addEventListener('click', () => {
  $('#demonstration').scrollIntoView({ behavior: 'instant' });
  $('#demo-domaine').focus({ preventScroll: true });
});
let fige = reduit;
const boutonFiger = $('#figer');
boutonFiger.hidden = reduit;
boutonFiger.addEventListener('click', () => {
  fige = !fige;
  boutonFiger.setAttribute('aria-pressed', fige);
  boutonFiger.textContent = fige ? 'Animer le relief' : 'Figer le relief';
  scene?.figer(fige);
});

/* ---------- Chargement de la 3D ---------- */
const decor = $('.decor');
function imageFixe() {
  scene = null;
  document.documentElement.classList.add('sans-3d');
  decor.classList.remove('pret');
  $('#calque').replaceChildren();
  decor.querySelector('picture').hidden = false;
  commandes.hidden = true;
  mesurer();
}
async function charger() {
  try {
    if (params.get('3d') === 'non') throw new Error('3D désactivée par l’adresse');
    const { creerScene } = await import('./scene/scene.js');
    const cartouches = [...document.querySelectorAll('[data-zone]')];
    scene = creerScene({
      toile: $('#relief'), calque: $('#calque'), reduit,
      qualiteFixe: params.get('3d') === 'force', // pour les tests sans carte graphique
      zonesTexte: () => cartouches.map((c) => {
        const r = c.getBoundingClientRect();
        return { l: r.left, r: r.right, t: r.top, b: r.bottom };
      }).filter((r) => r.b > 0 && r.t < innerHeight),
    });
    scene.choisir(choixDomaine.value, choixVille.value);
    scene.tournerPage(double);
    $('#relief').addEventListener('perdue', imageFixe);
    if (params.has('3d')) window.__scene = scene;
    decor.classList.add('pret');
    mesurer();
  } catch (e) {
    console.info('Relief affiché en image fixe :', e.message);
    imageFixe();
  }
}
// Le texte s'affiche d'abord ; la 3D attend que le navigateur soit disponible.
const lancer = () => ('requestIdleCallback' in window ? requestIdleCallback(charger, { timeout: 1200 }) : setTimeout(charger, 200));
if (document.readyState === 'complete') lancer(); else addEventListener('load', lancer);

/* ---------- Formulaire ---------- */
const formulaire = $('#formulaire'), retour = $('#retour');
$('#avis-envoi').hidden = !!config.envoiFormulaire;
const MESSAGES = {
  nom: 'Indiquez votre nom.', cabinet: 'Indiquez le nom de votre cabinet.',
  email: 'Indiquez un e-mail valide, par exemple nom@cabinet.fr.',
  domaine: 'Indiquez un domaine du droit.', ville: 'Indiquez une ville.',
};
function verifier(champ) {
  const id = `erreur-${champ.id}`;
  $(`#${id}`)?.remove();
  const ok = champ.checkValidity() && champ.value.trim() !== '';
  if (ok) { champ.removeAttribute('aria-invalid'); champ.removeAttribute('aria-describedby'); return true; }
  champ.setAttribute('aria-invalid', 'true');
  champ.setAttribute('aria-describedby', id);
  champ.insertAdjacentHTML('afterend', `<p class="erreur" id="${id}">${MESSAGES[champ.name]}</p>`);
  return false;
}
const champs = [...formulaire.querySelectorAll('input[required]')];
champs.forEach((c) => c.addEventListener('input', () => c.hasAttribute('aria-invalid') && verifier(c)));
formulaire.addEventListener('submit', async (e) => {
  e.preventDefault();
  retour.textContent = '';
  const fautifs = champs.filter((c) => !verifier(c));
  if (fautifs.length) { fautifs[0].focus(); return; }
  const donnees = Object.fromEntries(new FormData(formulaire));
  if (donnees.site_web) return; // robot
  delete donnees.site_web;
  if (!config.envoiFormulaire) {
    retour.textContent = 'Votre demande n’a pas été transmise : le formulaire n’est pas encore relié à un service d’envoi.';
    return;
  }
  const bouton = formulaire.querySelector('[type=submit]');
  bouton.disabled = true;
  retour.textContent = 'Envoi en cours.';
  try {
    const r = await fetch(config.envoiFormulaire, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(donnees) });
    if (!r.ok) throw new Error(r.status);
    formulaire.reset();
    retour.textContent = 'Votre demande est bien reçue. Nous vous répondons par e-mail.';
  } catch {
    retour.textContent = 'L’envoi n’a pas abouti. Vérifiez votre connexion, puis réessayez.';
  } finally {
    bouton.disabled = false;
  }
});
