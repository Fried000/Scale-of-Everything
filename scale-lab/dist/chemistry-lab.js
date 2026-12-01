import { Group } from './vendor/three.module.min.js';
import { bondlightName, createBondlight } from './bondlight.js';

export function chemistryLab() {
  return {
    group: new Group(),
    name: bondlightName,
    hint: 'Ask about atoms, everyday materials, compounds, or reactions.',
    simplification: 'Structures can come from PubChem. Reaction animations illustrate an overall change.',
    assistant: createBondlight(),
    controls: [],
    draw() {},
    advance() {},
    metrics() { return []; },
  };
}
