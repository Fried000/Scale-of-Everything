import { bySymbol } from './chemistry-model.js';
import { requestedDiagram } from './chemistry-assistant.js';

const subscripts = '₀₁₂₃₄₅₆₇₈₉';
export const displayFormula = formula => formula.replace(/\d/g, digit => subscripts[digit]);
const ascii = text => text.replace(/[₀-₉]/g, digit => String(subscripts.indexOf(digit)));

export function readFormula(input) {
  const formula = ascii(input);
  const tokens = formula.match(/[A-Z][a-z]?|\d+|[()]/g);
  if (!tokens || tokens.join('') !== formula) return undefined;
  let cursor = 0;
  function group(depth) {
    const counts = new Map();
    if (depth > 4) return undefined;
    while (cursor < tokens.length && tokens[cursor] !== ')') {
      const token = tokens[cursor++];
      let part;
      if (token === '(') {
        part = group(depth + 1);
        if (!part?.size || tokens[cursor++] !== ')') return undefined;
      } else if (bySymbol.has(token)) part = new Map([[token, 1]]);
      else return undefined;
      const multiplier = /^\d+$/.test(tokens[cursor] ?? '') ? Number(tokens[cursor++]) : 1;
      if (multiplier < 1 || multiplier > 48) return undefined;
      for (const [symbol, count] of part) {
        const next = (counts.get(symbol) ?? 0) + count * multiplier;
        if (next > 72) return undefined;
        counts.set(symbol, next);
      }
    }
    return counts;
  }
  const counts = group(0);
  return cursor === tokens.length && counts?.size ? counts : undefined;
}

function side(text) {
  const terms = text.split('+').map(item => {
    const match = /^(\d*)\s*([A-Za-z][A-Za-z0-9₀-₉()]*?)(?:\s*\((?:aq|l|s|g)\))?$/.exec(item.trim());
    if (!match) return undefined;
    const [, coefficient, formula] = match;
    const counts = readFormula(formula);
    const copies = coefficient ? Number(coefficient) : 1;
    return counts && copies > 0 && copies <= 16 ? { formula: ascii(formula), counts, copies } : undefined;
  });
  return terms.length <= 6 && terms.every(Boolean) ? terms : undefined;
}

function balanced(rows, numbers) {
  return rows.every(row => row.reduce((sum, value, i) => sum + value * numbers[i], 0) === 0);
}

// Solve conservation of each element. Ambiguous systems need explicit coefficients.
function coefficients(rows, columns) {
  const matrix = rows.map(row => [...row]);
  const pivots = [];
  const epsilon = 1e-8;
  for (let col = 0; col < columns && pivots.length < matrix.length; col++) {
    const current = pivots.length;
    const lead = matrix.findIndex((row, i) => i >= current && Math.abs(row[col]) > epsilon);
    if (lead < 0) continue;
    [matrix[current], matrix[lead]] = [matrix[lead], matrix[current]];
    const scale = matrix[current][col];
    matrix[current] = matrix[current].map(value => value / scale);
    for (let i = 0; i < matrix.length; i++) {
      if (i === current) continue;
      const factor = matrix[i][col];
      matrix[i] = matrix[i].map((value, j) => value - factor * matrix[current][j]);
    }
    pivots.push(col);
  }
  if (pivots.length !== columns - 1) return undefined;
  const free = Array.from({ length: columns }, (_, i) => i).find(i => !pivots.includes(i));
  const ratios = Array(columns).fill(1);
  pivots.forEach((col, i) => { ratios[col] = -matrix[i][free]; });
  for (let scale = 1; scale <= 16; scale++) {
    const attempt = ratios.map(value => Math.round(value * scale));
    if (attempt.every(value => value > 0 && value <= 16) && balanced(rows, attempt)) return attempt;
  }
}

