import { equationDiagram, parseEquation } from './reaction-equation.js';

const equations = { label: 'OpenStax · Balanced chemical equations', url: 'https://openstax.org/books/chemistry-2e/pages/4-1-writing-and-balancing-chemical-equations' };
const classes = { label: 'OpenStax · Reaction types', url: 'https://openstax.org/books/chemistry-2e/pages/4-2-classifying-chemical-reactions' };
const fizz = { label: 'ACS · Carbon dioxide production', url: 'https://www.acs.org/middleschoolchemistry/simulations/chapter6/lesson2.html' };
const corrosion = { label: 'OpenStax · Corrosion', url: 'https://openstax.org/books/chemistry-2e/pages/17-6-corrosion' };
const radioactive = { label: 'OpenStax · Radioactive decay', url: 'https://openstax.org/books/chemistry-2e/pages/21-3-radioactive-decay' };
const sodiumSource = { label: 'OpenStax · Sodium and water', url: 'https://openstax.org/books/chemistry-atoms-first/pages/7-1-writing-and-balancing-chemical-equations' };
const ratesSource = { label: 'OpenStax · Why reaction rates differ', url: 'https://openstax.org/books/chemistry/pages/12-2-factors-affecting-reaction-rates' };
const metalsSource = { label: 'OpenStax · Metals and water', url: 'https://openstax.org/books/chemistry-2e/pages/18-9-occurrence-preparation-and-compounds-of-oxygen' };
const fuelSource = { label: 'OpenStax · Complete combustion', url: 'https://openstax.org/books/chemistry-2e/pages/5-3-enthalpy' };
const saltSource = { label: 'OpenStax · Salt dissolving in water', url: 'https://openstax.org/books/concepts-biology/pages/2-2-water' };
const photosynthesisSource = { label: 'OpenStax · Photosynthesis', url: 'https://openstax.org/books/biology-2e/pages/8-1-overview-of-photosynthesis' };
const respirationSource = { label: 'OpenStax · Cellular respiration', url: 'https://openstax.org/books/biology-2e/pages/7-1-energy-in-living-systems' };
const neutralizationSource = { label: 'OpenStax · Acid–base neutralization', url: 'https://openstax.org/books/chemistry-atoms-first/pages/14-4-hydrolysis-of-salt-solutions' };
const enzymeSource = { label: 'OpenStax · How catalysts change reaction rates', url: 'https://openstax.org/books/chemistry-atoms-first-2e/pages/17-2-factors-affecting-reaction-rates' };
const scaleSource = { label: 'USGS · Hard water and mineral deposits', url: 'https://www.usgs.gov/water-science-school/science/hardness-water' };
const oceanSource = { label: 'NOAA · Ocean acidification', url: 'https://oceanacidification.noaa.gov/what-is-ocean-acidification/' };
const fermentationSource = { label: 'OpenStax · Fermentation', url: 'https://openstax.org/books/concepts-biology/pages/4-4-fermentation' };
const citrusSource = { label: 'ACS · Why citric acid and baking soda fizz', url: 'https://www.acs.org/education/celebrating-chemistry-editions/2021-ncw/fizz-race.html' };

function example(name, formula, description, source = equations, effect) {
  const parsed = parseEquation(formula);
  if (!parsed || parsed.error) throw new Error('Invalid reaction example: ' + name);
  return equationDiagram(parsed, { name, description, source, effect });
}

const water = example('Water formation', '2 H2 + O2 → 2 H2O',
  'In this reaction, hydrogen and oxygen form water. Follow the same four hydrogen atoms and two oxygen atoms as they rearrange into two water molecules. Before the reaction, the mixture can contain both gases.');
const splitting = example('Water decomposition', '2 H2O → 2 H2 + O2',
  'Two water molecules split into hydrogen and oxygen. This is the reverse of water formation.', equations, 'gas');
const methane = example('Methane combustion', 'CH4 + 2 O2 → CO2 + 2 H2O',
  'In complete combustion, methane reacts with oxygen. It releases energy as heat and light and forms carbon dioxide and water.', equations, 'fire');
