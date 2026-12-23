/**
 * Scène 6 : des points quittent la carte et forment un rapport à feuilleter.
 * Les pages portent des schémas sans aucun mot : le texte est dans la page HTML.
 */
import * as THREE from 'three';
import { CONTOURS } from './france.js';
import { COULEURS as C, couleur } from './palette.js';
import { pointsATerre } from './terrain.js';

const L = 1.5, H = 2.05; // une page
const PW = 480, PH = 656;

/* ---------- Dessins des pages ---------- */
function page(dessin, fond = C.papier, verso = false) {
  const toile = document.createElement('canvas');
  toile.width = PW; toile.height = PH;
  const g = toile.getContext('2d');
  g.fillStyle = fond; g.fillRect(0, 0, PW, PH);
  g.lineCap = 'round'; g.lineJoin = 'round';
  dessin(g);
  if (fond === C.papier) {
    // Filet de bord et ombre de la reliure (à gauche pour un recto, à droite pour un verso).
    g.strokeStyle = '#A3AEC2'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, PW - 3, PH - 3);
    const x0 = verso ? PW : 0, x1 = verso ? PW - 60 : 60;
    const ombre = g.createLinearGradient(x0, 0, x1, 0);
    ombre.addColorStop(0, 'rgba(20,32,58,.28)'); ombre.addColorStop(1, 'rgba(20,32,58,0)');
    g.fillStyle = ombre; g.fillRect(Math.min(x0, x1), 0, 60, PH);
  }
  const tex = new THREE.CanvasTexture(toile);
  tex.anisotropy = 4;
  return tex;
}
const trait = (g, pts, coul, ep) => { g.strokeStyle = coul; g.lineWidth = ep; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
const rect = (g, x, y, w, h, coul) => { g.fillStyle = coul; g.fillRect(x, y, w, h); };
const rond = (g, x, y, r, coul) => { g.fillStyle = coul; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };

// Page de gauche : un titre et des lignes, figurés par des barres.
const texteFigure = (graine) => (g) => {
  rect(g, 50, 60, 230 + (graine * 37) % 110, 20, C.encre);
  rect(g, 50, 94, 130 + (graine * 53) % 90, 20, C.encre);
  for (let i = 0; i < 15; i++) {
    if (i % 5 === 4) continue;
    rect(g, 50, 170 + i * 28, i % 5 === 3 ? 190 + (graine * 31) % 90 : 350 + ((i * 17 + graine * 7) % 30), 7, '#BBC4D3');
  }
};
const SCHEMAS = [
  // 1. Ce que l'on cherche : barres classées
  (g) => [340, 285, 240, 170, 130, 90, 60].forEach((w, i) => { rect(g, 60, 90 + i * 70, 340, 30, '#E6EAF0'); rect(g, 60, 90 + i * 70, w, 30, C.ardoise); }),
  // 2. Ce qui monte : des courbes, une seule en bordeaux
  (g) => {
    for (let i = 0; i < 6; i++) trait(g, [[50, 110 + i * 88], [430, 110 + i * 88]], '#DDE2EA', 2);
    [[0, 330], [1, 400], [2, 470]].forEach(([k, y]) => trait(g, Array.from({ length: 24 }, (_, i) => [50 + i * 16.5, y + 16 * Math.sin(i * 0.6 + k * 2)]), '#93A3BC', 5));
    trait(g, Array.from({ length: 24 }, (_, i) => [50 + i * 16.5, 500 - 340 * (i / 23) ** 2.4 + 6 * Math.sin(i)]), C.bordeaux, 10);
    rond(g, 430, 160, 13, C.bordeaux);
  },
  // 3. Qui est visible : une mosaïque de sites par famille
  (g) => {
    const f = [C.encre, C.ardoise, C.laiton];
    for (let j = 0; j < 8; j++) for (let i = 0; i < 6; i++) rect(g, 58 + i * 62, 80 + j * 62, 52, 52, j * 6 + i < 9 ? f[0] : j * 6 + i < 28 ? f[1] : f[2]);
  },
  // 4. Ce que répond l'IA : une réponse et ses sources
  (g) => {
    const s = [[90, 470], [190, 540], [300, 540], [395, 470]];
    s.forEach(([x, y]) => trait(g, [[240, 240], [x, y]], C.bordeaux, 4));
    rect(g, 80, 90, 320, 170, '#E4E9F1');
    [0, 1, 2, 3].forEach((i) => rect(g, 108, 122 + i * 30, i === 3 ? 150 : 264, 9, C.encre));
    s.forEach(([x, y], i) => rond(g, x, y, 26, i === 2 ? C.bordeaux : C.encre));
  },
  // 5. Méthode et limites : des mesures avec leur marge d'incertitude
  (g) => {
    for (let i = 0; i < 7; i++) {
      const y = 110 + i * 72, x = 140 + ((i * 83) % 190), m = 34 + ((i * 29) % 46);
      trait(g, [[50, y], [430, y]], '#DDE2EA', 2);
      trait(g, [[x - m, y], [x + m, y]], C.ardoise, 5);
      trait(g, [[x - m, y - 12], [x - m, y + 12]], C.ardoise, 5); trait(g, [[x + m, y - 12], [x + m, y + 12]], C.ardoise, 5);
      rond(g, x, y, 11, C.encre);
    }
  },
];
const couverture = (g) => {
  g.strokeStyle = C.laiton; g.lineWidth = 2; g.strokeRect(24, 24, PW - 48, PH - 48);
  for (const c of CONTOURS) trait(g, [...c, c[0]].map(([x, z]) => [PW / 2 + x * 33, PH / 2 + z * 33]), C.parchemin, 4);
  rect(g, 24, PH - 60, 90, 12, C.parchemin); rect(g, 204, PH - 60, 90, 12, C.parchemin); rect(g, 384, PH - 60, 72, 12, C.parchemin);
};

export const NB_DOUBLES = SCHEMAS.length;

export function creerRapport({ mobile }) {
  const groupe = new THREE.Group();
  const livre = new THREE.Group();
  groupe.add(livre);

  /* ---------- Feuilles : recto = page de droite, verso = page de gauche suivante ---------- */
  const SEG = 12;
  const feuilles = Array.from({ length: NB_DOUBLES + 1 }, (_, k) => {
    const recto = k === 0 ? page(couverture, C.encre) : page(SCHEMAS[k - 1]);
    const verso = k === NB_DOUBLES ? page(() => {}, C.encre) : page(texteFigure(k + 1), C.papier, true);
    verso.wrapS = THREE.RepeatWrapping; verso.repeat.x = -1;
    const geo = new THREE.PlaneGeometry(L, H, SEG, 1);
    const mats = [recto, verso].map((map, i) => new THREE.MeshBasicMaterial({ map, side: i ? THREE.BackSide : THREE.FrontSide, transparent: true }));
    const g = new THREE.Group();
    mats.forEach((m) => { const mesh = new THREE.Mesh(geo, m); mesh.frustumCulled = false; g.add(mesh); });
    livre.add(g);
    return { geo, mats, angle: 0, dernier: -1 };
  });

  function courber(f, k, t) {
    if (Math.abs(t - f.dernier) < 1e-4) return;
    f.dernier = t;
    const pos = f.geo.attributes.position;
    const pli = Math.sin(t * Math.PI) * 0.75; // la page se courbe en tournant
    const z0 = THREE.MathUtils.lerp(-k * 0.014, k * 0.014, t);
    let x = 0, z = z0;
    const pas = L / SEG;
    for (let i = 0; i <= SEG; i++) {
      // Léger galbe près de la reliure quand la page est à plat.
      const galbe = Math.cos(t * Math.PI) * 0.22 * Math.exp(-i / 2.2);
      if (i) { const a = t * Math.PI + pli * (0.5 - i / SEG) + galbe; x += Math.cos(a) * pas; z += Math.sin(a) * pas; }
      for (const j of [0, 1]) pos.setXYZ(j * (SEG + 1) + i, x, j ? -H / 2 : H / 2, z);
    }
    pos.needsUpdate = true;
    f.mats.forEach((m) => m.color.setScalar(1 - 0.16 * Math.sin(t * Math.PI)));
  }

  /* ---------- Points : du territoire aux pages ---------- */
  const n = mobile ? 900 : 3200;
  const depart = pointsATerre(n);
  const a = new Float32Array(n * 3), b = new Float32Array(n * 3), al = new Float32Array(n);
  depart.forEach(([x, z], i) => {
    a.set([x, 0.05, z], i * 3);
    // À l'arrivée, les points s'alignent sur la page comme des lignes.
    b.set([Math.random() * L - L / 2, (Math.floor(Math.random() * 34) / 33 - 0.5) * H, 0.02], i * 3);
    al[i] = Math.random();
  });
  const nuageGeo = new THREE.BufferGeometry();
  nuageGeo.setAttribute('position', new THREE.BufferAttribute(a, 3));
  nuageGeo.setAttribute('arrivee', new THREE.BufferAttribute(b, 3));
  nuageGeo.setAttribute('hasard', new THREE.BufferAttribute(al, 1));
  const nuageU = {
    t: { value: 0 }, taille: { value: 1 }, pose: { value: new THREE.Matrix4() }, opacite: { value: 0 },
    c1: { value: couleur('encre') }, c2: { value: couleur('ardoise') }, c3: { value: couleur('bordeaux') },
  };
  const nuage = new THREE.Points(nuageGeo, new THREE.ShaderMaterial({
    uniforms: nuageU, transparent: true, depthWrite: false,
    vertexShader: /* glsl */ `
      attribute vec3 arrivee; attribute float hasard;
      uniform float t, taille; uniform mat4 pose; varying float vA;
      void main() {
        float k = smoothstep(0.0, 1.0, clamp(t * 1.6 - hasard * 0.6, 0.0, 1.0));
        vec3 p = mix(position, (pose * vec4(arrivee, 1.0)).xyz, k);
        p.y += sin(k * 3.14159) * (0.4 + hasard * 0.9);
        vA = hasard;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = taille * (0.45 + hasard * 0.35) / -mv.z;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 c1, c2, c3; uniform float opacite; varying float vA;
      void main() {
        vec2 q = gl_PointCoord - 0.5; if (dot(q, q) > 0.25) discard;
        gl_FragColor = vec4(vA > 0.97 ? c3 : vA > 0.5 ? c2 : c1, opacite);
      }`,
  }));
  nuage.frustumCulled = false;
  groupe.add(nuage);

  let ouverture = 0; // nombre de feuilles tournées, valeur affichée
  return {
    groupe, livre, NB_DOUBLES,
    regler(taille) { nuageU.taille.value = taille; },
    /** p : assemblage (0 à 1). double : 0 = fermé, 1 à 5 = double page. Renvoie true si ça bouge encore. */
    avancer(p, double, dt, immediat) {
      groupe.visible = p > 0.001;
      if (!groupe.visible) { ouverture = 0; return false; }
      nuageU.t.value = Math.min(1, p / 0.8);
      nuageU.opacite.value = Math.min(1, p * 8) * (1 - THREE.MathUtils.smoothstep(p, 0.82, 1));
      const op = THREE.MathUtils.smoothstep(p, 0.68, 0.92);
      livre.visible = op > 0;
      const cible = p > 0.9 ? double : 0;
      const ecart = cible - ouverture;
      ouverture = immediat || Math.abs(ecart) < 0.002 ? cible : ouverture + Math.sign(ecart) * Math.min(Math.abs(ecart), dt * Math.max(1.3, Math.abs(ecart) * 2.5));
      feuilles.forEach((f, k) => {
        const t = THREE.MathUtils.smootherstep(ouverture - k, 0, 1);
        courber(f, k, t);
        f.mats.forEach((m) => { m.opacity = op; m.depthWrite = op > 0.5; });
      });
      // Fermé, le livre est centré sur sa couverture ; ouvert, sur sa reliure.
      const o = THREE.MathUtils.smoothstep(ouverture, 0, 1);
      livre.children.forEach((c) => { c.position.x = (-L / 2) * (1 - o); });
      livre.updateMatrixWorld();
      nuageU.pose.value.copy(livre.matrixWorld);
      return ouverture !== cible;
    },
  };
}