export function parseEquation(request) {
  const input = request.trim().replace(/^(?:please\s+)?(?:(?:show|animate|balance|draw)(?: me)?\s+)?(?:the\s+)?(?:equation\s*:?\s*)?/i, '').replace(/[.!?]+$/, '');
  const arrow = /→|⟶|⇌|--?>|=>|=/;
  const separated = input.split(arrow);
  if (separated.length === 1) return undefined;
  const [from, to] = separated.map(side);
  if (separated.length !== 2 || !from || !to) {
    return { error: 'Use element symbols with standard capitalization on both sides, like H2 + O2 → H2O. You can include small coefficients and parentheses.' };
  }
  const terms = [...from, ...to];
  const species = new Set(terms.flatMap(term => [...term.counts.keys()]));
  const rows = [...species].map(symbol => terms.map((term, i) => (term.counts.get(symbol) ?? 0) * (i < from.length ? 1 : -1)));
  const inputCoefficients = terms.map(term => term.copies);
  const alreadyBalanced = balanced(rows, inputCoefficients);
  const result = alreadyBalanced ? inputCoefficients : coefficients(rows, terms.length);
  if (!result) return { error: 'I couldn’t balance that equation with small whole numbers. Check the formulas or provide all the coefficients.' };
  const renderSide = terms => terms.map(({formula, copies}) => (copies === 1 ? '' : copies + ' ') + displayFormula(formula)).join(' + ');
  terms.forEach((term, i) => { term.copies = result[i]; });
  const countAtoms = terms => terms.reduce((total, term) =>
    total + [...term.counts.values()].reduce((sum, n) => sum + n, 0) * term.copies, 0);
  if ([from, to].some(terms => terms.reduce((n, term) => n + term.copies, 0) > 20) || countAtoms(from) > 72) {
    return { error: 'That is balanced, but there are too many atoms for this view. Try smaller coefficients or a shorter example.' };
  }
  const keySide = side => side.map(({ copies, formula }) => copies + formula).sort().join('|');
  const symbol = input.includes('⇌') ? ' ⇌ ' : ' → ';
  return { from, to, equation: renderSide(from) + symbol + renderSide(to), adjusted: !alreadyBalanced, key: keySide(from) + '>' + keySide(to) };
}

function assemble(terms) {
  const atoms = [], bonds = [], labels = [];
  const copies = terms.flatMap(term => Array.from({ length: term.copies }, () => term));
  const columns = Math.min(4, copies.length);
  const rows = Math.ceil(copies.length / columns);
  for (const [i, term] of copies.entries()) {
    const row = Math.floor(i / columns);
    const width = Math.min(columns, copies.length - row * columns);
    const x = (i % columns - (width - 1) / 2) * 2.32;
    const y = (row - (rows - 1) / 2) * 1.75;
    const local = requestedDiagram(term.formula);
    if (local) {
      for (const [a, b, order] of local.bonds) bonds.push([atoms.length + a, atoms.length + b, order]);
      for (const atom of local.atoms) atoms.push({ symbol: atom.symbol, x: x + atom.x * .54, y: y + atom.y * .52, dots: [] });
    } else if (term.formula === 'NaOH') {
      const start = atoms.length;
      atoms.push(
        { symbol: 'Na', x: x - .61, y, dots: [], charge: 1 },
        { symbol: 'O', x: x + .15, y, dots: [], charge: -1 },
        { symbol: 'H', x: x + .63, y, dots: [] },
      );
      bonds.push([start + 1, start + 2, 1]);
    } else {
      const symbols = [...term.counts].flatMap(([symbol, count]) => Array(count).fill(symbol));
      const across = Math.min(Math.ceil(Math.sqrt(symbols.length * 1.65)), symbols.length);
      const down = Math.ceil(symbols.length / across);
      const spacing = Math.min(.42, 1.72 / across, 1.22 / down);
      symbols.forEach((symbol, j) => {
        const row = Math.floor(j / across);
        const columns = Math.min(across, symbols.length - row * across);
        atoms.push({ symbol, x: x + (j % across - (columns - 1) / 2) * spacing,
          y: y + (row - (down - 1) / 2) * spacing, dots: [] });
      });
    }
    labels.push({ x, y: y + .79, text: displayFormula(term.formula), schematic: !local && term.counts.size > 1 });
  }
  return { atoms, bonds, labels };
}

export function equationDiagram(parsed, details) {
  const start = assemble(parsed.from);
  const finish = assemble(parsed.to);
  const unmatched = new Set(finish.atoms.keys());
  const order = start.atoms.map(atom => {
    let nearest;
    let best = Infinity;
    for (const i of unmatched) {
      const candidate = finish.atoms[i];
      if (candidate.symbol !== atom.symbol) continue;
      const distance = Math.hypot(atom.x - candidate.x, atom.y - candidate.y);
      if (distance < best) {
        best = distance;
        nearest = i;
      }
    }
    unmatched.delete(nearest);
    return nearest;
  });
  return {
    ...details, key: parsed.key, kind: 'reaction', formula: parsed.equation,
    atoms: start.atoms, bonds: start.bonds, reactantLabels: start.labels,
    products: order.map(i => finish.atoms[i]), productLabels: finish.labels,
    newBonds: finish.bonds.map(([a, b, orderValue]) => [order.indexOf(a), order.indexOf(b), orderValue]),
  };
}
