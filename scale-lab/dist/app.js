import { createWorld, makeModels } from './scenes.js';
import { cellLab, humanLab } from './matter-labs.js';
import { chemistryLab } from './chemistry-lab.js';
import { earthLab, expansionLab, orbitalLab } from './space-labs.js';
import { createLabPanel } from './lab-panel.js';
import { structureModels, structureNotes } from './structure.js';

const stops = [
  { name: 'Atom', icon: 'atom', category: 'ATOMIC SCALE', factor: '1', power: -10,
    description: 'A tiny nucleus sits inside a much larger electron cloud. This sketch shows the parts of an atom.' },
  { name: 'Cell', icon: 'cell', category: 'MICROSCOPIC SCALE', factor: '2', power: -5,
    description: 'A typical animal cell is about 20 micrometers across. Its membrane holds the nucleus and other organelles.' },
  { name: 'Human', icon: 'human', category: 'HUMAN SCALE', factor: '1.7', power: 0,
    description: 'An adult can stand about 1.7 meters tall. The human body is made of trillions of cells.' },
  { name: 'Earth', icon: 'earth', category: 'PLANETARY SCALE', factor: '1.27', power: 7,
    description: 'Earth measures about 12,700 kilometers across. The atmosphere forms a thin layer around the planet.' },
  { name: 'Solar System', icon: 'solar', category: 'STELLAR SCALE', factor: '9', power: 12,
    description: 'The span of Neptune’s orbit is about 9 trillion meters. The Sun’s gravity holds the planets in orbit.' },
  { name: 'Milky Way', icon: 'galaxy', category: 'GALACTIC SCALE', factor: '9.5', power: 20,
    description: 'Our galaxy is a barred spiral about 100,000 light-years across. The Sun lies in one of its spiral arms.' },
  { name: 'Observable Universe', icon: 'universe', category: 'COSMIC SCALE', factor: '8.8', power: 26,
    description: 'The observable universe is about 93 billion light-years across. Galaxies gather in groups and along filaments.' },
];
const paths = {
  atom: '<ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
  cell: '<path d="M4 7c3-5 10-5 14-2s5 8 1 13S5 21 3 16s-1-6 1-9Z"/><circle cx="12" cy="12" r="3"/><path d="M7 7h1m8 9h1m-9 1h1"/>',
  human: '<circle cx="12" cy="5" r="2"/><path d="M5 10h14m-7-2v7m0 0-4 6m4-6 4 6"/>',
  earth: '<circle cx="12" cy="12" r="9"/><path d="m4 9 4-2 3 2-1 3 3 1 1 3-3 4m6-15-2 5 3 2 3-1"/>',
  solar: '<ellipse cx="12" cy="12" rx="10" ry="5" transform="rotate(-28 12 12)"/><circle cx="12" cy="12" r="2.7"/><circle cx="19" cy="6" r="1.5" fill="currentColor"/>',
  galaxy: '<path d="M3 10c3-6 12-8 16-3 4 5-2 12-8 12-3 0-5-2-4-4 1-4 7-5 8-2 1 2-2 4-4 3M4 16l-1 2m17-7 2-1"/><circle cx="12" cy="13" r="1" fill="currentColor"/>',
  universe: '<path d="M12 2v8m-4-4h8M5 13v8m-4-4h8m10-5v9m-4-4h8m-8-7h.01M5 8h.01"/>',
  globe: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
  arrows: '<path d="M8 20V4m-4 4 4-4 4 4m4-4v16m-4-4 4 4 4-4"/>',
  flask: '<path d="M9 3h6m-5 0v7l-5 8a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-8V3M8 15h8"/>',
  drag: '<circle cx="12" cy="12" r="3"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4"/>',
  ruler: '<path d="m4 15 11-11a2 2 0 0 1 3 0l2 2a2 2 0 0 1 0 3L9 20a2 2 0 0 1-3 0l-2-2a2 2 0 0 1 0-3Zm4-4 2 2m2-6 2 2m-8 6 2 2"/>',
  up: '<path d="m6 15 6-6 6 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  pause: '<path d="M9 5v14m6-14v14"/>',
  play: '<path d="m8 5 11 7-11 7Z"/>',
  reset: '<path d="M4 11a8 8 0 1 1 2 7M4 5v6h6"/>',
  step: '<path d="m6 5 9 7-9 7Zm12 0v14"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5"/>',
};
const icon = (name) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths[name] + '</svg>';
const ui = Object.fromEntries([...document.querySelectorAll('[id]')].map(element => [element.id, element]));
const stage = document.querySelector('.stage');
const narrow = matchMedia('(max-width: 680px)');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const labFactories = [chemistryLab, cellLab, humanLab, earthLab, orbitalLab, () => orbitalLab(true), expansionLab];
const labNames = ['Chemistry Workbench', 'Membrane Lab', 'Free-Fall Lab', 'Daylight Lab', 'Gravity Sandbox', 'Galaxy Orbit Lab', 'Expansion Lab'];
const sessions = new Map();
const panel = createLabPanel(ui);
const measures = stops.map(({factor, power}) => power + Math.log10(Number(factor)));
const distance = measures.at(-1) - measures[0];
const percent = (measure) => ((measure - measures[0]) / distance * 100) + '%';
const exponent = (power) => String(power).replace('-', '−');
let world;
let index = 0;
let displayed = 0;
let inLab = false;
let showStructure = false;
let wheelMotion = 0;
let wheelTime = 0;
let transition = null;
let motionTime = 0;
let rotation = { x: 0, y: 0 };
let pointer;
let visibleModel;

