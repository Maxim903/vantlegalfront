import * as THREE from 'three';

// Les couleurs sont écrites telles quelles à l'écran : pas de conversion.
THREE.ColorManagement.enabled = false;

/** Mêmes valeurs que les variables CSS de src/style.css. */
export const COULEURS = {
  large: '#F3F5F8', hautFond: '#C3CEDD', parchemin: '#EFE9DB', ardoise: '#7187A8',
  marine: '#1D3460', encre: '#14203A', bordeaux: '#7E1B2F', laiton: '#A5854A', papier: '#FDFDFC',
};
export const couleur = (nom) => new THREE.Color(COULEURS[nom]);
