# Vantedge Legal Intelligence

Site vitrine en français, avec une scène 3D liée au défilement (Three.js, Vite).

## Mettre en ligne

1. Remplir `site.config.js` : c'est le seul fichier à compléter. Tout ce qui manque s'affiche entre [CROCHETS].
2. `npm install`, puis `npm run build`.
3. Déposer le contenu de `dist/` chez l'hébergeur. Sur Netlify, Vercel ou Cloudflare Pages : commande `npm run build`, dossier `dist`.

`npm run dev` ouvre le site en local.

## Formulaire

Il n'est **relié à aucun service d'envoi** tant que `envoiFormulaire` est vide : la page l'indique et rien n'est transmis.
Une fois l'adresse renseignée, il envoie en POST un JSON : `nom`, `cabinet`, `email`, `domaine`, `ville`, `echange`.

## Organisation

| Fichier | Rôle |
|---|---|
| `index.html` | Tous les textes de la page |
| `src/style.css` | Couleurs, typographies, mise en page |
| `src/main.js` | Menu, démonstration, rapport, formulaire, défilement |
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
