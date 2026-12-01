const colors = { H: '#50f6fc', C: '#4afdc3', N: '#a99bff', O: '#ff70d5',
  S: '#ffdb79', P: '#ffa46e', F: '#92f971', Cl: '#92f971', Br: '#ff9d83', I: '#c7a2ff' };
const electron = '#c1ff5c';
const duration = 920;
const progress = (time, start, length) => Math.max(0, Math.min(1, (time - start) / length));
const ease = value => 1 - (1 - value) ** 3;

function ring(context, x, y, radius, color, width) {
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.strokeStyle = color;
  context.lineWidth = width;
  context.stroke();
}

function electronDot(context, x, y, radius) {
  context.shadowColor = electron;
  context.shadowBlur = radius * 3;
  context.fillStyle = electron;
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.fill();
  context.shadowBlur = 0;
}

function drawBond(context, a, b, radius, order, reveal) {
  if (reveal <= 0) return;
  const distance = Math.hypot(b.x - a.x, b.y - a.y);
  if (distance < 1) return;
  const dx = (b.x - a.x) / distance;
  const dy = (b.y - a.y) / distance;
  const inset = Math.min(radius * 1.08, distance * .45);
  const length = (distance - inset * 2) * reveal;
  context.strokeStyle = '#b8faff';
  context.shadowColor = '#21efff';
  context.shadowBlur = Math.min(14, radius * .6);
  context.lineCap = 'round';
  context.lineWidth = Math.max(1.2, radius * .066);
  if (order < 1 || order > 4) {
    context.setLineDash([3, 4]);
    order = 1;
  }
  for (let i = 0; i < order; i++) {
    const separation = (i - (order - 1) / 2) * radius * .24;
    const x = a.x + dx * inset - dy * separation;
    const y = a.y + dy * inset + dx * separation;
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(x + dx * length, y + dy * length);
    context.stroke();
  }
  context.setLineDash([]);
  context.shadowBlur = 0;
}

function drawAtom(context, atom, radius, reveal, electronReveal) {
  if (reveal <= 0) return;
  const { x, y, symbol, dots, charge } = atom;
  const tint = colors[symbol] ?? '#b7d3ef';
  context.save();
  context.globalAlpha = reveal;
  context.translate(x, y);
  context.scale(.76 + .24 * reveal, .76 + .24 * reveal);

  const glow = context.createRadialGradient(0, 0, radius * .38, 0, 0, radius * 2);
  glow.addColorStop(0, tint + '35');
  glow.addColorStop(.47, tint + '16');
  glow.addColorStop(1, tint + '00');
  context.fillStyle = glow;
  context.fillRect(-radius * 2, -radius * 2, radius * 4, radius * 4);
  context.fillStyle = '#08121e';
  context.beginPath();
  context.arc(0, 0, radius, 0, Math.PI * 2);
  context.fill();
  ring(context, 0, 0, radius * 1.22, tint + '27', 1);
  ring(context, 0, 0, radius, tint + 'ab', 1.5);
  context.fillStyle = '#f5feff';
  context.shadowColor = tint;
  context.shadowBlur = radius * .55;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.font = '650 ' + radius * (symbol.length > 1 ? .86 : 1.16) + 'px "Segoe UI", system-ui, sans-serif';
  context.fillText(symbol, 0, radius * .014);
  context.shadowBlur = 0;
  if (charge) {
    context.font = '650 ' + Math.max(8, radius * .52) + 'px "Segoe UI", system-ui, sans-serif';
    context.fillText((Math.abs(charge) > 1 ? Math.abs(charge) : '') + (charge > 0 ? '+' : '−'),
      radius * .93, -radius * .84);
  }

  context.globalAlpha *= electronReveal;
  for (const { angle, count } of dots) {
    const x = Math.cos(angle), y = Math.sin(angle);
    const distance = radius * 1.60;
    const spacing = count === 2 ? radius * .16 : 0;
    electronDot(context, x * distance - y * spacing, y * distance + x * spacing, radius * .093);
    if (count === 2) electronDot(context, x * distance + y * spacing, y * distance - x * spacing, radius * .093);
  }
  context.restore();
}

const reactionDuration = 3100;

