/**
 * Scène 6 : des points quittent la carte et forment un rapport à feuilleter.
 * Le contenu des pages est composé dans pages.js.
 */
import * as THREE from 'three';
import { COULEURS as C, couleur } from './palette.js';
import { pointsATerre } from './terrain.js';
import { DOUBLES, PH, PW, couverture } from './pages.js';

const L = 1.5, H = 2.05; // une page

/** Une page : une toile que l'on peut réécrire quand le domaine ou la ville change. */
function creerPage({ echelle, fond = C.papier, verso = false, dessin, folio }) {
  const toile = document.createElement('canvas');
  toile.width = PW * echelle; toile.height = PH * echelle;
  const g = toile.getContext('2d');
  const tex = new THREE.CanvasTexture(toile);
  tex.anisotropy = 8;
  function ecrire(d) {
    g.setTransform(echelle, 0, 0, echelle, 0, 0);
    g.fillStyle = fond; g.fillRect(0, 0, PW, PH);
    g.lineCap = 'butt'; g.lineJoin = 'round';
    dessin?.(g, d, folio);
    if (fond === C.papier) {
      // Filet de bord et ombre de la reliure (à gauche pour un recto, à droite pour un verso).
      g.strokeStyle = '#A3AEC2'; g.lineWidth = 2; g.strokeRect(1, 1, PW - 2, PH - 2);
      const x0 = verso ? PW : 0, x1 = verso ? PW - 44 : 44;
      const ombre = g.createLinearGradient(x0, 0, x1, 0);
      ombre.addColorStop(0, 'rgba(20,32,58,.26)'); ombre.addColorStop(1, 'rgba(20,32,58,0)');
      g.fillStyle = ombre; g.fillRect(Math.min(x0, x1), 0, 44, PH);
    }
    tex.needsUpdate = true;
  }
  return { tex, ecrire };
}

export const NB_DOUBLES = DOUBLES.length;

export function creerRapport({ mobile }) {
  const groupe = new THREE.Group();
  const livre = new THREE.Group();
  groupe.add(livre);

  /* ---------- Feuilles : recto = page de droite, verso = page de gauche suivante ---------- */
  const SEG = 12;
  const echelle = mobile ? 1.5 : 2.4; // finesse du texte
  const pages = [];
  const feuilles = Array.from({ length: NB_DOUBLES + 1 }, (_, k) => {
    const pr = creerPage({ echelle, fond: k ? C.papier : C.encre, dessin: k ? DOUBLES[k - 1][1] : couverture, folio: k * 2 + 1 });
    const pv = creerPage({ echelle, fond: k < NB_DOUBLES ? C.papier : C.encre, verso: true, dessin: DOUBLES[k]?.[0], folio: k * 2 + 2 });
    pages.push(pr, pv);
    const recto = pr.tex, verso = pv.tex;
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

  let aEcrire = null; // contenu en attente : on n'écrit que si le livre est regardé
  let ouverture = 0; // nombre de feuilles tournées, valeur affichée
  return {
    groupe, livre, NB_DOUBLES,
    /** Change le contenu : { domaine, ville, themes }. */
    ecrire(d) {
      aEcrire = { ...d, hausse: d.themes.find((t) => t.tendance === 'hausse').nom, baisse: d.themes.find((t) => t.tendance === 'baisse').nom };
    },
    regler(taille) { nuageU.taille.value = taille; },
    /** p : assemblage (0 à 1). double : 0 = fermé, 1 à 5 = double page. Renvoie true si ça bouge encore. */
    avancer(p, double, dt, immediat) {
      groupe.visible = p > 0.001;
      if (!groupe.visible) { ouverture = 0; return false; }
      if (aEcrire) { pages.forEach((page) => page.ecrire(aEcrire)); aEcrire = null; }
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