const ammonia = example('Ammonia formation', 'N2 + 3 H2 → 2 NH3',
  'This synthesis example shows two nitrogen atoms and six hydrogen atoms rearranging into two ammonia molecules.');
const replacement = example('Single replacement', 'Cu + 2 AgNO3 → Cu(NO3)2 + 2 Ag',
  'Copper becomes dissolved ions, and silver ions become solid silver. The branching overlay illustrates silver building up on the copper surface.', classes, 'silver-growth');
const precipitation = example('Double replacement', 'AgNO3 + NaCl → AgCl + NaNO3',
  'Silver and chloride ions come together as a solid precipitate. Sodium and nitrate remain in solution. The formula groups show which ions end up together.', classes, 'precipitate');
const oxidation = example('Iron oxidation', '4 Fe + 3 O2 → 2 Fe2O3',
  'Iron loses electrons as it reacts with oxygen. This is a simplified equation for iron oxide formation. Real rust can also contain water and other iron compounds.', corrosion);
const bubbles = example('Carbon dioxide production', 'C2H4O2 + NaHCO3 → NaC2H3O2 + H2O + CO2',
  'Acetic acid and sodium bicarbonate produce sodium acetate, water, and carbon dioxide. The rising circles represent the carbon dioxide gas.', fizz, 'gas');
const sodiumWater = example('Sodium and water', 'Na + H2O → NaOH + H2',
  'Sodium metal reacts very rapidly with water, releasing heat and hydrogen gas and leaving dissolved sodium hydroxide. It’s a single-replacement and redox reaction. The flash dramatizes the sudden release of energy. The bubbles represent hydrogen gas.', sodiumSource, 'burst');
const calciumWater = example('Calcium and water', 'Ca + H2O → Ca(OH)2 + H2',
  'Calcium reacts with water to form calcium hydroxide and hydrogen gas. This is a single-replacement reaction. The bubbles represent hydrogen.', metalsSource, 'gas');
const lithiumWater = example('Lithium and water', 'Li + H2O → LiOH + H2',
  'Lithium reacts with water to form lithium hydroxide and hydrogen gas. This is a single-replacement reaction.', metalsSource, 'gas');
const zincCopper = example('Zinc and copper sulfate', 'Zn + CuSO4 → ZnSO4 + Cu',
  'Zinc replaces copper in copper sulfate. Zinc ions go into solution, and copper ions become copper metal. This is a single-replacement and redox reaction.',
  { label: 'OpenStax · Zinc displaces copper', url: 'https://openstax.org/books/chemistry-atoms-first-2e/pages/7-4-reaction-yields' });
const dissolvedSalt = example('Table salt dissolving', 'NaCl → Na + Cl',
  'Water separates the sodium and chloride ions in table salt. This is dissolving, a physical change. Water surrounds the ions and is left out of the diagram for clarity.', saltSource);
dissolvedSalt.formula = 'NaCl(s) → Na⁺(aq) + Cl⁻(aq)';
dissolvedSalt.productLabels[0].text = 'Na⁺';
dissolvedSalt.productLabels[1].text = 'Cl⁻';
for (const side of [dissolvedSalt.atoms, dissolvedSalt.products]) {
  for (const atom of side) atom.charge = atom.symbol === 'Na' ? 1 : -1;
}
const photosynthesis = example('Photosynthesis', '6 CO2 + 6 H2O → C6H12O6 + 6 O2',
  'Plants use light energy to store chemical energy in sugars. This overall equation compares the starting materials and products across many steps.', photosynthesisSource, 'gas');
const respiration = example('Cellular respiration', 'C6H12O6 + 6 O2 → 6 CO2 + 6 H2O',
  'Cells transfer some of the energy in glucose into a form they can use. This simplified overall equation shows where the atoms go.', respirationSource);
const neutralization = example('Acid–base neutralization', 'HCl + NaOH → NaCl + H2O',
  'The acid transfers hydrogen ions to the base. Water forms, and sodium and chloride ions stay dissolved. The formula NaCl represents those dissolved ions.', neutralizationSource);
