/**
 * Le relief : une grille dont la hauteur est la somme de « pics ».
 * - 14 pics de villes (vue de France) ;
 * - 6 pics de thèmes (vue d'une ville).
 * La hauteur est calculée par la carte graphique. Une copie en JavaScript
 * (hauteurEn) sert à poser les étiquettes au bon endroit.
 */
import * as THREE from 'three';
import { CONTOURS, VILLES } from './france.js';
import { couleur } from './palette.js';

export const NB_THEMES = 6;
const DEMI = 7; // la carte des distances couvre [-7 ; 7]

/* ---------- Distance à la côte (positive à terre, négative en mer) ---------- */
function distanceCote(px, pz) {
  let d2 = Infinity, dedans = false;
  for (const c of CONTOURS) {
    for (let i = 0, j = c.length - 1; i < c.length; j = i++) {
      const ax = c[j][0], az = c[j][1], bx = c[i][0], bz = c[i][1];
      const dx = bx - ax, dz = bz - az;
      let t = ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz);
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const ex = px - ax - t * dx, ez = pz - az - t * dz, q = ex * ex + ez * ez;
      if (q < d2) d2 = q;
      if (az > pz !== bz > pz && px < (dx * (pz - az)) / dz + ax) dedans = !dedans;
    }
  }
  return dedans ? Math.sqrt(d2) : -Math.sqrt(d2);
}

function carteDistances(n) {
  const valeurs = new Uint16Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const d = distanceCote(((i + 0.5) / n * 2 - 1) * DEMI, ((j + 0.5) / n * 2 - 1) * DEMI);
    valeurs[j * n + i] = THREE.DataUtils.toHalfFloat(d);
  }
  const tex = new THREE.DataTexture(valeurs, n, n, THREE.RedFormat, THREE.HalfFloatType);
  tex.minFilter = tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/* ---------- Hauteur, version JavaScript ---------- */
const doux = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const deformation = (x, z) => [
  0.05 * Math.sin(z * 3.1 + 1) + 0.022 * Math.sin(z * 8.3 + x * 2),
  0.05 * Math.sin(x * 2.7 + 2) + 0.022 * Math.sin(x * 7.9 - z * 2),
];

/* ---------- Shaders ---------- */
const GLSL_HAUTEUR = /* glsl */ `
  uniform vec4 uVilles[${VILLES.length}];   // x, z, hauteur, rayon
  uniform vec4 uThemes[${NB_THEMES}];
  uniform float uHausse[${NB_THEMES}];      // 1 = sujet en hausse
  uniform sampler2D uCote;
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
    float bord = smoothstep(0.0, 0.4, cote(p0));
    return vec2(h * bord, m / max(h, 0.001));
  }`;

const VERT = /* glsl */ `
  ${GLSL_HAUTEUR}
  varying float vH; varying float vM; varying vec3 vN; varying vec2 vP;
  void main() {
    vec2 p = position.xz;
    vec2 r = relief(p);
    const float e = 0.035;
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
    if (texture2D(uCote, vP / ${(DEMI * 2).toFixed(1)} + 0.5).r < 0.012) discard;
    // Teintes d'altitude, comme dans un atlas.
    vec3 c = mix(cParchemin, cArdoise, smoothstep(0.06, 0.6, vH));
    c = mix(c, cMarine, smoothstep(0.45, 1.25, vH));
    c = mix(c, cBordeaux, smoothstep(0.35, 0.9, vM) * smoothstep(0.1, 0.55, vH) * 0.88);
    // Ombrage venant du nord-ouest, convention cartographique.
    float l = dot(normalize(vN), normalize(vec3(-0.55, 0.75, -0.35)));
    c *= mix(mix(0.62, 0.8, vM), 1.1, smoothstep(0.0, 0.95, l));
    // Courbes de niveau, une sur cinq est renforcée.
    float t = max(courbe(vH, 0.08, 0.5) * 0.36, courbe(vH, 0.4, 0.9) * 0.6) * smoothstep(0.02, 0.06, vH);
    // Traits foncés sur les terres claires, clairs sur les sommets marine.
    c = mix(c, mix(cEncre, cParchemin, smoothstep(0.62, 0.95, vH) * (1.0 - vM)), t);
    gl_FragColor = vec4(mix(c, cLarge, uVoile), 1.0);
  }`;

