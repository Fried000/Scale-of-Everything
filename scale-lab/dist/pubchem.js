import { elements } from './chemistry-model.js';

const base = 'https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/';
const symbols = new Map(elements.map(element => [element.number, element.symbol]));
const records = new Map();
const commonNames = new Map([['chlorophyll a', 'Chlorophyll a']]);

function displayFormula(text) {
  const sign = /([+-])(\d*)$/.exec(text);
  const atoms = sign ? text.slice(0, sign.index) : text;
  const formula = atoms.replace(/\d/g, digit => '₀₁₂₃₄₅₆₇₈₉'[digit]);
  if (!sign) return formula;
  const magnitude = sign[2] === '1' ? '' : sign[2].replace(/\d/g, digit => '⁰¹²³⁴⁵⁶⁷⁸⁹'[digit]);
  return formula + magnitude + (sign[1] === '+' ? '⁺' : '⁻');
}

async function read(path) {
  const response = await fetch(base + path, { signal: AbortSignal.timeout(8500) });
  if (response.status === 404) return undefined;
  if (!response.ok) throw new Error('PubChem returned HTTP ' + response.status);
  return response.json();
}

function source(cid) {
  return { label: 'PubChem · CID ' + cid, url: 'https://pubchem.ncbi.nlm.nih.gov/compound/' + cid };
}

function depiction(record, query) {
  const { atoms, bonds, coords, props } = record;
  const cid = record.id?.id?.cid;
  const coordinates = coords?.[0];
  const positions = coordinates?.conformers?.[0];
  if (!cid || !atoms?.aid?.length || !positions?.x?.length || !positions?.y?.length) return undefined;
  const property = (label, name) => props?.find(prop => prop.urn.label === label &&
    (!name || prop.urn.name === name))?.value?.sval;
  const symbolAt = new Map(atoms.aid.map((id, i) => [id, symbols.get(atoms.element[i]) ?? '?']));
  const chargeAt = new Map((atoms.charge ?? []).map(({aid, value}) => [aid, value]));
  const implicit = new Set();
  bonds?.aid1.forEach((id, i) => {
    const other = bonds.aid2[i];
    if (symbolAt.get(id) === 'H' && symbolAt.get(other) !== 'H') implicit.add(id);
    if (symbolAt.get(other) === 'H' && symbolAt.get(id) !== 'H') implicit.add(other);
  });
  const points = coordinates.aid.flatMap((id, i) => !implicit.has(id) &&
    Number.isFinite(positions.x[i]) && Number.isFinite(positions.y[i]) ? [{
      id, symbol: symbolAt.get(id), x: positions.x[i], y: -positions.y[i], charge: chargeAt.get(id), dots: [],
    }] : []);
  if (!points.length) return undefined;
  const name = commonNames.get(query.toLowerCase()) ?? property('IUPAC Name', 'Traditional') ?? property('IUPAC Name', 'Preferred') ?? 'Compound ' + cid;
  const displayName = name.charAt(0).toUpperCase() + name.slice(1);
  const formula = displayFormula(property('Molecular Formula') ?? '');
  const label = source(cid);
  if (points.length > 150) return { tooLarge: true, name: displayName, formula, source: label };

  const xs = points.map(atom => atom.x), ys = points.map(atom => atom.y);
  const left = Math.min(...xs), right = Math.max(...xs);
  const top = Math.min(...ys), bottom = Math.max(...ys);
  const scale = 4 / Math.max(right - left, bottom - top, 1);
  const index = new Map(points.map((atom, i) => [atom.id, i]));
  const links = bonds?.aid1.flatMap((id, i) => {
    const a = index.get(id);
    const b = index.get(bonds.aid2[i]);
    return a !== undefined && b !== undefined ? [[a, b, bonds.order[i] ?? 0]] : [];
  }) ?? [];
  const composition = new Map();
  for (const symbol of symbolAt.values()) composition.set(symbol, (composition.get(symbol) ?? 0) + 1);
  return {
    name: displayName, formula, source: label, kind: 'structure', composition: [...composition],
    description: 'Here’s the 2D bond diagram for ' + displayName + ' (' + formula + ').' +
      (implicit.size ? ' Hydrogens attached to other atoms are left out to make the bonds easier to read.' : ''),
    atoms: points.map(atom => ({ ...atom, x: (atom.x - (left + right) / 2) * scale,
      y: (atom.y - (top + bottom) / 2) * scale })),
    bonds: links,
  };
}

export async function lookupCompound(query) {
  if (records.has(query)) return records.get(query);
  const cid = /^cid\s+(\d+)$/i.exec(query)?.[1];
  const data = await read((cid ? 'cid/' + cid : 'name/' + encodeURIComponent(query)) + '/record/JSON?record_type=2d');
  const diagram = data?.PC_Compounds?.[0] && depiction(data.PC_Compounds[0], query);
  if (diagram) {
    if (records.size >= 40) records.delete(records.keys().next().value);
    records.set(query, diagram);
  }
  return diagram;
}

export async function findByFormula(formula) {
  const result = await read('fastformula/' + encodeURIComponent(formula) + '/cids/JSON?MaxRecords=5');
  const cids = result?.IdentifierList?.CID?.slice(0, 5);
  if (!cids?.length) return [];
  const data = await read('cid/' + cids.join(',') + '/property/Title,MolecularFormula/JSON');
  return data?.PropertyTable?.Properties?.map(({CID, Title, MolecularFormula}) => ({
    query: 'CID ' + CID, label: Title || 'CID ' + CID, formula: displayFormula(MolecularFormula || formula),
  })) ?? [];
}