const catalase = example('Catalase and hydrogen peroxide', '2 H2O2 → 2 H2O + O2',
  'Hydrogen peroxide breaks down into water and oxygen. An enzyme called catalase speeds this change up and can be used again. The rising bubbles represent oxygen.', enzymeSource, 'gas');
const limescale = example('Limescale from hard water', 'Ca(HCO3)2 → CaCO3 + H2O + CO2',
  'Dissolved calcium and bicarbonate in hard water can leave behind a calcium carbonate solid called limescale. This equation shows one overall way the deposit forms.', scaleSource, 'precipitate');
const ocean = example('Carbon dioxide in seawater', 'CO2 + H2O → H2CO3',
  'Some dissolved carbon dioxide combines with water to form carbonic acid. This step can go in either direction. Carbonic acid can then release hydrogen ions and lower the pH.', oceanSource);
ocean.formula = ocean.formula.replace('→', '⇌');
const yeast = example('Why bread dough rises', 'C6H12O6 → 2 C2H6O + 2 CO2',
  'Yeast can turn sugar into ethanol and carbon dioxide through several steps. In dough, the carbon dioxide forms bubbles that make the dough rise. This animation shows the overall change.', fermentationSource, 'gas');
const citrus = example('Citric acid and baking soda', 'C6H8O7 + 3 NaHCO3 → Na3C6H5O7 + 3 H2O + 3 CO2',
  'Citric acid in citrus juice can react with baking soda. Carbon dioxide makes the bubbles. The full reaction also forms water and leaves sodium and citrate ions dissolved.', citrusSource, 'gas');

const iodineClock = {
  kind: 'color-change', name: 'Iodine clock', formula: 'Starch · triiodide',
  description: 'The solution looks clear at first. Once triiodide can build up, it associates with starch and the liquid turns blue-black. The animation makes the color easier to see and compresses the waiting time.',
  source: { label: 'Purdue Chemistry · The iodine clock', url: 'https://chemed.chem.purdue.edu/genchem/demosheets/22.4.html' },
};

const decay = {
  kind: 'nuclear', name: 'Carbon-14 beta decay', formula: '¹⁴C → ¹⁴N + e⁻ + ν̄ₑ', source: radioactive,
  description: 'Inside a carbon-14 nucleus, one neutron becomes a proton. An electron and an antineutrino are emitted. The nucleus becomes nitrogen-14 and still has 14 nucleons.',
};

const examples = [water, splitting, methane, ammonia, replacement, precipitation, oxidation, bubbles,
  sodiumWater, calciumWater, lithiumWater, zincCopper, photosynthesis, respiration, neutralization, catalase, limescale, ocean, yeast, citrus];

const demonstrations = [
  ['clock', 'Watch a clear liquid turn midnight blue', 'color colour colors colorful colourful flashy dramatic wild visual sudden blue iodine starch clock', iodineClock],
  ['fizz', 'Why vinegar fizzes', 'gas bubbles food kitchen', bubbles],
  ['plant', 'How plants make sugar', 'plant plants grass leaf leaves sunlight biology', photosynthesis],
  ['silver', 'Watch silver branches grow on copper', 'metal displacement replacement silver branches growth', replacement],
  ['crystal', 'A cloudy solid forms', 'cloudy crystals precipitation crystal solid', precipitation],
  ['water', 'Make a water molecule', 'synthesis water build hydrogen', water],
  ['rust', 'How iron rusts', 'metal oxidation color rust', oxidation],
  ['air', 'Split water into gases', 'gas bubbles decomposition', splitting],
  ['salt', 'Zoom in on dissolving salt', 'crystals crystal dissolving water everyday', dissolvedSalt],
  ['cells', 'How cells use sugar', 'plant plants biology body energy cells', respiration],
  ['zinc', 'Why one metal displaces another', 'metal displacement color replacement zinc', zincCopper],
  ['fire', 'Look inside a flame', 'energy fire flame burn combustion', methane],
  ['isotope', 'A nucleus changes element', 'atom physics nuclear decay isotope radiation', decay],
  ['enzyme', 'See an enzyme make oxygen bubbles', 'oxygen bubbles biology enzymes catalyst catalase decomposition', catalase],
  ['ocean', 'Why seawater becomes more acidic', 'ocean sea oceans seawater carbon climate acid', ocean],
  ['dough', 'Why bread dough rises', 'bread baking yeast kitchen food bubbles fermentation', yeast],
  ['scale', 'How a mineral crust forms', 'minerals crystals crystal hard water scale limescale deposits', limescale],
  ['acid', 'Watch an acid meet a base', 'acid base ph neutralize neutralization water', neutralization],
  ['citrus', 'See why citrus juice fizzes with baking soda', 'acid citrus lemon lime gas bubbles baking', citrus],
];