function sceneUnit(atoms, width, height, padding) {
  const reachX = Math.max(1, ...atoms.map(atom => Math.abs(atom.x))) + padding;
  const reachY = Math.max(1, ...atoms.map(atom => Math.abs(atom.y))) + padding;
  return Math.min(width / (reachX * 2.15), height / (reachY * 2.15), 137);
}

const contactTime = 820;

function energyBurst(context, x, y, span, time) {
  const age = progress(time, contactTime, 740);
  if (age <= 0 || age >= 1) return;
  const reach = span * (.12 + .78 * ease(age));
  const opacity = (1 - age) ** 2;
  const glow = context.createRadialGradient(x, y, 0, x, y, reach);
  glow.addColorStop(0, 'rgba(255,239,181,' + (.68 * opacity) + ')');
  glow.addColorStop(.35, 'rgba(255,158,66,' + (.30 * opacity) + ')');
  glow.addColorStop(1, '#ff9e4200');
  context.fillStyle = glow;
  context.fillRect(x - reach, y - reach, reach * 2, reach * 2);
  ring(context, x, y, reach, 'rgba(164,238,255,' + (.64 * opacity) + ')', 2);
  ring(context, x, y, reach * .67, 'rgba(255,203,132,' + (.48 * opacity) + ')', 1.3);
  context.lineCap = 'round';
  for (let i = 0; i < 34; i++) {
    const angle = i * 2.399963;
    const distance = reach * (.40 + i % 9 * .075);
    const dx = Math.cos(angle), dy = Math.sin(angle);
    const tail = distance * (.78 + i % 3 * .034);
    context.beginPath();
    context.moveTo(x + dx * tail, y + dy * tail);
    context.lineTo(x + dx * distance, y + dy * distance);
    context.strokeStyle = 'rgba(' + (i % 3 ? '255,187,98' : '153,231,255') + ',' + opacity + ')';
    context.lineWidth = 1.1 + i % 4 * .52;
    context.stroke();
  }
}

function drawFlame(context, x, y, span, time) {
  const life = progress(time, 880, 1840);
  if (life <= 0 || life >= 1) return;
  const strength = Math.sin(Math.PI * life) ** .7;
  context.save();
  for (let i = 0; i < 5; i++) {
    const angle = time * .007 + i * 2.13;
    const rise = span * (.47 + .12 * Math.sin(angle)) * strength;
    const base = x + (i - 2) * span * .20;
    const sway = Math.cos(angle) * span * .12;
    const spread = span * .25 * strength;
    const color = context.createLinearGradient(0, y - rise, 0, y + rise * .26);
    color.addColorStop(0, '#ff542000');
    color.addColorStop(.44, 'rgba(255,105,35,' + (.72 * strength) + ')');
    color.addColorStop(.80, 'rgba(255,194,73,' + (.84 * strength) + ')');
    color.addColorStop(1, '#ffb94e00');
    context.fillStyle = color;
    context.shadowColor = 'rgba(255,119,31,.48)';
    context.shadowBlur = span * .12;
    context.beginPath();
    context.moveTo(base - spread, y);
    context.bezierCurveTo(base - spread * 1.1, y - rise * .45, base + sway, y - rise * .67, base + sway, y - rise);
    context.bezierCurveTo(base + sway + spread * .36, y - rise * .58, base + spread * 1.2, y - rise * .36, base + spread, y);
    context.quadraticCurveTo(base, y + rise * .35, base - spread, y);
    context.fill();
  }
  context.restore();
}

function risingBubbles(context, x, y, span, time, rapid = false) {
  const count = rapid ? 28 : 14;
  for (let i = 0; i < count; i++) {
    const age = progress(time, (rapid ? contactTime : 1490) + i * (rapid ? 35 : 76), rapid ? 1140 : 1240);
    if (age <= 0 || age >= 1) continue;
    const spread = Math.sin(i * 2.399963) * span * (.16 + .39 * age);
    const bx = x + spread + Math.sin(age * 7 + i) * span * .06;
    const by = y - (rapid ? 1.20 : .86) * span * ease(age);
    const size = Math.max(2, span * (.022 + (i % 6) * .008) * (.75 + age * .6));
    const alpha = .86 * Math.sin(Math.PI * age) ** .56;
    context.beginPath();
    context.arc(bx, by, size, 0, Math.PI * 2);
    context.fillStyle = 'rgba(64,199,235,' + (alpha * .14) + ')';
    context.fill();
    ring(context, bx, by, size, 'rgba(127,229,255,' + alpha + ')', 1.35);
  }
}

