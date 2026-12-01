const symbols = ('· H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn '
  + 'Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd '
  + 'Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es '
  + 'Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og').split(' ');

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
const atomicStarts = [1, 3, 11, 19, 37, 55, 87, 57, 89];

export const elements = periods.flatMap((line, row) => {
  let number = atomicStarts[row];
  return line.split(' ').flatMap(name => {
    if (name.startsWith('.')) {
      if (name === '.' && (row === 5 || row === 6)) number += 15;
      return [];
    }
    const symbol = symbols[number];
    return [{ number: number++, name, symbol }];
  });
}).sort((a, b) => a.number - b.number);
export const bySymbol = new Map(elements.map(element => [element.symbol, element]));

const examples = [
  { name: 'Hydrogen gas', formula: 'H₂', atoms: ['H', 'H'], bonds: [[0, 1, 1]] },
  { name: 'Water', formula: 'H₂O', atoms: ['O', 'H', 'H'], bonds: [[0, 1, 1], [0, 2, 1]] },
  { name: 'Carbon dioxide', formula: 'CO₂', atoms: ['C', 'O', 'O'], bonds: [[0, 1, 2], [0, 2, 2]] },
];
export const molecules = [
  ...examples,
  { name: 'Nitrogen gas', formula: 'N₂', atoms: ['N', 'N'], bonds: [[0, 1, 3]] },
  { name: 'Oxygen gas', formula: 'O₂', atoms: ['O', 'O'], bonds: [[0, 1, 2]] },
  { name: 'Ammonia', formula: 'NH₃', atoms: ['N', 'H', 'H', 'H'], bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1]] },
  { name: 'Methane', formula: 'CH₄', atoms: ['C', 'H', 'H', 'H', 'H'], bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]] },
  { name: 'Hydrogen peroxide', formula: 'H₂O₂', atoms: ['H', 'O', 'O', 'H'], bonds: [[0, 1, 1], [1, 2, 1], [2, 3, 1]] },
  { name: 'Carbonic acid', formula: 'H₂CO₃', atoms: ['C', 'O', 'O', 'O', 'H', 'H'], bonds: [[0, 1, 2], [0, 2, 1], [0, 3, 1], [2, 4, 1], [3, 5, 1]] },
  { name: 'Hydrogen chloride', formula: 'HCl', atoms: ['H', 'Cl'], bonds: [[0, 1, 1]] },
  ...[['F', 'Fluorine'], ['Cl', 'Chlorine'], ['Br', 'Bromine'], ['I', 'Iodine']].map(([symbol, name]) => ({
    name: name + ' molecule', formula: symbol + '₂', atoms: [symbol, symbol], bonds: [[0, 1, 1]],
  })),
];