function updateView() {
  const stop = stops[index];
  document.body.dataset.domain = index < 3 ? 'matter' : index === 4 ? 'solar' : 'space';
  ui.category.textContent = stop.category;
  ui['object-name'].textContent = stop.name;
  ui.size.innerHTML = '≈ ' + stop.factor + ' × 10<sup>' + exponent(stop.power) + '</sup> m';
  ui['object-description'].textContent = stop.description;
  ui['open-lab-label'].textContent = 'Open ' + labNames[index];
  updateStructure();
  ui['ruler-fill'].style.width = percent(measures[index]);
  const traveled = Math.round((measures[index] - measures[0]) * 10) / 10;
  ui.journey.textContent = traveled + ' powers of ten traveled';
  ui.previous.disabled = index === 0;
  ui.next.disabled = index === stops.length - 1;
  document.querySelectorAll('[data-stop]').forEach((button) => {
    if (Number(button.dataset.stop) === index) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
  });
  const activeStop = ui.stops.querySelector('[aria-current="step"]');
  const strip = ui.stops.getBoundingClientRect();
  const active = activeStop.getBoundingClientRect();
  if (active.left < strip.left) ui.stops.scrollLeft += active.left - strip.left;
  if (active.right > strip.right) ui.stops.scrollLeft += active.right - strip.right;
}

function updateStructure() {
  const bridge = transition?.phase === 'structure' ? transition.bridge : undefined;
  const note = showStructure ? index : bridge;
  ui['structure-button'].hidden = inLab || !structureModels[index];
  ui['structure-button'].setAttribute('aria-pressed', String(showStructure));
  ui['structure-caption'].hidden = inLab || note === undefined;
  ui['structure-caption'].textContent = structureNotes[note] ?? '';
  ui['scene-mode'].textContent = inLab ? 'SIMULATION' : note === undefined ? '3D VIEW' : 'BUILDING BLOCKS';
  ui.viewport.setAttribute('aria-label', inLab ? labNames[index] + ' interactive scene'
    : note === undefined ? '3D model of ' + stops[index].name : 'Building blocks of ' + stops[note].name);
}

function makeSession() {
  const lab = labFactories[index]();
  lab.draw();
  const session = { lab, paused: false, elapsed: 0 };
  sessions.set(index, session);
  return session;
}

