import { GridHelper } from './vendor/three.module.min.js';
import { Group, clamp, dot, halo, label, segment } from './lab-kit.js';
import { atomLab } from './matter-labs.js';
import { atomLimit, availableSlots, bondBetween, bySymbol, connectedBonds, examples, recognizedMolecules } from './chemistry-model.js';

const limitX = 2.45;
const limitY = 1.87;
const bondNames = ['Remove', 'Single', 'Double', 'Triple'];

function atomName(atom) {
  return atom.symbol + ' #' + atom.id;
}

function removeVisual(object) {
  object.parent.remove(object);
  if (!object.userData.sharedGeometry) object.geometry?.dispose();
  object.userData.ownedTexture?.dispose();
  object.material?.dispose();
}

export function chemistryLab() {
  const group = new Group();
  const bench = new Group();
  const particle = atomLab();
  const grid = new GridHelper(5.4, 12, 0x589481, 0x376a61);
  grid.rotation.x = Math.PI / 2;
  grid.position.z = -.24;
  grid.material.transparent = true;
  grid.material.opacity = .23;
  bench.add(grid);
  group.add(bench, particle.group);
  particle.group.visible = false;

  let atoms = [];
  let bonds = [];
  const history = [];
  let nextId = 1;
  let selected;
  let armed = false;
  let symbol = 'H';
  let order = 1;
  let highlighted = [];
  let feedback = '';
  let guide;
  let inspecting = false;
  let particleMode = false;
  let preview;
  let dirty = true;
  const atomViews = new Map();
  const bondViews = [];

  const find = id => atoms.find(atom => atom.id === id);
  function remember() {
    history.push({ atoms: atoms.map(atom => ({ ...atom })), bonds: bonds.map(bond => ({ ...bond })), selected });
    if (history.length > 100) history.shift();
  }
  function report(message, ids = []) {
    feedback = message;
    highlighted = ids;
    dirty = true;
  }

  function guideMove() {
    if (!guide) return;
    const { example, ids } = guide;
    for (let index = 0; index < example.atoms.length; index++) {
      if (!find(ids[index])) return { index, symbol: example.atoms[index], done: index };
    }
    for (const [index, [first, second, expected]] of example.bonds.entries()) {
      const pair = [ids[first], ids[second]];
      if (bondBetween(bonds, ...pair)?.order !== expected) {
        return { pair, order: expected, done: example.atoms.length + index };
      }
    }
    return { complete: true };
  }

  function freeSpot() {
    const columns = [0, -.72, .72, -1.44, 1.44, -2.16, 2.16];
    for (const y of [0, .90, -.90, 1.65, -1.65]) {
      for (const x of columns) {
        if (atoms.every(atom => Math.hypot(atom.x - x, atom.y - y) > .56)) return { x, y };
      }
    }
    return { x: 0, y: 0 };
  }

  function addAtom(at = freeSpot(), element = symbol) {
    if (atoms.length >= atomLimit) {
      report('The bench holds up to ' + atomLimit + ' atoms. Remove one to make space.');
      return;
    }
    const move = guideMove();
    remember();
    const atom = { id: nextId++, symbol: element, charge: 0,
      x: clamp(at.x, -limitX, limitX), y: clamp(at.y, -limitY, limitY) };
    atoms.push(atom);
    selected = atom.id;
    armed = false;
    if (move?.symbol === element) guide.ids[move.index] = atom.id;
    report('Placed ' + atomName(atom) + '.');
  }

  function selectAtom(id) {
    selected = id;
    armed = Boolean(id);
    report(id ? 'Selected ' + atomName(find(id)) + '.' : '');
  }

  function connect(id) {
    const first = find(selected);
    const second = find(id);
    if (!first || first === second) {
      selectAtom(id);
      return;
    }
    const existing = bondBetween(bonds, first.id, second.id);
    const pair = [first.id, second.id];
    if (order === 0) {
      if (existing) {
        remember();
        bonds = bonds.filter(bond => bond !== existing);
        report('Removed bond between ' + atomName(first) + ' and ' + atomName(second) + '.');
      } else {
        report('These atoms have no bond to remove.', pair);
      }
      return;
    }
    if (existing?.order === order) {
      report('A ' + bondNames[order].toLowerCase() + ' bond already joins these atoms.');
      return;
    }
    const unsupported = [first, second].find(atom => !bySymbol.get(atom.symbol).slots);
    if (unsupported) {
      report(bySymbol.get(unsupported.symbol).name + ' is available to place, but bonding is modeled for H, C, N, and O.', pair);
      return;
    }
    const full = [first, second].find(atom => availableSlots(atom, bonds) + (existing?.order ?? 0) < order);
    if (full) {
      const slots = availableSlots(full, bonds) + (existing?.order ?? 0);
      report(atomName(full) + ' has ' + slots + ' slot' + (slots === 1 ? '' : 's') + ' available for this pair. Choose a lower bond order or free a slot.', pair);
      return;
    }
    remember();
    if (existing) existing.order = order;
    else bonds.push({ first: first.id, second: second.id, order });
    report(bondNames[order] + ' bond between ' + atomName(first) + ' and ' + atomName(second) + '.');
  }

  function atomPosition(atom) {
    return preview?.id === atom.id ? preview : atom;
  }

  function draw() {
    if (particleMode) {
      particle.draw();
      return;
    }
    if (!dirty) return;
    dirty = false;
    const move = guideMove();
    for (const [id, view] of atomViews) {
      if (find(id)) continue;
      removeVisual(view.sphere);
      removeVisual(view.caption);
      removeVisual(view.glow);
      atomViews.delete(id);
    }
    for (const atom of atoms) {
      const element = bySymbol.get(atom.symbol);
      if (!atomViews.has(atom.id)) {
        const sphere = dot(bench, element.color ?? 0x9faeaf, element.radius ?? .24);
        sphere.userData.atomId = atom.id;
        const caption = label(bench, atomName(atom), 0, 0, '#f1fff8');
        caption.scale.multiplyScalar(1.18);
        const glow = halo(bench, element.color ?? 0x9faeaf, (element.radius ?? .24) * 5, .51);
        atomViews.set(atom.id, { sphere, caption, glow });
      }
      const { sphere, caption, glow } = atomViews.get(atom.id);
      const { x, y } = atomPosition(atom);
      sphere.position.set(x, y, 0);
      caption.position.set(x, y - .39, .33);
      glow.position.set(x, y, -.16);
      const needsAttention = highlighted.includes(atom.id);
      const guided = move?.pair?.includes(atom.id);
      sphere.material.emissive.setHex(needsAttention ? 0xffa348 : guided ? 0x52ffb6 : selected === atom.id ? 0x6cbaff : element.color ?? 0x9faeaf);
      sphere.material.emissiveIntensity = needsAttention ? 1.12 : guided || selected === atom.id ? .77 : .55;
      glow.material.color.copy(sphere.material.emissive);
      glow.material.opacity = needsAttention ? .88 : guided || selected === atom.id ? .65 : .43;
      sphere.scale.setScalar((element.radius ?? .24) * (needsAttention || guided || selected === atom.id ? 1.14 : 1));
    }

    let index = 0;
    for (const bond of bonds) {
      const a = atomPosition(find(bond.first));
      const b = atomPosition(find(bond.second));
      const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      for (let line = 0; line < bond.order; line++) {
        const offset = (line - (bond.order - 1) / 2) * .085;
        const x = -(b.y - a.y) / length * offset;
        const y = (b.x - a.x) / length * offset;
        bondViews[index] ??= segment(bench, 0xc7eddc, .9);
        bondViews[index++].draw([[a.x + x, a.y + y, .02], [b.x + x, b.y + y, .02]]);
      }
    }
    for (; index < bondViews.length; index++) bondViews[index].draw([]);
  }

  const lab = {
    group, name: 'Chemistry Workbench',
    hint: 'Drag an element onto the bench, or pick one and tap to place it. Select two atoms to bond them.',
    simplification: 'Bond slots and geometry are schematic. You choose the arrangement of the atoms.',
    particleNote: particle.simplification,
    get controls() { return particleMode ? particle.controls : []; },
    get particleMode() { return particleMode; },
    get inspecting() { return inspecting && !particleMode; },
    get pickTargets() { return particleMode ? undefined : [...atomViews.values()].map(view => view.sphere); },
    setParticleMode(value) {
      particleMode = value;
      bench.visible = !value;
      particle.group.visible = value;
      dirty = true;
      lab.cancel();
    },
    advance(dt) { if (particleMode) particle.advance(dt); },
    draw,
    cancel() { preview = undefined; dirty = true; },
    preview(start, end) {
      const atom = find(start.atomId);
      if (particleMode || !atom) return;
      preview = { id: atom.id, x: clamp(end.x + atom.x - start.x, -limitX, limitX),
        y: clamp(end.y + atom.y - start.y, -limitY, limitY) };
      dirty = true;
    },
    gesture({ start, end, drag }) {
      if (particleMode) return particle.gesture({ end });
      if (inspecting) return;
      const atom = find(start.atomId);
      if (atom) {
        if (drag) {
          lab.preview(start, end);
          remember();
          atom.x = preview.x;
          atom.y = preview.y;
          selected = atom.id;
          armed = false;
          report('Moved ' + atomName(atom) + '.');
        } else {
          if (armed) connect(atom.id);
          else selectAtom(atom.id);
        }
      } else {
        addAtom(end);
      }
      lab.cancel();
    },
    drop(element, point) {
      if (particleMode || inspecting || !bySymbol.has(element)) return;
      lab.choose(element);
      addAtom(point, element);
    },
    choose(element) { symbol = element; report('Picked ' + bySymbol.get(element).name + '. Tap the bench or use Add atom.'); },
    addAtom: () => addAtom(),
    selectAtom,
    connect,
    setOrder(value) { order = Number(value); report('Bond action set to ' + bondNames[order].toLowerCase() + '.'); },
    toggleInspect() {
      inspecting = !inspecting;
      report(inspecting ? 'Drag the bench to rotate the view.' : 'Build mode is active.');
    },
    undo() {
      const previous = history.pop();
      if (!previous) return;
      ({ atoms, bonds, selected } = previous);
      armed = false;
      report('Undid the last workspace change.');
    },
    remove() {
      if (!find(selected)) return;
      remember();
      atoms = atoms.filter(atom => atom.id !== selected);
      bonds = bonds.filter(bond => bond.first !== selected && bond.second !== selected);
      selected = undefined;
      report('Removed the selected atom and its bonds.');
    },
    clear() {
      if (!atoms.length) return;
      remember();
      atoms = [];
      bonds = [];
      selected = undefined;
      report('Workspace cleared. Undo can restore your build.');
    },
    startGuide(index) {
      guide = { example: examples[index], ids: [] };
      report('Started the ' + guide.example.name.toLowerCase() + ' example.');
    },
    endGuide() {
      guide = undefined;
      report('Guide closed. Your build is still here.');
    },
    hintForBuild() {
      const active = find(selected);
      const open = atoms.filter(atom => availableSlots(atom, bonds) > 0);
      const first = active && open.includes(active) ? active : open[0];
      const partner = first && open.find(atom => atom !== first && !bondBetween(bonds, first.id, atom.id));
      if (first && partner) {
        report('Try a single bond between ' + atomName(first) + ' and ' + atomName(partner) + '.', [first.id, partner.id]);
      } else if (first) {
        report(atomName(first) + ' has an open slot. Try adding hydrogen and making a single bond.', [first.id]);
      } else if (atoms.length) {
        report('Try removing a bond to reopen a slot, or place another atom.', active ? [active.id] : []);
      } else {
        report('Place two hydrogen atoms, then try connecting them with a single bond.');
      }
    },
    state() {
      const atom = find(selected);
      const move = guideMove();
      return {
        atoms, atom, symbol, order, feedback, inspecting, undoable: history.length > 0,
        connections: atom ? connectedBonds(bonds, atom.id).map(bond => {
          const other = find(bond.first === atom.id ? bond.second : bond.first);
          return atomName(other) + ' (' + bondNames[bond.order].toLowerCase() + ')';
        }) : [],
        available: atom && bySymbol.get(atom.symbol).slots ? availableSlots(atom, bonds) : undefined,
        molecules: recognizedMolecules(atoms, bonds),
        guide: guide && { name: guide.example.name, move, total: guide.example.atoms.length + guide.example.bonds.length },
      };
    },
    metrics() { return particleMode ? particle.metrics() : []; },
  };
  return lab;
}

