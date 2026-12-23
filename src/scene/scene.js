/**
 * Chef d'orchestre de la 3D.
 * Le défilement donne une position continue entre six stations ; la caméra
 * et le relief s'interpolent entre elles. Rien ici ne retient le défilement.
 */
import * as THREE from 'three';
import { COULEURS } from './palette.js';
import { VILLES } from './france.js';
import { creerTerrain, placerThemes, NB_THEMES } from './terrain.js';
import { creerReponse } from './reponse.js';
import { creerRapport } from './rapport.js';
import { DOMAINES, RECIT, lireThemes, lireVille, tirage } from '../donnees.js';

const ville = (id) => VILLES.find((v) => v.id === id);
const LYON = ville('lyon');
const FOV = 32, TAN = Math.tan((FOV / 2) * (Math.PI / 180));
const { lerp, smoothstep, clamp, degToRad } = THREE.MathUtils;

/**
 * Stations. cadre = [largeur, hauteur] que l'on veut voir, en unités de scène.
 * decal = déplacement de la scène à l'écran, pour laisser la place au texte
 * (sur grand écran, le déplacement horizontal est calculé d'après la largeur du texte).
 */
const PLAN = {
  large: {
    accueil: { cible: [0.25, 0, 0.1], az: -14, el: 47, cadre: [11.8, 9.8], decal: [0.2, 0.03], villes: 1 },
    ville: { cible: [LYON.x, 0.35, LYON.z], az: 10, el: 40, cadre: [4.9, 3.5], decal: [0.19, 0.02], villes: 0 },
    hausse: { cible: null, az: 34, el: 27, cadre: [3.2, 2.8], decal: [0.19, 0.02], villes: 0 },
    reponse: { cible: null, az: 14, el: 18, cadre: [5.6, 4.9], decal: [0.19, 0], villes: 0 },
    demo: { cible: null, az: -8, el: 43, cadre: [4.9, 3.6], decal: [0.21, 0.02], villes: 0 },
    rapport: { cible: [0.2, 2.6, 0.4], az: 0, el: 38, cadre: [3.12, 2.6], decal: [0.2, 0.02], villes: 0 },
  },
  etroit: {
    accueil: { cible: [0.25, 0, 0.1], az: -10, el: 52, cadre: [10.6, 9], decal: [0, 0.3], villes: 1 },
    ville: { cible: [LYON.x, 0.3, LYON.z], az: 10, el: 46, cadre: [4.1, 5], decal: [0, -0.19], villes: 0 },
    hausse: { cible: null, az: 34, el: 32, cadre: [2.7, 5.4], decal: [0, -0.17], villes: 0 },
    reponse: { cible: null, az: 14, el: 20, cadre: [3.6, 7], decal: [0, -0.21], villes: 0 },
    demo: { cible: null, az: -8, el: 48, cadre: [4.2, 5], decal: [0, 0], villes: 0 },
    rapport: { cible: [0.2, 2.6, 0.4], az: 0, el: 38, cadre: [3.12, 3.1], decal: [0, 0], villes: 0 },
  },
};
const NOMS = Object.keys(PLAN.large);

