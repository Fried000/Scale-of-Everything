import { Group, button, choice, clamp, dot, dots, fixed, halo, label, range, segment, tau, toggle } from './lab-kit.js';

export function cellLab() {
  const group = new Group();
  const colors = [0x85efc5, 0xf9bb77];
  const particles = [];
  const visibleParticles = colors.map(color => dots(group, 100, color, .081));
  const allowed = [true, false];
  const history = [];
  let kind = 0;
  let side = 0;
  let sampleClock = 0;
  const width = 2.45;
  const height = 1.45;
  const outline = segment(group, 0x88bdab, .66, 5);
  outline.draw([[-width,-height],[-width,height],[width,height],[width,-height],[-width,-height]]);
  for (let i = 0; i < 15; i++) {
    const bead = dot(group, 0x5e9c92, .057);
    bead.position.set(0, (i - 7) * height / 7, .07);
  }
  label(group, 'LEFT', -1.25, -1.73);
  label(group, 'RIGHT', 1.25, -1.73);

  function add(which, x, y) {
    if (particles.length >= 100) return;
    const angle = Math.random() * tau;
    particles.push({ kind: which, x, y, vx: Math.cos(angle) * 1.4, vy: Math.sin(angle) * 1.4 });
  }
  function batch(which, chamber, count) {
    for (let i = 0; i < count; i++) {
      add(which, (chamber ? 1 : -1) * (.12 + Math.random() * (width - .24)), (Math.random() * 2 - 1) * (height - .1));
    }
  }
  const counts = () => {
    const left = particles.reduce((sum, p) => sum + Number(p.x < 0), 0);
    return [left, particles.length - left];
  };
  batch(0, 0, 26);
  batch(1, 1, 10);
  history.push(counts());
  return {
    group, name: 'Membrane Lab', hint: 'Tap either chamber to place the selected particle.',
    simplification: 'A flat box models diffusion. Both chambers have equal area, and the membrane treats each species as fully open or closed.',
    controls: [
      choice('Particle type', () => [[0, 'Mint'], [1, 'Amber']], () => kind, v => { kind = Number(v); }),
      choice('Chamber', () => [[0, 'Left'], [1, 'Right']], () => side, v => { side = Number(v); }),
      toggle('Mint can pass', () => allowed[0], v => { allowed[0] = v; }),
      toggle('Amber can pass', () => allowed[1], v => { allowed[1] = v; }),
      button('Add 6 particles', () => batch(kind, side, 6)),
    ],
    gesture({ end }) {
      if (Math.abs(end.x) > width || Math.abs(end.y) > height) return;
      side = Number(end.x >= 0);
      add(kind, end.x || .01, end.y);
    },
    advance(dt) {
      for (const p of particles) {
        const turn = (Math.random() - .5) * 3.4 * Math.sqrt(dt);
        const vx = p.vx * Math.cos(turn) - p.vy * Math.sin(turn);
        p.vy = p.vx * Math.sin(turn) + p.vy * Math.cos(turn);
        p.vx = vx;
        const oldX = p.x;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (!allowed[p.kind] && Math.sign(oldX) !== Math.sign(p.x)) {
          p.x *= -1;
          p.vx *= -1;
        }
        if (Math.abs(p.x) > width) { p.x = Math.sign(p.x) * width; p.vx *= -1; }
        if (Math.abs(p.y) > height) { p.y = Math.sign(p.y) * height; p.vy *= -1; }
      }
      sampleClock += dt;
      if (sampleClock >= .16) {
        history.push(counts());
        if (history.length > 90) history.shift();
        sampleClock = 0;
      }
    },
    draw() {
      const totals = [0, 0];
      for (const p of particles) {
        const mesh = visibleParticles[p.kind][totals[p.kind]++];
        mesh.position.set(p.x, p.y, .09);
      }
      visibleParticles.forEach((list, kind) => list.forEach((mesh, i) => { mesh.visible = i < totals[kind]; }));
    },
    metrics() {
      return counts().map((count, i) => [(i ? 'Right' : 'Left') + ' concentration', fixed(count / 6) + ' / area unit']);
    },
    graph: () => ({ name: 'Concentration over time', series: ['Left', 'Right'], data: history, max: 100 }),
  };
}

