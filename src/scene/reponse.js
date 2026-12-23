/**
 * Scène 4 : une recherche part du relief, l'IA répond, la réponse cite ses sources.
 * Les textes sont des éléments HTML posés sur les nœuds ; ici, seulement les lignes.
 */
import * as THREE from 'three';
import { couleur } from './palette.js';

// Position des nœuds dans le plan de l'écran : x et y de -1 à 1.
const DISPOSITION = {
  large: { question: [-0.42, 0.82], reponse: [0.34, 0.5], sources: [[-0.16, 0.02], [0.12, -0.16], [0.5, 0.02], [0.84, -0.16]] },
  etroit: { question: [-0.1, 0.63], reponse: [0.08, 0.22], sources: [[-0.52, -0.2], [0.52, -0.2], [-0.52, -0.47], [0.52, -0.47]] },
};

export function creerReponse() {
  const groupe = new THREE.Group();
  const noeuds = { question: new THREE.Vector3(), reponse: new THREE.Vector3(), sources: [0, 1, 2, 3].map(() => new THREE.Vector3()) };
  let lignes = [];

  function tube(a, b, bombe, nom, debut, fin, rayon) {
    const milieu = a.clone().lerp(b, 0.5).add(bombe);
    const geo = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, milieu, b), 40, rayon, 6);
    const mat = new THREE.ShaderMaterial({
      uniforms: { c: { value: couleur(nom) }, t: { value: 0 } },
      vertexShader: 'varying float u; void main(){ u = uv.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 c; uniform float t; varying float u; void main(){ if (u > t) discard; gl_FragColor = vec4(c, 1.0); }',
      depthTest: false, transparent: true,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = 5;
    groupe.add(mesh);
    lignes.push({ mesh, debut, fin });
  }

  /** Recalcule la composition pour un cadrage donné (appelé au redimensionnement). */
  function composer({ depart, centre, droite, haut, demiLargeur, demiHauteur, etroit }) {
    for (const { mesh } of lignes) { mesh.geometry.dispose(); mesh.material.dispose(); groupe.remove(mesh); }
    lignes = [];
    const d = DISPOSITION[etroit ? 'etroit' : 'large'];
    const poser = (v, [x, y]) => v.copy(centre).addScaledVector(droite, x * demiLargeur).addScaledVector(haut, y * demiHauteur);
    poser(noeuds.question, d.question);
    poser(noeuds.reponse, d.reponse);
    d.sources.forEach((s, i) => poser(noeuds.sources[i], s));
    const r = demiHauteur * 0.0055;
    tube(depart, noeuds.question, droite.clone().multiplyScalar(-0.85), 'encre', 0, 0.25, r);
    tube(noeuds.question, noeuds.reponse, haut.clone().multiplyScalar(0.2), 'encre', 0.25, 0.5, r);
    noeuds.sources.forEach((s, i) => tube(noeuds.reponse, s, droite.clone().multiplyScalar((i % 2 ? 0.1 : -0.1)), 'bordeaux', 0.5 + i * 0.07, 0.75 + i * 0.07, r));
  }

  function avancer(p) {
    groupe.visible = p > 0.001;
    for (const l of lignes) l.mesh.material.uniforms.t.value = Math.min(1, Math.max(0, (p - l.debut) / (l.fin - l.debut)));
  }
  return { groupe, noeuds, composer, avancer };
}
