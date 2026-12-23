import * as THREE from 'three';

// Les couleurs sont écrites telles quelles à l'écran : pas de conversion.
THREE.ColorManagement.enabled = false;

/** Mêmes valeurs que les variables CSS de src/style.css. */
export const COULEURS = {
  large: '#EFF4F4', hautFond: '#BCD6DC', sable: '#EFE3BD', ocre: '#B98437',
  terre: '#74441F', encre: '#0F2B38', magenta: '#A3124A', papier: '#FCFDFB',
};
export const couleur = (nom) => new THREE.Color(COULEURS[nom]);
