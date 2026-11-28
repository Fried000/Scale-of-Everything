import { symbols } from './matter-labs.js';

const periods = [
  'Hydrogen ................ Helium',
  'Lithium Beryllium .......... Boron Carbon Nitrogen Oxygen Fluorine Neon',
  'Sodium Magnesium .......... Aluminium Silicon Phosphorus Sulfur Chlorine Argon',
  'Potassium Calcium Scandium Titanium Vanadium Chromium Manganese Iron Cobalt Nickel Copper Zinc Gallium Germanium Arsenic Selenium Bromine Krypton',
  'Rubidium Strontium Yttrium Zirconium Niobium Molybdenum Technetium Ruthenium Rhodium Palladium Silver Cadmium Indium Tin Antimony Tellurium Iodine Xenon',
  'Caesium Barium . Hafnium Tantalum Tungsten Rhenium Osmium Iridium Platinum Gold Mercury Thallium Lead Bismuth Polonium Astatine Radon',
  'Francium Radium . Rutherfordium Dubnium Seaborgium Bohrium Hassium Meitnerium Darmstadtium Roentgenium Copernicium Nihonium Flerovium Moscovium Livermorium Tennessine Oganesson',
  '.. Lanthanum Cerium Praseodymium Neodymium Promethium Samarium Europium Gadolinium Terbium Dysprosium Holmium Erbium Thulium Ytterbium Lutetium',
  '.. Actinium Thorium Protactinium Uranium Neptunium Plutonium Americium Curium Berkelium Californium Einsteinium Fermium Mendelevium Nobelium Lawrencium',
];
const bonding = {
  H: { slots: 1, color: 0xe4efff, radius: .20 },
  C: { slots: 4, color: 0x758892, radius: .30 },
  N: { slots: 3, color: 0x718eff, radius: .28 },
  O: { slots: 2, color: 0xff8178, radius: .28 },
};
const atomicStarts = [1, 3, 11, 19, 37, 55, 87, 57, 89];

export const elements = periods.flatMap((line, row) => {
  let number = atomicStarts[row];
  let column = 1;
  return line.split(' ').flatMap(name => {
    if (name.startsWith('.')) {
      if (name === '.' && (row === 5 || row === 6)) number += 15;
      column += name.length;
      return [];
    }
    const symbol = symbols[number];
    return [{ number: number++, name, symbol, row: row + 1, column: column++, ...bonding[symbol] }];
  });
}).sort((a, b) => a.number - b.number);
export const bySymbol = new Map(elements.map(element => [element.symbol, element]));
export const atomLimit = 32;

export const examples = [
  { name: 'Hydrogen gas', formula: 'H₂', atoms: ['H', 'H'], bonds: [[0, 1, 1]] },
  { name: 'Water', formula: 'H₂O', atoms: ['O', 'H', 'H'], bonds: [[0, 1, 1], [0, 2, 1]] },
  { name: 'Carbon dioxide', formula: 'CO₂', atoms: ['C', 'O', 'O'], bonds: [[0, 1, 2], [0, 2, 2]] },
];
const molecules = [
  ...examples,
  { name: 'Nitrogen gas', formula: 'N₂', atoms: ['N', 'N'], bonds: [[0, 1, 3]] },
  { name: 'Oxygen gas', formula: 'O₂', atoms: ['O', 'O'], bonds: [[0, 1, 2]] },
  { name: 'Ammonia', formula: 'NH₃', atoms: ['N', 'H', 'H', 'H'], bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1]] },
  { name: 'Methane', formula: 'CH₄', atoms: ['C', 'H', 'H', 'H', 'H'], bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]] },
];

export function bondBetween(bonds, first, second) {
  return bonds.find(bond => (bond.first === first && bond.second === second)
    || (bond.first === second && bond.second === first));
}

export function connectedBonds(bonds, id) {
  return bonds.filter(bond => bond.first === id || bond.second === id);
}

export function availableSlots(atom, bonds) {
  return bySymbol.get(atom.symbol).slots - connectedBonds(bonds, atom.id)
    .reduce((sum, bond) => sum + bond.order, 0);
}

function componentFrom(start, bonds) {
  const component = new Set([start]);
  for (const id of component) {
    for (const bond of connectedBonds(bonds, id)) component.add(bond.first === id ? bond.second : bond.first);
  }
  return component;
}

function matches(molecule, atoms, bonds, matched = []) {
  if (matched.length === atoms.length) return true;
  return atoms.some(atom => atom.symbol === molecule.atoms[matched.length] && !matched.includes(atom.id)
    && matched.every((id, index) => {
      const expected = molecule.bonds.find(([first, second]) => first === index && second === matched.length);
      return (bondBetween(bonds, id, atom.id)?.order ?? 0) === (expected?.[2] ?? 0);
    }) && matches(molecule, atoms, bonds, [...matched, atom.id]));
}

export function recognizedMolecules(atoms, bonds) {
  const seen = new Set();
  const found = new Set();
  for (const atom of atoms) {
    if (seen.has(atom.id)) continue;
    const component = componentFrom(atom.id, bonds);
    for (const id of component) seen.add(id);
    const members = atoms.filter(candidate => component.has(candidate.id));
    const molecule = molecules.find(candidate => candidate.atoms.length === members.length
      && matches(candidate, members, bonds));
    if (molecule) found.add(molecule.name + ' · ' + molecule.formula);
  }
  return [...found];
}