export function daylightHours(latitude, declination) {
  return 24 / Math.PI * Math.acos(clamp(-Math.tan(latitude) * Math.tan(declination), -1, 1));
}

export function fallStep(fall, dt) {
  if (fall.done) return;
  const acceleration = 9.81 - fall.drag * fall.speed ** 2;
  const nextSpeed = Math.max(0, fall.speed + acceleration * dt);
  const distance = (fall.speed + nextSpeed) * dt / 2;
  if (distance >= fall.remaining) {
    const portion = fall.remaining / distance;
    fall.speed += (nextSpeed - fall.speed) * portion;
    fall.time += dt * portion;
    fall.remaining = 0;
    fall.done = true;
    return;
  }
  fall.remaining -= distance;
  fall.speed = nextSpeed;
  fall.time += dt;
}

export function humanLab() {
  const group = new Group();
  const colors = [0x8deec0, 0xf8aa78];
  const runs = [{ height: 14, drag: .02 }, { height: 14, drag: .15 }];
  const ground = -1.56;
  const scale = .104;
  const lanes = [-1.17, 1.17];
  const bodies = colors.map(color => dot(group, color, .19));
  const shadows = colors.map(color => halo(group, color, 1, .40));
  let previewHeight;
  const dropHeight = (y) => clamp(Math.round((y - ground) / scale * 2) / 2, 1, 30);
  segment(group, 0x91bdac, .64).draw([[-2.52, ground - .20], [2.52, ground - .20]]);
  lanes.forEach((x, i) => {
    segment(group, colors[i], .33).draw([[x, ground], [x, ground + 30 * scale]]);
    for (let h = 0; h <= 30; h += 5) {
      segment(group, colors[i], .40).draw([[x - .14, ground + h * scale], [x + .14, ground + h * scale]]);
    }
    label(group, i ? 'RUN B' : 'RUN A', x, -2.05, i ? '#f8c199' : '#a8ebcb');
    shadows[i].position.set(x, ground - .14, -.2);
  });
  function drop(run) {
    Object.assign(run, { remaining: run.height, speed: 0, time: 0, done: false });
  }
  runs.forEach(drop);
  const controls = runs.flatMap((run, i) => {
    const suffix = i ? ' B' : ' A';
    return [
      range('Height' + suffix, 1, 30, .5, () => run.height, v => { run.height = v; drop(run); }, v => v + ' m'),
      range('Air resistance' + suffix, 0, .4, .01, () => run.drag, v => { run.drag = v; drop(run); }, v => fixed(v, 2) + ' m⁻¹'),
    ];
  });
  return {
    group, controls: [...controls, button('Drop both', () => runs.forEach(drop))], name: 'Free-Fall Lab',
    hint: 'Drag or click either lane to set its release height and drop.',
    simplification: 'Constant Earth gravity and quadratic drag. The balls start at rest, and wind, spin, and bouncing are omitted.',
    preview(start, end) { previewHeight = { lane: Number(start.x >= 0), height: dropHeight(end.y) }; },
    cancel() { previewHeight = undefined; },
    gesture({ start, end }) {
      const run = runs[Number(start.x >= 0)];
      previewHeight = undefined;
      run.height = dropHeight(end.y);
      drop(run);
    },
    advance(dt) {
      let remaining = dt;
      while (remaining > 0) {
        const step = Math.min(remaining, 1 / 120);
        runs.forEach(run => fallStep(run, step));
        remaining -= step;
      }
    },
    draw() {
      bodies.forEach((body, i) => {
        const height = previewHeight?.lane === i ? previewHeight.height : runs[i].remaining;
        body.position.set(lanes[i], ground + height * scale, .18);
      });
    },
    metrics() {
      return runs.map((run, i) => [
        (i ? 'Run B' : 'Run A') + (run.done ? ' · impact' : ' · falling'),
        fixed(run.time, 2) + ' s  /  ' + fixed(run.speed, 2) + ' m/s',
      ]);
    },
  };
}
