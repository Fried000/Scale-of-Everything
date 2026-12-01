const solidState = { label: 'OpenStax · Structures of solids', url: 'https://openstax.org/books/chemistry/pages/10-5-the-solid-state-of-matter' };
const carbohydrates = { label: 'OpenStax · Carbohydrates and cellulose', url: 'https://openstax.org/books/biology-2e/pages/3-2-carbohydrates' };
const pigments = { label: 'OpenStax · Photosynthetic pigments', url: 'https://openstax.org/books/biology/pages/8-2-the-light-dependent-reactions-of-photosynthesis' };
const minerals = { label: 'USGS · Minerals and rocks', url: 'https://pubs.usgs.gov/gip/acidrain/glossary.html' };
const fdaCaffeine = { label: 'FDA · Where caffeine occurs', url: 'https://www.fda.gov/consumers/consumer-updates/spilling-beans-how-much-caffeine-too-much' };
const freezing = { label: 'OpenStax · Water and hydrogen bonds', url: 'https://openstax.org/books/biology-2e/pages/2-2-water' };

function network(name, formula, description, source, build, detail = 'REPEATING STRUCTURE') {
  const atoms = [], bonds = [];
  const place = (symbol, x, y, charge) => atoms.push({ symbol, x, y, charge, dots: [] }) - 1;
  const link = (a, b, order = 1) => bonds.push([a, b, order]);
  build(place, link);
  return { name, formula, kind: 'material', detail, description, source, atoms, bonds };
}

const quartz = network('Quartz network', 'SiO₂',
  'This is a small schematic slice of quartz. Each silicon is surrounded by four oxygens in three dimensions. Neighboring silicons share oxygens, so the pattern continues through the crystal.',
  solidState, (place, link) => {
    const corners = [[-.91, -.91], [.91, -.91], [.91, .91], [-.91, .91]];
    const silicon = corners.map(([x, y]) => place('Si', x, y));
    for (let i = 0; i < corners.length; i++) {
      const [x, y] = corners[i];
      const next = (i + 1) % corners.length;
      const [nx, ny] = corners[next];
      const bridge = place('O', (x + nx) / 2, (y + ny) / 2);
      link(silicon[i], bridge);
      link(bridge, silicon[next]);
      link(silicon[i], place('O', x * 1.82, y));
      link(silicon[i], place('O', x, y * 1.82));
    }
  }, 'CRYSTAL NETWORK');

const cellulose = network('Cellulose chain segment', '(C₆H₁₀O₅)ₙ',
  'Two linked glucose rings represent a short section of cellulose. The oxygen between the rings is part of a β(1→4) linkage. The chain continues beyond the segment.',
  carbohydrates, (place, link) => {
    // Heavy-atom coordinates and bonds from PubChem cellobiose (CID 439178).
    const positions = [
      ["O",0.779,0.3], ["O",-0.26,0.3], ["O",0.26,-1.2], ["O",1.819,-0.3],
      ["O",0.779,1.5], ["O",-0.26,2.1], ["O",-1.299,1.5], ["O",1.819,-1.5],
      ["O",0.779,-2.1], ["O",-0.779,-0.6], ["O",-1.819,0.6], ["C",0.779,-0.3],
      ["C",1.299,-0.6], ["C",0.26,0.6], ["C",0.26,-0.6], ["C",0.26,1.2],
      ["C",-0.26,1.5], ["C",-0.779,1.2], ["C",1.299,-1.2], ["C",-0.779,0.6],
      ["C",0.779,-1.5], ["C",-0.26,-0.3], ["C",-1.299,0.3],
    ];
    const ids = positions.map(([symbol, x, y]) => place(symbol, y, -x));
    const bonds = [
      [0,11], [0,13], [1,13], [1,19], [2,14], [2,20], [3,12], [4,15],
      [5,16], [6,17], [7,18], [8,20], [9,21], [10,22], [11,12], [11,14],
      [12,18], [13,15], [14,21], [15,16], [16,17], [17,19], [18,20], [19,22],
    ];
    for (const [a, b] of bonds) link(ids[a], ids[b]);
  }, 'POLYMER SEGMENT');