function drawSilverGrowth(context, x, y, span, time) {
  const growth = ease(progress(time, 1080, 1700));
  if (!growth) return;
  context.save();
  context.translate(x, y);
  context.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const angle = Math.PI * (1.02 + i * .137);
    const dx = Math.cos(angle), dy = Math.sin(angle);
    const length = span * (.64 + .28 * Math.sin(i * 2.4 + 1)) * growth;
    context.strokeStyle = '#b9dcffad';
    context.lineWidth = 1.6;
    context.shadowColor = '#89bfff';
    context.shadowBlur = 9;
    context.beginPath();
    context.moveTo(0, 0);
    context.lineTo(dx * length, dy * length);
    context.stroke();
    for (let j = 1; j <= 5; j++) {
      const fraction = .12 + j * .13;
      const reach = span * .19 * Math.max(0, (growth - fraction) / (1 - fraction));
      const bx = dx * length * fraction, by = dy * length * fraction;
      context.lineWidth = .9;
      context.beginPath();
      context.moveTo(bx + Math.cos(angle - .9) * reach, by + Math.sin(angle - .9) * reach);
      context.lineTo(bx, by);
      context.lineTo(bx + Math.cos(angle + .85) * reach, by + Math.sin(angle + .85) * reach);
      context.stroke();
    }
  }
  context.restore();
}

function showEffect(context, diagram, width, height, unit, time) {
  const span = Math.min(width, height) * .38;
  const x = width / 2, y = height / 2;
  if (diagram.effect === 'burst') {
    energyBurst(context, x, y, span, time);
    risingBubbles(context, x, y, span, time, true);
  } else if (diagram.effect === 'fire') {
    drawFlame(context, x, y + span * .23, span, time);
  } else if (diagram.effect === 'silver-growth') {
    drawSilverGrowth(context, x, y - height * .20, span, time);
  } else if (diagram.effect === 'gas') {
    const gases = diagram.productLabels.filter(label => ['H₂', 'O₂', 'CO₂'].includes(label.text));
    const sources = gases.length ? gases : [{ x: 0, y: 0 }];
    for (const source of sources) risingBubbles(context, x + source.x * unit, y + (source.y - .79) * unit, span, time);
  } else if (diagram.effect === 'precipitate') {
    for (let i = 0; i < 10; i++) {
      const age = progress(time, 1760 + i * 46, 1040);
      if (age <= 0 || age >= 1) continue;
      ring(context, x + Math.sin(i * 2.4) * span, y + age * span * .7, 2 + i % 4,
        'rgba(224,206,255,' + (.65 * Math.sin(age * Math.PI)) + ')', 1);
    }
  }
}

function drawReaction(context, diagram, width, height, time) {
  const burst = diagram.effect === 'burst';
  const approach = burst ? ease(progress(time, 270, contactTime - 270)) : 0;
  const moving = ease(progress(time, burst ? contactTime : 740, 1320));
  const before = sceneUnit([...diagram.atoms, ...diagram.reactantLabels], width, height, .64);
  const after = sceneUnit([...diagram.products, ...diagram.productLabels], width, height, .64);
  const unit = before + (after - before) * moving;
  const radius = Math.min(31, unit * (diagram.reactantLabels.some(label => label.schematic) ||
    diagram.productLabels.some(label => label.schematic) ? .125 : .21));
  showEffect(context, diagram, width, height, unit, time);
  const positions = diagram.atoms.map((atom, i) => {
    const target = diagram.products[i];
    const startX = atom.x * (1 - .79 * approach);
    return { ...atom, charge: moving > .63 ? target.charge : atom.charge, x: width / 2 + (startX + (target.x - startX) * moving) * unit,
      y: height / 2 + (atom.y + (target.y - atom.y) * moving) * unit };
  });
  context.globalAlpha = 1 - progress(time, burst ? contactTime : 370, burst ? 325 : 530);
  for (const [a, b, order] of diagram.bonds) drawBond(context, positions[a], positions[b], radius, order, 1);
  context.globalAlpha = 1;
  for (const [a, b, order] of diagram.newBonds) {
    drawBond(context, positions[a], positions[b], radius, order, ease(progress(time, 2030, 670)));
  }
  positions.forEach(atom => drawAtom(context, atom, radius, 1, 0));
  const labelReveal = 1 - progress(time, burst ? 275 : 430, burst ? 240 : 340) + progress(time, 2090, 320);
  context.globalAlpha = labelReveal;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.font = '550 ' + Math.max(10, Math.min(15, unit * .22)) + 'px "Segoe UI", sans-serif';
  for (const label of time < 1500 ? diagram.reactantLabels : diagram.productLabels) {
    context.fillStyle = label.schematic ? '#abbad5' : '#d5eefe';
    context.fillText(label.text, width / 2 + label.x * unit, height / 2 + label.y * unit);
  }
  context.globalAlpha = 1;
  if (burst && time >= 470 && time < contactTime) return 'Sodium meets water';
  if (burst && time >= contactTime && time < 2120) return 'Rapid burst · hydrogen released';
  if (diagram.effect === 'fire' && time >= 950 && time < 2120) return 'Combustion · heat and light';
  if (diagram.effect === 'gas' && time >= 1490 && time < 2120) return 'Gas bubbles rise';
  if (diagram.effect === 'precipitate' && time >= 1760 && time < 2500) return 'Solid particles appear';
  if (diagram.effect === 'silver-growth' && time >= 1250 && time < 2600) return 'Silver begins to deposit';
  return time < 640 ? 'Reactants' : time < 2120 ? 'Atoms rearranging' : 'Products';
}

