/**
 * Le relief : une grille dont la hauteur est la somme de « pics ».
 * - 14 pics de villes (vue de France) ;
 * - 6 pics de thèmes (vue d'une ville).
 * Une texture de crêtes sculpte ces pics ; elle glisse lentement, si bien que
 * les courbes de niveau ne sont jamais immobiles. Une onde part régulièrement
 * de Paris (ou de la ville choisie) et soulève le relief à son passage.
 * La hauteur est calculée par la carte graphique. Une copie en JavaScript
 * (hauteurEn) sert à poser les étiquettes au bon endroit.
 */
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { CONTOURS, TERRES, LIGNES, VILLES } from './france.js';
import { couleur } from './palette.js';

export const NB_THEMES = 6;
const DEMI = 7;       // la carte de la France couvre [-7 ; 7]
const DEMI_MER = 14;  // celle des terres voisines, [-14 ; 14]
const PORTEE = 0.8;   // au-delà, la distance exacte n'est pas utile
const PERIODE = 5;    // la texture de crêtes se répète tous les 500 km

/* ---------- Distance signée au rivage (positive à terre) ----------
 * Chaque segment ne met à jour que les points proches : quelques millisecondes. */
function carteDistances(polygones, demi, n) {
  const d = new Float32Array(n * n).fill(PORTEE);
  const pas = (2 * demi) / n, enCase = (v) => (v + demi) / pas - 0.5, enPos = (i) => (i + 0.5) * pas - demi;
  const croisements = Array.from({ length: n }, () => []);
  for (const c of polygones) for (let i = 0, j = c.length - 1; i < c.length; j = i++) {
    const [ax, az] = c[j], [bx, bz] = c[i], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1e-9;
    const i0 = Math.max(0, Math.ceil(enCase(Math.min(ax, bx) - PORTEE))), i1 = Math.min(n - 1, Math.floor(enCase(Math.max(ax, bx) + PORTEE)));
    const j0 = Math.max(0, Math.ceil(enCase(Math.min(az, bz) - PORTEE))), j1 = Math.min(n - 1, Math.floor(enCase(Math.max(az, bz) + PORTEE)));
    for (let y = j0; y <= j1; y++) {
      const pz = enPos(y);
      if (az > pz !== bz > pz) croisements[y].push((dx * (pz - az)) / dz + ax);
      for (let x = i0; x <= i1; x++) {
        const px = enPos(x);
        let t = ((px - ax) * dx + (pz - az) * dz) / l2;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const q = Math.hypot(px - ax - t * dx, pz - az - t * dz);
        if (q < d[y * n + x]) d[y * n + x] = q;
      }
    }
  }
  croisements.forEach((xs, y) => {
    xs.sort((a, b) => a - b);
    for (let x = 0, k = 0; x < n; x++) {
      while (k < xs.length && xs[k] < enPos(x)) k++;
      if (k % 2 === 0) d[y * n + x] *= -1;
    }
  });
  return { d, n, demi };
}
function enTexture({ d, n }) {
  const tex = new THREE.DataTexture(Uint16Array.from(d, (v) => THREE.DataUtils.toHalfFloat(v)), n, n, THREE.RedFormat, THREE.HalfFloatType);
  tex.minFilter = tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}
const interpoler = (d, n, u, v, boucle) => {
  const x = u * n - 0.5, y = v * n - 0.5, x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
  const borne = boucle ? (i) => ((i % n) + n) % n : (i) => Math.min(n - 1, Math.max(0, i));
  const lu = (i, j) => d[borne(j) * n + borne(i)];
  return (lu(x0, y0) * (1 - fx) + lu(x0 + 1, y0) * fx) * (1 - fy) + (lu(x0, y0 + 1) * (1 - fx) + lu(x0 + 1, y0 + 1) * fx) * fy;
};
let carteFrance = null;
const distanceCote = (x, z) => {
  carteFrance ??= carteDistances(CONTOURS, DEMI, 512);
  return interpoler(carteFrance.d, carteFrance.n, x / (2 * DEMI) + 0.5, z / (2 * DEMI) + 0.5);
};