const halite = network('Sodium chloride crystal', 'NaCl',
  'This cross-section shows alternating sodium and chloride ions. The lattice continues in three dimensions.',
  solidState, place => {
    for (let row = -1; row <= 1; row++) for (let col = -1; col <= 1; col++) {
      const sodium = (row + col) % 2 === 0;
      place(sodium ? 'Na' : 'Cl', col, row * .87, sodium ? 1 : -1);
    }
  }, 'IONIC LATTICE');

const ice = network('Hydrogen bonding in ice', 'H₂O(s)',
  'Solid lines join the atoms within water molecules. The dashed lines show hydrogen bonds between molecules in one ring of the larger ice lattice.', freezing,
  (place, link) => {
    const angles = Array.from({ length: 6 }, (_, index) => Math.PI / 6 + index * Math.PI / 3);
    const positions = angles.map(angle => [1.55 * Math.cos(angle), 1.55 * Math.sin(angle)]);
    const oxygens = positions.map(([x, y]) => place('O', x, y));
    for (const [index, [x, y]] of positions.entries()) {
      const next = (index + 1) % positions.length;
      const [nextX, nextY] = positions[next];
      const hydrogen = place('H', x + .34 * (nextX - x), y + .34 * (nextY - y));
      const outward = angles[index] + Math.PI / 22;
      link(oxygens[index], place('H', x + .59 * Math.cos(outward), y + .59 * Math.sin(outward)));
      link(oxygens[index], hydrogen);
      link(hydrogen, oxygens[next], 0);
    }
  }, 'HYDROGEN-BOND NETWORK');

const air = network('Dry air mixture', 'N₂ · O₂ · Ar',
  'Dry air is about 78% nitrogen, 21% oxygen, and 0.93% argon by volume. The drawing shows examples of the particles, with argon included so you can see it.',
  { label: 'NASA · What’s in the air', url: 'https://science.nasa.gov/earth/climate-change/greenhouse-gases/the-atmosphere-getting-a-handle-on-carbon-dioxide/' },
  (place, link) => {
    for (const [symbol, x, y, dy, order] of [
      ['N', -1.35, -.72, .26, 3], ['N', .57, -.93, -.20, 3], ['N', .85, .83, .34, 3],
      ['N', -1.42, .84, -.37, 3], ['O', -.24, .03, .26, 2],
    ]) link(place(symbol, x - .34, y - dy), place(symbol, x + .34, y + dy), order);
    place('Ar', 1.54, -.08);
  }, 'GAS MIXTURE');

const graphite = network('Graphite layer', 'C',
  'Carbon atoms form flat hexagonal sheets in graphite. The diagram is one patch of a sheet. In a pencil, many of these sheets stack together.',
  solidState, (place, link) => {
    const joints = new Map(), edges = new Set();
    for (const [x, y] of [[-.84, 0], [.84, 0], [0, -1.45]]) {
      const ring = Array.from({ length: 6 }, (_, i) => {
        const angle = Math.PI / 6 + i * Math.PI / 3;
        const px = x + Math.cos(angle) * .97, py = y + .72 + Math.sin(angle) * .97;
        const key = Math.round(px * 30) + 'x' + Math.round(py * 30);
        if (!joints.has(key)) joints.set(key, place('C', px, py));
        return joints.get(key);
      });
      ring.forEach((id, i) => {
        const next = ring[(i + 1) % ring.length];
        const key = Math.min(id, next) + ':' + Math.max(id, next);
        if (!edges.has(key)) link(id, next);
        edges.add(key);
      });
    }
  }, 'CARBON NETWORK');

const calcite = network('Calcite formula unit', 'CaCO₃',
  'The formula unit pairs calcium ions with carbonate ions. The three carbon–oxygen connections belong to one carbonate ion. Their bonding is delocalized in the real crystal.',
  minerals, (place, link) => {
    place('Ca', -1.45, 0, 2);
    const center = place('C', .52, .05);
    for (const angle of [-Math.PI / 2, Math.PI / 6, Math.PI * 5 / 6]) {
      link(center, place('O', .52 + .94 * Math.cos(angle), .05 + .94 * Math.sin(angle)));
    }
  }, 'IONIC FORMULA UNIT');