export function discoveryRequest(text) {
  const words = text.replace(/[.!?]+$/, '').trim();
  return /^(?:(?:show|give|play) me )?(?:another|more|what else)$/i.test(words) ||
    /\b(?:surprise me|(?:something|anything) (?:cool|fun|interesting|different|new|wild|dramatic)|(?:what|which) (?:else|other reactions) (?:can|could) (?:you|i)|another (?:one|reaction)|more reactions|what can you show me)\b/i.test(words) ||
    /\b(?:cool|awesome|interesting|fun|surprising|some|neat|random|dramatic|wild|flashy|colorful|colourful|visual|exciting|examples? of)\b.{0,36}\b(?:reactions?|chemistry (?:demo\w*|animations?))\b/i.test(words) ||
    /\b(?:browse|explore|suggest|recommend|show(?: me)?|play|give me)\s+(?:(?:a|one|some|a few|an? example of)\s+)?(?:(?:chemical|chemistry)\s+)?reactions?(?: please)?$/i.test(words);
}

export function discoverReactions(text) {
  const words = new Set(text.toLowerCase().match(/[a-z]+/g) ?? []);
  const score = entry => entry[2].split(' ').filter(word => words.has(word)).length;
  return demonstrations.map(entry => ({ entry, score: score(entry) })).sort((a, b) => b.score - a.score)
    .map(({ entry: [id, label, , diagram] }) => ({ id, label, query: 'demo: ' + id, formula: diagram.formula, diagram }));
}

export function pickDemonstration(text) {
  const id = /^demo:\s*([a-z]+)$/i.exec(text)?.[1];
  return id ? demonstrations.find(entry => entry[0] === id.toLowerCase())?.[3] : undefined;
}
const pairs = new Map([
  ['H2+O2', water], ['CH4+O2', methane], ['H2+N2', ammonia], ['AgNO3+Cu', replacement],
  ['AgNO3+NaCl', precipitation], ['Fe+O2', oxidation], ['C2H4O2+NaHCO3', bubbles],
  ['H2O+Na', sodiumWater], ['Ca+H2O', calciumWater], ['H2O+Li', lithiumWater],
  ['CuSO4+Zn', zincCopper], ['H2O+NaCl', dissolvedSalt],
  ['HCl+NaOH', neutralization], ['CO2+H2O', ocean], ['C6H8O7+NaHCO3', citrus],
]);

const acids = {
  HCl: ['Cl', 1], HNO3: ['NO3', 1], H2SO4: ['SO4', 2], C2H4O2: ['C2H3O2', 1],
};
const hydroxides = {
  NaOH: ['Na', 1], KOH: ['K', 1], 'Ca(OH)2': ['Ca', 2],
};
const fuels = ['C2H6', 'C3H8', 'C4H10', 'C2H6O', 'C6H12O6'];

function saltFormula([metal, positive], [ion, negative]) {
  if (positive === negative) return metal + ion;
  if (negative === 2) return metal + '2' + ion;
  return metal + (/^[A-Z][a-z]?$/.test(ion) ? ion : '(' + ion + ')') + '2';
}

