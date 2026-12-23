/**
 * Génère src/scene/france.js : la France métropolitaine, les terres voisines,
 * les frontières et la position des villes, dans le repère de la scène 3D.
 *
 * Source : Natural Earth 1:10m (domaine public), via le paquet world-atlas.
 * Projection : Lambert 93, celle des cartes officielles françaises.
 * À relancer seulement pour ajouter une ville : npm run carte
 */
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { feature, merge, mesh } from 'topojson-client';

const monde = createRequire(import.meta.url)('world-atlas/countries-10m.json');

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

// Seuls les pays visibles autour de la France sont gardés.
const VOISINS = ['France', 'Spain', 'Portugal', 'Andorra', 'Italy', 'Monaco', 'San Marino', 'Vatican', 'Switzerland', 'Liechtenstein',
  'Germany', 'Luxembourg', 'Belgium', 'Netherlands', 'United Kingdom', 'Ireland', 'Isle of Man', 'Jersey', 'Guernsey', 'Austria', 'Slovenia', 'Croatia', 'Czechia'];
const pays = monde.objects.countries.geometries.filter((g) => VOISINS.includes(g.properties.name));

// Douglas-Peucker sur les arcs partagés : côtes et frontières restent jointives.
function simplifier(pts, tol) {
  if (pts.length < 3) return pts;
  const [ax, az] = pts[0], [bx, bz] = pts.at(-1), l2 = (bx - ax) ** 2 + (bz - az) ** 2;
  let pire = 0, k = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const [x, z] = pts[i];
    const t = l2 ? Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l2)) : 0;
    const d = Math.hypot(x - ax - t * (bx - ax), z - az - t * (bz - az));
    if (d > pire) { pire = d; k = i; }
  }
  if (pire < tol) return [pts[0], pts.at(-1)];
  return [...simplifier(pts.slice(0, k + 1), tol).slice(0, -1), ...simplifier(pts.slice(k), tol)];
}
const utiles = new Set();
const parcourir = (a) => (Array.isArray(a) ? a.forEach(parcourir) : utiles.add(a < 0 ? ~a : a));
pays.forEach((g) => parcourir(g.arcs));
const { scale, translate } = monde.transform;
const arcsFrance = new Set();
(function lire(a) { Array.isArray(a) ? a.forEach(lire) : arcsFrance.add(a < 0 ? ~a : a); })(pays.find((g) => g.properties.name === 'France').arcs);
const arcs = monde.arcs.map((arc, i) => {
  if (!utiles.has(i)) return [[0, 0], [0, 0]];
  let x = 0, y = 0;
  const pts = arc.map(([dx, dy]) => projeter([(x += dx) * scale[0] + translate[0], (y += dy) * scale[1] + translate[1]]));
  return simplifier(pts, arcsFrance.has(i) ? 0.011 : 0.03);
});
const topo = { type: 'Topology', objects: monde.objects, arcs };
const aire = (c) => Math.abs(c.reduce((s, [x, z], i) => { const [u, v] = c[(i + 1) % c.length]; return s + x * v - u * z; }, 0) / 2);
const proche = (c, r) => c.some(([x, z]) => Math.hypot(x, z) < r);
const collection = { type: 'GeometryCollection', geometries: pays };

const france = feature(topo, pays.find((g) => g.properties.name === 'France'));
const contours = france.geometry.coordinates.map((p) => p[0].slice(0, -1)).filter((c) => proche(c, 8) && aire(c) > 0.0015);
const terres = merge(topo, pays).coordinates.map((p) => p[0].slice(0, -1)).filter((c) => proche(c, 13) && aire(c) > 0.004);
// Frontières entre voisins, puis frontières et côtes hors de France.
const lignes = mesh(topo, collection, (a, b) => a.properties.name !== 'France' && b.properties.name !== 'France')
  .coordinates.filter((c) => proche(c, 13) && (c.length > 3 || Math.hypot(c[0][0] - c.at(-1)[0], c[0][1] - c.at(-1)[1]) > 0.1));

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
// Tracés : Natural Earth 1:10m (domaine public), projection Lambert 93. 1 unité = 100 km.
export const CONTOURS = ${JSON.stringify(contours)};
/** Toutes les terres, voisins compris. */
export const TERRES = ${JSON.stringify(terres)};
/** Côtes et frontières des voisins. */
export const LIGNES = ${JSON.stringify(lignes)};
export const VILLES = ${JSON.stringify(sortie, null, 2)};
`);
const xs = contours.flat().map((p) => p[0]), zs = contours.flat().map((p) => p[1]);
console.log(contours.map((c) => c.length), terres.length, lignes.length, Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs));