export function creerTerrain({ mobile }) {
  const cote = carteDistances(mobile ? 160 : 256);
  const uniforms = {
    uVilles: { value: VILLES.map((v) => new THREE.Vector4(v.x, v.z, 0, 0.42)) },
    uThemes: { value: Array.from({ length: NB_THEMES }, () => new THREE.Vector4(0, 0, 0, 0.32)) },
    uHausse: { value: new Array(NB_THEMES).fill(0) },
    uCote: { value: cote },
    uVoile: { value: 0 },
    cParchemin: { value: couleur('parchemin') }, cArdoise: { value: couleur('ardoise') }, cMarine: { value: couleur('marine') },
    cEncre: { value: couleur('encre') }, cBordeaux: { value: couleur('bordeaux') }, cLarge: { value: couleur('large') },
  };
  const groupe = new THREE.Group();

  // Surface
  const n = mobile ? 150 : 280;
  const grille = new THREE.PlaneGeometry(11.6, 11.2, n, n).rotateX(-Math.PI / 2).translate(0.2, 0, 0.2);
  const surface = new THREE.Mesh(grille, new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: FRAG }));
  surface.frustumCulled = false;
  groupe.add(surface);

  // Socle : la tranche de la carte
  const formes = CONTOURS.map((c) => new THREE.Shape(c.map(([x, z]) => new THREE.Vector2(x, -z))));
  const socle = new THREE.ExtrudeGeometry(formes, { depth: 0.16, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, -0.16, 0);
  const matieres = ['parchemin', 'laiton'].map((nom, i) => new THREE.ShaderMaterial({
    uniforms: { c: { value: couleur(nom).multiplyScalar(i ? 0.85 : 1.03) }, cLarge: uniforms.cLarge, uVoile: uniforms.uVoile },
    vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 c, cLarge; uniform float uVoile; void main(){ gl_FragColor = vec4(mix(c, cLarge, uVoile), 1.0); }',
  }));
  groupe.add(new THREE.Mesh(socle, matieres));

  // Mer : bandes de profondeur le long des côtes et quadrillage
  const mer = new THREE.Mesh(
    new THREE.PlaneGeometry(90, 90).rotateX(-Math.PI / 2).translate(0, -0.16, 0),
    new THREE.ShaderMaterial({
      uniforms: { uCote: uniforms.uCote, uVoile: uniforms.uVoile, cLarge: uniforms.cLarge, cFond: { value: couleur('hautFond') }, cEncre: uniforms.cEncre },
      vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `
        uniform sampler2D uCote; uniform vec3 cLarge, cFond, cEncre; uniform float uVoile; varying vec2 vP;
        float bande(float d, float s) { float w = max(fwidth(d), 1e-4); return 1.0 - smoothstep(s - w, s + w, d); }
        float trait(float d, float s) { float w = max(fwidth(d), 1e-4); return 1.0 - smoothstep(0.4 * w, 1.4 * w, abs(d - s)); }
        void main() {
          float d = -texture2D(uCote, vP / ${(DEMI * 2).toFixed(1)} + 0.5).r;
          float b = bande(d, 0.14) * 0.38 + bande(d, 0.36) * 0.32 + bande(d, 0.7) * 0.28;
          vec3 c = mix(cLarge, cFond, b);
          float t = max(trait(d, 0.14), max(trait(d, 0.36), trait(d, 0.7)));
          c = mix(c, cEncre, t * 0.22);
          vec2 g = abs(fract(vP / 2.0) - 0.5) * 2.0;
          vec2 w = fwidth(vP / 2.0) * 2.0;
          float q = max(1.0 - smoothstep(0.3 * w.x, 1.2 * w.x, abs(g.x - 1.0)), 1.0 - smoothstep(0.3 * w.y, 1.2 * w.y, abs(g.y - 1.0)));
          c = mix(c, cEncre, q * 0.1 * (1.0 - smoothstep(7.0, 13.0, length(vP))));
          gl_FragColor = vec4(mix(c, cLarge, uVoile), 1.0);
        }`,
    }),
  );
  groupe.add(mer);

  /** Hauteur du relief au point (x, z). */
  function hauteurEn(x, z) {
    const [ox, oz] = deformation(x, z);
    let h = 0;
    for (const s of [...uniforms.uVilles.value, ...uniforms.uThemes.value]) {
      const q = ((x + ox - s.x) ** 2 + (z + oz - s.y) ** 2) / (s.w * s.w);
      h += s.z * (0.8 * Math.exp(-(q ** 0.85)) + 0.2 * Math.exp(-q * 0.16));
    }
    return h * doux(0, 0.4, distanceCote(x, z));
  }
  /** Sommet réel d'un pic centré en (x, z), une fois la déformation appliquée. */
  function sommet(x, z, cible) {
    const [ox, oz] = deformation(x, z);
    return cible.set(x - ox, hauteurEn(x - ox, z - oz), z - oz);
  }

  return { groupe, uniforms, hauteurEn, sommet };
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
