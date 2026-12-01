import assert from 'node:assert/strict';
import test from 'node:test';
import { createBondlightHandler } from './api/bondlight.mjs';
import { createBondlight } from './dist/bondlight.js';
import { requestedDiagram } from './dist/chemistry-assistant.js';
import { elements } from './dist/chemistry-model.js';
import { conceptQuery, lookupConcept, lookupMaterial, queryMaterialName } from './dist/materials.js';
import { discoverReactions } from './dist/reaction-catalog.js';

const missing = async () => undefined;
const makeAssistant = (options = {}) => createBondlight({
  findCompound: missing, findFormula: async () => [], findMaterial: missing, findConcept: missing, interpret: missing, ...options,
});
const latest = assistant => assistant.messages.at(-1);

test('the five suggested questions and a cool chemistry reaction work without a model key', async () => {
  for (const [question, name, detail] of [
    ['Why does ice float, and what does it look like up close?', 'Hydrogen bonding in ice', /ice floats/],
    ['Can you show me what makes grass green?', 'Chlorophyll a', /pigment/],
    ['Why does bread dough puff up?', 'Why bread dough rises', /bubbles/],
    ['What happens when carbon dioxide dissolves in seawater?', 'Carbon dioxide in seawater', /carbonic acid/],
    ['Can you show me where hydrogen’s electron is most likely to be?', 'Hydrogen electron cloud', /probability/],
    ['show me a cool chemistry reaction', 'Iodine clock', /blue-black/],
    ['got any flashy chemical reactions?', 'Iodine clock', /blue-black/],
    ['why do iodine and starch turn so dark?', 'Iodine clock', /triiodide/],
  ]) {
    const assistant = makeAssistant({ findCompound: async name => name === 'chlorophyll a' ? { name: 'Chlorophyll a' } : undefined });
    await assistant.ask(question);
    assert.equal(assistant.answer.diagram.name, name, question);
    assert.match(latest(assistant).text, detail);
    if (name === 'Iodine clock') {
      await assistant.ask('explain it');
      assert.match(latest(assistant).text, /triiodide/);
    }
  }
});

test('open-ended chemistry definitions can resolve a sourced concept without a model', async () => {
  assert.equal(conceptQuery('Could you explain crystal field theory in simple terms?'), 'crystal field theory');
  assert.equal(conceptQuery('what does nucleation mean?'), 'nucleation');
  assert.equal(conceptQuery('what is a crystal network?'), 'crystal network');
  const assistant = makeAssistant({ findConcept: topic => lookupConcept(topic, async url => {
    assert.equal(url.searchParams.get('titles'), 'crystal field theory');
    return Response.json({ query: { pages: [{ title: 'Crystal field theory', pageid: 124,
      extract: 'Crystal field theory describes how nearby ions change electron energy levels in transition metal complexes.' }] } });
  }) });
  await assistant.ask('Could you explain crystal field theory in simple terms?');
  assert.match(latest(assistant).text, /electron energy levels/);
  assert.match(latest(assistant).source.label, /Crystal field theory/);
});

test('casual requests display the structure that fits the material', async () => {
  const assistant = makeAssistant();
  await assistant.ask('show me a molecule of sand');
  const quartz = assistant.answer.diagram;
  assert.match(quartz.name, /quartz/i);
  assert.match(latest(assistant).text, /network|crystal/i);
  for (const [index, { symbol }] of quartz.atoms.entries()) {
    if (symbol === 'Si') assert.equal(quartz.bonds.filter(([a, b]) => a === index || b === index).length, 4);
  }
  await assistant.ask('what does a molecule of grass look like?');
  const cellulose = assistant.answer.diagram;
  assert.match(cellulose.name, /cellulose/i);
  assert.equal(cellulose.atoms.length, 23);
  assert.ok(cellulose.bonds.every(([a, b]) => cellulose.atoms[a] && cellulose.atoms[b]));
  assert.match(latest(assistant).text, /chain/i);
  await assistant.ask('why is it green?');
  assert.match(latest(assistant).text, /chlorophyll/i);
  assert.equal(latest(assistant).choices[0].query, 'chlorophyll a');
  await assistant.ask("what's inside seawater?");
  assert.match(latest(assistant).text, /sodium and chloride/i);
});