/* ---------- Crêtes : bruit « en arêtes », répétable sans couture ---------- */
function carteCretes(n = 256) {
  const d = new Float32Array(n * n);
  const hasard = (i, j, g) => { const s = Math.sin(i * 127.1 + j * 311.7 + g * 74.7) * 43758.5453; return s - Math.floor(s); };
  const poids = [0.5, 0.28, 0.14, 0.08];
  poids.forEach((p, o) => {
    const f = 7 * 2 ** o;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const u = ((x + 0.5) / n) * f, v = ((y + 0.5) / n) * f, i = Math.floor(u), j = Math.floor(v);
      const a = u - i, b = v - j, sa = a * a * (3 - 2 * a), sb = b * b * (3 - 2 * b);
      const h = (k, l) => hasard((i + k) % f, (j + l) % f, o);
      const w = (h(0, 0) * (1 - sa) + h(1, 0) * sa) * (1 - sb) + (h(0, 1) * (1 - sa) + h(1, 1) * sa) * sb;
      d[y * n + x] += p * (1 - Math.abs(2 * w - 1)) ** 1.5; // arête là où le bruit passe par son milieu
    }
  });
  return { d, n };
}

/* ---------- Hauteur, version JavaScript ---------- */
const doux = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const deformation = (x, z) => [
  0.05 * Math.sin(z * 3.1 + 1) + 0.022 * Math.sin(z * 8.3 + x * 2),
  0.05 * Math.sin(x * 2.7 + 2) + 0.022 * Math.sin(x * 7.9 - z * 2),
];

/* ---------- Shaders ---------- */
const GLSL_HAUTEUR = /* glsl */ `
  const float PERIODE = ${PERIODE.toFixed(1)};
  uniform vec4 uVilles[${VILLES.length}];   // x, z, hauteur, rayon
  uniform vec4 uThemes[${NB_THEMES}];
  uniform float uHausse[${NB_THEMES}];      // 1 = sujet en hausse
  uniform sampler2D uCote, uCretes;
  uniform float uTemps;
  uniform vec4 uOnde;                      // x, z, rayon, force
  uniform vec3 uCurseur;                   // x, z, force
  float cote(vec2 p) { return texture2D(uCote, p / ${(DEMI * 2).toFixed(1)} + 0.5).r; }
  float pic(vec2 p, vec4 s) {
    vec2 d = p - s.xy;
    float q = dot(d, d) / (s.w * s.w);
    return s.z * (0.8 * exp(-pow(q, 0.85)) + 0.2 * exp(-q * 0.16));
  }
  // Renvoie la hauteur (x) et la part due aux sujets en hausse (y).
  vec2 relief(vec2 p0) {
    vec2 p = p0 + vec2(0.05 * sin(p0.y * 3.1 + 1.0) + 0.022 * sin(p0.y * 8.3 + p0.x * 2.0),
                       0.05 * sin(p0.x * 2.7 + 2.0) + 0.022 * sin(p0.x * 7.9 - p0.y * 2.0));
    float h = 0.0, m = 0.0;
    for (int i = 0; i < ${VILLES.length}; i++) h += pic(p, uVilles[i]);
    for (int i = 0; i < ${NB_THEMES}; i++) { float k = pic(p, uThemes[i]); h += k; m += k * uHausse[i]; }
    // Crêtes et ravins : deux lectures qui glissent en sens inverse.
    float c1 = texture2D(uCretes, p0 / PERIODE + vec2(uTemps * 0.0032, 0.0)).r;
    float c2 = texture2D(uCretes, p0 / PERIODE * 0.77 - vec2(0.0, uTemps * 0.0041)).r;
    h *= 0.42 + 1.36 * (c1 * 0.6 + c2 * 0.4);
    // Onde de recherches, puis réponse au curseur.
    float o = (distance(p0, uOnde.xy) - uOnde.z) / 0.55;
    h *= 1.0 + uOnde.w * exp(-o * o);
    float s = distance(p0, uCurseur.xy) / 0.5;
    h += uCurseur.z * exp(-s * s) * (0.35 + h);
    float bord = smoothstep(0.0, 0.32, cote(p0));
    return vec2(h * bord, m / max(h, 0.001));
  }`;

