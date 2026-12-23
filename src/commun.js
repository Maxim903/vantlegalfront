/**
 * Partagé par l'accueil et la page de commande : menu, prise de rendez-vous, formulaire.
 */
import config from '../site.config.js';

export const $ = (s) => document.querySelector(s);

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

/* ---------- Formulaire ---------- */
const adresse = config.textes.EMAIL_CONTACT;
const secours = adresse.includes('@') ? ` Vous pouvez aussi écrire à ${adresse}.` : '';

/**
 * avant : contrôle supplémentaire, renvoie false pour bloquer l'envoi.
 * complement : données ajoutées à celles du formulaire.
 */
export function brancherFormulaire({ avant = () => true, complement = () => ({}) } = {}) {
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
    if (!avant()) return;
    const fautifs = champs.filter((c) => !verifier(c));
    if (fautifs.length) { fautifs[0].focus(); return; }
    const donnees = Object.fromEntries(new FormData(formulaire));
    if (donnees.site_web) return; // robot
    delete donnees.site_web;
    Object.assign(donnees, complement(donnees));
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
      retour.textContent = 'L’envoi n’a pas abouti. Vérifiez votre connexion, puis réessayez.' + secours;
    } finally {
      bouton.disabled = false;
    }
  });
}
