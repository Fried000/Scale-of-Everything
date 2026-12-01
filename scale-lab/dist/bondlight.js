import { compoundQuery, hydrogenAtom, requestedDiagram } from './chemistry-assistant.js';
import { findByFormula, lookupCompound } from './pubchem.js';
import { parseEquation } from './reaction-equation.js';
import { discoverReactions, discoveryRequest, fromEquation, knownPhenomenon, pickDemonstration, reactionForReactants, reactionRequest, recognizedReaction } from './reaction-catalog.js';
import { mentionedSubstances, reactantPair } from './reactant-language.js';
import { conceptQuery, lookupConcept, lookupMaterial, materialTopic, queryMaterialName } from './materials.js';
import { askModel } from './bondlight-model.js';
import { atomHelp } from './atom-tutor.js';

export const bondlightName = 'Bondlight';
const formationWords = /\b(?:form(?:s|ed|ing|ation)?|creat(?:e[ds]?|ing|ion)|make|made|build|produc(?:e[ds]?|ing|tion))\b/i;
const reactInstructions = 'I haven’t found a reliable answer for that yet. Try a more specific name, or ask me to show an example.';
const pairing = /\+|\b(?:with|and|in|into|onto|meets|plus)\b/i;
const productsQuestion = /^(?:what (?:are (?:the |its )?products|is produced|does (?:it|that|this) (?:make|produce|turn into))|(?:show|name|list)(?: me)? (?:the|its) products)[.!?]*$/i;
const reactionFollowUp = /^(?:what type of reaction is (?:it|that|this)|why (?:does (?:it|that|this) bubble|are there bubbles)|(?:what|which) gas (?:is (?:that|produced)|comes out)|which substance makes the bubbles)[.!?]*$/i;
function describe(diagram) {
  const amounts = new Map(diagram.composition ?? []);
  if (!diagram.composition) {
    for (const atom of diagram.atoms) amounts.set(atom.symbol, (amounts.get(atom.symbol) ?? 0) + 1);
  }
  const parts = [...amounts].map(([symbol, count]) => count + ' ' + symbol);
  const summary = diagram.name + ' (' + diagram.formula + ') contains ' + new Intl.ListFormat('en').format(parts) + '.';
  return summary + (diagram.kind === 'structure' ? ' The labels are element symbols, and lines connect bonded atoms.' : ' ' + diagram.description);
}

function diagramFollowUp(question, diagram) {
  if (!/\b(?:it|its|this|that|diagram)\b/i.test(question)) return undefined;
  if (/\b(?:formula|equation)\b/i.test(question)) return diagram.name + ' is labeled ' + diagram.formula + ' in the diagram.';
  if (/\b(?:how many|count)\b.{0,32}\bbonds?\b/i.test(question) && diagram.bonds?.length &&
    ['structure', undefined].includes(diagram.kind)) {
    const counts = [1, 2, 3].map((order, i) => {
      const amount = diagram.bonds.filter(bond => bond[2] === order).length;
      return amount ? amount + ' ' + ['single', 'double', 'triple'][i] + (amount === 1 ? ' bond' : ' bonds') : '';
    }).filter(Boolean);
    if (counts.length) {
      return 'The drawing shows ' + new Intl.ListFormat('en').format(counts) + '.' +
        (diagram.kind === 'structure' ? ' It may leave out some bonds to hydrogen.' : '');
    }
  }
  if (/\b(?:how (?:many|is it structured)|what (?:is |is it made of|are its bonds)|explain (?:it|this|the diagram)|describe (?:it|this)|show (?:me )?its structure)\b/i.test(question)) {
    return diagram.kind && diagram.kind !== 'structure' ? diagram.description : describe(diagram);
  }
}

function compoundName(prompt) {
  return compoundQuery(prompt).replace(/^compound:\s*/i, '')
    .replace(/^what\s+(?=.+\blooks? like$)/i, '')
    .replace(/^(?:like|just|some|please)\s+/i, '')
    .replace(/^a[n]?\s+/i, '')
    .replace(/^(?:a )?(?:model|diagram|molecule|compound|structure) of\s+/i, '')
    .replace(/\s+(?:looks? like|in 2d|in two dimensions)$/i, '')
    .replace(/\s+(?:molecule|chemical structure)$/i, '').trim();
}