function drawDecay(context, width, height, time) {
  const x = width * .43, y = height * .5;
  const size = Math.min(width * .14, height * .21, 80);
  const changes = progress(time, 890, 330);
  const flight = ease(progress(time, 1110, 1420));
  for (let i = 13; i >= 0; i--) {
    const angle = i * 2.399963;
    const space = Math.sqrt((i + .4) / 14) * size;
    const jitter = Math.sin(time * .003 + i) * size * .025 * (1 - flight);
    const proton = i < 6 || i === 6 && changes >= .5;
    const tint = proton ? '#ff78c4' : '#a392ff';
    const px = x + Math.cos(angle) * space + jitter;
    const py = y + Math.sin(angle) * space + jitter;
    const nucleon = size * .29;
    const light = context.createRadialGradient(px - nucleon * .29, py - nucleon * .32, 0, px, py, nucleon);
    light.addColorStop(0, '#fff0fd');
    light.addColorStop(.35, tint);
    light.addColorStop(1, proton ? '#8b245e' : '#4e4291');
    context.fillStyle = light;
    context.beginPath();
    context.arc(px, py, nucleon, 0, Math.PI * 2);
    context.fill();
  }
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.font = '650 15px "Segoe UI", sans-serif';
  context.fillStyle = '#f4d5f7';
  context.fillText(changes >= .5 ? '7 protons · 7 neutrons' : '6 protons · 8 neutrons', x, y + size * 1.63);
  if (flight > 0) {
    const reach = width * .36;
    const streams = [
      { direction: -.70, color: '#a3ffbc', name: 'e⁻' },
      { direction: .66, color: '#82cfff', name: 'ν̄ₑ' },
    ];
    for (const stream of streams) {
      const px = x + reach * flight;
      const py = y + stream.direction * reach * flight;
      context.globalAlpha = .34;
      context.lineWidth = 1.7;
      context.strokeStyle = stream.color;
      context.beginPath();
      context.moveTo(x + size * .5, y);
      context.quadraticCurveTo(px - reach * .20, py, px, py);
      context.stroke();
      context.globalAlpha = 1;
      context.fillStyle = stream.color;
      context.shadowColor = stream.color;
      context.shadowBlur = 13;
      context.beginPath();
      context.arc(px, py, 4.6, 0, Math.PI * 2);
      context.fill();
      context.shadowBlur = 0;
      context.fillText(stream.name, px, py - 16);
    }
  }
  return time < 890 ? 'Carbon-14 nucleus' : time < 1750 ? 'Beta particle emitted' : 'Nitrogen-14 nucleus';
}

const hydrogenSamples = (() => {
  let state = 87189;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return (state + .5) / 4294967296;
  };
  return Array.from({ length: 1050 }, () => {
    // The hydrogen 1s density is proportional to exp(-2r/a₀). The radial distribution also has an r² term.
    const radius = -Math.log(random() * random() * random()) / 2;
    const z = 2 * random() - 1;
    const angle = random() * Math.PI * 2;
    const projected = radius * Math.sqrt(1 - z * z);
    return { x: Math.cos(angle) * projected, y: Math.sin(angle) * projected, z: z * radius, glow: random() };
  });
})();