const sample = (label, query, formula) => ({ label, query, formula });
const local = (label, key) => sample(label, 'material: ' + key);
const materials = [
  [['sand', 'beach sand', 'silica sand', 'a grain of sand', 'sand grain', 'sand grains', 'quartz', 'silica', 'silicon dioxide', 'sio2', 'sandstone'],
    'Sand can contain several minerals. Quartz is a common one. Zooming in reveals a repeating network of silicon and oxygen.', quartz,
    [local('A different crystal', 'table salt'), local('Compare with limestone', 'limestone')]],
  [['grass', 'green grass', 'lawn grass', 'leaf', 'leaves', 'plant', 'plant fiber', 'wood', 'paper', 'cotton', 'cellulose'],
    'Grass, wood, paper, and cotton have cellulose in common. It forms long chains in plant cell walls. Grass also contains chlorophyll, which gives it its green color.', cellulose,
    [sample('Chlorophyll a', 'chlorophyll a'), sample('Glucose building block', 'D-glucose'), sample('Two linked glucose units', 'cellobiose')]],
  [['air', 'dry air', 'earth’s atmosphere', "earth's atmosphere", 'atmosphere'],
    'Air is a mixture. Here are some of the particles you could find in it.', air,
    [sample('Nitrogen molecule', 'N2'), sample('Oxygen molecule', 'O2'), sample('Carbon dioxide', 'CO2')]],
  [['salt', 'table salt', 'sea salt', 'rock salt', 'halite', 'sodium chloride', 'nacl'],
    'Table salt is mainly sodium chloride. In the solid, its ions repeat in a crystal lattice.', halite,
    [sample('What happens in water?', 'salt and water'), local('Compare with quartz', 'quartz')]],
  [['ice', 'water ice', 'frozen water', 'ice cube', 'snowflake', 'snow'],
    'In ordinary ice, water molecules arrange into an open crystal structure. They take up more space than they do in liquid water, so the ice floats.', ice,
    [sample('Zoom in on a water molecule', 'H2O'), local('Compare with table salt', 'table salt')]],
  [['graphite', 'pencil lead', 'pencil', 'graphene layer'],
    'Pencil lead usually contains graphite and clay. This diagram zooms into a graphite sheet.', graphite,
    [local('Compare with quartz', 'quartz')]],
  [['window glass', 'glass', 'soda lime glass', 'glass bottle'],
    'Common soda-lime glass has a network based on silicon and oxygen, with sodium and calcium among its other ingredients. Here’s quartz as a comparison. Glass has local connections like these, with no repeating long-range crystal pattern.', quartz,
    [local('Compare with table salt', 'table salt')], solidState],
  [['limestone', 'marble', 'natural chalk', 'chalk', 'calcite', 'eggshell', 'sea shell', 'seashell'],
    'A common component of these rocks or shells is calcium carbonate. The animation shows one formula unit of calcite.', calcite,
    [local('Compare with table salt', 'table salt')]],
  [['coffee', 'espresso', 'tea', 'black tea', 'green tea'],
    'Coffee and many teas are mixtures. Caffeine is one molecule you can find in them.', null,
    [sample('Caffeine', 'caffeine')], fdaCaffeine],
  [['cocoa', 'cacao', 'chocolate', 'dark chocolate'],
    'Chocolate contains many compounds. Theobromine is a naturally occurring one in cacao.', null,
    [sample('Theobromine', 'theobromine'), sample('Caffeine', 'caffeine')],
    { label: 'FDA · Compounds in cacao', url: 'https://www.fda.gov/media/147707/download?attachment=' }],
  [['milk', 'cow milk', 'dairy milk'],
    'Milk contains water, fats, proteins, and a sugar called lactose. Here is a representative molecule from the mixture.', null,
    [sample('Lactose', 'lactose')], carbohydrates],
  [['potato', 'potatoes', 'rice', 'wheat', 'corn', 'starch', 'bread'],
    'Starch is a major carbohydrate in potatoes and grains. It is built from glucose units. Maltose shows two glucose units linked the way they are in an unbranched stretch of starch.', null,
    [sample('Maltose', 'maltose'), sample('Glucose', 'D-glucose')], carbohydrates],
  [['table sugar', 'sugar', 'cane sugar', 'beet sugar'],
    'Table sugar is sucrose. Its structure contains a glucose unit joined to a fructose unit.', null,
    [sample('Sucrose', 'sucrose'), sample('Glucose', 'D-glucose'), sample('Fructose', 'D-fructose')], carbohydrates],
  [['honey'],
    'Honey is a mixture with glucose and fructose among its main sugars. Explore either molecule.', null,
    [sample('Fructose', 'D-fructose'), sample('Glucose', 'D-glucose')]],
  [['lemon juice', 'lime juice', 'orange juice', 'lemon', 'citrus'],
    'Citric acid is one of the acids in citrus fruits. Here is one molecule from that mixture.', null,
    [sample('Citric acid', 'citric acid')]],
  [['orange peel', 'lemon peel', 'citrus peel'],
    'One molecule in citrus peel oils is limonene. Different forms of limonene can smell different.', null,
    [sample('Limonene', 'D-limonene')]],
  [['vanilla', 'vanilla extract'],
    'Vanilla contains many compounds. Vanillin is one that contributes to its familiar aroma.', null,
    [sample('Vanillin', 'vanillin')]],
  [['mint', 'peppermint', 'mint leaf'],
    'Menthol is one compound in peppermint. You can zoom in on its carbon ring and oxygen-containing group.', null,
    [sample('Menthol', 'levomenthol')]],
  [['cinnamon'],
    'Cinnamaldehyde contributes to the aroma of cinnamon. This diagram follows one compound from a mixture.', null,
    [sample('Cinnamaldehyde', 'trans-cinnamaldehyde')]],
  [['chili pepper', 'chilli pepper', 'hot pepper', 'chili'],
    'Capsaicin is one of the compounds responsible for the heat of chili peppers.', null,
    [sample('Capsaicin', 'capsaicin')]],
  [['vinegar', 'white vinegar'],
    'Vinegar is mostly water with acetic acid dissolved in it. Acetic acid is responsible for much of its sourness.', null,
    [sample('Acetic acid', 'acetic acid'), sample('Fizz with baking soda', 'vinegar and baking soda')]],
  [['seawater', 'sea water', 'ocean water', 'salt water'],
    'Seawater contains water molecules and dissolved ions. Sodium and chloride are two abundant ions in it.', null,
    [sample('Water molecule', 'H2O'), sample('Watch salt dissolve', 'salt and water')], halite.source],
  [['sparkling water', 'seltzer', 'carbonated water', 'fizzy water', 'soda water'],
    'Sparkling water contains dissolved carbon dioxide. The bubbles form when some of the dissolved gas leaves the water.', null,
    [sample('Carbon dioxide', 'CO2'), sample('Water molecule', 'H2O'), sample('Carbonic acid', 'H2CO3')],
    { label: 'ACS · Gases dissolved in water', url: 'https://www.acs.org/middleschoolchemistry/lessonplans/chapter5/lesson8.html' }],
  [['tooth enamel', 'enamel', 'teeth'],
    'Crystal grains of hydroxyapatite make up much of tooth enamel. These crystals include calcium, phosphate groups, and hydroxide. Phosphate is one building block of that mineral.', null,
    [sample('Phosphate ion', 'phosphate'), sample('Calcium atom', 'calcium atom')],
    { label: 'PNAS · Enamel mineral structure', url: 'https://pubmed.ncbi.nlm.nih.gov/36534796/' }],
  [['human hair', 'hair', 'wool', 'fingernails', 'nail'],
    'Keratin is a family of proteins found in hair, wool, and nails. Proteins are built from amino acids. Cysteine is one of those building blocks.', null,
    [sample('Cysteine', 'L-cysteine')]],
  [['beeswax', 'wax'],
    'Beeswax is a mixture of long-chain compounds. This structure is one example of a long-chain ester found in wax.', null,
    [sample('Myricyl palmitate', 'triacontyl palmitate')]],
  [['plastic bottle', 'pet bottle', 'polyester bottle'],
    'Many clear drink bottles use PET, a polymer with a repeating unit. Terephthalic acid supplies part of that repeating structure.', null,
    [sample('Terephthalic acid', 'terephthalic acid')]],
  [['plastic bag', 'polyethylene bag', 'polyethylene'],
    'Many flexible bags use polyethylene. It is a chain built from repeating carbon units. Ethylene is its starting monomer.', null,
    [sample('Ethylene monomer', 'ethylene')]],
  [['gasoline', 'petrol', 'octane rating'],
    'Gasoline is a mixture. Isooctane is a useful representative molecule and also a reference for octane rating.', null,
    [sample('Isooctane', '2,2,4-trimethylpentane')]],
  [['baking soda', 'sodium bicarbonate', 'bicarbonate of soda'],
    'Baking soda is sodium bicarbonate. You can view its formula unit or follow its reaction with vinegar.', null,
    [sample('Sodium bicarbonate', 'compound: sodium bicarbonate'), sample('Fizz with vinegar', 'vinegar and baking soda')]],
  [['baking powder'],
    'Baking powder combines sodium bicarbonate with an acid ingredient. The carbon dioxide released by these ingredients can make batter rise.', null,
    [sample('Sodium bicarbonate', 'compound: sodium bicarbonate'), sample('See a similar carbon dioxide reaction', 'demo: citrus')],
    { label: 'ACS · Development of baking powder', url: 'https://www.acs.org/education/whatischemistry/landmarks/bakingpowder.html' }],
];

