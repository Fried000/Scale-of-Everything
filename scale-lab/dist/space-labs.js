import { Mesh, ShaderMaterial, SphereGeometry } from './vendor/three.module.min.js';
import { earthTexture, galaxy } from './scenes.js';
import { planetSurface, sunSurface } from './visuals.js';
import { Gravity } from './gravity.js';
import { Group, Vector3, button, choice, clamp, dot, fixed, halo, label, loop, nearest, radians, range, segment, tau, toggle } from './lab-kit.js';
import { daylightHours } from './matter-labs.js';

export function earthLab() {
  const group = new Group();
  const chosen = new Group();
  group.add(chosen);
  const lamp = dot(group, 0xffcc75, .16, { emissiveIntensity: 1.15 });
  const glow = halo(group, 0xffcf7c, 1.12, .88);
  const marker = dot(chosen, 0xaaffd7, .074, { emissiveIntensity: 1.2 });
  const axis = segment(chosen, 0xabc9cd, .51);
  axis.draw([[0, -1.85, 0], [0, 1.85, 0]]);
  const latitudeLine = loop(chosen, 0x8de7be, 1, 1, .55);
  latitudeLine.rotation.x = Math.PI / 2;
  const sun = new Vector3();
  const direction = new Vector3();
  const pole = new Vector3();
  const beam = segment(group, 0xe8ba72, .48);
  const beam2 = segment(group, 0xe8ba72, .25);
  const designation = label(group, 'LIGHT', 2.2, 1.5, '#ffdb9b');
  const material = new ShaderMaterial({
    uniforms: { map: { value: earthTexture() }, sun: { value: sun } },
    vertexShader: 'varying vec2 uvMap; varying vec3 n; void main(){uvMap=uv;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D map; uniform vec3 sun; varying vec2 uvMap; varying vec3 n;
     void main(){vec3 N=normalize(n);float h=dot(N,sun);float day=smoothstep(-.025,.025,h);
     vec3 c=texture2D(map,uvMap).rgb;vec3 night=c*.13+vec3(.013,.023,.048);
     gl_FragColor=vec4(mix(night,c*(.75+.62*max(h,0.)),day),1.);
     #include <colorspace_fragment>
     }`,
  });
  const globe = new Mesh(new SphereGeometry(1.48, 64, 40), material);
  globe.userData.ownedTexture = material.uniforms.map.value;
  chosen.add(globe);
  let tilt = 23.5;
  let latitude = 45;
  let bearing = 155;
  let spin = .5;
  const zAxis = new Vector3(0, 0, 1);
  const aim = ({ x, y }) => { bearing = (Math.round(Math.atan2(y, x) / radians) + 360) % 360; };

  function readGeometry() {
    const angle = bearing * radians;
    sun.set(Math.cos(angle), Math.sin(angle), .27).normalize();
    chosen.rotation.z = -tilt * radians;
    pole.set(Math.sin(tilt * radians), Math.cos(tilt * radians), 0);
    const a = latitude * radians;
    direction.set(Math.cos(a) * Math.sin(spin), Math.sin(a), Math.cos(a) * Math.cos(spin));
    direction.applyAxisAngle(zAxis, chosen.rotation.z);
  }

  return {
    group, name: 'Daylight Lab',
    hint: 'Drag the lamp or tap outside the globe to aim it. Tap the globe to choose a latitude.',
    simplification: 'The lamp acts like parallel sunlight. Daylight is geometric, with a 24-hour rotation and no atmosphere.',
    controls: [
      range('Axial tilt', 0, 60, .5, () => tilt, v => { tilt = v; }, v => v + '°'),
      range('Latitude', -89, 89, 1, () => latitude, v => { latitude = v; }, v => v + '°'),
      range('Light bearing', 0, 359, 1, () => bearing, v => { bearing = v; }, v => v + '°'),
    ],
    preview(start, end) {
      if (Math.hypot(start.x, start.y) >= 1.48) aim(end);
    },
    gesture({ start, end, drag }) {
      if (!drag && Math.hypot(end.x, end.y) < 1.48 && Math.hypot(start.x, start.y) < 1.48) {
        const position = new Vector3(end.x, end.y, Math.sqrt(1.48 ** 2 - end.x ** 2 - end.y ** 2));
        position.applyAxisAngle(zAxis, tilt * radians).normalize();
        latitude = clamp(Math.round(Math.asin(position.y) / radians), -89, 89);
        spin = Math.atan2(position.x, position.z);
        return;
      }
      aim(end);
    },
    advance(dt) { spin += dt * .50; },
    draw() {
      readGeometry();
      globe.rotation.y = spin;
      const a = latitude * radians;
      marker.position.set(Math.cos(a) * Math.sin(spin), Math.sin(a), Math.cos(a) * Math.cos(spin)).multiplyScalar(1.52);
      latitudeLine.position.y = Math.sin(a) * 1.49;
      latitudeLine.scale.setScalar(Math.cos(a) * 1.49);
      lamp.position.copy(sun).multiplyScalar(2.54);
      glow.position.copy(lamp.position);
      designation.position.set(lamp.position.x, lamp.position.y + .3, lamp.position.z);
      const edge = new Vector3(-sun.y, sun.x, 0).normalize().multiplyScalar(.32);
      [beam, beam2].forEach((ray, i) => {
        const offset = edge.clone().multiplyScalar(i ? -1 : 1);
        ray.draw([sun.clone().multiplyScalar(2.37).add(offset).toArray(),
          sun.clone().multiplyScalar(1.50).add(offset).toArray()]);
      });
    },
    metrics() {
      readGeometry();
      const declination = Math.asin(clamp(sun.dot(pole), -1, 1));
      return [['Daylight', fixed(daylightHours(latitude * radians, declination), 2) + ' h / 24 h'],
        ['Sun declination', fixed(declination / radians) + '°'], ['Selected location', direction.dot(sun) >= 0 ? 'Day' : 'Night']];
    },
  };
}

const orbitColors = [0x91edc1, 0x87bcff, 0xffae81, 0xe9a8d5, 0xbfa4f7, 0xf2d997, 0x7ee2ec];
const MAX_ORBITERS = 8;
const TRAIL_POINTS = 160;

export function orbitalLab(tracers = false) {
  const group = new Group();
  const gravity = new Gravity({ tracers, collisions: !tracers });
  if (tracers) {
    const starlight = new Group();
    starlight.position.z = -.50;
    starlight.scale.setScalar(1.04);
    group.add(starlight);
    const spin = galaxy(starlight);
    spin(.3);
    gravity.bodies[0].name = 'Galaxy core';
    gravity.bodies[0].mass = 1.4;
    Object.assign(gravity.bodies[1], { name: 'Tracer A', vx: -.07, vy: .91, mass: .001, color: orbitColors[0] });
    gravity.launch({ name: 'Tracer B', color: orbitColors[2], mass: .001, x: -1.24, y: .56, vx: -.94, vy: -1.44 });
  }
  [1, 1.55, 2.22, 2.93].forEach((radius, i) => {
    loop(group, tracers ? 0x9294e7 : 0xedaa73, radius, radius, tracers ? .17 : .32 - i * .05);
  });
  const arrow = segment(group, tracers ? 0xb4dbff : 0xffe3bc, .90, 5);
  const activeRing = loop(group, tracers ? 0xc0deff : 0xffdfb7, .23, .23, .76);
  const centerHalo = halo(group, tracers ? 0xeac3f9 : 0xffa342, tracers ? 2.2 : 3.2, .72);
  const corona = tracers ? null : halo(group, 0xffd492, 1.35, .81);
  const slots = new Map();
  let selected = gravity.bodies[1];
  let nextSpeed = tracers ? 1.40 : .8;
  let showTrails = true;
  let serial = tracers ? 2 : 1;
  let sampled = -.1;
  let held;

  function bind(body) {
    const sphere = dot(group, body.color, 1, { emissiveIntensity: .66 });
    if (!tracers) {
      sphere.material.dispose();
      sphere.material = body === gravity.bodies[0] ? sunSurface() : planetSurface(body.color);
    }
    const glow = body === gravity.bodies[0] ? null : halo(group, body.color, .48, .55);
    const history = [];
    const trail = segment(group, body.color, .88, TRAIL_POINTS);
    slots.set(body, { sphere, trail, glow, history });
  }

  function clearSlot(body) {
    const {sphere, trail, glow} = slots.get(body);
    group.remove(sphere, trail.line);
    if (glow) {
      group.remove(glow);
      glow.material.dispose();
    }
    sphere.material.dispose();
    trail.line.material.dispose();
    trail.line.geometry.dispose();
    slots.delete(body);
  }

  function launch(x, y, vx, vy) {
    if (gravity.bodies.length >= MAX_ORBITERS + 1) return;
    if (Math.hypot(x, y) < .42) x += .62;
    const name = tracers ? 'Tracer ' + String.fromCharCode(65 + serial) : 'Body ' + serial;
    selected = gravity.launch({ name, color: orbitColors[serial % orbitColors.length],
      x, y, vx, vy, mass: tracers ? .001 : .05 });
    serial++;
  }

  function addDefault() {
    const angle = 2.17 + serial * 1.84;
    const radius = 1.65 + .12 * (serial % 4);
    launch(radius * Math.cos(angle), radius * Math.sin(angle),
      -Math.sin(angle) * nextSpeed, Math.cos(angle) * nextSpeed);
  }

  const controls = [
    choice(tracers ? 'Tracer' : 'Body', () => gravity.bodies.slice(tracers ? 1 : 0).map(body => [body.name, body.name]),
      () => selected.name, name => { selected = gravity.bodies.find(body => body.name === name); }),
    ...(tracers ? [range('Galaxy mass', .2, 4, .05, () => gravity.bodies[0].mass, mass => { gravity.bodies[0].mass = mass; }, v => fixed(v, 2) + ' × model mass')]
      : [range('Selected mass', .005, 5, .005, () => selected.mass, mass => { selected.mass = mass; }, v => fixed(v, 3) + ' M★')]),
    range('Launch speed', .05, 3, .05, () => nextSpeed, speed => { nextSpeed = speed; }, v => fixed(v, 2) + ' u/s'),
    { ...button(tracers ? 'Launch tracer' : 'Add body', addDefault),
      enabled: () => gravity.bodies.length < MAX_ORBITERS + 1 },
    { ...button('Apply speed', () => {
      const angle = Math.hypot(selected.vx, selected.vy) > .001
        ? Math.atan2(selected.vy, selected.vx) : Math.atan2(selected.y, selected.x) + Math.PI / 2;
      selected.vx = Math.cos(angle) * nextSpeed;
      selected.vy = Math.sin(angle) * nextSpeed;
    }), enabled: () => selected !== gravity.bodies[0] },
    toggle('Orbit trails', () => showTrails, v => { showTrails = v; }),
  ];

  function status(body) {
    const star = gravity.bodies[0];
    if (body === star) return 'Central body';
    if (gravity.orbitalEnergy(body) < 0) return 'Bound';
    const distance = Math.hypot(body.x - star.x, body.y - star.y);
    return distance > 3.2 ? 'Escaping' : 'Unbound';
  }

  return {
    group, controls, name: tracers ? 'Galaxy Orbit Lab' : 'Gravity Sandbox',
    hint: tracers ? 'Drag from empty space to launch a tracer. Drag a tracer to relaunch it.'
      : 'Click a body to select it. Drag from anywhere to place or relaunch a planet.',
    simplification: tracers ? 'Tracers feel a fixed, softened central gravity field. They have no effect on the galaxy or each other.'
      : 'Planar Newtonian gravity with softening. Bodies merge in contact, conserving mass and momentum.',
    begin(start) {
      const i = nearest(gravity.bodies, start, .26);
      held = i < 0 ? null : gravity.bodies[i];
    },
    preview(start, end) {
      const dx = end.x - start.x;
      const dy = end.y - start.y;
      const a = Math.atan2(dy, dx);
      arrow.draw([[start.x, start.y, .17], [end.x, end.y, .17],
        [end.x - .20 * Math.cos(a - .55), end.y - .20 * Math.sin(a - .55), .17],
        [end.x, end.y, .17], [end.x - .20 * Math.cos(a + .55), end.y - .20 * Math.sin(a + .55), .17]]);
    },
    cancel() { held = undefined; arrow.draw([]); },
    gesture({ start, end, drag }) {
      const body = held;
      held = undefined;
      arrow.draw([]);
      if (body && !drag) {
        if (!tracers || body !== gravity.bodies[0]) selected = body;
        return;
      }
      if (Math.hypot(start.x, start.y) > 3.0 || body === gravity.bodies[0]) return;
      const a = drag ? Math.atan2(end.y - start.y, end.x - start.x) : Math.atan2(start.y, start.x) + Math.PI / 2;
      const speed = drag ? clamp(Math.hypot(end.x - start.x, end.y - start.y) * 1.05, .05, 3) : nextSpeed;
      if (drag) nextSpeed = Math.round(speed * 20) / 20;
      const vx = Math.cos(a) * speed;
      const vy = Math.sin(a) * speed;
      if (body) {
        selected = body;
        Object.assign(body, { vx, vy });
        const slot = slots.get(body);
        if (slot) { slot.history.length = 0; slot.trail.draw([]); }
      } else launch(start.x, start.y, vx, vy);
    },
    advance(dt) {
      if (held !== undefined) return;
      gravity.advance(dt);
      if (!gravity.bodies.includes(selected)) selected = gravity.bodies[0];
    },
    draw() {
      for (const body of slots.keys()) if (!gravity.bodies.includes(body)) clearSlot(body);
      const star = gravity.bodies[0];
      const sample = gravity.elapsed - sampled > .065;
      gravity.bodies.forEach((body, i) => {
        if (!slots.has(body)) bind(body);
        const { sphere, trail, glow, history } = slots.get(body);
        const r = tracers ? (i ? .084 : .2) : gravity.bodyRadius(body);
        sphere.position.set(body.x, body.y, .05);
        sphere.scale.setScalar(r);
        if (glow) {
          glow.position.set(body.x, body.y, -.14);
          glow.scale.set(r * 6, r * 6, 1);
          sphere.material.uniforms?.light.value.set(star.x - body.x, star.y - body.y, .19);
        } else if (!tracers) {
          sphere.rotation.y = gravity.elapsed * .13;
        }
        trail.line.visible = showTrails;
        if (sample) {
          history.push([body.x, body.y, .02]);
          if (history.length > TRAIL_POINTS) history.shift();
          trail.draw(history);
        }
      });
      if (sample) sampled = gravity.elapsed;
      centerHalo.position.set(star.x, star.y, -.40);
      corona?.position.set(star.x, star.y, -.17);
      activeRing.position.set(selected.x, selected.y, .1);
      activeRing.scale.setScalar(tracers ? .68 : Math.max(.63, gravity.bodyRadius(selected) * 5.3));
    },
    metrics() {
      const rows = [['Selected orbit', status(selected)], ['Selected speed', fixed(Math.hypot(selected.vx, selected.vy), 2) + ' u/s']];
      if (!tracers) return [...rows, ['Bodies / collisions', gravity.bodies.length + ' / ' + gravity.merges]];
      return [['Bound / unbound', gravity.bodies.slice(1).filter(b => status(b) === 'Bound').length + ' / '
        + gravity.bodies.slice(1).filter(b => status(b) !== 'Bound').length], ...rows];
    },
  };
}

const markerColors = [0xffcc83, 0x9bcefd, 0xcda9ff, 0x94f0c5, 0xfbaa97];
export function expansionLab() {
  const group = new Group();
  const markers = [];
  let observer = 0;
  let placement = 'place';
  let rate = .06;
  let factor = 1;
  const center = loop(group, 0xffda96, .28, .28, .9);
  [1, 2, 3].forEach(r => loop(group, 0x83b9ac, r, r, .21));

  function add(x, y, z) {
    if (markers.length >= 10) return;
    const i = markers.length;
    const color = markerColors[i % markerColors.length];
    const disc = new Group();
    group.add(disc);
    const ball = dot(disc, color, .087, { emissiveIntensity: .85 });
    ball.scale.set(.16, .055, .06);
    ball.rotation.z = i * 1.67;
    halo(disc, color, .47, .76);
    markers.push({ name: 'Galaxy ' + String.fromCharCode(65 + i), x, y, z, disc,
      link: segment(group, color, .43) });
  }

  add(0, 0, 0);
  add(.96, .61, .15);
  add(-1.72, -.64, -.2);
  add(1.68, -.98, .29);
  const viewFactor = () => {
    const at = markers[observer];
    const radius = Math.max(...markers.map(mark => Math.hypot(mark.x - at.x, mark.y - at.y)));
    return 2.80 * factor / Math.hypot(2.90, radius * factor);
  };
  const viewPoints = () => {
    const at = markers[observer];
    const scale = viewFactor();
    return markers.map(mark => ({ x: (mark.x - at.x) * scale, y: (mark.y - at.y) * scale, z: (mark.z - at.z) * scale }));
  };
  return {
    group, name: 'Expansion Lab',
    hint: 'Tap to place a galaxy. Switch to Choose observer and tap a marker to move the viewpoint.',
    simplification: 'Uniform expansion in relative units. The view zooms out as distances grow.',
    controls: [
      range('Expansion rate', 0, .24, .01, () => rate, v => { rate = v; }, v => Math.round(v * 100) + '% / model s'),
      choice('Canvas action', () => [['place', 'Place marker'], ['observe', 'Choose observer']], () => placement, v => { placement = v; }),
      choice('Observation point', () => markers.map((mark, i) => [i, mark.name]), () => observer, v => { observer = Number(v); }),
      { ...button('Add galaxy', () => {
        const angle = markers.length * 2.399;
        const origin = markers[observer];
        const r = 1.65 / viewFactor();
        add(origin.x + Math.cos(angle) * r, origin.y + Math.sin(angle) * r, .15 * Math.sin(angle * 2));
      }), enabled: () => markers.length < 10 },
    ],
    gesture({ end }) {
      if (placement === 'observe') {
        const hit = nearest(viewPoints(), end, .34);
        if (hit >= 0) observer = hit;
      } else if (Math.hypot(end.x, end.y) <= 2.95) {
        const at = markers[observer];
        const scale = viewFactor();
        add(at.x + end.x / scale, at.y + end.y / scale, at.z);
      }
    },
    advance(dt) { factor *= Math.exp(rate * dt); },
    draw() {
      const points = viewPoints();
      markers.forEach(({ disc, link }, i) => {
        const { x, y, z } = points[i];
        disc.position.set(x, y, z);
        link.draw(i === observer ? [] : [[0, 0, 0], [x, y, z]]);
      });
      center.scale.setScalar(1 + .12 * Math.sin(Math.log(factor) * 4));
    },
    metrics() {
      const at = markers[observer];
      const distances = markers.filter(mark => mark !== at).map(mark => ({
        name: mark.name, distance: Math.hypot(mark.x - at.x, mark.y - at.y, mark.z - at.z) * factor,
      })).sort((a, b) => a.distance - b.distance);
      const get = ({ name, distance }, kind) => [kind + ' · ' + name, fixed(distance, 2) + ' u / ' + fixed(distance * rate, 2) + ' u/s'];
      return [['Scale factor', fixed(factor, 2) + ' ×'], get(distances[0], 'Nearest'), get(distances.at(-1), 'Farthest')];
    },
  };
}