function drawHydrogenCloud(context, width, height, time) {
  const x = width / 2, y = height / 2;
  const scale = Math.min(width, height) * .13;
  const light = context.createRadialGradient(x, y, 0, x, y, scale * 3.25);
  light.addColorStop(0, '#8a4ae96a');
  light.addColorStop(.35, '#256bac26');
  light.addColorStop(1, '#163a6900');
  context.fillStyle = light;
  context.fillRect(0, 0, width, height);
  const reveal = progress(time, 60, 730);
  const visible = Math.floor(reveal * hydrogenSamples.length);
  for (let i = 0; i < visible; i++) {
    const { x: dx, y: dy, z, glow } = hydrogenSamples[i];
    const opacity = (.16 + glow * .62) * (z >= 0 ? 1 : .55);
    const radius = Math.max(.5, scale * (.014 + glow * .026));
    context.beginPath();
    context.arc(x + dx * scale, y + dy * scale, radius, 0, Math.PI * 2);
    context.fillStyle = glow > .92 ? 'rgba(222,144,255,' + opacity + ')' : 'rgba(96,219,255,' + opacity + ')';
    context.fill();
  }
  const nucleus = Math.max(4, scale * .115);
  context.save();
  context.shadowColor = '#fa57ba';
  context.shadowBlur = nucleus * 2;
  context.fillStyle = '#ffd3f0';
  context.beginPath();
  context.arc(x, y, nucleus, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

function drawIodineClock(context, width, height, time) {
  const change = ease(progress(time, 1650, 850));
  const size = Math.min(width * .72, height * .82, 410);
  context.save();
  context.translate(width / 2, height / 2);
  context.scale(size, size);

  const bowl = new Path2D('M -.35 -.27 L -.31 .28 Q -.30 .35 -.22 .36 L .22 .36 Q .30 .35 .31 .28 L .35 -.27');
  const fill = new Path2D('M -.338 -.12 Q 0 -.19 .338 -.12 L .307 .28 Q .30 .342 .22 .348 L -.22 .348 Q -.30 .342 -.307 .28 Z');
  context.fillStyle = '#14324d4a';
  context.fill(bowl);
  context.save();
  context.clip(fill);
  context.fillStyle = '#a8ecff32';
  context.fill(fill);
  if (change > 0) {
    const bloom = context.createRadialGradient(0, .045, 0, 0, .045, .11 + .48 * change);
    bloom.addColorStop(0, '#2137a7');
    bloom.addColorStop(.63, '#171f7c');
    bloom.addColorStop(.87, '#151b5b');
    bloom.addColorStop(1, '#10164200');
    context.globalAlpha = change;
    context.fillStyle = bloom;
    context.fill(fill);
    context.globalAlpha = 1;
  }
  const drift = Math.min(time, 3300) / 1000;
  for (let i = 0; i < 96; i++) {
    const x = .32 * Math.sin(i * 2.399963 + drift * .74 + Math.sin(i) * .35);
    const y = .11 + .26 * Math.sin(i * 4.163 + drift * .52);
    const radius = .0017 + (i % 7) * .00059;
    context.beginPath();
    context.arc(x, y, radius, 0, 2 * Math.PI);
    context.fillStyle = 'rgba(' + (change > .65 ? '133,154,255,' : '148,231,245,') + (.13 + (i % 5) * .098) + ')';
    context.fill();
  }
  context.restore();

  context.strokeStyle = '#c2e8ff97';
  context.lineWidth = .005;
  context.stroke(bowl);
  context.beginPath();
  context.ellipse(0, -.27, .35, .049, 0, 0, Math.PI * 2);
  context.stroke();
  context.beginPath();
  context.ellipse(0, -.12, .338, .036, 0, 0, Math.PI * 2);
  context.strokeStyle = change > .65 ? '#969effc8' : '#bdf5f884';
  context.lineWidth = .004;
  context.stroke();
  context.restore();
  if (change >= 1) return 'Blue-black complex forms';
  return change ? 'Color spreads' : 'Solution still looks clear';
}

export function createLewisView(element) {
  const canvas = element.querySelector('canvas');
  const caption = element.querySelector('h3');
  const formula = element.querySelector('[data-lewis-formula]');
  const phase = element.querySelector('[data-reaction-phase]');
  const context = canvas.getContext('2d');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let current;
  let start = -Infinity;
  let frame = 0;

  function draw(now) {
    const { width, height } = canvas.getBoundingClientRect();
    if (!current || !context || !width || !height) return;
    const dpr = Math.min(devicePixelRatio, 2);
    const bufferWidth = Math.ceil(width * dpr);
    const bufferHeight = Math.ceil(height * dpr);
    if (canvas.width !== bufferWidth || canvas.height !== bufferHeight) {
      canvas.width = bufferWidth;
      canvas.height = bufferHeight;
    }
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.clearRect(0, 0, width, height);
    const { diagram } = current;
    const { atoms, bonds, formula, kind } = diagram;
    if (kind === 'reaction' || kind === 'nuclear' || kind === 'color-change') {
      const time = reduceMotion.matches ? reactionDuration : now - start;
      const stage = kind === 'color-change' ? drawIodineClock(context, width, height, time)
        : kind === 'nuclear' ? drawDecay(context, width, height, time) : drawReaction(context, diagram, width, height, time);
      if (phase.textContent !== stage) phase.textContent = stage;
      if (time < reactionDuration) frame = requestAnimationFrame(draw);
      return;
    }
    const time = reduceMotion.matches ? duration : now - start;
    if (kind === 'electron-cloud') {
      drawHydrogenCloud(context, width, height, time);
      if (time < duration) frame = requestAnimationFrame(draw);
      return;
    }
    const unit = sceneUnit(atoms, width, height, .94);
    const extent = Math.min(...bonds.map(([a, b]) => Math.hypot(atoms[a].x - atoms[b].x, atoms[a].y - atoms[b].y)));
    const radius = kind === 'structure' || kind === 'material'
      ? Math.max(4, Math.min(32, unit * .38, unit * extent * .29))
      : Math.min(53, unit * .38);
    const gather = 1 + .22 * (1 - ease(progress(time, 150, 410)));
    const projected = atoms.map(atom => ({
      ...atom, x: width / 2 + atom.x * unit * gather, y: height / 2 + atom.y * unit * gather,
    }));
    const bondReveal = ease(progress(time, 480, 370));
    for (const [i, j, order] of bonds) drawBond(context, projected[i], projected[j], radius, order, bondReveal);
    projected.forEach((atom, i) => drawAtom(context, atom, radius,
      ease(progress(time, Math.min(i * 65, 410), 260)), progress(time, bonds.length ? 510 : 0, 230)));

    // Before the bond appears, show the two electrons that hydrogen will share.
    if (formula === 'H₂' && time < 720) {
      const approach = ease(progress(time, 210, 360));
      context.globalAlpha = progress(time, 115, 200) * (1 - progress(time, 480, 215));
      projected.forEach((atom, i) => {
        const direction = i === 0 ? 1 : -1;
        const from = atom.x + direction * radius * 1.58;
        const to = width / 2 - direction * radius * .19;
        electronDot(context, from + (to - from) * approach, atom.y, radius * .093);
      });
      context.globalAlpha = 1;
    }
    if (time < duration) frame = requestAnimationFrame(draw);
  }

  function repaint() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(draw);
  }

  new ResizeObserver(repaint).observe(canvas);
  return {
    show(result) {
      element.hidden = !result;
      if (!result) {
        cancelAnimationFrame(frame);
        return;
      }
      if (result !== current) {
        current = result;
        caption.textContent = result.diagram.name;
        formula.textContent = result.diagram.formula;
        const { diagram } = result;
        const type = diagram.kind === 'nuclear' ? 'nuclear decay animation' : ['reaction', 'color-change'].includes(diagram.kind) ? 'reaction animation'
          : diagram.kind === 'structure' || diagram.kind === 'material' ? '2D structure'
            : diagram.kind === 'element' ? 'element diagram' : diagram.kind === 'electron-cloud' ? 'electron probability cloud' : 'Lewis diagram';
        phase.hidden = !['reaction', 'nuclear', 'color-change'].includes(diagram.kind);
        canvas.setAttribute('aria-label', diagram.formula + ' ' + type + '. ' + diagram.description);
        start = result.animate ? performance.now() : -Infinity;
      }
      repaint();
    },
  };
}
