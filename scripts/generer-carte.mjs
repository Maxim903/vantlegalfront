/**
 * Génère src/scene/france.js : le contour de la France métropolitaine
 * et la position des villes, dans le repère de la scène 3D.
 *
 * Source : Natural Earth 1:50m (domaine public), via le paquet world-atlas.
 * Projection : Lambert 93, celle des cartes officielles françaises.
 * À relancer seulement pour ajouter une ville : npm run carte
 */
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { feature } from 'topojson-client';

const monde = createRequire(import.meta.url)('world-atlas/countries-50m.json');

// --- Lambert 93 (GRS80) ---
const rad = Math.PI / 180;
const a = 6378137, e = 0.0818191910428158;
const [lat0, lat1, lat2, lon0] = [46.5, 44, 49, 3].map((d) => d * rad);
const m = (p) => Math.cos(p) / Math.sqrt(1 - e ** 2 * Math.sin(p) ** 2);
const t = (p) => Math.tan(Math.PI / 4 - p / 2) / ((1 - e * Math.sin(p)) / (1 + e * Math.sin(p))) ** (e / 2);
const n = Math.log(m(lat1) / m(lat2)) / Math.log(t(lat1) / t(lat2));
const F = m(lat1) / (n * t(lat1) ** n);
const rho0 = a * F * t(lat0) ** n;
// 1 unité de scène = 100 km ; x vers l'est, z vers le sud, centré sur la France.
function projeter([lon, lat]) {
  const r = a * F * t(lat * rad) ** n, th = n * (lon * rad - lon0);
  const x = r * Math.sin(th), y = rho0 - r * Math.cos(th);
  return [+(x / 1e5 + 0.35).toFixed(3), +(-y / 1e5).toFixed(3)];
}

const france = feature(monde, monde.objects.countries).features.find((f) => f.properties.name === 'France');
const contours = france.geometry.coordinates
  .map((p) => p[0])
  .filter((c) => c[0][0] > -6 && c[0][0] < 10 && c[0][1] > 41) // métropole et Corse
  .filter((c) => c.length > 20)
  .map((c) => c.slice(0, -1).map(projeter));

const villes = {
  paris: ['Paris', 2.352, 48.857], lyon: ['Lyon', 4.835, 45.758], marseille: ['Marseille', 5.37, 43.297],
  toulouse: ['Toulouse', 1.444, 43.605], bordeaux: ['Bordeaux', -0.58, 44.838], lille: ['Lille', 3.057, 50.629],
  nantes: ['Nantes', -1.554, 47.218], strasbourg: ['Strasbourg', 7.752, 48.573], rennes: ['Rennes', -1.678, 48.117],
  montpellier: ['Montpellier', 3.877, 43.611], nice: ['Nice', 7.262, 43.71], dijon: ['Dijon', 5.042, 47.322],
  'clermont-ferrand': ['Clermont-Ferrand', 3.087, 45.777], rouen: ['Rouen', 1.1, 49.443],
};
const sortie = Object.entries(villes).map(([id, [nom, lon, lat]]) => {
  const [x, z] = projeter([lon, lat]);
  return { id, nom, x, z };
});

writeFileSync(new URL('../src/scene/france.js', import.meta.url),
`// Fichier généré par scripts/generer-carte.mjs — ne pas modifier à la main.
// Contour : Natural Earth 1:50m (domaine public), projection Lambert 93. 1 unité = 100 km.
export const CONTOURS = ${JSON.stringify(contours)};
export const VILLES = ${JSON.stringify(sortie, null, 2)};
`);
const xs = contours.flat().map((p) => p[0]), zs = contours.flat().map((p) => p[1]);
console.log(contours.map((c) => c.length), Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs));
