const substances = [
  ['NaCl', 'table salt', 'sodium chloride', 'salt'],
  ['NaHCO3', 'baking soda', 'sodium bicarbonate', 'bicarbonate of soda', 'sodium hydrogen carbonate', 'bicarbonate'],
  ['Na2CO3', 'sodium carbonate', 'washing soda'],
  ['NaOH', 'sodium hydroxide', 'lye', 'caustic soda'],
  ['KOH', 'potassium hydroxide'],
  ['Ca(OH)2', 'calcium hydroxide', 'slaked lime'],
  ['HCl', 'hydrochloric acid', 'muriatic acid'],
  ['HNO3', 'nitric acid'],
  ['H2SO4', 'sulfuric acid', 'sulphuric acid'],
  ['C2H4O2', 'acetic acid', 'ethanoic acid', 'vinegar', 'CH3COOH'],
  ['C6H8O7', 'citric acid', 'lemon juice', 'lime juice'],
  ['CuSO4', 'copper sulfate', 'copper sulphate', 'copper(ii) sulfate', 'copper(ii) sulphate'],
  ['AgNO3', 'silver nitrate'],
  ['Cu', 'copper metal', 'copper wire', 'copper'],
  ['Fe', 'iron metal', 'iron'],
  ['Zn', 'zinc metal', 'zinc'],
  ['Ag', 'silver metal', 'silver'],
  ['Na⁺', 'sodium ions', 'sodium ion'],
  ['Na', 'elemental sodium', 'metallic sodium', 'sodium metal', 'sodium'],
  ['Ca', 'calcium metal', 'elemental calcium', 'calcium'],
  ['Li', 'lithium metal', 'elemental lithium', 'lithium'],
  ['H2O', 'liquid water', 'distilled water', 'water'],
  ['O2', 'molecular oxygen', 'oxygen gas', 'oxygen', 'o'],
  ['H2', 'molecular hydrogen', 'hydrogen gas', 'hydrogen', 'h'],
  ['N2', 'nitrogen gas', 'nitrogen'],
  ['CH4', 'methane', 'natural gas'],
  ['C2H6', 'ethane'],
  ['C3H8', 'propane'],
  ['C4H10', 'butane'],
  ['C2H6O', 'ethyl alcohol', 'ethanol', 'C2H5OH'],
  ['CO2', 'carbon dioxide'],
  ['NH3', 'ammonia'],
  ['C6H12O6', 'glucose'],
];

const escape = word => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const normalize = text => text.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ');
const names = new Map();
for (const [formula, name, ...aliases] of substances) {
  for (const alias of [formula, name, ...aliases]) names.set(normalize(alias), { formula, name });
}
const longestFirst = [...names.keys()].sort((a, b) => b.length - a.length).map(escape);
const noun = new RegExp('(?<![\\p{L}\\d])(?:' + longestFirst.join('|') + ')(?![\\p{L}\\d])', 'gu');

export function mentionedSubstances(request, context) {
  const words = normalize(request).replace(/\bna\+(?=\s*(?:\+|with\b|and\b|in\b|$))/g, 'sodium ion');
  const matches = new Map();
  for (const match of words.matchAll(noun)) {
    const compound = names.get(match[0]);
    // A metal's name may be the first word of an unlisted salt rather than a reactant.
    const remainder = words.slice(match.index + match[0].length);
    const suffix = /^\s+((?:hydrogen\s+)?(?:oxide|peroxide|chloride|bromide|iodide|fluoride|hydroxide|nitr(?:ate|ide|ite)|sulf(?:ate|ide|ite)|sulph(?:ate|ide|ite)|carbonate|bicarbonate|acetate|phosphate|azide))\b/.exec(remainder);
    if (suffix && /^(?:sodium|calcium|lithium|iron|copper|zinc|silver)$/.test(match[0])) {
      const name = match[0] + ' ' + suffix[1];
      matches.set(name, { formula: name, name });
      continue;
    }
    matches.set(compound.formula, compound);
  }
  if (context && /\b(?:it|that|this)\b/.test(words)) {
    const prior = names.get(normalize(context.formula ?? '')) ?? names.get(normalize(context.name ?? ''));
    if (prior) matches.set(prior.formula, prior);
  }
  return [...matches.values()];
}

export function reactantPair(request) {
  const text = request.replace(/[!?.]+$/, '').trim();
  const match = /\b(?:reaction(?: between| with)|mix|combine|react|bond|join)\s+(.+?)\s+(?:with|and|to|into|plus)\s+(.+)$/i.exec(text) ??
    /\b(?:when|if)\s+(.+?)\s+(?:meets?|touches?|reacts? with|mix(?:es)? with)\s+(.+)$/i.exec(text);
  if (!match) return undefined;
  const names = match.slice(1).map(name => name.replace(/^(?:the|some|a bit of|a little)\s+/i, '')
    .replace(/\s+(?:together|please)$/i, '').trim());
  return names.every(name => /^[\p{L}\d][\p{L}\d ()'’.-]{0,44}$/u.test(name)) ? names : undefined;
}
