import { elements, molecules } from './chemistry-model.js';

const atoms = {
  H: ['Hydrogen', [0]],
  C: ['Carbon', [0, 90, 180, 270]],
  N: ['Nitrogen', [[270], 0, 90, 180]],
  O: ['Oxygen', [[270], [90], 0, 180]],
};
const halogenLayout = [[[-1.09, 0], [1.09, 0]], [[90, 180, 270], [90, 0, 270]],
  'One shared electron pair forms a single bond between the two atoms. Each atom has three lone pairs.'];

// Coordinates and electron directions describe Lewis diagrams, not molecular geometry.
const layouts = {
  'H₂': [[[-1, 0], [1, 0]], [], 'Each hydrogen shares one electron. One line shows the pair they share.'],
  'H₂O': [[[0, -.45], [-1.12, .56], [1.12, .56]], [[-122, -58]], 'Oxygen shares a pair with each hydrogen and keeps two lone pairs.'],
  'CO₂': [[[0, 0], [-1.5, 0], [1.5, 0]], [[], [90, 270], [90, 270]], 'Carbon shares two electron pairs with each oxygen, so each bond has two lines.'],
  'N₂': [[[-1.12, 0], [1.12, 0]], [[180], [0]], 'The three lines show three shared pairs. Each nitrogen also has one lone pair.'],
  'O₂': [[[-1.08, 0], [1.08, 0]], [[145, 215], [-35, 35]], 'The two lines show two shared pairs. Each oxygen also has two lone pairs.'],
  'NH₃': [[[0, -.17], [-1.24, -.17], [1.24, -.17], [0, 1.07]], [[270]], 'Nitrogen makes three single bonds and keeps one lone pair.'],
  'CH₄': [[[0, 0], [-1.18, 0], [1.18, 0], [0, -1.18], [0, 1.18]], [], 'Carbon makes four single bonds, one to each hydrogen.'],
  'H₂O₂': [[[-1.45, .7], [-.57, -.2], [.57, -.2], [1.45, .7]], [[], [205, 275], [265, 335]], 'A single bond connects two oxygens. Each oxygen also bonds to a hydrogen and has two lone pairs.'],
  'H₂CO₃': [[[0, 0], [0, -1.17], [-1.07, .68], [1.07, .68], [-2.08, .03], [2.08, .03]], [[], [202, 338], [168, 90], [12, 90]], 'One oxygen is double-bonded to carbon. The other two make single bonds to carbon and each holds one hydrogen.'],
  HCl: [[[-1.08, 0], [1.08, 0]], [[], [270, 0, 90]], 'Hydrogen and chlorine share an electron pair. Chlorine holds the pair more strongly and has three lone pairs.'],
  'F₂': halogenLayout,
  'Cl₂': halogenLayout,
  'Br₂': halogenLayout,
  'I₂': halogenLayout,
};

const subscripts = '₀₁₂₃₄₅₆₇₈₉';
const plain = text => text.replace(/[₀-₉]/g, digit => String(subscripts.indexOf(digit))).toLowerCase();

function directions(values) {
  return values.map(value => ({
    angle: (Array.isArray(value) ? value[0] : value) * Math.PI / 180,
    count: Array.isArray(value) ? 2 : 1,
  }));
}

function atomicDiagram(symbol, [name, electrons]) {
  const total = electrons.reduce((sum, value) => sum + (Array.isArray(value) ? 2 : 1), 0);
  return {
    name: name + ' atom', formula: symbol,
    atoms: [{ symbol, x: 0, y: 0, dots: directions(electrons) }], bonds: [],
    description: total === 1 ? 'Hydrogen has one outer electron. The dot shows it.' : name + ' has ' + total + ' outer electrons. Each dot shows one.',
  };
}