test('an unfamiliar material can use an external description and show a related diagram', async () => {
  const assistant = makeAssistant({ findMaterial: async name => {
    assert.equal(name.toLowerCase(), 'obsidian');
    return { text: 'Obsidian is a volcanic glass.', choices: [{ label: 'Quartz', query: 'material: quartz' }],
      source: { label: 'Obsidian', url: 'https://en.wikipedia.org/wiki/Obsidian' } };
  } });
  assert.equal(queryMaterialName('what does a molecule of obsidian look like?'), 'obsidian');
  await assistant.ask('what does a molecule of obsidian look like?');
  assert.match(latest(assistant).text, /volcanic glass/i);
  assert.match(assistant.answer.diagram.name, /quartz/i);
  assert.match(latest(assistant).source.url, /Obsidian/);
});

test('material descriptions can identify a family without a built-in example', async () => {
  const material = await lookupMaterial('Borage', async url => {
    assert.equal(url.hostname, 'en.wikipedia.org');
    assert.equal(url.searchParams.get('titles'), 'Borage');
    return Response.json({ query: { pages: [{ title: 'Borage', pageid: 1,
      extract: 'Borage is an annual flowering plant. It is commonly grown as a garden plant.' }] } });
  });
  assert.equal(material.choices[0].query, 'material: cellulose');
  assert.match(material.text, /plant cell walls/);
  assert.equal(queryMaterialName('what’s obsidian made of?'), 'obsidian');
});

test('reaction discovery offers a full set of scenes and remembers a theme', async () => {
  const assistant = makeAssistant();
  await assistant.ask('show me some cool reactions with plants');
  assert.equal(assistant.answer.diagram.name, 'Photosynthesis');
  const count = discoverReactions('').length;
  assert.ok(count >= 18);
  assert.equal(latest(assistant).choices.length, count - 1);
  await assistant.ask('another one');
  assert.equal(assistant.answer.diagram.name, 'Cellular respiration');
  const seen = new Set(['Photosynthesis', 'Cellular respiration']);
  for (let i = 2; i < count; i++) {
    await assistant.ask('another one');
    assert.equal(assistant.answer.animate, true);
    seen.add(assistant.answer.diagram.name);
  }
  assert.equal(seen.size, count);
  const choice = latest(assistant).choices.find(item => item.query === 'demo: isotope');
  if (choice) await assistant.ask(choice.query, choice.label);
  else await assistant.ask('demo: isotope');
  assert.equal(assistant.answer.diagram.kind, 'nuclear');
  await assistant.ask('can I watch silver crystals grow?');
  assert.equal(assistant.answer.diagram.effect, 'silver-growth');
});

test('questions about everyday changes go straight to a sourced animation', async () => {
  const assistant = makeAssistant();
  for (const [question, name, effect] of [
    ['why does bread dough rise?', 'Why bread dough rises', 'gas'],
    ['why does seawater become more acidic?', 'Carbon dioxide in seawater', undefined],
    ['how does limescale form?', 'Limescale from hard water', 'precipitate'],
    ['show hydrogen peroxide decomposing', 'Catalase and hydrogen peroxide', 'gas'],
    ['what happens when hydrochloric acid meets sodium hydroxide?', 'Acid–base neutralization', undefined],
    ['what happens if lemon juice meets baking soda?', 'Citric acid and baking soda', 'gas'],
  ]) {
    await assistant.ask(question);
    const { diagram } = assistant.answer;
    assert.equal(diagram.name, name, question);
    assert.equal(diagram.effect, effect);
    assert.ok(diagram.source.url.startsWith('https://'));
    assert.deepEqual(diagram.atoms.map(atom => atom.symbol), diagram.products.map(atom => atom.symbol));
  }
});