function setMode(lab) {
  if (inLab) sessions.get(index).lab.cancel?.();
  pointer = undefined;
  ui.viewport.dataset.inspect = 'false';
  inLab = lab;
  transition = null;
  stage.classList.toggle('is-lab', lab);
  ui['stage-copy'].hidden = lab;
  ui['step-controls'].hidden = lab;
  ui.lab.hidden = !lab;
  if (lab) {
    const session = sessions.get(index) ?? makeSession();
    panel.mount(session);
    swapModel(session.lab);
  } else {
    displayed = index;
    swapModel(showStructure ? structureModels[index] : makeModels[index]);
  }
  updateView();
}

function swapModel(model) {
  if (world && visibleModel) world.scene.remove(visibleModel.group);
  visibleModel = model;
  world?.scene.add(visibleModel.group);
  rotation = { x: 0, y: 0 };
}

function navigate(target) {
  const newIndex = Math.max(0, Math.min(stops.length - 1, target));
  const wasInLab = inLab;
  if (wasInLab) setMode(false);
  if (newIndex === index) return;
  index = newIndex;
  showStructure = false;
  if (reducedMotion.matches || !world || wasInLab) {
    transition = null;
    displayed = index;
    swapModel(makeModels[index]);
    updateView();
    return;
  }
  const direction = Math.sign(index - displayed) || 1;
  const bridge = Math.abs(index - displayed) === 1 ? Math.max(index, displayed) : undefined;
  transition = { start: performance.now(), direction, destination: index, bridge, phase: 'out' };
  updateView();
  ui['stage-copy'].animate([{ opacity: .4 }, { opacity: 1 }], { duration: 410, easing: 'ease-out' });
}

function advanceSession(session, time) {
  session.lab.advance(time);
  session.elapsed += time;
}

function buildNavigation() {
  stops.forEach((stop, i) => {
    const button = document.createElement('button');
    button.className = 'stop';
    button.dataset.stop = i;
    button.innerHTML = '<span class="stop-icon" data-icon="' + stop.icon + '"></span><span class="stop-name">'
      + stop.name + '</span><span class="stop-power">10<sup>' + exponent(Math.round(measures[i])) + '</sup></span>';
    ui.stops.append(button);
    const pin = document.createElement('button');
    pin.className = 'pin';
    pin.dataset.stop = i;
    pin.style.left = percent(measures[i]);
    pin.setAttribute('aria-label', 'Go to ' + stop.name);
    pin.title = stop.name;
    ui['ruler-stops'].append(pin);
  });
  for (let power = -10; power <= 27; power++) {
    if (power > measures.at(-1)) break;
    const tick = document.createElement('div');
    const major = power % 5 === 0;
    tick.className = 'tick' + (major ? ' major' : '') + (power % 10 ? ' compact-hide' : '');
    tick.style.left = percent(power);
    if (major && power <= 20) tick.innerHTML = '<span>10<sup>' + exponent(power) + '</sup> m</span>';
    ui['ruler-ticks'].append(tick);
  }
  const end = document.createElement('div');
  end.className = 'tick major';
  end.style.left = '100%';
  end.innerHTML = '<span>≈10<sup>27</sup> m</span>';
  ui['ruler-ticks'].append(end);
  document.querySelectorAll('[data-icon]').forEach(element => {
    element.innerHTML = icon(element.dataset.icon);
  });
  document.querySelectorAll('[data-stop]').forEach(button => {
    button.addEventListener('click', () => navigate(Number(button.dataset.stop)));
  });
}