const atomDiagrams = Object.entries(atoms).map(([symbol, data]) => atomicDiagram(symbol, data));
for (const { symbol, name, number } of elements) {
  if (atoms[symbol]) continue;
  atomDiagrams.push({
    name: name + ' atom', formula: symbol, kind: 'element',
    atoms: [{ symbol, x: 0, y: 0, dots: [] }], bonds: [],
    description: name + ' has atomic number ' + number + '. Its nucleus contains ' + number + ' protons, and a neutral atom has the same number of electrons. The number of neutrons depends on the isotope.',
    source: { label: 'IUPAC · Periodic table', url: 'https://iupac.org/what-we-do/periodic-table-of-elements/' },
  });
}
const moleculeDiagrams = molecules.map(({name, formula, atoms: elements, bonds}) => {
  const [positions, pairs, description] = layouts[formula];
  return {
    name, formula, bonds, description,
    atoms: elements.map((symbol, index) => ({
      symbol, x: positions[index][0], y: positions[index][1],
      dots: directions((pairs[index] ?? []).map(angle => [angle])),
    })),
  };
});

export const hydrogenAtom = atomDiagrams[0];
const aliases = new Map();
for (const diagram of moleculeDiagrams) {
  aliases.set(plain(diagram.formula), diagram);
  aliases.set(diagram.name.toLowerCase(), diagram);
}
for (const diagram of atomDiagrams) {
  const name = diagram.name.toLowerCase().replace(/ atom$/, '');
  aliases.set(name, diagram);
  if (atoms[diagram.formula]) aliases.set(diagram.formula.toLowerCase(), diagram);
  aliases.set(name + ' atom', diagram);
  aliases.set(diagram.formula.toLowerCase() + ' atom', diagram);
}
aliases.set('aluminum', aliases.get('aluminium'));
aliases.set('aluminum atom', aliases.get('aluminium atom'));
aliases.set('cesium', aliases.get('caesium'));
aliases.set('cesium atom', aliases.get('caesium atom'));
aliases.set('sulphur', aliases.get('sulfur'));
aliases.set('sulphur atom', aliases.get('sulfur atom'));
aliases.set('oxygen molecule', aliases.get('o2'));
aliases.set('nitrogen molecule', aliases.get('n2'));
aliases.set('hydrogen molecule', aliases.get('h2'));

export function compoundQuery(request) {
  return request.normalize('NFKC').trim().replace(/\s+/g, ' ')
    .replace(/[.!?]+$/, '').trim()
    .replace(/^(?:hey[, ]+)?(?:please\s+)?/i, '')
    .replace(/^(?:i (?:wanna (?:see|draw|make|look up)|(?:want|would like)(?: to (?:see|make|build|draw|look up))?)|(?:can|could|would) (?:you|u) (?:show(?: me)?|make|build|draw|look up)|show(?: me)?|make|build|draw|look up|what is|give me|gimme|tell me about|what does)\s+/i, '')
    .replace(/^(?:the\s+)?(?:2d\s+)?(?:chemical\s+)?structure (?:of|for)\s+/i, '')
    .replace(/^(?:a|an|the)\s+/i, '')
    .replace(/\s+look like$/i, '')
    .replace(/\s+please$/i, '');
}

export function requestedDiagram(request) {
  const query = compoundQuery(request).replace(/^(?:single )?(?:atom of )(.+)$/i, '$1 atom').replace(/^single (?=.+ atom)/i, '');
  const input = plain(query);
  const subject = /^molecule (?:of|for) (.+)$/.exec(input)?.[1];
  if (subject) {
    const named = aliases.get(subject + ' molecule') ?? aliases.get(subject);
    if (named?.bonds.length) return named;
  }
  const match = /\b(?:bond|bind|combine|join|connect|put|draw|show|make)\s+(?:me )?(?:(?:the |these |both )?(?:2|two) |(?:the |these |both ))?(hydrogen|nitrogen|oxygen|fluorine|chlorine|bromine|iodine) atoms (?:together|with a bond)\b/i.exec(request) ??
    /\b(?:bond|bind|combine|join|connect|put)\s+(?:2|two)\s+(hydrogen|nitrogen|oxygen|fluorine|chlorine|bromine|iodine) atoms(?: please)?[.!?]*$/i.exec(request);
  if (match) return aliases.get(match[1].toLowerCase() + ' molecule');
  if (/^[A-Z][a-z]?$/.test(query)) {
    const atom = atomDiagrams.find(diagram => diagram.formula === query);
    if (atom) return atom;
  }
  const exact = aliases.get(input);
  if (exact) return exact;
  const molecule = aliases.get(input.replace(/ molecule$/, ''));
  return molecule?.bonds.length ? molecule : undefined;
}