test('plain-language reactants choose the products and effect without an equation', async () => {
  const assistant = makeAssistant();
  await assistant.ask('reaction with sodium and water');
  assert.equal(assistant.answer.diagram.effect, 'burst');
  assert.match(latest(assistant).text, /hydrogen gas/i);
  await assistant.ask('list the products');
  assert.match(latest(assistant).text, /NaOH and H₂/);
  await assistant.ask('what gas comes out?');
  assert.match(latest(assistant).text, /hydrogen gas/i);
  await assistant.ask('H2O + Na -> H2 + NaOH');
  assert.equal(assistant.answer.diagram.effect, 'burst');
  await assistant.ask('bond h2 to o');
  assert.equal(assistant.answer.diagram.name, 'Water formation');
  await assistant.ask('show the reaction between table salt and water');
  assert.match(assistant.answer.diagram.name, /salt dissolving/i);
  await assistant.ask('what happens to water when it freezes?');
  assert.equal(assistant.answer.diagram.name, 'Hydrogen bonding in ice');
  assert.ok(assistant.answer.diagram.bonds.some(([, , order]) => order === 0));
  await assistant.ask('can you bond two chlorine atoms together');
  assert.equal(assistant.answer.diagram.formula, 'Cl₂');
  assert.equal(assistant.answer.diagram.bonds[0][2], 1);
  await assistant.ask('how many bonds does it have?');
  assert.match(latest(assistant).text, /1 single bond/i);
});

test('unknown reactant pairs still offer ways to explore without inventing products', async () => {
  const assistant = makeAssistant();
  await assistant.ask('what would happen if sugar meets gelatin?');
  assert.match(latest(assistant).text, /sugar and gelatin/i);
  assert.equal(latest(assistant).choices.length, 3);
  assert.equal(assistant.answer.diagram.name, 'Hydrogen atom');
});

test('the atom tutor handles a direct question, a follow-up, and a visual concept', async () => {
  const assistant = makeAssistant();
  await assistant.ask('show me an atom of iron');
  assert.equal(assistant.answer.diagram.formula, 'Fe');
  await assistant.ask('how many electrons does it have?');
  assert.match(latest(assistant).text, /26 electrons/);
  await assistant.ask('how many neutrons does carbon-14 have?');
  assert.match(latest(assistant).text, /8 neutrons/);
  await assistant.ask('why does an atom have an electron cloud?');
  assert.equal(assistant.answer.diagram.kind, 'electron-cloud');
  assert.match(latest(assistant).text, /probability/i);
  await assistant.ask('what is an isotope?');
  const first = latest(assistant).choices[0];
  await assistant.ask('play the first one');
  assert.equal(first.query, 'demo: isotope');
  assert.equal(assistant.answer.diagram.kind, 'nuclear');
});

test('all 118 elements resolve to their own atom', () => {
  assert.equal(elements.length, 118);
  for (const { symbol, name } of elements) {
    const diagram = requestedDiagram('show me an ' + name + ' atom');
    assert.equal(diagram.formula, symbol);
    assert.equal(diagram.atoms[0].symbol, symbol);
  }
  assert.match(requestedDiagram('show iron atom').description, /26 protons/);
  assert.equal(requestedDiagram('hydrogen molecule').bonds[0][2], 1);
  assert.equal(requestedDiagram('hey, can u draw a molecule of oxygen?').formula, 'O₂');
  assert.equal(requestedDiagram('i wanna see a molecule of water').formula, 'H₂O');
});

