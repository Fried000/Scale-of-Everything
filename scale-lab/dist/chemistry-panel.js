import { bySymbol, elements, examples } from './chemistry-model.js';

const atomLabel = atom => atom.symbol + ' #' + atom.id;

function setText(element, value) {
  if (element.textContent !== value) element.textContent = value;
}

function optionsFor(select, atoms, placeholder) {
  const items = [['', placeholder], ...atoms.map(atom => [String(atom.id), atomLabel(atom)])];
  if (items.length === select.options.length && items.every(([id, title], index) =>
    select.options[index].value === id && select.options[index].text === title)) return;
  const previous = select.value;
  select.replaceChildren(...items.map(([id, title]) => new Option(title, id)));
  select.value = items.some(([id]) => id === previous) ? previous : '';
}

export function mountChemistry(lab, container, commit, switchMode) {
  const root = document.createElement('div');
  root.className = 'chemistry-controls';
  root.innerHTML = '<button type="button" data-editor></button>';
  const editor = root.querySelector('[data-editor]');
  editor.textContent = lab.particleMode ? 'Back to workbench' : 'Open particle editor';
  editor.addEventListener('click', switchMode);
  container.append(root);
  if (lab.particleMode) return { editor };

  root.insertAdjacentHTML('beforeend', [
    '<div class="chem-tools"><div class="chem-elements" aria-label="Elements with bonding"></div>',
    '<button type="button" data-add>Add atom</button></div>',
    '<details class="chem-periodic"><summary>Periodic table</summary>',
    '<p>H, C, N, and O support bonding. All elements can be placed.</p>',
    '<div class="chem-table-scroll" tabindex="0" role="region" aria-label="Periodic table"><div class="chem-table"></div></div></details>',
    '<div class="chem-build">',
    '<label>Bond action<select data-order><option value="1">Single</option><option value="2">Double</option><option value="3">Triple</option><option value="0">Remove</option></select></label>',
    '<button type="button" data-rotate aria-pressed="false">Rotate view</button>',
    '<label>Selected atom<select data-selected></select></label>',
    '<label>Bond partner<select data-partner></select></label>',
    '<button type="button" data-apply>Apply bond action</button><button type="button" data-remove>Remove atom</button>',
    '<button type="button" data-undo>Undo</button><button type="button" data-clear>Clear workspace</button></div>',
    '<dl class="chem-readout"><dt>Element</dt><dd data-element></dd><dt>Charge</dt><dd data-charge></dd>',
    '<dt>Current bonds</dt><dd data-bonds></dd><dt>Open bond slots</dt><dd data-slots></dd>',
    '<dt>Molecules found</dt><dd data-molecules></dd></dl>',
    '<p class="chem-status" role="status"></p>',
    '<button type="button" data-hint>Help with my build</button>',
    '<details class="chem-guide"><summary>Show me something simple</summary>',
    '<div class="chem-examples"></div><p class="chem-move" role="status"></p>',
    '<button type="button" data-exit hidden>Exit guide</button></details>',
  ].join(''));
  const get = name => root.querySelector('[data-' + name + ']');
  const on = (name, event, action) => get(name).addEventListener(event, () => commit(action));
  root.querySelector('.chem-guide').open = Boolean(lab.state().guide);
  const periodTable = root.querySelector('.chem-table');
  const quickElements = root.querySelector('.chem-elements');
  const tiles = [];
  function tileFor(element) {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'chem-element' + (element.slots ? ' can-bond' : '');
    tile.textContent = element.symbol;
    tile.title = element.number + ' · ' + element.name + (element.slots ? ' · Bonding supported' : ' · Placement only');
    tile.setAttribute('aria-label', tile.title);
    tile.draggable = true;
    tile.addEventListener('click', () => commit(() => lab.choose(element.symbol)));
    tile.addEventListener('dragstart', event => {
      event.dataTransfer.effectAllowed = 'copy';
      event.dataTransfer.setData('application/x-scale-lab-atom', element.symbol);
    });
    tiles.push([tile, element.symbol]);
    return tile;
  }
  elements.forEach(element => {
    const tile = tileFor(element);
    tile.style.gridRow = element.row;
    tile.style.gridColumn = element.column;
    periodTable.append(tile);
    if (element.slots) quickElements.append(tileFor(element));
  });
  examples.forEach((example, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = example.name;
    button.addEventListener('click', () => commit(() => lab.startGuide(index)));
    root.querySelector('.chem-examples').append(button);
  });

  on('add', 'click', lab.addAtom);
  on('order', 'change', () => lab.setOrder(get('order').value));
  on('rotate', 'click', lab.toggleInspect);
  on('selected', 'change', () => lab.selectAtom(Number(get('selected').value) || undefined));
  get('partner').addEventListener('change', () => {
    get('apply').disabled = !get('partner').value;
  });
  on('apply', 'click', () => lab.connect(Number(get('partner').value)));
  on('remove', 'click', lab.remove);
  on('undo', 'click', lab.undo);
  on('clear', 'click', lab.clear);
  on('hint', 'click', lab.hintForBuild);
  on('exit', 'click', () => {
    lab.endGuide();
    root.querySelector('.chem-guide summary').focus();
  });

  return {
    editor,
    refresh() {
      const state = lab.state();
      const { atom, atoms, guide, inspecting } = state;
      const selected = get('selected');
      const partner = get('partner');
      optionsFor(selected, atoms, 'Select an atom');
      optionsFor(partner, atoms.filter(candidate => candidate !== atom), 'Select a partner');
      selected.value = atom?.id ?? '';
      get('apply').disabled = !atom || !partner.value;
      get('remove').disabled = !atom;
      get('undo').disabled = !state.undoable;
      get('clear').disabled = !atoms.length;
      get('rotate').setAttribute('aria-pressed', String(inspecting));
      setText(get('rotate'), inspecting ? 'Return to build' : 'Rotate view');
      get('order').value = String(state.order);
      tiles.forEach(([tile, symbol]) => tile.setAttribute('aria-pressed', String(symbol === state.symbol)));
      setText(get('element'), atom ? bySymbol.get(atom.symbol).name : '—');
      setText(get('charge'), atom ? atom.charge + ' e' : '—');
      setText(get('bonds'), atom ? state.connections.join(', ') || 'None' : '—');
      setText(get('slots'), atom ? String(state.available ?? 'Outside model') : '—');
      setText(get('molecules'), state.molecules.join(', ') || '—');
      setText(root.querySelector('.chem-status'), state.feedback);
      get('exit').hidden = !guide;

      let instruction = '';
      if (guide) {
        const { move, name, total } = guide;
        if (move.complete) instruction = name + ' complete. Keep building or exit the guide.';
        else {
          const action = move.symbol ? 'Add ' + bySymbol.get(move.symbol).name.toLowerCase() + '.'
            : 'Set a ' + ['', 'single', 'double', 'triple'][move.order] + ' bond between '
              + move.pair.map(id => atomLabel(atoms.find(candidate => candidate.id === id))).join(' and ') + '.';
          instruction = 'Step ' + (move.done + 1) + ' of ' + total + ' · ' + action;
        }
      }
      setText(root.querySelector('.chem-move'), instruction);
    },
  };
}