export function creerScene({ toile, calque, reduit, qualiteFixe, zonesTexte }) {
  const mobile = matchMedia('(max-width: 820px), (pointer: coarse)').matches;
  const rendu = new THREE.WebGLRenderer({
    canvas: toile, antialias: true, powerPreference: 'high-performance',
    // Sans accélération matérielle, on préfère l'image fixe à une page lente.
    failIfMajorPerformanceCaveat: !qualiteFixe,
  });
  rendu.outputColorSpace = THREE.LinearSRGBColorSpace;
  rendu.setClearColor(COULEURS.large);
  let densite = Math.min(devicePixelRatio, mobile ? 1.5 : 2);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 80);
  const terrain = creerTerrain({ mobile });
  const reponse = creerReponse();
  const rapport = creerRapport({ mobile });
  scene.add(terrain.groupe, reponse.groupe, rapport.groupe);

  /* ---------- État ---------- */
  let L = 1, H = 1, etroit = false, stations = [];
  let voulu = { pos: 0, avance: NOMS.map(() => 0) }; // donné par le défilement
  let pos = 0, avance = NOMS.map(() => 0);           // valeurs amorties
  const demo = { domaine: 'travail', ville: LYON };
  let double = 1, fige = reduit, visible = true, sale = true, temps = 0, age = 0, imageId = 0, dernier = 0;

  const villesH = VILLES.map(() => 0);
  const phases = VILLES.map((v) => tirage(v.id) * 6.28);
  // Emplacements de thèmes : un pic s'efface, change de place, puis remonte.
  const emplacements = Array.from({ length: NB_THEMES }, () => ({ h: 0, cible: 0, hausse: 0, cle: '', suivant: null }));

  /* ---------- Étiquettes HTML ---------- */
  function etiquette(classe, texte) {
    const el = document.createElement('div');
    el.className = `etiquette ${classe}`;
    el.textContent = texte;
    calque.append(el);
    return { el, p: new THREE.Vector3(), montre: false, w: 0, h: 0 };
  }
  const mesurer = (e) => { e.w = e.el.offsetWidth; e.h = e.el.offsetHeight; };
  const VILLES_NOMMEES = ['paris', 'lyon', 'marseille', 'bordeaux', 'lille', 'nantes', 'strasbourg', 'toulouse'];
  const etVilles = VILLES.map((v) => etiquette('e-ville', v.nom));
  const etThemes = emplacements.map(() => etiquette('e-theme', ''));
  const etCentre = etiquette('e-centre', 'Lyon');
  const etQuestion = etiquette('e-question', '« contester un congé donné par le bailleur »');
  const etReponse = etiquette('e-reponse', 'Réponse rédigée par l’IA de Google');
  const etSources = ['Site public', 'Annuaire juridique', 'Cabinet d’avocat', 'Site d’information'].map((s) => etiquette('e-source', s));
  const toutes = [...etVilles, ...etThemes, etCentre, etQuestion, etReponse, ...etSources];

  /* ---------- Cadrages ---------- */
  // Largeur de la marge de texte, définie dans le CSS (--colonne).
  const largeurMarge = () => calque.parentElement.querySelector('.gabarit').offsetWidth;
  function calculerStations() {
    const plan = PLAN[etroit ? 'etroit' : 'large'];
    const sujet = placerThemes(LYON)[0];
    const cibles = {
      hausse: [sujet.x, etroit ? 0.75 : 0.8, sujet.z],
      reponse: [sujet.x, etroit ? 2.5 : 2.3, sujet.z],
      demo: demo.ville ? [demo.ville.x, 0.3, demo.ville.z] : [0.25, 0, 0.1],
    };
    stations = NOMS.map((nom) => {
      const s = { ...plan[nom], cible: new THREE.Vector3(...(plan[nom].cible ?? cibles[nom])) };
      if (nom === 'demo' && !demo.ville) Object.assign(s, { cadre: etroit ? [10.6, 11] : [11.4, 9.6], villes: 1 });
      // Largeur prise par la colonne de texte, puis part de l'écran laissée à la 3D.
      const marge = clamp(L * 0.044, 18, 72);
      const texte = etroit ? 0 : (nom === 'accueil' ? marge + Math.min(545, L * 0.4) : largeurMarge()) / L;
      const place = etroit ? 0.94 : 0.96 - texte;
      if (!etroit) s.decal = [texte / 2, s.decal[1]];
      s.place = place;
      s.dist = Math.max(s.cadre[1] / (2 * TAN), s.cadre[0] / (2 * TAN * camera.aspect * place));
      return s;
    });
  }
  const versCamera = (az, el) => new THREE.Vector3(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az));

  function composerReponse() {
    const s = stations[3], sujet = placerThemes(LYON)[0];
    const vers = versCamera(degToRad(s.az), degToRad(s.el));
    const droite = new THREE.Vector3(0, 1, 0).cross(vers).normalize();
    const demiH = s.dist * TAN;
    reponse.composer({
      depart: new THREE.Vector3(sujet.x, 0.85, sujet.z), centre: s.cible, droite, haut: vers.clone().cross(droite),
      demiLargeur: demiH * camera.aspect * s.place * (etroit ? 1 : 0.92), demiHauteur: demiH * (etroit ? 0.52 : 0.84),
      format: etroit ? 'etroit' : L * s.place < 700 ? 'moyen' : 'large',
    });
  }

  function redimensionner() {
    // Sur mobile, la barre d'adresse change la hauteur : le CSS (100lvh) la stabilise.
    L = toile.clientWidth; H = toile.clientHeight;
    if (!L || !H) return;
    etroit = L <= 960;
    camera.aspect = L / H;
    rendu.setPixelRatio(densite);
    rendu.setSize(L, H, false);
    calculerStations();
    composerReponse();
    rapport.livre.position.copy(stations[5].cible);
    rapport.livre.rotation.x = degToRad(-stations[5].el + 6);
    rapport.regler(H * densite * 0.05);
    toutes.forEach(mesurer);
    sale = true;
  }

  /* ---------- Relief ---------- */
  // À l'ouverture, la carte est plate ; les villes se lèvent depuis Paris.
  const PARIS = ville('paris');
  const lever = (x, z) => {
    if (reduit) return 1;
    const t = clamp((age - Math.hypot(x - PARIS.x, z - PARIS.z) * 0.16) / 1.5, 0, 1);
    return 1 - (1 - t) ** 3 * Math.cos(t * 5); // dépasse un peu, puis se pose
  };
  const curseur = { x: 0, z: 0, force: 0, cible: 0, nx: 0, ny: 0, ax: 0, ay: 0 };

  function animerRelief(dt) {
    let bouge = false;
    terrain.uniforms.uTemps.value = temps;
    // Part de la vue de France (1) ou de la vue d'une ville (0).
    const i = Math.min(Math.floor(pos), 4), f = smoothstep(pos - i, 0.1, 0.85);
    const france = lerp(stations[i].villes, stations[i + 1].villes, f);
    const aplati = 1 - smoothstep(pos, 4.15, 4.8);
    const enDemo = pos > 3.5;
    const amorti = reduit ? 1 : 1 - Math.exp(-dt * 5);

    VILLES.forEach((v, k) => {
      const niveau = enDemo ? lireVille(demo.domaine, v.id) : lireVille('accueil', v.id);
      const cible = 0.25 + 1.35 * niveau;
      if (Math.abs(cible - villesH[k]) > 0.002) { villesH[k] += (cible - villesH[k]) * amorti; bouge = true; }
      // Chaque ville suit son propre rythme : l'ordre des sommets change sans cesse.
      const souffle = 1 + 0.2 * Math.sin(temps * 0.55 + phases[k]) + 0.1 * Math.sin(temps * 1.27 + phases[k] * 3);
      terrain.uniforms.uVilles.value[k].z = villesH[k] * souffle * france * aplati * lever(v.x, v.z);
    });

    const lieu = enDemo ? demo.ville ?? LYON : LYON;
    // Onde : elle part toutes les 6 secondes et s'éteint en s'éloignant.
    const o = temps % 6, origine = france > 0.5 ? PARIS : lieu;
    terrain.uniforms.uOnde.value.set(origine.x, origine.z, o * lerp(0.75, 1.7, france), reduit ? 0 : (enDemo || france > 0.5 ? 0.36 : 0.16) * smoothstep(o, 0, 0.6) * (1 - smoothstep(o, 3.6, 5.8)));
    curseur.force += (curseur.cible - curseur.force) * (1 - Math.exp(-dt * 4));
    terrain.uniforms.uCurseur.value.set(curseur.x, curseur.z, curseur.force * aplati);
    const themes = enDemo ? lireThemes(demo.domaine, demo.ville?.id ?? 'france') : RECIT;
    const places = placerThemes(lieu);
    emplacements.forEach((e, k) => {
      const t = themes[k], cle = `${lieu.id}/${t.nom}`;
      if (e.cle !== cle) {
        // On abaisse d'abord l'ancien pic, puis on installe le nouveau.
        if (e.cle && e.h > 0.02 && !reduit) { e.h += (0 - e.h) * (1 - Math.exp(-dt * 11)); if (e.h < 0.03) e.h = 0; bouge = true; }
        else {
          Object.assign(e, { cle, h: 0, hausse: t.tendance === 'hausse' ? 1 : 0, valeur: t.valeur });
          terrain.uniforms.uThemes.value[k].x = places[k].x;
          terrain.uniforms.uThemes.value[k].y = places[k].z;
          etThemes[k].el.textContent = t.nom;
          etThemes[k].el.classList.toggle('hausse', !!e.hausse);
          mesurer(etThemes[k]);
          bouge = true;
        }
      } else {
        let cible = 0.2 + 0.95 * e.valeur;
        // Le sujet qui monte : bas au départ, il s'élève avec le défilement.
        if (!enDemo && e.hausse) cible = lerp(0.35, 0.98, smoothstep(pos + avance[2] * 0.9, 1.7, 2.8)) - 0.1 * smoothstep(pos, 2.4, 3);
        if (Math.abs(cible - e.h) > 0.002) { e.h += (cible - e.h) * amorti; bouge = true; }
      }
      const souffle = 1 + 0.11 * Math.sin(temps * 0.75 + k * 1.7) + 0.05 * Math.sin(temps * 1.6 + k * 2.9);
      terrain.uniforms.uThemes.value[k].z = e.h * souffle * (1 - france) * aplati;
      terrain.uniforms.uHausse.value[k] = e.hausse * (enDemo ? 1 : smoothstep(pos, 1.4, 2));
    });
    terrain.voiler(0.7 * smoothstep(pos, 4.35, 5));
    return { bouge, france, lieu, enDemo };
  }

  /* ---------- Caméra ---------- */
  const cible = new THREE.Vector3();
  function placerCamera() {
    const i = Math.min(Math.floor(pos), 4), f = smoothstep(pos - i, 0, 1);
    const a = stations[i], b = stations[i + 1];
    cible.lerpVectors(a.cible, b.cible, f);
    const dist = Math.exp(lerp(Math.log(a.dist), Math.log(b.dist), f)); // zoom régulier
    const az = lerp(a.az, b.az, f) + (reduit ? 0 : 6 * (avance[1] * (pos < 2.5 ? 1 : 0) * (1 - clamp(pos - 1, 0, 1))));
    // La caméra dérive lentement et suit un peu la souris.
    const calme = 1 - smoothstep(pos, 4.2, 4.9);
    const azVif = az + (2.2 * Math.sin(temps * 0.16) + curseur.ax * 5) * calme;
    const elVif = lerp(a.el, b.el, f) + (1.2 * Math.sin(temps * 0.11) - curseur.ay * 3) * calme;
    camera.position.copy(cible).addScaledVector(versCamera(degToRad(azVif), degToRad(elVif)), dist);
    camera.lookAt(cible);
    camera.setViewOffset(L, H, -lerp(a.decal[0], b.decal[0], f) * L, -lerp(a.decal[1], b.decal[1], f) * H, L, H);
    camera.updateMatrixWorld();
  }

  /* ---------- Étiquettes : projection et anti-chevauchement ---------- */
  const v = new THREE.Vector3();
  function placerEtiquettes({ france, lieu }) {
    const fin = pos > 4.25;
    VILLES.forEach((c, k) => {
      const noms = etroit ? VILLES_NOMMEES.slice(0, 6) : VILLES_NOMMEES;
      etVilles[k].montre = france > 0.8 && !fin && noms.includes(c.id);
      if (etVilles[k].montre) terrain.sommet(c.x, c.z, etVilles[k].p);
    });
    const vueVille = france < 0.2 && !fin && Math.abs(pos - 3) > 0.45;
    emplacements.forEach((e, k) => {
      etThemes[k].montre = vueVille && e.h > 0.15 && (Math.abs(pos - 2) > 0.45 || k < 3);
      const u = terrain.uniforms.uThemes.value[k];
      if (etThemes[k].montre) terrain.sommet(u.x, u.y, etThemes[k].p);
    });
    etCentre.montre = vueVille && Math.abs(pos - 2) > 0.45;
    if (etCentre.el.textContent !== lieu.nom) { etCentre.el.textContent = lieu.nom; mesurer(etCentre); }
    if (etCentre.montre) etCentre.p.set(lieu.x, terrain.hauteurEn(lieu.x, lieu.z), lieu.z);

    const r = Math.abs(pos - 3) < 0.35 ? progresReponse() : 0;
    etQuestion.montre = r > 0.18; etQuestion.p.copy(reponse.noeuds.question);
    etReponse.montre = r > 0.45; etReponse.p.copy(reponse.noeuds.reponse);
    etSources.forEach((e, k) => { e.montre = r > 0.74 + k * 0.07; e.p.copy(reponse.noeuds.sources[k]); });

    // Les plus importantes d'abord ; une étiquette qui en gêne une autre s'efface.
    const zones = zonesTexte();
    const occupees = [];
    const ordre = [etQuestion, etReponse, ...etSources, ...etThemes, etCentre, ...VILLES_NOMMEES.map((id) => etVilles[VILLES.findIndex((c) => c.id === id)])];
    for (const e of toutes) if (!ordre.includes(e)) e.el.classList.remove('montre');
    for (const e of ordre) {
      let ok = e.montre;
      if (ok) {
        v.copy(e.p).project(camera);
        const x = (v.x * 0.5 + 0.5) * L, y = (0.5 - v.y * 0.5) * H;
        const noeud = e === etQuestion || e === etReponse || etSources.includes(e);
        const haut = noeud ? y - e.h / 2 : y - e.h - 26;
        let gauche = x - e.w / 2;
        if (noeud) gauche = clamp(gauche, 10, L - e.w - 10);
        const b = { l: gauche - 5, t: haut - 3, r: gauche + e.w + 5, b: haut + e.h + (noeud ? 3 : 8) };
        const croise = (z) => b.l < z.r && b.r > z.l && b.t < z.b && b.b > z.t;
        ok = v.z < 1 && b.l > 2 && b.r < L - 2 && b.t > 62 && b.b < H && !zones.some(croise) && (noeud || !occupees.some(croise));
        if (ok) { occupees.push(b); e.el.style.transform = `translate(${gauche.toFixed(1)}px, ${haut.toFixed(1)}px)`; }
      }
      e.el.classList.toggle('montre', ok);
    }
  }
  const progresReponse = () => clamp((pos - 2.75) * 1.4, 0, 0.3) + avance[3] * 1.1;

  /* ---------- Boucle ---------- */
  let cumul = 0, compte = 0;
  function surveiller(ms) {
    // Si l'appareil peine, on réduit la définition plutôt que la fluidité.
    if (qualiteFixe || ms > 1000) return; // au-delà : l'onglet était en veille
    cumul += ms;
    if (++compte < 45) return;
    const moyenne = cumul / compte;
    cumul = compte = 0;
    if (moyenne > (mobile ? 34 : 20) && densite > 0.8) {
      densite = Math.max(0.8, densite * 0.8);
      redimensionner();
    } else if (moyenne > 120) {
      // Même allégée, la scène saccade : l'image fixe sera plus agréable.
      cancelAnimationFrame(imageId);
      toile.dispatchEvent(new CustomEvent('perdue'));
    }
  }

  function image(t) {
    imageId = requestAnimationFrame(image);
    const ms = t - dernier;
    dernier = t;
    if (!visible || document.hidden || !L) return;
    const dt = Math.min(ms / 1000, 0.1);
    let bouge = sale;
    sale = false;

    if (reduit) {
      // Mouvement réduit : on passe d'un cadrage fixe à l'autre, sans travelling.
      const p = Math.round(voulu.pos);
      if (p !== pos) { pos = p; avance = avance.map(() => 1); bouge = true; }
    } else {
      const k = 1 - Math.exp(-dt * 7);
      if (Math.abs(voulu.pos - pos) > 4e-4) { pos += (voulu.pos - pos) * k; bouge = true; } else pos = voulu.pos;
      avance = avance.map((a, i) => {
        if (Math.abs(voulu.avance[i] - a) < 4e-4) return voulu.avance[i];
        bouge = true;
        return a + (voulu.avance[i] - a) * k;
      });
    }
    if (!reduit) age += dt;
    if (!fige && pos < 4.9) { temps += dt; bouge = true; } else if (age < 4 && !reduit) bouge = true;
    if (Math.abs(curseur.cible - curseur.force) > 0.002) bouge = true;
    if (!bouge) return; // rien n'a changé : on ne redessine pas

    curseur.ax += (curseur.nx - curseur.ax) * (1 - Math.exp(-dt * 3));
    curseur.ay += (curseur.ny - curseur.ay) * (1 - Math.exp(-dt * 3));
    const etat = animerRelief(dt);
    placerCamera();
    reponse.avancer(pos > 2.6 && pos < 3.45 ? progresReponse() : 0);
    const feuillette = rapport.avancer(clamp((pos - 4.3) / 0.7, 0, 1), double, dt, reduit);
    placerEtiquettes(etat);
    rendu.render(scene, camera);
    if (etat.bouge || feuillette) sale = true;
    if (!fige) surveiller(ms);
  }

  /* ---------- Souris : le relief se soulève sous le curseur ---------- */
  const rayon = new THREE.Raycaster(), solPlan = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.25), point = new THREE.Vector3();
  if (!reduit) {
    addEventListener('pointermove', (e) => {
      if (fige || !visible || e.pointerType !== 'mouse') return;
      curseur.nx = (e.clientX / L) * 2 - 1;
      curseur.ny = 1 - (e.clientY / H) * 2;
      const surTexte = zonesTexte().some((z) => e.clientX > z.l && e.clientX < z.r && e.clientY > z.t && e.clientY < z.b);
      rayon.setFromCamera(new THREE.Vector2(curseur.nx, curseur.ny), camera);
      if (!surTexte && rayon.ray.intersectPlane(solPlan, point)) { curseur.x = point.x; curseur.z = point.z; curseur.cible = 0.3; } else curseur.cible = 0;
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { curseur.cible = curseur.nx = curseur.ny = 0; });
  }

  new ResizeObserver(redimensionner).observe(toile);
  toile.addEventListener('webglcontextlost', (e) => { e.preventDefault(); cancelAnimationFrame(imageId); toile.dispatchEvent(new CustomEvent('perdue')); });
  redimensionner();
  // Les pages du rapport attendent les polices pour être composées.
  const composerRapport = () => rapport.ecrire({
    domaine: DOMAINES[demo.domaine].nom, ville: demo.ville?.nom ?? 'France entière',
    themes: lireThemes(demo.domaine, demo.ville?.id ?? 'france'),
  });
  composerRapport();
  Promise.all(['600 20px Besley', '400 16px B612', '700 16px B612'].map((p) => document.fonts.load(p)))
    .then(() => { composerRapport(); toutes.forEach(mesurer); sale = true; });
  imageId = requestAnimationFrame(image);

  return {
    defiler(p, a) { voulu = { pos: p, avance: a }; },
    choisir(domaine, idVille) {
      demo.domaine = domaine;
      demo.ville = ville(idVille) ?? null;
      composerRapport();
      const avant = stations[4];
      calculerStations();
      if (!reduit) glisser(avant, stations[4]);
      sale = true;
    },
    tournerPage(n) { double = n; sale = true; },
    figer(oui) { fige = oui; if (oui) curseur.cible = 0; sale = true; },
    voir(oui) { if (oui && !visible) sale = true; visible = oui; },
    infos: () => ({ pos, densite, ...rendu.info.render }),
  };

  /** Déplace en douceur la caméra d'une ville à l'autre. */
  function glisser(avant, apres) {
    const fin = { cible: apres.cible.clone(), dist: apres.dist, villes: apres.villes };
    const debut = { cible: avant.cible.clone(), dist: avant.dist, villes: avant.villes };
    const t0 = performance.now(), ecart = debut.cible.distanceTo(fin.cible);
    const pas = () => {
      if (stations[4] !== apres) return; // un autre choix a été fait entre-temps
      const f = smoothstep((performance.now() - t0) / 1300, 0, 1);
      apres.cible.lerpVectors(debut.cible, fin.cible, f);
      apres.dist = lerp(debut.dist, fin.dist, f) + Math.sin(f * Math.PI) * Math.min(ecart, 4) * 0.7;
      apres.villes = lerp(debut.villes, fin.villes, f);
      sale = true;
      if (f < 1) requestAnimationFrame(pas);
    };
    pas();
  }
}