export function reactionForReactants(reactants) {
  if (reactants.length !== 2) return undefined;
  const formulas = reactants.map(({ formula }) => formula).sort();
  const known = pairs.get(formulas.join('+'));
  if (known) return known;

  const acid = formulas.find(formula => acids[formula]);
  const base = formulas.find(formula => hydroxides[formula]);
  if (acid && base) {
    return example('Acid–base neutralization', acid + ' + ' + base + ' → ' + saltFormula(hydroxides[base], acids[acid]) + ' + H2O',
      'The acid transfers hydrogen ions to the base. Water and a salt form. This reaction type is called acid–base neutralization.', classes);
  }
  const carbonate = formulas.find(formula => formula === 'NaHCO3' || formula === 'Na2CO3');
  if (acid && carbonate) {
    return example('Acid releases carbon dioxide', acid + ' + ' + carbonate + ' → ' + saltFormula(['Na', 1], acids[acid]) + ' + H2O + CO2',
      'The acid reacts with the carbonate or bicarbonate. The products are a salt, water, and carbon dioxide gas. Watch the carbon dioxide bubbles.', classes, 'gas');
  }
  const fuel = formulas.find(formula => fuels.includes(formula));
  if (fuel && formulas.includes('O2')) {
    const name = fuel === 'C2H6O' ? 'C₂H₆O' : reactants.find(reactant => reactant.formula === fuel).name;
    return example('Complete combustion of ' + name, fuel + ' + O2 → CO2 + H2O',
      'This shows complete combustion. With enough oxygen, the products are carbon dioxide and water. The animation uses a glow to represent energy released as heat and light.', fuelSource, 'fire');
  }
}
export const reactionRequest = /\b(?:bond(?:s|ed|ing)?|combin(?:e[ds]?|ing|ation)|mix(?:es|ed|ing)?|join(?:s|ed|ing)?|attach(?:es|ed|ing)?|merge(?:s|d)?|put .+ together|what happens|what if|synthesi[sz]\w*|decompos(?:e[ds]?|ing|ition)|split(?:s|ting)?|electrolysis|displace\w*|replacement|precipitat\w*|combust\w*|burn\w*|oxid(?:ation|i[sz]\w*)|rust\w*|fire|flames?|fizz\w*|bubbl\w*|gas (?:production|release)|explosions?|bursts?|radiation|radioactiv\w*|beta decay|carbon[ -]?14|decay|react(?:s|ed|ing|ion[s]?)?)\b|\s\+\s/i;

export function knownPhenomenon(text) {
  const words = text.normalize('NFKC');
  if (/\b(?:iodine clock|starch[- ]iodine|iodine.{0,30}starch|starch.{0,30}iodine)\b/i.test(words)) return iodineClock;
  if (/\b(?:silver tree|silver (?:crystals?|branches) (?:grow\w*|form\w*)|silver grow(?:s|ing)? on copper)\b/i.test(words)) return replacement;
  if (/\b(?:photosynthesis|how plants make sugar)\b/i.test(words)) return photosynthesis;
  if (/\b(?:cellular respiration|aerobic respiration)\b/i.test(words)) return respiration;
  if (/\b(?:bread|dough)\b.{0,35}\b(?:ris(?:e[sn]?|ing)|puff(?:s|ing)? up|get(?:s|ting)? bigger)\b|\b(?:yeast fermentation|fermentation by yeast)\b/i.test(words)) return yeast;
  if (/\b(?:ocean acidification|why (?:is|does) (?:sea ?water|the ocean) .{0,18}(?:acidic|more acidic))\b/i.test(words) ||
    /\b(?:carbon dioxide|co[2₂])\b/i.test(words) && /\b(?:sea ?water|(?:the )?oceans?)\b/i.test(words) && /\b(?:dissolv\w*|absorb\w*|enter\w*|acid\w*|react\w*|mix\w*)\b/i.test(words)) return ocean;
  if (/\b(?:how|why)\b.{0,40}\b(?:limescale|mineral crust)\b.{0,20}\b(?:forms?|appears?)\b/i.test(words)) return limescale;
  if (/\b(?:catalase|(?:hydrogen peroxide|H2O2))\b.{0,45}\b(?:catalase|decompos\w*|bubbl\w*|breaks? down)\b|\b(?:decompos\w*|break(?:ing)? down)\b.{0,20}\b(?:hydrogen peroxide|H2O2)\b/i.test(words)) return catalase;
}

