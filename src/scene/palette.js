import * as THREE from 'three';
import { COULEURS } from './couleurs.js';

export { COULEURS };

// Les couleurs sont écrites telles quelles à l'écran : pas de conversion.
THREE.ColorManagement.enabled = false;

export const couleur = (nom) => new THREE.Color(COULEURS[nom]);
