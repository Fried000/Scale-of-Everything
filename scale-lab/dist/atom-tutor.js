import { requestedDiagram } from './chemistry-assistant.js';
import { bySymbol, elements } from './chemistry-model.js';

const source = (label, path) => ({ label: 'OpenStax · ' + label, url: 'https://openstax.org/books/chemistry-2e/pages/' + path });
const structure = source('Atomic structure and symbolism', '2-3-atomic-structure-and-symbolism');
const bonding = source('Lewis symbols and structures', '7-3-lewis-symbols-and-structures');
const quantum = source('Electron probability', '6-3-development-of-quantum-theory');
const geometry = source('Molecular shape and polarity', '7-6-molecular-structure-and-polarity');
const periodic = source('The periodic table', '2-5-the-periodic-table');
const choice = (label, query) => ({ label, query });

const cloud = {
  kind: 'electron-cloud', formula: 'H · 1s', name: 'Hydrogen electron cloud', source: quantum,
  description: 'The nucleus sits at the center. Each point is one possible place to find hydrogen’s electron in its lowest-energy state. Bright areas show where it is more likely to be found.',
  atoms: [{ symbol: 'H' }],
};

const concepts = [
  [/\b(?:electron clouds?|atomic orbitals?|electron probability)\b|\b(?:where|likely|probability|find)\b.{0,65}\belectrons?\b.{0,35}\b(?:likely|found|find|be|live)\b|\bwhere\b.{0,35}\b(?:does|is)\b.{0,25}\belectrons?\b/i,
    'A cloud gives you a map of electron probability. An orbital describes one electron state. This picture samples possible positions for a hydrogen atom’s 1s state.', quantum, cloud],
  [/\b(?:atoms? made of|what (?:is|are) atoms?\b|inside an? atom|atomic nucleus|nuclei)\b/i,
    'An atom has a nucleus with positive protons and, in most atoms, neutral neutrons. Negative electrons occupy the space around the nucleus.', structure, cloud],
  [/\b(?:isotopes?|mass number)\b/i,
    'Isotopes of the same element have the same number of protons and different numbers of neutrons. Carbon-12 and carbon-14 both have six protons. Carbon-14 has two more neutrons.', structure, null,
    [choice('Watch carbon-14 decay', 'demo: isotope'), choice('Count carbon-14’s neutrons', 'How many neutrons does carbon-14 have?')]],
  [/\b(?:ions?|anions?|cations?)\b/i,
    'An ion has an electric charge. Losing electrons gives an atom or molecule a positive charge. Gaining electrons gives it a negative charge.', structure, null,
    [choice('See sodium and chloride ions in a crystal', 'material: table salt'), choice('Watch salt dissolve', 'demo: salt')]],
  [/\b(?:valence electrons?|lewis dots?|lewis structures?|octet rule|lone pairs?)\b/i,
    'In a Lewis diagram, dots represent outer electrons. A line represents one shared pair. Oxygen in water makes two bonds and has two pairs of electrons it keeps to itself.', bonding, requestedDiagram('H2O')],
  [/\b(?:covalent bonds?|double bonds?|triple bonds?|single bonds?)\b/i,
    'A covalent bond shares electrons between atoms. Each line represents one shared pair. Count one line in hydrogen, two in oxygen, and three in nitrogen.', bonding, null,
    [choice('Hydrogen’s single bond', 'H2'), choice('Oxygen’s double bond', 'O2'), choice('Nitrogen’s triple bond', 'N2')]],
  [/\b(?:ionic bonds?|ionic compounds?)\b/i,
    'Ionic bonding is the attraction between positively and negatively charged ions. In table salt, sodium and chloride ions arrange into a repeating crystal.', structure, null,
    [choice('See the salt lattice', 'material: table salt')]],
  [/\b(?:atomic mass|atomic weight)\b/i,
    'The atomic mass of a specific isotope describes one atom. The atomic weight shown on many periodic tables takes into account the masses and relative abundances of the isotopes in a typical sample.', structure],
  [/\b(?:why (?:are|is) .{0,20}(?:water|h2o).{0,20}bent|shape of (?:a )?water molecule|water molecule bent)\b/i,
    'Water has two bonds and two lone pairs around oxygen. These groups spread out around the oxygen. With the hydrogens on only two of the four sides, the molecule has a bent shape.', geometry,
    requestedDiagram('H2O'), [choice('Compare with straight carbon dioxide', 'CO2')]],
  [/\b(?:why (?:do|would) atoms (?:stick|bond)|what (?:is|are) (?:a )?chemical bonds?)\b/i,
    'A chemical bond holds atoms together. Atoms can share electrons in a covalent bond. In an ionic compound, oppositely charged ions attract each other.', bonding, null,
    [choice('See a shared electron pair', 'H2'), choice('See an ionic crystal', 'material: table salt')]],
  [/\b(?:what (?:is|are) (?:the )?periodic table|how (?:does|is) the periodic table)\b/i,
    'The periodic table orders elements by their atomic number, the number of protons. Columns group elements that often have similar patterns in how they bond or react.', periodic, null,
    [choice('Hydrogen, atomic number 1', 'hydrogen atom'), choice('Carbon, atomic number 6', 'carbon atom'), choice('Iron, atomic number 26', 'iron atom')]],
];