const keyMap = new Map(materials.flatMap(item => item[0].map(key => [key, item])));
const normalize = value => value.normalize('NFKC').toLowerCase().replace(/[’']/g, "'").trim();

export function materialTopic(prompt, current) {
  const text = normalize(prompt).replace(/[?.!]+$/, '');
  if (/\b(?:what|why)\b.{0,50}\bgreen\b/.test(text) && (/\b(?:grass|plant|leaves|leaf)\b/.test(text) ||
    current === 'grass' && /\bit\b/.test(text)) ||
    /\b(?:molecule|pigment) that makes (?:grass|leaves|plants) green\b/.test(text)) {
    return { key: 'grass', text: 'Chlorophyll is the pigment behind the green color of grass and many leaves. Chlorophyll a is one form of it.',
      choices: [sample('Chlorophyll a', 'chlorophyll a')], source: pigments };
  }
  const classification = /^is (.+?) (?:an? (?:molecule|element|compound|mixture|polymer)|made of .+)$/.exec(text)?.[1];
  const topic = (classification ?? text).replace(/^material:\s*/, '')
    .replace(/^(?:please\s+)?(?:(?:could|can|would) you )?(?:show(?: me)?|draw|look up|find|explain|tell me about)\s+/, '')
    .replace(/^(?:(?:could|can|would) you tell me |tell me )?(?:what(?:'?s| is) (?:in|inside)|what'?s|what (?:(?:molecules? )?make(?:s)? up|is|are|does|do))\s+/, '')
    .replace(/^(?:roughly |actually |just |like |some |a |an |the )+/, '')
    .replace(/^(?:a |an |the )?(?:(?:molecules?|chemicals?|chemical composition|composition|structures?|components?)\s+(?:of|in)\s+)/, '')
    .replace(/\s+(?:made (?:out of|of|from)|at the molecular level|look like|looks like)$/, '')
    .replace(/^(?:roughly |actually |just |like |some |a |an |the )+/, '')
    .replace(/\s+please$/, '');
  const waterQuestion = /\b(?:what happens to water when it freezes|why (?:does ice float|is ice less dense)|water turning to ice|how (?:does water freeze|does ice form))\b/.test(text);
  const key = waterQuestion ? 'ice' : /^(?:it|this|that)$/.test(topic) ? current : topic;
  const item = keyMap.get(key);
  if (!item) return undefined;
  const [aliases, message, diagram, choices, source] = item;
  return { key: aliases[0], text: message, diagram, choices, source: source ?? diagram?.source };
}

export function queryMaterialName(prompt) {
  const text = prompt.trim().replace(/[’]/g, "'").replace(/[?.!]+$/, '').replace(/\s+please$/i, '');
  const match = /(?:\b(?:molecules?|compounds?|components?|chemical composition|ingredients?)\s+(?:in|of|inside)\s+(.+)|\bwhat(?:'?s| is| are)\s+(.+?)\s+made (?:out of|of|from)|\b(?:what(?:'?s| is) (?:in|inside)|what (?:molecules? )?make(?:s)? up)\s+(.+)|^is (.+?) an? (?:molecule|element|compound|mixture|polymer))$/i.exec(text);
  const name = match?.slice(1).find(Boolean)?.trim()
    .replace(/^(?:the|a|an)\s+/i, '').replace(/\s+(?:looks? like|at the molecular level)$/i, '');
  return name && /^[\p{L}\d][\p{L}\d '’-]{0,72}$/u.test(name) ? name : undefined;
}

export async function lookupMaterial(name, fetcher = fetch) {
  const page = await lookupArticle(name, fetcher);
  if (!page) return undefined;
  return describeArticle(page);
}

async function lookupArticle(name, fetcher) {
  const url = new URL('https://en.wikipedia.org/w/api.php');
  url.search = new URLSearchParams({ origin: '*', action: 'query', format: 'json', formatversion: '2', redirects: '1',
    prop: 'extracts|pageprops', exintro: '1', explaintext: '1', exsentences: '5', titles: name });
  const response = await fetcher(url, { signal: AbortSignal.timeout(5600) });
  if (!response.ok) return undefined;
  const page = (await response.json()).query?.pages?.[0];
  if (!page?.extract || page.pageprops?.disambiguation !== undefined) return undefined;
  return page;
}

function describeArticle(page) {
  // Use the extract as a short attributed excerpt. Only show known constituents that the article names.
  const mentioned = [
    ['silicon dioxide', /\b(?:silica|silicon dioxide|quartz)\b/i, local('Compare the quartz network', 'quartz')],
    ['calcium carbonate', /\b(?:calcium carbonate|calcite)\b/i, local('Calcium carbonate formula unit', 'calcite')],
    ['cellulose', /\bcellulose\b/i, local('Cellulose chain', 'cellulose')],
    ['sodium chloride', /\bsodium chloride\b/i, local('Sodium chloride crystal', 'table salt')],
    ['starch', /\bstarch\b/i, sample('Glucose building block', 'D-glucose')],
    ['chlorophyll', /\bchlorophyll\b/i, sample('Chlorophyll a', 'chlorophyll a')],
    ['sucrose', /\bsucrose\b/i, sample('Sucrose', 'sucrose')],
    ['citric acid', /\bcitric acid\b/i, sample('Citric acid', 'citric acid')],
    ['caffeine', /\bcaffeine\b/i, sample('Caffeine', 'caffeine')],
    ['acetic acid', /\bacetic acid\b/i, sample('Acetic acid', 'acetic acid')],
    ['calcium sulfate', /\b(?:calcium sulfate|calcium sulphate|gypsum)\b/i, sample('Calcium sulfate', 'calcium sulfate')],
    ['lactose', /\blactose\b/i, sample('Lactose', 'lactose')],
    ['ethanol', /\b(?:ethanol|ethyl alcohol)\b/i, sample('Ethanol', 'ethanol')],
    ['limonene', /\blimonene\b/i, sample('Limonene', 'D-limonene')],
    ['glucose', /\bglucose\b/i, sample('Glucose', 'D-glucose')],
    ['vanillin', /\bvanillin\b/i, sample('Vanillin', 'vanillin')],
    ['ammonia', /\bammonia\b/i, sample('Ammonia', 'NH3')],
    ['fructose', /\bfructose\b/i, sample('Fructose', 'D-fructose')],
    ['ascorbic acid', /\b(?:vitamin c|ascorbic acid)\b/i, sample('Vitamin C', 'L-ascorbic acid')],
    ['beta-carotene', /\b(?:beta|β)[-– ]carotene\b/i, sample('Beta-carotene', 'beta-carotene')],
    ['lycopene', /\blycopene\b/i, sample('Lycopene', 'lycopene')],
    ['capsaicin', /\bcapsaicin\b/i, sample('Capsaicin', 'capsaicin')],
    ['menthol', /\bmenthol\b/i, sample('Menthol', 'levomenthol')],
    ['linalool', /\blinalool\b/i, sample('Linalool', 'linalool')],
    ['eugenol', /\beugenol\b/i, sample('Eugenol', 'eugenol')],
    ['theobromine', /\btheobromine\b/i, sample('Theobromine', 'theobromine')],
    ['malic acid', /\bmalic acid\b/i, sample('Malic acid', 'L-malic acid')],
    ['tartaric acid', /\btartaric acid\b/i, sample('Tartaric acid', 'L-tartaric acid')],
    ['calcium phosphate', /\bcalcium phosphate\b/i, sample('Calcium phosphate', 'calcium phosphate')],
    ['chitin', /\bchitin\b/i, sample('Chitin building block', 'N-acetyl-D-glucosamine')],
    ['keratin', /\bkeratin\b/i, sample('Cysteine in keratin', 'L-cysteine')],
  ].filter(([, pattern]) => pattern.test(page.extract));
  const words = page.extract.trim().replace(/^(.{1,60}?) \((?:, |\/|pronounced\b)[^)]+\) /i, '$1 ').split(/\s+/);
  const excerpt = words.slice(0, 23).join(' ').replace(/[,;:]$/, '') + (words.length > 23 ? '…' : '');
  const matches = mentioned.slice(0, 6);
  const names = new Intl.ListFormat('en').format(matches.map(([label]) => label));
  const isPlant = /\b(?:flowering|vascular|herbaceous) plants?\b|\bis a species of (?:tree|shrub|grass)\b/i.test(page.extract);
  const plant = isPlant && !matches.length;
  return {
    text: 'Wikipedia describes ' + page.title + ' as follows. “' + excerpt + '”' +
      (names ? ' The article mentions ' + names + '. The diagram shows a related substance.' : plant ?
        ' As a plant example, you can explore cellulose, a chain found in plant cell walls.' : ' I don’t have a specific structure to display for this material yet.'),
    choices: plant ? [local('Cellulose chain', 'cellulose')] : matches.map(([, , choice]) => choice),
    source: { label: 'Wikipedia · ' + page.title, url: 'https://en.wikipedia.org/?curid=' + page.pageid },
  };
}

export function conceptQuery(prompt) {
  const question = prompt.normalize('NFKC').replace(/’/g, "'").replace(/\s+/g, ' ').trim();
  const subject = /^(?:(?:hey[, ]+)?(?:(?:can|could|would) (?:you|u) )?(?:please )?)(?:what (?:is|are)|what'?s|explain|define|tell me about|help me understand|how (?:does|do))\s+(.+?)(?:\s+work(?:s)?)?[?!.]*$/i.exec(question)?.[1]
    ?? /^what does (.+?) mean\s*[?!.]*$/i.exec(question)?.[1];
  const topic = subject?.replace(/^(?:the|a|an)\s+/i, '').replace(/\s+(?:please|in simple terms|in chemistry)$/i, '').trim();
  if (!topic || /\b(?:instructions?|recipes?|how to|make|prepare|build|extract|synthesi[sz]e|weapon\w*|explosiv\w*|poison\w*|toxi\w*|bomb\w*)\b/i.test(topic)) return undefined;
  return /^[\p{L}\d][\p{L}\d ()'’-]{2,62}$/u.test(topic) ? topic : undefined;
}

export async function lookupConcept(topic, fetcher = fetch) {
  const page = await lookupArticle(topic, fetcher);
  if (!page || !/\b(?:chemistr\w*|atom(?:s|ic)?|molecul\w*|ions?|solub\w*|crystal\w*|isotop\w*|covalent|\bpH\b)\b/i.test(page.extract)) return undefined;
  return describeArticle(page);
}