const VERT = /* glsl */ `
  ${GLSL_HAUTEUR}
  varying float vH; varying float vM; varying vec3 vN; varying vec2 vP;
  void main() {
    vec2 p = position.xz;
    vec2 r = relief(p);
    const float e = 0.028;
    float hx = relief(p + vec2(e, 0.0)).x, hz = relief(p + vec2(0.0, e)).x;
    vN = vec3((r.x - hx) / e, 1.0, (r.x - hz) / e);
    vH = r.x; vM = r.y; vP = p;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p.x, r.x + 0.004, p.y, 1.0);
  }`;

const FRAG = /* glsl */ `
  uniform sampler2D uCote;
  uniform vec3 cParchemin, cArdoise, cMarine, cEncre, cBordeaux, cLarge;
  uniform float uVoile;
  varying float vH; varying float vM; varying vec3 vN; varying vec2 vP;
  float courbe(float h, float pas, float ep) {
    float v = h / pas;
    float f = abs(fract(v - 0.5) - 0.5) / max(fwidth(v), 1e-4);
    return (1.0 - smoothstep(ep - 0.5, ep + 0.6, f)) * smoothstep(0.9, 0.4, fwidth(v));
  }
  void main() {
    if (texture2D(uCote, vP / ${(DEMI * 2).toFixed(1)} + 0.5).r < 0.02) discard;
    // Teintes d'altitude, comme dans un atlas.
    vec3 c = mix(cParchemin, cArdoise, smoothstep(0.06, 0.6, vH));
    c = mix(c, cMarine, smoothstep(0.45, 1.25, vH));
    c = mix(c, cBordeaux, smoothstep(0.35, 0.9, vM) * smoothstep(0.1, 0.55, vH) * 0.88);
    // Ombrage venant du nord-ouest, convention cartographique.
    float l = dot(normalize(vN), normalize(vec3(-0.55, 0.75, -0.35)));
    c *= mix(mix(0.42, 0.55, vM), 1.03, smoothstep(-0.1, 0.95, l));
    // Courbes de niveau, une sur cinq est renforcée.
    float t = max(courbe(vH, 0.07, 0.45) * 0.4, courbe(vH, 0.35, 0.85) * 0.75) * smoothstep(0.02, 0.06, vH);
    // Traits foncés sur les terres claires, clairs sur les sommets marine.
    c = mix(c, mix(cEncre, cParchemin, smoothstep(0.62, 0.95, vH) * (1.0 - vM)), t);
    gl_FragColor = vec4(mix(c, cLarge, uVoile), 1.0);
  }`;