export function recognizedReaction(text, prior) {
  const words = text.toLowerCase().normalize('NFKC');
  const context = /\b(?:it|this|that)\b/.test(words) && prior?.formula.normalize('NFKC').toLowerCase();
  const oxygen = /\b(?:oxygen|o2|o)\b/.test(words);
  const hydrogen = /\b(?:hydrogen|h2|h)\b/.test(words);
  const formation = /\b(?:form(?:s|ed|ing|ation)?|creat(?:e[ds]?|ing|ion)|make|made|build|produc(?:e[ds]?|ing|tion)|synthesi[sz]\w*)\b/.test(words);
  const partner = /\b(?:with|to|and)\b/.test(words) && /\b(?:bond|mix|react\w*|combin\w*|join)\b/.test(words);
  const topic = words.replace(/[.!?]+$/, '')
    .replace(/^(?:(?:can|could) you )?(?:show(?: me)?|animate|explain)\s+/,'')
    .replace(/^(?:an? |the )?(?:example of )?/, '')
    .replace(/\s+(?:reaction|example|animation)(?: please)?$/, '').trim();
  if (/\b(?:radiation|radioactiv\w*|beta decay|carbon[ -]?14)\b/.test(words)) return decay;
  if (/\b(?:double (?:replacement|displacement)|precipitat\w*)\b/.test(words) ||
      /\b(?:agno3|silver nitrate)\b/.test(words) && /\b(?:nacl|sodium chloride|table salt)\b/.test(words)) return precipitation;
  if (/\b(?:single (?:replacement|displacement))\b/.test(words) ||
      /\bcopper\b/.test(words) && /\bsilver nitrate\b/.test(words)) return replacement;
  if (/^(?:explosions?|bursts?|rapid (?:burst|reaction))$/.test(topic)) return { ...sodiumWater, source: ratesSource };
  if (/^(?:gas (?:production|release)|fizz\w*|bubbl\w*)$/.test(topic) ||
      /\b(?:vinegar|acetic acid)\b/.test(words) && /\b(?:baking soda|bicarbonate)\b/.test(words)) return bubbles;
  if (/^(?:oxidation|rust\w*)$/.test(topic) ||
      /\b(?:iron|fe)\b/.test(words) && (/\b(?:oxid\w*|rust\w*)\b/.test(words) || oxygen)) return oxidation;
  if ((/\b(?:ch4|methane)\b/.test(words) || context === 'ch4') && (!partner || oxygen) && !formation ||
      /^(?:combustion|fire|flames?|burning|how fire works|what fire looks like)$/.test(topic)) return methane;
  if (/^(?:decomposition|electrolysis)$/.test(topic) ||
      /\b(?:decompos\w*|split\w*|electrolysis)\b/.test(words) && (/\b(?:h2o|water)\b/.test(words) || context === 'h2o')) return splitting;
  if ((/\b(?:nh3|ammonia)\b/.test(words) || context === 'nh3') && formation && !partner ||
      /\b(?:nitrogen|n2)\b/.test(words) && hydrogen) return ammonia;
  if ((/\b(?:co2|carbon dioxide)\b/.test(words) || context === 'co2') && formation && !partner) return methane;
  if ((hydrogen || context === 'h' || context === 'h2') && (oxygen || context === 'o' || context === 'o2')) return water;
  if (/^(?:(?:(?:how to|how do (?:you|we)) )?make (?:a )?(?:water molecule|water|h2o)|(?:how )?(?:water|h2o) (?:formation|forms|is made|is formed)|how is (?:water|h2o) (?:made|formed))$/.test(topic)) return water;
  if (topic === 'synthesis') return water;
}

export function fromEquation(parsed) {
  const known = examples.find(diagram => diagram.key === parsed.key);
  const details = known ?? {
    name: 'Equation animation',
    description: 'Follow each element from reactants to products. Groups without a structure show which atoms are present. This is a model of the supplied equation.',
  };
  const diagram = known ?? equationDiagram(parsed, details);
  return parsed.adjusted ? { ...diagram, description: 'I balanced the equation first. ' + diagram.description } : diagram;
}
