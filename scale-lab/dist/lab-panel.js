import { mountChemistry } from './chemistry-panel.js';

const node = (tag, className, text) => {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
};

function updateChoices(select, options) {
  const current = [...select.options];
  if (current.length !== options.length || current.some((item, i) => (
    item.value !== String(options[i][0]) || item.text !== options[i][1]
  ))) {
    select.replaceChildren(...options.map(([value, text]) => new Option(text, value)));
  }
}

function buildControl(control, commit) {
  const block = node('div', 'experiment-field ' + control.type + '-field');
  if (control.type === 'button') {
    const trigger = node('button', 'experiment-action', control.label);
    block.append(trigger);
    trigger.addEventListener('click', () => commit(control.run));
    return { block, sync() { trigger.disabled = control.enabled ? !control.enabled() : false; } };
  }

  const label = node('label', 'experiment-label', control.label);
  block.append(label);
  if (control.type === 'counter') {
    const actions = node('div', 'counter-actions');
    const decrease = node('button', '', '−');
    const amount = node('output');
    const increase = node('button', '', '+');
    decrease.setAttribute('aria-label', 'Remove ' + control.label.toLowerCase().slice(0, -1));
    increase.setAttribute('aria-label', 'Add ' + control.label.toLowerCase().slice(0, -1));
    amount.setAttribute('aria-label', control.label);
    decrease.addEventListener('click', () => commit(() => control.set(control.get() - 1)));
    increase.addEventListener('click', () => commit(() => control.set(control.get() + 1)));
    actions.append(decrease, amount, increase);
    block.append(actions);
    return { block, sync() {
      const value = control.get();
      amount.value = String(value);
      decrease.disabled = value <= control.min;
      increase.disabled = value >= control.max;
    } };
  }

  const input = node(control.type === 'choice' ? 'select' : 'input');
  input.setAttribute('aria-label', control.label);
  if (control.type === 'choice') {
    label.append(input);
    input.addEventListener('change', () => commit(() => control.set(input.value)));
    return { block, sync() {
      updateChoices(input, control.options());
      input.value = String(control.get());
    } };
  }
  if (control.type === 'toggle') {
    input.type = 'checkbox';
    label.prepend(input);
    input.addEventListener('change', () => commit(() => control.set(input.checked)));
    return { block, sync() { input.checked = control.get(); } };
  }

  const amount = node('output');
  label.append(amount);
  block.append(input);
  input.type = 'range';
  input.min = control.min;
  input.max = control.max;
  input.step = control.step;
  input.addEventListener('input', () => commit(() => control.set(Number(input.value))));
  return { block, sync() {
    const value = control.get();
    if (Number(input.value) !== value) input.value = String(value);
    amount.value = control.display(value);
  } };
}

function createGraph() {
  const wrap = node('div', 'concentration-chart');
  const legend = node('div', 'graph-legend');
  const title = node('span', 'graph-title');
  const labels = node('span', 'graph-labels');
  legend.append(title, labels);
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 240 50');
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('role', 'img');
  const paths = Array.from({length: 2}, () => document.createElementNS(svg.namespaceURI, 'polyline'));
  svg.append(...paths);
  wrap.append(legend, svg);
  return { wrap, draw(graph) {
    title.textContent = graph.name;
    labels.replaceChildren(...graph.series.map(label => node('span', '', label)));
    svg.setAttribute('aria-label', graph.name + '. ' + graph.series.join(' and '));
    const scale = Math.max(36, ...graph.data.flat()) + 4;
    paths.forEach((path, i) => {
      const points = graph.data.map((sample, x) => [x * 240 / Math.max(graph.data.length - 1, 1),
        47 - sample[i] * 43 / Math.min(scale, graph.max)]);
      if (points.length === 1) points.push([2, points[0][1]]);
      path.setAttribute('points', points.map(point => point.join(',')).join(' '));
    });
  }};
}

export function createLabPanel(ui) {
  let session;
  let controls;
  let lastUpdate = -1;
  let chart;
  let rows = [];
  let lastGraph;
  let custom;
  function refresh(sync = false) {
    if (sync) controls.forEach(control => control.sync());
    custom?.refresh?.();
    ui.viewport.dataset.inspect = String(Boolean(session.lab.inspecting));
    const metrics = session.lab.metrics();
    metrics.forEach(([label, value], i) => {
      if (!rows[i]) {
        const name = node('dt');
        const result = node('dd');
        rows.push([name, result]);
        ui['lab-metrics'].append(name, result);
      }
      const [name, result] = rows[i];
      if (name.textContent !== label) name.textContent = label;
      if (result.textContent !== value) result.textContent = value;
    });
    ui['lab-clock'].value = session.elapsed.toFixed(2) + ' s';
    if (chart) {
      const graph = session.lab.graph();
      const fingerprint = graph.data.length + ':' + graph.data.at(-1).join(',');
      if (lastGraph !== fingerprint) {
        chart.draw(graph);
        lastGraph = fingerprint;
      }
    }
  }

  return {
    mount(active) {
      session = active;
      lastUpdate = -1;
      lastGraph = undefined;
      rows = [];
      const { lab } = active;
      const chemistry = Boolean(lab.setParticleMode);
      const workbench = chemistry && !lab.particleMode;
      ui.lab.classList.toggle('is-chemistry', chemistry);
      ui['lab-title'].textContent = lab.particleMode ? 'Particle Editor' : lab.name;
      ui['lab-instructions'].textContent = lab.particleMode ? 'Use the counters or tap the model to edit particles.' : lab.hint;
      ui['lab-simplification'].textContent = lab.particleMode ? lab.particleNote : lab.simplification;
      ui['lab-measurement-head'].hidden = workbench;
      ui['lab-metrics'].hidden = workbench;
      ui.pause.hidden = workbench;
      ui.step.hidden = workbench;
      ui['lab-custom'].replaceChildren();
      ui['lab-custom'].hidden = !chemistry;
      const commit = action => {
        action();
        lab.draw();
        refresh(true);
      };
      custom = chemistry ? mountChemistry(lab, ui['lab-custom'], commit, () => {
        lab.setParticleMode(!lab.particleMode);
        lab.draw();
        this.mount(active);
        custom.editor.focus();
      }) : undefined;
      ui['lab-metrics'].replaceChildren();
      chart = active.lab.graph ? createGraph() : null;
      ui['lab-chart'].replaceChildren(...(chart ? [chart.wrap] : []));
      controls = lab.controls.map(control => buildControl(control, commit));
      ui['lab-fields'].replaceChildren(...controls.map(control => control.block));
      this.refresh();
    },
    refresh() {
      ui.pause.lastElementChild.textContent = session.paused ? 'Resume' : 'Pause';
      ui.pause.dataset.paused = session.paused;
      ui.pause.setAttribute('aria-pressed', String(session.paused));
      refresh(true);
    },
    tick(time) {
      if (custom?.refresh || time - lastUpdate < 120) return;
      lastUpdate = time;
      refresh(true);
    },
  };
}