export function creerTerrain({ mobile }) {
  distanceCote(0, 0); // prépare la carte de la France
  const cote = enTexture(carteFrance);
  const mer = enTexture(carteDistances(TERRES, DEMI_MER, 512));
  const cretes = carteCretes();
  const texCretes = enTexture(cretes);
  texCretes.wrapS = texCretes.wrapT = THREE.RepeatWrapping;
  const uniforms = {
    uVilles: { value: VILLES.map((v) => new THREE.Vector4(v.x, v.z, 0, 0.42)) },
    uThemes: { value: Array.from({ length: NB_THEMES }, () => new THREE.Vector4(0, 0, 0, 0.32)) },
    uHausse: { value: new Array(NB_THEMES).fill(0) },
    uCote: { value: cote }, uCretes: { value: texCretes }, uTemps: { value: 0 },
    uOnde: { value: new THREE.Vector4(0, 0, 0, 0) }, uCurseur: { value: new THREE.Vector3() },
    uVoile: { value: 0 },
    cParchemin: { value: couleur('parchemin') }, cArdoise: { value: couleur('ardoise') }, cMarine: { value: couleur('marine') },
    cEncre: { value: couleur('encre') }, cBordeaux: { value: couleur('bordeaux') }, cLarge: { value: couleur('large') },
  };
  const groupe = new THREE.Group();

  // Surface
  const n = mobile ? 170 : 330;
  const grille = new THREE.PlaneGeometry(11.6, 11.2, n, n).rotateX(-Math.PI / 2).translate(0.2, 0, 0.2);
  const surface = new THREE.Mesh(grille, new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: FRAG }));
  surface.frustumCulled = false;
  groupe.add(surface);

  // Socle : la tranche de la carte
  const formes = CONTOURS.map((c) => new THREE.Shape(c.map(([x, z]) => new THREE.Vector2(x, -z))));
  const socle = new THREE.ExtrudeGeometry(formes, { depth: 0.09, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, -0.09, 0);
  const matieres = ['parchemin', 'falaise'].map((nom, i) => new THREE.ShaderMaterial({
    uniforms: { c: { value: couleur(nom).multiplyScalar(i ? 1 : 0.975) }, cLarge: uniforms.cLarge, uVoile: uniforms.uVoile },
    vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 c, cLarge; uniform float uVoile; void main(){ gl_FragColor = vec4(mix(c, cLarge, uVoile), 1.0); }',
  }));
  groupe.add(new THREE.Mesh(socle, matieres));

  // Mer et terres voisines : bandes de profondeur le long des vraies côtes seulement.
  // Tout s'efface avec la distance : la France reste le sujet.
  const plan = new THREE.Mesh(
    new THREE.PlaneGeometry(90, 90).rotateX(-Math.PI / 2).translate(0, -0.09, 0),
    new THREE.ShaderMaterial({
      uniforms: { uMer: { value: mer }, uVoile: uniforms.uVoile, cLarge: uniforms.cLarge, cFond: { value: couleur('hautFond') }, cEncre: uniforms.cEncre, cVoisin: { value: couleur('voisin') } },
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `
        uniform sampler2D uMer; uniform vec3 cLarge, cFond, cEncre, cVoisin; uniform float uVoile; varying vec2 vP;
        float bande(float d, float s) { float w = max(fwidth(d), 1e-4); return 1.0 - smoothstep(s - w, s + w, d); }
        float trait(float d, float s) { float w = max(fwidth(d), 1e-4); return 1.0 - smoothstep(0.3 * w, 1.2 * w, abs(d - s)); }
        void main() {
          float d = -texture2D(uMer, vP / ${(DEMI_MER * 2).toFixed(1)} + 0.5).r;
          float b = bande(d, 0.1) * 0.4 + bande(d, 0.26) * 0.3 + bande(d, 0.5) * 0.25;
          vec3 c = mix(cLarge, cFond, b);
          c = mix(c, cEncre, max(trait(d, 0.1), max(trait(d, 0.26), trait(d, 0.5))) * 0.13);
          c = mix(c, cVoisin, bande(d, 0.0));
          c = mix(c, cLarge, smoothstep(6.5, 11.5, length(vP)));
          gl_FragColor = vec4(mix(c, cLarge, uVoile), 1.0);
        }`,
    }),
  );
  groupe.add(plan);

  // Traits de côte et frontières : épaisseur constante à l'écran.
  function tracer(chemins, ferme, epaisseur, y, teinte) {
    const pts = [], couleurs = [], fond = couleur('large'), c = new THREE.Color();
    for (const ch of chemins) for (let i = ferme ? 0 : 1; i < ch.length; i++) {
      for (const [x, z] of [ch.at(i - 1), ch[i]]) {
        pts.push(x, y, z);
        c.copy(teinte).lerp(fond, THREE.MathUtils.smoothstep(Math.hypot(x, z), 6.5, 11));
        couleurs.push(c.r, c.g, c.b);
      }
    }
    const geo = new LineSegmentsGeometry().setPositions(pts).setColors(couleurs);
    const ligne = new LineSegments2(geo, new LineMaterial({ linewidth: epaisseur, vertexColors: true, transparent: true }));
    ligne.frustumCulled = false;
    groupe.add(ligne);
    return ligne.material;
  }
  const traits = [
    tracer(LIGNES, false, 1, -0.085, couleur('encre').lerp(couleur('large'), 0.62)),
    tracer(CONTOURS, true, mobile ? 1.3 : 1.7, 0.004, couleur('encre')),
  ];

  /** Hauteur du relief au point (x, z). */
  function hauteurEn(x, z) {
    const [ox, oz] = deformation(x, z);
    let h = 0;
    for (const s of [...uniforms.uVilles.value, ...uniforms.uThemes.value]) {
      const q = ((x + ox - s.x) ** 2 + (z + oz - s.y) ** 2) / (s.w * s.w);
      h += s.z * (0.8 * Math.exp(-(q ** 0.85)) + 0.2 * Math.exp(-q * 0.16));
    }
    const t = uniforms.uTemps.value, onde = uniforms.uOnde.value, cu = uniforms.uCurseur.value;
    const lire = (u, v) => interpoler(cretes.d, cretes.n, u - Math.floor(u), v - Math.floor(v), true);
    const c1 = lire(x / PERIODE + t * 0.0032, z / PERIODE), c2 = lire((x / PERIODE) * 0.77, (z / PERIODE) * 0.77 - t * 0.0041);
    h *= 0.42 + 1.36 * (c1 * 0.6 + c2 * 0.4);
    h *= 1 + onde.w * Math.exp(-(((Math.hypot(x - onde.x, z - onde.y) - onde.z) / 0.55) ** 2));
    h += cu.z * Math.exp(-(((x - cu.x) ** 2 + (z - cu.y) ** 2) / 0.25)) * (0.35 + h);
    return h * doux(0, 0.32, distanceCote(x, z));
  }
  /** Sommet réel d'un pic centré en (x, z), une fois la déformation appliquée. */
  function sommet(x, z, cible) {
    const [ox, oz] = deformation(x, z);
    return cible.set(x - ox, hauteurEn(x - ox, z - oz), z - oz);
  }

  /** Fond la carte dans le décor quand le rapport apparaît (0 à 1). */
  function voiler(v) {
    uniforms.uVoile.value = v;
    traits.forEach((m) => { m.opacity = 1 - v; });
  }
  return { groupe, uniforms, hauteurEn, sommet, voiler };
}