buildNavigation();
try {
  world = createWorld(ui.viewport);
} catch (error) {
  console.warn('Unable to initialize the Three.js renderer.', error);
  ui['render-error'].hidden = false;
}
swapModel(makeModels[0]);
updateView();
ui.previous.addEventListener('click', () => navigate(index - 1));
ui.next.addEventListener('click', () => navigate(index + 1));
ui['open-lab'].addEventListener('click', () => {
  setMode(true);
  ui.back.focus({ preventScroll: true });
});
ui.back.addEventListener('click', () => {
  setMode(false);
  ui['open-lab'].focus({ preventScroll: true });
});
ui['structure-button'].addEventListener('click', () => {
  transition = null;
  displayed = index;
  showStructure = !showStructure;
  swapModel(showStructure ? structureModels[index] : makeModels[index]);
  updateStructure();
});
ui.pause.addEventListener('click', () => {
  const session = sessions.get(index);
  session.paused = !session.paused;
  panel.refresh();
});
ui.step.addEventListener('click', () => {
  const session = sessions.get(index);
  session.paused = true;
  advanceSession(session, 1 / 30);
  session.lab.draw();
  panel.refresh();
});
ui.reset.addEventListener('click', () => {
  const { lab } = sessions.get(index);
  pointer = undefined;
  const active = makeSession();
  swapModel(active.lab);
  lab.group.traverse(({ geometry, material, userData }) => {
    if (!userData.sharedGeometry) geometry?.dispose();
    userData.ownedTexture?.dispose();
    material?.dispose();
  });
  panel.mount(active);
});

document.addEventListener('keydown', (event) => {
  if (inLab && event.key === 'Escape') {
    ui.back.click();
    return;
  }
  if (inLab || event.altKey || event.ctrlKey || event.metaKey || /INPUT|SELECT|TEXTAREA/.test(event.target.tagName)) return;
  const direction = { ArrowDown: 1, ArrowRight: 1, PageDown: 1, ArrowUp: -1, ArrowLeft: -1, PageUp: -1 }[event.key];
  if (direction) {
    event.preventDefault();
    navigate(index + direction);
  }
});

document.querySelector('.workspace').addEventListener('wheel', (event) => {
  if (inLab || event.ctrlKey || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
  const direction = Math.sign(event.deltaY);
  if (!direction || (direction < 0 && index === 0) || (direction > 0 && index === stops.length - 1)) return;
  event.preventDefault();
  const now = performance.now();
  if (now - wheelTime > 190 || Math.sign(wheelMotion) !== direction) wheelMotion = 0;
  wheelTime = now;
  if (transition && now - transition.start < 690) return;
  wheelMotion += event.deltaY * (event.deltaMode === 1 ? 17 : event.deltaMode === 2 ? 200 : 1);
  if (Math.abs(wheelMotion) >= 27) {
    navigate(index + direction);
    wheelMotion = 0;
  }
}, { passive: false });

function pickLabPoint(event) {
  return world?.pick(visibleModel.group, event.clientX, event.clientY, visibleModel.pickTargets);
}

const atomDragType = 'application/x-scale-lab-atom';
ui.viewport.addEventListener('dragover', event => {
  if (!inLab || !visibleModel.drop || visibleModel.particleMode || visibleModel.inspecting
    || !event.dataTransfer.types.includes(atomDragType)) return;
  event.preventDefault();
  event.dataTransfer.dropEffect = 'copy';
});
ui.viewport.addEventListener('drop', event => {
  if (!inLab || !visibleModel.drop || !event.dataTransfer.types.includes(atomDragType)) return;
  event.preventDefault();
  const point = pickLabPoint(event);
  if (!point) return;
  visibleModel.drop(event.dataTransfer.getData(atomDragType), point);
  visibleModel.draw();
  panel.refresh();
});

ui.viewport.addEventListener('pointerdown', (event) => {
  if (!event.isPrimary || event.button !== 0) return;
  pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, startX: event.clientX, startY: event.clientY };
  if (inLab && !visibleModel.inspecting) {
    pointer.origin = pickLabPoint(event);
    if (pointer.origin) visibleModel.begin?.(pointer.origin);
  }
  ui.viewport.setPointerCapture(event.pointerId);
});
ui.viewport.addEventListener('pointermove', (event) => {
  if (pointer?.id !== event.pointerId) return;
  if (inLab && !visibleModel.inspecting) {
    if (pointer.origin && Math.hypot(event.clientX - pointer.startX, event.clientY - pointer.startY) > 5) {
      const end = pickLabPoint(event);
      if (end) visibleModel.preview?.(pointer.origin, end);
    }
    return;
  }
  rotation.y += (event.clientX - pointer.x) * .009;
  if (inLab) rotation.y = Math.max(-.8, Math.min(.8, rotation.y));
  if (event.pointerType !== 'touch' || inLab) {
    const limit = inLab ? .65 : 1;
    rotation.x = Math.max(-limit, Math.min(limit, rotation.x + (event.clientY - pointer.y) * .008));
  }
  pointer.x = event.clientX;
  pointer.y = event.clientY;
});
ui.viewport.addEventListener('pointerup', (event) => {
  if (pointer?.id !== event.pointerId) return;
  const dx = event.clientX - pointer.startX;
  const dy = event.clientY - pointer.startY;
  if (inLab && pointer.origin) {
    const end = pickLabPoint(event);
    if (end) {
      visibleModel.gesture({ start: pointer.origin, end, drag: Math.hypot(dx, dy) > 6 });
      visibleModel.draw();
      panel.refresh();
    }
  } else if (event.pointerType === 'touch' && !inLab && Math.abs(dy) > Math.max(42, Math.abs(dx))) {
    navigate(index - Math.sign(dy));
  }
  pointer = undefined;
});
ui.viewport.addEventListener('lostpointercapture', () => {
  if (pointer && inLab) visibleModel.cancel?.();
  pointer = undefined;
});

