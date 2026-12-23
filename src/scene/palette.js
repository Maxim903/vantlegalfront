import * as THREE from 'three';

// Les couleurs sont écrites telles quelles à l'écran : pas de conversion.
THREE.ColorManagement.enabled = false;

/** Mêmes valeurs que les variables CSS de src/style.css. */
export const COULEURS = {
  large: '#E9EDF3', hautFond: '#B9C7DA', parchemin: '#F7F5EF', voisin: '#F1F3F6', ardoise: '#7187A8',
  marine: '#1D3460', encre: '#14203A', falaise: '#A9ADB5', bordeaux: '#7E1B2F', laiton: '#A5854A', papier: '#FDFDFC',
};
export const couleur = (nom) => new THREE.Color(COULEURS[nom]);