/** Répartit les thèmes autour d'une ville, toujours à terre et bien espacés. */
const memoire = new Map();
export function placerThemes(ville) {
  if (memoire.has(ville.id)) return memoire.get(ville.id);
  const candidats = [];
  for (const r of [0.8, 1.1, 1.4]) for (let k = 0; k < 28; k++) {
    const a = (k / 28) * Math.PI * 2 + 0.6;
    const p = { x: ville.x + r * Math.cos(a) * 1.15, z: ville.z + r * Math.sin(a) };
    if (distanceCote(p.x, p.z) > 0.24) candidats.push(p);
  }
  const choisis = [];
  while (choisis.length < NB_THEMES) {
    let meilleur = candidats[0], score = -1;
    for (const c of candidats) {
      const s = Math.min(Math.hypot(c.x - ville.x, c.z - ville.z) * 1.2, ...choisis.map((p) => Math.hypot(c.x - p.x, c.z - p.z)));
      if (s > score) { score = s; meilleur = c; }
    }
    choisis.push(meilleur);
  }
  memoire.set(ville.id, choisis);
  return choisis;
}

/** Points tirés au hasard sur le territoire (pour l'assemblage du rapport). */
export function pointsATerre(n) {
  const pts = [];
  while (pts.length < n) {
    const x = Math.random() * 11.2 - 5.4, z = Math.random() * 10.6 - 5.1;
    if (distanceCote(x, z) > 0.05) pts.push([x, z]);
  }
  return pts;
}