const names = new Map(elements.map(element => [element.name.toLowerCase(), element]));
names.set('aluminum', bySymbol.get('Al'));
names.set('cesium', bySymbol.get('Cs'));
names.set('sulphur', bySymbol.get('S'));
const exactElement = term => names.get(term.toLowerCase()) ?? bySymbol.get(term);
const countQuestion = /\b(?:how many|count|number of)\s+(?:(protons?|neutrons?|electrons?)\b)|\batomic number\b/i;
const questionCue = /\b(?:what|what's|why|how|show|explain|learn|describe|tell me|look)\b/i;

function atomCounts(question, diagram) {
  const metric = question.match(countQuestion);
  if (!metric || /\b(?:valence|outer|paired|unpaired)\b/i.test(question)) return undefined;
  const namedIsotope = /\b([a-z]{1,20})\s*[-–]\s*(\d{1,3})\b/gi;
  const indexedIsotope = /(?:^|[\s(])(\d{1,3})\s?([A-Z][a-z]?)(?=[^\w]|$)/g;
  const isotopes = [...question.matchAll(namedIsotope), ...[...question.matchAll(indexedIsotope)].map(match => [match[0], match[2], match[1]])];
  const selectedIsotope = isotopes.map(([, term, mass]) => [exactElement(term), Number(mass)]).find(([element]) => element);
  const [isotope, mass] = selectedIsotope ?? [];
  const possible = [...question.matchAll(/\b[a-z]+\b/gi)].map(([word]) => exactElement(word)).filter(Boolean);
  const inContext = /\b(?:it|its|this|that)\b/i.test(question) && diagram?.atoms?.length === 1 && bySymbol.get(diagram.atoms[0].symbol);
  const element = isotope ?? possible[0] ?? inContext;
  if (!element || new Set(possible).size > 1 || /\b(?:ions?|charge[ds]?)\b|[A-Z][a-z]?(?:[⁺⁻]|[+-](?:\s|$))/i.test(question)) return undefined;
  const { name, number } = element;
  const particle = metric[1]?.toLowerCase().replace(/s$/, '');
  let text = name + ' has atomic number ' + number + ', which is the number of protons in its nucleus.';
  if (particle === 'electron') text = 'A neutral ' + name.toLowerCase() + ' atom has ' + number + ' electron' + (number === 1 ? '' : 's') + ', the same as its number of protons.';
  if (particle === 'neutron') {
    text = mass === undefined
      ? 'The number of neutrons depends on the isotope of ' + name.toLowerCase() + '. Subtract its atomic number (' + number + ') from the isotope’s mass number.'
      : mass < number ? 'That mass number is too low for ' + name.toLowerCase() + '. The nucleus already has ' + number + ' protons.'
        : 'With a mass number of ' + mass + ', a ' + name.toLowerCase() + ' nucleus would have ' + (mass - number) + ' neutrons (' + mass + ' − ' + number + ').';
  }
  return { text, source: structure, diagram: requestedDiagram(name + ' atom') };
}

export function atomHelp(question, diagram) {
  const specific = atomCounts(question, diagram);
  if (specific) return specific;
  if (!questionCue.test(question) || /\b(?:how many|compare|difference between|mix|reacts? with)\b/i.test(question)) return undefined;
  const concept = concepts.find(([pattern]) => pattern.test(question));
  if (!concept) return undefined;
  const [, text, reference, figure, choices] = concept;
  return { text, source: reference, diagram: figure, choices };
}