const searchable = query => query.length > 0 && query.length <= 90 && /^[\p{L}\d][\p{L}\d ()\[\],.'’+\-]*$/u.test(query) &&
  !/^(?:how|why|when|where|can|could|tell me|is|who|does|what|which|i\b)\b/i.test(query);
async function useReference(lookup, query) {
  try { return await lookup(query); }
  catch { return undefined; }
}

const ordinalIndices = { first: 0, second: 1, third: 2, fourth: 3, fifth: 4 };
function referencedChoice(prompt, choices) {
  const answer = /^(?:(?:show|play|draw|open|try)(?: me)? )?(?:the |number |#)?(first|second|third|fourth|fifth|last|\d{1,2})(?: (?:one|option|example|reaction))?(?: please)?[.!?]*$/i.exec(prompt);
  if (!answer || !choices?.length) return undefined;
  const position = answer[1].toLowerCase();
  const index = position === 'last' ? choices.length - 1 : ordinalIndices[position] ?? Number(position) - 1;
  return choices[index];
}

export function createBondlight({ findCompound = lookupCompound, findFormula = findByFormula,
  findMaterial = lookupMaterial, findConcept = lookupConcept, interpret = askModel } = {}) {
  const messages = [
    { text: 'Ask me what an everyday thing is made of, look up a molecule, or say “Show me some cool reactions.”', role: 'assistant' },
  ];
  const seen = new Set();
  let answer = { diagram: hydrogenAtom, animate: false };
  let waiting = false;
  let materialContext;
  let discoveryContext;
  const add = message => {
    messages.push(message);
    if (messages.length > 36) messages.shift();
  };
  const respond = (text, extra = {}) => add({ text, role: 'assistant', ...extra });
  const visualize = (diagram, message = diagram.description, extra = {}) => {
    answer = { diagram, animate: true };
    materialContext = undefined;
    respond(message, { source: diagram.source, ...extra });
  };
  const discover = text => {
    if (!/^(?:(?:show|give) me )?(?:another(?: one| reaction)?|more(?: reactions)?|what else)[.!?]*$/i.test(text)) {
      discoveryContext = text;
    }
    const entries = discoverReactions(discoveryContext ?? text);
    let available = entries.filter(entry => !seen.has(entry.id));
    if (!available.length) {
      seen.clear();
      available = entries.filter(entry => entry.diagram !== answer.diagram);
    }
    const selected = available[0];
    seen.add(selected.id);
    const choices = [...available.slice(1), ...entries.filter(entry => seen.has(entry.id) && entry.id !== selected.id)]
      .map(({ label, query, formula }) => ({ label, query, formula }));
    visualize(selected.diagram, 'Here’s one to start. ' + selected.diagram.description + ' Pick another below, or say “another one.”', { choices });
  };
  const findChoiceDiagram = async choice => {
    if (!choice?.query) return undefined;
    const material = materialTopic(choice.query);
    const query = compoundName(choice.query);
    if (material?.diagram) return material.diagram;
    if (!searchable(query)) return undefined;
    const found = requestedDiagram(query) ?? await useReference(findCompound, query);
    return found?.tooLarge ? undefined : found;
  };
  const showMaterial = async material => {
    let figure = material.diagram;
    if (!figure && material.choices?.length) figure = await findChoiceDiagram(material.choices[0]);
    if (figure) visualize(figure, material.text + (material.diagram ? ' ' + figure.description : ''), {
      choices: material.choices, source: material.source ?? figure.source,
    });
    else respond(material.text, { choices: material.choices, source: material.source });
    materialContext = material.key;
  };
  const modelAnswer = async (text, diagram) => {
    const result = await interpret(text, diagram, messages.slice(0, -1));
    if (!result) return false;
    if (result.type === 'discover') {
      discover(text);
      return true;
    }
    const choices = result.choices?.filter(choice => typeof choice?.query === 'string' && typeof choice.label === 'string');
    const asModel = { choices, model: true };
    if (result.type === 'compound' || result.type === 'material') {
      const figure = await findChoiceDiagram({ query: result.compound });
      if (figure) {
        visualize(figure, result.reply, asModel);
        return true;
      }
    }
    if (result.type === 'reaction' && result.equation) {
      const parsed = parseEquation(result.equation);
      if (parsed && !parsed.error) {
        const illustration = fromEquation(parsed);
        visualize({ ...illustration, name: illustration.source ? illustration.name : (result.title || 'AI reaction illustration') },
          result.reply + (illustration.source ? '' : ' This AI illustration shows an atom-balanced equation.'), asModel);
        return true;
      }
    }
    respond(result.reply, asModel);
    return true;
  };
  return {
    get answer() { return answer; },
    get waiting() { return waiting; },
    get messages() { return messages; },
    replay() { answer = { ...answer, animate: true }; },
    async ask(request, label) {
      const question = request.trim().slice(0, 500);
      if (!question || waiting) return;
      const choice = referencedChoice(question, messages.at(-1)?.choices);
      const text = choice?.query ?? question;
      add({ text: label ?? question, role: 'user' });
      if (/^(?:replay|play (?:it|that) again)[.!?]*$/i.test(text)) {
        this.replay();
        respond('Playing ' + answer.diagram.name + ' again.');
        return;
      }
      const demo = pickDemonstration(text);
      if (demo) {
        const entry = discoverReactions(text).find(entry => entry.diagram === demo);
        seen.add(entry.id);
        visualize(demo);
        return;
      }
      const { diagram } = answer;
      const phenomenon = knownPhenomenon(text);
      if (phenomenon) return visualize(phenomenon);
      if (discoveryRequest(text)) {
        const named = reactionForReactants(mentionedSubstances(text, diagram));
        if (named) return visualize(named);
        discover(text);
        return;
      }
      const concept = atomHelp(text, diagram);
      if (concept?.diagram) {
        visualize(concept.diagram, concept.text, { source: concept.source, choices: concept.choices });
        return;
      }
      if (concept) return respond(concept.text, { source: concept.source, choices: concept.choices });
      if (diagram.kind === 'reaction' && productsQuestion.test(text)) {
        const products = [...new Set(diagram.productLabels.map(({ text }) => text))];
        respond('The products shown are ' + new Intl.ListFormat('en').format(products) + '. ' + diagram.description,
          { source: diagram.source });
        return;
      }
      if (diagram.kind === 'reaction' && reactionFollowUp.test(text)) {
        respond(diagram.description, { source: diagram.source });
        return;
      }
      const followUp = diagramFollowUp(text, diagram);
      if (followUp) return respond(followUp, { source: diagram.source });
      const local = requestedDiagram(text);
      if (local) return visualize(local);

      const idea = text.replace(/\s*(?:→|⟶|--?>|=>|=)\s*\??\s*$/, '');
      const equation = parseEquation(idea);
      if (equation) {
        if (equation.error) respond(equation.error);
        else visualize(fromEquation(equation));
        return;
      }

      const reactants = mentionedSubstances(idea, diagram);
      const describedPair = reactantPair(idea);
      const wantsReaction = Boolean(describedPair) || reactionRequest.test(idea) || formationWords.test(idea);
      const listedReactants = reactants.length > 1 && pairing.test(idea) &&
        !/\b(?:compare|structures of|difference between)\b/i.test(idea);
      let unmatchedReaction;
      if (listedReactants || wantsReaction) {
        const inferred = reactionForReactants(reactants);
        if (inferred) return visualize(inferred);
        if (listedReactants) {
          unmatchedReaction = reactants.map(({ name }) => name);
        } else {
          const selected = recognizedReaction(idea, diagram);
          if (selected) return visualize(selected);
          unmatchedReaction = describedPair;
        }
      }

      waiting = true;
      try {
        const materialName = queryMaterialName(text);
        const material = !unmatchedReaction && (materialTopic(text, materialContext) ?? (materialName && materialTopic(materialName)));
        if (material) return await showMaterial(material);
        if (unmatchedReaction) {
          if (!await modelAnswer(text, diagram)) {
            const names = new Intl.ListFormat('en').format(unmatchedReaction);
            respond('I don’t have a verified outcome for ' + names + '. You can look at either substance or explore a reaction example.', {
              choices: [...unmatchedReaction.map(name => ({ label: 'Show ' + name, query: name })),
                { label: 'Explore reaction examples', query: 'show me some cool reactions' }],
            });
          }
          return;
        }
        const query = compoundName(text);
        if (searchable(query) && /^(?:[A-Z][a-z]?\d*)+$/.test(query) && /\d/.test(query)) {
          const choices = await useReference(findFormula, query) ?? [];
          if (choices.length > 1) {
            respond('Several compounds share that formula. Which structure would you like to see?', { choices });
            return;
          }
          if (choices.length === 1) {
            const result = await useReference(findCompound, choices[0].query);
            if (result && !result.tooLarge) return visualize(result);
          }
        }
        const molecularName = materialName && /\b(?:molecules?|compounds?)\b/i.test(text) ? materialName : undefined;
        const directQuery = molecularName ?? (!materialName && query);
        const figure = directQuery && searchable(directQuery) ? requestedDiagram(directQuery) ?? await useReference(findCompound, directQuery) : undefined;
        if (figure?.tooLarge) return respond(figure.name + ' has a structure record, but it is too large for this canvas.', { source: figure.source });
        if (figure) return visualize(figure);
        if (await modelAnswer(text, diagram)) return;
        const concept = !materialName && conceptQuery(text);
        const unpacked = materialName ? await useReference(findMaterial, materialName)
          : concept && await useReference(findConcept, concept);
        if (unpacked) return await showMaterial(unpacked);
        if (materialName && materialName !== directQuery && searchable(materialName)) {
          const result = await useReference(findCompound, materialName);
          if (result && !result.tooLarge) return visualize(result);
        }
        respond(reactInstructions, { choices: [
          { label: 'Surprise me with a reaction', query: 'show me a cool chemistry reaction' },
          { label: 'See an electron cloud', query: 'show me an electron cloud' },
        ] });
      } catch {
        respond('A lookup didn’t respond. You can still ask me about sand, grass, air, or reaction examples.');
      } finally {
        waiting = false;
      }
    },
  };
}
