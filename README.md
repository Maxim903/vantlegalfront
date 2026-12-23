# Vantedge Legal Intelligence

Site vitrine en français, avec une scène 3D liée au défilement (Three.js, Vite).

## Mettre en ligne

1. Remplir `site.config.js` : c'est le seul fichier à compléter. Tout ce qui manque s'affiche entre [CROCHETS].
2. `npm install`, puis `npm run build`.
3. Déposer le contenu de `dist/` chez l'hébergeur. Sur Netlify, Vercel ou Cloudflare Pages : commande `npm run build`, dossier `dist`.

`npm run dev` ouvre le site en local.

## Formulaire

Il n'est **relié à aucun service d'envoi** tant que `envoiFormulaire` est vide : la page l'indique et rien n'est transmis.
Pour recevoir les demandes par e-mail avec Formspree :

1. Créer un compte et un formulaire, avec l'adresse e-mail qui doit recevoir les demandes.
2. Copier l'adresse du formulaire (`https://formspree.io/f/...`) dans `envoiFormulaire`.
3. Compléter `DESTINATAIRES` : le prestataire doit figurer dans la politique de confidentialité.
4. Publier, puis envoyer une vraie demande d'essai depuis l'accueil et depuis la page de commande.

Tout autre service qui accepte du JSON en POST convient aussi.

Une fois l'adresse renseignée, il envoie en POST un JSON : `nom`, `cabinet`, `email`, `domaine`, `ville`, `echange`, `_subject` (objet de l'e-mail).

La page `commander.html` envoie en plus : `prix_affiche`, `formule`, `domaine`, `themes`, `niveau`, `territoire`, `periode_debut`, `periode_fin`, `comparaison`, `lecture`, `appareils`, `site`, `question`, et selon la formule `changement`, `date_changement` ou `duree`. `lien_etude` rouvre les réglages choisis.

## Page de commande

- Prix : bloc `tarifs` de `site.config.js`, repris aussi sur l'accueil. Un prix à `null` affiche « Sur devis ».
- Domaines, thèmes, villes, départements et régions : `src/catalogue.js`.
- Une étude peut s'ouvrir préréglée : `commander.html?formule=etude&domaine=famille&zones=Nantes|Rennes&periode=24`.

## Organisation

| Fichier | Rôle |
|---|---|
| `index.html` | Tous les textes de la page |
| `src/style.css` | Couleurs, typographies, mise en page |
| `src/main.js` | Démonstration, rapport, défilement |
| `commander.html`, `src/commander.*` | Page de vente : réglages de l'étude, prix, demande |
| `src/catalogue.js` | Domaines, thèmes et territoires proposés à la vente |
| `src/commun.js` | Menu, prise de rendez-vous, formulaire |
| `src/donnees.js` | Données de démonstration, fictives |
| `src/scene/scene.js` | Caméra, stations, étiquettes, boucle d'affichage |
| `src/scene/terrain.js` | Relief, courbes de niveau, mer |
| `src/scene/reponse.js` | Lignes recherche, réponse de l'IA, sources |
| `src/scene/rapport.js` | Points et rapport à feuilleter |
| `src/scene/pages.js` | Textes et figures imprimés dans le rapport |
| `scripts/` | Régénère le contour de la France et l'image de remplacement |

## Tester

- `?3d=non` : affiche l'image fixe, comme sans WebGL.
- `?3d=force` : garde la 3D en pleine qualité, même sur un appareil lent.

## Licences

Three.js (MIT). Besley et B612 (SIL Open Font License). Contour : Natural Earth (domaine public).