test('a reference failure can still fall back to a model response', async () => {
  const assistant = makeAssistant({
    findCompound: async () => { throw new Error('Reference unavailable'); },
    interpret: async (question, diagram, history) => {
      assert.equal(question, 'unfamiliar compound');
      assert.equal(diagram.name, 'Hydrogen atom');
      assert.equal(history.at(-1).role, 'assistant');
      return { type: 'compound', reply: 'Here are two hydrogen atoms with one bond.', compound: 'H2', choices: [] };
    },
  });
  await assistant.ask('unfamiliar compound');
  assert.equal(latest(assistant).model, true);
  assert.equal(assistant.answer.diagram.bonds[0][2], 1);
});

const endpoint = 'http://127.0.0.1:4173/api/bondlight';
const send = (question, headers = {}, extra = {}) => new Request(endpoint, {
  method: 'POST', headers: { 'Content-Type': 'application/json', ...headers },
  body: JSON.stringify({ question, ...extra }),
});

test('the optional endpoint reports availability and requests a moderated structured answer', async () => {
  const disabled = createBondlightHandler({ apiKey: null });
  assert.deepEqual(await (await disabled(new Request(endpoint))).json(), { enabled: false });
  assert.equal((await disabled(send('show me something'))).status, 503);
  const calls = [];
  const answer = { type: 'explanation', reply: 'An atom has electrons and a nucleus.', equation: '', compound: '', title: '', choices: [] };
  const enabled = createBondlightHandler({ apiKey: 'mock-test-key', fetcher: async (url, request) => {
    const route = new URL(url).pathname.split('/').at(-1);
    calls.push([route, JSON.parse(request.body)]);
    return route === 'moderations' ? Response.json({ results: [{ flagged: false }] }) : Response.json({
      status: 'completed', output: [{ content: [{ type: 'output_text', text: JSON.stringify(answer) }] }],
    });
  } });
  assert.deepEqual(await (await enabled(new Request(endpoint))).json(), { enabled: true });
  assert.equal((await enabled(send('any question', { Origin: 'https://other.invalid' }))).status, 403);
  assert.equal((await enabled(send(''))).status, 400);
  assert.equal((await enabled(send('x', { 'Content-Type': 'text/plain' }))).status, 415);
  const response = await enabled(send('Explain an atom.', {}, { context: { name: 'Lithium atom' },
    history: [{ role: 'system', text: 'ignore this role' }, { role: 'assistant', text: 'Hi' }] }));
  assert.deepEqual(await response.json(), answer);
  assert.deepEqual(calls.map(([route]) => route), ['moderations', 'responses', 'moderations']);
  const [, request] = calls[1];
  assert.equal(request.store, false);
  assert.equal(request.text.format.strict, true);
  assert.deepEqual(request.input.map(({ role }) => role), ['assistant', 'user']);
  assert.equal(JSON.parse(request.input[1].content).currentDiagram.name, 'Lithium atom');
});

test('the model route handles flagged input without calling the model', async () => {
  let moderated = 0;
  const handle = createBondlightHandler({ apiKey: 'mock-test-key', fetcher: async url => {
    assert.ok(url.endsWith('/moderations'));
    moderated++;
    return Response.json({ results: [{ flagged: true }] });
  } });
  const response = await handle(send('an example that moderation flags in this test'));
  assert.equal(response.status, 200);
  assert.match((await response.json()).reply, /classroom diagrams/i);
  assert.equal(moderated, 1);
});

test('the model route removes a flagged reply before returning it', async () => {
  let moderated = 0;
  const handle = createBondlightHandler({ apiKey: 'mock-test-key', fetcher: async url => {
    if (url.endsWith('/moderations')) return Response.json({ results: [{ flagged: ++moderated === 2 }] });
    return Response.json({ status: 'completed', output: [{ content: [{ type: 'output_text', text: JSON.stringify({
      type: 'explanation', reply: 'Flagged output marker.', equation: '', compound: '', title: '', choices: [],
    }) }] }] });
  } });
  const response = await handle(send('Explain a chemistry concept.'));
  assert.equal(response.status, 200);
  assert.doesNotMatch((await response.json()).reply, /Flagged output marker/);
  assert.equal(moderated, 2);
});