let lastFrame = performance.now();
function animate(now) {
  const delta = Math.min((now - lastFrame) / 1000, .05);
  lastFrame = now;
  if (!reducedMotion.matches) motionTime += delta;
  let zoom = 1;
  if (transition) {
    const active = transition;
    const progress = Math.max(0, Math.min(1, (now - active.start) / (active.bridge ? 1020 : 590)));
    const outEnd = active.bridge ? .23 : .43;
    const bridgeEnd = active.bridge ? .73 : outEnd;
    if (progress < outEnd) {
      const phase = progress / outEnd;
      zoom = 1 - active.direction * .48 * phase ** 2;
      ui.viewport.style.opacity = 1 - phase ** 3;
    } else if (progress < bridgeEnd) {
      if (active.phase !== 'structure') {
        active.phase = 'structure';
        swapModel(structureModels[active.bridge]);
        updateStructure();
      }
      const phase = (progress - outEnd) / (bridgeEnd - outEnd);
      zoom = 1 + active.direction * (.25 - phase * .52);
      ui.viewport.style.opacity = Math.min(1, phase * 5, (1 - phase) * 5);
    } else {
      if (active.phase !== 'destination') {
        active.phase = 'destination';
        displayed = active.destination;
        swapModel(makeModels[displayed]);
        updateStructure();
      }
      const phase = 1 - (progress - bridgeEnd) / (1 - bridgeEnd);
      zoom = 1 + active.direction * .29 * phase ** 2;
      ui.viewport.style.opacity = 1 - phase ** 2;
    }
    if (progress === 1) transition = null;
  } else {
    ui.viewport.style.opacity = 1;
  }
  if (inLab) {
    const session = sessions.get(index);
    if (!session.paused) advanceSession(session, delta);
    session.lab.draw();
    panel.tick(now);
  } else {
    visibleModel.update?.(motionTime);
  }
  if (world) {
    const workbench = inLab && Boolean(visibleModel.setParticleMode);
    const viewRotation = workbench && visibleModel.particleMode ? { x: 0, y: 0 } : rotation;
    visibleModel.group.rotation.set(viewRotation.x, viewRotation.y + (inLab ? 0 : Math.sin(motionTime * .35) * .20), 0);
    world.frame(visibleModel.group, zoom, inLab, narrow.matches, workbench, index, motionTime);
    world.render();
  }
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
